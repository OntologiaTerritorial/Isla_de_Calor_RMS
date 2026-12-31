/* Kit UI compartido: paleta firma, mapas base Esri/OSM sin API key, tema Plotly y rampas */
(function () {
  const PAL = {
    abyss: '#07111e',
    navy: '#003865',
    navyDark: '#002647',
    steel: '#3b6e9c',
    steelSoft: '#6493b5',
    ink: '#0b172a',
    muted: '#475569',
    subtle: '#4b5b70',
    grid: '#e2e8f0',
    heat: '#b8332a',
    heatDeep: '#7f1d1d',
    amber: '#b45309',
    cool: '#0e7490',
    fontSans: "'Roboto', system-ui, -apple-system, sans-serif",
    fontMono: "'JetBrains Mono', ui-monospace, monospace",
  };
  window.CIT_PAL = PAL;
  window.CIT_OVERLAY_V = window.CIT_OVERLAY_V || '20261219dcc7';

  window.addCitBasemap = function (layerGroup, choice, mapEl, mapRef) {
    if (!layerGroup || typeof L === 'undefined') return;
    layerGroup.clearLayers();
    if (mapEl) mapEl.classList.toggle('cit-map-dark', choice === 'esri_dark');
    if (choice === 'none') return;
    // Etiquetas en panel propio por encima de capas temáticas (los topónimos no quedan tapados)
    const m = mapRef || layerGroup._map;
    let lblPane;
    if (m) {
      if (!m.getPane('citLabels')) {
        const p = m.createPane('citLabels');
        p.style.zIndex = 640;
        p.style.pointerEvents = 'none';
      }
      lblPane = 'citLabels';
    }

    if (choice === 'esri_gray' || choice === 'esri_dark') {
      L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}', {
        attribution: '&copy; Esri Light Gray', maxZoom: 16,
      }).addTo(layerGroup);
      L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}', {
        maxZoom: 16, pane: lblPane, className: choice === 'esri_dark' ? 'cit-labels-dark' : '',
      }).addTo(layerGroup);
    } else if (choice === 'esri_topo') {
      L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}', {
        attribution: '&copy; Esri World Topo', maxZoom: 18,
      }).addTo(layerGroup);
    } else if (choice === 'esri_sat') {
      L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
        attribution: '&copy; Esri World Imagery', maxZoom: 18,
      }).addTo(layerGroup);
      L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', {
        maxZoom: 18, pane: lblPane,
      }).addTo(layerGroup);
    } else if (choice === 'osm') {
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors', maxZoom: 18,
      }).addTo(layerGroup);
    } else {
      L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}', {
        attribution: '&copy; Esri Light Gray', maxZoom: 16,
      }).addTo(layerGroup);
    }
  };

  // Anotaciones dinámicas (MODIS SUHI nocturna verano 2020–2026; lee valores reales desde los datos empaquetados)
  const ANNOT_META = [
    { key: 'PROVIDENCIA', label: 'Providencia', lat: -33.4290, lon: -70.6100, cls: 'is-hot', dy: -12, fallback: 4.04 },
    { key: 'ÑUÑOA', label: 'Ñuñoa', lat: -33.4570, lon: -70.6000, cls: 'is-hot', dy: 2, fallback: 3.31 },
    { key: 'MAIPÚ', label: 'Maipú', lat: -33.5110, lon: -70.7580, cls: 'is-cool is-left', dy: 0, fallback: 0.70 },
    { key: 'LA PINTANA', label: 'La Pintana', lat: -33.5830, lon: -70.6340, cls: 'is-cool', dy: 14, fallback: 0.49 },
  ];
  window.getCitAnnotNoche = function () {
    const mapa = {};
    const lista = window.CIT_ICU_DATA?.modis_nocturno_diurno?.comunas_dia_noche || [];
    lista.forEach(r => { if (r && r.nom_com) mapa[String(r.nom_com).toUpperCase()] = Number(r.suhi_djf_noche_c); });
    const bundleMap = window.CIT_VISOR_BUNDLE?.modis_comunas_noche || {};
    return ANNOT_META.map(it => {
      const raw = isFinite(mapa[it.key]) ? mapa[it.key] : (isFinite(bundleMap[it.key]) ? Number(bundleMap[it.key]) : it.fallback);
      const sg = raw > 0 ? '+' : raw < 0 ? '−' : '';
      return { lat: it.lat, lon: it.lon, cls: it.cls, dy: it.dy || 0, txt: `${it.label} ${sg}${Math.abs(raw).toFixed(1).replace('.', ',')} °C` };
    });
  };
  window.CIT_ANNOT_NOCHE = window.getCitAnnotNoche();

  window.citAnnotLayer = function (items, map) {
    if (typeof L === 'undefined' || !Array.isArray(items)) return null;
    // Panel propio por encima de las etiquetas del mapa base (citLabels = 640)
    let pane;
    if (map) {
      if (!map.getPane('citAnnot')) {
        const p = map.createPane('citAnnot');
        p.style.zIndex = 645;
        p.style.pointerEvents = 'none';
      }
      pane = 'citAnnot';
    }
    const g = L.layerGroup();
    items.forEach(it => {
      L.marker([it.lat, it.lon], {
        interactive: false,
        keyboard: false,
        pane: pane || 'markerPane',
        icon: L.divIcon({ className: '', html: `<span class="cit-annot ${it.cls || ''}">${it.txt}</span>`, iconSize: null, iconAnchor: [-6, 8 - (it.dy || 0)] }),
      }).addTo(g);
    });
    return g;
  };

  window.applyCitPlotLayout = function (layout) {
    const out = Object.assign({
      separators: ',.',
      font: { family: PAL.fontSans, color: PAL.ink, size: 11.5 },
      paper_bgcolor: 'transparent',
      plot_bgcolor: 'transparent',
      hoverlabel: {
        bgcolor: PAL.abyss,
        bordercolor: PAL.steelSoft,
        font: { color: '#f8fafc', family: PAL.fontSans, size: 11.5 },
      },
    }, layout || {});
    const axBase = {
      gridcolor: PAL.grid,
      zerolinecolor: '#cbd5e1',
      linecolor: '#cbd5e1',
      tickfont: { size: 10.5, color: PAL.muted },
      titlefont: { size: 11, color: PAL.navy },
    };
    out.xaxis = Object.assign({}, axBase, out.xaxis || {});
    out.yaxis = Object.assign({}, axBase, out.yaxis || {});
    if (out.yaxis2) out.yaxis2 = Object.assign({}, axBase, out.yaxis2);
    if (out.legend) out.legend = Object.assign({ font: { size: 10, color: PAL.muted }, bgcolor: 'rgba(255,255,255,0)' }, out.legend);
    return out;
  };

  window.renderCitRampLegend = function (el, colors, ticks, unit) {
    if (!el || !Array.isArray(colors) || !colors.length) return;
    const cols = colors.map(c => `<span style="background:${c};height:100%;display:block;"></span>`).join('');
    const tks = (ticks || []).map(t => `<span>${t}</span>`).join('');
    const unitTag = unit ? `<span style="color:${PAL.navy};font-weight:700;">${unit}</span>` : '';
    el.innerHTML = `
      <div class="cit-ramp-wrap">
        <div class="cit-ramp-bar" style="grid-template-columns:repeat(${colors.length},minmax(0,1fr));">${cols}</div>
        <div class="cit-ramp-ticks">${tks}${unitTag}</div>
      </div>
    `;
  };
  // Modal universal + botones discretos Ampliar / PNG (2×) para TODOS los gráficos Plotly interactivos
  function slugFile(txt) {
    return String(txt || 'grafico_rms').normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 60) || 'grafico_rms';
  }
  function exportarPlotPng(plotEl, title) {
    if (typeof Plotly === 'undefined' || !plotEl || !plotEl.data) return;
    const lay = Object.assign({}, plotEl.layout || {}, {
      paper_bgcolor: '#ffffff',
      plot_bgcolor: '#ffffff',
      title: { text: title || '', font: { size: 15, color: PAL.navy, family: PAL.fontSans }, x: 0.02, xanchor: 'left' },
      margin: Object.assign({}, (plotEl.layout || {}).margin || {}, { t: Math.max(58, ((plotEl.layout || {}).margin || {}).t || 0) }),
    });
    const tmp = document.createElement('div');
    tmp.style.cssText = 'position:fixed;left:-9999px;top:0;width:1200px;height:660px;';
    document.body.appendChild(tmp);
    Plotly.newPlot(tmp, plotEl.data, lay, { staticPlot: true, displayModeBar: false }).then(() => {
      return Plotly.downloadImage(tmp, { format: 'png', scale: 2, width: 1200, height: 660, filename: slugFile(title) });
    }).finally(() => {
      try { Plotly.purge(tmp); } catch (_) {}
      tmp.remove();
      if (window.showToast) window.showToast('Gráfico descargado en PNG de alta resolución.');
    });
  }
  function abrirModalPlot(plotEl, title) {
    if (typeof Plotly === 'undefined' || !plotEl || !plotEl.data) return;
    let m = document.getElementById('citPlotModal');
    if (!m) {
      m = document.createElement('div');
      m.id = 'citPlotModal';
      m.className = 'cit-modal no-print';
      m.setAttribute('role', 'dialog');
      m.setAttribute('aria-modal', 'true');
      m.innerHTML = `<div class="cit-modal-bar"><span id="citPlotModalTitle" class="cit-modal-title"></span><div class="cit-modal-actions"><button type="button" class="btn-xls btn-sm" id="citPlotModalPng">Descargar PNG (2×)</button><button type="button" class="btn btn-sm btn-header-primary" id="citPlotModalClose">Cerrar (Esc)</button></div></div><div class="cit-plot-modal-stage"><div id="citPlotModalCanvas" class="cit-plot-modal-canvas"></div></div>`;
      document.body.appendChild(m);
      const close = () => { m.style.display = 'none'; try { Plotly.purge(m.querySelector('#citPlotModalCanvas')); } catch (_) {} };
      m.querySelector('#citPlotModalClose').addEventListener('click', close);
      m.querySelector('.cit-plot-modal-stage').addEventListener('click', e => { if (e.target === e.currentTarget) close(); });
      document.addEventListener('keydown', e => { if (e.key === 'Escape' && m.style.display === 'flex') close(); });
    }
    m.querySelector('#citPlotModalTitle').textContent = title || 'Gráfico interactivo';
    m.querySelector('#citPlotModalPng').onclick = () => exportarPlotPng(plotEl, title);
    m.style.display = 'flex';
    const canvas = m.querySelector('#citPlotModalCanvas');
    const lay = Object.assign({}, plotEl.layout || {}, { autosize: true, paper_bgcolor: '#ffffff', plot_bgcolor: '#ffffff' });
    Plotly.newPlot(canvas, plotEl.data, lay, { responsive: true, displayModeBar: true, modeBarButtonsToRemove: ['sendDataToCloud', 'lasso2d', 'select2d'], displaylogo: false });
  }
  function attachPlotToolbars() {
    document.querySelectorAll('.chart-card').forEach(card => {
      if (card.closest('.visor-panel')) return;
      if (card.querySelector('.cit-chart-tools')) return;
      const plotEl = card.querySelector('.js-plotly-plot, [id^="chart"]');
      if (!plotEl) return;
      const h4 = card.querySelector('h4');
      const title = (card.dataset.chartTitle || (h4 ? h4.textContent : plotEl.id || 'Gráfico')).trim();
      const bar = document.createElement('div');
      bar.className = 'cit-chart-tools no-print';
      const bZoom = document.createElement('button');
      bZoom.type = 'button'; bZoom.className = 'cit-ct-btn'; bZoom.title = 'Ampliar gráfico'; bZoom.textContent = 'Ampliar';
      bZoom.addEventListener('click', () => abrirModalPlot(plotEl, title));
      const bPng = document.createElement('button');
      bPng.type = 'button'; bPng.className = 'cit-ct-btn'; bPng.title = 'Descargar PNG alta resolución'; bPng.textContent = 'PNG';
      bPng.addEventListener('click', () => exportarPlotPng(plotEl, title));
      bar.appendChild(bZoom); bar.appendChild(bPng);
      if (h4) {
        const row = document.createElement('div');
        row.className = 'cit-chart-head';
        h4.parentNode.insertBefore(row, h4);
        row.appendChild(h4); row.appendChild(bar);
      } else {
        card.insertBefore(bar, card.firstChild);
      }
    });
  }
  window.citAttachPlotToolbars = attachPlotToolbars;

  // Controles universales en mapa: Pantalla completa (Fullscreen API + fallback CSS), Centrar y Regla geodesic km
  window.citAttachMapControls = function (mapRef, stageEl, opts) {
    if (!mapRef || !stageEl || stageEl.dataset.citMapCtl === '1') return;
    stageEl.dataset.citMapCtl = '1';
    const o = opts || {};
    const dock = document.createElement('div');
    dock.className = 'cit-map-tools-dock no-print';

    const btnFs = document.createElement('button');
    btnFs.type = 'button';
    btnFs.className = 'cit-map-tool-btn';
    btnFs.title = 'Alternar pantalla completa';
    btnFs.setAttribute('aria-label', 'Pantalla completa del mapa');
    btnFs.innerHTML = '⛶ <span class="cit-tool-txt">Pantalla</span>';
    let nativeFsEntered = false;
    const setFsState = (on) => {
      stageEl.classList.toggle('cit-map-fullscreen', on);
      document.documentElement.classList.toggle('cit-has-map-fs', on);
      document.body.classList.toggle('cit-has-map-fs', on);
      btnFs.classList.toggle('is-active', on);
      btnFs.innerHTML = on ? '✕ <span class="cit-tool-txt">Salir</span>' : '⛶ <span class="cit-tool-txt">Pantalla</span>';
      [60, 220, 480].forEach(ms => {
        setTimeout(() => { try { mapRef.invalidateSize({ animate: false }); } catch (_) {} }, ms);
      });
    };
    btnFs.addEventListener('click', (e) => {
      e.stopPropagation();
      const isFs = stageEl.classList.contains('cit-map-fullscreen') || document.fullscreenElement === stageEl;
      if (isFs) {
        if (document.fullscreenElement === stageEl) {
          try { document.exitFullscreen(); } catch (_) {}
        }
        nativeFsEntered = false;
        setFsState(false);
      } else {
        setFsState(true);
        if (stageEl.requestFullscreen) {
          try {
            const pr = stageEl.requestFullscreen();
            if (pr && typeof pr.then === 'function') {
              pr.then(() => { if (document.fullscreenElement === stageEl) nativeFsEntered = true; }).catch(() => {});
            }
          } catch (_) {}
        }
      }
    });
    document.addEventListener('fullscreenchange', () => {
      if (document.fullscreenElement === stageEl) {
        nativeFsEntered = true;
        setFsState(true);
      } else if (nativeFsEntered) {
        nativeFsEntered = false;
        setFsState(false);
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && stageEl.classList.contains('cit-map-fullscreen') && !document.fullscreenElement) {
        nativeFsEntered = false;
        setFsState(false);
      }
    });
    dock.appendChild(btnFs);

    if (o.measure) {
      let measuring = false, pts = [], mLayer = L.layerGroup(), pill = null;
      const btnM = document.createElement('button');
      btnM.type = 'button';
      btnM.className = 'cit-map-tool-btn';
      btnM.title = 'Medir distancia en km entre puntos sobre el mapa';
      btnM.setAttribute('aria-label', 'Medir distancia entre puntos');
      btnM.innerHTML = '📏 <span class="cit-tool-txt">Medir</span>';
      const clearM = () => {
        pts = [];
        mLayer.clearLayers();
        if (mapRef.hasLayer(mLayer)) mapRef.removeLayer(mLayer);
        if (pill) { pill.remove(); pill = null; }
      };
      const updateM = () => {
        mLayer.clearLayers();
        if (!mapRef.hasLayer(mLayer)) mLayer.addTo(mapRef);
        let distM = 0;
        for (let i = 0; i < pts.length; i++) {
          L.circleMarker(pts[i], { radius: 4.5, color: PAL.abyss, weight: 2, fillColor: '#e69f00', fillOpacity: 1, interactive: false }).addTo(mLayer);
          if (i > 0) distM += mapRef.distance(pts[i - 1], pts[i]);
        }
        if (pts.length >= 2) {
          L.polyline(pts, { color: PAL.navy, weight: 2.5, dashArray: '5 4', interactive: false }).addTo(mLayer);
        }
        if (!pill) {
          pill = document.createElement('div');
          pill.className = 'cit-measure-pill no-print';
          stageEl.appendChild(pill);
        }
        const kmTxt = (distM / 1000).toFixed(2).replace('.', ',');
        pill.innerHTML = pts.length < 2
          ? 'Regla activa: pulse otro punto para medir (km) <button type="button" class="cit-mp-cls">Limpiar</button>'
          : `Distancia acumulada (${pts.length} pts): <strong>${kmTxt} km</strong> <button type="button" class="cit-mp-cls">Limpiar</button>`;
        pill.querySelector('.cit-mp-cls').onclick = (ev) => {
          ev.stopPropagation();
          measuring = false;
          btnM.classList.remove('is-active');
          stageEl.classList.remove('cit-measuring');
          clearM();
        };
      };
      btnM.addEventListener('click', (e) => {
        e.stopPropagation();
        measuring = !measuring;
        btnM.classList.toggle('is-active', measuring);
        stageEl.classList.toggle('cit-measuring', measuring);
        if (measuring) { pts = []; updateM(); }
        else clearM();
      });
      mapRef.on('click', (e) => {
        if (!measuring || !e.latlng) return;
        L.DomEvent.stopPropagation(e);
        pts.push(e.latlng);
        updateM();
      });
      dock.appendChild(btnM);
    }

    if (typeof o.resetFn === 'function') {
      const btnR = document.createElement('button');
      btnR.type = 'button';
      btnR.className = 'cit-map-tool-btn';
      btnR.title = 'Restablecer encuadre de vista';
      btnR.setAttribute('aria-label', 'Centrar mapa');
      btnR.innerHTML = '⌖ <span class="cit-tool-txt">Centrar</span>';
      btnR.addEventListener('click', (e) => { e.stopPropagation(); o.resetFn(); });
      dock.appendChild(btnR);
    }

    stageEl.querySelectorAll(':scope > .cit-map-reset-btn').forEach(old => { old.style.display = 'none'; });
    stageEl.appendChild(dock);
  };

  // Micro-ayudas universales (ⓘ) accesibles: clic/toque, teclado y Esc, posicionadas dentro del viewport
  let activePopover = null;
  let activeInfoBtn = null;
  function closeCitPopover() {
    if (activePopover) { activePopover.remove(); activePopover = null; }
    if (activeInfoBtn) { activeInfoBtn.setAttribute('aria-expanded', 'false'); activeInfoBtn = null; }
  }
  function openCitPopover(btn) {
    const tip = btn.getAttribute('data-tip') || '';
    if (!tip) return;
    if (activeInfoBtn === btn) { closeCitPopover(); return; }
    closeCitPopover();
    const title = btn.getAttribute('data-tip-title') || '';
    const pop = document.createElement('div');
    pop.className = 'cit-popover no-print';
    pop.setAttribute('role', 'tooltip');
    pop.innerHTML = (title ? `<strong class="cit-pop-title">${title}</strong>` : '') + `<span>${tip}</span>`;
    const fsHost = document.fullscreenElement || btn.closest('.cit-map-fullscreen');
    (fsHost || document.body).appendChild(pop);
    const r = btn.getBoundingClientRect();
    const pr = pop.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let left = r.left + r.width / 2 - pr.width / 2;
    left = Math.max(10, Math.min(vw - pr.width - 10, left));
    let top = r.bottom + 8;
    if (top + pr.height > vh - 10 && r.top - pr.height - 8 > 10) top = r.top - pr.height - 8;
    if (fsHost) {
      pop.style.position = 'fixed';
      pop.style.zIndex = '4200';
      pop.style.left = `${Math.round(left)}px`;
      pop.style.top = `${Math.round(top)}px`;
    } else {
      pop.style.left = `${Math.round(left + window.scrollX)}px`;
      pop.style.top = `${Math.round(top + window.scrollY)}px`;
    }
    btn.setAttribute('aria-expanded', 'true');
    activePopover = pop;
    activeInfoBtn = btn;
  }
  window.citClosePopover = closeCitPopover;
  window.citInfoBtnHtml = function (tip, title, aria) {
    const eAttr = (s) => String(s || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return `<button type="button" class="cit-info-btn no-print" data-tip="${eAttr(tip)}"${title ? ` data-tip-title="${eAttr(title)}"` : ''} aria-label="${eAttr(aria || title || 'Ver explicación')}" aria-expanded="false">i</button>`;
  };
  document.addEventListener('click', (e) => {
    const btn = e.target.closest && e.target.closest('.cit-info-btn');
    if (btn) {
      e.preventDefault();
      e.stopPropagation();
      openCitPopover(btn);
      return;
    }
    if (activePopover && !e.target.closest('.cit-popover')) closeCitPopover();
  }, true);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && activePopover) {
      const prev = activeInfoBtn;
      closeCitPopover();
      if (prev && prev.focus) prev.focus();
    }
  });
  window.addEventListener('resize', closeCitPopover, { passive: true });
  window.addEventListener('scroll', () => { if (activePopover) closeCitPopover(); }, { passive: true });

  // Botón flotante de retorno rápido al inicio (solo flecha, compartido entre libro y visor)
  function initScrollTopButton() {
    if (document.getElementById('citScrollTopBtn')) return;
    const btn = document.createElement('button');
    btn.id = 'citScrollTopBtn';
    btn.type = 'button';
    btn.className = 'btn-scroll-top no-print';
    btn.setAttribute('aria-label', 'Volver arriba');
    btn.setAttribute('title', 'Volver arriba');
    btn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5"/><path d="M5 12l7-7 7 7"/></svg>';
    btn.addEventListener('click', () => {
      const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    });
    document.body.appendChild(btn);
    const sync = () => {
      btn.classList.toggle('is-visible', window.scrollY > 360);
      const foot = document.querySelector('footer.ide-footer');
      if (foot) {
        const overlap = window.innerHeight - foot.getBoundingClientRect().top;
        btn.style.bottom = overlap > 0 ? `${Math.round(overlap + 14)}px` : '';
      }
    };
    window.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('resize', sync, { passive: true });
    sync();
    attachPlotToolbars();
    setTimeout(attachPlotToolbars, 1200);
  }

  window.cerrarMonoHeroMenu = function () {
    const pop = document.getElementById('monoHeroMenu');
    const btn = document.getElementById('btnMonoHeroMenu');
    if (pop) pop.classList.remove('is-open');
    if (btn) btn.setAttribute('aria-expanded', 'false');
  };
  window.toggleMonoHeroMenu = function (ev) {
    if (ev) ev.stopPropagation();
    const pop = document.getElementById('monoHeroMenu');
    const btn = document.getElementById('btnMonoHeroMenu');
    if (!pop) return;
    const on = pop.classList.toggle('is-open');
    if (btn) btn.setAttribute('aria-expanded', on ? 'true' : 'false');
  };
  document.addEventListener('click', () => window.cerrarMonoHeroMenu());
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') window.cerrarMonoHeroMenu(); });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initScrollTopButton);
  else initScrollTopButton();
})();
