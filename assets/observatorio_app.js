/* Motor interactivo — Observatorio Isla de Calor Urbana RMS */
(function () {
  const D = window.CIT_ICU_DATA;
  if (!D) return;
  const P = window.CIT_PAL || {
    abyss: '#07111e', navy: '#003865', navyDark: '#002647', steel: '#3b6e9c',
    steelSoft: '#6493b5', ink: '#0b172a', muted: '#475569', subtle: '#4b5b70',
    grid: '#e2e8f0', heat: '#b8332a', heatDeep: '#7f1d1d', amber: '#b45309', cool: '#0e7490',
  };
  const pLayout = (layout) => (window.applyCitPlotLayout ? window.applyCitPlotLayout(layout) : layout);

  let viewMode = 'chapters';
  let activeCap = 'sec0';
  let map = null;
  let basemapGroup = null;
  let geoComLayer = null;
  let stationsLayer = null;
  let overlayLayers = {};
  let annotNocheLayer = null;
  let activeRasterChoice = 'suhi30';
  const chartsReady = {};

  function fmt(v, dec = 2) {
    if (v === null || v === undefined || !isFinite(Number(v))) return '—';
    return Number(v).toLocaleString('es-CL', { minimumFractionDigits: dec, maximumFractionDigits: dec }).replace(/-/g, '−');
  }
  function sg(v, dec = 2) {
    if (v === null || v === undefined || !isFinite(Number(v))) return '—';
    const n = Number(v);
    return `${n >= 0 ? '+' : '−'}${Math.abs(n).toLocaleString('es-CL', { minimumFractionDigits: dec, maximumFractionDigits: dec })}`;
  }
  function fmtInt(v) {
    if (v === null || v === undefined || !isFinite(Number(v))) return '—';
    return Math.round(Number(v)).toLocaleString('es-CL');
  }
  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  window.showToast = function (msg) {
    const t = document.getElementById('toastMsg');
    if (!t) return;
    t.textContent = msg;
    t.style.display = 'block';
    clearTimeout(window._toastTimer);
    window._toastTimer = setTimeout(() => { t.style.display = 'none'; }, 2800);
  };

  function syncCapUrl(capId, push = true) {
    try {
      const u = new URL(window.location.href);
      const prevCap = u.searchParams.get('cap');
      u.searchParams.set('cap', capId);
      const nextUrl = u.pathname + u.search + u.hash;
      if (push && prevCap && prevCap !== capId) {
        window.history.pushState({ cap: capId }, '', nextUrl);
      } else {
        window.history.replaceState({ cap: capId }, '', nextUrl);
      }
    } catch (_) {}
  }

  window.irACapitulo = function (capId, shouldScroll = true, targetElId = null, pushHist = true) {
    activeCap = capId;
    document.querySelectorAll('.toc-btn').forEach(b => {
      const on = b.dataset.cap === capId;
      b.classList.toggle('active', on);
      if (on) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
    const selMob = document.getElementById('selMobCap');
    if (selMob) selMob.value = capId;
    if (viewMode === 'chapters') {
      document.querySelectorAll('.chapter').forEach(c => c.classList.toggle('active', c.id === capId));
    }
    syncCapUrl(capId, pushHist);
    setTimeout(() => {
      ensureAssetsFor(capId);
      if (shouldScroll) {
        if (targetElId) {
          const jumpToTarget = () => {
            const tgt = document.getElementById(targetElId);
            if (!tgt) return;
            const y = Math.max(0, Math.round(tgt.getBoundingClientRect().top + window.scrollY - 84));
            window.scrollTo({ top: y, left: 0, behavior: 'instant' });
          };
          jumpToTarget();
          setTimeout(jumpToTarget, 220);
        } else {
          const tgt = viewMode === 'full' ? document.getElementById(capId) : document.getElementById('main-content');
          if (tgt) tgt.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
    }, 55);
  };

  window.imprimirLibroCompleto = function () {
    const prevMode = viewMode;
    const prevCap = activeCap;
    const main = document.getElementById('bookMain');
    if (main) main.classList.add('full-book-mode');
    document.querySelectorAll('.chapter').forEach(c => c.classList.add('active'));
    ['sec0', 'sec1', 'sec2', 'sec3', 'sec4', 'sec5', 'sec6', 'sec7', 'sec8', 'sec9'].forEach(ensureAssetsFor);
    if (window.renderEnosIpccForCap) window.renderEnosIpccForCap('all');
    const restaurar = () => {
      if (prevMode === 'chapters') {
        if (main) main.classList.remove('full-book-mode');
        window.irACapitulo(prevCap, false, null, false);
      }
    };
    window.addEventListener('afterprint', restaurar, { once: true });
    setTimeout(() => {
      if (typeof Plotly !== 'undefined') {
        document.querySelectorAll('.js-plotly-plot').forEach(el => {
          try { Plotly.Plots.resize(el); } catch (_) {}
        });
      }
      if (map) { try { map.invalidateSize(); } catch (_) {} }
      if (window.invalidateComplementMaps) window.invalidateComplementMaps();
      setTimeout(() => { window.print(); }, 180);
    }, 280);
  };

  window.setViewMode = function (mode) {
    viewMode = mode;
    document.querySelectorAll('.mode-btn[data-mode]').forEach(b => {
      const on = b.dataset.mode === mode;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    const main = document.getElementById('bookMain');
    if (mode === 'full') {
      main.classList.add('full-book-mode');
      document.querySelectorAll('.chapter').forEach(c => c.classList.add('active'));
      setTimeout(() => {
        ['sec0', 'sec1', 'sec2', 'sec3', 'sec4', 'sec5', 'sec6', 'sec7', 'sec8', 'sec9'].forEach(ensureAssetsFor);
    if (window.renderEnosIpccForCap) window.renderEnosIpccForCap('all');
      }, 80);
    } else {
      main.classList.remove('full-book-mode');
      window.irACapitulo(activeCap, false);
    }
  };

  function ensureAssetsFor(capId) {
    if (capId === 'sec0') {
      renderSec0Charts();
    } else if (capId === 'sec2') {
      const firstInit = !map;
      initIcuMap();
      setTimeout(() => {
        if (!map) return;
        map.invalidateSize();
        if (firstInit) fitEstaciones();
      }, 150);
    } else if (capId === 'sec3') {
      renderSec4Charts();
      if (window.initModisNocheMap) window.initModisNocheMap();
    } else if (capId === 'sec4') {
      renderSec3Charts();
      if (window.renderPerfilTransversal) window.renderPerfilTransversal();
    } else if (capId === 'sec5') {
      renderSec5Charts();
      renderSec6Charts();
      if (window.initArchipielagosCap5Map) window.initArchipielagosCap5Map();
    } else if (capId === 'sec6') {
      renderSec7Charts();
    } else if (capId === 'sec7') {
      if (window.initSec8Pronostico) window.initSec8Pronostico();
    }
  }

  function titleEs(s) {
    const minus = new Set(['de', 'del', 'la', 'las', 'el', 'los', 'y']);
    return String(s || '').trim().toLowerCase().split(/\s+/).map((w, i) =>
      (i > 0 && minus.has(w)) ? w : (w.charAt(0).toUpperCase() + w.slice(1))
    ).join(' ');
  }

  function renderSec0Charts() {
    if (typeof Plotly === 'undefined' || chartsReady.sec0) return;
    const el = document.getElementById('chartResumenEjecutivo');
    if (!el) return;
    chartsReady.sec0 = true;
    const top8 = D.comunas_tabla.slice().sort((a, b) => b.pob_expuesta_isla_hh - a.pob_expuesta_isla_hh).slice(0, 8).reverse();
    const vuln = top8.map(c => Math.round(c.pob_vuln_expuesta_isla_hh || 0));
    const resto = top8.map((c, i) => Math.max(0, Math.round((c.pob_expuesta_isla_hh || 0) - vuln[i])));
    const lbls = top8.map(c => titleEs(c.nom_com));
    Plotly.newPlot(el, [
      { y: lbls, x: vuln, name: 'Niños 0–5 y adultos 60+', type: 'bar', orientation: 'h', marker: { color: P.heatDeep }, hovertemplate: '<b>%{y}</b><br>Vulnerables 0–5 y 60+: %{x:,d} hab<extra></extra>' },
      { y: lbls, x: resto, name: 'Resto de residentes HH', type: 'bar', orientation: 'h', marker: { color: P.heat }, hovertemplate: '<b>%{y}</b><br>Otros residentes en isla HH: %{x:,d} hab<extra></extra>' },
    ], pLayout({
      barmode: 'stack',
      margin: { t: 44, r: 30, b: 48, l: 108 },
      xaxis: { title: { text: 'Residentes en isla crítica HH (Censo 2024)', standoff: 8 }, automargin: true },
      yaxis: { automargin: true },
      legend: { orientation: 'h', y: 1.04, yanchor: 'bottom', x: 0, font: { size: 9.5 } },
    }), { responsive: true, displayModeBar: false });
  }

  function renderHeroKpis() {
    const k = D.kpis;
    const ib = (tip, title) => (window.citInfoBtnHtml ? window.citInfoBtnHtml(tip, title) : '');
    const cards = [
      { label: 'Serie histórica DMC' + ib('Registros horarios consolidados de la Dirección Meteorológica de Chile en 20 estaciones de la RMS (1949–2026).', 'Serie histórica DMC'), val: (k.horas_dmc / 1e6).toFixed(2).replace('.', ',') + ' M h', sub: `${k.estaciones_dmc} estaciones + olas de calor (1950–2026)`, cls: '' },
      { label: 'Cubo 30 m Data Cube (42 años)' + ib('Prueba de Pettitt sobre 12.285 celdas H3 activas en verano; Benjamini–Hochberg FDR q < 0,05 controla falsos positivos por comparaciones múltiples.', 'Cubo 42 años y FDR'), val: '1985–2026', sub: '39 veranos DJF + 37 inviernos JJA · 6.102 H3 quiebre Pettitt (FDR q < 0,05)', cls: 'kpi-heat' },
      { label: 'Detalle 30 m + MODIS 1 km' + ib('Combina temperatura de piel diurna de alta resolución (Landsat 30 m) y cobertura regional nocturna diaria/estacional (MODIS 1 km).', 'Sensores orbitales'), val: (k.pixeles_30m_piso / 1e6).toFixed(2).replace('.', ',') + ' M px', sub: `${k.escenas_landsat_630} esc. Landsat + MODIS día/noche 2000–2026`, cls: '' },
      { label: 'CLUHI nocturna estival' + ib('Diferencia de temperatura del aire a 2 m entre la ciudad y el valle agrícola irrigado durante la madrugada (00–05 h). P95 = 5 % de noches más extremas.', 'CLUHI nocturna'), val: `${sg(k.cluhi_verano_00_05)} °C`, sub: `Noches críticas P95: ${sg(k.cluhi_p95_noches)} °C · Inv. térmica ${fmt(k.pct_inversion_inv, 1)} %`, cls: 'kpi-heat' },
      { label: 'Coalescencia del archipiélago' + ib('Agrupación estadística Getis–Ord Gi* (p < 0,01): menos macroislas significa que los núcleos cálidos crecieron y se fusionaron entre sí.', 'Coalescencia H3'), val: `${k.islas_1994} → ${k.islas_2026} islas`, sub: 'Gran Santiago malla H3 (Gi* p < 0,01): envolvente +8,4 % DJF / oasis −19,1 %', cls: 'kpi-heat' },
      { label: 'Exposición y mitigación' + ib('Habitantes del Censo 2024 en islas críticas alto–alto (HH) y enfriamiento estimado de la cartera integrada E3 (arbolado + albedo + permeabilidad).', 'Exposición y cartera E3'), val: fmtInt(k.pob_isla_critica) + ' hab.', sub: `En islas críticas HH · Cartera E3: ${fmt(k.enfriamiento_e3_c)} °C en ${fmtInt(k.ha_prioritarias)} ha`, cls: 'kpi-teal' },
    ];
    const targetEl = document.getElementById('kpiGridSec0') || document.getElementById('kpiGridSec1');
    if (!targetEl) return;
    targetEl.innerHTML = cards.map(c => `
      <div class="kpi ${c.cls}">
        <div class="kpi-label">${c.label}</div>
        <div class="kpi-val">${c.val}</div>
        <div class="kpi-sub">${c.sub}</div>
      </div>
    `).join('');
  }

  function colorComuna(val, metric) {
    if (val === null || val === undefined || !isFinite(val)) return '#dce3ec';
    if (metric === 'suhi_vs_irrigado_c') {
      return val > 6 ? P.heatDeep : val > 4.5 ? P.heat : val > 3 ? '#d95f02' : val > 1.5 ? '#e69f00' : val > 0 ? '#e2e8f0' : P.steel;
    }
    if (metric === 'pob_expuesta_isla_hh') {
      return val > 35000 ? P.heatDeep : val > 15000 ? P.heat : val > 5000 ? '#d95f02' : val > 500 ? '#e69f00' : '#e2e8f0';
    }
    if (metric === 'vel_intra_media_c_dec') {
      return val > 0.8 ? P.heat : val > 0.3 ? '#d95f02' : val > -0.3 ? '#e2e8f0' : P.steel;
    }
    return val > 65 ? P.heatDeep : val > 50 ? P.heat : val > 38 ? P.amber : P.steel;
  }

  function colorTipologia(tip) {
    if (String(tip).startsWith('1_')) return P.heat;
    if (String(tip).startsWith('2_')) return P.amber;
    if (String(tip).startsWith('3A')) return P.cool;
    if (String(tip).startsWith('3B')) return '#78716c';
    return P.navy;
  }

  window.cambiarBasemapSec2 = function () {
    if (!map || !basemapGroup) return;
    const sel = document.getElementById('selBasemapSec2');
    const choice = sel ? sel.value : 'esri_gray';
    if (window.addCitBasemap) window.addCitBasemap(basemapGroup, choice, document.getElementById('icuMap'), map);
  };

  window.resetIcuMapView = function () {
    if (map) fitEstaciones();
  };

  // Encuadre que muestra las 20 estaciones DMC completas sin tapar el norte con la leyenda
  function fitEstaciones() {
    const pts = (D.estaciones_dmc || []).map(s => [Number(s.latitud), Number(s.longitud)]).filter(p => isFinite(p[0]) && isFinite(p[1]));
    if (map && pts.length) map.fitBounds(L.latLngBounds(pts), { paddingTopLeft: [16, 48], paddingBottomRight: [16, 16], maxZoom: 10 });
  }

  function renderLegendComunal(met) {
    const legEl = document.getElementById('mapLegendDynamic');
    if (!legEl) return;
    const S = {
      suhi_vs_irrigado_c: ['Comunas · SUHI 2026 frente a valle irrigado (°C)', [[P.steel, '< 0'], ['#e2e8f0', '0–1,5'], ['#e69f00', '1,5–3'], ['#d95f02', '3–4,5'], [P.heat, '4,5–6'], [P.heatDeep, '> 6']]],
      pob_expuesta_isla_hh: ['Comunas · población en isla HH', [['#e2e8f0', '< 500'], ['#e69f00', '500–5.000'], ['#d95f02', '5.000–15.000'], [P.heat, '15.000–35.000'], [P.heatDeep, '> 35.000']]],
      vel_intra_media_c_dec: ['Comunas · velocidad intraurbana 30 m (°C/déc)', [[P.steel, '< −0,3'], ['#e2e8f0', '−0,3 a 0,3'], ['#d95f02', '0,3–0,8'], [P.heat, '> 0,8']]],
      ipmt_medio_urb: ['Comunas · IPMT (0–100)', [[P.steel, '≤ 38'], [P.amber, '38–50'], [P.heat, '50–65'], [P.heatDeep, '> 65']]],
    };
    const s = S[met];
    if (!s) {
      legEl.innerHTML = '<span class="map-legend-note">Sin capa temática activa: solo límites comunales y estaciones.</span>';
      return;
    }
    legEl.innerHTML = `<strong style="color:${P.navy};font-size:0.74rem;">${s[0]}</strong>` + s[1].map(([c, t]) => `<span><i class="dot" style="background:${c}"></i>${t}</span>`).join('');
  }

  function initIcuMap() {
    if (typeof L === 'undefined' || map) return;
    map = L.map('icuMap', { center: [-33.46, -70.66], zoom: 10, preferCanvas: true, zoomControl: false });
    L.control.zoom({ position: 'bottomright' }).addTo(map);
    L.control.scale({ position: 'bottomleft', imperial: false }).addTo(map);
    if (window.citAttachMapControls) {
      window.citAttachMapControls(map, document.getElementById('icuMap')?.closest('.cit-map-stage'), { resetFn: window.resetIcuMapView, measure: false });
    }
    basemapGroup = L.layerGroup().addTo(map);
    window.cambiarBasemapSec2();

    const ov = D.cinematica_pixel30m.overlays;
    const initOp = Number(document.getElementById('rngOpacity')?.value || 0.48);
    const ovV = window.CIT_OVERLAY_V || '20261219dcc';
    if (ov && ov.bbox_wgs84_leaflet) {
      const b = ov.bbox_wgs84_leaflet;
      overlayLayers.suhi30 = L.imageOverlay(`assets/${ov.png_suhi}?v=${ovV}`, b, { opacity: initOp });
      overlayLayers.vel30 = L.imageOverlay(`assets/${ov.png_velocidad}?v=${ovV}`, b, { opacity: initOp });
      overlayLayers.reg30 = L.imageOverlay(`assets/${ov.png_regimenes}?v=${ovV}`, b, { opacity: initOp });
      overlayLayers.suhi30.addTo(map);
    }
    const ovN = D.modis_nocturno_diurno?.overlays?.noche_djf;
    if (ovN && ovN.bounds) {
      overlayLayers.modis_noche = L.imageOverlay(`assets/overlays_30m/${ovN.png}?v=${ovV}`, ovN.bounds, { opacity: initOp });
    }
    const ovD = D.modis_nocturno_diurno?.overlays?.dia_djf;
    if (ovD && ovD.bounds) {
      overlayLayers.modis_dia = L.imageOverlay(`assets/overlays_30m/${ovD.png}?v=${ovV}`, ovD.bounds, { opacity: initOp });
    }
    const ovDcc = D.dcc_42y?.overlays;
    if (ovDcc && ovDcc.bounds && ovDcc.capas) {
      Object.entries(ovDcc.capas).forEach(([k, info]) => {
        if (info && info.png) {
          overlayLayers[k] = L.imageOverlay(`assets/overlays_30m/${info.png}?v=${ovV}`, ovDcc.bounds, { opacity: initOp });
        }
      });
    }

    renderComunasLayer();
    renderStationsLayer();
    window.updateRasterOverlay();
    fitEstaciones();
    const stCtl = L.control({ position: 'bottomleft' });
    stCtl.onAdd = function () {
      const d = L.DomUtil.create('div', 'map-legend-float');
      const it = [[P.heat, 'Urbana intradomo'], [P.amber, 'Periurbana / borde'], [P.cool, 'Rural irrigada'], ['#78716c', 'Rural secano'], [P.navy, 'Control cordillera']];
      d.innerHTML = '<strong>Estaciones DMC (clic: serie)</strong>' + it.map(([c, t]) => `<div class="leg-row"><i class="dot" style="background:${c};border:1.5px solid #0f172a;"></i>${t}</div>`).join('');
      L.DomEvent.disableClickPropagation(d);
      return d;
    };
    stCtl.addTo(map);
  }

  window.renderComunasLayer = function () {
    if (!map) return;
    if (geoComLayer) map.removeLayer(geoComLayer);
    const met = document.getElementById('selComunaMetric').value;
    if (met === 'NONE') { geoComLayer = null; return; }
    const hasRaster = activeRasterChoice !== 'NONE' && Boolean(overlayLayers[activeRasterChoice]);
    const notEl = document.getElementById('sec2MapNotice');
    if (notEl) {
      if (hasRaster && met !== 'NONE') {
        notEl.classList.add('is-visible');
        notEl.innerHTML = '<span>La capa raster continua cubre el mapa y oculta el relleno de la coropleta comunal (solo se ven sus límites).</span><button type="button" class="btn btn-sm" onclick="document.getElementById(\'selRasterOverlay\').value=\'NONE\';updateRasterOverlay();">Ocultar raster y ver coropleta</button>';
      } else {
        notEl.classList.remove('is-visible');
        notEl.innerHTML = '';
      }
    }
    geoComLayer = L.geoJSON(D.comunas_geojson, {
      style: f => ({
        fillColor: colorComuna(f.properties[met], met),
        weight: 1.0,
        color: '#334155',
        opacity: 0.55,
        fillOpacity: hasRaster ? 0.0 : 0.55,
      }),
      onEachFeature: (f, layer) => {
        const p = f.properties;
        layer.bindTooltip(`<strong>${esc(titleEs(p.nom_com))}</strong> · SUHI ${fmt(p.suhi_vs_irrigado_c)} °C · Pob HH ${fmtInt(p.pob_expuesta_isla_hh)}`);
        layer.on('click', () => showComunaInspector(p));
      }
    }).addTo(map);
    if (stationsLayer) stationsLayer.eachLayer(ly => { if (ly.bringToFront) ly.bringToFront(); });
    if (activeRasterChoice === 'NONE') renderLegendComunal(met);
  };

  window.updateRasterOpacity = function (val) {
    const opVal = Number(val ?? document.getElementById('rngOpacity')?.value ?? 0.48);
    const lbl = document.getElementById('lblOpacitySec2');
    if (lbl) lbl.textContent = `${Math.round(opVal * 100)} %`;
    if (activeRasterChoice !== 'NONE' && overlayLayers[activeRasterChoice]) {
      overlayLayers[activeRasterChoice].setOpacity(opVal);
    }
  };

  window.updateRasterOverlay = function () {
    if (!map) return;
    const choice = document.getElementById('selRasterOverlay').value;
    activeRasterChoice = choice;
    const opVal = Number(document.getElementById('rngOpacity')?.value || 0.48);
    const lbl = document.getElementById('lblOpacitySec2');
    if (lbl) lbl.textContent = `${Math.round(opVal * 100)} %`;

    Object.values(overlayLayers).forEach(ly => { if (map.hasLayer(ly)) map.removeLayer(ly); });
    if (choice !== 'NONE' && overlayLayers[choice]) {
      overlayLayers[choice].setOpacity(opVal);
      overlayLayers[choice].addTo(map);
    }
    renderComunasLayer();

    const legEl = document.getElementById('mapLegendDynamic');
    if (!legEl) return;
    if (choice === 'reg30') {
      legEl.innerHTML = '<span><i class="dot" style="background:#dc2626"></i>Núcleo saturado (1A)</span>' +
        '<span><i class="dot" style="background:#fb7185"></i>Caliente en convergencia (1B)</span>' +
        '<span><i class="dot" style="background:#f97316"></i>Frente acelerado (2)</span>' +
        '<span><i class="dot" style="background:#a21caf"></i>Ruptura / shock (3)</span>' +
        '<span><i class="dot" style="background:#059669"></i>Enfriamiento verde (4)</span>' +
        '<span><i class="dot" style="background:#1d4ed8"></i>Oasis frío (5)</span>';
    } else if (choice === 'modis_noche' && window.renderCitRampLegend) {
      window.renderCitRampLegend(legEl, ['#003865', '#3b6e9c', '#e2e8f0', '#e69f00', '#b8332a', '#7f1d1d'], ['−1,5', '0,0', '+1,5', '+3,0', '+4,5'], 'Capa 1 km · SUHI noche (°C · neutro = 0)');
    } else if (choice === 'modis_dia' && window.renderCitRampLegend) {
      window.renderCitRampLegend(legEl, ['#003865', '#3b6e9c', '#e2e8f0', '#e69f00', '#b8332a', '#7f1d1d'], ['−2,0', '0,0', '+2,2', '+4,3', '+6,5'], 'Capa 1 km · SUHI día (°C · neutro = 0)');
    } else if (choice === 'vel30' && window.renderCitRampLegend) {
      window.renderCitRampLegend(legEl, [P.navy, P.steel, '#e2e8f0', '#e69f00', P.heat], ['−3', '−1', '0', '+1', '+3'], 'Capa 30 m · velocidad 2014–2025 (°C/déc)');
    } else if (choice === 'dcc_suhi42_djf' && window.renderCitRampLegend) {
      window.renderCitRampLegend(legEl, [P.navy, P.steel, '#e2e8f0', '#e69f00', P.heat, P.heatDeep], ['−2', '0', '+2', '+4', '+6', '+8'], 'DCC 42 años · SUHI verano DJF (°C)');
    } else if (choice === 'dcc_vel42_djf' && window.renderCitRampLegend) {
      window.renderCitRampLegend(legEl, [P.navy, P.steel, '#e2e8f0', '#e69f00', P.heat, P.heatDeep], ['−1,5', '−0,8', '0', '+0,8', '+1,5'], 'DCC 42 años · velocidad intraurbana (°C/déc)');
    } else if (choice === 'dcc_pettitt_anio_djf' && window.renderCitRampLegend) {
      window.renderCitRampLegend(legEl, ['#003865', '#0e7490', '#3b6e9c', '#e69f00', '#b8332a', '#7f1d1d'], ['1995', '2000', '2005', '2010', '2014', '2018+'], 'DCC 42 años · año quiebre Pettitt (p < 0,05)');
    } else if (choice === 'dcc_pettitt_delta_djf' && window.renderCitRampLegend) {
      window.renderCitRampLegend(legEl, [P.navy, P.steel, '#e2e8f0', '#e69f00', P.heat, P.heatDeep], ['−3', '−1', '0', '+1,5', '+3', '+4'], 'DCC 42 años · salto ΔT Pettitt (°C, p < 0,05)');
    } else if (choice === 'dcc_suhi42_jja' && window.renderCitRampLegend) {
      window.renderCitRampLegend(legEl, [P.navy, P.steel, '#e2e8f0', '#e69f00', P.heat, P.heatDeep], ['−3', '−1', '0', '+1,5', '+3', '+5'], 'DCC 42 años · SUHI invierno JJA (°C)');
    } else if (choice === 'NONE') {
      renderLegendComunal(document.getElementById('selComunaMetric')?.value);
    } else if (window.renderCitRampLegend) {
      window.renderCitRampLegend(legEl, [P.steel, '#e2e8f0', '#e69f00', '#d95f02', P.heat, P.heatDeep], ['< 0', '+1', '+2', '+4', '+6', '> +7'], 'Capa 30 m · SUHI día (°C)');
    }
    if (choice === 'suhi30' || choice === 'vel30' || choice === 'reg30') {
      legEl.insertAdjacentHTML('beforeend', '<span class="map-legend-note">Cobertura completa de las 52 comunas RMS (8,13 M px, ≤ 900 m s. n. m., reproyectada a WGS84). Comunas: solo límites.</span>');
    } else if (choice.startsWith('dcc_')) {
      legEl.insertAdjacentHTML('beforeend', '<span class="map-legend-note">Cubo Data Cube Chile 1985–2026 (30 m reproyectado a WGS84, piso ≤ 900 m en las 52 comunas RMS).</span>');
    }
    if (annotNocheLayer) { map.removeLayer(annotNocheLayer); annotNocheLayer = null; }
    const addAnclaLine = (ovObj) => {
      if (!ovObj || !ovObj.linea_ancla_wgs84) return null;
      return L.polyline(ovObj.linea_ancla_wgs84, { color: '#003865', weight: 1.4, opacity: 0.65, dashArray: '5 4', interactive: false });
    };
    if (choice === 'modis_noche' && window.citAnnotLayer) {
      const annItems = window.getCitAnnotNoche ? window.getCitAnnotNoche() : window.CIT_ANNOT_NOCHE;
      annotNocheLayer = window.citAnnotLayer(annItems, map);
      const ln = addAnclaLine(D.modis_nocturno_diurno?.overlays?.noche_djf);
      if (ln && annotNocheLayer) ln.addTo(annotNocheLayer);
      if (annotNocheLayer) annotNocheLayer.addTo(map);
      legEl.insertAdjacentHTML('beforeend', '<span class="map-legend-note">Cobertura RMS completa (≤ 1.000 m); gris neutro = 0,0 °C exacto. Línea punteada: límite del ancla rural continental (Sección 3.2).</span>');
    } else if (choice === 'modis_dia') {
      const ln = addAnclaLine(D.modis_nocturno_diurno?.overlays?.dia_djf);
      if (ln) annotNocheLayer = L.layerGroup([ln]).addTo(map);
      legEl.insertAdjacentHTML('beforeend', '<span class="map-legend-note">Cobertura diurna RMS completa (≤ 1.000 m, nivelada a 520 m; verano 2020–2026). Línea punteada: límite del ancla rural continental.</span>');
    }
  };

  function fmtTipologia(tip) {
    const mapT = {
      '1_URBANO_CONSOLIDADO_INTRADOMO': '1 · Urbano consolidado intradomo',
      '2_PERIURBANO_BORDE_BURBUJA_O_SATELITE': '2 · Periurbano / borde de burbuja',
      '3A_RURAL_EXTRADOMO_VALLE_IRRIGADO': '3A · Rural extradomo (valle irrigado)',
      '3B_RURAL_EXTRADOMO_SECANO': '3B · Rural extradomo (secano)',
      '4_RURAL_CONTROL_ALTITUDINAL_MONTAÑA': '4 · Rural control altitudinal',
      '4_RURAL_CONTROL_ALTITUDINAL_MONTANA': '4 · Rural control altitudinal',
    };
    return mapT[tip] || String(tip || '').replace(/_/g, ' ').toLowerCase();
  }

  function fmtEstrato(e) {
    const mapE = {
      '1_GRAN_SANTIAGO_URBANO': '1 · Gran Santiago urbano',
      '2_SATELITES_BORDE_URBANO': '2 · Satélites y borde urbano',
      '3A_RURAL_VALLE_IRRIGADO': '3A · Rural valle irrigado',
      '3B_RURAL_SECANO_O_LADERA': '3B · Rural secano o ladera',
    };
    return mapE[e] || String(e || '').replace(/_/g, ' ');
  }

  function fmtRegimen(r) {
    const mapR = {
      '0_TEJIDO_MODERADO_ESTABLE': '0 · Tejido moderado estable',
      '1A_NUCLEO_CALIENTE_SATURADO': '1A · Núcleo caliente saturado',
      '1B_CALIENTE_EN_CONVERGENCIA_URBANA': '1B · Caliente en convergencia urbana',
      '2_FRENTE_CALENTAMIENTO_ACELERADO': '2 · Frente de calentamiento acelerado',
      '3_RUPTURA_O_SHOCK_TERMICO': '3 · Ruptura o choque térmico',
      '4_ENFRIAMIENTO_VERDE_O_PARQUE': '4 · Enfriamiento verde o parque',
      '5_OASIS_FRIO_VEGETADO': '5 · Oasis frío vegetado',
      '6_RURAL_IRRIGADO_Y_VEGETACION_ESTABLE': '6 · Rural irrigado y vegetación estable',
      '7_RURAL_SECANO_CALIDO_NATURAL': '7 · Rural secano cálido natural',
    };
    return mapR[r] || String(r || '').replace(/_/g, ' ');
  }

  function renderStationsLayer() {
    if (!map) return;
    stationsLayer = L.layerGroup().addTo(map);
    D.estaciones_dmc.forEach(s => {
      const m = L.circleMarker([s.latitud, s.longitud], {
        radius: 7, weight: 2, color: '#0f172a', fillColor: colorTipologia(s.tipologia_icu_cit), fillOpacity: 0.95
      }).addTo(stationsLayer);
      m.bindTooltip(`<strong>[${s.cod_nac}] ${s.nombre_estacion}</strong> (${s.altitud_dmc_m} m)<br/>${fmtTipologia(s.tipologia_icu_cit)} · piel satelital Landsat 42a: ${sg(s.sen_lst_c_decada, 2)} °C/déc`);
      m.on('click', () => showStationInspector(s));
    });
  }

  function normRol(txt) {
    return String(txt || '')
      .replace('Referencia Rural Pura Extradomo', 'Referencia rural pura extradomo')
      .replace(/<1\.2/g, '< 1,2')
      .replace(/>=15/g, '≥ 15')
      .replace(/(\d)\.(\d)/g, '$1,$2');
  }

  window.exportarSerieEstacionXlsx = function (cod) {
    const ser = (D.estaciones_series_anuales || {})[String(cod)];
    if (!ser || !window.exportRowsToXlsx) return;
    const rows = ser.anios.map((a, i) => ({
      Codigo_DMC: cod,
      Anio: a,
      Tmax_C: ser.tmax[i],
      Tmedia_C: ser.tmean[i],
      Tmin_C: ser.tmin[i],
      Precipitacion_mm: ser.precip[i],
      Dias_Temp_Validos: ser.n_dias_t[i],
      Dias_PP_Validos: ser.n_dias_pp[i],
    }));
    window.exportRowsToXlsx(rows, `Estacion_${cod}`, `Serie_DMC_${cod}_Clima`);
  };

  function showStationInspector(s) {
    const ser = (D.estaciones_series_anuales || {})[String(s.cod_nac)];
    const comMatch = (D.comunas_tabla || []).find(c => String(c.nom_com).toUpperCase() === String(s.nom_com).toUpperCase());
    const visorHref = comMatch ? `visor.html?comuna=${comMatch.cod_com}` : 'visor.html';
    document.getElementById('inspectorTitle').textContent = `Estación DMC [${s.cod_nac}] ${s.nombre_estacion}`;
    const btnXls = ser ? `<button type="button" class="btn-xls btn-sm" onclick="exportarSerieEstacionXlsx('${s.cod_nac}')">Excel (.xlsx)</button>` : '';
    document.getElementById('inspectorBody').innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:0.4rem;flex-wrap:wrap;">
        <span class="pill pill-blue">${esc(fmtTipologia(s.tipologia_icu_cit))}</span>
        <div style="display:flex;gap:0.35rem;align-items:center;flex-wrap:wrap;">
          ${btnXls}
          <a href="${visorHref}" class="btn btn-sm btn-navy">Visor H3 ↗</a>
        </div>
      </div>
      <p style="font-size:0.79rem; margin-top:0.45rem;"><strong>Comuna:</strong> ${esc(titleEs(s.nom_com))} · <strong>Cota:</strong> ${fmtInt(s.altitud_dmc_m)} m s. n. m.<br/>
      <strong>Dist. borde GS:</strong> ${fmt(s.dist_domo_gran_santiago_km, 2)} km · <strong>Densidad 2 km:</strong> ${fmt(s.dens_pob_hab_ha_2000m, 1)} hab/ha<br/>
      <strong>Impermeabilidad 1994 → 2026:</strong> ${fmt(s.frac_imp_1994 * 100, 1)} % → ${fmt(s.frac_imp_2026 * 100, 1)} %<br/>
      <strong>Tendencia LST estival (1984–2026):</strong> <span class="mono">${sg(s.sen_lst_c_decada, 2)} °C/déc</span> (NDVI ${sg(s.sen_ndvi_decada, 3)}/déc)</p>
      <div id="stationChartBox" class="station-chart-box"></div>
      <p id="stationPpNota" style="font-size:0.73rem; color:var(--cit-muted); margin:0.25rem 0 0 0;">${esc(ser ? ser.nota_pp : 'Sin serie anual adjunta.')} <em>Nota: se omiten Tmín y Tmedia en años previos al muestreo horario continuo (&lt; 18 obs./día).</em></p>
      <p style="font-size:0.73rem; color:var(--cit-subtle); margin:0.25rem 0 0 0;"><em>Rol metodológico:</em> ${esc(normRol(s.rol_modelo_icu))}</p>
    `;
    if (ser && typeof Plotly !== 'undefined') {
      const hasPp = ser.precip.some(v => v !== null && v !== undefined);
      const modeT = ser.anios.length <= 2 ? 'lines+markers' : 'lines';
      const traces = [];
      if (hasPp) {
        traces.push({
          x: ser.anios, y: ser.precip, name: 'PP (mm)', type: 'bar', yaxis: 'y2',
          marker: { color: 'rgba(59, 110, 156, 0.35)', line: { color: P.steel, width: 0.6 } },
          hovertemplate: 'Año %{x}: %{y:.1f} mm<extra>Precipitación</extra>',
        });
      }
      traces.push(
        { x: ser.anios, y: ser.tmax, name: 'Tmáx', type: 'scatter', mode: modeT, line: { color: P.heat, width: 1.8 }, hovertemplate: '%{x}: %{y:.1f} °C<extra>Tmáx</extra>' },
        { x: ser.anios, y: ser.tmean, name: 'Tmedia', type: 'scatter', mode: modeT, line: { color: P.navy, width: 2.2 }, hovertemplate: '%{x}: %{y:.1f} °C<extra>Tmedia</extra>' },
        { x: ser.anios, y: ser.tmin, name: 'Tmín', type: 'scatter', mode: modeT, line: { color: P.cool, width: 1.6, dash: 'dot' }, hovertemplate: '%{x}: %{y:.1f} °C<extra>Tmín</extra>' }
      );
      Plotly.newPlot('stationChartBox', traces, pLayout({
        margin: { t: 46, r: hasPp ? 44 : 14, b: 28, l: 42 },
        yaxis: { title: 'Temp. (°C)', titlefont: { size: 10 }, tickfont: { size: 9.5 } },
        yaxis2: hasPp ? { title: 'PP (mm)', overlaying: 'y', side: 'right', showgrid: false, titlefont: { size: 10 }, tickfont: { size: 9.5 } } : undefined,
        xaxis: { tickfont: { size: 9.5 } },
        legend: { orientation: 'h', y: 1.03, yanchor: 'bottom', x: 0, font: { size: 9 } },
      }), { responsive: true, displayModeBar: false });
    }
  }

  function showComunaInspector(p) {
    const nomCom = titleEs(p.nom_com);
    const nomProv = titleEs(p.nom_prov);
    document.getElementById('inspectorTitle').textContent = `Comuna: ${nomCom} (${nomProv})`;
    document.getElementById('inspectorBody').innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:0.4rem;flex-wrap:wrap;">
        <span class="pill pill-hot">IPMT urbano: ${fmt(p.ipmt_medio_urb, 1)} / 100</span>
        <div style="display:flex;gap:0.35rem;align-items:center;flex-wrap:wrap;">
          <button type="button" class="btn btn-sm" onclick="abrirFichaComunal('${p.cod_com}')">Ficha 1 pág.</button>
          <a href="visor.html?comuna=${p.cod_com}&cap=sec2" class="btn btn-sm btn-navy">Explorar ${esc(nomCom)} en Visor H3 ↗</a>
        </div>
      </div>
      <p style="font-size:0.8rem; margin-top:0.5rem;"><strong>Población Censo 2024:</strong> ${fmtInt(p.pob_censo2024)} hab. · <strong>Expuesta a isla crítica HH:</strong> ${fmtInt(p.pob_expuesta_isla_hh)} (${fmt(p.pct_pob_en_isla_critica_hh, 1)} %)<br/>
      <strong>Niños 0–5 y mayores 60+ en isla HH:</strong> ${fmtInt(p.pob_vuln_expuesta_isla_hh)} hab.<br/>
      <strong>SUHI* 2026 frente a valle irrigado:</strong> ${sg(p.suhi_vs_irrigado_c, 2)} °C · <strong>Brecha intracomunal 30 m (P95–P05):</strong> ${fmt(p.brecha_termica_intra_comuna_c, 2)} °C<br/>
      <strong>Cinemática 30 m (2014–2025):</strong> núcleo sat. ${fmt(p.pct_nucleo_saturado, 1)} % · frente/ruptura ${fmt(p.pct_frente_o_shock, 1)} % · enfriamiento/oasis ${fmt(p.pct_enfriamiento_o_oasis, 1)} %<br/>
      <strong>Meta aplicada (cartera E3):</strong> intervenir ${fmt(p.ha_intervencion_prioritaria, 1)} ha → beneficia a ${fmtInt(p.pob_beneficiada_directa)} hab. con <span class="mono">${sg(p.delta_e3_integrado_c, 2)} °C</span>.</p>
    `;
  }

  function populateTables() {
    // Tabla Comparativa Antofagasta vs RMS (sin desborde horizontal)
    document.getElementById('tblTesisVsRms').innerHTML = `
      <tr><td><strong>Escala geográfica</strong></td><td>Ciudad costera desértica lineal (29,8 km²)</td><td>Metrópoli en cuenca andina cerrada (3.158 km² imp. RM)</td></tr>
      <tr><td><strong>Población al término</strong></td><td class="mono-wrap">346.126 hab. (2012)</td><td class="mono-wrap">${fmtInt(D.kpis.pob_censo2024)} hab. (Censo 2024)</td></tr>
      <tr><td><strong>Contraste TST urbano frente a rural seco</strong></td><td class="mono-wrap">−1,3 a −2,9 °C (oasis costero frente a Atacama)</td><td class="mono-wrap">−6,82 a −9,13 °C (mediana secano; −5,66 a −7,93 media)</td></tr>
      <tr><td><strong>Contraste TST urbano frente a rural irrigado</strong></td><td>No aplica (entorno hiperárido sin valle regado)</td><td class="mono-wrap">+3,51 a +5,25 °C (mediana irrigada; +3,52 a +5,11 media)</td></tr>
      <tr><td><strong>Intensidad atmosférica nocturna CLUHI</strong></td><td class="mono-wrap">&lt; 3,0 °C (UCN frente a Aerop. Cerro Moreno)</td><td class="mono-wrap">+2,54 °C media estival · +6,59 °C noches P95</td></tr>
      <tr><td><strong>Correlación población × trayectoria IIUC/Tmín</strong></td><td class="mono-wrap">r = 0,75 (Antofagasta, IIUC relativa, 1982–2012)</td><td class="mono-wrap">r = 0,982 (pob.) · r = 0,990 (viv.) en Tmín borde (n = 5 censos 1992–2024 con satélite; r = 0,938 y 0,980 en n = 6 censos 1982–2024; SUHI rel.: r = −0,555)</td></tr>
      <tr><td><strong>Herramientas e insumos base</strong></td><td>12 escenas Landsat 5 TM (100 m, Jiménez-Muñoz y Sobrino en Model Builder ArcGIS 10); 2 estaciones (UCN/ACM) con Fourier en Excel y SPSS 19 (FONDECYT 1100657)</td><td>Cubo 42 años a 30 m (Data Cube Chile), MODIS día–noche 1 km, 20 est. DMC + olas 1961–2025, Fourier/Wavelet, NOAA ENOS/SAM/PDO y Censo 2024 en Python/H3</td></tr>
      <tr><td><strong>Hipótesis espacial y climática</strong></td><td>Plantea forma de <em>archipiélago</em> (p. 58) e indicios de ciclos <em>ENOS/IPO</em> (p. 54) en una ciudad costera piloto</td><td>Cuantifica coalescencia H3 (32 → 12), cinemática 30 m, sinergia olas DMC, salud día–noche y pronóstico 5d en cuenca continental</td></tr>
    `;

    // Tabla Estaciones DMC
    document.getElementById('tblEstacionesBody').innerHTML = D.estaciones_dmc.map(s => `
      <tr>
        <td class="mono"><strong>${s.cod_nac}</strong></td>
        <td><strong>${esc(s.nombre_estacion)}</strong></td>
        <td>${esc(titleEs(s.nom_com))}</td>
        <td class="mono">${fmtInt(s.altitud_dmc_m)}</td>
        <td>${esc(fmtTipologia(s.tipologia_icu_cit))}</td>
        <td class="mono">${fmt(s.dist_domo_gran_santiago_km, 2)}</td>
        <td class="mono">${fmt(s.frac_imp_1994 * 100, 1)} % → ${fmt(s.frac_imp_2026 * 100, 1)} %</td>
        <td class="mono"><strong>${sg(s.sen_lst_c_decada, 2)}</strong></td>
        <td class="mono">${sg(s.sen_ndvi_decada, 3)}</td>
      </tr>
    `).join('');

    // Tabla Morfometría 1994-2026
    if (D.espectral_y_morfometria && document.getElementById('tblMorfometriaBody')) {
      document.getElementById('tblMorfometriaBody').innerHTML = D.espectral_y_morfometria.morfometria.map(m => `
        <tr>
          <td class="mono"><strong>${m.anio}</strong></td>
          <td class="mono">${m.n_islas_urb}</td>
          <td class="mono">${fmt(m.area_total_islas_ha, 1)}</td>
          <td class="mono"><strong>${fmt(m.area_max_isla_ha, 1)}</strong></td>
          <td class="mono"><strong>${fmt(m.lpi_pct, 1)} %</strong></td>
          <td class="mono">${fmt(m.perimetro_total_km, 1)}</td>
          <td class="mono">${fmt(m.lsi_global, 3)}</td>
          <td class="mono">${fmt(m.enn_vecino_km, 2)}</td>
          <td class="mono" style="color:#b91c1c;">${sg(m.suhi_urb_media_vs_irrig_c, 2)} °C</td>
          <td class="mono" style="color:#2c5282;">${sg(m.suhi_urb_media_vs_secano_c, 2)} °C</td>
          <td class="mono">${fmt(m.frac_imp_gs_pct, 1)} %</td>
        </tr>
      `).join('');
    }

    // Tabla Sub-archipiélagos Internos MRCT (Cuadro 5.2)
    const tbMrct = document.getElementById('tblMrctSubislasBody');
    const subMrct = D.archipielagos_internos_mrct?.subarchipielagos || [];
    if (tbMrct && subMrct.length) {
      tbMrct.innerHTML = subMrct.slice(0, 15).map(r => `
        <tr>
          <td class="mono"><strong>${r.rank}</strong></td>
          <td><strong>${esc(titleEs(r.comuna_dominante))}</strong></td>
          <td class="mono">${fmt(r.area_ha, 1)}</td>
          <td class="mono" style="color:#b91c1c;"><strong>${fmt(r.tst520_max_local_c, 2)}</strong></td>
          <td class="mono">${sg(r.suhi_media_c, 2)}</td>
          <td class="mono">${fmt(r.grad_borde_c_100m, 2)}</td>
          <td class="mono">${sg(r.vel_intra_c_dec, 2)}</td>
          <td class="mono">${sg(r.acel_c_dec2, 2)}</td>
          <td class="mono">${r.anio_quiebre_modal || '—'}</td>
        </tr>
      `).join('');
    }

    // Tabla Regímenes 30 m
    document.getElementById('tblRegimenes30mBody').innerHTML = D.cinematica_pixel30m.regimenes.map(r => `
      <tr>
        <td><strong>${esc(fmtEstrato(r.estrato_nombre))}</strong></td>
        <td>${esc(fmtRegimen(r.regimen_nombre))}</td>
        <td class="mono">${fmtInt(r.n_pixeles_30m)}</td>
        <td class="mono">${fmt(r.superficie_ha, 1)}</td>
        <td class="mono"><strong>${fmt(r.pct_en_estrato, 1)} %</strong></td>
        <td class="mono">${fmt(r.suhi_2023_2025_c, 2)}</td>
        <td class="mono">${fmt(r.vel_suhi_c_dec, 2)}</td>
        <td class="mono">${fmt(r.vel_intra_c_dec, 2)}</td>
        <td class="mono">${fmt(r.delta_ndvi, 3)}</td>
      </tr>
    `).join('');

    // Tabla Priorización 52 Comunas (incluyendo MODIS noche DJF)
    const modisByCod = {};
    ((D.modis_nocturno_diurno && D.modis_nocturno_diurno.comunas_dia_noche) || []).forEach(r => {
      if (r && r.cod_com !== undefined) modisByCod[Number(r.cod_com)] = r.suhi_djf_noche_c;
    });
    const fmtPct = (v, d = 1) => (v === null || v === undefined || !isFinite(Number(v))) ? '—' : `${fmt(v, d)} %`;
    document.getElementById('tblComunasBody').innerHTML = D.comunas_tabla.map(c => `
      <tr>
        <td><strong>${esc(titleEs(c.nom_com))}</strong> <button type="button" class="link-ficha no-print" onclick="abrirFichaComunal('${c.cod_com}')" title="Abrir ficha comunal imprimible de 1 página">Ficha</button></td>
        <td>${esc(titleEs(c.nom_prov))}</td>
        <td class="mono">${fmtInt(c.pob_censo2024)}</td>
        <td class="mono"><strong>${fmtInt(c.pob_expuesta_isla_hh)}</strong></td>
        <td class="mono">${sg(c.suhi_vs_irrigado_c, 2)}</td>
        <td class="mono">${modisByCod[Number(c.cod_com)] !== undefined ? sg(modisByCod[Number(c.cod_com)], 2) : '—'}</td>
        <td class="mono">${fmt(c.brecha_termica_intra_comuna_c, 2)}</td>
        <td class="mono">${fmtPct(c.pct_nucleo_saturado, 1)}</td>
        <td class="mono">${fmtPct(c.pct_frente_o_shock, 1)}</td>
        <td class="mono">${fmtPct(c.pct_enfriamiento_o_oasis, 1)}</td>
        <td class="mono">${fmt(c.ha_intervencion_prioritaria, 1)}</td>
        <td class="mono"><strong>${fmt(c.delta_e3_integrado_c, 2)}</strong></td>
      </tr>
    `).join('');

    // Tabla Quiebres Megasequía Cap. 4
    const tbMq = document.getElementById('tblMegasequiaBody');
    const djfMq = D.calibracion_sensores?.quiebres_megasequia?.verano_djf || [];
    if (tbMq && djfMq.length) {
      tbMq.innerHTML = djfMq.map(r => `
        <tr>
          <td><strong>${esc(shortTipologia(r.tipologia_icu_cit))}</strong></td>
          <td class="mono">${fmt(r.lst_c_media_pre, 2)}</td>
          <td class="mono">${fmt(r.lst_c_media_post, 2)}</td>
          <td class="mono" style="color:#b91c1c;"><strong>${sg(r.lst_c_delta_post_menos_pre, 2)}</strong></td>
          <td class="mono">${fmt(r.lst_c_sen_pre_dec, 2)}</td>
          <td class="mono"><strong>${fmt(r.lst_c_sen_post_dec, 2)}</strong></td>
          <td class="mono"><strong>${r.lst_c_quiebre_pettitt_anio || '—'}</strong></td>
          <td class="mono">${r.lst_c_pettitt_p != null && Number(r.lst_c_pettitt_p) < 0.00001 ? '&lt; 0,00001' : fmt(r.lst_c_pettitt_p, 5)}</td>
          <td class="mono">${fmt(r.ndvi_delta_post_menos_pre, 3)}</td>
        </tr>
      `).join('');
    }

    // Tabla Regímenes Antes vs Después y Olas de Calor (Cuadro 4.2)
    const tbReg42 = document.getElementById('tblRegimenesAntesDespuesBody');
    const cmp42 = D.dcc_42y?.comparacion_regimenes || [];
    if (tbReg42 && cmp42.length) {
      const mLab = {
        qn_n_olas_tx: 'N.º olas de calor (Quinta Normal)',
        qn_dias_hw_tx: 'Días en ola de calor (Quinta Normal)',
        qn_tmax_c: 'Tmáx media estacional (°C, QN)',
        tst_urbano_p50_c: 'TST* urbana mediana 520 m (°C)',
        tst_rural_irrigado_p50_c: 'TST* rural irrigada 520 m (°C)',
        suhi_urb_vs_irrig_c: 'SUHI urbana vs. irrigado (°C)',
        suhi_p95_c: 'SUHI percentil 95 interno (°C)',
        env_area_ha: 'Envolvente cálida ≥ +2 °C (ha)',
        max4c_area_ha: 'Núcleos máximos ≥ +4 °C (ha)',
        oasis_area_ha: 'Oasis frescos ≤ −1,5 °C (ha)',
      };
      const cLab = {
        'VERANO_DJF|Pre_2010_vs_Post_2010': 'Verano DJF · Pre vs. Post 2010',
        'VERANO_DJF|Basal_vs_Alta_Carga_Olas_Calor': 'Verano DJF · Basal (0–1) vs. ≥2 olas',
        'INVIERNO_JJA|Pre_2010_vs_Post_2010': 'Invierno JJA · Pre vs. Post 2010',
      };
      const fRows = cmp42.filter(r => mLab[r.metrica]);
      tbReg42.innerHTML = fRows.map(r => {
        const dec = r.metrica.includes('area_ha') ? 0 : 2;
        const sg = (r.delta_media_b_menos_a > 0 ? '+' : '');
        const cl = r.mw_p_valor !== null && r.mw_p_valor < 0.05 ? 'color:#b91c1c;font-weight:700;' : '';
        const pctStr = (r.delta_pct === null || (r.metrica.includes('suhi') && Math.abs(Number(r.media_a)) < 0.5))
          ? 'n.a.'
          : `${r.delta_pct > 0 ? '+' : ''}${fmt(r.delta_pct, 1)} %`;
        return `<tr>
          <td><strong>${esc(cLab[`${r.temporada}|${r.comparacion}`] || r.comparacion)}</strong></td>
          <td>${esc(mLab[r.metrica])}</td>
          <td class="mono">${fmt(r.media_a, dec)} (n=${r.n_a})</td>
          <td class="mono"><strong>${fmt(r.media_b, dec)}</strong> (n=${r.n_b})</td>
          <td class="mono" style="${cl}">${sg}${fmt(r.delta_media_b_menos_a, dec)}</td>
          <td class="mono">${pctStr}</td>
          <td class="mono">${r.mw_p_valor !== null ? (r.mw_p_valor < 0.0001 ? '&lt; 0,0001' : fmt(r.mw_p_valor, 4)) : '—'}</td>
        </tr>`;
      }).join('');
    }

    const tbVal = document.getElementById('tblModisValBody');
    const valM = D.modis_nocturno_diurno?.validacion_dmc_detalle || [];
    if (tbVal && valM.length) {
      const tNom = { VERANO_DJF: 'Verano (DJF)', INVIERNO_JJA: 'Invierno (JJA)' };
      const sNom = { MOD11A2: 'Terra (~10:30 / 22:30 h)', MYD11A2: 'Aqua (~13:30 / 01:30 h)' };
      const sg = (v) => (v === null || v === undefined) ? '—' : `${v > 0 ? '+' : ''}${fmt(v, 2)}`;
      tbVal.innerHTML = valM.map(r => `
        <tr>
          <td><strong>${tNom[r.temporada] || esc(r.temporada)}</strong></td>
          <td>${sNom[r.producto] || esc(r.producto)}</td>
          <td class="mono">${fmtInt(r.n_pares_noche_tmin)}</td>
          <td class="mono"><strong>${fmt(r.r_noche_vs_tmin, 3)}</strong></td>
          <td class="mono">${sg(r.delta_noche_menos_tmin_c)}</td>
          <td class="mono"><strong>${fmt(r.r_noche_vs_00_05, 3)}</strong></td>
          <td class="mono">${fmtInt(r.n_pares_dia_tmax)}</td>
          <td class="mono">${fmt(r.r_dia_vs_tmax, 3)}</td>
          <td class="mono">${sg(r.delta_dia_menos_tmax_c)}</td>
        </tr>
      `).join('');
    }

    // Diccionario metodológico autocontenido (Cap. 7)
    window.filtrarDiccionarioSec7 = function () {
      const tb = document.getElementById('tblDiccionarioBody');
      if (!tb) return;
      const q = (document.getElementById('inpFiltroDiccSec7')?.value || '').trim().toLowerCase();
      const rows = (D.diccionario_variables || []).filter(r =>
        !q || [r.codigo, r.nombre, r.unidad, r.escala, r.definicion, r.metodo_y_fuente].join(' ').toLowerCase().includes(q)
      );
      tb.innerHTML = rows.map(r => `
        <tr>
          <td class="mono"><strong>${esc(r.codigo)}</strong></td>
          <td><strong>${esc(r.nombre)}</strong></td>
          <td class="mono">${esc(r.unidad)}</td>
          <td>${esc(r.escala)}</td>
          <td>${esc(r.definicion)}</td>
          <td style="font-size:0.76rem;color:#475569;">${esc(r.metodo_y_fuente)}</td>
        </tr>
      `).join('');
      const cnt = document.getElementById('cntDiccSec7');
      if (cnt) cnt.textContent = `${rows.length} de ${(D.diccionario_variables || []).length} definiciones mostradas`;
    };
    window.filtrarDiccionarioSec7();

    // 7 tablas científicas cargadas en el DOM de lectura abierta
  }

  function evalArmonicosReales(serieNom, a0, doys, kMax) {
    const harms = (D.espectral_y_morfometria && D.espectral_y_morfometria.armonicos_12 || [])
      .filter(r => r.serie === serieNom && r.k <= kMax);
    const w0 = 2 * Math.PI / 365.25;
    return doys.map(d => {
      let val = a0;
      harms.forEach(h => {
        val += h.ak * Math.cos(h.k * w0 * (d - 1)) + h.bk * Math.sin(h.k * w0 * (d - 1));
      });
      return Number(val.toFixed(3));
    });
  }

  window.setFourierPaso = function (paso, btnEl) {
    if (btnEl && btnEl.parentNode) {
      btnEl.parentNode.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
      btnEl.classList.add('active');
    }
    if (typeof Plotly === 'undefined' || !D.espectral_y_morfometria) return;
    const c365 = D.espectral_y_morfometria.ciclo_365;
    const doys = c365.map(r => r.doy);
    const meanU = c365.reduce((s, r) => s + r.tmin_urb_fourier, 0) / c365.length;
    const meanR = c365.reduce((s, r) => s + r.tmin_rur_fourier, 0) / c365.length;
    const descEl = document.getElementById('descFourierPaso');
    const traces = [];
    const shapes = [];

    if (paso === 'k1') {
      const u1 = evalArmonicosReales('Tmin_Urbana', meanU, doys, 1);
      const r1 = evalArmonicosReales('Tmin_Rural_Irrigado', meanR, doys, 1);
      traces.push(
        { x: doys, y: c365.map(r => r.tmin_urb_obs), name: 'Tmín urbana observada', type: 'scatter', mode: 'lines', line: { color: 'rgba(184,51,42,0.28)', width: 1 } },
        { x: doys, y: u1, name: 'Solo armónico k=1 urbano (365,25 d)', type: 'scatter', mode: 'lines', line: { color: P.heat, width: 3 } },
        { x: doys, y: r1, name: 'Solo armónico k=1 rural irrigado', type: 'scatter', mode: 'lines', line: { color: P.steel, width: 3 } }
      );
      if (descEl) descEl.textContent = 'Paso 1 (k = 1): el primer armónico explica el 98,7 % de la varianza de la Tmín absoluta anual (ciclo verano–invierno; frente a 67,7 % de la energía armónica de la brecha nocturna CLUHI), con desfase de +0,7 días en el ajuste OLS diario sin suavizar y +2,72 días en la onda estacional suavizada.';
    } else if (paso === 'k1_2') {
      const u2 = evalArmonicosReales('Tmin_Urbana', meanU, doys, 2);
      const r2 = evalArmonicosReales('Tmin_Rural_Irrigado', meanR, doys, 2);
      traces.push(
        { x: doys, y: c365.map(r => r.tmin_urb_obs), name: 'Tmín urbana observada', type: 'scatter', mode: 'lines', line: { color: 'rgba(184,51,42,0.32)', width: 1 } },
        { x: doys, y: u2, name: 'Síntesis k=1..2 urbana', type: 'scatter', mode: 'lines', line: { color: P.heat, width: 3 } },
        { x: doys, y: r2, name: 'Síntesis k=1..2 rural irrigado', type: 'scatter', mode: 'lines', line: { color: P.steel, width: 3 } }
      );
      if (descEl) descEl.textContent = 'Paso 2 (k = 1 + k = 2): al sumar el ciclo semestral (182,6 días), se ajusta la asimetría entre los descensos de otoño y los ascensos térmicos de primavera.';
    } else if (paso === 'satelite') {
      const ptVer = c365.find(r => r.doy === 20) || c365[19];
      const ptInv = c365.find(r => r.doy === 196) || c365[195];
      traces.push(
        { x: doys, y: c365.map(r => r.tmin_urb_fourier), name: 'Línea base Fourier urbana', type: 'scatter', mode: 'lines', line: { color: P.heat, width: 2.8 } },
        { x: doys, y: c365.map(r => r.tmin_rur_fourier), name: 'Línea base Fourier rural', type: 'scatter', mode: 'lines', line: { color: P.steel, width: 2.8 } },
        { x: [ptVer.doy, ptInv.doy], y: [ptVer.tmin_urb_fourier, ptInv.tmin_urb_fourier], name: 'Ventana satelital estival (d. 20) vs. invernal (d. 196)', type: 'scatter', mode: 'markers+text', text: ['Escena ene. (alta insolación)', 'Escena jul. (inversión)'], textposition: ['bottom right', 'top center'], marker: { color: [P.heatDeep, P.navy], size: 11, symbol: 'diamond' } }
      );
      shapes.push(
        { type: 'rect', x0: 1, x1: 60, y0: 0, y1: 1, yref: 'paper', fillcolor: 'rgba(184,51,42,0.10)', line: { width: 0 } },
        { type: 'rect', x0: 180, x1: 243, y0: 0, y1: 1, yref: 'paper', fillcolor: 'rgba(0,56,101,0.10)', line: { width: 0 } }
      );
      if (descEl) descEl.textContent = 'Paso 3 (acoplamiento satelital): la curva estacional de Fourier ayuda a situar cada pasada Landsat de verano (días 1–60) frente a invierno (días 180–243), descontando el ciclo solar astronómico antes de comparar anomalías.';
    } else {
      traces.push(
        { x: doys, y: c365.map(r => r.tmin_urb_p90), line: { width: 0 }, showlegend: false, hoverinfo: 'skip' },
        { x: doys, y: c365.map(r => r.tmin_urb_p10), fill: 'tonexty', fillcolor: 'rgba(184,51,42,0.12)', line: { width: 0 }, name: 'Rango P10–P90 urbano' },
        { x: doys, y: c365.map(r => r.tmin_urb_obs), name: 'Tmín urbana observada', type: 'scatter', mode: 'lines', line: { color: 'rgba(184,51,42,0.42)', width: 1.2 } },
        { x: doys, y: c365.map(r => r.tmin_urb_fourier), name: 'Ajuste Fourier urbano (k=1..12)', type: 'scatter', mode: 'lines', line: { color: P.heat, width: 2.8 } },
        { x: doys, y: c365.map(r => r.tmin_rur_obs), name: 'Rural irrigado observado', type: 'scatter', mode: 'lines', line: { color: 'rgba(59,110,156,0.45)', width: 1.2 } },
        { x: doys, y: c365.map(r => r.tmin_rur_fourier), name: 'Ajuste Fourier rural (desfase −2,7 d)', type: 'scatter', mode: 'lines', line: { color: P.steel, width: 2.8 } }
      );
      if (descEl) descEl.textContent = 'Serie promedio 2015–2026 con banda interdecil (P10–P90): se observa cómo la curva urbana desciende con un retraso de 2,72 días respecto del valle agrícola irrigado por mayor inercia térmica de los materiales.';
    }

      const monthTicks = [1, 32, 60, 91, 121, 152, 182, 213, 244, 274, 305, 335];
      const monthNames = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
      Plotly.react('chartFourier365', traces, pLayout({
        margin: { t: 48, r: 16, b: 42, l: 48 },
        xaxis: { title: 'Mes del año (días 1–365)', tickmode: 'array', tickvals: monthTicks, ticktext: monthNames },
        yaxis: { title: 'Tmín a 520 m (°C)' },
        shapes,
        legend: { orientation: 'h', y: 1.04, yanchor: 'bottom', x: 0 },
      }), { responsive: true, displayModeBar: false });
    };

    function renderSec3Charts() {
      if (typeof Plotly === 'undefined' || chartsReady.sec3) return;
      chartsReady.sec3 = true;
      const cm = D.climatologia_fourier.ciclo_mensual;
      const meses = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
      Plotly.newPlot('chartCicloMensual', [
        { x: meses, y: cm.map(r => r.iiuc_noct_media_c), name: 'CLUHI nocturna (00–05 h)', type: 'scatter', mode: 'lines+markers', line: { color: P.heat, width: 3 } },
        { x: meses, y: cm.map(r => r.iiuc_min_media_c), name: 'CLUHI de Tmín diaria', type: 'scatter', mode: 'lines+markers', line: { color: P.navy, width: 2.2 } },
        { x: meses, y: cm.map(r => r.iiuc_min_p90_c), name: 'Percentil 90 en noches críticas', type: 'scatter', mode: 'lines', line: { color: P.amber, dash: 'dot', width: 2 } },
      ], pLayout({ margin: { t: 48, r: 16, b: 36, l: 46 }, legend: { orientation: 'h', y: 1.04, yanchor: 'bottom', x: 0 } }), { responsive: true, displayModeBar: false });

      const f15 = D.climatologia_fourier.serie_tn_historica;
      Plotly.newPlot('chartFig15Hist', [
        { x: f15.map(r => r.fecha), y: f15.map(r => r.iiuc_tn_anual_c), name: 'ΔTN Quinta Normal − Pudahuel', type: 'scatter', mode: 'lines+markers', line: { color: P.navy, width: 2.2 }, marker: { size: 4 } }
      ], pLayout({
        margin: { t: 22, r: 16, b: 36, l: 48 },
        yaxis: { title: 'IIUC ΔTN (°C)' },
        shapes: [{ type: 'line', x0: 1961, x1: 2023, y0: 0, y1: 0, line: { color: '#94a3b8', dash: 'dash' } }],
      }), { responsive: true, displayModeBar: false });

      const zMat = [];
      for (let m = 1; m <= 12; m++) {
        const row = [];
        for (let h = 0; h < 24; h++) {
          const hit = D.climatologia_fourier.inversion_matriz.find(x => x.mes === m && x.hora_local === h);
          row.push(hit ? hit.pct_horas_con_inversion : 0);
        }
        zMat.push(row);
      }
      Plotly.newPlot('chartInversionHeatmap', [{
        z: zMat, x: [...Array(24).keys()], y: meses, type: 'heatmap', colorscale: [[0, '#f4f6f9'], [0.35, '#cbd5e1'], [0.65, '#e69f00'], [1, P.heatDeep]],
        colorbar: { title: '% h inv.' }
      }], pLayout({ margin: { t: 20, r: 16, b: 42, l: 48 }, xaxis: { title: 'Hora local (LT)' } }), { responsive: true, displayModeBar: false });

      const esp = D.espectral_y_morfometria;
      if (esp) {
        window.setFourierPaso('completo');

        const fft = esp.fft_espectro;
        const h12 = esp.armonicos_12.filter(r => r.serie === 'CLUHI_Nocturna_00_05');
        Plotly.newPlot('chartFourierEspectro', [
          { x: fft.map(r => r.periodo_dias), y: fft.map(r => r.amplitud_c), name: 'Espectro FFT continuo (CLUHI)', type: 'scatter', mode: 'lines', line: { color: P.navy, width: 1.9 } },
          { x: h12.map(r => r.periodo_dias), y: h12.map(r => r.amplitud_c), name: 'Armónicos discretos k=1..12', type: 'scatter', mode: 'markers', marker: { color: P.heat, size: 8 } },
        ], pLayout({
          margin: { t: 66, r: 16, b: 44, l: 48 },
          xaxis: { title: 'Período (días, escala logarítmica)', type: 'log', tickmode: 'array', tickvals: [10, 20, 50, 91, 183, 365], ticktext: ['10', '20', '50', '91', '183', '365'] },
          yaxis: { title: 'Amplitud (°C)' },
          shapes: [
            { type: 'line', x0: 365.25, x1: 365.25, y0: 0, y1: 1, yref: 'paper', line: { color: P.heat, width: 1.1, dash: 'dot' } },
            { type: 'line', x0: 182.6, x1: 182.6, y0: 0, y1: 1, yref: 'paper', line: { color: P.amber, width: 1.1, dash: 'dot' } },
            { type: 'line', x0: 91.3, x1: 91.3, y0: 0, y1: 1, yref: 'paper', line: { color: P.steel, width: 1.0, dash: 'dot' } },
          ],
          annotations: [
            { x: Math.log10(365.25), y: 1.02, yref: 'paper', xanchor: 'right', yanchor: 'bottom', text: '365 d', showarrow: false, font: { size: 9, color: P.heat } },
            { x: Math.log10(182.6), y: 1.02, yref: 'paper', yanchor: 'bottom', text: '183 d', showarrow: false, font: { size: 9, color: P.amber } },
            { x: Math.log10(91.3), y: 1.02, yref: 'paper', yanchor: 'bottom', text: '91 d', showarrow: false, font: { size: 9, color: P.steel } },
          ],
          legend: { orientation: 'h', y: 1.11, yanchor: 'bottom', x: 0 },
        }), { responsive: true, displayModeBar: false });

        const c24v = esp.ciclo_24h.filter(r => r.temporada === 'VERANO_DJF');
        const c24i = esp.ciclo_24h.filter(r => r.temporada === 'INVIERNO_JJA');
        Plotly.newPlot('chartCiclo24h', [
          { x: c24v.map(r => r.hora_local), y: c24v.map(r => r.cluhi_urb_menos_rur_c), name: 'Verano CLUHI', type: 'scatter', mode: 'lines+markers', line: { color: P.heat, width: 2.6 } },
          { x: c24i.map(r => r.hora_local), y: c24i.map(r => r.cluhi_urb_menos_rur_c), name: 'Invierno CLUHI', type: 'scatter', mode: 'lines', line: { color: P.amber, width: 1.9 } },
          { x: c24i.map(r => r.hora_local), y: c24i.map(r => r.inversion_loprado_menos_pudahuel_c), name: 'Inv. cerro−valle', type: 'scatter', mode: 'lines+markers', line: { color: P.navy, width: 2.3, dash: 'dot' } },
        ], pLayout({ margin: { t: 54, r: 12, b: 38, l: 44 }, xaxis: { title: 'Hora local (0–23 h)' }, yaxis: { title: 'ΔT (°C)' }, shapes: [{ type: 'line', x0: 0, x1: 23, y0: 0, y1: 0, line: { color: '#94a3b8', dash: 'dash' } }], legend: { orientation: 'h', y: 1.04, yanchor: 'bottom', x: 0, font: { size: 9.2 } } }), { responsive: true, displayModeBar: false });

        if (document.getElementById('chartCiclo24hTemperaturas')) {
          Plotly.newPlot('chartCiclo24hTemperaturas', [
            { x: c24v.map(r => r.hora_local), y: c24v.map(r => r.urb_intradomo_520m_c), name: 'Verano urb. (520 m)', type: 'scatter', mode: 'lines+markers', line: { color: P.heat, width: 2.3 } },
            { x: c24v.map(r => r.hora_local), y: c24v.map(r => r.rural_irrigado_520m_c), name: 'Verano rur. irrigado', type: 'scatter', mode: 'lines', line: { color: P.cool, width: 2.1 } },
            { x: c24i.map(r => r.hora_local), y: c24i.map(r => r.loprado_1068m_c), name: 'Inv. Lo Prado (1.068 m)', type: 'scatter', mode: 'lines', line: { color: P.amber, width: 2.0, dash: 'dash' } },
            { x: c24i.map(r => r.hora_local), y: c24i.map(r => r.pudahuel_474m_c), name: 'Inv. Pudahuel (474 m)', type: 'scatter', mode: 'lines+markers', line: { color: P.navy, width: 2.0, dash: 'dot' } },
          ], pLayout({ margin: { t: 54, r: 12, b: 38, l: 44 }, xaxis: { title: 'Hora local (0–23 h)' }, yaxis: { title: 'Temperatura (°C)' }, legend: { orientation: 'h', y: 1.04, yanchor: 'bottom', x: 0, font: { size: 8.6 } } }), { responsive: true, displayModeBar: false });
        }

        const wv = esp.wavelet;
        const wCols = ['potencia_T6m', 'potencia_T12m', 'potencia_T24m', 'potencia_T36m', 'potencia_T48m', 'potencia_T60m', 'potencia_T84m', 'potencia_T120m'];
        const wPeriods = [6, 12, 24, 36, 48, 60, 84, 120];
        const wLabels = ['6 m', '12 m (anual)', '24 m', '36 m (ENOS)', '48 m', '60 m', '84 m', '120 m (decadal)'];
        const wX = wv.map(r => r.fecha_mes);
        const wRaw = wCols.map(c => wv.map(r => Number(r[c] || 0)));
        const wLog = wRaw.map(row => row.map(v => Math.log10(1 + Math.max(0, v))));
        const wTxt = wLabels.map(lbl => wv.map(() => lbl));
        const wvEl = document.getElementById('chartWaveletMorlet');
        const isMobWv = (wvEl && wvEl.clientWidth > 0 ? wvEl.clientWidth : window.innerWidth) < 520;
        const wTraces = [{
          z: wLog, customdata: wRaw, text: wTxt, x: wX, y: [0, 1, 2, 3, 4, 5, 6, 7], type: 'heatmap', colorscale: 'Cividis',
          colorbar: { title: isMobWv ? 'log₁₀(1+P)' : 'Intensidad<br>log₁₀(1+P)', titlefont: { size: 9 }, thickness: isMobWv ? 10 : 18 },
          hovertemplate: '<b>%{x}</b> · ciclo %{text}<br>Potencia real: %{customdata:.2f}<br>log₁₀(1+P): %{z:.2f}<extra></extra>',
          showlegend: false,
        }];
        const coiArr = window.CIT_ENOS_IPCC?.wavelet_coi_ar1?.coi_periodo_max_bimes;
        const wAnn = [{
          x: isMobWv ? '2009-06' : '2010-06', y: 0.96, yref: 'paper',
          xanchor: isMobWv ? 'right' : 'left',
          text: isMobWv ? '2010' : 'Inicio megasequía (2010)',
          showarrow: false, bgcolor: 'rgba(7,17,30,0.75)', font: { size: isMobWv ? 8.5 : 9.5, color: '#ffffff' },
        }];
        if (Array.isArray(coiArr) && coiArr.length === wv.length) {
          const mapCoiY = (p) => {
            if (!isFinite(p) || p <= wPeriods[0]) return 0;
            if (p >= wPeriods[wPeriods.length - 1]) return 7.42;
            for (let i = 0; i < wPeriods.length - 1; i++) {
              if (p <= wPeriods[i + 1]) return i + (p - wPeriods[i]) / (wPeriods[i + 1] - wPeriods[i]);
            }
            return 7.42;
          };
          wTraces.push({
            x: wX, y: coiArr.map(mapCoiY), customdata: coiArr,
            type: 'scatter', mode: 'lines', name: 'COI (borde confiable)',
            line: { color: '#ffffff', width: 2.2, dash: 'dash' },
            hovertemplate: '<b>%{x}</b><br>Límite COI: %{customdata:.1f} meses<extra></extra>',
          });
          wAnn.push({ x: '1953-09', y: 2.55, xanchor: 'left', text: 'COI', showarrow: false, bgcolor: 'rgba(7,17,30,0.68)', font: { size: 8.5, color: '#ffffff' } });
        }
        Plotly.newPlot('chartWaveletMorlet', wTraces, pLayout({
          margin: { t: 24, r: isMobWv ? 12 : 22, b: isMobWv ? 58 : 46, l: isMobWv ? 78 : 122 },
          xaxis: { title: { text: 'Tiempo (1950–2026)', standoff: isMobWv ? 14 : 8 }, automargin: true },
          yaxis: { automargin: true, tickmode: 'array', tickvals: [0, 1, 2, 3, 4, 5, 6, 7], ticktext: wLabels, range: [-0.5, 7.5] },
          showlegend: false,
          shapes: [{ type: 'line', x0: '2010-01', x1: '2010-01', y0: 0, y1: 1, yref: 'paper', line: { color: '#ffffff', width: 2, dash: 'dash' } }],
          annotations: wAnn,
        }), { responsive: true, displayModeBar: false });
      }
    }

    function shortTipologia(t) {
      const s = String(t || '');
      if (s.startsWith('1_')) return 'Urb. intradomo';
      if (s.startsWith('2_')) return 'Urb. borde GS';
      if (s.startsWith('3A_')) return 'Rural irrigado';
      if (s.startsWith('3B_')) return 'Rural secano';
      if (s.startsWith('4_')) return 'Alta cordillera';
      return s.replace(/_/g, ' ').slice(0, 18);
    }

    function renderSec4Charts() {
      if (typeof Plotly === 'undefined' || chartsReady.sec4) return;
      chartsReady.sec4 = true;
      const ac = D.calibracion_sensores.acoplamiento_estacional;
      const tipos = [...new Set(ac.map(r => r.tipologia_icu_cit))];
      const estNombres = { '1_VERANO_DJF': 'Verano (DJF)', '2_OTONO_MAM': 'Otoño (MAM)', '3_INVIERNO_JJA': 'Invierno (JJA)', '4_PRIMAVERA_SON': 'Primavera (SON)' };
      const estColors = { '1_VERANO_DJF': P.heat, '2_OTONO_MAM': P.amber, '3_INVIERNO_JJA': P.navy, '4_PRIMAVERA_SON': P.steel };
      const ests = ['1_VERANO_DJF', '2_OTONO_MAM', '3_INVIERNO_JJA', '4_PRIMAVERA_SON'];
      const traces = ests.map(es => ({
        x: tipos.map(shortTipologia),
        y: tipos.map(t => { const h = ac.find(r => r.tipologia_icu_cit === t && r.estacion_austral === es); return h ? h.delta_piel_aire_medio_c : 0; }),
        name: estNombres[es] || es.slice(2), type: 'bar',
        marker: { color: estColors[es] || P.subtle }
      }));
      Plotly.newPlot('chartDesacople', traces, pLayout({ barmode: 'group', margin: { t: 54, r: 12, b: 74, l: 54 }, yaxis: { title: 'Δ(TST − T 2 m) °C' }, xaxis: { tickangle: -20, automargin: true }, legend: { orientation: 'h', y: 1.04, yanchor: 'bottom', x: 0, font: { size: 9 } } }), { responsive: true, displayModeBar: false });

      const trs = D.calibracion_sensores.tendencias_tipologia.filter(r => r.estacion_austral === '1_VERANO_DJF');
      Plotly.newPlot('chartTend42y', [{
        x: trs.map(r => shortTipologia(r.tipologia_icu_cit)),
        y: trs.map(r => r.sen_lst_c_decada),
        type: 'bar',
        marker: { color: [P.heat, P.amber, P.cool, P.heatDeep, P.navy] }
      }], pLayout({ margin: { t: 22, r: 12, b: 74, l: 54 }, yaxis: { title: 'Theil–Sen (°C/década)' }, xaxis: { tickangle: -20, automargin: true } }), { responsive: true, displayModeBar: false });

      const m10 = D.modis_nocturno_diurno;
      if (m10 && Array.isArray(m10.serie_combinada_djf) && document.getElementById('chartModisDiaNoche')) {
        const s = m10.serie_combinada_djf;
        const yrs = s.map(r => r.anio);
        Plotly.newPlot('chartModisDiaNoche', [
          { x: yrs, y: s.map(r => r.suhi_dia_vs_irr), name: 'Día vs. irrigado', type: 'scatter', mode: 'lines+markers', line: { color: P.heat, width: 2.3 }, marker: { size: 4 } },
          { x: yrs, y: s.map(r => r.suhi_noche_vs_irr), name: 'Noche vs. irrigado', type: 'scatter', mode: 'lines+markers', line: { color: P.navy, width: 2.6 }, marker: { size: 5 } },
          { x: yrs, y: s.map(r => r.suhi_noche_vs_sec), name: 'Noche vs. secano', type: 'scatter', mode: 'lines', line: { color: P.cool, width: 2, dash: 'dash' } },
          { x: yrs, y: s.map(r => r.suhi_dia_vs_sec), name: 'Día vs. secano', type: 'scatter', mode: 'lines', line: { color: P.amber, width: 1.8, dash: 'dot' } },
        ], pLayout({
          margin: { t: 54, r: 12, b: 36, l: 46 },
          yaxis: { title: 'SUHI MODIS (°C)' },
          shapes: [{ type: 'line', x0: yrs[0], x1: yrs[yrs.length - 1], y0: 0, y1: 0, line: { color: '#94a3b8', dash: 'dash' } }],
          legend: { orientation: 'h', y: 1.04, yanchor: 'bottom', x: 0, font: { size: 8.8 } },
        }), { responsive: true, displayModeBar: false });
      }
      if (m10 && Array.isArray(m10.comunas_dia_noche) && document.getElementById('chartModisComunasDiaNoche')) {
        const topN = m10.comunas_dia_noche.slice(0, 8);
        const extras = ['QUILICURA', 'CONCHALÍ', 'PUDAHUEL', 'CERRILLOS']
          .map(nm => m10.comunas_dia_noche.find(c => String(c.nom_com).toUpperCase() === nm))
          .filter(c => c && !topN.some(t => t.cod_com === c.cod_com));
        const sel = topN.concat(extras.slice(0, 2));
        const lbls = sel.map(c => titleEs(c.nom_com));
        Plotly.newPlot('chartModisComunasDiaNoche', [
          { x: lbls, y: sel.map(c => c.suhi_djf_dia_c), name: 'Día (~10:30/13:30)', type: 'bar', marker: { color: P.amber } },
          { x: lbls, y: sel.map(c => c.suhi_djf_noche_c), name: 'Noche (~22:30/01:30)', type: 'bar', marker: { color: P.navy } },
        ], pLayout({
          barmode: 'group', margin: { t: 50, r: 10, b: 78, l: 46 },
          yaxis: { title: 'SUHI verano (°C)' }, xaxis: { tickangle: -28, automargin: true },
          legend: { orientation: 'h', y: 1.04, yanchor: 'bottom', x: 0, font: { size: 9 } },
        }), { responsive: true, displayModeBar: false });
      }

      renderPixelAnualChart('VERANO_DJF');
    }

    function renderSec5Charts() {
      if (typeof Plotly === 'undefined' || chartsReady.sec5) return;
      chartsReady.sec5 = true;
      const djfMq = D.calibracion_sensores?.quiebres_megasequia?.verano_djf || [];
      if (djfMq.length && document.getElementById('chartMegasequiaRegimen')) {
        const lbls = djfMq.map(r => shortTipologia(r.tipologia_icu_cit));
        Plotly.newPlot('chartMegasequiaRegimen', [
          { x: lbls, y: djfMq.map(r => r.lst_c_media_pre), name: 'TST media pre-2010 (1984–2009)', type: 'bar', marker: { color: P.steel } },
          { x: lbls, y: djfMq.map(r => r.lst_c_media_post), name: 'TST media megasequía (2010–2026)', type: 'bar', marker: { color: P.heat } },
          { x: lbls, y: djfMq.map(r => r.lst_c_delta_post_menos_pre), name: 'Salto térmico Δ (°C)', type: 'scatter', mode: 'lines+markers+text', text: djfMq.map(r => `+${fmt(r.lst_c_delta_post_menos_pre, 1)} °C`), textposition: 'top center', textfont: { size: 10.5, color: P.navy }, cliponaxis: false, yaxis: 'y2', line: { color: P.navy, width: 2.5 }, marker: { size: 8, color: P.navy } },
        ], pLayout({
          barmode: 'group', margin: { t: 58, r: 54, b: 82, l: 55 },
          yaxis: { title: 'TST verano DJF (°C)', range: [25, 64] },
          yaxis2: { title: 'Salto Δ (°C)', overlaying: 'y', side: 'right', range: [-3.5, 8.8], tickvals: [0, 2, 4, 6, 8], showgrid: false },
          xaxis: { tickangle: -18, automargin: true },
          legend: { orientation: 'h', y: 1.04, yanchor: 'bottom', x: 0 },
        }), { responsive: true, displayModeBar: false });
      }
      renderOlasCalorYRespuesta42y('VERANO_DJF');
      renderPettittH3Anios42y();
      const qEst = D.cinematica_pixel30m?.quiebres_estratos || [];
      if (qEst.length && document.getElementById('chartQuiebres30mEstratos')) {
        const yrs = qEst.map(r => r.anio_q);
        Plotly.newPlot('chartQuiebres30mEstratos', [
          { x: yrs, y: qEst.map(r => (r['1_Gran_Santiago'] || 0) / 1000), name: 'Gran Santiago urbano', type: 'bar', marker: { color: P.heat } },
          { x: yrs, y: qEst.map(r => (r['2_Satelites_Borde'] || 0) / 1000), name: 'Satélites y borde', type: 'bar', marker: { color: P.amber } },
          { x: yrs, y: qEst.map(r => (r['3A_Rural_Irrigado'] || 0) / 1000), name: 'Rural valle irrigado', type: 'bar', marker: { color: P.steel } },
          { x: yrs, y: qEst.map(r => (r['3B_Rural_Secano'] || 0) / 1000), name: 'Rural secano', type: 'bar', marker: { color: '#94a3b8' } },
        ], pLayout({
          barmode: 'stack', margin: { t: 52, r: 16, b: 40, l: 55 },
          xaxis: { title: 'Año de mayor salto térmico (2016–2024)', dtick: 1 },
          yaxis: { title: 'Miles de píxeles activos (30 m)' },
          legend: { orientation: 'h', y: 1.04, yanchor: 'bottom', x: 0 },
        }), { responsive: true, displayModeBar: false });
      }
    }

    function renderOlasCalorYRespuesta42y(temp) {
      const el = document.getElementById('chartOlasCalorYRespuesta42y');
      if (!el || typeof Plotly === 'undefined' || !D.dcc_42y) return;
      const rows = (temp === 'INVIERNO_JJA' ? D.dcc_42y.serie_jja : D.dcc_42y.serie_djf) || [];
      if (!rows.length) return;
      const yrs = rows.map(r => r.anio);
      Plotly.newPlot(el, [
        { x: yrs, y: rows.map(r => r.qn_dias_hw_tx), name: temp === 'INVIERNO_JJA' ? 'Días racha cálida JJA (QN)' : 'Días ola de calor DJF (QN)', type: 'bar', marker: { color: 'rgba(180,83,9,0.48)' } },
        { x: yrs, y: rows.map(r => r.tst_urbano_p50_c), name: 'TST* urbana 520 m (°C)', type: 'scatter', mode: 'lines+markers', yaxis: 'y2', line: { color: P.heat, width: 2.5 }, marker: { size: 4 } },
        { x: yrs, y: rows.map(r => r.tst_rural_irrigado_p50_c), name: 'TST* valle irrigado (°C)', type: 'scatter', mode: 'lines', yaxis: 'y2', line: { color: P.cool, width: 2, dash: 'dash' } },
      ], pLayout({
        margin: { t: 56, r: 48, b: 36, l: 46 },
        yaxis: { title: 'Días / temporada (DMC)' },
        yaxis2: { title: 'TST* 520 m (°C)', overlaying: 'y', side: 'right', showgrid: false },
        shapes: [{ type: 'line', x0: 2009.5, x1: 2009.5, y0: 0, y1: 1, yref: 'paper', line: { color: P.navy, width: 1.5, dash: 'dot' } }],
        annotations: [{ x: 2010.2, y: 0.96, yref: 'paper', text: '2010→', showarrow: false, font: { size: 9.5, color: P.navy } }],
        legend: { orientation: 'h', y: 1.04, yanchor: 'bottom', x: 0, font: { size: 8.8 } },
      }), { responsive: true, displayModeBar: false });
    }

    function renderPettittH3Anios42y() {
      const el = document.getElementById('chartPettittH3Anios42y');
      if (!el || typeof Plotly === 'undefined' || !D.dcc_42y) return;
      const rows = D.dcc_42y.pettitt_anios_h3 || [];
      if (!rows.length) return;
      const djf = rows.filter(r => r.temporada === 'VERANO_DJF');
      const jja = rows.filter(r => r.temporada === 'INVIERNO_JJA');
      Plotly.newPlot(el, [
        { x: djf.map(r => r.anio_pettitt), y: djf.map(r => r.n_hex_sig_p05), name: 'Verano DJF (7.572 H3 p<0,05)', type: 'bar', marker: { color: P.heat } },
        { x: jja.map(r => r.anio_pettitt), y: jja.map(r => r.n_hex_sig_p05), name: 'Invierno JJA (2.936 H3 p<0,05)', type: 'bar', marker: { color: P.navy } },
      ], pLayout({
        barmode: 'group', margin: { t: 54, r: 12, b: 36, l: 50 },
        xaxis: { title: 'Año de quiebre Pettitt (1985–2026)' },
        yaxis: { title: 'N.º hexágonos H3 (p < 0,05)' },
        legend: { orientation: 'h', y: 1.04, yanchor: 'bottom', x: 0, font: { size: 8.8 } },
      }), { responsive: true, displayModeBar: false });
    }

    window.setTemporadaDcc42y = function (temp, btn) {
      if (btn && btn.parentNode) {
        btn.parentNode.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
      }
      renderOlasCalorYRespuesta42y(temp);
    };

    function renderPixelAnualChart(temp) {
      const el = document.getElementById('chartPixelAnual');
      if (!el || typeof Plotly === 'undefined') return;
      const dccRows = (D.dcc_42y && (temp === 'INVIERNO_JJA' ? D.dcc_42y.serie_jja : D.dcc_42y.serie_djf)) || [];
      if (dccRows.length) {
        const yrs = dccRows.map(r => r.anio);
        Plotly.newPlot(el, [
          { x: yrs, y: dccRows.map(r => r.suhi_urb_vs_irrig_c), name: 'SUHI urbano vs. valle irrigado', type: 'scatter', mode: 'lines+markers', line: { color: P.heat, width: 2.5 }, marker: { size: 5 } },
          { x: yrs, y: dccRows.map(r => r.suhi_urb_vs_secano_c), name: 'SUHI urbano vs. secano natural', type: 'scatter', mode: 'lines+markers', line: { color: P.cool, width: 2.3 }, marker: { size: 5 } },
        ], pLayout({
          margin: { t: 50, r: 15, b: 36, l: 48 },
          yaxis: { title: `Anomalía TST* 520 m (${temp === 'INVIERNO_JJA' ? 'JJA' : 'DJF'}, °C)` },
          shapes: [
            { type: 'line', x0: yrs[0], x1: yrs[yrs.length - 1], y0: 0, y1: 0, line: { color: '#94a3b8', dash: 'dash' } },
            { type: 'line', x0: 2009.5, x1: 2009.5, y0: 0, y1: 1, yref: 'paper', line: { color: P.navy, width: 1.4, dash: 'dot' } },
          ],
          legend: { orientation: 'h', y: 1.04, yanchor: 'bottom', x: 0 },
        }), { responsive: true, displayModeBar: false });
        return;
      }
      const pxa = D.cinematica_pixel30m.serie_anual;
      Plotly.newPlot(el, [
        { x: pxa.map(r => r.anio), y: pxa.map(r => r.suhi_gs_vs_irrigado_c), name: 'SUHI Gran Santiago frente a valle irrigado', type: 'scatter', mode: 'lines+markers', line: { color: P.heat, width: 2.5 } },
        { x: pxa.map(r => r.anio), y: pxa.map(r => r.suhi_gs_vs_secano_c), name: 'SUHI Gran Santiago frente a secano', type: 'scatter', mode: 'lines+markers', line: { color: P.cool, width: 2.5 } }
      ], pLayout({
        margin: { t: 48, r: 15, b: 36, l: 48 }, yaxis: { title: 'Anomalía TST* a 520 m (°C)' },
        legend: { orientation: 'h', y: 1.04, yanchor: 'bottom', x: 0 },
      }), { responsive: true, displayModeBar: false });
    }

    window.setSerie30mTemporada = function (temp, btn) {
      if (btn && btn.parentNode) {
        btn.parentNode.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
      }
      renderPixelAnualChart(temp);
    };

    function renderMrct42yCharts(temp) {
      const sa = (D.dcc_42y && (temp === 'INVIERNO_JJA' ? D.dcc_42y.serie_jja : D.dcc_42y.serie_djf) || []).filter(r => r.env_area_ha != null);
      if (sa.length && document.getElementById('chartMrctInternosSerie')) {
        Plotly.newPlot('chartMrctInternosSerie', [
          { x: sa.map(r => r.anio), y: sa.map(r => r.env_area_ha), name: 'Envolvente ≥+2 °C', type: 'scatter', mode: 'lines', fill: 'tozeroy', fillcolor: 'rgba(184,51,42,0.12)', line: { color: P.amber, width: 1.8 } },
          { x: sa.map(r => r.anio), y: sa.map(r => r.int_area_ha), name: 'Internos ≥+2 °C', type: 'bar', marker: { color: 'rgba(184,51,42,0.82)' } },
          { x: sa.map(r => r.anio), y: sa.map(r => r.max4c_area_ha), name: 'Máximos ≥+4 °C', type: 'bar', marker: { color: P.heatDeep } },
          { x: sa.map(r => r.anio), y: sa.map(r => r.oasis_area_ha), name: 'Oasis ≤−1,5 °C', type: 'bar', marker: { color: 'rgba(59,110,156,0.52)' } },
          { x: sa.map(r => r.anio), y: sa.map(r => r.grad_borde_c_100m), name: 'Grad. borde (°C/100m)', type: 'scatter', mode: 'lines+markers', yaxis: 'y2', line: { color: P.navy, width: 2.2 }, marker: { size: 4 } },
        ], pLayout({
          barmode: 'group', margin: { t: 58, r: 46, b: 40, l: 56 },
          yaxis: { title: 'Área (ha)', automargin: true },
          yaxis2: { title: '°C/100 m', overlaying: 'y', side: 'right', showgrid: false },
          shapes: [{ type: 'line', x0: 2009.5, x1: 2009.5, y0: 0, y1: 1, yref: 'paper', line: { color: P.navy, width: 1.4, dash: 'dot' } }],
          legend: { orientation: 'h', y: 1.04, yanchor: 'bottom', x: 0, font: { size: 8.4 } },
        }), { responsive: true, displayModeBar: false });
      }
      const pr = D.dcc_42y?.resumen?.mrct_perfil_radial_42y?.[temp] || [];
      if (pr.length && document.getElementById('chartMrctRadialBorde')) {
        const normZona = z => String(z || '').replace(/^[0-9]_/, '').replace(/_/g, ' ')
          .replace(/Halo -300 0m/i, 'Halo −300–0 m')
          .replace(/Borde 0 150m/i, 'Borde 0–150 m')
          .replace(/Anillo 150 450m/i, 'Anillo 150–450 m')
          .replace(/Interior gt450m/i, 'Interior > 450 m')
          .replace(/Archipielago interno/i, 'Archipiélago interno')
          .replace(/Maximos/i, 'Máximos')
          .replace('gt450m', '> 450 m').replace('ge2c', '≥ +2 °C').replace('ge4c', '≥ +4 °C');
        const zLbl = pr.map(r => normZona(r.zona_radial));
        Plotly.newPlot('chartMrctRadialBorde', [
          { x: zLbl, y: pr.map(r => r.suhi_fin_c), name: 'SUHI final (°C)', type: 'bar', marker: { color: P.heat } },
          { x: zLbl, y: pr.map(r => r.delta_pettitt_c), customdata: pr.map(r => r.anio_pettitt_med || '—'), hovertemplate: '<b>%{x}</b><br>ΔPettitt: %{y:+.2f} °C (año mediano: %{customdata})<extra></extra>', name: 'Salto ΔPettitt intra (°C)', type: 'scatter', mode: 'lines+markers', yaxis: 'y2', line: { color: P.navy, width: 2.5 }, marker: { size: 7 } },
          { x: zLbl, y: pr.map(r => r.vel_intra_42y_c_dec), name: 'Vel. intra 42a (°C/déc)', type: 'scatter', mode: 'lines+markers', yaxis: 'y2', line: { color: P.amber, width: 2, dash: 'dash' } },
        ], pLayout({
          margin: { t: 58, r: 46, b: 78, l: 50 },
          yaxis: { title: 'SUHI (°C)', automargin: true },
          yaxis2: { title: 'ΔPettitt / Vel.', overlaying: 'y', side: 'right', showgrid: false },
          xaxis: { tickangle: -18, automargin: true },
          legend: { orientation: 'h', y: 1.04, yanchor: 'bottom', x: 0, font: { size: 8.6 } },
        }), { responsive: true, displayModeBar: false });
      }
    }

    window.setMrctTemporada = function (temp, btn) {
      if (btn && btn.parentNode) {
        btn.parentNode.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
      }
      renderMrct42yCharts(temp);
    };

    function renderSec6Charts() {
      if (typeof Plotly === 'undefined' || chartsReady.sec6) return;
      chartsReady.sec6 = true;
      const ar = D.archipielago_h3.archipielago;
      Plotly.newPlot('chartArchipielago', [
        { x: ar.map(r => r.anio), y: ar.map(r => r.n_islas_termicas_gran_santiago_p01), name: 'N.º de núcleos H3 en GS (Gi* p<0,01)', type: 'bar', marker: { color: P.navy } },
        { x: ar.map(r => r.anio), y: ar.map(r => r.tamano_medio_isla_ha), name: 'Tamaño medio de núcleo H3 (ha)', type: 'scatter', mode: 'lines+markers', yaxis: 'y2', line: { color: P.heat, width: 3 } }
      ], pLayout({
        margin: { t: 48, r: 52, b: 36, l: 48 }, yaxis: { title: 'N.º de núcleos' },
        yaxis2: { title: 'Área media (ha)', overlaying: 'y', side: 'right', showgrid: false },
        legend: { orientation: 'h', y: 1.04, yanchor: 'bottom', x: 0 },
      }), { responsive: true, displayModeBar: false });

      const mf = D.espectral_y_morfometria && D.espectral_y_morfometria.morfometria;
      if (mf) {
        Plotly.newPlot('chartMorfometriaIslas', [
          { x: mf.map(r => r.anio), y: mf.map(r => r.area_max_isla_ha), name: 'Isla máx. (ha)', type: 'bar', marker: { color: P.heat } },
          { x: mf.map(r => r.anio), y: mf.map(r => r.lpi_pct), name: 'Dominancia LPI (%)', type: 'scatter', mode: 'lines+markers', yaxis: 'y2', line: { color: P.navy, width: 2.8 } },
        ], pLayout({ margin: { t: 48, r: 46, b: 36, l: 50 }, yaxis: { title: 'Área máx. (ha)' }, yaxis2: { title: 'LPI (%)', overlaying: 'y', side: 'right', showgrid: false }, legend: { orientation: 'h', y: 1.04, yanchor: 'bottom', x: 0, font: { size: 9.2 } } }), { responsive: true, displayModeBar: false });

        Plotly.newPlot('chartMorfometriaForma', [
          { x: mf.map(r => r.anio), y: mf.map(r => r.lsi_global), name: 'Índice LSI', type: 'scatter', mode: 'lines+markers', line: { color: P.heatDeep, width: 2.4 } },
          { x: mf.map(r => r.anio), y: mf.map(r => r.enn_vecino_km), name: 'Vecino ENN (km)', type: 'scatter', mode: 'lines+markers', yaxis: 'y2', line: { color: P.navy, width: 2.4, dash: 'dot' } },
        ], pLayout({ margin: { t: 48, r: 46, b: 36, l: 46 }, yaxis: { title: 'Índice LSI' }, yaxis2: { title: 'ENN (km)', overlaying: 'y', side: 'right', showgrid: false }, legend: { orientation: 'h', y: 1.04, yanchor: 'bottom', x: 0, font: { size: 9.2 } } }), { responsive: true, displayModeBar: false });
      }

      const fCom = D.cinematica_pixel30m?.comunas_fases || [];
      if (fCom.length && document.getElementById('chartFasesComunas30m')) {
        const posMap = {
          'QUILICURA': 'top center', 'TILTIL': 'bottom right', 'LAMPA': 'top left',
          'CERRILLOS': 'bottom center', 'ESTACIÓN CENTRAL': 'bottom right', 'PEÑAFLOR': 'top right',
          'PADRE HURTADO': 'bottom left', 'MACUL': 'top center', 'LA FLORIDA': 'top left',
          'ÑUÑOA': 'bottom left', 'SAN RAMÓN': 'bottom left', 'PUDAHUEL': 'top right', 'SANTIAGO': 'bottom left',
        };
        const faseCol = {
          'Frente en expansión acelerada': P.heat,
          'Núcleo cálido consolidado en convergencia': P.heatDeep,
          'Núcleo cálido sostenido': P.amber,
          'Corredor con moderación relativa': P.cool,
          'Transición periurbana o mixta': P.subtle,
        };
        const faseSym = {
          'Frente en expansión acelerada': 'triangle-up',
          'Núcleo cálido consolidado en convergencia': 'diamond',
          'Núcleo cálido sostenido': 'square',
          'Corredor con moderación relativa': 'circle',
          'Transición periurbana o mixta': 'cross',
        };
        const fases = [...new Set(fCom.map(r => r.fase_cinematica))];
        const trF = fases.map(fs => {
          const sub = fCom.filter(r => r.fase_cinematica === fs);
          return {
            x: sub.map(r => r.suhi_23_25_c),
            y: sub.map(r => r.vel_intra_c_dec),
            text: sub.map(r => { const u = String(r.nom_com).toUpperCase(); return posMap[u] ? titleEs(r.nom_com) : ''; }),
            textposition: sub.map(r => posMap[String(r.nom_com).toUpperCase()] || 'top center'),
            customdata: sub.map(r => [r.nom_com, r.acel_c_dec2, r.pct_frente_shock, r.pend_esp_ndvi_01_med]),
            hovertemplate: '<b>%{customdata[0]}</b><br>SUHI 23–25: %{x:.2f} °C<br>Vel. intra: %{y:+.2f} °C/déc<br>Acel.: %{customdata[1]:+.1f} °C/déc² (sólido = +, hueco = −)<br>Frente: %{customdata[2]:.1f} % · ∂T/∂NDVI: %{customdata[3]:.2f} °C<extra></extra>',
            name: fs, type: 'scatter', mode: 'markers+text', textfont: { size: 9.2, color: P.ink },
            marker: {
              symbol: faseSym[fs] || 'circle',
              color: sub.map(r => ((r.acel_c_dec2 || 0) >= 0 ? (faseCol[fs] || P.subtle) : '#ffffff')),
              size: sub.map(r => Math.max(9, Math.min(22, 9 + Math.abs(r.acel_c_dec2 || 0) * 1.1))),
              line: {
                color: sub.map(r => ((r.acel_c_dec2 || 0) >= 0 ? '#ffffff' : (faseCol[fs] || P.subtle))),
                width: sub.map(r => ((r.acel_c_dec2 || 0) >= 0 ? 1.2 : 2.3)),
              },
            },
          };
        });
        Plotly.newPlot('chartFasesComunas30m', trF, pLayout({
          margin: { t: 62, r: 28, b: 52, l: 64 },
          xaxis: { title: 'SUHI promedio 2023–2025 (°C)', range: [-1.7, 5.1], automargin: true },
          yaxis: { title: 'Vel. intraurbana (°C/déc)', range: [-1.35, 2.35], automargin: true },
          shapes: [{ type: 'line', x0: -1.7, x1: 5.1, y0: 0, y1: 0, line: { color: '#94a3b8', dash: 'dash' } }],
          legend: { orientation: 'h', y: 1.03, yanchor: 'bottom', x: 0, font: { size: 9.2 } },
        }), { responsive: true, displayModeBar: false });
      }

      const mr = D.archipielagos_internos_mrct;
      if (D.dcc_42y?.serie_djf?.length) {
        renderMrct42yCharts('VERANO_DJF');
      } else if (mr && mr.serie_anual && mr.serie_anual.length && document.getElementById('chartMrctInternosSerie')) {
        const sa = mr.serie_anual;
        Plotly.newPlot('chartMrctInternosSerie', [
          { x: sa.map(r => r.anio), y: sa.map(r => r.int_area_ha), name: 'Internos ≥+2 °C', type: 'bar', marker: { color: 'rgba(184,51,42,0.82)' } },
          { x: sa.map(r => r.anio), y: sa.map(r => r.oasis_area_ha), name: 'Oasis ≤−1,5 °C', type: 'bar', marker: { color: 'rgba(59,110,156,0.5)' } },
          { x: sa.map(r => r.anio), y: sa.map(r => r.grad_borde_c_100m), name: 'Grad. borde', type: 'scatter', mode: 'lines+markers', yaxis: 'y2', line: { color: P.navy, width: 2.3 } },
          { x: sa.map(r => r.anio), y: sa.map(r => r.grad_interior_c_100m), name: 'Grad. interior', type: 'scatter', mode: 'lines', yaxis: 'y2', line: { color: P.subtle, width: 1.6, dash: 'dot' } },
        ], pLayout({
          barmode: 'group', margin: { t: 58, r: 46, b: 40, l: 54 },
          yaxis: { title: 'Área (ha)', automargin: true },
          yaxis2: { title: '°C/100 m', overlaying: 'y', side: 'right', range: [0.8, 2.8], showgrid: false },
          xaxis: { dtick: 2 },
          legend: { orientation: 'h', y: 1.04, yanchor: 'bottom', x: 0, font: { size: 8.8 } },
        }), { responsive: true, displayModeBar: false });
      }

      if (!D.dcc_42y?.serie_djf?.length && mr && mr.perfil_radial && mr.perfil_radial.length && document.getElementById('chartMrctRadialBorde')) {
        const pr = mr.perfil_radial;
        const zLbl = pr.map(r => r.zona_radial.replace(/^[0-9]_/, '').replace(/_/g, ' ').replace('gt450m', '>450 m').replace('ge2c', '≥+2°C').replace('ge4c', '≥+4°C'));
        Plotly.newPlot('chartMrctRadialBorde', [
          { x: zLbl, y: pr.map(r => r.suhi_23_25_c), name: 'SUHI (°C)', type: 'bar', marker: { color: P.heat } },
          { x: zLbl, y: pr.map(r => r.grad_espacial_c_100m), name: 'Pared |∇T|', type: 'scatter', mode: 'lines+markers', yaxis: 'y2', line: { color: P.navy, width: 2.4 }, marker: { size: 6 } },
          { x: zLbl, y: pr.map(r => r.vel_intra_c_dec), name: 'Vel. intra', type: 'scatter', mode: 'lines+markers', yaxis: 'y2', line: { color: P.amber, width: 2, dash: 'dash' } },
        ], pLayout({
          margin: { t: 58, r: 46, b: 78, l: 50 },
          yaxis: { title: 'SUHI (°C)', automargin: true },
          yaxis2: { title: 'Grad. / Vel.', overlaying: 'y', side: 'right', showgrid: false },
          xaxis: { tickangle: -18, automargin: true },
          legend: { orientation: 'h', y: 1.04, yanchor: 'bottom', x: 0, font: { size: 8.8 } },
        }), { responsive: true, displayModeBar: false });
      }

      if (mr && mr.dinamica_direccional && mr.dinamica_direccional.length && document.getElementById('chartMrctDireccional')) {
        const dd = mr.dinamica_direccional;
        const qLbl = dd.map(r => r.cuadrante.split(' (')[0]);
        Plotly.newPlot('chartMrctDireccional', [
          { x: qLbl, y: dd.map(r => r.persistente_ha), name: 'Interno persistente (ha)', type: 'bar', marker: { color: P.heatDeep } },
          { x: qLbl, y: dd.map(r => r.expansion_borde_ha), name: 'Expansión nueva 14–16 → 23–25 (ha)', type: 'bar', marker: { color: P.amber } },
          { x: qLbl, y: dd.map(r => r.moderacion_borde_ha), name: 'Moderación relativa (ha)', type: 'bar', marker: { color: P.steel } },
          { x: qLbl, y: dd.map(r => r.acel_borde_c_dec2), name: 'Aceleración borde (°C/déc²)', type: 'scatter', mode: 'lines+markers', yaxis: 'y2', line: { color: P.navy, width: 2.8 }, marker: { size: 8 } },
        ], pLayout({
          barmode: 'group', margin: { t: 56, r: 54, b: 44, l: 62 },
          yaxis: { title: 'Superficie interna (ha)', automargin: true },
          yaxis2: { title: 'Aceleración borde (°C/déc²)', overlaying: 'y', side: 'right', showgrid: false },
          legend: { orientation: 'h', y: 1.04, yanchor: 'bottom', x: 0, font: { size: 9.2 } },
        }), { responsive: true, displayModeBar: false });
      }
    }

    function renderSec7Charts() {
      if (typeof Plotly === 'undefined' || chartsReady.sec7) return;
      chartsReady.sec7 = true;
      const topC = D.comunas_tabla.slice().sort((a, b) => b.pob_expuesta_isla_hh - a.pob_expuesta_isla_hh).slice(0, 14).reverse();
      const lbls = topC.map(c => titleEs(c.nom_com));
      const vuln = topC.map(c => Math.round(c.pob_vuln_expuesta_isla_hh || 0));
      const resto = topC.map((c, i) => Math.max(0, Math.round((c.pob_expuesta_isla_hh || 0) - vuln[i])));
      Plotly.newPlot('chartComunasExp', [
        { y: lbls, x: vuln, type: 'bar', orientation: 'h', name: 'Niños 0–5 y adultos 60+', marker: { color: P.heatDeep }, hovertemplate: '<b>%{y}</b><br>Vulnerables 0–5 y 60+: %{x:,d} hab<extra></extra>' },
        { y: lbls, x: resto, type: 'bar', orientation: 'h', name: 'Resto de residentes HH', marker: { color: P.heat }, hovertemplate: '<b>%{y}</b><br>Otros residentes en isla HH: %{x:,d} hab<extra></extra>' },
      ], pLayout({
        barmode: 'stack',
        margin: { t: 44, r: 24, b: 42, l: 135 },
        xaxis: { title: 'Población Censo 2024 en isla crítica HH' },
        legend: { orientation: 'h', y: 1.04, yanchor: 'bottom', x: 0, font: { size: 9.5 } },
      }), { responsive: true, displayModeBar: false });

      const c7 = D.demografia_censo2024.evolucion_intercensal;
      Plotly.newPlot('chartIntercensal', [
        { x: c7.map(r => r.anio_censo), y: c7.map(r => r.poblacion_rm / 1e6), name: 'Población RM (millones)', type: 'bar', marker: { color: P.steel } },
        { x: c7.map(r => r.anio_censo), y: c7.map(r => r.tmin_borde_metropolitano_5y_c), name: 'Tmín de borde metropolitano (°C)', type: 'scatter', mode: 'lines+markers', yaxis: 'y2', line: { color: P.heat, width: 3 } }
      ], pLayout({
        margin: { t: 48, r: 52, b: 36, l: 48 }, yaxis: { title: 'Población (millones de hab.)' },
        yaxis2: { title: 'Tmín (°C)', overlaying: 'y', side: 'right', showgrid: false },
        legend: { orientation: 'h', y: 1.04, yanchor: 'bottom', x: 0 },
      }), { responsive: true, displayModeBar: false });
    }

  window.descargarJson = function () {
    const slim = Object.assign({}, D);
    delete slim.comunas_geojson;
    const blob = new Blob([JSON.stringify(slim, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'Observatorio_Isla_Calor_RMS.json';
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1200);
    window.showToast('JSON analítico descargado');
  };

  window.copiarApa = function () {
    const cite = 'Treimun Ríos, J. (2026). Observatorio de la isla de calor urbana en la Región Metropolitana de Santiago (1950–2026): análisis espectral, morfometría de archipiélagos, exposición Censo 2024 y pronóstico espacial (Versión 1.0.0) [Software y conjunto de datos]. Zenodo. https://doi.org/10.5281/zenodo.25769693';
    const fallback = () => {
      try {
        const ta = document.createElement('textarea');
        ta.value = cite; ta.setAttribute('readonly', '');
        ta.style.cssText = 'position:fixed;left:-9999px;top:0;';
        document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
        window.showToast('Cita APA 7 copiada');
      } catch (_) {
        window.prompt('Copie la cita APA 7:', cite);
      }
    };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(cite).then(() => window.showToast('Cita APA 7 copiada')).catch(fallback);
    } else {
      fallback();
    }
  };

  document.addEventListener('DOMContentLoaded', () => {
    renderHeroKpis();
    populateTables();
    if (window.attachExcelExportBars) window.attachExcelExportBars();
    if (window.renderMathInElement) {
      window.renderMathInElement(document.body, { delimiters: [{ left: '$$', right: '$$', display: true }, { left: '\\(', right: '\\)', display: false }] });
    }
    let initCap = 'sec0';
    let initAnchor = null;
    try {
      const sp = new URLSearchParams(window.location.search);
      const qCap = sp.get('cap');
      const hCap = window.location.hash ? window.location.hash.replace('#', '') : '';
      if (qCap && document.getElementById(qCap)) {
        initCap = qCap;
        if (hCap && hCap !== qCap && document.getElementById(hCap)) initAnchor = hCap;
      } else if (hCap && document.getElementById(hCap)) {
        initCap = hCap;
      }
    } catch (_) {}
    if (initCap !== 'sec0' || initAnchor) window.irACapitulo(initCap, true, initAnchor, false);
    else {
      syncCapUrl('sec0', false);
      ensureAssetsFor('sec0');
    }

    window.addEventListener('popstate', (ev) => {
      const sp = new URLSearchParams(window.location.search);
      const nextCap = (ev.state && ev.state.cap) || sp.get('cap') || 'sec0';
      if (document.getElementById(nextCap) && nextCap !== activeCap) {
        window.irACapitulo(nextCap, true, null, false);
      }
    });
  });
})();
