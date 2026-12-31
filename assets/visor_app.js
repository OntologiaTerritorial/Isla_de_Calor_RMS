/* Controlador modular del Visor H3 (Res 8 · 1994–2026): Canvas + Lentes + LOD rápido */
(function () {
  let B = window.CIT_VISOR_BUNDLE;
  const P = window.CIT_PAL || {
    abyss: '#07111e', navy: '#003865', steel: '#3b6e9c',
    ink: '#0b172a', muted: '#475569', subtle: '#4b5b70',
    heat: '#b8332a', heatDeep: '#7f1d1d', amber: '#b45309', cool: '#0e7490',
  };
  const pLayout = (l) => (window.applyCitPlotLayout ? window.applyCitPlotLayout(l) : l);

  // Paletas perceptualmente coherentes con el sistema visual del observatorio
  const VAR_META = {
    tst_520: { nom: 'TST* normalizada a 520 m (°C)', idx: 1, fmt: 1, unit: '°C', bins: [24, 28, 32, 36, 40], pal: [P.cool, P.steel, '#e2e8f0', '#e69f00', P.heat, P.heatDeep] },
    suhi_irr: { nom: 'SUHI frente a valle irrigado (°C)', idx: 2, fmt: 1, unit: '°C', bins: [-2, 0, 2, 4, 6.5], pal: [P.cool, P.steel, '#e2e8f0', '#e69f00', '#d95f02', P.heatDeep] },
    suhi_sec: { nom: 'SUHI frente a secano natural (°C)', idx: 3, fmt: 1, unit: '°C', bins: [-11, -8, -5, -2, 0], pal: [P.navy, P.steel, '#94a3b8', '#e2e8f0', '#e69f00', P.heat] },
    tst_obs: { nom: 'TST radiométrica observada (°C)', idx: 0, fmt: 1, unit: '°C', bins: [22, 26, 30, 34, 38], pal: [P.cool, P.steel, '#e2e8f0', '#e69f00', P.heat, P.heatDeep] },
    ndvi: { nom: 'NDVI (vigor vegetal)', idx: 4, fmt: 2, unit: '', bins: [0.14, 0.22, 0.30, 0.42, 0.55], pal: [P.heatDeep, '#e69f00', '#e2e8f0', '#94a3b8', P.steel, P.cool] },
    ndbi: { nom: 'NDBI (densidad edificada)', idx: 5, fmt: 2, unit: '', bins: [-0.20, -0.10, 0.0, 0.08, 0.16], pal: [P.cool, P.steel, '#e2e8f0', '#e69f00', '#d95f02', P.heatDeep] },
    mndwi: { nom: 'MNDWI (agua y humedad)', idx: 6, fmt: 2, unit: '', bins: [-0.55, -0.45, -0.35, -0.20, 0.0], pal: [P.amber, '#e69f00', '#e2e8f0', P.steel, P.cool, P.navy] },
    albedo: { nom: 'Albedo superficial (0–1)', idx: 7, fmt: 2, unit: '', bins: [0.10, 0.13, 0.16, 0.20, 0.25], pal: [P.ink, '#334155', '#64748b', '#94a3b8', '#cbd5e1', '#f8fafc'] },
    imp_pct: { nom: '% de superficie impermeable', idx: 8, fmt: 1, unit: '%', bins: [10, 30, 50, 70, 88], pal: ['#e2e8f0', '#cbd5e1', '#94a3b8', '#e69f00', P.heat, P.heatDeep] },
    vel_intra_30m: { nom: 'Velocidad intraurbana 30 m (2014–2025)', isDeriv: true, dIdx: 1, fmt: 2, unit: '°C/déc', bins: [-1.2, -0.4, 0.2, 0.8, 1.8], pal: [P.navy, P.steel, '#e2e8f0', '#e69f00', '#d95f02', P.heatDeep] },
    vel_suhi_30m: { nom: 'Velocidad SUHI vs valle irrigado (30 m)', isDeriv: true, dIdx: 0, fmt: 2, unit: '°C/déc', bins: [-2.0, -1.0, -0.3, 0.3, 1.2], pal: [P.cool, P.steel, '#e2e8f0', '#e69f00', P.heat, P.heatDeep] },
    acel_30m: { nom: 'Aceleración térmica 30 m (A)', isDeriv: true, dIdx: 2, fmt: 1, unit: '°C/déc²', bins: [-6, -2, 1, 5, 10], pal: [P.cool, P.steel, '#e2e8f0', '#e69f00', P.heat, P.heatDeep] },
    jerk_30m: { nom: 'Salto abrupto / Jerk máximo (30 m)', isDeriv: true, dIdx: 3, fmt: 2, unit: '°C/a³', bins: [1.2, 1.6, 2.0, 2.5, 3.1], pal: ['#e2e8f0', '#cbd5e1', '#94a3b8', '#e69f00', P.heat, P.heatDeep] },
    anio_quiebre_30m: { nom: 'Año de quiebre modal (2016–2024)', isDeriv: true, dIdx: 7, fmt: 0, unit: '', bins: [2016.5, 2018.5, 2020.5, 2021.5, 2022.5], pal: [P.navy, P.steel, '#94a3b8', '#e69f00', P.heat, P.heatDeep] },
    dist_4d_30m: { nom: 'Desplazamiento termo-biofísico 4D', isDeriv: true, dIdx: 4, fmt: 2, unit: 'σ', bins: [0.9, 1.2, 1.5, 2.0, 2.6], pal: ['#e2e8f0', '#cbd5e1', P.steel, '#e69f00', P.heat, P.heatDeep] },
    contraste_300m_30m: { nom: 'Rugosidad microtérmica local (300 m)', isDeriv: true, dIdx: 5, fmt: 2, unit: '°C', bins: [0.45, 0.65, 0.85, 1.1, 1.4], pal: [P.cool, P.steel, '#e2e8f0', '#e69f00', P.heat, P.heatDeep] },
    pend_t_ndvi_01: { nom: 'Sensibilidad verde ∂TST*/∂NDVI (+0,10)', isDeriv: true, dIdx: 6, fmt: 2, unit: '°C', bins: [-2.5, -1.5, -0.8, -0.3, 0.1], pal: [P.cool, P.navy, P.steel, '#e2e8f0', '#e69f00', P.heat] },
    pct_frente_shock_30m: { nom: '% superficie en frente acelerado o shock', isDeriv: true, dIdx: 8, fmt: 1, unit: '%', bins: [1, 5, 12, 22, 35], pal: ['#e2e8f0', '#cbd5e1', P.steel, '#e69f00', P.heat, P.heatDeep] },
    suhi_42y_djf: { nom: 'SUHI media 42 años verano DJF (1985–2026)', isDeriv: true, isDcc42: true, dIdx: 9, fmt: 2, unit: '°C', bins: [-1, 1, 3, 5, 7], pal: [P.cool, P.steel, '#e2e8f0', '#e69f00', '#d95f02', P.heatDeep] },
    vel_intra_42y_djf: { nom: 'Velocidad intraurbana 42 años (1985–2026)', isDeriv: true, isDcc42: true, dIdx: 10, fmt: 2, unit: '°C/déc', bins: [-0.8, -0.3, 0.0, 0.4, 0.9], pal: [P.navy, P.steel, '#e2e8f0', '#e69f00', '#d95f02', P.heatDeep] },
    acel_42y_djf: { nom: 'Aceleración térmica 42 años (1985–2026)', isDeriv: true, isDcc42: true, dIdx: 11, fmt: 2, unit: '°C/déc²', bins: [-0.5, 0.0, 0.5, 1.2, 2.0], pal: [P.cool, P.steel, '#e2e8f0', '#e69f00', P.heat, P.heatDeep] },
    anio_pettitt_42y_djf: { nom: 'Año quiebre Pettitt p<0,05 (1985–2026)', isDeriv: true, isDcc42: true, dIdx: 12, fmt: 0, unit: '', bins: [2000.5, 2003.5, 2006.5, 2010.5, 2014.5], pal: [P.navy, P.cool, P.steel, '#e69f00', P.heat, P.heatDeep] },
    delta_pettitt_42y_djf: { nom: 'Salto ΔT Pettitt 42 años (1985–2026)', isDeriv: true, isDcc42: true, dIdx: 13, fmt: 2, unit: '°C', bins: [-2.0, -0.5, 0.5, 1.5, 3.0], pal: [P.cool, P.steel, '#e2e8f0', '#e69f00', P.heat, P.heatDeep] },
    suhi_42y_jja: { nom: 'SUHI media 42 años invierno JJA (1985–2026)', isDeriv: true, isDcc42: true, dIdx: 14, fmt: 2, unit: '°C', bins: [-2.0, -0.8, 0.0, 0.8, 2.0], pal: [P.navy, P.steel, '#e2e8f0', '#e69f00', P.heat, P.heatDeep] },
    vel_42y_jja: { nom: 'Tendencia SUHI invierno JJA 42 años', isDeriv: true, isDcc42: true, dIdx: 15, fmt: 2, unit: '°C/déc', bins: [-0.2, 0.1, 0.4, 0.7, 1.0], pal: [P.cool, P.steel, '#e2e8f0', '#e69f00', P.heat, P.heatDeep] },
  };
  const VAR_HINTS = {
    tst_520: 'Guía: temperatura superficial ajustada a 520 m de altitud (cian/acero = sectores frescos; terracota/carmín = superficies sobrecalentadas).',
    suhi_irr: 'Guía: grados de diferencia respecto del valle agrícola con riego (> +2 °C señala sobrecarga urbana; negativos indican sectores más frescos).',
    suhi_sec: 'Guía: contraste frente a cerros áridos sin riego; en verano diurno la ciudad promedio marca valores negativos porque los parques conservan humedad.',
    tst_obs: 'Guía: temperatura radiativa medida directamente por el satélite en suelo y techos, antes del ajuste topográfico.',
    ndvi: 'Guía: vigor vegetal (carmín/ámbar = asfalto, techos o suelo seco; cian/acero = parques, arbolado o cultivos con riego).',
    ndbi: 'Guía: densidad mineral y edificada (cian = suelos vegetados; ámbar/carmín = hormigón, pavimentos y techumbres).',
    mndwi: 'Guía: contenido de agua o humedad superficial (azul marino = humedad activa/riego; ocre = superficie seca).',
    albedo: 'Guía: proporción de luz solar reflejada (oscuro = asfalto o cubiertas que absorben calor; claro = superficies reflectantes).',
    imp_pct: 'Guía: porcentaje sellado por construcciones y pavimentos que impide la infiltración de agua y favorece la retención nocturna de calor.',
    vel_intra_30m: 'Derivada 30 m (2014–2025): velocidad relativa frente al promedio urbano; positivo (> +0,8 °C/déc) identifica frentes en calentamiento acelerado.',
    vel_suhi_30m: 'Derivada 30 m (2014–2025): pendiente respecto al valle agrícola irrigado (valores negativos ocurren donde el campo vecino se secó durante la megasequía).',
    acel_30m: 'Segunda derivada 30 m (2014–2025): positivo indica que el calentamiento se aceleró entre 2020–2025 frente a 2014–2019.',
    jerk_30m: 'Tercera derivada 30 m (2014–2025): detecta cambios bruscos o quiebres repentinos de cobertura (galpones, despeje vegetal o techumbres).',
    anio_quiebre_30m: 'Quiebre temporal 30 m (2016–2024): año en que la mayoría de píxeles del hexágono experimentó su mayor salto térmico interanual.',
    dist_4d_30m: 'Transformación integral 4D (2014–2025): magnitud conjunta de cambio en temperatura, verdor NDVI, humedad NDWI y albedo.',
    contraste_300m_30m: 'Contraste microespacial a 300 m: diferencia térmica media entre pavimentos calientes y árboles dentro del mismo vecindario.',
    pend_t_ndvi_01: 'Evidencia local a 30 m: cuánto baja la temperatura superficial (°C) por cada +0,10 de verdor NDVI dentro del hexágono (mediana −0,91 °C).',
    pct_frente_shock_30m: 'Proporción del hexágono donde los píxeles de 30 m muestran frentes de calentamiento acelerado o ruptura súbita.',
    suhi_42y_djf: 'Cubo DCC 42 años (1985–2026): SUHI estival promedio a 30 m respecto al valle agrícola irrigado.',
    vel_intra_42y_djf: 'Cubo DCC 42 años (1985–2026): tendencia intraurbana frente al promedio metropolitano (positivo = frente de calentamiento más rápido que el centro).',
    acel_42y_djf: 'Cubo DCC 42 años (1985–2026): aceleración térmica de cuatro décadas (segunda mitad vs. primera mitad de la serie).',
    anio_pettitt_42y_djf: 'Cubo DCC 42 años (1985–2026): año mediano de quiebre significativo de Pettitt (p < 0,05; 7.572 celdas significativas en verano).',
    delta_pettitt_42y_djf: 'Cubo DCC 42 años (1985–2026): salto SUHI tras el punto de cambio de Pettitt (frentes expansivos positivos vs. convergencia sobre campo seco).',
    suhi_42y_jja: 'Cubo DCC 42 años invierno JJA (1985–2026): SUHI diurna invernal promedio frente al valle regado.',
    vel_42y_jja: 'Cubo DCC 42 años invierno JJA (1985–2026): tendencia decenal invernal frente al valle irrigado (sin inversión significativa de signo en SUHI relativa post-2010; p = 0,466).',
  };
  const N_VARS = 9;
  const PRINCIPALES_VARS = [
    ['tst_520', 'Temperatura superficial (520 m, °C)'],
    ['suhi_irr', 'Calor urbano frente al valle agrícola (SUHI, °C)'],
    ['ndvi', 'Vegetación y arbolado (NDVI)'],
    ['imp_pct', 'Suelo sellado / impermeable (%)'],
    ['pend_t_ndvi_01', 'Enfriamiento local por verdor (∂T/∂NDVI)'],
  ];
  const PRINCIPALES_SET = new Set(PRINCIPALES_VARS.map(x => x[0]));
  let varMode = 'principales';

  let map, canvasRenderer, basemapGroup, h3LayerGroup, islasLayer, mrctLayer, estLayer, selHighlight, refAHighlight, nocheLayer, nocheLegend, nocheAnnot;
  let polyList = [];
  let cellIndexMap = Object.create(null);
  let selectedIdx = 0;
  let refAIdx = null;
  let timerAnim = null;
  let exploradorDirty = true;
  let rangeChartReady = false;
  let serieChartReady = false;
  const lensState = { islas: false, mrct: false, est: false, noche: false };

  const fmt = (v, d = 2) => (v === null || v === undefined || !isFinite(v)) ? '—' : Number(v).toFixed(d).replace('.', ',').replace(/-/g, '−');
  const fmtInt = (v) => (v === null || v === undefined || !isFinite(v)) ? '—' : Math.round(Number(v)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const esc = (s) => String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  window.showToast = function (msg) {
    const el = document.getElementById('toastMsg');
    if (!el) return;
    el.textContent = msg;
    el.style.display = 'block';
    clearTimeout(window._toastTimer);
    window._toastTimer = setTimeout(() => { el.style.display = 'none'; }, 2800);
  };

  function syncUrlState() {
    try {
      const u = new URL(window.location.href);
      const com = document.getElementById('selComunaVisor')?.value;
      const anio = document.getElementById('selFechaVisor')?.value;
      const v = document.getElementById('selVarVisor')?.value;
      const c = polyList[selectedIdx]?.cell;
      if (com && com !== 'ALL') u.searchParams.set('comuna', com);
      else u.searchParams.delete('comuna');
      if (c) u.searchParams.set('h3', c[0]);
      if (refAIdx !== null && polyList[refAIdx]) u.searchParams.set('refA', polyList[refAIdx].cell[0]);
      else u.searchParams.delete('refA');
      if (anio) u.searchParams.set('anio', anio);
      if (v) u.searchParams.set('var', v);
      window.history.replaceState(null, '', u.pathname + u.search);
    } catch (_) {}
  }

  window.copiarEnlaceVisor = function () {
    syncUrlState();
    const url = window.location.href;
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(url).then(() => window.showToast('Enlace exacto de esta vista copiado.')).catch(() => window.prompt('Copie este enlace:', url));
    } else {
      window.prompt('Copie este enlace:', url);
    }
  };

  function getCellVal(cell, fechaIdx, varIdx) {
    const flat = cell[9];
    const v = flat ? flat[fechaIdx * N_VARS + varIdx] : null;
    return (v === null || v === undefined) ? null : Number(v);
  }
  function getMetaVal(cell, fIdx, meta) {
    if (meta && meta.isDeriv) {
      const d = cell[10];
      const v = d ? d[meta.dIdx] : null;
      return (v === null || v === undefined) ? null : Number(v);
    }
    return getCellVal(cell, fIdx, meta.idx);
  }
  const getD = (c, dIdx) => (c[10] && c[10][dIdx] !== null && c[10][dIdx] !== undefined) ? Number(c[10][dIdx]) : null;

  const REL_VARS = new Set(['tst_520', 'tst_obs']);
  let cuencaBounds = null;

  function colorFor(val, meta) {
    if (val === null || val === undefined || !isFinite(val)) return '#dce3ec';
    const bins = meta.binsDyn || meta.bins;
    for (let i = 0; i < bins.length; i++) if (val <= bins[i]) return meta.pal[i];
    return meta.pal[meta.pal.length - 1];
  }

  // Bordes de hexágono solo al acercarse: a escala regional ensucian la lectura del patrón
  function strokeOpH3() {
    return (map && map.getZoom() >= 12) ? 0.28 : 0.0;
  }

  function fitCuenca() {
    if (!map || !polyList.length) return;
    if (!cuencaBounds) cuencaBounds = L.latLngBounds(polyList.map(p => p.cent));
    map.fitBounds(cuencaBounds.pad(0.02));
  }

  window.cambiarBasemapVisor = function () {
    if (!map || !basemapGroup) return;
    const ch = document.getElementById('selBasemapVisor')?.value || 'esri_gray';
    if (window.addCitBasemap) window.addCitBasemap(basemapGroup, ch, document.getElementById('visorMap'), map);
  };

  window.resetVisorMapView = function () {
    if (!map) return;
    const codSel = document.getElementById('selComunaVisor')?.value || 'ALL';
    if (codSel === 'ALL') {
      fitCuenca();
    } else {
      const codNum = Number(codSel);
      const matches = polyList.filter(p => p.cell[2] === codNum);
      if (matches.length) map.fitBounds(L.latLngBounds(matches.map(m => m.cent)).pad(0.18));
    }
  };

  function syncLensButtons() {
    const mapIds = [['chkLensIslas', 'islas'], ['chkLensMrct', 'mrct'], ['chkLensEst', 'est'], ['chkLensNoche', 'noche']];
    let activeCount = 0;
    mapIds.forEach(([id, key]) => {
      const cb = document.getElementById(id);
      if (cb) cb.checked = Boolean(lensState[key]);
      if (lensState[key]) activeCount++;
    });
    const btn = document.getElementById('btnVisorLayers');
    if (btn) {
      btn.textContent = activeCount > 0 ? `☷ Capas (${activeCount}) ▾` : '☷ Capas y fondo ▾';
      btn.classList.toggle('is-active', activeCount > 0);
    }
    const qnBtn = document.getElementById('btnQuickNocheVisor');
    if (qnBtn) {
      const on = Boolean(lensState.noche);
      qnBtn.classList.toggle('is-active', on);
      qnBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      qnBtn.textContent = on ? '☾ Noche MODIS activa' : '☾ Calor nocturno MODIS';
    }
  }

  window.toggleQuickNocheVisor = function () {
    window.setVisorLens('noche', !lensState.noche);
    window.showToast(lensState.noche
      ? 'Superficie nocturna MODIS (1 km, 2000–2026) activada. Los hexágonos siguen consultables.'
      : 'Vista diurna hexagonal H3 restaurada.');
  };

  window.setVisorLens = function (mode, val) {
    if (mode === 'clean') {
      lensState.islas = false;
      lensState.mrct = false;
      lensState.est = false;
      lensState.noche = false;
    } else if (mode in lensState) {
      lensState[mode] = typeof val === 'boolean' ? val : !lensState[mode];
    }
    syncLensButtons();
    actualizarIslasLayer();
    actualizarMrctLayer();
    actualizarEstacionesLayer();
    actualizarNocheLayer();
  };

  window.toggleVisorLayersPanel = function (ev) {
    if (ev) ev.stopPropagation();
    const p = document.getElementById('visorLayersPanel');
    const b = document.getElementById('btnVisorLayers');
    const sp = document.getElementById('visorSitesPopover');
    if (sp) sp.classList.remove('is-open');
    if (!p) return;
    const on = p.classList.toggle('is-open');
    if (b) b.setAttribute('aria-expanded', on ? 'true' : 'false');
  };

  window.toggleVisorSitesPopover = function (ev) {
    if (ev) ev.stopPropagation();
    const sp = document.getElementById('visorSitesPopover');
    const b = document.getElementById('btnSitesPopover');
    const lp = document.getElementById('visorLayersPanel');
    if (lp) lp.classList.remove('is-open');
    if (!sp) return;
    const on = sp.classList.toggle('is-open');
    if (b) b.setAttribute('aria-expanded', on ? 'true' : 'false');
  };

  document.addEventListener('click', () => {
    const lp = document.getElementById('visorLayersPanel');
    const sp = document.getElementById('visorSitesPopover');
    const bl = document.getElementById('btnVisorLayers');
    const bs = document.getElementById('btnSitesPopover');
    if (lp) lp.classList.remove('is-open');
    if (sp) sp.classList.remove('is-open');
    if (bl) bl.setAttribute('aria-expanded', 'false');
    if (bs) bs.setAttribute('aria-expanded', 'false');
  });

  function poblarSelectorVariables(keepVal) {
    const selV = document.getElementById('selVarVisor');
    if (!selV) return;
    const prev = keepVal || selV.value || 'tst_520';
    const derivKeys = (B.vars_deriv || []).filter(v => VAR_META[v]);
    if (varMode === 'principales') {
      const avail = PRINCIPALES_VARS.filter(([k]) => B.vars.includes(k) || derivKeys.includes(k));
      selV.innerHTML = `<optgroup label="Indicadores principales (5)">${avail.map(([k, lbl]) => `<option value="${k}">${lbl}</option>`).join('')}</optgroup>`;
      selV.value = avail.some(([k]) => k === prev) ? prev : 'tst_520';
    } else {
      const optMulti = B.vars.map(v => `<option value="${v}">${(VAR_META[v] || { nom: v }).nom}</option>`).join('');
      const keys42 = ['anio_pettitt_42y_djf', 'delta_pettitt_42y_djf', 'vel_intra_42y_djf', 'acel_42y_djf', 'suhi_42y_djf', 'suhi_42y_jja', 'vel_42y_jja']
        .filter(k => derivKeys.includes(k));
      const opt42 = keys42.map(v => `<option value="${v}">${VAR_META[v].nom}</option>`).join('');
      const optDeriv = ['vel_intra_30m', 'acel_30m', 'jerk_30m', 'anio_quiebre_30m', 'pend_t_ndvi_01', 'contraste_300m_30m', 'dist_4d_30m', 'vel_suhi_30m', 'pct_frente_shock_30m']
        .filter(k => derivKeys.includes(k))
        .map(v => `<option value="${v}">${VAR_META[v].nom}</option>`).join('');
      selV.innerHTML = `<optgroup label="Serie multifecha H3 (1994–2026)">${optMulti}</optgroup>` +
        (opt42 ? `<optgroup label="Cubo Data Cube Chile 42 años (1985–2026, DJF/JJA)">${opt42}</optgroup>` : '') +
        (optDeriv ? `<optgroup label="Derivadas y quiebres 30 m (2014–2025)">${optDeriv}</optgroup>` : '');
      selV.value = (prev && VAR_META[prev]) ? prev : 'tst_520';
    }
    const bP = document.getElementById('btnVarPrincipales');
    const bT = document.getElementById('btnVarTodos');
    if (bP) { bP.classList.toggle('active', varMode === 'principales'); bP.setAttribute('aria-pressed', varMode === 'principales' ? 'true' : 'false'); }
    if (bT) { bT.classList.toggle('active', varMode === 'todos'); bT.setAttribute('aria-pressed', varMode === 'todos' ? 'true' : 'false'); }
  }

  window.setVisorVarMode = function (mode) {
    if (mode !== 'principales' && mode !== 'todos') return;
    varMode = mode;
    poblarSelectorVariables(document.getElementById('selVarVisor')?.value);
    window.actualizarEstilosVisor();
  };

  function poblarSelectores() {
    const selF = document.getElementById('selFechaVisor');
    selF.innerHTML = B.fechas.map((f, i) => `<option value="${f}"${i === B.fechas.length - 1 ? ' selected' : ''}>Verano ${f}</option>`).join('');
    poblarSelectorVariables('tst_520');

    const bar = document.getElementById('presetsBar');
    if (bar && Array.isArray(B.presets) && B.presets.length) {
      bar.innerHTML = '<strong>Lugares de referencia:</strong> ' + B.presets.map(p =>
        `<button type="button" class="preset-btn" title="${esc(p.desc)}" onclick="irAPreset('${p.id}')">${esc(p.etiqueta)}</button>`
      ).join('');
    }
  }

  window.irAPreset = function (h3Id) {
    const idx = cellIndexMap[h3Id];
    if (idx === undefined) return;
    document.getElementById('selComunaVisor').value = 'ALL';
    window.actualizarEstilosVisor();
    seleccionarCelda(idx, true);
    const sp = document.getElementById('visorSitesPopover');
    if (sp) sp.classList.remove('is-open');
    const pr = (B.presets || []).find(x => x.id === h3Id);
    if (pr) window.showToast(`${pr.etiqueta}: ${pr.desc}`);
  };

  function construirPoligonosUnaVez() {
    if (typeof h3 === 'undefined') {
      window.showToast('Librería H3 no disponible.');
      return;
    }
    const celdas = B.celdas;
    polyList = new Array(celdas.length);
    for (let i = 0; i < celdas.length; i++) {
      const cell = celdas[i];
      cellIndexMap[cell[0]] = i;
      const coords = h3.cellToBoundary(cell[0]);
      const cent = h3.cellToLatLng(cell[0]);
      const poly = L.polygon(coords, {
        renderer: canvasRenderer,
        weight: 0.45,
        color: '#334155',
        opacity: 0.28,
        fillColor: '#dce3ec',
        fillOpacity: 0.65,
        interactive: false,
      });
      poly.addTo(h3LayerGroup);
      polyList[i] = { cell, poly, cent, coords };
    }

    const isTouchOnly = window.matchMedia && window.matchMedia('(hover: none)').matches;
    const mapStage = document.getElementById('visorMap')?.closest('.cit-map-stage');
    if (!isTouchOnly) {
      map.on('mousemove', (e) => {
        if (!e.latlng) return;
        const h3Id = h3.latLngToCell(e.latlng.lat, e.latlng.lng, 8);
        const idx = cellIndexMap[h3Id];
        const mapDiv = document.getElementById('visorMap');
        const isMeasuring = Boolean(mapStage && mapStage.classList.contains('cit-measuring'));
        if (idx !== undefined) {
          if (mapDiv) mapDiv.style.cursor = isMeasuring ? '' : 'pointer';
          actualizarHoverStrip(idx);
        } else if (mapDiv) {
          mapDiv.style.cursor = '';
        }
      });
    }

    map.on('click', (e) => {
      if (!e.latlng) return;
      if (mapStage && mapStage.classList.contains('cit-measuring')) return;
      const h3Id = h3.latLngToCell(e.latlng.lat, e.latlng.lng, 8);
      const idx = cellIndexMap[h3Id];
      if (idx !== undefined) seleccionarCelda(idx, false);
    });
  }

  function actualizarHoverStrip(idx) {
    const item = polyList[idx];
    if (!item) return;
    const c = item.cell;
    const fecha = document.getElementById('selFechaVisor').value;
    const varNom = document.getElementById('selVarVisor').value;
    const fIdx = B.fechas.indexOf(fecha);
    const meta = VAR_META[varNom] || VAR_META.tst_520;
    const val = getMetaVal(c, fIdx, meta);
    const etiqT = meta.isDeriv ? (meta.isDcc42 ? 'DCC 85–26' : '30m (14–25)') : fecha;
    const strip = document.getElementById('hoverStrip');
    if (strip) {
      strip.innerHTML = `<strong>${esc(c[1])}</strong> · <span class="mono">${c[0]}</span> (${c[3] || '—'} m) · ${etiqT}: <strong>${fmt(val, meta.fmt)} ${meta.unit}</strong> · Δ94→26: <strong>${fmt(c[8], 2)} °C</strong> · Pob: ${fmtInt(c[5])}`;
    }
  }

  function renderLeyenda(varNom, meta) {
    const bins = meta.binsDyn || meta.bins;
    const dec = Math.min(meta.fmt, 1);
    const tk = (v) => fmt(v, dec);
    const ticks = ['≤' + tk(bins[0]), tk(bins[1]), tk(bins[2]), tk(bins[3]), '>' + tk(bins[4])];
    const unitTxt = meta.unit;
    const elMap = document.getElementById('visorLegendMapRamp');
    if (elMap && window.renderCitRampLegend) window.renderCitRampLegend(elMap, meta.pal, ticks, unitTxt);
    const tEl = document.getElementById('visorLegendMapTitle');
    if (tEl) {
      const f = document.getElementById('selFechaVisor')?.value;
      tEl.textContent = meta.isDeriv ? meta.nom : `${meta.nom} · verano ${f}${meta.binsDyn ? ' (colores relativos)' : ''}`;
    }
    const hintEl = document.getElementById('visorVarHint');
    if (hintEl) hintEl.textContent = (VAR_HINTS[varNom] || '') + (meta.binsDyn ? ' Colores relativos a la distribución regional de ese verano (P10, P50, P75 y P90): el rojo marca el cuartil más cálido.' : '');
  }

  function focusNearestCell(lat, lon) {
    if (typeof h3 === 'undefined') return;
    const hid = h3.latLngToCell(lat, lon, 8);
    const idx = cellIndexMap[hid];
    if (idx !== undefined) seleccionarCelda(idx, false);
  }

  function actualizarIslasLayer() {
    if (islasLayer) map.removeLayer(islasLayer);
    if (!lensState.islas || !B.islas) return;
    const fecha = Number(document.getElementById('selFechaVisor').value);
    const feats = (B.islas.features || []).filter(ft => Number(ft.properties.anio) === fecha);
    islasLayer = L.geoJSON({ type: 'FeatureCollection', features: feats }, {
      style: { color: P.ink, weight: 1.7, fillOpacity: 0.0, dashArray: '4 3' },
      interactive: false,
    }).addTo(map);
  }

  function actualizarMrctLayer() {
    if (mrctLayer) map.removeLayer(mrctLayer);
    if (!lensState.mrct || !B.mrct_archipielagos || !B.mrct_archipielagos.features) return;
    mrctLayer = L.layerGroup();
    const feats = B.mrct_archipielagos.features;
    L.geoJSON({ type: 'FeatureCollection', features: feats.filter(ft => ft.properties.capa === 'ENVOLVENTE_2023_2025') }, {
      style: { color: P.navy, weight: 1.5, fillOpacity: 0.0, dashArray: '5 4' },
      interactive: false,
    }).addTo(mrctLayer);
    L.geoJSON({ type: 'FeatureCollection', features: feats.filter(ft => ft.properties.capa === 'SUBARCHIPIELAGO_INTERNO') }, {
      style: { color: P.heatDeep, weight: 2.0, fillColor: P.heat, fillOpacity: 0.14 },
      onEachFeature: (ft, ly) => {
        const p = ft.properties;
        const html = `<strong>Archipiélago interno #${p.rank} (${esc(p.comuna)})</strong><br/>` +
          `Área: ${fmt(p.area_ha, 1)} ha · TST* máx: ${fmt(p.max_c, 1)} °C · SUHI: +${fmt(p.suhi_c, 1)} °C<br/>` +
          `Gradiente borde: ${fmt(p.grad_borde, 2)} °C/100 m · Vel. intra: ${fmt(p.vel_intra, 2)} °C/déc`;
        ly.bindTooltip(html);
        ly.bindPopup(html);
        ly.on('click', (e) => {
          L.DomEvent.stopPropagation(e);
          if (e.latlng) focusNearestCell(e.latlng.lat, e.latlng.lng);
        });
      },
    }).addTo(mrctLayer);
    feats.filter(ft => ft.properties.capa === 'PICO_MAXIMO_INTERNO').forEach(ft => {
      const p = ft.properties;
      const [lon, lat] = ft.geometry.coordinates;
      const html = `<strong>Pico máximo #${p.rank} (${esc(p.comuna)})</strong><br/>` +
        `TST* pico: ${fmt(p.tst520_max_c, 1)} °C · SUHI media isla: +${fmt(p.suhi_c, 1)} °C<br/>` +
        `Vel. intra: ${fmt(p.vel_intra, 2)} °C/déc · Acel: ${fmt(p.acel, 1)} °C/déc²`;
      const mk = L.circleMarker([lat, lon], {
        radius: 6.5, color: P.heatDeep, weight: 2, fillColor: '#e69f00', fillOpacity: 0.95,
      }).bindTooltip(html).bindPopup(html);
      mk.on('click', (e) => { L.DomEvent.stopPropagation(e); focusNearestCell(lat, lon); });
      mk.addTo(mrctLayer);
    });
    mrctLayer.addTo(map);
  }

  function actualizarEstacionesLayer() {
    if (estLayer) map.removeLayer(estLayer);
    if (!lensState.est || !B.estaciones) return;
    estLayer = L.layerGroup();
    B.estaciones.forEach(s => {
      const html = `<strong>DMC [${s.cod_nac}] ${esc(s.nombre)}</strong> (${s.altitud || '—'} m)<br/>` +
        `${esc(s.comuna)} · Tendencia verano 42 años: <strong>+${fmt(s.sen_lst, 2)} °C/déc</strong>`;
      const mk = L.circleMarker([s.lat, s.lon], {
        radius: 6.5, color: P.abyss, weight: 2.2, fillColor: '#ffffff', fillOpacity: 0.96,
      }).bindTooltip(html).bindPopup(html);
      mk.on('click', (e) => { L.DomEvent.stopPropagation(e); focusNearestCell(s.lat, s.lon); });
      mk.addTo(estLayer);
    });
    estLayer.addTo(map);
  }

  function actualizarNocheLayer() {
    if (nocheLayer) { map.removeLayer(nocheLayer); nocheLayer = null; }
    if (nocheLegend) { map.removeControl(nocheLegend); nocheLegend = null; }
    if (nocheAnnot) { map.removeLayer(nocheAnnot); nocheAnnot = null; }
    const ov = B.modis_noche;
    const on = Boolean(lensState.noche && ov && ov.bounds);
    // Mantenemos h3LayerGroup montado (transparente) cuando MODIS está activo para conservar el clic en hexágonos
    const hexLeg = document.querySelector('#visorMap .map-legend-float');
    if (hexLeg) hexLeg.style.display = on ? 'none' : '';
    if (refAHighlight) {
      if (on && map.hasLayer(refAHighlight)) map.removeLayer(refAHighlight);
      if (!on && !map.hasLayer(refAHighlight)) refAHighlight.addTo(map);
    }
    if (on) {
      if (!map.getPane('nochePane')) {
        map.createPane('nochePane');
        map.getPane('nochePane').style.zIndex = 450;
        map.getPane('nochePane').style.pointerEvents = 'none';
      }
      const lineRef = ov.linea_ancla_wgs84
        ? L.polyline(ov.linea_ancla_wgs84, { color: '#003865', weight: 1.4, opacity: 0.65, dashArray: '5 4', pane: 'nochePane', interactive: false })
        : null;
      const gModis = L.layerGroup([L.imageOverlay(`assets/overlays_30m/${ov.png}?v=${window.CIT_OVERLAY_V || '20261218n'}`, ov.bounds, { opacity: 0.82, pane: 'nochePane', interactive: false })]);
      if (lineRef) lineRef.addTo(gModis);
      nocheLayer = gModis.addTo(map);
      nocheLegend = L.control({ position: 'topleft' });
      nocheLegend.onAdd = function () {
        const d = L.DomUtil.create('div', 'noche-legend');
        d.innerHTML = `<strong>SUHI nocturna MODIS (°C) · 2020–2026</strong><div class="noche-ramp"></div><div class="noche-ticks"><span style="left:0;">−1,5</span><span style="left:25%;transform:translateX(-50%);"><strong>0,0</strong></span><span style="left:50%;transform:translateX(-50%);">+1,5</span><span style="left:75%;transform:translateX(-50%);">+3,0</span><span style="right:0;">+4,5</span></div><div class="noche-note">RMS completa (≤ 1.000 m); gris neutro = <strong>0,0 °C</strong>. Línea punteada: límite del ancla rural continental. Los hexágonos siguen consultables con clic.</div>`;
        return d;
      };
      nocheLegend.addTo(map);
      const annItems = window.getCitAnnotNoche ? window.getCitAnnotNoche() : window.CIT_ANNOT_NOCHE;
      if (window.citAnnotLayer && annItems) {
        nocheAnnot = window.citAnnotLayer(annItems, map);
        if (nocheAnnot) nocheAnnot.addTo(map);
      }
    }
    window.actualizarEstilosVisor(true);
  }

  window.aplicarFiltroComuna = function () {
    const codSel = document.getElementById('selComunaVisor').value;
    window.actualizarEstilosVisor();
    if (codSel !== 'ALL') {
      const codNum = Number(codSel);
      const matches = polyList.filter(p => p.cell[2] === codNum);
      if (matches.length) {
        map.fitBounds(L.latLngBounds(matches.map(m => m.cent)).pad(0.18));
        const best = matches.slice().sort((a, b) => (b.cell[5] || 0) - (a.cell[5] || 0))[0];
        seleccionarCelda(polyList.indexOf(best), false);
      }
    } else {
      fitCuenca();
    }
    exploradorDirty = true;
    maybeRenderExplorador();
    renderTablaComunasVisor();
    syncUrlState();
  };

  // Separación de opacidad pura para respuesta fluida del deslizador sin recalcular Plotly ni DOM tabular
  window.actualizarOpacidadH3 = function (val) {
    if (!polyList.length) return;
    const codSel = document.getElementById('selComunaVisor')?.value || 'ALL';
    const codNum = codSel === 'ALL' ? null : Number(codSel);
    const opBase = Number(val ?? document.getElementById('rngVisorOpacity')?.value ?? 0.65);
    const lbl = document.getElementById('lblVisorOpacity');
    if (lbl) lbl.textContent = `${Math.round(opBase * 100)} %`;
    const opFill = lensState.noche ? 0.0 : opBase;
    const opStroke = lensState.noche ? 0.0 : strokeOpH3();
    for (let i = 0; i < polyList.length; i++) {
      const item = polyList[i];
      const matchCom = (codNum === null || item.cell[2] === codNum);
      item.poly.setStyle({
        fillOpacity: lensState.noche ? 0.0 : (matchCom ? opFill : 0.05),
        opacity: matchCom ? opStroke : 0.0,
      });
    }
  };

  window.actualizarEstilosVisor = function (skipTable) {
    if (!B || !polyList.length) return;
    const fecha = document.getElementById('selFechaVisor').value;
    const varNom = document.getElementById('selVarVisor').value;
    const codSel = document.getElementById('selComunaVisor').value;
    const codNum = codSel === 'ALL' ? null : Number(codSel);
    const opBase = Number(document.getElementById('rngVisorOpacity')?.value || 0.65);
    const lbl = document.getElementById('lblVisorOpacity');
    if (lbl) lbl.textContent = `${Math.round(opBase * 100)} %`;
    const fIdx = B.fechas.indexOf(fecha);
    const meta = VAR_META[varNom] || VAR_META.tst_520;
    const selF = document.getElementById('selFechaVisor');
    const tagS = document.getElementById('visorSerieTag');
    const btnPlay = document.getElementById('btnPlayFechas');
    if (selF) selF.disabled = Boolean(meta.isDeriv);
    if (meta.isDeriv && timerAnim) {
      clearInterval(timerAnim);
      timerAnim = null;
      if (btnPlay) { btnPlay.textContent = '▶'; btnPlay.title = 'Reproducir evolución 1994–2026'; }
    }
    if (btnPlay) btnPlay.disabled = Boolean(meta.isDeriv);
    if (tagS) tagS.style.display = meta.isDeriv ? 'inline-block' : 'none';
    meta.binsDyn = null;
    if (REL_VARS.has(varNom)) {
      const st = (B.rangos[varNom] || {})[fecha];
      if (st && [st.p10, st.p50, st.p75, st.p90].every(v => v !== null && v !== undefined && isFinite(v))) {
        meta.binsDyn = [st.p10, (st.p10 + st.p50) / 2, st.p50, st.p75, st.p90];
      }
    }
    renderLeyenda(varNom, meta);

    const opStroke = lensState.noche ? 0.0 : strokeOpH3();
    for (let i = 0; i < polyList.length; i++) {
      const item = polyList[i];
      const matchCom = (codNum === null || item.cell[2] === codNum);
      const val = getMetaVal(item.cell, fIdx, meta);
      item.poly.setStyle({
        fillColor: colorFor(val, meta),
        fillOpacity: lensState.noche ? 0.0 : (matchCom ? opBase : 0.05),
        opacity: matchCom ? opStroke : 0.0,
      });
    }

    actualizarIslasLayer();
    actualizarFichaYGraficos(selectedIdx);
    actualizarHoverStrip(selectedIdx);
    if (!skipTable) {
      exploradorDirty = true;
      maybeRenderExplorador();
    }
    syncUrlState();
  };

  function seleccionarCelda(idx, pan = true) {
    if (idx < 0 || idx >= polyList.length) return;
    selectedIdx = idx;
    const item = polyList[idx];
    if (selHighlight) map.removeLayer(selHighlight);
    selHighlight = L.polygon(item.coords, { color: P.navy, weight: 2.8, fillOpacity: 0.08, fillColor: '#ffffff', interactive: false }).addTo(map);
    if (pan) map.setView(item.cent, Math.max(map.getZoom(), 12));
    actualizarFichaYGraficos(idx);
    actualizarHoverStrip(idx);
    renderTablaHexActual();
    exploradorDirty = true;
    maybeRenderExplorador();
    syncUrlState();
  }

  function renderInterpretacionCiudadana(c, suhi26, ndvi26, imp94, imp26, pctTxt) {
    const dt = c[8];
    const cambioTxt = dt === null
      ? 'se mantuvo sin variación registrada'
      : dt > 0.3
        ? `se calentó <strong>+${fmt(dt, 2)} °C</strong>`
        : dt < -0.3
          ? `bajó <strong>${fmt(Math.abs(dt), 2)} °C</strong>`
          : `casi no varió (<strong>${fmt(dt, 2)} °C</strong>)`;
    const suhiTxt = suhi26 === null
      ? ''
      : suhi26 > 3
        ? `supera al valle agrícola en <strong>+${fmt(suhi26, 1)} °C</strong>`
        : suhi26 > 1.5
          ? `está <strong>+${fmt(suhi26, 1)} °C</strong> sobre el valle agrícola`
          : suhi26 > 0.5
            ? `está levemente sobre el valle agrícola (<strong>+${fmt(suhi26, 1)} °C</strong>)`
            : `es igual o más fresca que el valle agrícola (<strong>${fmt(suhi26, 1)} °C</strong>)`;
    const pobTxt = c[5] > 0
      ? `Aquí viven <strong>${fmtInt(c[5])} personas</strong> (${fmtInt(c[6])} niños y adultos mayores).`
      : 'Prácticamente sin residentes habituales en el Censo 2024.';
    const fiLast = B.fechas.length - 1;
    const comHist = (B.comunas_hist || []).find(cm => Number(cm.cod_com) === Number(c[2]));
    const comSuhi26 = (comHist && Array.isArray(comHist.suhi) && comHist.suhi[fiLast] != null) ? Number(comHist.suhi[fiLast]) : null;
    const cmpComTxt = (comSuhi26 !== null && suhi26 !== null)
      ? ` y <strong>${(suhi26 - comSuhi26) >= 0 ? '+' : '−'}${fmt(Math.abs(suhi26 - comSuhi26), 1)} °C</strong> frente al promedio comunal`
      : '';
    return `<strong>En simple:</strong> entre 1994 y 2026 la superficie de este sector ${cambioTxt}, mientras el suelo sellado pasó de <strong>${Math.round(imp94)} % a ${Math.round(imp26)} %</strong>. Hoy ${suhiTxt}${cmpComTxt}. ${pobTxt}`;
  }

  function actualizarFichaYGraficos(idx) {
    const item = polyList[idx];
    if (!item) return;
    const c = item.cell;
    const fecha = document.getElementById('selFechaVisor').value;
    const varNom = document.getElementById('selVarVisor').value;
    const fIdx = B.fechas.indexOf(fecha);
    const meta = VAR_META[varNom] || VAR_META.tst_520;
    const val = getMetaVal(c, fIdx, meta);
    const statsByVar = (!meta.isDeriv && B.rangos[varNom]) ? B.rangos[varNom] : {};
    const stats = meta.isDeriv ? ((B.rangos_deriv || {})[varNom] || null) : (statsByVar[fecha] || null);

    let pctTxt = 'Panorama RMS';
    if (stats && val !== null) {
      if (val >= stats.p90) pctTxt = '10 % más alto RMS';
      else if (val >= stats.p75) pctTxt = 'Sobre el 75 % RMS';
      else if (val >= stats.p50) pctTxt = 'Sobre la mediana';
      else if (val >= stats.p10) pctTxt = 'Bajo la mediana';
      else pctTxt = '10 % más bajo RMS';
    }

    const fiLast = B.fechas.length - 1;
    const tst26 = getCellVal(c, fiLast, 1);
    const suhi26 = getCellVal(c, fiLast, 2);
    const ndvi26 = getCellVal(c, fiLast, 4);
    const imp94 = getCellVal(c, 0, 8);
    const imp26 = getCellVal(c, fiLast, 8);
    const kpi1Lbl = varNom === 'tst_520'
      ? `Temperatura (${fecha})`
      : (meta.isDeriv
        ? `${meta.nom.split(' (')[0]} (${meta.isDcc42 ? '85–26' : '14–25'})`
        : `${meta.nom.split(' (')[0]} (${fecha})`);

    const ib = (tip, title) => (window.citInfoBtnHtml ? window.citInfoBtnHtml(tip, title) : '');
    document.getElementById('visorMiniKpis').innerHTML = [
      { l: kpi1Lbl, v: val !== null ? `${fmt(val, meta.fmt)}${meta.unit ? ' ' + meta.unit : ''}` : '—', tip: VAR_HINTS[varNom] || meta.nom },
      { l: 'Habitantes (2024)', v: fmtInt(c[5]), tip: 'Residentes habituales censados en las manzanas que intersectan este hexágono H3 (~64 ha).' },
      { l: 'Cambio 1994–2026', v: c[8] !== null ? `${c[8] > 0 ? '+' : ''}${fmt(c[8], 2)} °C` : '—', tip: 'Diferencia de temperatura superficial ajustada a 520 m entre verano 1994 y verano 2026.' },
    ].map(k => `<div class="mini-kpi"><div class="l">${esc(k.l)}${ib(k.tip, k.l)}</div><div class="v">${k.v}</div></div>`).join('');

    document.getElementById('selTitle').textContent = titleEs(c[1]);
    document.getElementById('selBadgePct').textContent = pctTxt;
    const qp42 = getD(c, 12);
    const dp42 = getD(c, 13);
    const v42 = getD(c, 10);
    const jja42 = getD(c, 14);
    const zonaTxt = c[4] ? 'Urbana' : 'Rural / periurb.';
    document.getElementById('selDetails').innerHTML = `
      <div class="insp-metrics-grid">
        <div class="insp-metric"><span class="k">Zona y altitud</span><span class="v">${zonaTxt} · ${fmtInt(c[3])} m</span></div>
        <div class="insp-metric"><span class="k">Frente al valle agrícola</span><span class="v">${suhi26 !== null ? (suhi26 > 0 ? '+' : '') + fmt(suhi26, 1) + ' °C' : '—'}</span></div>
        <div class="insp-metric"><span class="k">Suelo sellado / verdor</span><span class="v">${imp26 !== null ? Math.round(imp26) + ' %' : '—'} · NDVI ${fmt(ndvi26, 2)}</span></div>
        <div class="insp-metric"><span class="k">Prioridad de mitigación</span><span class="v">${fmt(c[7], 0)} / 100</span></div>
      </div>
      <details class="insp-tech-details">
        <summary>Ver código H3 y métricas técnicas</summary>
        <div class="insp-tech-body">
          <strong>Código:</strong> <code>H3 ${esc(c[0])}</code> · <strong>IPMT:</strong> ${fmt(c[7], 1)} / 100<br/>
          <strong>Verano 2026:</strong> TST* ${fmt(tst26, 1)} °C · SUHI irrig. ${fmt(suhi26, 1)} °C · Imp. ${fmt(imp26, 1)} % (<em>proxy</em>)<br/>
          <strong>DCC 42 años (1985–2026):</strong> Pettitt ${qp42 || 'n.s.'} (Δ ${dp42 !== null ? (dp42 > 0 ? '+' : '') + fmt(dp42, 2) + ' °C' : '—'}) · Vel. ${fmt(v42, 2)} °C/déc · Inv. JJA ${fmt(jja42, 2)} °C<br/>
          <strong>30 m (2014–2025):</strong> Vel. intra ${fmt(getD(c, 1), 2)} °C/déc · Acel. ${fmt(getD(c, 2), 1)} °C/déc² · ∂T/∂NDVI ${fmt(getD(c, 6), 2)} °C
        </div>
      </details>
    `;
    const interpEl = document.getElementById('selInterpretacion');
    if (interpEl) interpEl.innerHTML = renderInterpretacionCiudadana(c, suhi26, ndvi26, imp94, imp26, pctTxt);

    const btnFicha = document.getElementById('btnFichaComVisor');
    if (btnFicha) btnFicha.textContent = `Ficha ${titleEs(c[1])}`;
    const btnPin = document.getElementById('btnPinRefA');
    if (btnPin) {
      btnPin.textContent = (refAIdx === idx) ? 'Referencia A activa' : (refAIdx !== null ? 'Actualizar ref. A' : 'Comparar desde aquí');
    }
    renderCompareStrip(idx);

    if (typeof Plotly === 'undefined') return;
    const refItem = (refAIdx !== null && refAIdx !== idx) ? polyList[refAIdx] : null;
    if (stats) {
      const tr = [
        { x: [stats.min, stats.max], y: ['Región', 'Región'], type: 'scatter', mode: 'lines', line: { color: '#cbd5e1', width: 6 }, name: 'Mín–máx' },
        { x: [stats.p10, stats.p90], y: ['Región', 'Región'], type: 'scatter', mode: 'lines', line: { color: P.steel, width: 14 }, name: 'Habitual (10–90 %)' },
        { x: [stats.p50], y: ['Región'], type: 'scatter', mode: 'markers', marker: { color: P.navy, size: 12, symbol: 'diamond' }, name: 'Mediana' },
      ];
      if (refItem) {
        const refVal = getMetaVal(refItem.cell, fIdx, meta);
        if (refVal !== null) tr.push({ x: [refVal], y: ['Región'], type: 'scatter', mode: 'markers', marker: { color: P.cool, size: 12, symbol: 'square', line: { color: '#ffffff', width: 1.2 } }, name: `Ref. A (${titleEs(refItem.cell[1])})` });
      }
      if (val !== null) tr.push({ x: [val], y: ['Región'], type: 'scatter', mode: 'markers', marker: { color: P.heatDeep, size: 13 }, name: refItem ? `Actual B (${titleEs(c[1])})` : 'Este sector' });
      const plotFn = rangeChartReady ? Plotly.react : Plotly.newPlot;
      plotFn('chartContextoRango', tr, pLayout({
        margin: { t: 28, r: 10, b: 42, l: 50 }, xaxis: { title: { text: `${meta.isDeriv ? `${meta.nom.split(' (')[0]} (${meta.isDcc42 ? '85–26' : '14–25'})` : (varNom === 'tst_520' ? `Temperatura (${fecha})` : meta.nom)}`, font: { size: 10 }, standoff: 8 } },
        legend: { orientation: 'h', y: 1.06, yanchor: 'bottom', x: 0, font: { size: 9 } },
      }), { responsive: true, displayModeBar: false });
      rangeChartReady = true;
    }

    const chartVar = meta.isDeriv ? 'tst_520' : varNom;
    const chartMeta = VAR_META[chartVar];
    const rSer = B.rangos[chartVar] || {};
    const medSer = B.fechas.map(f => (rSer[f] ? rSer[f].p50 : null));
    const p90Ser = B.fechas.map(f => (rSer[f] ? rSer[f].p90 : null));
    const hexSer = B.fechas.map((_, fi) => getCellVal(c, fi, chartMeta.idx));
    const serieTraces = [
      { x: B.fechas, y: medSer, name: 'Mediana RMS', type: 'scatter', mode: 'lines+markers', line: { color: P.navy, width: 1.8, dash: 'dash' } },
      { x: B.fechas, y: p90Ser, name: 'P90 RMS', type: 'scatter', mode: 'lines', line: { color: P.amber, width: 1.4, dash: 'dot' } },
      { x: B.fechas, y: hexSer, name: `${refItem ? 'B · ' : ''}${titleEs(c[1])} (${c[0].slice(5, 10)})`, type: 'scatter', mode: 'lines+markers', line: { color: P.heat, width: 3 }, marker: { size: 7 } },
    ];
    if (refItem) {
      const refSer = B.fechas.map((_, fi) => getCellVal(refItem.cell, fi, chartMeta.idx));
      serieTraces.push({ x: B.fechas, y: refSer, name: `Ref. A · ${titleEs(refItem.cell[1])} (${refItem.cell[0].slice(5, 10)})`, type: 'scatter', mode: 'lines+markers', line: { color: P.cool, width: 2.6 }, marker: { size: 6, symbol: 'square' } });
    }
    const seriePlotFn = serieChartReady ? Plotly.react : Plotly.newPlot;
    seriePlotFn('chartSerieUnidad', serieTraces, pLayout({
      margin: { t: 34, r: 10, b: 26, l: 42 }, yaxis: { title: meta.isDeriv ? 'TST* 520 m (°C)' : chartMeta.unit },
      legend: { orientation: 'h', y: 1.05, yanchor: 'bottom', x: 0, font: { size: 8.8 } },
    }), { responsive: true, displayModeBar: false });
    if (!serieChartReady) {
      serieChartReady = true;
      const chartEl = document.getElementById('chartSerieUnidad');
      if (chartEl && typeof chartEl.on === 'function') {
        chartEl.on('plotly_click', (ev) => {
          const yr = ev && ev.points && ev.points[0] ? String(ev.points[0].x) : null;
          if (yr && B.fechas.includes(yr)) {
            const selF = document.getElementById('selFechaVisor');
            if (selF && !selF.disabled) { selF.value = yr; window.actualizarEstilosVisor(true); }
          }
        });
      }
    }
  }

  function renderTablaHexActual() {
    const item = polyList[selectedIdx];
    if (!item) return;
    const c = item.cell;
    document.getElementById('lblTablaHexSel').textContent = `Historial completo 1994–2026 · ${c[1]} (${c[0]}) · Pob. ${fmtInt(c[5])} hab`;
    document.getElementById('tblHexHistBody').innerHTML = B.fechas.map((f, fi) => `
      <tr>
        <td class="mono"><strong>${f}</strong></td>
        <td class="mono">${fmt(getCellVal(c, fi, 0), 1)}</td>
        <td class="mono"><strong>${fmt(getCellVal(c, fi, 1), 1)}</strong></td>
        <td class="mono">${fmt(getCellVal(c, fi, 2), 1)}</td>
        <td class="mono">${fmt(getCellVal(c, fi, 3), 1)}</td>
        <td class="mono">${fmt(getCellVal(c, fi, 4), 2)}</td>
        <td class="mono">${fmt(getCellVal(c, fi, 5), 2)}</td>
        <td class="mono">${fmt(getCellVal(c, fi, 6), 2)}</td>
        <td class="mono">${fmt(getCellVal(c, fi, 7), 2)}</td>
        <td class="mono">${fmt(getCellVal(c, fi, 8), 1)} %</td>
      </tr>
    `).join('');
  }

  function obtenerIndicesFiltrados() {
    const codSel = document.getElementById('selComunaVisor').value;
    const codNum = codSel === 'ALL' ? null : Number(codSel);
    const q = (document.getElementById('inpFiltroTablaExp')?.value || '').trim().toLowerCase();
    const sortMode = document.getElementById('selOrdenExp')?.value || 'var_actual';
    const fecha = document.getElementById('selFechaVisor').value;
    const varNom = document.getElementById('selVarVisor').value;
    const fIdx = B.fechas.indexOf(fecha);
    const meta = VAR_META[varNom] || VAR_META.tst_520;
    const idxs = [];
    for (let i = 0; i < polyList.length; i++) {
      const c = polyList[i].cell;
      if (codNum !== null && c[2] !== codNum) continue;
      if (q && !(String(c[0]).toLowerCase().includes(q) || String(c[1]).toLowerCase().includes(q))) continue;
      idxs.push(i);
    }
    idxs.sort((a, b) => {
      const ca = polyList[a].cell, cb = polyList[b].cell;
      if (sortMode === 'calentamiento') return (cb[8] ?? -999) - (ca[8] ?? -999);
      if (sortMode === 'enfriamiento') return (ca[8] ?? 999) - (cb[8] ?? 999);
      if (sortMode === 'delta_pettitt_42y') return (getD(cb, 13) ?? -999) - (getD(ca, 13) ?? -999);
      if (sortMode === 'vel_intra_42y') return (getD(cb, 10) ?? -999) - (getD(ca, 10) ?? -999);
      if (sortMode === 'suhi_42y_jja') return (getD(cb, 14) ?? -999) - (getD(ca, 14) ?? -999);
      if (sortMode === 'vel_intra') return (getD(cb, 1) ?? -999) - (getD(ca, 1) ?? -999);
      if (sortMode === 'acel') return (getD(cb, 2) ?? -999) - (getD(ca, 2) ?? -999);
      if (sortMode === 'poblacion') return (cb[5] ?? 0) - (ca[5] ?? 0);
      if (sortMode === 'ipmt') return (cb[7] ?? -999) - (ca[7] ?? -999);
      return (getMetaVal(cb, fIdx, meta) ?? -999) - (getMetaVal(ca, fIdx, meta) ?? -999);
    });
    return idxs;
  }

  function maybeRenderExplorador() {
    const pan = document.getElementById('tabExploradorHex');
    if (pan && pan.classList.contains('active')) window.renderTablaExplorador();
  }

  window.renderTablaExplorador = function () {
    exploradorDirty = false;
    const idxs = obtenerIndicesFiltrados();
    const top = idxs.slice(0, 150);
    const fi94 = 0, fi26 = B.fechas.length - 1;
    document.getElementById('lblTablaExp').textContent = `Mostrando ${top.length} de ${fmtInt(idxs.length)} hexágonos del filtro actual (clic o Enter enfoca el mapa)`;
    document.getElementById('tblExploradorBody').innerHTML = top.map(i => {
      const c = polyList[i].cell;
      const cls = i === selectedIdx ? 'row-link row-selected' : 'row-link';
      return `<tr class="${cls}" tabindex="0" onclick="window.__visorFocus(${i})" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();window.__visorFocus(${i});}">
        <td class="mono">${c[0]}</td><td><strong>${esc(c[1])}</strong></td>
        <td class="mono">${fmtInt(c[3])}</td><td class="mono">${fmtInt(c[5])}</td>
        <td class="mono">${fmt(getCellVal(c, fi94, 1), 1)}</td>
        <td class="mono"><strong>${fmt(getCellVal(c, fi26, 1), 1)}</strong></td>
        <td class="mono">${fmt(c[8], 2)}</td>
        <td class="mono">${fmt(getCellVal(c, fi26, 2), 1)}</td>
        <td class="mono">${getD(c, 12) ? getD(c, 12) : '<span title="No significativo (p ≥ 0,05)">n.s.</span>'}</td>
        <td class="mono">${fmt(getD(c, 13), 2)}</td>
        <td class="mono">${fmt(getD(c, 10), 2)}</td>
        <td class="mono">${fmt(getD(c, 14), 2)}</td>
        <td class="mono">${fmt(c[7], 1)}</td>
      </tr>`;
    }).join('');
  };

  function titleEs(s) {
    const minus = new Set(['de', 'del', 'la', 'las', 'el', 'los', 'y']);
    return String(s || '').trim().toLowerCase().split(/\s+/).map((w, i) =>
      (i > 0 && minus.has(w)) ? w : (w.charAt(0).toUpperCase() + w.slice(1))
    ).join(' ');
  }

  function sortKeyEs(s) {
    return String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }

  function renderCompareStrip(idx) {
    const box = document.getElementById('compareStrip');
    if (!box) return;
    if (refAIdx === null || !polyList[refAIdx]) {
      box.style.display = 'none';
      box.innerHTML = '';
      return;
    }
    const a = polyList[refAIdx].cell;
    const b = polyList[idx]?.cell;
    box.style.display = 'block';
    if (!b || refAIdx === idx) {
      box.innerHTML = `<div class="compare-head"><strong>Referencia A fijada:</strong> ${esc(titleEs(a[1]))} (${a[0].slice(5, 10)}) <button type="button" class="link-ficha" onclick="limpiarReferenciaA()">Quitar ✕</button></div><div style="font-size:0.75rem;color:var(--cit-muted);margin-top:0.2rem;">Pulse cualquier otro hexágono del mapa o un lugar de referencia para superponer ambas trayectorias 1994–2026.</div>`;
      return;
    }
    const fiLast = B.fechas.length - 1;
    const diff = (vb, va, dec, u) => {
      if (vb === null || va === null || !isFinite(vb) || !isFinite(va)) return '—';
      const d = vb - va;
      return `${d > 0 ? '+' : ''}${fmt(d, dec)}${u}`;
    };
    const items = [
      { l: 'ΔTST* 2026 (B−A)', v: diff(getCellVal(b, fiLast, 1), getCellVal(a, fiLast, 1), 1, ' °C') },
      { l: 'ΔSUHI 2026 (B−A)', v: diff(getCellVal(b, fiLast, 2), getCellVal(a, fiLast, 2), 1, ' °C') },
      { l: 'ΔNDVI 2026', v: diff(getCellVal(b, fiLast, 4), getCellVal(a, fiLast, 4), 2, '') },
      { l: 'ΔImp. 2026', v: diff(getCellVal(b, fiLast, 8), getCellVal(a, fiLast, 8), 1, ' pp') },
      { l: 'ΔVel. 30 m (°C/déc)', v: diff(getD(b, 1), getD(a, 1), 2, '') },
    ];
    box.innerHTML = `
      <div class="compare-head">
        <span><strong>Contraste empírico B frente a A:</strong> ${esc(titleEs(b[1]))} vs. ${esc(titleEs(a[1]))}</span>
        <button type="button" class="link-ficha" onclick="limpiarReferenciaA()">Quitar ref. A ✕</button>
      </div>
      <div class="compare-grid">${items.map(it => `<div class="compare-cell"><span class="l">${it.l}</span><span class="v mono">${it.v}</span></div>`).join('')}</div>`;
  }

  window.fijarReferenciaA = function () {
    const item = polyList[selectedIdx];
    if (!item || !map) return;
    refAIdx = selectedIdx;
    if (refAHighlight) map.removeLayer(refAHighlight);
    refAHighlight = L.polygon(item.coords, {
      color: P.cool, weight: 3, dashArray: '6 4', fillOpacity: 0.06, fillColor: P.cool, interactive: false,
    }).addTo(map);
    actualizarFichaYGraficos(selectedIdx);
    window.showToast(`Referencia A fijada en ${titleEs(item.cell[1])}. Seleccione otro hexágono para comparar.`);
  };

  window.limpiarReferenciaA = function () {
    refAIdx = null;
    if (refAHighlight && map) { map.removeLayer(refAHighlight); refAHighlight = null; }
    document.querySelectorAll('.vp-btn[data-pair]').forEach(b => b.classList.remove('is-active'));
    actualizarFichaYGraficos(selectedIdx);
    syncUrlState();
  };

  window.compararParCanonico = function (h3A, h3B, varOpc, titulo, btnEl) {
    const idxA = cellIndexMap[h3A];
    const idxB = cellIndexMap[h3B];
    if (idxA === undefined || idxB === undefined || !map) return;
    if (lensState.noche) window.setVisorLens('noche', false);
    const selCom = document.getElementById('selComunaVisor');
    if (selCom) selCom.value = 'ALL';
    if (varOpc && VAR_META[varOpc]) {
      if (varMode === 'principales' && !PRINCIPALES_SET.has(varOpc)) varMode = 'todos';
      poblarSelectorVariables(varOpc);
    }
    refAIdx = idxA;
    if (refAHighlight) map.removeLayer(refAHighlight);
    refAHighlight = L.polygon(polyList[idxA].coords, {
      color: P.cool, weight: 3, dashArray: '6 4', fillOpacity: 0.08, fillColor: P.cool, interactive: false,
    }).addTo(map);
    document.querySelectorAll('.vp-btn[data-pair]').forEach(b => b.classList.toggle('is-active', b === btnEl));
    seleccionarCelda(idxB, false);
    window.actualizarEstilosVisor();
    map.fitBounds(L.latLngBounds([polyList[idxA].cent, polyList[idxB].cent]).pad(0.45), { maxZoom: 12 });
    window.showToast(`Comparación A vs. B activa: ${titulo}`);
  };

  window.abrirFichaComunaActual = function () {
    const selCom = document.getElementById('selComunaVisor')?.value;
    const cod = (selCom && selCom !== 'ALL') ? selCom : (polyList[selectedIdx]?.cell?.[2]);
    if (cod && window.abrirFichaComunal) window.abrirFichaComunal(cod);
  };

  function renderTablaComunasVisor() {
    const codSel = document.getElementById('selComunaVisor').value;
    const rows = (B.comunas_hist || []).slice().sort((a, b) => sortKeyEs(a.nom_com).localeCompare(sortKeyEs(b.nom_com)));
    document.getElementById('tblComunasVisorBody').innerHTML = rows.map(cm => {
      const cls = String(cm.cod_com) === String(codSel) ? 'row-link row-selected' : 'row-link';
      const action = `document.getElementById('selComunaVisor').value='${cm.cod_com}';aplicarFiltroComuna();`;
      const t94 = cm.tst520 && cm.tst520.length ? cm.tst520[0] : null;
      const t26 = cm.tst520 && cm.tst520.length ? cm.tst520[cm.tst520.length - 1] : null;
      return `<tr class="${cls}" tabindex="0" onclick="${action}" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();${action}}">
        <td><strong>${esc(titleEs(cm.nom_com))}</strong> <button type="button" class="link-ficha no-print" onclick="event.stopPropagation();abrirFichaComunal('${cm.cod_com}')" title="Abrir ficha comunal imprimible de 1 página">Ficha</button></td>
        <td class="mono">${fmtInt(cm.pob)}</td>
        <td class="mono">${fmt(t94, 1)}</td>
        <td class="mono">${fmt(t26, 1)}</td>
        <td class="mono"><strong>${fmt(cm.dt94_26, 2)}</strong></td>
        <td class="mono">${fmt(cm.suhi[cm.suhi.length - 1], 1)}</td>
        <td class="mono">${fmt(cm.vel_intra, 2)}</td>
        <td class="mono">${fmt(cm.pend_ndvi, 2)}</td>
        <td class="mono">${cm.imp26 !== null && cm.imp26 !== undefined && isFinite(cm.imp26) ? `${fmt(cm.imp26, 1)} %` : '—'}</td>
        <td class="mono">${fmt(cm.ipmt, 1)}</td>
      </tr>`;
    }).join('');
  }

  function renderTablaDiccionarioVisor() {
    document.getElementById('tblDiccVisorBody').innerHTML = (B.diccionario || []).map(r => `
      <tr>
        <td class="mono"><strong>${esc(r.codigo)}</strong></td>
        <td><strong>${esc(r.nombre)}</strong></td>
        <td class="mono">${esc(r.unidad)}</td>
        <td>${esc(r.escala)}</td>
        <td>${esc(r.definicion)}</td>
        <td style="font-size:0.76rem;color:var(--cit-muted);">${esc(r.metodo_y_fuente)}</td>
      </tr>
    `).join('');
  }

  window.__visorFocus = (idx) => seleccionarCelda(idx, true);

  window.activarTablaVisor = function (panelId, btn) {
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.tab-btn').forEach(b => {
      b.classList.remove('active');
      b.setAttribute('aria-selected', 'false');
    });
    const tgt = document.getElementById(panelId);
    if (tgt) tgt.classList.add('active');
    const actBtn = btn || document.querySelector(`.tab-btn[aria-controls="${panelId}"]`);
    if (actBtn) {
      actBtn.classList.add('active');
      actBtn.setAttribute('aria-selected', 'true');
    }
    if (panelId === 'tabExploradorHex' && exploradorDirty) window.renderTablaExplorador();
  };

  window.buscarElemento = function () {
    const q = (document.getElementById('inpSearchVisor').value || '').trim().toLowerCase();
    if (!q) return;
    const sp = document.getElementById('visorSitesPopover');
    const bSp = document.getElementById('btnSitesPopover');
    const idx = polyList.findIndex(p => String(p.cell[0]).toLowerCase().includes(q) || String(p.cell[1]).toLowerCase().includes(q));
    if (idx >= 0) {
      seleccionarCelda(idx, true);
      if (sp) sp.classList.remove('is-open');
      if (bSp) bSp.setAttribute('aria-expanded', 'false');
      window.showToast(`Ubicado: ${polyList[idx].cell[1]} (${polyList[idx].cell[0]})`);
    } else {
      if (sp) sp.classList.remove('is-open');
      if (bSp) bSp.setAttribute('aria-expanded', 'false');
      window.showToast('Sin coincidencias en la cobertura H3.');
    }
  };

  window.animarFechas = function () {
    const btn = document.getElementById('btnPlayFechas');
    if (timerAnim) {
      clearInterval(timerAnim); timerAnim = null;
      btn.textContent = '▶';
      btn.title = 'Reproducir evolución 1994–2026';
      return;
    }
    btn.textContent = '■';
    btn.title = 'Detener animación';
    let idx = 0;
    const selF = document.getElementById('selFechaVisor');
    timerAnim = setInterval(() => {
      selF.value = B.fechas[idx];
      window.actualizarEstilosVisor(true);
      idx = (idx + 1) % B.fechas.length;
    }, 1050);
  };

  function buildHexRows(idxs) {
    return idxs.map(i => {
      const c = polyList[i].cell;
      const row = {
        ID_H3: c[0], Comuna: c[1], Cod_Comuna: c[2], Altitud_m: c[3], Urbano: c[4],
        Pob_2024: c[5], Vulnerables_0_5_y_60mas: c[6], IPMT: c[7], Delta_TST_94_26: c[8],
      };
      B.fechas.forEach((f, fi) => { row[`TST520_${f}`] = getCellVal(c, fi, 1); });
      row.SUHI_2026 = getCellVal(c, B.fechas.length - 1, 2);
      row.Impermeable_2026_Pct = getCellVal(c, B.fechas.length - 1, 8);
      row.Vel_Intra_30m_C_dec = getD(c, 1);
      row.Acel_30m_C_dec2 = getD(c, 2);
      row.Jerk_Max_30m = getD(c, 3);
      row.Quiebre_Modal_Anio = getD(c, 7);
      row.Sens_Verde_dT_dNDVI = getD(c, 6);
      row.Pct_Frente_Shock = getD(c, 8);
      row.Quiebre_Pettitt_42a_DJF = getD(c, 12);
      row.Salto_Pettitt_42a_C = getD(c, 13);
      row.Vel_Intra_42a_C_dec = getD(c, 10);
      row.SUHI_Invierno_42a_C = getD(c, 14);
      return row;
    });
  }

  function buildComunaRows() {
    return (B.comunas_hist || []).map(cm => {
      const row = { Comuna: cm.nom_com, N_H3: cm.n_hex, Pob_2024: cm.pob };
      B.fechas.forEach((f, fi) => { row[`TST520_${f}`] = cm.tst520[fi]; });
      row.Delta_94_26 = cm.dt94_26;
      row.SUHI_2026 = cm.suhi[cm.suhi.length - 1];
      row.Vel_Intra_30m = cm.vel_intra;
      row.Acel_30m = cm.acel;
      row.Quiebre_Modal = cm.anio_q;
      row.Quiebre_Pettitt_42a = cm.anio_pettitt_42y;
      row.Salto_Pettitt_42a_C = cm.delta_pettitt_42y;
      row.Vel_Intra_42a = cm.vel_intra_42y;
      row.SUHI_Invierno_JJA_42a = cm.suhi_42y_jja;
      row.Sens_Verde_dT_dNDVI = cm.pend_ndvi;
      row.Imp_2026_Pct = cm.imp26;
      row.IPMT = cm.ipmt;
      row.Fase_Cinematica = cm.fase;
      return row;
    });
  }

  window.exportarTablaHexActual = function () {
    const c = polyList[selectedIdx]?.cell;
    if (!c) return;
    const rows = B.fechas.map((f, fi) => ({
      ID_H3: c[0], Comuna: c[1], Anio: Number(f),
      TST_Obs_C: getCellVal(c, fi, 0), TST_520m_C: getCellVal(c, fi, 1),
      SUHI_Irrigado_C: getCellVal(c, fi, 2), SUHI_Secano_C: getCellVal(c, fi, 3),
      NDVI: getCellVal(c, fi, 4), NDBI: getCellVal(c, fi, 5), MNDWI: getCellVal(c, fi, 6),
      Albedo: getCellVal(c, fi, 7), Impermeable_Pct: getCellVal(c, fi, 8),
    }));
    window.exportRowsToXlsx(rows, `H3_${c[0].slice(0, 8)}`, `Trayectoria_H3_${c[0]}`);
  };

  window.exportarHexFiltradosExcel = () => window.exportRowsToXlsx(buildHexRows(obtenerIndicesFiltrados()), 'Hexagonos_Filtrados', 'Consulta_Hexagonos_H3');
  window.exportarComunasVisorExcel = () => window.exportRowsToXlsx(buildComunaRows(), 'Comunas_1994_2026', 'Resumen_Comunal_H3_1994_2026');
  window.exportarDiccVisorExcel = () => window.exportRowsToXlsx(B.diccionario || [], 'Diccionario_Variables', 'Diccionario_Variables_Visor_H3');

  window.descargarConsultaExcel = function () {
    if (typeof XLSX === 'undefined') return;
    const wb = XLSX.utils.book_new();
    const c = polyList[selectedIdx]?.cell;
    if (c) {
      const rows1 = B.fechas.map((f, fi) => ({ ID_H3: c[0], Comuna: c[1], Anio: Number(f), TST_Obs_C: getCellVal(c, fi, 0), TST_520m_C: getCellVal(c, fi, 1), SUHI_Irrigado_C: getCellVal(c, fi, 2), NDVI: getCellVal(c, fi, 4), Impermeable_Pct: getCellVal(c, fi, 8) }));
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows1), 'Hexagono_Seleccionado');
    }
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(buildHexRows(obtenerIndicesFiltrados().slice(0, 1500))), 'Hexagonos_Consulta');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(buildComunaRows()), 'Resumen_Comunal_H3');
    if (Array.isArray(B.diccionario)) XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(B.diccionario), 'Diccionario_Variables');
    if (window.setCitWbProps) window.setCitWbProps(wb, 'Visor H3 Isla de Calor Urbana RMS');
    XLSX.writeFile(wb, 'Visor_H3_Isla_de_Calor_RMS.xlsx');
    window.showToast('Libro Excel multihoja + Diccionario descargado.');
  };

  function hydrateCompactBundle() {
    if (!B || !Array.isArray(B.celdas) || B._hydrated) return;
    const pref = B.h3_prefix || '';
    const suff = B.h3_suffix || '';
    const comMap = Object.create(null);
    (B.comunas_hist || []).forEach(c => { comMap[c.cod_com] = c.nom_com; });
    for (let i = 0; i < B.celdas.length; i++) {
      const c = B.celdas[i];
      if (pref && suff && typeof c[0] === 'string' && c[0].length < 15) {
        c[0] = pref + c[0] + suff;
      }
      if (!c[1] && comMap[c[2]]) {
        c[1] = comMap[c[2]];
      }
    }
    B._hydrated = true;
  }

  function init() {
    B = window.CIT_VISOR_BUNDLE;
    if (!B || !B.celdas || !B.celdas.length) {
      document.getElementById('selDetails').textContent = 'No se pudo cargar el conjunto local de datos del visor H3.';
      return;
    }
    hydrateCompactBundle();
    poblarSelectores();
    map = L.map('visorMap', { center: [-33.46, -70.66], zoom: 10, preferCanvas: true, zoomControl: false });
    L.control.zoom({ position: 'bottomright' }).addTo(map);
    L.control.scale({ position: 'bottomleft', imperial: false }).addTo(map);
    if (window.citAttachMapControls) {
      window.citAttachMapControls(map, document.getElementById('visorMap')?.closest('.cit-map-stage'), {
        resetFn: window.resetVisorMapView, measure: true,
      });
    }
    canvasRenderer = L.canvas({ padding: 0.45 });
    basemapGroup = L.layerGroup().addTo(map);
    h3LayerGroup = L.layerGroup().addTo(map);
    window.cambiarBasemapVisor();

    const legCtl = L.control({ position: 'topleft' });
    legCtl.onAdd = function () {
      const d = L.DomUtil.create('div', 'map-legend-float');
      d.innerHTML = '<strong id="visorLegendMapTitle"></strong><div id="visorLegendMapRamp"></div>';
      L.DomEvent.disableClickPropagation(d);
      return d;
    };
    legCtl.addTo(map);

    construirPoligonosUnaVez();
    fitCuenca();
    if (typeof ResizeObserver !== 'undefined') {
      const mapElObs = document.getElementById('visorMap');
      let prevW = mapElObs ? mapElObs.clientWidth : 0;
      if (mapElObs) {
        new ResizeObserver(() => {
          const wNow = mapElObs.clientWidth;
          if (wNow > 0 && Math.abs(wNow - prevW) > 12) {
            const wasCollapsed = prevW < 120;
            prevW = wNow;
            map.invalidateSize();
            if (wasCollapsed) fitCuenca();
          }
        }).observe(mapElObs);
      }
    }
    map.on('zoomend', () => {
      if (lensState.noche) return;
      const codSel = document.getElementById('selComunaVisor')?.value || 'ALL';
      const codNum = codSel === 'ALL' ? null : Number(codSel);
      const so = strokeOpH3();
      for (let i = 0; i < polyList.length; i++) {
        const it = polyList[i];
        it.poly.setStyle({ opacity: (codNum === null || it.cell[2] === codNum) ? so : 0.0 });
      }
    });
    syncLensButtons();

    let urlCom = null, urlH3 = null, urlRefA = null, urlAnio = null, urlVar = null, urlCap = null;
    try {
      const sp = new URLSearchParams(window.location.search);
      urlCom = sp.get('comuna');
      urlH3 = sp.get('h3');
      urlRefA = sp.get('refA');
      urlAnio = sp.get('anio');
      urlVar = sp.get('var');
      urlCap = sp.get('cap');
    } catch (_) {}

    const lnkBack = document.getElementById('lnkBackLibro');
    if (lnkBack && urlCap && /^sec[0-9]$/.test(urlCap)) {
      lnkBack.href = `monografia.html?cap=${urlCap}`;
    }

    if (urlAnio && B.fechas.includes(urlAnio)) document.getElementById('selFechaVisor').value = urlAnio;
    if (urlVar && VAR_META[urlVar]) {
      if (!PRINCIPALES_SET.has(urlVar)) {
        varMode = 'todos';
        poblarSelectorVariables(urlVar);
      } else {
        document.getElementById('selVarVisor').value = urlVar;
      }
    }
    if (urlRefA && cellIndexMap[urlRefA] !== undefined) {
      refAIdx = cellIndexMap[urlRefA];
      refAHighlight = L.polygon(polyList[refAIdx].coords, {
        color: P.cool, weight: 3, dashArray: '6 4', fillOpacity: 0.08, fillColor: P.cool, interactive: false,
      }).addTo(map);
    }

    let defIdx = (urlH3 && cellIndexMap[urlH3] !== undefined) ? cellIndexMap[urlH3] : undefined;
    if (urlCom && document.querySelector(`#selComunaVisor option[value="${urlCom}"]`)) {
      document.getElementById('selComunaVisor').value = urlCom;
      const codNum = Number(urlCom);
      const matches = polyList.filter(p => p.cell[2] === codNum);
      if (matches.length) {
        map.fitBounds(L.latLngBounds(matches.map(m => m.cent)).pad(0.18));
        if (defIdx === undefined) {
          const best = matches.slice().sort((a, b) => (b.cell[5] || 0) - (a.cell[5] || 0))[0];
          defIdx = polyList.indexOf(best);
        }
      }
    }
    if (defIdx === undefined) defIdx = cellIndexMap['88b2c554c5fffff'];
    if (defIdx === undefined) defIdx = polyList.findIndex(p => p.cell[1] === 'SANTIAGO' && (p.cell[5] || 0) > 5000);
    if (defIdx < 0) defIdx = 0;

    seleccionarCelda(defIdx, false);
    window.actualizarEstilosVisor();
    requestAnimationFrame(() => { if (map) { map.invalidateSize(); if (!urlCom && !urlH3) fitCuenca(); } });
    renderTablaComunasVisor();
    renderTablaDiccionarioVisor();
    const ld = document.getElementById('visorLoadingOverlay');
    if (ld) ld.classList.add('is-hidden');
    window.descartarGuiaVisor = function (key, id) {
      try { localStorage.setItem(key, '1'); } catch (_) {}
      document.getElementById(id)?.classList.add('is-hidden');
    };
    try {
      if (localStorage.getItem('cit_guide_visor_h3_v1') === '1') {
        document.getElementById('visorGuideBanner')?.classList.add('is-hidden');
      }
    } catch (_) {}
  }

  document.addEventListener('DOMContentLoaded', init);
})();
