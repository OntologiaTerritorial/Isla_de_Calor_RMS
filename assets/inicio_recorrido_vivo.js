/* Recorrido guiado (5 paradas) + Buscador "Tu comuna en 60 segundos" para index.html */
(function () {
  'use strict';

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtNumEs = (val, d = 1) => {
    const f = Math.pow(10, d);
    const rounded = Math.round((Math.abs(Number(val)) + 1e-9) * f) / f;
    const parts = rounded.toFixed(d).split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return parts.join(',');
  };
  const fmt = (v, d = 1) => (v === null || v === undefined || !isFinite(Number(v))) ? '—' : `${Number(v) < 0 ? '−' : ''}${fmtNumEs(v, d)}`;
  const sg = (v, d = 1) => (v === null || v === undefined || !isFinite(Number(v))) ? '—' : `${Number(v) >= 0 ? '+' : '−'}${fmtNumEs(v, d)}`;
  const fmtInt = (v) => (v === null || v === undefined || !isFinite(Number(v))) ? '—' : Math.round(Number(v)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const titleEs = (s) => {
    const minus = new Set(['de', 'del', 'la', 'las', 'el', 'los', 'y']);
    return String(s || '').trim().toLowerCase().split(/\s+/).map((w, i) =>
      (i > 0 && minus.has(w)) ? w : (w.charAt(0).toUpperCase() + w.slice(1))
    ).join(' ');
  };
  const sortKey = (s) => String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

  if (!window.showToast) {
    window.showToast = function (msg) {
      const el = document.getElementById('toastMsg');
      if (!el) return;
      el.textContent = msg;
      el.style.display = 'block';
      clearTimeout(window._homeToastTimer);
      window._homeToastTimer = setTimeout(() => { el.style.display = 'none'; }, 2800);
    };
  }

  /* =====================================================================
     BLOQUE B · TU COMUNA EN 60 SEGUNDOS (52 comunas, 100% data-driven)
     ===================================================================== */
  function sparklineSvg(fechas, vals) {
    if (!Array.isArray(vals) || vals.length < 2) return '';
    const clean = vals.map(v => Number(v));
    const minV = Math.min(...clean) - 0.6;
    const maxV = Math.max(...clean) + 0.6;
    const span = Math.max(maxV - minV, 1);
    const W = 210, H = 56, padX = 8, plotTop = 6, plotBot = 38;
    const pts = clean.map((v, i) => {
      const x = padX + (i / (clean.length - 1)) * (W - 2 * padX);
      const y = plotBot - ((v - minV) / span) * (plotBot - plotTop);
      return [x, y, v, fechas[i]];
    });
    const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
    const area = `${d} L${pts[pts.length - 1][0].toFixed(1)},${plotBot + 2} L${pts[0][0].toFixed(1)},${plotBot + 2} Z`;
    const dots = pts.map(p => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.6" fill="#8a2c1c"><title>${p[3]}: ${fmt(p[2], 1)} °C</title></circle>`).join('');
    return `<svg class="hc-spark" viewBox="0 0 ${W} ${H}" role="img" aria-label="Trayectoria térmica 1994 a 2026">`
      + `<path d="${area}" fill="rgba(184,51,42,0.10)"/>`
      + `<path d="${d}" fill="none" stroke="#8a2c1c" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`
      + `${dots}`
      + `<text x="${padX}" y="${H - 3}" font-size="8.5" fill="#4b5b70" font-family="JetBrains Mono,monospace">${fechas[0]}: ${fmt(clean[0], 1)}°</text>`
      + `<text x="${W - padX}" y="${H - 3}" text-anchor="end" font-size="8.5" fill="#7f1d1d" font-weight="700" font-family="JetBrains Mono,monospace">${fechas[fechas.length - 1]}: ${fmt(clean[clean.length - 1], 1)}°</text>`
      + `</svg>`;
  }

  function lecturaSinteticaComuna(cm, nocheVal, liveC) {
    const nom = titleEs(cm.nom_com);
    const dia = Number(cm.suhi_2026);
    const noc = nocheVal !== null ? Number(nocheVal) : null;
    let p1 = '';
    if (noc !== null && noc >= 2.5 && dia <= 3.0) {
      p1 = `${nom} presenta un perfil marcadamente nocturno: de día modera su temperatura superficial (${sg(dia, 2)} °C frente al valle regado), pero de noche atrapa calor en su tejido edificado (${sg(noc, 2)} °C en MODIS noche).`;
    } else if (dia >= 5.0 && noc !== null && noc >= 1.8) {
      p1 = `${nom} acumula carga térmica en ambos turnos: supera al valle irrigado en ${sg(dia, 2)} °C durante la mañana satelital y mantiene ${sg(noc, 2)} °C tras el ocaso.`;
    } else if (dia >= 4.0) {
      p1 = `${nom} concentra su exceso térmico en el turno diurno (${sg(dia, 2)} °C sobre el valle irrigado, con brecha interna a 30 m de ${fmt(cm.brecha_30m, 1)} °C).`;
    } else if (dia <= 1.2 && (noc === null || noc <= 0.5)) {
      p1 = `${nom} conserva amortiguación agrícola o vegetada frente al núcleo urbano (${sg(dia, 2)} °C de día${noc !== null ? ` y ${sg(noc, 2)} °C de noche` : ''}), aunque acumuló ${sg(cm.dt94_26, 2)} °C entre 1994 y 2026.`;
    } else {
      p1 = `${nom} registra ${sg(dia, 2)} °C en superficie diurna frente al valle regado${noc !== null ? ` y ${sg(noc, 2)} °C en superficie nocturna` : ''}, con un cambio neto de ${sg(cm.dt94_26, 2)} °C desde 1994.`;
    }
    const p2 = (liveC && liveC.tx5 !== undefined)
      ? ` En el pronóstico del aire para esta semana alcanza ${fmt(liveC.tx5, 1)} °C de máxima y ${fmt(liveC.tn5, 1)} °C de mínima (${sg(liveC.dtn, 1)} °C frente a su umbral P90 nocturno).`
      : '';
    return p1 + p2;
  }

  function initBuscadorComuna() {
    const M = window.CIT_COMUNAS_MINI;
    const L = window.CIT_INICIO_LIVE || { comunas: {} };
    const sel = document.getElementById('selHomeComuna');
    const card = document.getElementById('homeComunaCard');
    if (!M || !Array.isArray(M.comunas_hist) || !sel || !card) return;

    const hist = M.comunas_hist.slice().sort((a, b) => sortKey(a.nom_com).localeCompare(sortKey(b.nom_com)));
    const fechas = M.fechas || ['1994', '2002', '2011', '2014', '2017', '2022', '2026'];
    const modisNoche = M.modis_comunas_noche || {};

    const rankDia = M.comunas_hist.slice().sort((a, b) => (b.suhi_2026 ?? -99) - (a.suhi_2026 ?? -99));
    const rankNoche = Object.entries(modisNoche).sort((a, b) => b[1] - a[1]);

    sel.innerHTML = hist.map(cm =>
      `<option value="${cm.cod_com}">${esc(titleEs(cm.nom_com))} (${fmtInt(cm.pob)} hab.)</option>`
    ).join('');

    function renderComuna(cod) {
      const cm = hist.find(x => String(x.cod_com) === String(cod)) || hist[0];
      if (!cm) return;
      sel.value = String(cm.cod_com);
      document.querySelectorAll('.hc-chip').forEach(b => {
        b.classList.toggle('is-active', String(b.dataset.cod) === String(cm.cod_com));
      });

      const keyNom = String(cm.nom_com || '').toUpperCase();
      const noc = (modisNoche[keyNom] !== undefined) ? Number(modisNoche[keyNom]) : null;
      const rDia = rankDia.findIndex(x => x.cod_com === cm.cod_com) + 1;
      const rNoc = noc !== null ? (rankNoche.findIndex(x => x[0] === keyNom) + 1) : null;
      const liveC = (L.comunas || {})[String(cm.cod_com)] || null;

      const pctDia = Math.max(4, Math.min(100, ((Number(cm.suhi_2026) + 2) / 13) * 100));
      const pctNoc = noc !== null ? Math.max(4, Math.min(100, ((noc + 2) / 6.5) * 100)) : 0;

      const rcTxt = liveC && liveC.rc > 0
        ? `${fmtInt(liveC.rc)} hab. en riesgo compuesto${liveC.rt > 0 ? ` (${fmtInt(liveC.rt)} riesgo triple)` : ''}`
        : 'Sin hexágonos H3 R8 en riesgo compuesto olas × HH';
      const e3Txt = cm.ha_e3 > 0
        ? `Cartera E3: ${fmt(cm.ha_e3, 1)} ha (${fmt(cm.delta_e3, 2)} °C est.)`
        : `Sensibilidad verde local: ${fmt(cm.pend_ndvi, 2)} °C / +0,10 NDVI`;

      const pronChip = (liveC && liveC.tx5 !== undefined)
        ? `<div class="hc-live-strip">
             <span class="hc-live-tag">Aire 2 m · ${esc(L.ventana || 'Próx. 5 días')}</span>
             <span>Máx. <strong>${fmt(liveC.tx5, 1)} °C</strong> (${sg(liveC.dtx, 1)} °C vs. P90)</span>
             <span>Mín. <strong>${fmt(liveC.tn5, 1)} °C</strong> (${sg(liveC.dtn, 1)} °C vs. P90)</span>
             <span>Madrugada 00–05 h: <strong>${fmt(liveC.t05, 1)} °C</strong></span>
           </div>`
        : '';

      card.innerHTML = `
        <div class="hc-top">
          <div>
            <div class="hc-kicker">${esc(titleEs(cm.nom_prov))} · Censo 2024: ${fmtInt(cm.pob)} hab. · ${fmtInt(cm.n_hex)} hexágonos H3</div>
            <h3>${esc(titleEs(cm.nom_com))}</h3>
          </div>
          <span class="hc-phase-pill">${esc(cm.fase || 'Perfil 30 m')}</span>
        </div>
        ${pronChip}
        <div class="hc-grid">
          <div class="hc-metric">
            <span class="hc-m-lbl">Superficie diurna · Landsat 30 m (2026)</span>
            <strong class="hc-m-val">${sg(cm.suhi_2026, 2)} °C</strong>
            <div class="hc-bar"><span style="width:${pctDia.toFixed(0)}%;background:var(--cit-heat);"></span></div>
            <span class="hc-m-sub">Frente a valle irrigado · Puesto #${rDia}/52 · Brecha interna ${fmt(cm.brecha_30m, 1)} °C</span>
          </div>
          <div class="hc-metric">
            <span class="hc-m-lbl">Superficie nocturna · MODIS 1 km (2000–2026)</span>
            <strong class="hc-m-val">${noc !== null ? `${sg(noc, 2)} °C` : '—'}</strong>
            <div class="hc-bar"><span style="width:${pctNoc.toFixed(0)}%;background:var(--cit-navy);"></span></div>
            <span class="hc-m-sub">${rNoc ? `Puesto #${rNoc}/52 tras el ocaso` : 'Sin serie MODIS'} · Impermeable ${fmt(cm.imp26, 0)} % (proxy)</span>
          </div>
          <div class="hc-metric">
            <span class="hc-m-lbl">Cambio en cuatro décadas (1994–2026)</span>
            <strong class="hc-m-val">${sg(cm.dt94_26, 2)} °C</strong>
            ${sparklineSvg(fechas, cm.tst520)}
            <span class="hc-m-sub">Quiebre Pettitt 42a: ${cm.anio_pettitt_42y || 'n.s.'} (${sg(cm.delta_pettitt_42y, 2)} °C) · Invierno JJA ${sg(cm.suhi_42y_jja, 2)} °C</span>
          </div>
          <div class="hc-metric">
            <span class="hc-m-lbl">Personas expuestas y mitigación</span>
            <strong class="hc-m-val">${fmtInt(cm.pob_hh)} hab. en isla HH</strong>
            <span class="hc-m-sub">${fmt(cm.pct_hh, 1)} % comunal (${fmtInt(cm.pob_vuln_hh)} niños y 60+) · ${rcTxt}</span>
            <span class="hc-m-sub" style="margin-top:0.26rem;color:var(--cit-navy);font-weight:600;">${e3Txt}</span>
          </div>
        </div>
        <p class="hc-read">${esc(lecturaSinteticaComuna(cm, noc, liveC))}</p>
        <div class="hc-actions no-print">
          <a href="visor.html?comuna=${cm.cod_com}" class="btn btn-sm btn-navy">Explorar ${esc(titleEs(cm.nom_com))} en Visor H3 →</a>
          <button type="button" class="btn btn-sm" onclick="window.abrirFichaComunal && window.abrirFichaComunal('${cm.cod_com}')">Abrir ficha imprimible (1 pág.)</button>
          <a href="olas.html#bloque-riesgo" class="btn btn-sm">Riesgo con olas DMC</a>
          <span class="hc-trace-link">Fuentes: <a href="monografia.html?cap=sec3">Cap. 3 (piel/noche)</a> · <a href="monografia.html?cap=sec6">Cap. 6 (Censo y E3)</a> · <a href="datos.html">CSV abiertos</a></span>
        </div>`;
    }

    sel.addEventListener('change', () => renderComuna(sel.value));
    document.querySelectorAll('.hc-chip').forEach(btn => {
      btn.addEventListener('click', () => renderComuna(btn.dataset.cod));
    });

    // Inicia en Quilicura o en parámetro ?comuna= si el enlace trae comuna directa
    let initCod = '13125';
    try {
      const sp = new URLSearchParams(window.location.search);
      const cParam = sp.get('comuna');
      if (cParam && hist.some(x => String(x.cod_com) === String(cParam))) initCod = cParam;
    } catch (_) {}
    renderComuna(initCod);
  }

  /* =====================================================================
     BLOQUE C · RECORRIDO GUIADO EN 5 PARADAS (COPA DE MARTINI)
     ===================================================================== */
  let curStep = 0;
  let stop1Mode = 'dia';
  let stop2Base = '1961-1990';

  function renderStop1Visual() {
    const M = window.CIT_COMUNAS_MINI;
    if (!M) return '';
    const modis = M.modis_comunas_noche || {};
    const cods = ['13125', '13128', '13124', '13102', '13101', '13114', '13120', '13123'];
    const rows = cods.map(c => M.comunas_hist.find(x => String(x.cod_com) === c)).filter(Boolean).map(cm => ({
      nom: titleEs(cm.nom_com),
      dia: Number(cm.suhi_2026),
      noche: Number(modis[String(cm.nom_com).toUpperCase()] ?? 0),
    }));
    const sorted = rows.slice().sort((a, b) => (stop1Mode === 'dia' ? (b.dia - a.dia) : (b.noche - a.noche)));
    const maxV = stop1Mode === 'dia' ? 8.5 : 4.4;
    const bars = sorted.map(r => {
      const val = stop1Mode === 'dia' ? r.dia : r.noche;
      const pct = Math.max(4, Math.min(100, (Math.max(val, 0) / maxV) * 100));
      const col = stop1Mode === 'dia'
        ? (val >= 5 ? '#8a2c1c' : val >= 3 ? '#d97706' : '#4b8ea8')
        : (val >= 2.8 ? '#7f1d1d' : val >= 2.0 ? '#b8332a' : '#3b6e9c');
      return `<div class="tour-bar-row">
        <span class="tbr-lbl">${esc(r.nom)}</span>
        <div class="tbr-track"><div class="tbr-fill" style="width:${pct.toFixed(1)}%;background:${col};"></div></div>
        <span class="tbr-val mono">${sg(val, 2)} °C</span>
      </div>`;
    }).join('');
    return `
      <div class="tour-vis-head">
        <div class="tour-seg-group" role="group" aria-label="Elegir turno del gráfico">
          <button type="button" class="tour-seg-btn${stop1Mode === 'dia' ? ' active' : ''}" data-s1="dia">Día · Landsat 30 m (~10:30 h)</button>
          <button type="button" class="tour-seg-btn${stop1Mode === 'noche' ? ' active' : ''}" data-s1="noche">Noche · MODIS 1 km (~01:30 h)</button>
        </div>
      </div>
      <div class="tour-bars-wrap">${bars}</div>
      <p class="tour-vis-cap">${stop1Mode === 'dia'
        ? 'Superficie diurna (Landsat 2026 frente a valle irrigado): predominan polos industriales y suelos sellados del eje norponiente.'
        : 'Superficie nocturna (MODIS 2000–2026; r = 0,9478 frente al aire 00–05 h): el máximo se desplaza a los cañones edificados del eje centro-oriente.'}</p>`;
  }

  function renderStop2Visual() {
    const O = window.CIT_OLAS_DATA;
    if (!O || !O.series_oficiales_dmc_1961_2025) return '';
    const qn = O.series_oficiales_dmc_1961_2025['330020'];
    const years = qn.anios || [];
    const oc = qn.oc || [];
    const stripes = years.map((yr, i) => {
      const v = oc[i];
      if (v === null || v === undefined) return '';
      const bg = v === 0 ? '#dbeafe' : v <= 1 ? '#93c5fd' : v <= 2 ? '#fde68a' : v <= 4 ? '#f59e0b' : v <= 6 ? '#dc2626' : '#7f1d1d';
      return `<span class="stripe-cell" style="background:${bg};" title="${yr}: ${v} ola${v === 1 ? '' : 's'} oficial${v === 1 ? '' : 'es'} DMC"></span>`;
    }).join('');

    const sb = (O.q1 && O.q1.shifting_baseline_qn) || [];
    const sel = sb.find(x => x.base === stop2Base) || sb[0] || {};
    const btns = sb.map(x =>
      `<button type="button" class="tour-seg-btn${x.base === stop2Base ? ' active' : ''}" data-s2="${x.base}">Normal ${x.base}</button>`
    ).join('');
    return `
      <div class="tour-vis-sub">Olas oficiales anuales DMC en Quinta Normal (1962–2025 · pase el cursor por cada año)</div>
      <div class="stripes-bar" role="img" aria-label="Franja anual de olas de calor DMC en Quinta Normal entre 1962 y 2025">${stripes}</div>
      <div class="stripes-axis mono"><span>1962</span><span>1980</span><span>2000</span><span>2010 · megasequía</span><span>2025</span></div>
      <div class="tour-sb-box">
        <div class="tour-seg-group" role="group" aria-label="Normal climatológica de referencia">${btns}</div>
        <div class="tour-sb-kpis">
          <div><span class="k">Umbral verano P90</span><strong class="v mono">${fmt(sel.p90_tx_verano_med_c, 2)} °C</strong></div>
          <div><span class="k">Olas/año (2010–2025)</span><strong class="v mono">${fmt(sel.olas_tx_anio_2010_2025, 2)}</strong></div>
          <div><span class="k">Exceso térmico anual</span><strong class="v mono">${fmt(sel.gd_tx_anio_2010_2025, 1)} °C·d</strong></div>
        </div>
      </div>`;
  }

  function renderStop3Visual() {
    const O = window.CIT_OLAS_DATA;
    const pr = (O && O.q2 && O.q2.pruebas_sinergia) || [];
    const pick = (vSub, cSub) => pr.find(x => x.variable.includes(vSub) && x.condicion.includes(cSub)) || {};
    const txDia = pick('máxima diaria', 'Ola diurna');
    const mdDia = pick('madrugada', 'Ola diurna');
    const mdNoc = pick('madrugada', 'Ola nocturna');
    const items = [
      { lbl: 'Tarde (Tmáx) · sin ola vs. ola diurna', a: txDia.med_basal_c ?? 1.39, b: txDia.med_ola_c ?? 1.44, d: txDia.delta_med_c ?? 0.05, meta: 'p = 0,297 · sin amplificación (sube parejo)' },
      { lbl: 'Madrugada 00–05 h · sin ola vs. ola diurna (n = 95)', a: mdDia.med_basal_c ?? 2.03, b: mdDia.med_ola_c ?? 2.61, d: mdDia.delta_med_c ?? 0.58, meta: 'p < 0,00001 · IC 95 % [+0,34; +0,83] °C' },
      { lbl: 'Madrugada 00–05 h · sin ola vs. ola nocturna (n = 36)', a: mdNoc.med_basal_c ?? 2.03, b: mdNoc.med_ola_c ?? 4.01, d: mdNoc.delta_med_c ?? 1.98, meta: 'p = 0,037 · muestra menor (IC 95 % [−0,54; +4,09] °C)' },
    ];
    return `<div class="tour-syn-list">${items.map(it => {
      const pA = Math.min(100, (it.a / 4.4) * 100);
      const pB = Math.min(100, (it.b / 4.4) * 100);
      const hi = it.d >= 0.4;
      return `<div class="tour-syn-item">
        <div class="tsi-head"><strong>${it.lbl}</strong><span class="mono tsi-delta${hi ? ' is-hi' : ''}">Δ ${sg(it.d, 2)} °C</span></div>
        <div class="tsi-pair">
          <div class="tsi-row"><span>Basal</span><div class="tbr-track"><div class="tbr-fill" style="width:${pA.toFixed(1)}%;background:#0e7490;"></div></div><span class="mono">${sg(it.a, 2)} °C</span></div>
          <div class="tsi-row"><span>En ola</span><div class="tbr-track"><div class="tbr-fill" style="width:${pB.toFixed(1)}%;background:${hi ? '#b8332a' : '#b45309'};"></div></div><span class="mono">${sg(it.b, 2)} °C</span></div>
        </div>
        <div class="tsi-meta">${it.meta}</div>
      </div>`;
    }).join('')}</div>`;
  }

  function renderStop4Visual() {
    return `
      <div class="tour-s4-grid">
        <div class="tour-s4-media">
          <img src="gifs/01_archipielago_h3_1994_2026.gif?v=20261226v24" alt="Evolución del archipiélago térmico H3 en Santiago entre 1994 y 2026" />
          <span>Fusión 1994–2026: de 32 a 12 macroislas; núcleo mayor 1.348 → 2.768 ha</span>
        </div>
        <div class="tour-s4-stats">
          <div class="ts4-kpi is-red"><strong class="mono">400.684</strong><span>Residentes en islas críticas HH (escala fina H3 R9 · 76.851 niños y 60+)</span></div>
          <div class="ts4-kpi is-amb"><strong class="mono">210.634 / 70.213</strong><span>Riesgo compuesto HH × olas DMC y riesgo triple con noche MODIS ≥ +2 °C (H3 R8)</span></div>
          <div class="ts4-kpi is-cool"><strong class="mono">3.250 ha</strong><span>Oasis vegetados en el Gran Santiago; se contraen bajo olas (r parcial = −0,438)</span></div>
        </div>
      </div>`;
  }

  function renderStop5Visual() {
    return `
      <div class="tour-s5-grid">
        <div class="ts5-card">
          <span class="ts5-tag">Cartera integrada E3 (Cap. 6)</span>
          <strong class="mono">22.921,1 ha · −0,958 °C</strong>
          <p>Combina arbolado xerófilo/nativo con techos fríos y sombreado; en cuenca semiárida evita prometer prados de alto consumo hídrico.</p>
        </div>
        <div class="ts5-card">
          <span class="ts5-tag">Frontera de expansión (Cap. 7)</span>
          <strong class="mono">13.259,6 ha · AUC 0,950</strong>
          <p>Quintil superior de susceptibilidad de coalescencia validado fuera de muestra (1994–2011 → 2014–2026) sobre el borde del Gran Santiago.</p>
        </div>
      </div>
      <div class="tour-open-links no-print">
        <a href="visor.html" class="btn btn-sm btn-navy">Abrir Visor H3 (13.227 celdas) →</a>
        <a href="olas.html" class="btn btn-sm">Laboratorio Olas DMC</a>
        <a href="monografia.html?cap=sec1" class="btn btn-sm">Monografía desde Tesis 2013</a>
        <a href="datos.html" class="btn btn-sm">36 CSV, GeoJSON y DOI</a>
      </div>`;
  }

  const STOPS = [
    {
      kicker: 'Parada 1 de 5 · Inversión día vs. noche',
      title: 'El mapa del calor urbano se da vuelta tras el ocaso',
      body: 'Con una sola imagen satelital diurna se ve solo la mitad de la historia. A media mañana lideran los techos industriales y suelos sellados del eje norponiente (Quilicura, Renca, Pudahuel). De noche, el secano se enfría rápido y la inercia del hormigón traslada el máximo hacia los cañones edificados del eje centro-oriente (Providencia, Ñuñoa y Las Condes).',
      render: renderStop1Visual,
      trace: 'Cap. 3 · Landsat 30 m (1985–2026) y MODIS noche 1 km (2000–2026, r = 0,9478 vs. aire 00–05 h)',
      href: 'monografia.html?cap=sec3',
      cta: 'Ir al Cap. 3 →',
    },
    {
      kicker: 'Parada 2 de 5 · 65 años oficiales DMC',
      title: 'Las olas de calor se cuadruplicaron y mover la normal oculta parte del salto',
      body: 'Entre 1961–2009 y 2010–2025, las olas oficiales DMC en Quinta Normal pasaron de 0,85 a 3,69 eventos/año (4,32×), mientras el control costero de Santo Domingo casi no varió (1,22×). Al actualizar la normal de 30 años de 1961–1990 a 1991–2020, el umbral P90 sube +1,11 °C y absorbe parte del calentamiento dentro de la nueva normalidad.',
      render: renderStop2Visual,
      trace: 'Cap. 5 y pestaña Olas · Registros oficiales DMC 1961–2025 (n = 65 años)',
      href: 'olas.html#bloque-dmc',
      cta: 'Explorar series DMC →',
    },
    {
      kicker: 'Parada 3 de 5 · Aire urbano bajo olas',
      title: 'De tarde sube toda la cuenca pareja; de madrugada la ciudad amplifica la ola',
      body: 'Sobre 1.004 días de verano pareados a igual cota (520 m), la diferencia de aire urbano frente al valle agrícola casi no varía en la máxima de tarde (p = 0,297). En cambio, entre las 00:00 y 05:00 h la isla atmosférica se ensancha +0,58 °C en olas diurnas y +1,98 °C en olas nocturnas, bloqueando el descanso fisiológico.',
      render: renderStop3Visual,
      trace: 'Cap. 5 · Red DMC 2015–2026 (1.004 días DJF, prueba Mann–Whitney y control por viento/HR)',
      href: 'olas.html#bloque-sinergia',
      cta: 'Ver pruebas completas →',
    },
    {
      kicker: 'Parada 4 de 5 · Territorio y exposición',
      title: 'Los archipiélagos cálidos se funden y los oasis frescos se encogen',
      body: 'En tres décadas las macroislas del Gran Santiago se fusionaron de 32 a 12 componentes y el núcleo mayor duplicó su área. Incluso al descontar la tendencia de 42 años, en veranos con más olas los focos extremos (≥ +4 °C) se expanden (r = +0,425) y los refugios vegetados pierden superficie (r = −0,438).',
      render: renderStop4Visual,
      trace: 'Caps. 3 y 6 · Cubo Data Cube Chile 42 años (30 m) cruzado con Censo 2024',
      href: 'monografia.html?cap=sec6',
      cta: 'Ver exposición Censo 2024 →',
    },
    {
      kicker: 'Parada 5 de 5 · De la tesis 2013 a las decisiones',
      title: 'De una prueba piloto en Antofagasta a un observatorio abierto para actuar',
      body: 'Este sistema nació revisando críticamente una tesis de pregrado de 2013 (Antofagasta) para probar métodos espectrales y espacio-temporales sobre la serie más densa de Chile. Desde aquí puede pasar al visor completo de 25 indicadores, consultar las tablas abiertas o recorrer la monografía en nueve capítulos.',
      render: renderStop5Visual,
      trace: 'Caps. 1, 7 y 8 · DOI 10.5281/zenodo.25769693 · CC BY 4.0 · 36 CSV abiertos',
      href: 'monografia.html?cap=sec8',
      cta: 'Leer balance y decisiones →',
    },
  ];

  function renderTour() {
    const stage = document.getElementById('tourStage');
    if (!stage) return;
    const st = STOPS[curStep];
    document.getElementById('tourCounter').textContent = `Parada ${curStep + 1} de ${STOPS.length}`;
    document.querySelectorAll('.tour-step-btn').forEach(b => {
      const on = Number(b.dataset.step) === curStep;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    const prev = document.getElementById('btnTourPrev');
    const next = document.getElementById('btnTourNext');
    if (prev) prev.disabled = (curStep === 0);
    if (next) next.textContent = (curStep === STOPS.length - 1) ? 'Volver a parada 1 ↺' : 'Siguiente parada →';

    stage.innerHTML = `
      <div class="tour-copy">
        <span class="tour-kicker">${st.kicker}</span>
        <h3>${st.title}</h3>
        <p>${st.body}</p>
        <div class="tour-copy-cta no-print"><a href="${st.href}" class="btn btn-sm btn-navy">${st.cta}</a></div>
      </div>
      <div class="tour-visual">${st.render()}</div>`;

    const tr = document.getElementById('tourTraceBar');
    if (tr) tr.innerHTML = `<span>Trazabilidad: ${st.trace}</span>`;

    stage.querySelectorAll('[data-s1]').forEach(btn => {
      btn.addEventListener('click', () => { stop1Mode = btn.dataset.s1; renderTour(); });
    });
    stage.querySelectorAll('[data-s2]').forEach(btn => {
      btn.addEventListener('click', () => { stop2Base = btn.dataset.s2; renderTour(); });
    });
  }

  function initTour() {
    if (!document.getElementById('tourStage')) return;
    document.querySelectorAll('.tour-step-btn').forEach(btn => {
      btn.addEventListener('click', () => { curStep = Number(btn.dataset.step) || 0; renderTour(); });
    });
    document.getElementById('btnTourPrev')?.addEventListener('click', () => {
      if (curStep > 0) { curStep -= 1; renderTour(); }
    });
    document.getElementById('btnTourNext')?.addEventListener('click', () => {
      curStep = (curStep + 1) % STOPS.length;
      renderTour();
    });
    renderTour();
  }

  document.addEventListener('DOMContentLoaded', () => {
    initBuscadorComuna();
    initTour();
  });
})();
