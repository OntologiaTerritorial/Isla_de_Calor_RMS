/* Esquema interactivo de perfil atmosférico, canopio urbano y 3 cortes transversales reales */
(function () {
  let miniMap = null;
  let miniBase = null;
  let miniLine = null;
  let miniPts = null;
  let activeTrId = 'OE_CLASICO';
  let activePtIdx = 42;

  const CAPAS_INFO = {
    ubl: {
      titulo: 'Capa límite urbana (UBL · Urban Boundary Layer) · Oke (1976, 1987)',
      texto: 'Mesoescala atmosférica situada por encima del nivel promedio de los edificios (entre ~30 m y ~350–600 m de altura). Según el modelo conceptual de Oke (1976, 1987), se deforma por advección del viento y convección térmica: inicia con un <em>escarpe térmico</em> en el borde rural–urbano, forma una <em>meseta</em> sobre la periferia y culmina en un <em>pico</em> sobre los centros consolidados y corredores industriales.',
    },
    ucl: {
      titulo: 'Capa de dosel urbano (UCL · Urban Canopy Layer) · Oke (1981); Stewart & Oke (2012)',
      texto: 'Microclima comprendido entre el suelo pavimentado y la altura promedio de los techos y copas arboladas. Está controlada por la rugosidad edificada, el bajo factor de visión del cielo (<em>SVF</em>) en cañones estrechos (Oke, 1981), el calor almacenado en hormigón/asfalto y la ausencia de evapotranspiración vegetal en zonas compactas (Stewart &amp; Oke, 2012).',
    },
    inversion: {
      titulo: 'Tapa de inversión térmica por subsidencia (Cuenca de Santiago) · Rutllant & Garreaud (1995)',
      texto: 'Fenómeno observado en el 71,4 % de las madrugadas invernales (hasta +4,68 °C más cálido en cerro Lo Prado a 1.068 m que en Pudahuel a 474 m a las 08:00 h). Como documentaron Rutllant y Garreaud (1995) y Muñoz &amp; Undurraga (2010), la subsidencia subtropical y el confinamiento andino actúan como tapadera atmosférica, reduciendo la mezcla vertical y reteniendo calor nocturno y material particulado sobre la cuenca.',
    },
    escarpe: {
      titulo: 'Escarpe térmico urbano–rural y brisa convergente · Oke et al. (2017)',
      texto: 'Zona de transición abrupta en el borde de la ciudad donde la temperatura superficial salta varios grados respecto al valle agrícola irrigado (Oke et al., 2017). Esta diferencia horizontal de presión y densidad induce brisas nocturnas convergentes desde el cinturón agrícola y piedemonte hacia el centro urbano.',
    },
  };

  function ensureMiniMap(pts, ptSel) {
    if (typeof L === 'undefined' || !document.getElementById('miniMapTransecto')) return;
    if (!miniMap) {
      miniMap = L.map('miniMapTransecto', { center: [-33.46, -70.66], zoom: 9, zoomControl: false, attributionControl: false });
      miniBase = L.layerGroup().addTo(miniMap);
      if (window.addCitBasemap) window.addCitBasemap(miniBase, 'esri_gray', null, miniMap);
      else L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}', { maxZoom: 16 }).addTo(miniBase);
    }
    if (miniLine) miniMap.removeLayer(miniLine);
    if (miniPts) miniMap.removeLayer(miniPts);
    const latlngs = pts.map(p => [p.lat, p.lon]);
    miniLine = L.polyline(latlngs, { color: '#b8332a', weight: 4.5, opacity: 0.92 }).addTo(miniMap);
    // Etiquetas extremas Poniente / Oriente–Cordillera y clic directo en línea para saltar al sector más cercano
    if (latlngs.length >= 2) {
      const pIni = latlngs[0];
      const pFin = latlngs[latlngs.length - 1];
      const lblIni = activeTrId === 'NS_CORREDOR' ? 'Norte' : 'Poniente';
      const lblFin = activeTrId === 'NS_CORREDOR' ? 'Sur' : 'Oriente–Cordillera';
      const gEnds = L.layerGroup([
        L.marker(pIni, { interactive: false, icon: L.divIcon({ className: '', html: `<span class="cit-annot" style="font-size:0.62rem;">${lblIni}</span>`, iconSize: null, iconAnchor: [16, 18] }) }),
        L.marker(pFin, { interactive: false, icon: L.divIcon({ className: '', html: `<span class="cit-annot" style="font-size:0.62rem;">${lblFin}</span>`, iconSize: null, iconAnchor: [38, -6] }) }),
      ]).addTo(miniMap);
      miniMap._citEnds && miniMap.removeLayer(miniMap._citEnds);
      miniMap._citEnds = gEnds;
    }
    miniLine.on('click', (e) => {
      if (!e.latlng || !pts.length) return;
      let bestI = 0, minD = 1e9;
      for (let i = 0; i < pts.length; i++) {
        const d = (pts[i].lat - e.latlng.lat) ** 2 + (pts[i].lon - e.latlng.lng) ** 2;
        if (d < minD) { minD = d; bestI = i; }
      }
      const esc = (document.getElementById('selEscenarioPerfil') || {}).value || 'noche_verano';
      window.seleccionarEstacionPerfil(activeTrId, bestI, esc, false);
    });
    const markCoord = ptSel ? [ptSel.lat, ptSel.lon] : latlngs[0];
    miniPts = L.circleMarker(markCoord, { radius: 6, color: '#003865', weight: 2.5, fillColor: '#ffffff', fillOpacity: 1 }).addTo(miniMap);
    setTimeout(() => { miniMap.invalidateSize(); miniMap.fitBounds(miniLine.getBounds(), { paddingTopLeft: [28, 34], paddingBottomRight: [28, 24] }); }, 80);
  }

  function fEs(v, d = 1) {
    if (v === null || v === undefined || Number.isNaN(Number(v))) return '—';
    return Number(v).toLocaleString('es-CL', { minimumFractionDigits: d, maximumFractionDigits: d }).replace(/-/g, '−');
  }
  function sgEs(v, d = 1) {
    if (v === null || v === undefined || Number.isNaN(Number(v))) return '—';
    const n = Number(v);
    return `${n >= 0 ? '+' : '−'}${Math.abs(n).toLocaleString('es-CL', { minimumFractionDigits: d, maximumFractionDigits: d })}`;
  }

  function actualizarIndicadorSector(tr, idx) {
    const lbl = document.getElementById('lblPerfilSector');
    const p = tr && tr.puntos ? tr.puntos[idx] : null;
    if (lbl && p) lbl.textContent = `Sector ${idx + 1}/${tr.puntos.length}: km ${fEs(p.km, 1)} · ${p.comuna}`;
  }

  window.mostrarPopupCapa = function (key, extraHtml = '') {
    const c = CAPAS_INFO[key];
    const el = document.getElementById('popupPerfilAtm');
    if (!el || !c) return;
    el.innerHTML = `<strong style="color:#003865;">${c.titulo}</strong><br/><span>${c.texto}</span>${extraHtml}`;
  };

  window.seleccionarEstacionPerfil = function (trId, idx, esc, fromMove) {
    const D = window.CIT_ICU_DATA;
    const tr = (D && D.transectos_verticales || []).find(t => t.id === trId);
    if (!tr || !tr.puntos[idx]) return;
    activeTrId = trId;
    activePtIdx = idx;
    const p = tr.puntos[idx];
    const aire = esc === 'dia_verano' ? p.aire_ver_dia : esc === 'invierno_inv' ? p.aire_inv_mad : p.aire_ver_noc;
    const el = document.getElementById('popupPerfilAtm');
    const esNucleo = p.suhi_26 >= 3.0 ? 'Núcleo cálido urbano/industrial' : p.suhi_26 <= 0.5 ? 'Corredor fresco o valle irrigado' : 'Tejido mixto o transición';
    // Comparativa frente a la mediana del propio corte transversal + vínculo directo al Visor H3
    const suhis = tr.puntos.map(x => Number(x.suhi_26)).filter(v => isFinite(v)).sort((a, b) => a - b);
    const medCut = suhis.length ? suhis[Math.floor(suhis.length / 2)] : 0;
    const dMed = Number(p.suhi_26) - medCut;
    const normStr = s => String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    const comRow = (D.comunas_tabla || []).find(c => normStr(c.nom_com) === normStr(p.comuna));
    const linkVisor = comRow ? `visor.html?comuna=${comRow.cod_com}&cap=sec4` : 'visor.html?cap=sec4';
    el.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;flex-wrap:wrap;margin-bottom:0.25rem;">
        <strong style="color:#003865;">Estación del perfil: km ${fEs(p.km, 1)} · Comuna ${p.comuna} (${esNucleo})</strong>
        <a href="${linkVisor}" class="btn btn-sm btn-navy no-print">Explorar esta comuna en Visor H3 ↗</a>
      </div>
      <strong>Topografía y materialidad:</strong> cota ${fEs(p.z_m, 0)} m s. n. m. · dosel estimado ${fEs(p.canopio_m, 1)} m · impermeabilidad relativa (proxy espectral) ${fEs(p.imp_94_pct, 1)} % (1994) → <strong>${fEs(p.imp_26_pct, 1)} % (2026)</strong> · NDVI ${fEs(p.ndvi_25, 2)} · densidad ${fEs(p.dens_hab_ha, 1)} hab./ha.<br/>
      <strong>Respuesta térmica medida:</strong> anomalía superficial SUHI ${p.suhi_94 != null ? sgEs(p.suhi_94, 1) : '—'} °C (1994) → <strong>${sgEs(p.suhi_26, 1)} °C (2026)</strong> (<strong>${sgEs(dMed, 1)} °C</strong> respecto de la mediana de este corte: ${sgEs(medCut, 1)} °C) · SUHI 30 m 2025: ${sgEs(p.suhi_30m_25, 1)} °C · temperatura aire escenario activo: <strong>${fEs(aire, 1)} °C</strong>.
    `;
    if (miniPts && p.lat && p.lon) miniPts.setLatLng([p.lat, p.lon]);
    actualizarIndicadorSector(tr, idx);
    if (!fromMove) window.renderPerfilTransversal(true);
  };

  window.moverEstacionPerfil = function (delta) {
    const D = window.CIT_ICU_DATA;
    const trId = (document.getElementById('selTransecto') || {}).value || activeTrId;
    const esc = (document.getElementById('selEscenarioPerfil') || {}).value || 'noche_verano';
    const tr = (D && D.transectos_verticales || []).find(t => t.id === trId);
    if (!tr || !tr.puntos.length) return;
    const nextIdx = (activePtIdx + delta + tr.puntos.length) % tr.puntos.length;
    window.seleccionarEstacionPerfil(trId, nextIdx, esc, false);
  };

  window.renderPerfilTransversal = function (keepIndex = false) {
    const D = window.CIT_ICU_DATA;
    const svg = document.getElementById('svgPerfilCiudad');
    if (!D || !D.transectos_verticales || !svg) return;
    const trId = (document.getElementById('selTransecto') || {}).value || 'OE_CLASICO';
    const esc = (document.getElementById('selEscenarioPerfil') || {}).value || 'noche_verano';
    const tr = D.transectos_verticales.find(t => t.id === trId) || D.transectos_verticales[0];
    if (!tr) return;
    if (!keepIndex || trId !== activeTrId) {
      activeTrId = trId;
      activePtIdx = Math.min(Math.floor(tr.puntos.length * 0.45), tr.puntos.length - 1);
    }
    document.getElementById('descTransecto').textContent = String(tr.descripcion || '').replace(/Cerro Lo Prado/g, 'cerro Lo Prado');

    const pts = tr.puntos;
    ensureMiniMap(pts, pts[activePtIdx]);
    actualizarIndicadorSector(tr, activePtIdx);

    const W = 920, H = 395, xL = 62, xR = 894, yTop = 44, yTerrBase = 278, yDataBot = 358;
    const xMap = km => xL + (km / tr.long_km) * (xR - xL);
    const zMin = 350, zMax = Math.max(1260, ...pts.map(p => p.z_m));
    const yTerr = z => yTerrBase - ((Math.max(zMin, Math.min(zMax, z)) - zMin) / (zMax - zMin)) * 115;

    const domoPts = pts.map(p => {
      const yBase = yTerr(p.z_m) - p.canopio_m * 1.45;
      const boost = esc === 'noche_verano' ? (p.urb ? 44 : 10) + Math.max(0, p.suhi_26) * 4.5 : esc === 'dia_verano' ? (p.urb ? 62 : 16) + Math.max(0, p.suhi_26) * 5.2 : (p.urb ? 24 : 5) + Math.max(0, p.suhi_26) * 2.2;
      return `${xMap(p.km).toFixed(1)},${Math.max(yTop + 8, yBase - boost).toFixed(1)}`;
    });

    const terrPoly = [`${xL},${yTerrBase}`].concat(pts.map(p => `${xMap(p.km).toFixed(1)},${yTerr(p.z_m).toFixed(1)}`)).concat([`${xR},${yTerrBase}`]).join(' ');
    const ublPoly = domoPts.join(' ') + ' ' + pts.slice().reverse().map(p => `${xMap(p.km).toFixed(1)},${yTerr(p.z_m).toFixed(1)}`).join(' ');

    const edifSvg = pts.map((p, i) => {
      const xp = xMap(p.km), yt = yTerr(p.z_m);
      if (p.urb && p.canopio_m >= 2) {
        const bh = Math.max(4, p.canopio_m * 1.55);
        const col = p.suhi_26 >= 3.5 ? '#7f1d1d' : p.suhi_26 >= 1.5 ? '#475569' : '#64748b';
        return `<rect x="${(xp - 3.2).toFixed(1)}" y="${(yt - bh).toFixed(1)}" width="6.4" height="${bh.toFixed(1)}" fill="${col}" opacity="0.9" onclick="seleccionarEstacionPerfil('${tr.id}',${i},'${esc}')"><title>${p.comuna} (km ${fEs(p.km, 1)}) · SUHI ${sgEs(p.suhi_26, 1)} °C</title></rect>`;
      } else if (p.ndvi_25 >= 0.35) {
        return `<circle cx="${xp.toFixed(1)}" cy="${(yt - 4).toFixed(1)}" r="3.4" fill="#0e7490" opacity="0.85" onclick="seleccionarEstacionPerfil('${tr.id}',${i},'${esc}')"><title>${p.comuna} vegetado (NDVI ${fEs(p.ndvi_25, 2)})</title></circle>`;
      }
      return '';
    }).join('');

    const suhiY = v => 352 - ((Math.max(-5, Math.min(11, v)) + 5) / 16) * 48;
    const sLine26 = pts.map(p => `${xMap(p.km).toFixed(1)},${suhiY(p.suhi_26).toFixed(1)}`).join(' ');
    const sLine94 = pts.filter(p => p.suhi_94 !== null).map(p => `${xMap(p.km).toFixed(1)},${suhiY(p.suhi_94).toFixed(1)}`).join(' ');

    const normHito = txt => String(txt || '')
      .replace('Borde Norte', 'Borde norte')
      .replace('Quilicura Industrial', 'Quilicura industrial')
      .replace('Buin Valle Irrigado', 'Buin valle irrigado')
      .replace('Valle Poniente', 'Valle poniente')
      .replace('Vitacura Arborizada', 'Vitacura arborizada')
      .replace('Parque Metropolitano (Oasis)', 'Parque Metropolitano (oasis)')
      .replace('Cerro Lo Prado', 'cerro Lo Prado');

    const hitosSvg = tr.hitos.map(h => {
      const hx = xMap(h.km);
      return `<line x1="${hx.toFixed(1)}" y1="28" x2="${hx.toFixed(1)}" y2="${yTerrBase}" stroke="#cbd5e1" stroke-dasharray="3 3"/><text x="${hx.toFixed(1)}" y="21" text-anchor="middle" font-size="9.5" font-weight="700" fill="#334155">${normHito(h.etiqueta)}</text>`;
    }).join('');

    const invBand = esc === 'invierno_inv'
      ? `<rect x="${xL}" y="76" width="${xR - xL}" height="38" fill="#b45309" fill-opacity="0.14" stroke="#b45309" stroke-dasharray="5 3" onclick="mostrarPopupCapa('inversion')"/><text x="475" y="99" text-anchor="middle" font-size="11" font-weight="700" fill="#92400e" onclick="mostrarPopupCapa('inversion')">Tapa de inversión térmica invernal (clic para ver detalle)</text>`
      : '';

    const elevTicks = [400, 800, 1200].filter(z => z <= zMax + 40).map(z => {
      const yz = yTerr(z);
      return `<line x1="${xL - 4}" y1="${yz.toFixed(1)}" x2="${xR}" y2="${yz.toFixed(1)}" stroke="#e2e8f0" stroke-width="0.9"/><text x="${xL - 7}" y="${(yz + 3).toFixed(1)}" text-anchor="end" font-size="8.8" fill="#475569">${z.toLocaleString('es-CL')} m</text>`;
    }).join('');
    const sectorDots = pts.map((p, i) => (i % Math.max(1, Math.floor(pts.length / 8)) === 0 ? `<circle class="perfil-dot-badge" cx="${xMap(p.km).toFixed(1)}" cy="${(yTerr(p.z_m) - 2).toFixed(1)}" r="3.4" fill="#ffffff" stroke="#003865" stroke-width="1.4" opacity="0.85" onclick="seleccionarEstacionPerfil('${tr.id}',${i},'${esc}')"><title>${p.comuna} · km ${fEs(p.km, 1)} · clic para inspeccionar</title></circle>` : '')).join('');
    const airePts = pts.map((p, i) => `<circle cx="${xMap(p.km).toFixed(1)}" cy="${(yTerr(p.z_m) - 2).toFixed(1)}" r="5" fill="transparent" onclick="seleccionarEstacionPerfil('${tr.id}',${i},'${esc}')"/>`).join('');
    const pSel = pts[activePtIdx];
    const selMarker = pSel ? `<line x1="${xMap(pSel.km).toFixed(1)}" y1="30" x2="${xMap(pSel.km).toFixed(1)}" y2="${yDataBot + 14}" stroke="#003865" stroke-width="1.3" stroke-dasharray="2 2"/><circle cx="${xMap(pSel.km).toFixed(1)}" cy="${(yTerr(pSel.z_m) - 3).toFixed(1)}" r="5.8" fill="#ffffff" stroke="#003865" stroke-width="2.5"/>` : '';

    const minUblY = Math.min(...domoPts.map(pt => parseFloat(pt.split(',')[1])));
    const yUblLbl = esc === 'invierno_inv' ? 131 : Math.max(43, minUblY - 9);
    const urbPt = pts.find(p => p.urb) || pts[Math.floor(pts.length * 0.25)];
    const escX = xMap(urbPt.km);
    const escY = yTerr(urbPt.z_m) - 6;

    svg.innerHTML = `
      <defs><linearGradient id="ublGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#b8332a" stop-opacity="0.08"/><stop offset="100%" stop-color="#b8332a" stop-opacity="0.32"/></linearGradient></defs>
      ${elevTicks}
      <text x="12" y="206" transform="rotate(-90 12 206)" text-anchor="middle" font-size="8.6" font-weight="700" fill="#475569">Altitud (m s. n. m.)</text>
      <text x="${xR - 4}" y="44" text-anchor="end" font-size="8.5" fill="#64748b" font-style="italic">Exageración vertical ~25×</text>
      ${hitosSvg}
      ${invBand}
      <polygon data-perfil-hit="1" points="${ublPoly}" fill="url(#ublGrad)" stroke="#b8332a" stroke-width="1.6" onclick="mostrarPopupCapa('ubl')"/>
      <g data-perfil-hit="1" onclick="mostrarPopupCapa('ubl')">
        <rect x="275" y="${(yUblLbl - 12).toFixed(1)}" width="408" height="17" rx="4" fill="#ffffff" fill-opacity="0.95" stroke="#f5c2c0" stroke-width="1"/>
        <circle cx="287" cy="${(yUblLbl - 3.5).toFixed(1)}" r="3.5" fill="#b8332a"/>
        <text x="485" y="${yUblLbl.toFixed(1)}" text-anchor="middle" font-size="11" font-weight="700" fill="#7f1d1d">Capa límite urbana (UBL) · Clic para física vertical</text>
      </g>
      <polygon points="${terrPoly}" fill="#dce3ec" stroke="#4b5b70" stroke-width="1.3"/>
      ${edifSvg}
      <g data-perfil-hit="1" onclick="mostrarPopupCapa('escarpe')">
        <line x1="164" y1="${yTerrBase - 98}" x2="${escX.toFixed(1)}" y2="${escY.toFixed(1)}" stroke="#003865" stroke-width="1.3" stroke-dasharray="3 3"/>
        <rect x="78" y="${yTerrBase - 115}" width="170" height="17" rx="4" fill="#ffffff" fill-opacity="0.96" stroke="#b8c5d6" stroke-width="1"/>
        <circle cx="90" cy="${yTerrBase - 106.5}" r="3.3" fill="#003865"/>
        <text x="169" y="${yTerrBase - 103}" text-anchor="middle" font-size="10" font-weight="700" fill="#003865">↘ Escarpe térmico (clic)</text>
      </g>
      <g data-perfil-hit="1" onclick="mostrarPopupCapa('ucl')">
        <rect x="304" y="${yTerrBase - 18}" width="350" height="16" rx="4" fill="#ffffff" fill-opacity="0.92" stroke="#cbd5e1" stroke-width="0.9"/>
        <circle cx="316" cy="${yTerrBase - 10}" r="3.2" fill="#334155"/>
        <text x="485" y="${yTerrBase - 6}" text-anchor="middle" font-size="10" font-weight="700" fill="#0b172a">Capa de dosel urbano (UCL) · Clic o navegue sectores</text>
      </g>
      ${sectorDots}
      ${selMarker}
      ${airePts}
      <rect x="${xL}" y="${yTerrBase + 6}" width="${xR - xL}" height="90" rx="3" fill="#ffffff" stroke="#dce3ec"/>
      <text x="16" y="${yTerrBase + 52}" transform="rotate(-90 16 ${yTerrBase + 52})" text-anchor="middle" font-size="8.6" font-weight="700" fill="#003865">SUHI (°C)</text>
      <line x1="${xL}" y1="${suhiY(0).toFixed(1)}" x2="${xR}" y2="${suhiY(0).toFixed(1)}" stroke="#cbd5e1" stroke-width="1" stroke-dasharray="3 3"/>
      <text x="${xL - 6}" y="${(suhiY(6) + 3).toFixed(1)}" text-anchor="end" font-size="8.5" fill="#64748b">+6</text>
      <text x="${xL - 6}" y="${(suhiY(0) + 3).toFixed(1)}" text-anchor="end" font-size="8.5" fill="#64748b">0</text>
      <text x="${xL - 6}" y="${(suhiY(-3) + 3).toFixed(1)}" text-anchor="end" font-size="8.5" fill="#64748b">−3</text>
      <polyline points="${sLine94}" fill="none" stroke="#94a3b8" stroke-width="1.4" stroke-dasharray="4 3"/>
      <polyline points="${sLine26}" fill="none" stroke="#b8332a" stroke-width="2.1"/>
      <text x="${xL + 8}" y="${yTerrBase + 20}" font-size="9.5" font-weight="700" fill="#b8332a">— SUHI 2026 (°C)</text>
      <text x="${xL + 118}" y="${yTerrBase + 20}" font-size="9.5" fill="#4b5b70">-- SUHI 1994 (°C)</text>
      <text x="${xR - 8}" y="${yTerrBase + 20}" text-anchor="end" font-size="9.5" fill="#475569">Distancia total: ${fEs(tr.long_km, 1)} km (${pts.length} puntos reales)</text>
    `;
  };
})();
