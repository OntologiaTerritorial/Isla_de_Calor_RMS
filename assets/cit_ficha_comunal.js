/* Ficha comunal empírica imprimible (1 página) — Observatorio Isla de Calor RMS */
(function () {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (v, d = 2) => (v === null || v === undefined || !isFinite(Number(v))) ? '—' : Number(v).toFixed(d).replace('.', ',').replace(/-/g, '−');
  const fmtUnit = (v, d = 2, u = '') => (v === null || v === undefined || !isFinite(Number(v))) ? '—' : `${fmt(v, d)}${u}`;
  const sg = (v, d = 2) => (v === null || v === undefined || !isFinite(Number(v))) ? '—' : `${Number(v) >= 0 ? '+' : '−'}${Math.abs(Number(v)).toFixed(d).replace('.', ',')}`;
  const sgUnit = (v, d = 2, u = '') => (v === null || v === undefined || !isFinite(Number(v))) ? '—' : `${sg(v, d)}${u}`;
  const fmtInt = (v) => (v === null || v === undefined || !isFinite(Number(v))) ? '—' : Math.round(Number(v)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const titleEs = (s) => {
    const minus = new Set(['de', 'del', 'la', 'las', 'el', 'los', 'y']);
    return String(s || '').trim().toLowerCase().split(/\s+/).map((w, i) =>
      (i > 0 && minus.has(w)) ? w : (w.charAt(0).toUpperCase() + w.slice(1))
    ).join(' ');
  };
  const normKey = (s) => String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

  function getSources() {
    const D = window.CIT_ICU_DATA;
    const B = window.CIT_VISOR_BUNDLE;
    const M = window.CIT_COMUNAS_MINI;
    const hist = (D && D.comunas_hist) || (B && B.comunas_hist) || (M && M.comunas_hist) || [];
    const fechas = (D && D.h3_fechas) || (B && B.fechas) || (M && M.fechas) || ['1994', '2002', '2011', '2014', '2017', '2022', '2026'];
    const subs = (D && D.archipielagos_internos_mrct && D.archipielagos_internos_mrct.subarchipielagos)
      || (B && B.subarchipielagos) || (M && M.subarchipielagos) || [];
    const isVisor = !D && !!B;
    return { hist, fechas, subs, isVisor };
  }

  function fmtFase(f) {
    const m = {
      'NUCLEO_CALIENTE_SATURADO': 'Núcleo caliente saturado',
      'FRENTE_EXPANSION_ACELERADA': 'Frente de expansión acelerada',
      'CALENTAMIENTO_MODERADO': 'Calentamiento moderado',
      'ESTABLE_O_MODERACION_VERDE': 'Estable o moderación verde',
    };
    return m[f] || (f ? titleEs(String(f).replace(/_/g, ' ')) : 'Sin clasificación 30 m');
  }

  let modalEl = null;
  let currentCm = null;

  function ensureModal() {
    if (modalEl) return modalEl;
    modalEl = document.createElement('div');
    modalEl.id = 'citFichaModal';
    modalEl.className = 'ficha-modal';
    modalEl.setAttribute('role', 'dialog');
    modalEl.setAttribute('aria-modal', 'true');
    modalEl.setAttribute('aria-labelledby', 'fichaModalTitle');
    modalEl.innerHTML = `
      <div class="ficha-backdrop" onclick="cerrarFichaComunal()"></div>
      <div class="ficha-dialog">
        <div class="ficha-bar no-print">
          <strong id="fichaModalTitle">Ficha territorial comunal (1 página)</strong>
          <div class="ficha-actions">
            <a id="fichaBtnVisor" class="btn btn-sm btn-header-primary" href="visor.html">Explorar en Visor H3 ↗</a>
            <button type="button" class="btn-xls btn-sm" onclick="exportarFichaComunalExcel()">Excel (.xlsx)</button>
            <button type="button" class="btn btn-sm btn-header-ghost" onclick="imprimirFichaComunal()">Imprimir / PDF</button>
            <button type="button" class="btn btn-sm btn-header-ghost" onclick="cerrarFichaComunal()" aria-label="Cerrar ficha">Cerrar ✕</button>
          </div>
        </div>
        <div id="citFichaSheet" class="ficha-sheet"></div>
      </div>`;
    document.body.appendChild(modalEl);
    document.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' && modalEl && modalEl.classList.contains('is-open')) window.cerrarFichaComunal();
    });
    return modalEl;
  }

  window.cerrarFichaComunal = function () {
    if (!modalEl) return;
    modalEl.classList.remove('is-open');
    document.body.style.overflow = '';
  };

  window.imprimirFichaComunal = function () {
    document.body.classList.add('printing-ficha');
    const clean = () => document.body.classList.remove('printing-ficha');
    window.addEventListener('afterprint', clean, { once: true });
    setTimeout(() => { window.print(); setTimeout(clean, 1200); }, 60);
  };

  window.exportarFichaComunalExcel = function () {
    if (!currentCm || typeof XLSX === 'undefined') return;
    const { fechas } = getSources();
    const cm = currentCm;
    const wb = XLSX.utils.book_new();
    const resumen = [{
      Cod_CUT: cm.cod_com, Comuna: titleEs(cm.nom_com), Provincia: titleEs(cm.nom_prov),
      Hexagonos_H3: cm.n_hex, Poblacion_Censo2024: cm.pob, Pob_Isla_HH: cm.pob_hh,
      Vulnerables_0_5_y_60mas_HH: cm.pob_vuln_hh, Pct_Pob_HH: cm.pct_hh,
      SUHI_2026_C: cm.suhi_2026, Brecha_30m_P95_P05_C: cm.brecha_30m,
      Delta_TST_1994_2026_C: cm.dt94_26, Impermeabilidad_2026_Pct: cm.imp26,
      Fase_Cinematica_30m: fmtFase(cm.fase), Vel_Intra_30m_C_dec: cm.vel_intra,
      Acel_30m_C_dec2: cm.acel, Anio_Quiebre_Modal: cm.anio_q,
      Sensibilidad_Verde_dT_dNDVI: cm.pend_ndvi, IPMT_Urbano: cm.ipmt_urb ?? cm.ipmt,
      Cartera_E3_ha: cm.ha_e3, Pob_Beneficiada_E3: cm.pob_ben_e3, Delta_T_E3_C: cm.delta_e3,
    }];
    const serie = fechas.map((f, i) => ({
      Comuna: titleEs(cm.nom_com), Anio: Number(f),
      TST_520m_C: cm.tst520 ? cm.tst520[i] : null,
      SUHI_Irrigado_C: cm.suhi ? cm.suhi[i] : null,
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(resumen), 'Resumen_Comunal');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(serie), 'Trayectoria_H3_94_26');
    const slug = normKey(cm.nom_com).replace(/\s+/g, '_');
    if (window.setCitWbProps) window.setCitWbProps(wb, `Ficha Comunal ${titleEs(cm.nom_com)}`);
    XLSX.writeFile(wb, `Ficha_Comunal_${slug}.xlsx`);
    if (window.showToast) window.showToast(`Ficha Excel de ${titleEs(cm.nom_com)} descargada`);
  };

  window.abrirFichaComunal = function (codOrName) {
    const { hist, fechas, subs, isVisor } = getSources();
    const cm = hist.find(x => String(x.cod_com) === String(codOrName))
      || hist.find(x => normKey(x.nom_com) === normKey(codOrName));
    if (!cm) {
      if (window.showToast) window.showToast('Sin datos comunales disponibles para esta selección.');
      return;
    }
    currentCm = cm;
    const modal = ensureModal();
    const nom = titleEs(cm.nom_com);
    const prov = titleEs(cm.nom_prov);
    const btnVis = document.getElementById('fichaBtnVisor');
    if (btnVis) {
      if (isVisor) {
        btnVis.style.display = 'none';
      } else {
        btnVis.style.display = '';
        btnVis.href = `visor.html?comuna=${cm.cod_com}&cap=sec6`;
      }
    }
    document.getElementById('fichaModalTitle').textContent = `Ficha comunal · ${nom}`;

    const suhiVal = cm.suhi_2026 !== null && cm.suhi_2026 !== undefined
      ? cm.suhi_2026 : (cm.suhi ? cm.suhi[cm.suhi.length - 1] : null);
    const ipmtVal = cm.ipmt_urb !== null && cm.ipmt_urb !== undefined ? cm.ipmt_urb : cm.ipmt;
    const mrctLocal = subs.filter(r => normKey(r.comuna_dominante) === normKey(cm.nom_com));

    const mrctHtml = mrctLocal.length ? `
      <div class="ficha-sec">
        <h5>Subarchipiélagos internos críticos a 30 m (2023–2025) dentro de ${esc(nom)}</h5>
        <div class="ficha-tbl-wrap"><table class="ficha-tbl">
          <thead><tr><th>Ranking RMS</th><th>Superficie (ha)</th><th>TST* máx. (°C)</th><th>SUHI (°C)</th><th>Grad. borde (°C/100 m)</th><th>Vel. intra (°C/déc)</th><th>Quiebre modal</th></tr></thead>
          <tbody>${mrctLocal.map(r => `<tr>
            <td class="mono">#${r.rank}</td><td class="mono">${fmt(r.area_ha, 1)}</td>
            <td class="mono"><strong>${fmt(r.tst520_max_local_c, 2)}</strong></td>
            <td class="mono">${sg(r.suhi_media_c, 2)}</td><td class="mono">${fmt(r.grad_borde_c_100m, 2)}</td>
            <td class="mono">${sg(r.vel_intra_c_dec, 2)}</td>
            <td class="mono">${r.anio_quiebre_modal || '—'}</td>
          </tr>`).join('')}</tbody>
        </table></div>
      </div>` : '';

    const modisN = (() => {
      const lst = (window.CIT_ICU_DATA && window.CIT_ICU_DATA.modis_nocturno_diurno && window.CIT_ICU_DATA.modis_nocturno_diurno.comunas_dia_noche) || [];
      const hit = lst.find(r => Number(r.cod_com) === Number(cm.cod_com));
      if (hit && hit.suhi_djf_noche_c != null) return Number(hit.suhi_djf_noche_c);
      const bm = (window.CIT_VISOR_BUNDLE && window.CIT_VISOR_BUNDLE.modis_comunas_noche) || window.CIT_MODIS_COMUNAS_NOCHE || {};
      const key = String(cm.nom_com || '').toUpperCase();
      return bm[key] !== undefined ? Number(bm[key]) : null;
    })();
    const pronFrente = (() => {
      const lst = (window.CIT_ICU_DATA && window.CIT_ICU_DATA.pronostico_espacial && window.CIT_ICU_DATA.pronostico_espacial.comunas_52_pronostico)
        || window.CIT_PRON_COMUNAS || [];
      const hit = lst.find(r => Number(r.cod_com) === Number(cm.cod_com));
      return hit && hit.ha_coalesc_frente != null ? Number(hit.ha_coalesc_frente) : null;
    })();

    const sintesis = `Entre 1994 y 2026, la temperatura superficial normalizada (520 m) en <strong>${esc(nom)}</strong> registró una variación acumulada de <strong>${sgUnit(cm.dt94_26, 2, ' °C')}</strong> sobre ${fmtInt(cm.n_hex)} hexágonos H3 habitados (impermeabilidad espectral relativa 2026: <strong>${fmtUnit(cm.imp26, 1, ' %')}</strong>). En la serie continua de <strong>42 años de Data Cube Chile (1985–2026)</strong> presenta quiebre mediano de Pettitt en <strong>${cm.anio_pettitt_42y || '—'}</strong> (salto SUHI <strong>${sgUnit(cm.delta_pettitt_42y, 2, ' °C')}</strong>, significativo en ${fmtUnit(cm.pct_pettitt_sig, 1, ' %')} de su grilla H3; SUHI invernal JJA = <strong>${sgUnit(cm.suhi_42y_jja, 2, ' °C')}</strong>). Al verano de 2026 marca una anomalía SUHI frente al valle irrigado de <strong>${sgUnit(suhiVal, 2, ' °C')}</strong>${modisN !== null ? ` (MODIS noche DJF: <strong>${sg(modisN, 2)} °C</strong>)` : ''}${pronFrente !== null ? `, con <strong>${fmt(pronFrente, 1)} ha</strong> en frontera de susceptibilidad GS` : ''} y una brecha intracomunal a 30 m (P95–P05) de <strong>${fmtUnit(cm.brecha_30m, 2, ' °C')}</strong>, residiendo en islas críticas <em>HH</em> <strong>${fmtInt(cm.pob_hh)} personas</strong> (${fmtInt(cm.pob_vuln_hh)} niños 0–5 y mayores 60+). La sensibilidad verde local a 30 m es de <strong>${fmtUnit(cm.pend_ndvi, 2, ' °C / +0,10 NDVI')}</strong>; la cartera E3 focaliza <strong>${fmtUnit(cm.ha_e3, 1, ' ha')}</strong> beneficiando a <strong>${fmtInt(cm.pob_ben_e3)} residentes</strong> (${sgUnit(cm.delta_e3, 2, ' °C')}).`;

    document.getElementById('citFichaSheet').innerHTML = `
      <header class="ficha-head">
        <div>
          <div class="ficha-kicker">Observatorio de la isla de calor urbana RMS (1950–2026) · John Treimun Ríos</div>
          <h3>${esc(nom)}</h3>
          <div class="ficha-sub">Provincia de ${esc(prov || '—')} · Código CUT ${esc(cm.cod_com)} · Cobertura: ${fmtInt(cm.n_hex)} hexágonos H3 · Censo 2024 + Landsat 30 m</div>
        </div>
        <span class="pill pill-blue">${esc(fmtFase(cm.fase))}</span>
      </header>

      <div class="ficha-kpis">
        <div class="ficha-kpi">
          <div class="l">Exposición Censo 2024 (isla HH)</div>
          <div class="v">${fmtInt(cm.pob_hh)} hab.</div>
          <div class="s">${fmt(cm.pct_hh, 1)} % de ${fmtInt(cm.pob)} hab. · ${fmtInt(cm.pob_vuln_hh)} (0–5 y 60+)</div>
        </div>
        <div class="ficha-kpi ficha-kpi-heat">
          <div class="l">Severidad térmica 2026</div>
          <div class="v">${sgUnit(suhiVal, 2, ' °C')}</div>
          <div class="s">SUHI frente a irrigado · Brecha 30 m: ${fmtUnit(cm.brecha_30m, 2, ' °C')}</div>
        </div>
        <div class="ficha-kpi">
          <div class="l">Cinemática 30 m (2014–2025)</div>
          <div class="v">${sgUnit(cm.vel_intra, 2, ' °C/déc')}</div>
          <div class="s">Acel. ${sgUnit(cm.acel, 1, ' °C/déc²')} · Quiebre: ${cm.anio_q || '—'}</div>
        </div>
        <div class="ficha-kpi ficha-kpi-cool">
          <div class="l">Prioridad IPMT y cartera E3</div>
          <div class="v">${fmtUnit(ipmtVal, 1, ' / 100')}</div>
          <div class="s">Meta E3: ${fmtUnit(cm.ha_e3, 1, ' ha')} · ${sgUnit(cm.delta_e3, 2, ' °C')} (${fmtInt(cm.pob_ben_e3)} hab.)</div>
        </div>
      </div>

      <p class="ficha-prose">${sintesis}</p>

      <div class="ficha-sec">
        <h5>Trayectoria estival H3 normalizada a 520 m (1994–2026)</h5>
        <div class="ficha-tbl-wrap"><table class="ficha-tbl">
          <thead><tr><th>Indicador</th>${fechas.map(f => `<th>${f}</th>`).join('')}<th>Δ94→26</th></tr></thead>
          <tbody>
            <tr><td><strong>TST* 520 m (°C)</strong></td>${(cm.tst520 || []).map(v => `<td class="mono">${fmt(v, 1)}</td>`).join('')}<td class="mono"><strong>${sg(cm.dt94_26, 2)}</strong></td></tr>
            <tr><td><strong>SUHI irrigado (°C)</strong></td>${(cm.suhi || []).map(v => `<td class="mono">${sg(v, 1)}</td>`).join('')}<td class="mono">—</td></tr>
          </tbody>
        </table></div>
      </div>

      <div class="ficha-sec">
        <h5>Composición de regímenes cinemáticos a 30 m (2014–2025), radiometría nocturna y frontera GS</h5>
        <div class="ficha-tbl-wrap"><table class="ficha-tbl">
          <thead><tr><th>Núcleo sat.</th><th>Frente / ruptura</th><th>Verde / oasis</th><th>∂T/∂NDVI</th><th>Imp. rel. 2026</th><th>MODIS noche DJF</th><th>Frontera susc. GS</th></tr></thead>
          <tbody><tr>
            <td class="mono">${fmtUnit(cm.pct_nuc, 1, ' %')}</td><td class="mono">${fmtUnit(cm.pct_frente, 1, ' %')}</td>
            <td class="mono">${fmtUnit(cm.pct_verde, 1, ' %')}</td><td class="mono"><strong>${fmtUnit(cm.pend_ndvi, 2, ' °C')}</strong></td>
            <td class="mono">${fmtUnit(cm.imp26, 1, ' %')}</td>
            <td class="mono">${modisN !== null ? `${sg(modisN, 2)} °C` : '—'}</td>
            <td class="mono">${pronFrente !== null ? `${fmt(pronFrente, 1)} ha` : '—'}</td>
          </tr></tbody>
        </table></div>
      </div>
      ${mrctHtml}
      <div class="ficha-gloss">
        <strong>Glosario breve (lectura impresa):</strong> <strong>TST*</strong> = temperatura superficial satelital ajustada a 520 m de altitud. <strong>SUHI</strong> = exceso superficial respecto del valle agrícola irrigado. <strong>HH</strong> = isla crítica cálida rodeada de celdas también cálidas. <strong>Pettitt</strong> = prueba que detecta el año de cambio brusco en una serie. <strong>NDVI</strong> = índice de vigor vegetal (mayor = más verdor). <strong>IPMT</strong> = índice compuesto de prioridad de mitigación (0–100). <strong>E3</strong> = cartera integrada (arbolado + albedo + permeabilidad). <em>Impermeabilidad relativa</em> = proxy espectral Landsat (no equivale a catastro predial de hormigón).
      </div>
      <footer class="ficha-foot">
        Fuente empírica verificada: John Treimun Ríos · Red DMC (1950–2026), Landsat C2 L2 30 m (1984–2026), MODIS v061 (2000–2026), NOAA CPC/NCEI (1950–2026) y Censo 2024 (INE, 2025). Datos observacionales y elasticidades empíricas verificadas.
      </footer>`;

    modal.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  };
})();
