#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Actualizador ligero sin dependencias externas (solo biblioteca estándar Python 3.11+)
para GitHub Actions del Observatorio de la Isla de Calor Urbana RMS.

Modos:
  --mode live_5d : Consulta Open-Meteo (5 días, 20 est. DMC + 52 comunas RMS) y
                   cruza contra data_visor/p90_lookup.json -> data_visor/live_5d.json
  --mode noaa    : Consulta NOAA CPC (ONI + ENSO Diagnostic Discussion) ->
                   data_visor/live_noaa.json
  --mode ambos   : Ejecuta ambos flujos de forma independiente y segura.

Regla de integridad: si una fuente externa falla o la validación numérica no pasa,
NO sobreescribe el último JSON válido en disco.
"""

from __future__ import annotations

import argparse
import datetime as dt
import html as html_mod
import json
import math
import re
import sys
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

UA = "Observatorio-ICU-RMS/2.1 (+https://github.com/OntologiaTerritorial/isla-de-calor-rms)"
BASE_ELEV_M = 520.0
LAPSE_TX_C_KM = -6.1

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data_visor"
LOOKUP_PATH = DATA_DIR / "p90_lookup.json"
LIVE_5D_PATH = DATA_DIR / "live_5d.json"
LIVE_NOAA_PATH = DATA_DIR / "live_noaa.json"


def _fetch_text(url: str, timeout: int = 25) -> str:
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read().decode("utf-8", errors="replace")


def _clean_json(obj: Any) -> Any:
    if isinstance(obj, float):
        return obj if math.isfinite(obj) else None
    if isinstance(obj, dict):
        return {k: _clean_json(v) for k, v in obj.items()}
    if isinstance(obj, list):
        return [_clean_json(x) for x in obj]
    return obj


def _write_json_strict(path: Path, payload: Dict[str, Any]) -> None:
    clean = _clean_json(payload)
    txt = json.dumps(clean, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
    # Re-parse check RFC 8259
    def _reject_const(c: str) -> None:
        raise ValueError(f"Constante JSON inválida: {c}")
    json.loads(txt, parse_constant=_reject_const)
    tmp = path.with_suffix(".tmp.json")
    tmp.write_text(txt, encoding="utf-8")
    tmp.replace(path)


def _estado_ola_5d(exc_days: List[bool]) -> Tuple[int, str]:
    max_run, cur = 0, 0
    for f in exc_days:
        cur = cur + 1 if f else 0
        max_run = max(max_run, cur)
    n_tot = sum(1 for x in exc_days if x)
    if max_run >= 3:
        return max_run, f"Ola activa ({max_run} d consecutivos ≥ P90)"
    if n_tot >= 1:
        return max_run, f"Pulso cálido ({n_tot} d ≥ P90)"
    return max_run, "Bajo umbral P90"


def _idw_altitudinal(
    src: List[Tuple[float, float, float, float]],
    dst_lat: float,
    dst_lon: float,
    dst_z: float,
    lapse_c_km: float = 0.0,
    piecewise_noche: bool = False,
) -> float:
    cos_lat = math.cos(math.radians(-33.46))
    adj_d = -0.0055 * max(dst_z - 1100.0, 0.0) if piecewise_noche else (lapse_c_km / 1000.0) * (dst_z - BASE_ELEV_M)
    num, den = 0.0, 0.0
    for slat, slon, sz, sval in src:
        adj_s = -0.0055 * max(sz - 1100.0, 0.0) if piecewise_noche else (lapse_c_km / 1000.0) * (sz - BASE_ELEV_M)
        sref = sval - adj_s
        dy = (dst_lat - slat) * 111.1
        dx = (dst_lon - slon) * (111.1 * cos_lat)
        d2 = max(dx * dx + dy * dy, 0.35 * 0.35)
        w = 1.0 / d2
        num += w * sref
        den += w
    return (num / den) + adj_d


def _fetch_open_meteo_batches(nodes: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    out: List[Dict[str, Any]] = []
    for i in range(0, len(nodes), 25):
        batch = nodes[i : i + 25]
        lats = ",".join(f"{n['lat']:.5f}" for n in batch)
        lons = ",".join(f"{n['lon']:.5f}" for n in batch)
        url = (
            f"https://api.open-meteo.com/v1/forecast?latitude={lats}&longitude={lons}"
            "&daily=temperature_2m_max,temperature_2m_min"
            "&forecast_days=5&timezone=America%2FSantiago"
        )
        raw = json.loads(_fetch_text(url, timeout=30))
        items = raw if isinstance(raw, list) else [raw]
        if len(items) != len(batch):
            raise RuntimeError(f"Open-Meteo devolvió {len(items)} items para lote de {len(batch)}")
        for n, it in zip(batch, items):
            d = it.get("daily") or {}
            tx = [float(x) for x in (d.get("temperature_2m_max") or [])]
            tn = [float(x) for x in (d.get("temperature_2m_min") or [])]
            times = [str(x) for x in (d.get("time") or [])]
            if len(tx) != 5 or len(tn) != 5 or len(times) != 5:
                raise RuntimeError(f"Ventana incompleta para nodo {n}")
            if not all(math.isfinite(v) and -25.0 <= v <= 60.0 for v in tx + tn):
                raise RuntimeError(f"Valor térmico fuera de rango físico en nodo {n}")
            if any(a < b for a, b in zip(tx, tn)):
                raise RuntimeError(f"Inconsistencia física Tmáx < Tmín en nodo {n}")
            out.append({"times": times, "tmax_5d": tx, "tmin_5d": tn})
    return out


def update_live_5d() -> bool:
    if not LOOKUP_PATH.exists():
        print(f"[ERROR] Falta {LOOKUP_PATH}", file=sys.stderr)
        return False
    lk = json.loads(LOOKUP_PATH.read_text(encoding="utf-8"))
    est_lk = lk["estaciones"]
    com_lk = lk["comunas"]
    nodes = [{"lat": e["lat"], "lon": e["lon"]} for e in est_lk] + [
        {"lat": c["lat"], "lon": c["lon"]} for c in com_lk
    ]
    print(f"[INFO] Consultando Open-Meteo para {len(est_lk)} estaciones + {len(com_lk)} comunas...")
    try:
        fetched = _fetch_open_meteo_batches(nodes)
    except Exception as exc:
        print(f"[WARN] Open-Meteo no disponible ({exc}); se preserva último live_5d.json.", file=sys.stderr)
        return False

    est_raw = fetched[: len(est_lk)]
    com_raw = fetched[len(est_lk) :]
    ventana = est_raw[0]["times"]
    doy_mid = dt.date.fromisoformat(ventana[len(ventana) // 2]).timetuple().tm_yday
    doy_idx = max(0, min(365, doy_mid - 1))

    # P90 base sources for IDW fallback
    src_p90_tx = [
        (e["lat"], e["lon"], e["altitud_m"], float(e["p90_tx_doy"][doy_idx]))
        for e in est_lk
        if e["p90_tx_valido"] and e["p90_tx_doy"][doy_idx] is not None
    ]
    src_p90_tn = [
        (e["lat"], e["lon"], e["altitud_m"], float(e["p90_tn_doy"][doy_idx]))
        for e in est_lk
        if e["p90_tn_valido"] and e["p90_tn_doy"][doy_idx] is not None
    ]
    if len(src_p90_tx) < 5 or len(src_p90_tn) < 5:
        print("[ERROR] Fuentes P90 insuficientes para IDW.", file=sys.stderr)
        return False

    def _r1(val: float) -> float:
        r = round(float(val), 1)
        return 0.0 if abs(r) < 0.05 else r

    def _clean_base(txt: str) -> str:
        m = re.search(r"(\d+)\s*a\s*<\s*\d+", txt)
        if m and "Transferido IDW" in txt:
            return f"Transferido IDW · serie corta ({m.group(1)} a)"
        return txt

    est_out = []
    n_ola_tx, n_ola_tn = 0, 0
    for e, rf in zip(est_lk, est_raw):
        p90_tx = (
            float(e["p90_tx_doy"][doy_idx])
            if e["p90_tx_valido"] and e["p90_tx_doy"][doy_idx] is not None
            else _idw_altitudinal(src_p90_tx, e["lat"], e["lon"], e["altitud_m"], lapse_c_km=LAPSE_TX_C_KM)
        )
        p90_tn = (
            float(e["p90_tn_doy"][doy_idx])
            if e["p90_tn_valido"] and e["p90_tn_doy"][doy_idx] is not None
            else _idw_altitudinal(src_p90_tn, e["lat"], e["lon"], e["altitud_m"], piecewise_noche=True)
        )
        exc_tx = [v >= p90_tx for v in rf["tmax_5d"]]
        exc_tn = [v >= p90_tn for v in rf["tmin_5d"]]
        r_tx, st_tx = _estado_ola_5d(exc_tx)
        r_tn, st_tn = _estado_ola_5d(exc_tn)
        if r_tx >= 3:
            n_ola_tx += 1
        if r_tn >= 3:
            n_ola_tn += 1
        est_out.append(
            {
                "cod_nac": e["cod_nac"],
                "nombre": e["nombre"],
                "lat": e["lat"],
                "lon": e["lon"],
                "altitud_m": e["altitud_m"],
                "base_p90": _clean_base(e["base_p90"]),
                "tmax_5d": [_r1(v) for v in rf["tmax_5d"]],
                "tmin_5d": [_r1(v) for v in rf["tmin_5d"]],
                "tmax_pico_c": _r1(max(rf["tmax_5d"])),
                "tmin_pico_c": _r1(max(rf["tmin_5d"])),
                "p90_tx_c": _r1(p90_tx),
                "p90_tn_c": _r1(p90_tn),
                "racha_tx": r_tx,
                "racha_tn": r_tn,
                "dias_tn_ge_p90": int(sum(1 for x in exc_tn if x)),
                "estado_tx": st_tx,
                "estado_tn": st_tn,
            }
        )

    com_out = []
    for c, rf in zip(com_lk, com_raw):
        p90_tx = _idw_altitudinal(src_p90_tx, c["lat"], c["lon"], c["altitud_m"], lapse_c_km=LAPSE_TX_C_KM)
        p90_tn = _idw_altitudinal(src_p90_tn, c["lat"], c["lon"], c["altitud_m"], piecewise_noche=True)
        tmax_p = max(rf["tmax_5d"])
        tmin_p = max(rf["tmin_5d"])
        com_out.append(
            {
                "cod_com": c["cod_com"],
                "nom_com": c["nom_com"],
                "tmax_5d_c": _r1(tmax_p),
                "tmin_5d_c": _r1(tmin_p),
                "d_p90_tx_max": _r1(tmax_p - p90_tx),
                "d_p90_tn_max": _r1(tmin_p - p90_tn),
            }
        )

    now_utc = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    payload = {
        "generado_utc": now_utc,
        "fuente": "Open-Meteo Seamless NWP (forecast_days=5, America/Santiago)",
        "ventana_5d": ventana,
        "alertas_estaciones": {
            "ola_diurna_3d_p90": n_ola_tx,
            "noches_calidas_3d_p90": n_ola_tn,
        },
        "estaciones_5d": est_out,
        "comunas_5d": com_out,
    }
    _write_json_strict(LIVE_5D_PATH, payload)
    print(f"[OK] {LIVE_5D_PATH.name} actualizado ({LIVE_5D_PATH.stat().st_size/1024:.1f} KB) | {ventana[0]} → {ventana[-1]} | olas_tx={n_ola_tx}, noches_tn={n_ola_tn}")
    return True


def update_live_noaa() -> bool:
    print("[INFO] Consultando NOAA CPC (ONI + ENSO Diagnostic Discussion)...")
    try:
        oni_txt = _fetch_text("https://www.cpc.ncep.noaa.gov/data/indices/oni.ascii.txt", timeout=25)
        lines = [ln.strip() for ln in oni_txt.splitlines() if ln.strip() and not ln.strip().startswith("SEAS")]
        if not lines:
            raise RuntimeError("oni.ascii.txt vacío")
        last = lines[-1].split()
        seas, yr, anom = last[0], int(last[1]), float(last[3])
        if not (-4.5 <= anom <= 4.5):
            raise RuntimeError(f"Anomalía ONI fuera de rango: {anom}")
        estado = "El Niño" if anom >= 0.5 else ("La Niña" if anom <= -0.5 else "Neutral")

        advisory = estado
        try:
            disc_html = _fetch_text("https://www.cpc.ncep.noaa.gov/products/analysis_monitoring/enso_advisory/ensodisc.shtml", timeout=25)
            plain = html_mod.unescape(re.sub(r"<[^>]+>", " ", disc_html))
            plain = re.sub(r"\s+", " ", plain)
            m_adv = re.search(r"ENSO Alert System Status:\s*(El Ni[ñn]o Advisory|El Ni[ñn]o Watch|La Ni[ñn]a Advisory|La Ni[ñn]a Watch|Not Active)", plain, flags=re.IGNORECASE)
            if m_adv:
                advisory = m_adv.group(1).strip().replace("El Nino", "El Niño").replace("La Nina", "La Niña")
        except Exception:
            pass

        # Evitar commits vacíos si los valores NOAA no cambiaron respecto al último JSON
        if LIVE_NOAA_PATH.exists():
            try:
                prev = json.loads(LIVE_NOAA_PATH.read_text(encoding="utf-8"))
                if (
                    prev.get("temporada") == f"{seas} {yr}"
                    and prev.get("oni_anom_c") == round(anom, 2)
                    and prev.get("advisory") == advisory
                ):
                    print(f"[OK] {LIVE_NOAA_PATH.name} sin cambios ({seas} {yr}, ONI={anom:+.2f} °C, {advisory}).")
                    return True
            except Exception:
                pass

        now_utc = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
        payload = {
            "generado_utc": now_utc,
            "fuente": "NOAA Climate Prediction Center (ONI ERSSTv5)",
            "temporada": f"{seas} {yr}",
            "oni_anom_c": round(anom, 2),
            "fase": estado,
            "advisory": advisory,
        }
        _write_json_strict(LIVE_NOAA_PATH, payload)
        print(f"[OK] {LIVE_NOAA_PATH.name} actualizado ({seas} {yr}, ONI={anom:+.2f} °C, {advisory})")
        return True
    except Exception as exc:
        print(f"[WARN] NOAA CPC no disponible ({exc}); se preserva último live_noaa.json.", file=sys.stderr)
        return False


def main() -> int:
    parser = argparse.ArgumentParser(description="Actualizador ligero para GitHub Actions")
    parser.add_argument("--mode", choices=["live_5d", "noaa", "ambos"], default="noaa")
    args = parser.parse_args()
    results = []
    if args.mode in ("live_5d", "ambos"):
        results.append(update_live_5d())
    if args.mode in ("noaa", "ambos"):
        results.append(update_live_noaa())
    return 0 if all(results) else 1


if __name__ == "__main__":
    raise SystemExit(main())
