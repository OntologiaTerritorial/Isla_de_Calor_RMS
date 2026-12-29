/* Gráficos interactivos ENOS/SAM/PDO, FFT cruzada, COI Wavelet, NOAA CPC estacional y tablas IPCC */
(function () {
  'use strict';
  const E = window.CIT_ENOS_IPCC;
  if (!E) return;
  const P = window.CIT_PAL || {
    abyss: '#07111e', navy: '#003865', steel: '#3b6e9c', ink: '#0b172a',
    muted: '#475569', heat: '#b8332a', heatDeep: '#7f1d1d', amber: '#b45309', cool: '#0e7490',
  };
  const pLayout = (l) => (window.applyCitPlotLayout ? window.applyCitPlotLayout(l) : l);
  const fEs = (v, d = 1) => (v == null || !isFinite(Number(v))) ? '—' : Number(v).toFixed(d).replace('.', ',').replace(/-/g, '−');
  const fIntEs = (v) => (v == null || !isFinite(Number(v))) ? '—' : Math.round(Number(v)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.').replace(/-/g, '−');
  const sgEs = (v, d = 2) => (v == null || !isFinite(Number(v))) ? '—' : `${Number(v) >= 0 ? '+' : '−'}${Math.abs(Number(v)).toFixed(d).replace('.', ',')}`;
  const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const ready = {};

  const oniUlt = (E.serie_mensual && Array.isArray(E.serie_mensual.oni))
    ? [...E.serie_mensual.oni].reverse().find(v => v != null && isFinite(Number(v)))
    : null;
  const oniUltLbl = oniUlt != null ? `${sgEs(oniUlt, 2)} °C` : '+2,73 °C';

  const PACIFICO_ZONAS = {
    oni: {
      kicker: '1 · Caja Niño 3.4 → Índice ONI',
      metric: `ONI vigente: ${oniUltLbl} · γ² con Santiago = 0,353 (Niño 3.4: 0,359)`,
      title: 'Termómetro oficial del Pacífico ecuatorial central (5°N–5°S · 170°W–120°W)',
      desc: 'El índice ONI promedia tres meses móviles de la anomalía de temperatura superficial del mar (ERSSTv5) en esta caja. Valores sostenidos ≥ +0,5 °C definen El Niño y ≤ −0,5 °C definen La Niña. En Santiago, el ONI de invierno austral (JJA) es el único índice que supera la corrección FDR frente a noches cálidas anuales TN90p (ρ = +0,488; q = 0,0032), pero no controla por sí solo la brecha urbano–rural SUHI de verano.',
    },
    roni: {
      kicker: '2 · Banda tropical 20°N–20°S → Índice RONI (ONI relativo)',
      metric: 'γ² con Santiago = 0,342 · Base del pronóstico oficial NOAA (Cap. 7.3)',
      title: 'Por qué RONI complementa a ONI en un océano tropical en calentamiento',
      desc: 'Como todo el océano tropical (20°N–20°S) se ha calentado en las últimas décadas, un umbral fijo respecto a 1991–2020 hace que ONI clasifique eventos El Niño más intensos y La Niña más suaves. RONI resta la anomalía media contemporánea de toda esa franja tropical (RONI = Niño 3.4 − trópico 20°N–20°S) para aislar el contraste propio de ENOS. Por eso la pluma estacional oficial de NOAA se reporta en RONI.',
    },
    nino12: {
      kicker: '3 · Caja costera Niño 1+2 (0°–10°S · 90°W–80°W)',
      metric: 'γ² con Quinta Normal = 0,207 (menor que el Pacífico central)',
      title: 'Calentamiento pegado a la costa de Ecuador y Perú',
      desc: 'Registra pulsos cálidos costeros muy visibles en Ecuador y norte de Perú, pero su coherencia espectral directa con la temperatura del aire en la cuenca interior de Santiago (γ² = 0,207) es claramente menor que la de Niño 3.4, ONI o SOI (0,35–0,37), que comandan la circulación atmosférica de gran escala sobre Chile central.',
    },
    soi: {
      kicker: '4 · Índice de Oscilación del Sur (SOI · presión Tahití − Darwin)',
      metric: 'Máxima coherencia espectral con Santiago: γ² = 0,365 (24–84 meses)',
      title: 'La cara atmosférica de ENOS: fuerza de los vientos alisios del Pacífico Sur',
      desc: 'Mientras ONI y RONI miden temperatura del mar, el SOI mide la diferencia de presión atmosférica entre Tahití y Darwin (Australia). Valores negativos acompañan alisios debilitados y El Niño; valores positivos acompañan alisios reforzados y La Niña. Al capturar directamente la circulación del aire, logra la coherencia espectral más alta con Quinta Normal en la banda de 24 a 84 meses.',
    },
    pdo: {
      kicker: '5 · Oscilación Decadal del Pacífico (PDO · > 20°N)',
      metric: 'Ciclos lentos de 20–30 años · γ² en banda ENOS = 0,170',
      title: 'Modulador lento del Pacífico Norte sobre la señal de varias décadas',
      desc: 'A diferencia de ENOS (2 a 7 años), la PDO cambia de fase cada dos o tres décadas en el Pacífico Norte. En Santiago actúa como un telón de fondo de baja frecuencia que puede reforzar o atenuar fases secas prolongadas, pero explica poca varianza directa en la banda interanual de 24 a 84 meses.',
    },
    sam: {
      kicker: '6 · Modo Anular del Sur / Oscilación Antártica (SAM / AAO · 40°S–65°S)',
      metric: 'Serie oficial 1979–2026 · γ² = 0,233 · Vinculado a la megasequía',
      title: 'El cinturón de vientos australes que empuja los frentes hacia la Antártida',
      desc: 'Un índice SAM positivo indica presiones más bajas en la Antártida y más altas en latitudes medias, fortaleciendo el anticiclón del Pacífico Sur y desplazando las lluvias lejos de Chile central. Su tendencia positiva reciente contribuyó a sostener la megasequía post-2010 que resecó el entorno rural y redujo en −19,1 % los oasis frescos de la cuenca.',
    },
    santiago: {
      kicker: '7 · Santiago (33,4°S · 70,6°W) · Aterrizaje real de la señal oceánica',
      metric: 'Sí: TN90p noches cálidas (ρ = +0,488) · No: brecha SUHI verano (q ≥ 0,55)',
      title: 'Qué sincroniza el Pacífico en la cuenca y dónde domina la ciudad local',
      desc: 'Las ondas atmosféricas del Pacífico y el cinturón austral mueven el piso climático regional: en años con ONI invernal cálido aumentan las noches cálidas (TN90p) y bajo SAM positivo se prolonga la sequía. Sin embargo, la brecha ciudad–campo (SUHI) y las olas puntuales de 3 a 5 días dependen del tejido impermeable, la pérdida de vegetación y las dorsales sinópticas locales (Capítulos 5 y 7).',
    },
  };

  window.selectPacificoZona = function (zoneKey) {
    const info = PACIFICO_ZONAS[zoneKey] || PACIFICO_ZONAS.oni;
    const svg = document.getElementById('svgPacificoEnos');
    if (svg) {
      svg.querySelectorAll('.pac-zone').forEach(g => g.classList.toggle('is-active', g.getAttribute('data-pac-zone') === zoneKey));
    }
    const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    setTxt('pacDetailKicker', info.kicker);
    setTxt('pacDetailMetric', info.metric);
    setTxt('pacDetailTitle', info.title);
    setTxt('pacDetailDesc', info.desc);
  };

  window.setPacificoModo = function (mode, btn) {
    if (btn && btn.parentNode) {
      btn.parentNode.querySelectorAll('.mode-btn').forEach(b => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
    }
    const lNino = document.getElementById('pacLayerNino');
    const lNina = document.getElementById('pacLayerNina');
    const lRoni = document.getElementById('pacLayerRoni');
    const lblNino = document.getElementById('pacNinoLbl');
    const boxOni = document.getElementById('pacBoxOniRect');
    const arr = document.getElementById('pacArrowEnos');
    if (lNino) lNino.setAttribute('opacity', mode === 'nino' ? '1' : (mode === 'roni' ? '0.32' : '0'));
    if (lblNino) lblNino.setAttribute('opacity', mode === 'nino' ? '1' : '0');
    if (lNina) lNina.setAttribute('opacity', mode === 'nina' ? '1' : '0');
    if (lRoni) lRoni.setAttribute('opacity', mode === 'roni' ? '1' : '0');
    if (boxOni) {
      boxOni.setAttribute('fill', mode === 'nina' ? 'rgba(2,132,199,0.34)' : 'rgba(220,38,38,0.28)');
      boxOni.setAttribute('stroke', mode === 'nina' ? '#7dd3fc' : '#fca5a5');
    }
    if (arr) {
      arr.setAttribute('stroke', mode === 'nina' ? '#38bdf8' : '#fb923c');
      arr.setAttribute('marker-end', mode === 'nina' ? 'url(#arrCool)' : 'url(#arrHeat)');
    }
    if (mode === 'roni') window.selectPacificoZona('roni');
    else if (mode === 'nina') {
      window.selectPacificoZona('oni');
      const d = document.getElementById('pacDetailDesc');
      if (d) d.textContent = 'Bajo La Niña (anomalía ≤ −0,5 °C en Niño 3.4), los alisios se refuerzan y afloran aguas más frías en el Pacífico ecuatorial central y oriental. En Santiago la mediana histórica de noches cálidas TN90p baja a 7,1 % (frente a 9,1 % en El Niño), pero la brecha superficial urbano–rural SUHI permanece alta (+5,80 °C) porque la superficie construida sigue acumulando calor.';
    } else {
      window.selectPacificoZona('oni');
    }
  };

  window.setOscSerie = function (mode, btn) {
    if (btn && btn.parentNode) {
      btn.parentNode.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    }
    const el = document.getElementById('chartOscilaciones1950');
    if (!el || typeof Plotly === 'undefined' || !E.serie_mensual) return;
    const S = E.serie_mensual;
    const x = S.fechas;
    let traces = [];
    let yTitle = 'Anomalía (°C)';
    let shapes = [{ type: 'line', x0: x[0], x1: x[x.length - 1], y0: 0, y1: 0, line: { color: '#94a3b8', width: 1, dash: 'dash' } }];
    if (mode === 'oni_roni') {
      traces = [
        { x, y: S.oni, name: 'ONI (ERSSTv5)', type: 'scatter', mode: 'lines', line: { color: P.heat, width: 1.9 } },
        { x, y: S.roni, name: 'RONI (sin tendencia tropical)', type: 'scatter', mode: 'lines', line: { color: P.navy, width: 1.8 } },
      ];
      shapes.push(
        { type: 'line', x0: x[0], x1: x[x.length - 1], y0: 0.5, y1: 0.5, line: { color: P.heat, width: 0.9, dash: 'dot' } },
        { type: 'line', x0: x[0], x1: x[x.length - 1], y0: -0.5, y1: -0.5, line: { color: P.cool, width: 0.9, dash: 'dot' } }
      );
    } else if (mode === 'ninos') {
      traces = [
        { x, y: S.nino34, name: 'Niño 3.4 (Pacífico central)', type: 'scatter', mode: 'lines', line: { color: P.heat, width: 1.9 } },
        { x, y: S.nino12, name: 'Niño 1+2 (Pacífico costero)', type: 'scatter', mode: 'lines', line: { color: P.amber, width: 1.5 } },
      ];
    } else if (mode === 'soi') {
      traces = [{ x, y: S.soi, name: 'SOI estandarizado', type: 'bar', marker: { color: S.soi.map(v => (v != null && v < 0 ? P.heat : P.steel)) } }];
      yTitle = 'Índice estandarizado (σ)';
    } else if (mode === 'sam') {
      traces = [{ x, y: S.sam, name: 'SAM / AAO (1979–2026)', type: 'scatter', mode: 'lines', line: { color: P.cool, width: 1.6 }, fill: 'tozeroy', fillcolor: 'rgba(14,116,144,0.12)' }];
      yTitle = 'Índice SAM / AAO';
    } else if (mode === 'pdo') {
      traces = [{ x, y: S.pdo, name: 'PDO (ERSSTv5)', type: 'scatter', mode: 'lines', line: { color: P.navy, width: 1.8 }, fill: 'tozeroy', fillcolor: 'rgba(0,56,101,0.10)' }];
      yTitle = 'Índice PDO';
    }
    Plotly.react(el, traces, pLayout({
      margin: { t: 46, r: 16, b: 36, l: 50 },
      yaxis: { title: yTitle },
      xaxis: { title: 'Año (1950–2026)' },
      shapes,
      legend: { orientation: 'h', y: 1.04, yanchor: 'bottom', x: 0, font: { size: 9.2 } },
    }), { responsive: true, displayModeBar: false });
  };

  function renderSec3Enos() {
    if (ready.sec3 || typeof Plotly === 'undefined') return;
    const el1 = document.getElementById('chartOscilaciones1950');
    if (!el1) return;
    ready.sec3 = true;
    window.setOscSerie('oni_roni');

    const elFft = document.getElementById('chartFftOscilaciones');
    if (elFft && E.espectros_fft) {
      const specs = [
        ['oni_anom_c', 'ONI', P.heat],
        ['roni_anom_c', 'RONI', P.navy],
        ['nino12_anom_c', 'Niño 1+2', P.amber],
        ['soi_std', 'SOI', P.cool],
        ['pdo_ersst5', 'PDO', '#64748b'],
      ];
      const trs = specs.filter(([k]) => E.espectros_fft[k]).map(([k, lbl, col]) => {
        const arr = E.espectros_fft[k].espectro || [];
        return { x: arr.map(r => r.periodo_m), y: arr.map(r => r.pot_rel), name: lbl, type: 'scatter', mode: 'lines', line: { color: col, width: 1.8 } };
      });
      Plotly.newPlot(elFft, trs, pLayout({
        margin: { t: 62, r: 12, b: 44, l: 48 },
        xaxis: { title: 'Período (meses, log)', type: 'log', tickmode: 'array', tickvals: [6, 12, 24, 36, 60, 84, 120, 180], ticktext: ['6', '12', '24', '36', '60', '84', '120', '180'] },
        yaxis: { title: 'Potencia relativa', range: [0, 1.18], tickvals: [0, 0.2, 0.4, 0.6, 0.8, 1.0] },
        shapes: [{ type: 'rect', x0: 24, x1: 84, y0: 0, y1: 1, yref: 'paper', fillcolor: 'rgba(184,51,42,0.08)', line: { width: 0 } }],
        annotations: [{ x: Math.log10(45), y: 1.03, yref: 'y', yanchor: 'bottom', text: 'Banda ENOS (24–84 m)', showarrow: false, bgcolor: 'rgba(255,255,255,0.85)', font: { size: 8.8, color: P.heatDeep } }],
        legend: { orientation: 'h', y: 1.06, yanchor: 'bottom', x: 0, font: { size: 8.8 } },
      }), { responsive: true, displayModeBar: false });
    }

    const elCoh = document.getElementById('chartCoherenciaEnosQn');
    if (elCoh && E.coherencia_fft_vs_qn) {
      const lblMap = {
        soi_std: 'SOI', nino34_anom_c: 'Niño 3.4', oni_anom_c: 'ONI',
        roni_anom_c: 'RONI', sam_aao: 'SAM / AAO', nino12_anom_c: 'Niño 1+2', pdo_ersst5: 'PDO',
      };
      const items = Object.entries(E.coherencia_fft_vs_qn)
        .filter(([, v]) => v && v.coherencia2_banda_24_84m != null)
        .sort((a, b) => a[1].coherencia2_banda_24_84m - b[1].coherencia2_banda_24_84m);
      Plotly.newPlot(elCoh, [{
        y: items.map(([k]) => lblMap[k] || k),
        x: items.map(([, v]) => v.coherencia2_banda_24_84m),
        type: 'bar', orientation: 'h',
        marker: { color: items.map(([, v]) => v.coherencia2_banda_24_84m >= 0.30 ? P.heat : P.steel) },
        hovertemplate: '<b>%{y}</b><br>Coherencia² (24–84 m): %{x:.3f}<extra></extra>',
      }], pLayout({
        margin: { t: 24, r: 20, b: 42, l: 82 },
        xaxis: { title: 'Coherencia espectral media γ² (24–84 m)', range: [0, 0.45] },
      }), { responsive: true, displayModeBar: false });
    }
    if (window.citAttachPlotToolbars) setTimeout(window.citAttachPlotToolbars, 80);
  }

  function renderTablaFasesOni() {
    if (ready.tblOni) return;
    const tb = document.getElementById('tblFasesOniBody');
    if (!tb || !Array.isArray(E.fases_oni_djf)) return;
    ready.tblOni = true;
    tb.innerHTML = E.fases_oni_djf.map(r => `<tr>
      <td><strong>${esc(r.fase)}</strong></td>
      <td class="mono">${r.n_veranos_dcc}</td>
      <td class="mono">${fEs(r.dias_hw_djf_med, 1)}</td>
      <td class="mono">${fEs(r.tst_urb_med_c, 2)}</td>
      <td class="mono">${sgEs(r.suhi_irr_med_c, 2)}</td>
      <td class="mono">${fIntEs(r.oasis_ha_med)}</td>
      <td class="mono">${fEs(r.tn90p_med, 1)}</td>
    </tr>`).join('');
  }

  function renderSec5Enos() {
    renderTablaFasesOni();
    if (ready.sec5 || typeof Plotly === 'undefined') return;
    const el = document.getElementById('chartOniVsTn90p');
    if (!el) return;
    ready.sec5 = true;
    const A = E.serie_anual_acoplada;
    if (A) {
      const idxOk = A.anio.map((yr, i) => (A.oni_jja[i] != null && A.tn90p[i] != null ? i : -1)).filter(i => i >= 0);
      Plotly.newPlot(el, [
        { x: idxOk.map(i => A.anio[i]), y: idxOk.map(i => A.tn90p[i]), name: 'TN90p noches cálidas (%)', type: 'scatter', mode: 'lines+markers', line: { color: P.heat, width: 2.2 }, marker: { size: 4 } },
        { x: idxOk.map(i => A.anio[i]), y: idxOk.map(i => A.oni_jja[i]), name: 'ONI JJA (°C)', type: 'bar', yaxis: 'y2', marker: { color: idxOk.map(i => A.oni_jja[i] >= 0 ? 'rgba(180,83,9,0.45)' : 'rgba(14,116,144,0.45)') } },
      ], pLayout({
        margin: { t: 50, r: 44, b: 38, l: 46 },
        yaxis: { title: 'TN90p (%)' },
        yaxis2: { title: 'ONI JJA (°C)', overlaying: 'y', side: 'right', showgrid: false, range: [-2.5, 2.5] },
        legend: { orientation: 'h', y: 1.04, yanchor: 'bottom', x: 0, font: { size: 9 } },
      }), { responsive: true, displayModeBar: false });
    }
    if (window.citAttachPlotToolbars) setTimeout(window.citAttachPlotToolbars, 80);
  }

  function renderSec7Ipcc() {
    if (ready.sec7) return;
    const tbS = document.getElementById('tblSensibilidadIpmtBody');
    const tbA = document.getElementById('tblAguaE3Body');
    if (!tbS && !tbA) return;
    ready.sec7 = true;
    if (tbS && Array.isArray(E.ipcc_sensibilidad_ipmt)) {
      tbS.innerHTML = E.ipcc_sensibilidad_ipmt.map(r => `<tr>
        <td>${esc(r.escenario)}</td>
        <td class="mono"><strong>${fEs(r.rho_spearman_vs_base, 3)}</strong></td>
        <td class="mono">${r.solapamiento_top15}/15 (${fEs(r.pct_top15_estable, 1)} %)</td>
      </tr>`).join('');
    }
    if (tbA && Array.isArray(E.ipcc_agua_e3)) {
      tbA.innerHTML = E.ipcc_agua_e3.map(r => `<tr>
        <td><strong>${esc(r.tipologia)}</strong></td>
        <td class="mono">${esc(r.tasa_m3_ha_anio)}</td>
        <td class="mono"><strong>${fEs(r.hm3_anio_bajo, 1)}–${fEs(r.hm3_anio_alto, 1)}</strong></td>
      </tr>`).join('');
    }
  }

  function renderSec8Enos() {
    if (ready.sec8 || typeof Plotly === 'undefined') return;
    const elP = document.getElementById('chartNoaaEnsoProbs');
    const elR = document.getElementById('chartNoaaRoniPlume');
    if (!elP && !elR) return;
    ready.sec8 = true;
    const pr = E.pronostico_estacional_noaa || {};
    const rows = pr.probabilidades_trimestrales || [];
    if (elP && rows.length) {
      const xs = rows.map(r => r.trimestre);
      Plotly.newPlot(elP, [
        { x: xs, y: rows.map(r => r.el_nino_pct), name: 'El Niño (%)', type: 'bar', marker: { color: P.heat } },
        { x: xs, y: rows.map(r => r.neutro_pct), name: 'Neutro (%)', type: 'bar', marker: { color: '#94a3b8' } },
        { x: xs, y: rows.map(r => r.la_nina_pct), name: 'La Niña (%)', type: 'bar', marker: { color: P.cool } },
      ], pLayout({
        barmode: 'stack', margin: { t: 48, r: 12, b: 36, l: 44 },
        yaxis: { title: 'Probabilidad (%)', range: [0, 102] },
        legend: { orientation: 'h', y: 1.04, yanchor: 'bottom', x: 0, font: { size: 9 } },
      }), { responsive: true, displayModeBar: false });
    }
    const pl = pr.percentiles_roni || [];
    if (elR && pl.length) {
      const xs = pl.map(r => r.trimestre);
      const xBand = xs.concat(xs.slice().reverse());
      const yBand = pl.map(r => r.p95).concat(pl.map(r => r.p05).reverse());
      Plotly.newPlot(elR, [
        { x: xBand, y: yBand, fill: 'toself', fillcolor: 'rgba(184,51,42,0.14)', line: { color: 'transparent' }, name: 'Banda p05–p95', hoverinfo: 'skip' },
        { x: xs, y: pl.map(r => r.p50), name: 'Mediana RONI (p50)', type: 'scatter', mode: 'lines+markers', line: { color: P.heatDeep, width: 2.6 }, marker: { size: 6 } },
      ], pLayout({
        margin: { t: 48, r: 12, b: 36, l: 46 },
        yaxis: { title: 'RONI proyectado (°C)' },
        shapes: [
          { type: 'line', x0: xs[0], x1: xs[xs.length - 1], y0: 0.5, y1: 0.5, line: { color: P.heat, width: 1.1, dash: 'dash' } },
          { type: 'line', x0: xs[0], x1: xs[xs.length - 1], y0: -0.5, y1: -0.5, line: { color: P.cool, width: 1.1, dash: 'dash' } },
          { type: 'line', x0: xs[0], x1: xs[xs.length - 1], y0: 0, y1: 0, line: { color: '#94a3b8', width: 0.9, dash: 'dot' } },
        ],
        legend: { orientation: 'h', y: 1.04, yanchor: 'bottom', x: 0, font: { size: 9 } },
      }), { responsive: true, displayModeBar: false });
    }
    if (window.citAttachPlotToolbars) setTimeout(window.citAttachPlotToolbars, 80);
  }

  window.renderEnosIpccForCap = function (capId) {
    if (capId === 'sec4') { renderSec3Enos(); renderSec5Enos(); }
    else if (capId === 'sec6') renderSec7Ipcc();
    else if (capId === 'sec7') renderSec8Enos();
    else if (capId === 'all') { renderSec3Enos(); renderSec5Enos(); renderSec7Ipcc(); renderSec8Enos(); }
  };

  document.addEventListener('DOMContentLoaded', () => {
    renderTablaFasesOni();
    renderSec7Ipcc();
    if (window.attachExcelExportBars) window.attachExcelExportBars();
    // Observar activación de capítulos y modo completo
    const origIr = window.irACapitulo;
    if (typeof origIr === 'function' && !origIr._enosWrapped) {
      const wrapped = function (capId, s, t, p) {
        origIr(capId, s, t, p);
        setTimeout(() => window.renderEnosIpccForCap(capId), 140);
      };
      wrapped._enosWrapped = true;
      window.irACapitulo = wrapped;
    }
    const origMode = window.setViewMode;
    if (typeof origMode === 'function' && !origMode._enosWrapped) {
      const wrappedM = function (mode) {
        origMode(mode);
        if (mode === 'full') setTimeout(() => window.renderEnosIpccForCap('all'), 180);
      };
      wrappedM._enosWrapped = true;
      window.setViewMode = wrappedM;
    }
    // Render inicial si la URL abre directo por query (?cap=sec4) o por hash (#sec4)
    try {
      const qCap = new URLSearchParams(window.location.search).get('cap');
      const hCap = window.location.hash ? window.location.hash.replace('#', '') : '';
      const initC = qCap || (/^sec[0-9]$/.test(hCap) ? hCap : '');
      if (initC) setTimeout(() => window.renderEnosIpccForCap(initC), 260);
    } catch (_) {}
    // Redimensionado fluido Plotly al cambiar tamaño de ventana (desktop ↔ móvil sin recargar)
    let rszTimer = null;
    window.addEventListener('resize', () => {
      clearTimeout(rszTimer);
      rszTimer = setTimeout(() => {
        if (typeof Plotly === 'undefined') return;
        ['chartOscilaciones1950', 'chartFftOscilaciones', 'chartCoherenciaEnosQn', 'chartOniVsTn90p', 'chartNoaaEnsoProbs', 'chartNoaaRoniPlume', 'chartWaveletMorlet']
          .forEach(id => {
            const el = document.getElementById(id);
            if (el && el.offsetParent !== null && el.data) {
              try { Plotly.Plots.resize(el); } catch (_) {}
            }
          });
      }, 160);
    });
  });
})();
