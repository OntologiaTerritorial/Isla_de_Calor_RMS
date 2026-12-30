/* Complemento cartográfico del Observatorio:
   1) Mapa 1 (#mapArchCap5, Cap. 5.1): archipiélagos localizados (1994–2026) e isla máxima anual.
   2) Mapa 2 (#mapModisNoche, Cap. 4.3): radiometría satelital nocturna MODIS (1 km, 2000–2026). */
(function () {
  'use strict';

  const D = window.CIT_ICU_DATA;
  if (!D) return;

  const ANIOS_ARCH = [1994, 2002, 2011, 2014, 2017, 2022, 2026];
  const BOUNDS_CUENCA = [[-33.66, -70.88], [-33.30, -70.48]];
  const BOUNDS_MODIS = [[-33.86, -71.22], [-33.14, -70.18]];

  let mapArch = null;
  let archBaseGrp = null;
  let archComGrp = null;
  let archIslasGrp = null;
  let archMrctGrp = null;
  let archLabelsGrp = null;
  let archFitDone = false;
  let archPlayTimer = null;

  let mapModis = null;
  let modisBaseGrp = null;
  let modisRasterGrp = null;
  let modisVecGrp = null;
  let modisAnnotGrp = null;
  let modisFitDone = false;

  const nfmt = (v, d) => (v == null || Number.isNaN(Number(v))) ? '—' : Number(v).toLocaleString('es-CL', { minimumFractionDigits: d, maximumFractionDigits: d }).replace(/-/g, '−');
  const nsg = (v, d) => (v == null || Number.isNaN(Number(v))) ? '—' : `${Number(v) >= 0 ? '+' : '−'}${Math.abs(Number(v)).toLocaleString('es-CL', { minimumFractionDigits: d, maximumFractionDigits: d })}`;
  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  function titleCaseEs(str) {
    const low = new Set(['de', 'del', 'la', 'las', 'el', 'los', 'y', 'o', 'en']);
    return String(str || '').toLowerCase().split(/\s+/).filter(Boolean)
      .map((w, i) => (i > 0 && low.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1))).join(' ');
  }

  function safeSetViewBounds(m, bounds, maxZ, pad) {
    if (!m || !bounds || !bounds.isValid || !bounds.isValid()) return false;
    const el = m.getContainer();
    if (!el || el.offsetWidth < 120 || el.offsetHeight < 120) return false;
    m.invalidateSize();
    m.fitBounds(bounds, { padding: pad || [22, 22], maxZoom: maxZ || 12 });
    return true;
  }

  /* =========================================================
     MAPA 1 · CAPÍTULO 5.1: ARCHIPIÉLAGOS E ISLA MÁXIMA (1994–2026)
     ========================================================= */
  function renderArchInspectorDefault(modeVal, features, morfRow, cmpMax94) {
    const box = document.getElementById('archInspectorCap5');
    const tit = document.getElementById('archInspectorTitle');
    if (!box) return;
    if (modeVal === 'cmp_94_26') {
      if (tit) tit.textContent = 'Coalescencia de la isla máxima (1994 frente a 2026)';
      const max26 = features.find(f => Number(f.properties.isla_archipielago_id) === 1);
      const a94 = cmpMax94 ? Number(cmpMax94.properties.area_ha) : 1348.4;
      const a26 = max26 ? Number(max26.properties.area_ha) : 2768.0;
      const crePct = ((a26 - a94) / Math.max(a94, 1)) * 100;
      const mfAll = D.espectral_y_morfometria?.morfometria || [];
      const m94 = mfAll.find(r => Number(r.anio) === 1994);
      const m26 = mfAll.find(r => Number(r.anio) === 2026);
      const lpiStr = (m94 && m26) ? `${nfmt(m94.lpi_pct, 1)} → ${nfmt(m26.lpi_pct, 1)} %` : '18,8 → 33,7 %';
      box.innerHTML = `
        <div class="arch-mini-kpis">
          <div class="arch-kpi"><span>Isla máx. 1994</span><strong>${nfmt(a94, 1)} ha</strong></div>
          <div class="arch-kpi"><span>Isla máx. 2026</span><strong>${nfmt(a26, 1)} ha</strong></div>
          <div class="arch-kpi"><span>Expansión núcleo</span><strong>+${nfmt(crePct, 1)} %</strong></div>
          <div class="arch-kpi"><span>LPI 1994 → 2026</span><strong>${lpiStr}</strong></div>
        </div>
        <p style="margin:0.55rem 0 0 0;">El trazo punteado azul delimita la isla máxima localizada en <strong>1994</strong> y el polígono carmesí oscuro muestra su extensión consolidada en <strong>2026</strong>, como resultado de la fusión de frentes poniente y sur-poniente sobre el valle metropolitano.</p>
        <p style="margin:0.45rem 0 0 0;color:var(--cit-muted);">Pulse cualquier polígono del mapa para inspeccionar su geometría, impermeabilidad y SUHI estival.</p>
      `;
      return;
    }

    const anio = Number(modeVal);
    const maxF = features.find(f => Number(f.properties.isla_archipielago_id) === 1);
    const nIslas = morfRow ? morfRow.n_islas_urb : features.length;
    const areaTot = morfRow ? morfRow.area_total_islas_ha : features.reduce((s, f) => s + Number(f.properties.area_ha || 0), 0);
    const areaMax = morfRow ? morfRow.area_max_isla_ha : (maxF ? Number(maxF.properties.area_ha) : 0);
    const lpi = morfRow ? morfRow.lpi_pct : (areaTot > 0 ? (areaMax / areaTot) * 100 : 0);
    const enn = morfRow ? morfRow.enn_vecino_km : null;

    if (tit) tit.textContent = `Archipiélago localizado · corte ${anio}`;
    box.innerHTML = `
      <div class="arch-mini-kpis">
        <div class="arch-kpi"><span>Islas localizadas</span><strong>${nIslas} núcleos</strong></div>
        <div class="arch-kpi"><span>Isla máxima (#1)</span><strong>${nfmt(areaMax, 1)} ha</strong></div>
        <div class="arch-kpi"><span>Superficie total</span><strong>${nfmt(areaTot, 1)} ha</strong></div>
        <div class="arch-kpi"><span>Dominancia LPI</span><strong>${nfmt(lpi, 1)} %</strong></div>
      </div>
      ${maxF ? `<p style="margin:0.55rem 0 0 0;"><strong>Núcleo principal (#1, carmesí):</strong> concentra <strong>${maxF.properties.n_celdas || '—'}</strong> hexágonos H3, con perímetro de <strong>${nfmt(maxF.properties.perimetro_km, 1)} km</strong>, SUHI media de <strong>${nsg(maxF.properties.suhi_media_c, 2)} °C</strong> e impermeabilidad media de <strong>${nfmt((maxF.properties.frac_imp || 0) * 100, 1)} %</strong>${enn != null ? ` (distancia media al vecino ENN: ${nfmt(enn, 2)} km)` : ''}.</p>` : ''}
      <p style="margin:0.45rem 0 0 0;color:var(--cit-muted);">Pulse cualquier isla del archipiélago para consultar su ficha morfométrica individual.</p>
    `;
  }

  function renderArchInspectorFeature(props, anioLabel) {
    const box = document.getElementById('archInspectorCap5');
    const tit = document.getElementById('archInspectorTitle');
    if (!box) return;
    const isMax = Number(props.isla_archipielago_id) === 1;
    const yr = String(anioLabel || '2026').slice(0, 4);
    const visorUrl = `visor.html?anio=${encodeURIComponent(yr)}&var=suhi_irr&cap=sec5${props.h3_id ? `&h3=${encodeURIComponent(props.h3_id)}` : ''}`;
    if (tit) tit.textContent = isMax ? `Isla máxima #1 · corte ${anioLabel}` : `Isla satélite #${props.isla_archipielago_id} · corte ${anioLabel}`;
    box.innerHTML = `
      <div class="arch-mini-kpis">
        <div class="arch-kpi"><span>Extensión areal</span><strong>${nfmt(props.area_ha, 1)} ha</strong></div>
        <div class="arch-kpi"><span>Hexágonos H3</span><strong>${props.n_celdas || '—'} celdas</strong></div>
        <div class="arch-kpi"><span>SUHI media</span><strong>${nsg(props.suhi_media_c, 2)} °C</strong></div>
        <div class="arch-kpi"><span>Impermeabilidad</span><strong>${nfmt((props.frac_imp || 0) * 100, 1)} %</strong></div>
      </div>
      <p style="margin:0.55rem 0 0 0;"><strong>Morfometría del polígono:</strong> perímetro de <strong>${nfmt(props.perimetro_km, 2)} km</strong>, índice de forma <strong>${nfmt(props.shape_idx, 2)}</strong> (<em>1,0 = círculo perfecto; mayor = más alargado</em>) y temperatura superficial normalizada (520 m) media de <strong>${nfmt(props.tst_norm_media_c, 1)} °C</strong>.</p>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:0.45rem;flex-wrap:wrap;margin-top:0.45rem;">
        <span style="color:var(--cit-muted);font-size:0.75rem;">ID H3: <code class="mono">${esc(props.h3_id || '—')}</code></span>
        <a href="${visorUrl}" class="btn btn-sm btn-navy no-print">Abrir este año en Visor H3 ↗</a>
      </div>
    `;
  }

  function renderArchLegend(modeVal, mrctMode) {
    const el = document.getElementById('legArchCap5');
    if (!el) return;
    const chips = [
      `<span class="cit-legend-chip"><span class="cit-swatch" style="background:#7f1d1d;"></span>Isla de calor máxima (#1 anual)</span>`,
      `<span class="cit-legend-chip"><span class="cit-swatch" style="background:#e69f00;"></span>Otras islas localizadas del archipiélago</span>`,
    ];
    if (modeVal === 'cmp_94_26') {
      chips.push(`<span class="cit-legend-chip"><span class="cit-swatch" style="background:#3b6e9c;border:1.5px dashed #003865;"></span>Extensión máxima en 1994 (1.348,4 ha)</span>`);
    }
    if (mrctMode === 'subislas') {
      chips.push(`<span class="cit-legend-chip"><span class="cit-swatch" style="background:#b8332a;border:1.5px solid #450a0a;"></span>Subarchipiélagos y picos internos 30 m (2023–2025)</span>`);
    } else if (mrctMode === 'envolventes') {
      chips.push(`<span class="cit-legend-chip"><span class="cit-swatch" style="background:transparent;border:2px dashed #003865;"></span>Envolvente 2014–2016 (30 m)</span>`);
      chips.push(`<span class="cit-legend-chip"><span class="cit-swatch" style="background:transparent;border:2px solid #b8332a;"></span>Envolvente 2023–2025 (30 m)</span>`);
    }
    el.innerHTML = `<div class="cit-legend-chips">${chips.join('')}</div>`;
  }

  window.renderArchipielagosCap5 = function () {
    if (!mapArch || !D.islas_geojson || !D.islas_geojson.features) return;
    const modeVal = (document.getElementById('selArchCap5Anio') || {}).value || '2026';
    const mrctMode = (document.getElementById('selArchCap5Mrct') || {}).value || 'none';

    archIslasGrp.clearLayers();
    archMrctGrp.clearLayers();
    archLabelsGrp.clearLayers();

    const allFeats = D.islas_geojson.features;
    const morfRows = (D.espectral_y_morfometria && D.espectral_y_morfometria.morfometria) || [];

    if (modeVal === 'cmp_94_26') {
      const f26 = allFeats.filter(f => Number(f.properties.anio) === 2026);
      const max94 = allFeats.find(f => Number(f.properties.anio) === 1994 && Number(f.properties.isla_archipielago_id) === 1);
      f26.forEach(f => {
        const isMax = Number(f.properties.isla_archipielago_id) === 1;
        L.geoJSON(f, {
          style: isMax
            ? { color: '#450a0a', weight: 2.8, fillColor: '#7f1d1d', fillOpacity: 0.68 }
            : { color: '#b45309', weight: 1.0, fillColor: '#e69f00', fillOpacity: 0.28 },
          onEachFeature: (feat, lyr) => {
            lyr.bindTooltip(`<strong>2026 · ${isMax ? 'Isla máxima #1' : `Isla #${feat.properties.isla_archipielago_id}`}</strong><br/>${nfmt(feat.properties.area_ha, 1)} ha · SUHI ${nsg(feat.properties.suhi_media_c, 2)} °C`);
            lyr.on('click', () => renderArchInspectorFeature(feat.properties, '2026'));
          },
        }).addTo(archIslasGrp);
      });
      if (max94) {
        const l94 = L.geoJSON(max94, {
          style: { color: '#003865', weight: 2.8, dashArray: '6 4', fillColor: '#3b6e9c', fillOpacity: 0.34 },
          onEachFeature: (feat, lyr) => {
            lyr.bindTooltip(`<strong>1994 · Isla máxima histórica (#1)</strong><br/>${nfmt(feat.properties.area_ha, 1)} ha · SUHI ${nsg(feat.properties.suhi_media_c, 2)} °C`);
            lyr.on('click', () => renderArchInspectorFeature(feat.properties, '1994'));
          },
        }).addTo(archIslasGrp);
        const c94 = l94.getBounds().getCenter();
        L.marker(c94, {
          interactive: false,
          icon: L.divIcon({ className: '', html: `<span class="cit-annot">Máx. 1994 · ${nfmt(max94.properties.area_ha, 1)} ha</span>`, iconSize: null, iconAnchor: [48, -14] }),
        }).addTo(archLabelsGrp);
      }
      const max26 = f26.find(f => Number(f.properties.isla_archipielago_id) === 1);
      if (max26) {
        const c26 = L.geoJSON(max26).getBounds().getCenter();
        L.marker([c26.lat - 0.015, c26.lng + 0.012], {
          interactive: false,
          icon: L.divIcon({ className: '', html: `<span class="cit-annot cit-annot-warm">Máx. 2026 · ${nfmt(max26.properties.area_ha, 1)} ha (+105 %)</span>`, iconSize: null, iconAnchor: [54, 18] }),
        }).addTo(archLabelsGrp);
      }
      renderArchInspectorDefault(modeVal, f26, null, max94);
    } else {
      const anio = Number(modeVal);
      const feats = allFeats.filter(f => Number(f.properties.anio) === anio)
        .sort((a, b) => Number(b.properties.isla_archipielago_id) - Number(a.properties.isla_archipielago_id));
      let maxLayer = null;
      let maxProps = null;
      feats.forEach(f => {
        const isMax = Number(f.properties.isla_archipielago_id) === 1;
        const g = L.geoJSON(f, {
          style: isMax
            ? { color: '#450a0a', weight: 3.0, fillColor: '#7f1d1d', fillOpacity: 0.78 }
            : { color: '#b45309', weight: 1.3, fillColor: '#e69f00', fillOpacity: 0.56 },
          onEachFeature: (feat, lyr) => {
            lyr.bindTooltip(`<strong>${anio} · ${isMax ? 'Isla de calor máxima (#1)' : `Isla #${feat.properties.isla_archipielago_id}`}</strong><br/>Superficie: ${nfmt(feat.properties.area_ha, 1)} ha (${feat.properties.n_celdas} H3)<br/>SUHI media: ${nsg(feat.properties.suhi_media_c, 2)} °C · Imp. ${nfmt((feat.properties.frac_imp || 0) * 100, 1)} %`);
            lyr.on('click', () => renderArchInspectorFeature(feat.properties, String(anio)));
          },
        }).addTo(archIslasGrp);
        if (isMax) {
          maxLayer = g;
          maxProps = f.properties;
        }
      });
      if (maxLayer) {
        maxLayer.bringToFront();
        const ctr = maxLayer.getBounds().getCenter();
        L.marker(ctr, {
          interactive: false,
          icon: L.divIcon({ className: '', html: `<span class="cit-annot cit-annot-warm">Máx. ${anio} · ${nfmt(maxProps.area_ha, 1)} ha</span>`, iconSize: null, iconAnchor: [52, -12] }),
        }).addTo(archLabelsGrp);
      }
      const mRow = morfRows.find(r => Number(r.anio) === anio);
      renderArchInspectorDefault(modeVal, feats, mRow, null);
    }

    if (mrctMode !== 'none' && D.mrct_geojson && D.mrct_geojson.features) {
      D.mrct_geojson.features.forEach(f => {
        const capa = f.properties && f.properties.capa;
        const showSub = mrctMode === 'subislas' && (capa === 'SUBARCHIPIELAGO_INTERNO' || capa === 'PICO_MAXIMO_INTERNO');
        const showEnv = mrctMode === 'envolventes' && (capa === 'ENVOLVENTE_2014_2016' || capa === 'ENVOLVENTE_2023_2025');
        if (!showSub && !showEnv) return;
        const st = capa === 'PICO_MAXIMO_INTERNO'
          ? { color: '#450a0a', weight: 1.8, fillColor: '#7f1d1d', fillOpacity: 0.85 }
          : capa === 'SUBARCHIPIELAGO_INTERNO'
            ? { color: '#b8332a', weight: 1.6, dashArray: '4 3', fillColor: '#b8332a', fillOpacity: 0.25 }
            : capa === 'ENVOLVENTE_2023_2025'
              ? { color: '#b8332a', weight: 2.0, fillColor: 'transparent', fillOpacity: 0 }
              : { color: '#003865', weight: 1.8, dashArray: '5 4', fillColor: 'transparent', fillOpacity: 0 };
        const capaLbls = {
          SUBARCHIPIELAGO_INTERNO: 'Sub-archipiélago interno (30 m)',
          PICO_MAXIMO_INTERNO: 'Pico máximo interno (30 m)',
          ENVOLVENTE_2014_2016: 'Envolvente 2014–2016 (30 m)',
          ENVOLVENTE_2023_2025: 'Envolvente 2023–2025 (30 m)',
        };
        const isEnv = capa === 'ENVOLVENTE_2014_2016' || capa === 'ENVOLVENTE_2023_2025';
        const lyrM = L.geoJSON(f, { style: st, interactive: !isEnv });
        if (!isEnv) {
          lyrM.bindTooltip(
            `<strong>${esc(capaLbls[capa] || (capa || '').replace(/_/g, ' '))}</strong>${f.properties.comuna_dom ? `<br/>${esc(titleCaseEs(f.properties.comuna_dom))} · ${nfmt(f.properties.area_ha, 1)} ha` : ''}`
          );
        }
        lyrM.addTo(archMrctGrp);
      });
      if (archIslasGrp && typeof archIslasGrp.bringToFront === 'function') archIslasGrp.bringToFront();
    }

    renderArchLegend(modeVal, mrctMode);
    if (!archFitDone || modeVal === 'cmp_94_26') {
      const b = typeof archIslasGrp.getBounds === 'function' ? archIslasGrp.getBounds() : null;
      if (safeSetViewBounds(mapArch, b && b.isValid() ? b : L.latLngBounds(BOUNDS_CUENCA), 12, [26, 26])) {
        archFitDone = true;
      }
    }
  };

  window.cambiarBasemapArchCap5 = function () {
    if (!mapArch || !archBaseGrp) return;
    const ch = (document.getElementById('selArchCap5Base') || {}).value || 'esri_gray';
    if (window.addCitBasemap) window.addCitBasemap(archBaseGrp, ch, document.getElementById('mapArchCap5'), mapArch);
  };

  window.resetArchCap5View = function () {
    if (!mapArch) return;
    const b = archIslasGrp && typeof archIslasGrp.getBounds === 'function' ? archIslasGrp.getBounds() : null;
    safeSetViewBounds(mapArch, b && b.isValid() ? b : L.latLngBounds(BOUNDS_CUENCA), 12, [26, 26]);
  };

  window.togglePlayArchCap5 = function () {
    const btn = document.getElementById('btnPlayArchCap5');
    const sel = document.getElementById('selArchCap5Anio');
    if (archPlayTimer) {
      clearInterval(archPlayTimer);
      archPlayTimer = null;
      if (btn) btn.textContent = '▶ Reproducir 1994–2026';
      return;
    }
    if (!sel) return;
    let idx = ANIOS_ARCH.indexOf(Number(sel.value));
    idx = idx >= 0 ? (idx + 1) % ANIOS_ARCH.length : 0;
    sel.value = String(ANIOS_ARCH[idx]);
    window.renderArchipielagosCap5();
    if (btn) btn.textContent = '❚❚ Pausar serie';
    archPlayTimer = setInterval(() => {
      idx = (idx + 1) % ANIOS_ARCH.length;
      sel.value = String(ANIOS_ARCH[idx]);
      window.renderArchipielagosCap5();
    }, 1350);
  };

  window.onChangeArchCap5Select = function () {
    if (archPlayTimer) {
      clearInterval(archPlayTimer);
      archPlayTimer = null;
      const btn = document.getElementById('btnPlayArchCap5');
      if (btn) btn.textContent = '▶ Reproducir 1994–2026';
    }
    window.renderArchipielagosCap5();
  };

  window.initArchipielagosCap5Map = function () {
    const el = document.getElementById('mapArchCap5');
    if (!el || typeof L === 'undefined') return;
    if (!mapArch) {
      mapArch = L.map('mapArchCap5', { center: [-33.47, -70.66], zoom: 11, zoomSnap: 0.25, preferCanvas: true });
      archBaseGrp = L.layerGroup().addTo(mapArch);
      archComGrp = L.featureGroup().addTo(mapArch);
      archMrctGrp = L.featureGroup().addTo(mapArch);
      archIslasGrp = L.featureGroup().addTo(mapArch);
      archLabelsGrp = L.layerGroup().addTo(mapArch);

      if (D.comunas_geojson) {
        L.geoJSON(D.comunas_geojson, {
          style: { color: '#64748b', weight: 0.85, opacity: 0.65, fillOpacity: 0 },
          interactive: false,
        }).addTo(archComGrp);
      }
      window.cambiarBasemapArchCap5();
      window.renderArchipielagosCap5();
      if (window.citAttachMapControls) {
        window.citAttachMapControls(mapArch, el.closest('.cit-map-stage'), { resetFn: window.resetArchCap5View, measure: false });
      }
      setTimeout(() => {
        if (!mapArch) return;
        mapArch.invalidateSize();
        const b = archIslasGrp && typeof archIslasGrp.getBounds === 'function' ? archIslasGrp.getBounds() : null;
        if (safeSetViewBounds(mapArch, b && b.isValid() ? b : L.latLngBounds(BOUNDS_CUENCA), 12, [26, 26])) {
          archFitDone = true;
        }
      }, 180);
    } else {
      setTimeout(() => {
        if (!mapArch) return;
        mapArch.invalidateSize();
        if (!archFitDone) window.resetArchCap5View();
      }, 150);
    }
  };

  /* =========================================================
     MAPA 2 · CAPÍTULO 4.3: MODIS RADIOMETRÍA NOCTURNA (1 km)
     ========================================================= */
  function colorSuhiNoche(v) {
    if (v == null || Number.isNaN(v)) return '#475569';
    if (v >= 3.0) return '#7f1d1d';
    if (v >= 2.0) return '#b8332a';
    if (v >= 1.0) return '#e69f00';
    if (v >= 0.0) return '#cbd5e1';
    return '#3b6e9c';
  }

  function colorDifNocheDia(v) {
    if (v == null || Number.isNaN(v)) return '#475569';
    if (v >= 1.5) return '#b8332a';
    if (v >= 0.4) return '#e69f00';
    if (v >= -0.4) return '#e2e8f0';
    if (v >= -1.8) return '#3b6e9c';
    return '#003865';
  }

  function updateModisLegend(varKey, vecMode) {
    const el = document.getElementById('legModisNoche');
    if (!el || !window.renderCitRampLegend) return;
    const ramps = {
      noche_djf: { cols: ['#003865', '#3b6e9c', '#e2e8f0', '#e69f00', '#b8332a', '#7f1d1d'], tks: ['−1,5', '0,0', '+1,5', '+3,0', '+4,5'], lbl: 'MODIS 1 km · SUHI nocturna verano DJF (°C · neutro = 0)' },
      noche_lst_djf: { cols: ['#003865', '#3b6e9c', '#e2e8f0', '#e69f00', '#b8332a', '#7f1d1d'], tks: ['11,5', '13,1', '14,8', '16,4', '18,0'], lbl: 'MODIS 1 km · LST nocturna real verano DJF (°C · 2020–2026)' },
      noche_lst_jja: { cols: ['#003865', '#3b6e9c', '#e2e8f0', '#e69f00', '#b8332a', '#7f1d1d'], tks: ['1,0', '2,5', '4,0', '5,5', '7,0'], lbl: 'MODIS 1 km · LST nocturna real invierno JJA (°C · 2020–2026)' },
      dia_djf: { cols: ['#003865', '#3b6e9c', '#e2e8f0', '#e69f00', '#b8332a', '#7f1d1d'], tks: ['−2,0', '0,0', '+2,2', '+4,3', '+6,5'], lbl: 'MODIS 1 km · SUHI diurna verano DJF (°C · contraste)' },
    };
    const r = ramps[varKey] || ramps.noche_djf;
    window.renderCitRampLegend(el, r.cols, r.tks, r.lbl);
    if (vecMode === 'coro_dif_dn') {
      const note = document.createElement('div');
      note.style.cssText = 'font-size:0.74rem;color:var(--cit-muted);margin-top:0.35rem;flex-basis:100%;';
      note.innerHTML = '<strong>Coropleta cambio noche − día DJF (°C):</strong> '
        + '<span class="cit-legend-chip" style="margin-right:0.55rem;"><i class="cit-swatch" style="background:#003865;"></i>&lt; −1,8</span>'
        + '<span class="cit-legend-chip" style="margin-right:0.55rem;"><i class="cit-swatch" style="background:#3b6e9c;"></i>−1,8 a −0,4</span>'
        + '<span class="cit-legend-chip" style="margin-right:0.55rem;"><i class="cit-swatch" style="background:#e2e8f0;border:1px solid #94a3b8;"></i>−0,4 a +0,4</span>'
        + '<span class="cit-legend-chip" style="margin-right:0.55rem;"><i class="cit-swatch" style="background:#e69f00;"></i>+0,4 a +1,5</span>'
        + '<span class="cit-legend-chip"><i class="cit-swatch" style="background:#b8332a;"></i>&ge; +1,5 (más cálido de noche)</span>';
      el.appendChild(note);
    }
  }

  function renderModisDefaultInspector(varKey) {
    const box = document.getElementById('modisNocheInspector');
    const tit = document.getElementById('modisNocheTitle');
    if (!box) return;
    const descs = {
      noche_djf: ['MODIS SUHI nocturna verano DJF', 'Exceso radiativo nocturno medio (Terra ~22:30 h + Aqua ~01:30 h) sobre el valle agrícola continental de la cuenca interior. Desaparece la paradoja frente al secano y concentran los máximos los cañones edificados de <strong>Providencia (+4,04 °C)</strong> y <strong>Ñuñoa (+3,31 °C)</strong>.'],
      noche_lst_djf: ['LST nocturna real verano DJF (°C)', 'Temperatura superficial nocturna mediana 2020–2026 sobre todo el piso habitable (<em>z</em> ≤ 1.000 m): percentil 10 en <strong>13,0 °C</strong> (valles rurales frescos), mediana <strong>15,0 °C</strong> y percentil 90 en <strong>16,9 °C</strong> dentro del núcleo urbano consolidado.'],
      noche_lst_jja: ['LST nocturna real invierno JJA (°C)', 'En madrugadas invernales (p10 = <strong>2,7 °C</strong>; p50 = <strong>4,5 °C</strong>; p90 = <strong>6,0 °C</strong>) opera el drenaje frío hacia el fondo poniente de la cuenca y se invierte el gradiente altitudinal de piso (<strong>+2,82 °C/km</strong>).'],
      dia_djf: ['Contraste: MODIS SUHI diurna DJF', 'Vista diurna (Terra ~10:30 h + Aqua ~13:30 h) en la misma malla de 1 km para contrastar directamente el salto espacial: de día lideran los polos industriales norponiente (<strong>Quilicura +5,50 °C</strong>; <strong>Renca +4,61 °C</strong>) y los cerros secos de secano superan a la ciudad (−3,63 °C).'],
    };
    const info = descs[varKey] || descs.noche_djf;
    if (tit) tit.textContent = info[0];
    box.innerHTML = `
      <div class="arch-mini-kpis">
        <div class="arch-kpi"><span>Acoplamiento 00–05 h</span><strong>r = 0,9478</strong></div>
        <div class="arch-kpi"><span>Verano DJF 00–05 h</span><strong>r = 0,89–0,90</strong></div>
        <div class="arch-kpi"><span>CLUHI P95 00–05 h</span><strong>+6,59 °C</strong></div>
        <div class="arch-kpi"><span>Ancla continental</span><strong>Línea punteada</strong></div>
      </div>
      <p style="margin:0.55rem 0 0 0;">${info[1]}</p>
      <p style="margin:0.45rem 0 0 0;color:var(--cit-muted);">Pulse una comuna o estación meteorológica DMC (círculo) para contrastar su lectura nocturna frente a la diurna.</p>
    `;
  }

  function renderModisComunaInspector(nomCom, mRow, tabRow) {
    const box = document.getElementById('modisNocheInspector');
    const tit = document.getElementById('modisNocheTitle');
    if (!box) return;
    if (tit) tit.textContent = `${titleCaseEs(nomCom)} · Contraste día / noche`;
    if (!mRow) {
      box.innerHTML = `<p>Comuna de ${esc(titleCaseEs(nomCom))} fuera del recorte de cuenca interior continental (la línea punteada excluye valles costeros como Melipilla y San Pedro para no mezclar moderación oceánica con calor urbano).</p>`;
      return;
    }
    const difDjf = Number(mRow.suhi_djf_noche_c) - Number(mRow.suhi_djf_dia_c);
    box.innerHTML = `
      <div class="arch-mini-kpis">
        <div class="arch-kpi"><span>SUHI noche DJF</span><strong>${nsg(mRow.suhi_djf_noche_c, 2)} °C</strong></div>
        <div class="arch-kpi"><span>SUHI día DJF</span><strong>${nsg(mRow.suhi_djf_dia_c, 2)} °C</strong></div>
        <div class="arch-kpi"><span>Cambio noche − día</span><strong>${nsg(difDjf, 2)} °C</strong></div>
        <div class="arch-kpi"><span>SUHI noche JJA</span><strong>${nsg(mRow.suhi_jja_noche_c, 2)} °C</strong></div>
      </div>
      <p style="margin:0.55rem 0 0 0;">Malla MODIS evaluada sobre <strong>${mRow.n_px_1km || '—'} píxeles de 1 km</strong> (${mRow.cuenca_interior === 'Sí' ? 'en cuenca interior continental' : 'ancla litoral / borde exterior'}).${tabRow ? ` Al cruzar con el Censo 2024, la comuna reúne <strong>${Math.round(Number(tabRow.pob_expuesta_isla_hh || 0)).toLocaleString('es-CL')}</strong> habitantes dentro de islas críticas <em>HH</em> (impermeabilidad media ${nfmt((tabRow.imp26 || 0) * 100, 1)} %).` : ''}</p>
    `;
  }

  function renderModisEstInspector(s) {
    const box = document.getElementById('modisNocheInspector');
    const tit = document.getElementById('modisNocheTitle');
    if (!box) return;
    if (tit) tit.textContent = `Estación DMC [${s.cod_nac}] ${s.nombre_estacion}`;
    const ser = (D.estaciones_series_anuales || {})[String(s.cod_nac)];
    const ult = ser && ser.anios && ser.anios.length ? ser.anios.length - 1 : -1;
    box.innerHTML = `
      <div class="arch-mini-kpis">
        <div class="arch-kpi"><span>Tipología de estación</span><strong>${esc(titleCaseEs((s.tipologia_icu_cit || '').replace(/_/g, ' ')))}</strong></div>
        <div class="arch-kpi"><span>Altitud / Dist. domo</span><strong>${s.altitud_dmc_m} m · ${nfmt(s.dist_domo_gran_santiago_km, 1)} km</strong></div>
        <div class="arch-kpi"><span>Luces VIIRS noche</span><strong>${nfmt(s.viirs_ntl_2026_nw, 1)} nW</strong></div>
        <div class="arch-kpi"><span>Tmín reciente</span><strong>${ult >= 0 ? `${nfmt(ser.tmin[ult], 1)} °C (${ser.anios[ult]})` : '—'}</strong></div>
      </div>
      <p style="margin:0.55rem 0 0 0;">Rol en calibración: <strong>${esc(s.rol_modelo_icu || 'Monitoreo metropolitano')}</strong>. Registros instrumentales horarios desde esta estación anclan la validación nocturna de MODIS a 2 m. <em>(nW = nanowatios/cm²·sr, medida de brillo artificial nocturno VIIRS).</em></p>
    `;
  }

  window.updateModisNocheLayer = function () {
    if (!mapModis || !modisRasterGrp || !modisVecGrp || !modisAnnotGrp) return;
    const varKey = (document.getElementById('selModisNocheVar') || {}).value || 'noche_djf';
    const vecMode = (document.getElementById('selModisNocheVec') || {}).value || 'est_y_com';
    const baseChoice = (document.getElementById('selModisNocheBase') || {}).value || 'esri_dark';
    const opacity = Number((document.getElementById('rngModisNocheOp') || {}).value || 0.82);
    const lblOp = document.getElementById('lblOpacityModis');
    if (lblOp) lblOp.textContent = `${Math.round(opacity * 100)} %`;

    modisRasterGrp.clearLayers();
    modisVecGrp.clearLayers();
    modisAnnotGrp.clearLayers();

    const overlays = (D.modis_nocturno_diurno && D.modis_nocturno_diurno.overlays) || {};
    const ov = overlays[varKey];
    const ovV = window.CIT_OVERLAY_V || '20261219dcc2';
    if (ov && ov.png && ov.bounds) {
      L.imageOverlay(`assets/overlays_30m/${ov.png}?v=${ovV}`, ov.bounds, { opacity }).addTo(modisRasterGrp);
    }

    const anclaCoords = (ov && ov.linea_ancla_wgs84) || (overlays.noche_djf && overlays.noche_djf.linea_ancla_wgs84);
    const darkBase = baseChoice === 'esri_dark' || baseChoice === 'esri_sat';
    if (anclaCoords) {
      L.polyline(anclaCoords, {
        color: darkBase ? '#7dd3fc' : '#003865',
        weight: 1.8, opacity: 0.85, dashArray: '6 5', interactive: false,
      }).addTo(modisVecGrp);
    }

    const mByCod = {};
    ((D.modis_nocturno_diurno && D.modis_nocturno_diurno.comunas_dia_noche) || []).forEach(r => { mByCod[Number(r.cod_com)] = r; });
    const tByCod = {};
    (D.comunas_tabla || []).forEach(r => { tByCod[Number(r.cod_com)] = r; });

    if (vecMode !== 'solo_raster' && D.comunas_geojson) {
      L.geoJSON(D.comunas_geojson, {
        style: (feat) => {
          const cod = Number(feat.properties.cod_com);
          const mr = mByCod[cod];
          if (vecMode === 'coro_noche_djf') {
            return {
              color: darkBase ? '#e2e8f0' : '#334155', weight: 0.9, opacity: 0.65,
              fillColor: mr ? colorSuhiNoche(Number(mr.suhi_djf_noche_c)) : 'transparent',
              fillOpacity: mr ? 0.56 : 0,
            };
          }
          if (vecMode === 'coro_dif_dn') {
            const dif = mr ? (Number(mr.suhi_djf_noche_c) - Number(mr.suhi_djf_dia_c)) : null;
            return {
              color: darkBase ? '#e2e8f0' : '#334155', weight: 0.9, opacity: 0.65,
              fillColor: colorDifNocheDia(dif),
              fillOpacity: dif != null ? 0.60 : 0,
            };
          }
          return { color: darkBase ? '#cbd5e1' : '#475569', weight: 0.85, opacity: 0.45, fillOpacity: 0.02 };
        },
        onEachFeature: (feat, lyr) => {
          const cod = Number(feat.properties.cod_com);
          const nom = feat.properties.nom_com || '';
          const mr = mByCod[cod];
          const tr = tByCod[cod];
          if (mr) {
            lyr.bindTooltip(`<strong>${esc(titleCaseEs(nom))}</strong><br/>MODIS noche DJF: ${nsg(mr.suhi_djf_noche_c, 2)} °C · día: ${nsg(mr.suhi_djf_dia_c, 2)} °C`);
          } else {
            lyr.bindTooltip(`<strong>${esc(titleCaseEs(nom))}</strong>`);
          }
          lyr.on('click', () => renderModisComunaInspector(nom, mr, tr));
        },
      }).addTo(modisVecGrp);
    }

    if (vecMode !== 'solo_raster' && Array.isArray(D.estaciones_dmc)) {
      D.estaciones_dmc.forEach(s => {
        if (s.latitud == null || s.longitud == null) return;
        const isRur = String(s.tipologia_icu_cit || '').toUpperCase().includes('RURAL');
        L.circleMarker([s.latitud, s.longitud], {
          radius: 5.5,
          weight: 1.8,
          color: darkBase ? '#f8fafc' : '#0f172a',
          fillColor: isRur ? '#38bdf8' : '#f59e0b',
          fillOpacity: 0.95,
        }).bindTooltip(`<strong>[${s.cod_nac}] ${s.nombre_estacion}</strong> (${s.altitud_dmc_m} m)<br/>${esc(titleCaseEs((s.tipologia_icu_cit || '').replace(/_/g, ' ')))}`)
          .on('click', () => renderModisEstInspector(s))
          .addTo(modisVecGrp);
      });
    }

    if (varKey !== 'dia_djf' && window.citAnnotLayer && window.getCitAnnotNoche) {
      window.citAnnotLayer(window.getCitAnnotNoche(), mapModis).addTo(modisAnnotGrp);
    }

    updateModisLegend(varKey, vecMode);
    renderModisDefaultInspector(varKey);
  };

  window.updateModisNocheOpacity = function (val) {
    const lbl = document.getElementById('lblOpacityModis');
    if (lbl) lbl.textContent = `${Math.round(Number(val) * 100)} %`;
    if (modisRasterGrp) {
      modisRasterGrp.eachLayer(l => { if (l.setOpacity) l.setOpacity(Number(val)); });
    }
  };

  window.cambiarBasemapModisNoche = function () {
    if (!mapModis || !modisBaseGrp) return;
    const ch = (document.getElementById('selModisNocheBase') || {}).value || 'esri_dark';
    if (window.addCitBasemap) window.addCitBasemap(modisBaseGrp, ch, document.getElementById('mapModisNoche'), mapModis);
    window.updateModisNocheLayer();
  };

  window.resetModisNocheView = function () {
    if (!mapModis) return;
    safeSetViewBounds(mapModis, L.latLngBounds(BOUNDS_MODIS), 11, [16, 16]);
  };

  window.initModisNocheMap = function () {
    const el = document.getElementById('mapModisNoche');
    if (!el || typeof L === 'undefined') return;
    if (!mapModis) {
      mapModis = L.map('mapModisNoche', { center: [-33.48, -70.72], zoom: 10, zoomSnap: 0.25, preferCanvas: true });
      modisBaseGrp = L.layerGroup().addTo(mapModis);
      modisRasterGrp = L.featureGroup().addTo(mapModis);
      modisVecGrp = L.featureGroup().addTo(mapModis);
      modisAnnotGrp = L.layerGroup().addTo(mapModis);
      window.cambiarBasemapModisNoche();
      if (window.citAttachMapControls) {
        window.citAttachMapControls(mapModis, el.closest('.cit-map-stage'), { resetFn: window.resetModisNocheView, measure: false });
      }
      setTimeout(() => {
        if (mapModis && !modisFitDone) {
          if (safeSetViewBounds(mapModis, L.latLngBounds(BOUNDS_MODIS), 11, [16, 16])) modisFitDone = true;
        }
      }, 180);
    } else {
      setTimeout(() => {
        if (!mapModis) return;
        mapModis.invalidateSize();
        if (!modisFitDone) window.resetModisNocheView();
      }, 150);
    }
  };

  /* =========================================================
     MAPA 3 · CAPÍTULO 8: PRONÓSTICO ESPACIAL 5 DÍAS Y EXTENSIÓN
     ========================================================= */
  let mapPron = null, pronBaseGrp = null, pronVecGrp = null, pronEstGrp = null, pronFitDone = false, pronSecReady = false;
  const BOUNDS_PRON = [[-33.85, -71.28], [-33.15, -70.42]];

  function renderPronCap8Chart42y() {
    const el = document.getElementById('chartPronSerie42y');
    const pr = D.pronostico_espacial?.serie_y_proyeccion_42y;
    if (!el || !pr || typeof Plotly === 'undefined') return;
    const sh = pr.serie_djf_39y || [], af = pr.anios_fut || [], pf = pr.proyeccion_2027_2035 || {};
    const xH = sh.map(r => r.anio), envH = sh.map(r => r.env_ha), oasH = sh.map(r => r.oasis_ha);
    const eBase = pf.env_area_ha?.base || [], eExt = pf.env_area_ha?.extremo_p90 || [], eLow = pf.env_area_ha?.ic_inf || [], eHigh = pf.env_area_ha?.ic_sup || [];
    const oBase = pf.oasis_area_ha?.base || [];
    const xBand = af.concat(af.slice().reverse());
    const yBand = eHigh.concat(eLow.slice().reverse());
    const layFn = window.applyCitPlotLayout || (l => l);
    Plotly.newPlot(el, [
      { x: xBand, y: yBand, fill: 'toself', fillcolor: 'rgba(184,51,42,0.13)', line: { color: 'transparent' }, name: 'Banda empírica post-2010 (IC 80 %)', hoverinfo: 'skip' },
      { x: xH, y: envH, name: 'Envolvente cálida observada ≥+2 °C (38 veranos limpios)', type: 'scatter', mode: 'lines+markers', line: { color: '#b8332a', width: 2.3 }, marker: { size: 5 } },
      { x: af, y: eBase, name: 'Meseta empírica envolvente post-2010 (2027–2035)', type: 'scatter', mode: 'lines', line: { color: '#7f1d1d', width: 2.4, dash: 'dash' } },
      { x: af, y: eExt, name: 'Cota P90 envolvente post-2010 (2027–2035)', type: 'scatter', mode: 'lines', line: { color: '#b45309', width: 2.2, dash: 'dot' } },
      { x: xH, y: oasH, name: 'Oasis frescos observados (1985–2026)', type: 'scatter', mode: 'lines', line: { color: '#0e7490', width: 2.1 } },
      { x: af, y: oBase, name: 'Tendencia Theil–Sen oasis frescos (2027–2035)', type: 'scatter', mode: 'lines', line: { color: '#003865', width: 2.0, dash: 'dash' } },
    ], layFn({
      margin: { t: 54, r: 18, b: 40, l: 62 },
      yaxis: { title: 'Superficie metropolitana (ha)' },
      xaxis: { title: 'Verano DJF limpio (1985–2026 observado · 2027–2035 escenario)', dtick: 4 },
      legend: { orientation: 'h', y: 1.03, yanchor: 'bottom', x: 0, font: { size: 9.0 } },
    }), { responsive: true, displayModeBar: false });
    if (window.citAttachPlotToolbars) setTimeout(window.citAttachPlotToolbars, 80);
  }

  function renderPronCap8TablesAndKpis() {
    const P = D.pronostico_espacial;
    if (!P) return;
    const kEl = document.getElementById('pronCap8KpiResumen');
    if (kEl) {
      const m = P.metricas_espaciales || {}, v = P.validacion_coalescencia_oos || {}, a = P.alertas_estaciones || {}, loo = P.loo_idw || {};
      kEl.innerHTML = `Ventana diagnóstica fechada: <strong>${(P.ventana_5d || [])[0] || ''} → ${(P.ventana_5d || []).slice(-1)[0] || ''}</strong> (${P.ema_status?.rms_20_en_red_ema || 18}/20 EMA activas; RMSE LOO ±${nfmt(loo.rmse_loo_tmax_c, 2)} °C día / ±${nfmt(loo.rmse_loo_tmin_c_cuenca ?? loo.rmse_loo_tmin_c, 2)} °C noche cuenca). Archipiélago 2026: <strong>${nfmt(m.ha_islas_gi_2026_oficial || 8205.1, 1)} ha</strong> (<em>Gi*</em>); frontera de susceptibilidad GS (quintil ≥ 80): <strong>${nfmt(m.ha_frontera_coalescencia, 1)} ha</strong> (${nfmt(m.pob_en_frontera_coalesc, 0)} hab. · OOS disjunto ROC-AUC = <strong>${nfmt(v.roc_auc_halo_urbano_oos, 3)}</strong>, PR-AUC = <strong>${nfmt(v.pr_auc_halo_urbano_oos, 3)}</strong>, cobertura <strong>${nfmt((v.recall_top20_halo_oos || 0) * 100, 1)} %</strong>); sensibilidad bajo olas (+${nfmt(P.delta_ola_diagnostico_c || 1.36, 2)} °C): <strong>${nfmt(m.ha_sobreext_ola_p95, 1)} ha</strong>; estaciones ≥ 3 noches P90: <strong>${a.noches_calidas_3d_p90 ?? 0}/20</strong>.`;
    }
    const cb = document.getElementById('tblPronCap8ComBody');
    if (cb) {
      cb.innerHTML = (P.comunas_52_pronostico || []).slice(0, 25).map(r => `<tr><td><strong>${esc(titleCaseEs(r.nom_com))}</strong></td><td class="mono">${nfmt(r.pob, 0)}</td><td class="mono">${nfmt(r.ha_isla_26, 1)}</td><td class="mono"><strong>${nfmt(r.ha_coalesc_frente, 1)}</strong></td><td class="mono">${nfmt(r.ha_sobreext_p95, 1)}</td><td class="mono">${nfmt(r.tmax_5d_c, 1)}</td><td class="mono">${nfmt(r.tmin_5d_c, 1)}</td><td class="mono">${nsg(r.d_p90_tn_max, 1)}</td><td class="mono">${nsg(r.modis_noche_med, 1)}</td></tr>`).join('');
    }
    const eb = document.getElementById('tblPronCap8EstBody');
    if (eb) {
      eb.innerHTML = (P.estaciones_5d || []).map(s => `<tr><td class="mono">${esc(s.cod_nac)}</td><td><strong>${esc(s.nombre)}</strong></td><td>${esc(s.base_p90 || '—')}</td><td class="mono">${nfmt(s.tmax_pico_c, 1)}</td><td class="mono">${nfmt(s.p90_tx_c, 1)}</td><td>${esc(s.estado_tx)}</td><td class="mono">${nfmt(s.tmin_pico_c, 1)}</td><td class="mono">${nfmt(s.p90_tn_c, 1)}</td><td><strong>${esc(s.estado_tn)}</strong></td></tr>`).join('');
    }
  }

  function mostrarFichaEstCap8(s) {
    if (!s) return;
    const tit = document.getElementById('pronCap8EstTitle'), bod = document.getElementById('pronCap8EstBody');
    const tdTxt = s.td_madrugada_00_05_c != null ? ` · Punto de rocío 00–05 h: <strong>${nfmt(s.td_madrugada_00_05_c, 1)} °C</strong>` : '';
    const vTxt = s.viento_med_5d_kmh != null ? ` · Viento: ${nfmt(s.viento_med_5d_kmh, 1)} km/h` : '';
    const dpTxt = s.dia_pico ? ` · Día pico: <strong>${esc(s.dia_pico)}</strong>` : '';
    if (tit) tit.textContent = `[${s.cod_nac}] ${s.nombre} (${nfmt(s.altitud_m, 0)} m)`;
    if (bod) bod.innerHTML = `<strong>Base climatológica P90:</strong> ${esc(s.base_p90 || '—')} (nocturna: ${esc(s.base_p90_tn || s.base_p90 || '—')})${dpTxt}<br/><strong>Tmáx 5 días:</strong> ${(s.tmax_5d || []).map(x => nfmt(x, 1)).join(' · ')} °C (P90 = <strong>${nfmt(s.p90_tx_c, 1)} °C</strong> → ${esc(s.estado_tx)})<br/><strong>Tmín 5 días:</strong> ${(s.tmin_5d || []).map(x => nfmt(x, 1)).join(' · ')} °C (P90 = <strong>${nfmt(s.p90_tn_c, 1)} °C</strong> → <strong>${esc(s.estado_tn)}</strong>)<br/>Carga nocturna media 00–05 h: <strong>${nfmt(s.t_madrugada_00_05_c, 1)} °C</strong>${tdTxt} · HR mín.: ${nfmt(s.hr_min_5d_pct, 0)} %${vTxt}.`;
  }

  window.renderMapaPronCap8 = function () {
    if (!mapPron || !pronVecGrp || !pronEstGrp) return;
    pronVecGrp.clearLayers();
    pronEstGrp.clearLayers();
    const P = D.pronostico_espacial || {};
    const mode = (document.getElementById('selPronCap8Mode') || {}).value || 'all';
    const feats = P.geojson?.features || [];
    feats.forEach(ft => {
      const cap = ft.properties?.capa;
      if (cap === 'NUCLEO_HISTORICO_2026' && mode !== 'noche_p90') {
        L.geoJSON(ft, { style: { color: '#07111e', weight: 2.0, fillColor: '#7f1d1d', fillOpacity: 0.45 } }).bindTooltip('<strong>Archipiélago histórico 2026 (Gi*)</strong>').addTo(pronVecGrp);
      } else if (cap === 'FRONTERA_COALESCENCIA_PROX' && (mode === 'all' || mode === 'coalesc')) {
        L.geoJSON(ft, { style: { color: '#b8332a', weight: 1.8, dashArray: '5 4', fillColor: '#b8332a', fillOpacity: 0.25 } }).bindTooltip(`<strong>Frontera de coalescencia</strong><br/>${nfmt(ft.properties.area_ha, 1)} ha`).addTo(pronVecGrp);
      } else if (cap === 'SOBREEXTENSION_OLA_P95' && (mode === 'all' || mode === 'p95')) {
        L.geoJSON(ft, { style: { color: '#b45309', weight: 1.5, dashArray: '3 3', fillColor: '#e69f00', fillOpacity: mode === 'p95' ? 0.26 : 0.12 } }).bindTooltip(`<strong>Sensibilidad bajo olas (+${nfmt(P.delta_ola_diagnostico_c || 1.36, 2)} °C)</strong><br/>${nfmt(ft.properties.area_ha, 1)} ha`).addTo(pronVecGrp);
      } else if (cap === 'PULSO_NOCHE_CALIDA_5D' && mode === 'noche_p90') {
        L.geoJSON(ft, { style: { color: '#003865', weight: 1.6, fillColor: '#e69f00', fillOpacity: 0.24 } }).bindTooltip(`<strong>Pulso nocturno P90 (5 días)</strong><br/>${nfmt(ft.properties.area_ha, 1)} ha`).addTo(pronVecGrp);
      }
    });
    const estPane = mapPron.getPane('pronEstPane') || (() => { const p = mapPron.createPane('pronEstPane'); p.style.zIndex = 635; return p; })();
    (P.estaciones_5d || []).forEach(s => {
      const col = s.racha_tx >= 3 ? '#7f1d1d' : (s.racha_tn >= 3 ? '#b8332a' : (s.dias_tn_ge_p90 >= 1 ? '#e69f00' : '#ffffff'));
      const mk = L.circleMarker([s.lat, s.lon], { radius: 7, color: '#07111e', weight: 2.0, fillColor: col, fillOpacity: 0.96, pane: 'pronEstPane' });
      mk.bindTooltip(`<strong>[${s.cod_nac}] ${esc(s.nombre)}</strong> (${s.altitud_m} m)<br/>Tmáx 5d: ${nfmt(s.tmax_pico_c, 1)} °C · Tmín 5d: ${nfmt(s.tmin_pico_c, 1)} °C<br/>${esc(s.estado_tn)}`);
      mk.on('click', (ev) => { L.DomEvent.stopPropagation(ev); mostrarFichaEstCap8(s); });
      mk.addTo(pronEstGrp);
    });
    const stDef = (P.estaciones_5d || []).find(s => s.cod_nac === '330020') || (P.estaciones_5d || [])[0];
    if (stDef) mostrarFichaEstCap8(stDef);
    const leg = document.getElementById('legPronCap8');
    if (leg) {
      const m = P.metricas_espaciales || {};
      const haF = nfmt(m.ha_frontera_coalescencia || 13260, 0);
      const haS = nfmt(m.ha_sobreext_ola_p95 || 38237, 0);
      const chips = [];
      if (mode !== 'noche_p90') chips.push(`<span class="cit-legend-chip"><i class="cit-swatch" style="background:#7f1d1d;border:1.5px solid #07111e;"></i>Archipiélago 2026 (Gi*)</span>`);
      if (mode === 'all' || mode === 'coalesc') chips.push(`<span class="cit-legend-chip"><i class="cit-swatch" style="background:rgba(184,51,42,0.32);border:1.5px dashed #b8332a;"></i>Frontera susceptibilidad GS (${haF} ha)</span>`);
      if (mode === 'all' || mode === 'p95') chips.push(`<span class="cit-legend-chip"><i class="cit-swatch" style="background:rgba(230,159,0,0.28);border:1.5px dashed #b45309;"></i>Sensibilidad olas +1,36 °C (${haS} ha)</span>`);
      if (mode === 'noche_p90') chips.push(`<span class="cit-legend-chip"><i class="cit-swatch" style="background:rgba(230,159,0,0.32);border:1.5px solid #003865;"></i>Pulso nocturno P90 (5 días)</span>`);
      const estKey = `<div style="flex-basis:100%;font-size:0.71rem;color:var(--cit-muted);margin-top:0.25rem;display:flex;flex-wrap:wrap;gap:0.4rem 0.85rem;align-items:center;"><strong>Estaciones DMC:</strong><span><i class="visor-mini-dot" style="background:#ffffff;"></i> Bajo umbral</span><span><i class="visor-mini-dot" style="background:#e69f00;"></i> ≥ 1 noche P90</span><span><i class="visor-mini-dot" style="background:#b8332a;"></i> ≥ 3 noches P90</span><span><i class="visor-mini-dot" style="background:#7f1d1d;"></i> Ola diurna (≥ 3 d Tmáx P90)</span></div>`;
      leg.innerHTML = `<div class="cit-legend-chips">${chips.join('')}</div>${estKey}`;
    }
  };

  window.cambiarBasemapPronCap8 = function () {
    const ch = (document.getElementById('selPronCap8Base') || {}).value || 'esri_gray';
    if (window.addCitBasemap && mapPron && pronBaseGrp) window.addCitBasemap(pronBaseGrp, ch, document.getElementById('mapPronCap8'), mapPron);
  };
  window.resetPronCap8View = function () { if (mapPron) safeSetViewBounds(mapPron, L.latLngBounds(BOUNDS_PRON), 11, [18, 18]); };

  window.initSec8Pronostico = function () {
    if (!pronSecReady) {
      pronSecReady = true;
      renderPronCap8Chart42y();
      renderPronCap8TablesAndKpis();
      if (window.attachExcelExportBars) setTimeout(window.attachExcelExportBars, 80);
    }
    const el = document.getElementById('mapPronCap8');
    if (!el || typeof L === 'undefined') return;
    if (!mapPron) {
      mapPron = L.map('mapPronCap8', { center: [-33.48, -70.72], zoom: 10, zoomSnap: 0.25, preferCanvas: true });
      pronBaseGrp = L.layerGroup().addTo(mapPron);
      pronVecGrp = L.featureGroup().addTo(mapPron);
      pronEstGrp = L.layerGroup().addTo(mapPron);
      window.cambiarBasemapPronCap8();
      window.renderMapaPronCap8();
      if (window.citAttachMapControls) window.citAttachMapControls(mapPron, el.closest('.cit-map-stage'), { resetFn: window.resetPronCap8View, measure: false });
      setTimeout(() => { if (mapPron && !pronFitDone && safeSetViewBounds(mapPron, L.latLngBounds(BOUNDS_PRON), 11, [18, 18])) pronFitDone = true; }, 180);
    } else {
      setTimeout(() => { if (mapPron) { mapPron.invalidateSize(); if (!pronFitDone) window.resetPronCap8View(); } }, 150);
    }
  };

  window.invalidateComplementMaps = function () {
    if (mapArch) {
      try {
        mapArch.invalidateSize();
        if (!archFitDone) window.resetArchCap5View();
      } catch (_) {}
    }
    if (mapModis) {
      try {
        mapModis.invalidateSize();
        if (!modisFitDone) window.resetModisNocheView();
      } catch (_) {}
    }
    if (mapPron) {
      try {
        mapPron.invalidateSize();
        if (!pronFitDone) window.resetPronCap8View();
      } catch (_) {}
    }
  };
})();
