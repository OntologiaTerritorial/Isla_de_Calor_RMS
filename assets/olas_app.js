/* Interactividad guiada de la pestaña Olas de calor · DMC × Isla de Calor (olas.html) */
(function () {
  'use strict';

  const O = window.CIT_OLAS_DATA || {};
  const D = window.CIT_ICU_DATA || {};
  const P = {
    crimson: '#8a2c1c', heat: '#b8332a', amber: '#d97706', ember: '#ea580c',
    cool: '#0e7490', steel: '#3b6e9c', navy: '#003865', slate: '#64748b',
    ink: '#0b172a', grid: '#e2e8f0',
  };

  let toastTimer = null;
  window.showToast = function (msg) {
    const el = document.getElementById('citToast');
    if (!el) return;
    el.textContent = String(msg || '');
    el.style.display = 'block';
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.style.display = 'none'; }, 3200);
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  }
  function normTxt(s) {
    return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }
  function fmtN(v, dec) {
    if (v == null || !isFinite(v)) return 's/d';
    const f = Math.pow(10, dec);
    const rounded = Math.round((Math.abs(v) + 1e-12) * f) / f;
    const parts = rounded.toFixed(dec).split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return (v < 0 && rounded > 0 ? '−' : '') + parts.join(',');
  }
  function fmtSgn(v, dec) {
    if (v == null || !isFinite(v)) return 's/d';
    const f = Math.pow(10, dec);
    const rounded = Math.round((Math.abs(v) + 1e-12) * f) / f;
    if (rounded === 0) return fmtN(0, dec);
    return (v > 0 ? '+' : '−') + fmtN(rounded, dec);
  }
  function titleEs(s) {
    const minus = new Set(['de', 'del', 'la', 'las', 'el', 'los', 'y']);
    return String(s || '').trim().toLowerCase().split(/\s+/).map((w, i) => (i > 0 && minus.has(w)) ? w : (w.charAt(0).toUpperCase() + w.slice(1))).join(' ');
  }
  function fmtRangoCorto(iniIso, finIso) {
    const meses = ['ene.', 'feb.', 'mar.', 'abr.', 'may.', 'jun.', 'jul.', 'ago.', 'sep.', 'oct.', 'nov.', 'dic.'];
    const p1 = String(iniIso || '').split('-').map(Number);
    const p2 = String(finIso || '').split('-').map(Number);
    if (p1.length !== 3 || p2.length !== 3) return `${iniIso || ''} → ${finIso || ''}`;
    const [y1, m1, d1] = p1;
    const [y2, m2, d2] = p2;
    if (y1 === y2 && m1 === m2) return `${d1}–${d2} ${meses[m1 - 1]} ${y1}`;
    if (y1 === y2) return `${d1} ${meses[m1 - 1]} – ${d2} ${meses[m2 - 1]} ${y1}`;
    return `${d1} ${meses[m1 - 1]} ${y1} – ${d2} ${meses[m2 - 1]} ${y2}`;
  }
  function pLayout(extra) {
    const base = {
      separators: ',.',
      paper_bgcolor: '#ffffff', plot_bgcolor: '#ffffff',
      font: { family: 'Roboto, sans-serif', size: 11.5, color: P.ink },
      margin: { t: 54, r: 22, b: 46, l: 56 },
      xaxis: { gridcolor: P.grid, zeroline: false },
      yaxis: { gridcolor: P.grid, zeroline: true, zerolinecolor: '#cbd5e1' },
      hovermode: 'x unified',
      legend: { orientation: 'h', y: 1.03, yanchor: 'bottom', x: 0, font: { size: 10.2 } },
    };
    const merged = Object.assign(base, extra || {});
    return window.applyCitPlotLayout ? window.applyCitPlotLayout(merged) : merged;
  }

  const IND_META = {
    oc: {
      label: 'Olas de calor oficiales DMC (casos/año)',
      unit: 'casos/año',
      kicker: 'Lectura del indicador seleccionado · OC (casos/año)',
      interp: 'En la cuenca interior, las olas de calor oficiales casi se cuadruplicaron desde 2010: Quinta Normal pasó de <strong>0,85 a 3,69 casos/año (4,32×)</strong>, Tobalaba subió 3,95× y Pudahuel 3,84×, con máximos en 2020 (10 y 11 eventos) y 2023 (8 y 9). En contraste, el control litoral de Santo Domingo apenas varió (0,77 a 0,94; 1,22×), confirmando que el salto extremo se concentra en el interior continental.',
    },
    tx90p: {
      label: 'Días cálidos TX90p (% días > P90)',
      unit: '%',
      kicker: 'Lectura del indicador seleccionado · TX90p (% días cálidos)',
      interp: 'El porcentaje anual de tardes sobre el percentil 90 más que se duplicó dentro de Santiago tras 2010: Quinta Normal subió de <strong>7,43 % a 17,04 % (2,29×)</strong>, Pudahuel de 7,42 % a 16,89 % (máximo de 26,5 % en 2020) y Tobalaba de 7,66 % a 16,19 %. La costa en Santo Domingo registró un cambio acotado (9,30 % a 11,36 %; 1,22×) gracias a la amortiguación marina.',
    },
    tn90p: {
      label: 'Noches cálidas TN90p (% noches > P90)',
      unit: '%',
      kicker: 'Lectura del indicador seleccionado · TN90p (% noches cálidas)',
      interp: 'Las noches cálidas crecieron con fuerza en la periferia urbana, la cordillera y el litoral: Tobalaba duplicó su frecuencia (<strong>7,69 % a 15,32 %</strong>, con 31,2 % en 2023), Pudahuel subió a 13,76 % y El Yeso a 15,01 %. En Quinta Normal el salto ocurrió antes (quiebre en 1977) y se estabilizó luego en torno a 9,60 % por el efecto amortiguador del parque arbolado donde se ubica el instrumental.',
    },
    wsdi: {
      label: 'Período cálido WSDI (días en rachas ≥ 6 d)',
      unit: 'días',
      kicker: 'Lectura del indicador seleccionado · WSDI (rachas ≥ 6 días)',
      interp: 'Antes de 2010, las rachas prolongadas de al menos seis días consecutivos sobre P90 eran casi inexistentes en Santiago (0,24 a 0,37 días/año). Entre 2010 y 2025 saltaron a <strong>5,25 días/año en Quinta Normal (19,8×)</strong>, 4,69 en Pudahuel (19,1×) y 4,38 en Tobalaba (11,9×), con picos de 15 a 16 días en 2015 y 2023. En Santo Domingo la serie no presenta tendencia significativa (<em>p</em> = 0,446).',
    },
    su30: {
      label: 'Días de verano > 30 °C (SU30)',
      unit: 'días',
      kicker: 'Lectura del indicador seleccionado · SU30 (días > 30 °C)',
      interp: 'Las tardes que superan 30 °C aumentaron a un ritmo de <strong>+7,1 a +7,5 días por década</strong> en la cuenca: Quinta Normal pasó de 49,0 a 76,1 días/año (94 días en 2024), Pudahuel de 45,9 a 75,8 (102 días en 2024) y Tobalaba de 39,2 a 63,8. El Yeso (2.486 m) y Santo Domingo permanecen casi en cero por altitud y brisa oceánica.',
    },
    dtr: {
      label: 'Rango térmico diario DTR (°C)',
      unit: '°C',
      kicker: 'Lectura del indicador seleccionado · DTR (amplitud diaria)',
      interp: 'La brecha entre máxima y mínima diaria creció en Quinta Normal (<strong>14,08 a 15,34 °C</strong>, <em>p</em> = 0,00006, quiebre en 2007) porque las tardes se calentaron más rápido bajo el aire seco de la megasequía. En Tobalaba el rango se mantuvo estable (~14,2 °C) al subir tardes y noches en paralelo, mientras Santo Domingo y El Yeso muestran una leve compresión por mayor alza nocturna.',
    },
  };

  window.renderOlasDmcSerie = function (idxKey) {
    if (typeof Plotly === 'undefined' || !O.series_oficiales_dmc_1961_2025) return;
    const key = idxKey || (document.getElementById('selOlasDmcIdx') || {}).value || 'oc';
    const meta = IND_META[key] || IND_META.oc;
    const S = O.series_oficiales_dmc_1961_2025;
    const order = [
      ['330020', 'Quinta Normal', P.heat, 2.7, 'solid'],
      ['330019', 'Tobalaba', P.amber, 2.2, 'solid'],
      ['330021', 'Pudahuel', P.steel, 2.0, 'solid'],
      ['330149', 'El Yeso (Cordillera)', '#64748b', 1.7, 'dot'],
      ['330030', 'Santo Domingo (Litoral)', P.cool, 2.0, 'dash'],
    ];
    const allY = order.filter(([c]) => S[c]).flatMap(([c]) => (S[c][key] || []).filter(v => v != null && isFinite(v)));
    const yMax = allY.length ? Math.max(...allY) : 10;
    const yMin = allY.length ? Math.min(...allY) : 0;
    const traces = order.filter(([c]) => S[c]).map(([c, lbl, col, w, dsh]) => ({
      x: S[c].anios, y: S[c][key], name: lbl, type: 'scatter', mode: 'lines',
      line: { color: col, width: w, dash: dsh },
      hovertemplate: `<b>${lbl}</b>: %{y:.1f} ${meta.unit}<extra></extra>`,
    }));
    Plotly.newPlot('chartOlasDmcOficial', traces, pLayout({
      margin: { t: 54, r: 22, b: 44, l: 58 },
      xaxis: { title: 'Año calendario', gridcolor: P.grid, range: [1960.5, 2025.8] },
      yaxis: {
        title: meta.label, gridcolor: P.grid,
        range: key === 'dtr' ? [Math.max(0, yMin - 1), yMax + 1.8] : [0, yMax * 1.16],
      },
      legend: { orientation: 'h', y: 1.04, yanchor: 'bottom', x: 0, font: { size: 9.8 } },
      shapes: [
        { type: 'rect', x0: 2010, x1: 2025.5, y0: 0, y1: 1, yref: 'paper', fillcolor: 'rgba(217, 119, 6, 0.08)', line: { width: 0 }, layer: 'below' },
        { type: 'line', x0: 2010, x1: 2010, y0: 0, y1: 1, yref: 'paper', line: { color: '#b45309', width: 1.3, dash: 'dash' } },
      ],
      annotations: [
        { x: 2017.8, y: 0.99, yref: 'paper', text: 'Megasequía (2010–2025)', showarrow: false, xanchor: 'center', yanchor: 'top', bgcolor: 'rgba(255, 250, 245, 0.85)', borderpad: 2, font: { size: 9.8, color: '#9a3412' } },
      ],
    }), { responsive: true, displayModeBar: false });

    const box = document.getElementById('olasDmcInterp');
    if (box) {
      box.innerHTML = `<span class="olas-dyn-kicker">${meta.kicker}</span><p>${meta.interp}</p>`;
    }
  };

  function renderShiftingBaseline() {
    const rows = (O.q1 && O.q1.shifting_baseline_qn) || [];
    if (!rows.length) return;
    const bases = rows.map(r => r.base.replace('-', '–'));
    const yPrev = rows.map(r => r.olas_tx_anio_1961_2009);
    const yRec = rows.map(r => r.olas_tx_anio_2010_2025);
    Plotly.newPlot('chartOlasShiftingBase', [
      {
        x: bases, y: yPrev, name: '1961–2009 (período previo)', type: 'bar',
        marker: { color: P.cool },
        text: yPrev.map(v => fmtN(v, 2)), textposition: 'outside', cliponaxis: false,
        textfont: { size: 10.5, color: P.ink },
        hovertemplate: '<b>1961–2009</b> (base %{x}): %{y:.2f} olas/año<extra></extra>',
      },
      {
        x: bases, y: yRec, name: '2010–2025 (período reciente)', type: 'bar',
        marker: { color: P.heat },
        text: yRec.map(v => fmtN(v, 2)), textposition: 'outside', cliponaxis: false,
        textfont: { size: 10.5, color: P.crimson },
        hovertemplate: '<b>2010–2025</b> (base %{x}): %{y:.2f} olas/año<extra></extra>',
      },
    ], pLayout({
      barmode: 'group', hovermode: 'closest',
      margin: { t: 54, r: 18, b: 48, l: 56 },
      yaxis: { title: 'Olas diurnas promedio / año', gridcolor: P.grid, range: [0, 12.8] },
      xaxis: { title: 'Línea base climatológica (P90 armónico diario)' },
    }), { responsive: true, displayModeBar: false });

    const tb = document.getElementById('tblShiftingBaseBody');
    if (tb) {
      tb.innerHTML = rows.map(r => `<tr>
        <td><strong>${esc(r.base.replace('-', '–'))}</strong></td>
        <td class="num">${fmtN(r.p90_tx_verano_med_c, 2)} °C</td>
        <td class="num">${fmtN(r.olas_tx_anio_1961_2009, 2)}</td>
        <td class="num"><strong>${fmtN(r.olas_tx_anio_2010_2025, 2)}</strong></td>
        <td class="num">${fmtN(r.dias_hw_tx_anio_2010_2025, 1)} d</td>
        <td class="num">${fmtN(r.gd_tx_anio_2010_2025, 1)} °C·d</td>
      </tr>`).join('');
    }
  }

  function renderSinergiaCluhi() {
    const pr = (O.q2 && O.q2.pruebas_sinergia) || [];
    if (!pr.length) return;
    const vars = [
      'CLUHI madrugada (00–05 h, 520 m)',
      'CLUHI temperatura mínima (520 m)',
      'CLUHI media diaria (520 m)',
      'CLUHI máxima diaria (520 m)',
    ];
    const shortV = ['Madrugada<br>(00–05 h)', 'Mínima diaria<br>(Tmín)', 'Media diaria', 'Máxima diaria<br>(Tmáx)'];
    const shortLabelMap = {
      'CLUHI madrugada (00–05 h, 520 m)': 'Madrugada (00–05 h)',
      'CLUHI temperatura mínima (520 m)': 'Mínima diaria (Tmín)',
      'CLUHI media diaria (520 m)': 'Media diaria',
      'CLUHI máxima diaria (520 m)': 'Máxima diaria (Tmáx)',
    };
    const get = (v, c) => pr.find(r => r.variable === v && r.condicion.includes(c)) || {};
    const yBase = vars.map(v => get(v, 'HW_TX').med_basal_c);
    const yTx = vars.map(v => get(v, 'HW_TX').med_ola_c);
    const yTn = vars.map(v => get(v, 'HW_TN').med_ola_c);

    Plotly.newPlot('chartOlasSinergiaCluhi', [
      {
        x: shortV, y: yBase, name: 'Días sin ola (basal)', type: 'bar',
        marker: { color: P.cool },
        text: yBase.map(v => fmtSgn(v, 2)), textposition: 'outside', cliponaxis: false,
        textfont: { size: 9.8, color: P.ink },
        hovertemplate: '<b>Sin ola (basal)</b>: %{y:+.2f} °C<extra></extra>',
      },
      {
        x: shortV, y: yTx, name: 'Ola diurna (Tmáx ≥ P90)', type: 'bar',
        marker: { color: P.amber },
        text: yTx.map(v => fmtSgn(v, 2)), textposition: 'outside', cliponaxis: false,
        textfont: { size: 9.8, color: '#9a3412' },
        hovertemplate: '<b>Ola diurna</b>: %{y:+.2f} °C<extra></extra>',
      },
      {
        x: shortV, y: yTn, name: 'Ola nocturna (Tmín ≥ P90)', type: 'bar',
        marker: { color: P.heat },
        text: yTn.map(v => fmtSgn(v, 2)), textposition: 'outside', cliponaxis: false,
        textfont: { size: 9.8, color: P.crimson },
        hovertemplate: '<b>Ola nocturna</b>: %{y:+.2f} °C<extra></extra>',
      },
    ], pLayout({
      barmode: 'group', hovermode: 'closest',
      margin: { t: 54, r: 18, b: 54, l: 56 },
      yaxis: { title: 'CLUHI mediana urbano − rural (°C)', gridcolor: P.grid, range: [0, 4.75] },
    }), { responsive: true, displayModeBar: false });

    const tb = document.getElementById('tblSinergiaCluhiBody');
    if (tb) {
      const fmtCond = (c) => {
        if (String(c).includes('HW_TX')) return 'Ola diurna (≥ 3 tardes)';
        if (String(c).includes('HW_TN')) return 'Ola nocturna (≥ 3 madrugadas)';
        if (String(c).includes('TXdTNd')) return 'Ola compuesta día y noche (≥ 3 d)';
        return String(c || '');
      };
      const filas = pr.filter(r => !r.condicion.includes('TXdTNd') || r.variable.includes('madrugada') || r.variable.includes('mínima'));
      tb.innerHTML = filas.map(r => {
        const p = r.p_mann_whitney;
        const sig = p < 0.0001 ? '<strong>p &lt; 0,0001</strong>'
          : (p < 0.01 ? '<strong>p &lt; 0,01</strong>'
            : (p < 0.05 ? `<strong>p = ${fmtN(p, 3)}</strong>` : `p = ${fmtN(p, 3)}`));
        const lbl = shortLabelMap[r.variable] || r.variable.replace(' (520 m)', '');
        return `<tr>
          <td class="nowrap-cell"><strong>${esc(lbl)}</strong></td>
          <td class="nowrap-cell">${esc(fmtCond(r.condicion))}</td>
          <td class="num">${fmtN(r.n_ola, 0)}</td>
          <td class="num">${fmtSgn(r.med_basal_c, 2)} °C</td>
          <td class="num">${fmtSgn(r.med_ola_c, 2)} °C</td>
          <td class="num"><strong>${fmtSgn(r.delta_med_c, 2)} °C</strong></td>
          <td class="num">${fmtSgn(r.cliffs_delta, 2)}</td>
          <td class="num">${sig}</td>
        </tr>`;
      }).join('');
    }
  }

  const ARCH_META = {
    oasis_area_ha: {
      lbl: 'Oasis frescos / islas de frío (ha)',
      unit: 'ha',
      col: P.cool,
      kicker: 'Lectura de la variable seleccionada · Oasis frescos / islas de frío (ha)',
      note: 'Contracción directa bajo olas: r sin tendencia = −0,381 (p = 0,0181) frente a días en ola y −0,438 (p = 0,0059) frente a grados-día sobre P90.',
      interp: 'Cuando las barras ámbar repuntan en veranos secos y cálidos (como 2017, 2019, 2022 o 2026), la línea azul de oasis frescos cae hacia <strong>17.000–18.000 ha</strong>, frente a las 25.000–27.000 ha de fines de los ochenta. Incluso tras descontar la tendencia secular de 42 años, la contracción sigue siendo directa y significativa: <strong>r = −0,381 (p = 0,0181)</strong> frente a días en ola y <strong>r = −0,438 (p = 0,0059)</strong> frente a grados-día sobre P90.',
    },
    max4c_area_ha: {
      lbl: 'Polos extremos ≥ +4 °C (ha)',
      unit: 'ha',
      col: P.heat,
      kicker: 'Lectura de la variable seleccionada · Polos extremos ≥ +4 °C (ha)',
      note: 'Expansión directa bajo olas: r sin tendencia = +0,425 (p = 0,0078) frente a días en ola diurna (r = +0,375, p = 0,0202 vs. grados-día P90).',
      interp: 'Los focos superficiales que superan en al menos +4 °C la mediana urbana del Gran Santiago (ΔTST* intraurbana ≥ +4 °C) se expanden de forma inmediata en veranos con olas intensas: alcanzan <strong>7.553 ha en 2019</strong>, 7.237 ha en 2020, 7.257 ha en 2023 y 7.273 ha en 2026, frente a 4.564–4.910 ha en veranos sin olas como 2018 o 2021. Sin tendencia lineal, la relación con días en ola es robusta (<strong>r = +0,425, p = 0,0078</strong>).',
    },
    int_area_ha: {
      lbl: 'Núcleos internos críticos ≥ +2 °C (ha)',
      unit: 'ha',
      col: P.ember,
      kicker: 'Lectura de la variable seleccionada · Núcleos internos críticos ≥ +2 °C (ha)',
      note: 'Intensificación intraurbana bajo olas: r sin tendencia = +0,418 (p = 0,0089) frente a días en ola diurna (r = +0,357, p = 0,0280 vs. grados-día P90).',
      interp: 'Los núcleos internos miden cuánto espacio dentro de la propia mancha urbana supera en al menos +2 °C la mediana de la ciudad. En veranos con olas activas (2016: 17.664 ha; 2019: 15.806 ha; 2023: 15.888 ha; 2026: 16.189 ha) ese contraste interno se ensancha claramente frente a veranos más suaves (2018: 13.166 ha; 2021: 13.319 ha), con <strong>r = +0,418 (p = 0,0089)</strong> tras remover la tendencia de 42 años.',
    },
    tst520_noche_urb: {
      lbl: 'MODIS noche urbano (°C, 2000–2026)',
      unit: '°C',
      col: P.crimson,
      kicker: 'Lectura de la variable seleccionada · MODIS noche urbano (2000–2026)',
      note: 'Acoplamiento nocturno satelital (n = 24 veranos): r sin tendencia = +0,421 (p = 0,0406) con días en ola y +0,472 (p = 0,0198) con grados-día P90.',
      interp: 'La temperatura superficial nocturna de MODIS (serie combinada Terra ~22:30 h y Aqua ~01:30 h, 2000–2026) marca sus valores más altos en los veranos con mayor acumulación de olas diurnas: <strong>17,63 °C en 2020</strong>, 17,55 °C en 2017 y 17,35 °C en 2024, frente a ~16,0 °C en veranos sin olas como 2010 o 2021. Sin tendencia, responde aún más al calor acumulado (grados-día P90: <strong>r = +0,472, p = 0,0198</strong>), confirmando la persistencia nocturna en toda la mancha urbana.',
    },
  };

  window.renderOlasArchipielagos = function (metricKey) {
    const s = O.serie_42a || [];
    if (!s.length || typeof Plotly === 'undefined') return;
    const mk = metricKey || (document.getElementById('selOlasArchY') || {}).value || 'oasis_area_ha';
    const m = ARCH_META[mk] || ARCH_META.oasis_area_ha;
    const sub = mk === 'tst520_noche_urb' ? s.filter(r => r[mk] != null) : s;
    const hoverFmt = mk === 'tst520_noche_urb' ? '%{y:.2f} °C' : '%{y:,.0f} ha';

    Plotly.newPlot('chartOlasArch42a', [
      {
        x: sub.map(r => r.anio), y: sub.map(r => r.dias_hw_tx_b91),
        name: 'Días en ola diurna DJF (eje der.)', type: 'bar',
        marker: { color: 'rgba(217, 119, 6, 0.30)', line: { color: 'rgba(180, 83, 9, 0.45)', width: 0.8 } },
        yaxis: 'y2',
        hovertemplate: '<b>Días en ola DJF</b>: %{y:.0f} d<extra></extra>',
      },
      {
        x: sub.map(r => r.anio), y: sub.map(r => r[mk]),
        name: `${m.lbl} (eje izq.)`, type: 'scatter', mode: 'lines+markers',
        line: { color: m.col, width: 2.6 }, marker: { size: 5.5, color: m.col },
        hovertemplate: `<b>${m.lbl}</b>: ${hoverFmt}<extra></extra>`,
      },
    ], pLayout({
      margin: { t: 54, r: 58, b: 46, l: 64 },
      xaxis: { title: 'Verano (diciembre–febrero)', gridcolor: P.grid },
      yaxis: { title: m.lbl, gridcolor: P.grid },
      yaxis2: { title: 'Días en ola diurna DJF', overlaying: 'y', side: 'right', showgrid: false, rangemode: 'tozero' },
    }), { responsive: true, displayModeBar: false });

    const noteEl = document.getElementById('olasArchNote');
    if (noteEl) noteEl.textContent = m.note;
    const interpEl = document.getElementById('olasArchInterp');
    if (interpEl) interpEl.innerHTML = `<span class="olas-dyn-kicker">${m.kicker}</span><p>${m.interp}</p>`;

    document.querySelectorAll('.olas-mini-card, .olas-mini-tab').forEach(btn => {
      btn.classList.toggle('is-active', btn.dataset.archKey === mk);
    });
  };

  window.seleccionarArchCard = function (metricKey) {
    const sel = document.getElementById('selOlasArchY');
    if (sel) sel.value = metricKey;
    window.renderOlasArchipielagos(metricKey);
  };

  let modoTablaComunas = 'top15';

  function renderRiesgoCompuesto() {
    const coms = O.comunas_52 || [];
    if (!coms.length) return;
    const top12 = coms.slice(0, 12).reverse();
    const lbls = top12.map(c => titleEs(c.nom_com));
    const valsTriple = top12.map(c => Math.round(c.pob_riesgo_triple || 0));
    const valsSoloDiurno = top12.map(c => Math.max(0, Math.round((c.pob_riesgo_compuesto || 0) - (c.pob_riesgo_triple || 0))));

    Plotly.newPlot('chartOlasCompuestoComunas', [
      {
        y: lbls, x: valsTriple,
        name: 'Riesgo triple (día + noche MODIS ≥ +2 °C)',
        type: 'bar', orientation: 'h',
        marker: { color: P.crimson },
        hovertemplate: '<b>%{y}</b> · Riesgo triple: %{x:,.0f} hab.<extra></extra>',
      },
      {
        y: lbls, x: valsSoloDiurno,
        name: 'Riesgo compuesto diurno (HH + olas)',
        type: 'bar', orientation: 'h',
        marker: { color: P.amber },
        hovertemplate: '<b>%{y}</b> · Compuesto diurno: %{x:,.0f} hab.<extra></extra>',
      },
    ], pLayout({
      barmode: 'stack', hovermode: 'closest',
      margin: { t: 54, r: 24, b: 46, l: 118 },
      xaxis: { title: 'Habitantes Censo 2024 expuestos', gridcolor: P.grid },
      yaxis: { gridcolor: 'transparent' },
    }), { responsive: true, displayModeBar: false });

    window.setModoTablaComunas = function (mode, btnEl) {
      modoTablaComunas = mode || 'top15';
      document.querySelectorAll('[data-com-mode]').forEach(b => b.classList.toggle('active', b === btnEl || b.dataset.comMode === modoTablaComunas));
      window.filtrarTablaCompuesto();
    };

    window.filtrarTablaCompuesto = function () {
      const q = normTxt((document.getElementById('inpFiltroOlasCom') || {}).value || '').trim();
      let rows = coms;
      if (q) {
        rows = coms.filter(c => normTxt(c.nom_com).includes(q));
      } else if (modoTablaComunas === 'triple') {
        rows = coms.filter(c => (c.pob_riesgo_triple || 0) > 0);
      } else if (modoTablaComunas === 'top15') {
        rows = coms.slice(0, 15);
      }
      const tb = document.getElementById('tblOlasCompuestoBody');
      if (!tb) return;
      if (!rows.length) {
        tb.innerHTML = '<tr><td colspan="8" style="text-align:center;color:var(--cit-muted);padding:0.9rem;">No hay comunas que coincidan con la búsqueda.</td></tr>';
        return;
      }
      tb.innerHTML = rows.map(c => {
        const esTriple = (c.pob_riesgo_triple || 0) > 0;
        const tripleHtml = esTriple
          ? `<strong style="color:var(--term-crimson);">${fmtN(c.pob_riesgo_triple, 0)}</strong>`
          : '0';
        return `<tr>
          <td class="nowrap-cell"><strong>${esc(titleEs(c.nom_com))}</strong></td>
          <td class="num">${fmtN(c.pob_2024, 0)}</td>
          <td class="num">${fmtSgn(c.delta_tst_olas_urb_c, 2)} °C</td>
          <td class="num">${fmtSgn(c.suhi_modis_noche_c, 2)} °C</td>
          <td class="num">${fmtN(c.pob_isla_hh, 0)}</td>
          <td class="num"><strong>${fmtN(c.pob_riesgo_compuesto, 0)}</strong></td>
          <td class="num">${fmtN(c.vuln_riesgo_compuesto, 0)}</td>
          <td class="num">${tripleHtml}</td>
        </tr>`;
      }).join('');
      const metaEl = tb.closest('.olas-table-block')?.querySelector('.table-export-meta');
      if (metaEl) {
        metaEl.textContent = `${rows.length} filas visibles · 8 columnas · descarga Excel con diccionario incluido`;
      }
    };
    window.filtrarTablaCompuesto();
  }

  function fmtFechaCorta(iso) {
    const meses = ['ene.', 'feb.', 'mar.', 'abr.', 'may.', 'jun.', 'jul.', 'ago.', 'sep.', 'oct.', 'nov.', 'dic.'];
    const p = String(iso || '').split('-');
    if (p.length !== 3) return iso || '';
    return `${Number(p[2])} ${meses[Number(p[1]) - 1] || ''}`;
  }

  function nomEstCorto(nom) {
    return String(nom || '').split(',')[0].replace(' (Reg.)', '').replace(' Ad.', '').trim();
  }

  function renderVentanaSinopticaViva() {
    const P5 = D.pronostico_espacial;
    const box = document.getElementById('olasSinopticaStrip');
    if (!box || !P5) return;
    const v = P5.ventana_5d || [];
    const al = P5.alertas_estaciones || {};
    const ema = P5.ema_status || {};
    const ests = P5.estaciones_5d || [];
    const rango = v.length >= 2 ? fmtRangoCorto(v[0], v[v.length - 1]) : '';
    const picoTx = ests.length ? ests.reduce((a, b) => (b.tmax_pico_c > a.tmax_pico_c ? b : a), ests[0]) : null;
    const picoTn = ests.length ? ests.reduce((a, b) => (b.tmin_pico_c > a.tmin_pico_c ? b : a), ests[0]) : null;
    const qn = ests.find(s => String(s.cod_nac) === '330020') || ests[0] || null;
    const n5Noches = ests.filter(s => (s.racha_tn || 0) >= 5).length;
    const diaPicoLbl = qn && qn.dia_pico ? fmtFechaCorta(qn.dia_pico) : (picoTx && picoTx.dia_pico ? fmtFechaCorta(picoTx.dia_pico) : '');
    const consLbl = P5.fecha_consulta_meteo ? `Consulta ${P5.fecha_consulta_meteo}` : 'Open-Meteo + DMC';
    box.innerHTML = `
      <div class="home-kpi"><span class="v" style="font-size:1.05rem;">${esc(rango)}</span><span class="l">Ventana fechada 5d · ${esc(consLbl)}</span></div>
      <div class="home-kpi"><span class="v">${al.ola_diurna_3d_p90 ?? 0} / 20</span><span class="l">Olas diurnas (≥ 3 tardes P90${diaPicoLbl ? ` · pico ${esc(diaPicoLbl)}` : ''})</span></div>
      <div class="home-kpi"><span class="v">${al.noches_calidas_3d_p90 ?? 0} / 20</span><span class="l">Rachas nocturnas (≥ 3 noches P90 · ${n5Noches} con 5/5)</span></div>
      <div class="home-kpi"><span class="v">${fmtN(al.tmax_pico_cuenca_c, 1)} °C</span><span class="l">Tmáx pico cuenca${picoTx ? ` (${esc(nomEstCorto(picoTx.nombre))})` : ''}</span></div>
      <div class="home-kpi"><span class="v">${fmtN(al.tmin_pico_cuenca_c, 1)} °C</span><span class="l">Tmín pico${picoTn ? ` (${esc(nomEstCorto(picoTn.nombre))})` : ''} · ${ema.rms_20_en_red_ema || 18}/20 EMA</span></div>`;

    const det = document.getElementById('olasSinopticaDetalle');
    if (!det || !qn) return;
    const txArr = qn.tmax_5d || [];
    const tnArr = qn.tmin_5d || [];
    const dayChips = v.map((f, i) => {
      const tx = txArr[i];
      const tn = tnArr[i];
      const overTx = tx != null && qn.p90_tx_c != null && tx >= qn.p90_tx_c;
      const overTn = tn != null && qn.p90_tn_c != null && tn >= qn.p90_tn_c;
      const isPeak = f === qn.dia_pico;
      return `<div class="olas-day-chip${isPeak ? ' is-peak' : ''}">
        <span class="od-date">${esc(fmtFechaCorta(f))}${isPeak ? ' ★' : ''}</span>
        <span class="od-tx${overTx ? ' is-over' : ''}" title="Máxima proyectada (P90 = ${fmtN(qn.p90_tx_c, 1)} °C)">${fmtN(tx, 1)}°</span>
        <span class="od-tn${overTn ? ' is-over' : ''}" title="Mínima proyectada (P90 = ${fmtN(qn.p90_tn_c, 1)} °C)">${fmtN(tn, 1)}°</span>
      </div>`;
    }).join('');
    const tdTxt = qn.td_madrugada_00_05_c != null ? ` · <strong>Td 00–05 h:</strong> ${fmtN(qn.td_madrugada_00_05_c, 1)} °C` : '';
    const vTxt = qn.viento_med_5d_kmh != null ? ` · <strong>Viento:</strong> ${fmtN(qn.viento_med_5d_kmh, 1)} km/h` : '';
    const olasAct = ests.filter(s => (s.racha_tx || 0) >= 3).sort((a, b) => b.tmax_pico_c - a.tmax_pico_c);
    const estPills = olasAct.length
      ? olasAct.map(s => `<span class="olas-est-pill"><strong>${esc(nomEstCorto(s.nombre))}</strong> ${fmtN(s.tmax_pico_c, 1)} °C (${s.racha_tx} d)</span>`).join('')
      : '<span class="olas-est-pill is-calm">Sin rachas diurnas ≥ 3 días en esta ventana</span>';
    det.innerHTML = `
      <div class="olas-sinop-grid">
        <div class="olas-sinop-panel">
          <div class="olas-sinop-head"><strong>Quinta Normal · pulso día a día (Tmáx / Tmín)</strong><span>P90 día ${fmtN(qn.p90_tx_c, 1)} °C · P90 noche ${fmtN(qn.p90_tn_c, 1)} °C</span></div>
          <div class="olas-day-strip">${dayChips}</div>
          <div class="olas-sinop-meta"><strong>Madrugada 00–05 h:</strong> ${fmtN(qn.t_madrugada_00_05_c, 1)} °C${tdTxt} · <strong>HR mín. tarde:</strong> ${fmtN(qn.hr_min_5d_pct, 0)} %${vTxt}</div>
        </div>
        <div class="olas-sinop-panel">
          <div class="olas-sinop-head"><strong>Estaciones en ola diurna activa (≥ 3 d ≥ P90)</strong><span>${al.algun_dia_tx_ge_p90 ?? 0}/20 con ≥ 1 día P90 · ${al.alguna_noche_ge_p90 ?? 0}/20 con ≥ 1 noche P90</span></div>
          <div class="olas-est-pills">${estPills}</div>
          <div class="olas-sinop-meta">El asterisco (★) indica el día pico en Quinta Normal; los valores en rojo y ámbar superan el umbral P90 homogéneo de cada franja.</div>
        </div>
      </div>`;
  }

  document.addEventListener('DOMContentLoaded', () => {
    window.renderOlasDmcSerie('oc');
    renderShiftingBaseline();
    renderSinergiaCluhi();
    window.renderOlasArchipielagos('oasis_area_ha');
    renderRiesgoCompuesto();
    renderVentanaSinopticaViva();
    if (window.attachExcelExportBars) window.attachExcelExportBars();
    if (window.citAttachPlotToolbars) window.citAttachPlotToolbars();
  });
})();
