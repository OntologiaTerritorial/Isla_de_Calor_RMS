/* Módulo modular de exportación nativa Excel (.xlsx) con Diccionario autocontenido */
(function () {
  function obtenerDiccionario() {
    const D = window.CIT_ICU_DATA;
    const B = window.CIT_VISOR_BUNDLE;
    const dic = (D && D.diccionario_variables) || (B && B.diccionario) || [];
    return Array.isArray(dic) ? dic : [];
  }

  function anexarHojaDiccionario(wb) {
    const dic = obtenerDiccionario();
    if (!dic.length || typeof XLSX === 'undefined') return false;
    if (wb.SheetNames && wb.SheetNames.includes('Diccionario_Variables')) return false;
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(dic), 'Diccionario_Variables');
    return true;
  }

  function sanitizeRowsForXlsx(rows) {
    if (!Array.isArray(rows)) return [];
    return rows.map(row => {
      if (!row || typeof row !== 'object') return row;
      const out = {};
      Object.keys(row).forEach(k => {
        const outKey = k === 'tipologia_icu_cit' ? 'tipologia_territorial' : k;
        const v = row[k];
        out[outKey] = Array.isArray(v) ? v.join(', ') : v;
      });
      return out;
    });
  }

  function setWbProps(wb, title) {
    wb.Props = { Title: title || 'Observatorio Isla de Calor Urbana RMS', Author: 'John Treimun Ríos', Subject: 'Clima urbano Región Metropolitana de Santiago (1950–2026)' };
  }
  window.setCitWbProps = setWbProps;

  window.exportTableXlsx = function (tableEl, fileName) {
    if (typeof XLSX === 'undefined') {
      window.showToast && window.showToast('La librería XLSX no se cargó.');
      return;
    }
    const esDicc = /diccionario/i.test(String(fileName || ''));
    const wb = XLSX.utils.table_to_book(tableEl, { sheet: esDicc ? 'Diccionario_Variables' : 'Datos', raw: false });
    const conDicc = esDicc ? false : anexarHojaDiccionario(wb);
    const safe = String(fileName || 'Cuadro_Datos').replace(/[^\w\-]+/g, '_').slice(0, 60);
    setWbProps(wb, safe);
    XLSX.writeFile(wb, `${safe}.xlsx`);
    window.showToast && window.showToast(conDicc ? `Excel descargado con diccionario: ${safe}.xlsx` : `Excel descargado: ${safe}.xlsx`);
  };

  window.exportRowsToXlsx = function (rows, sheetName, fileName) {
    if (typeof XLSX === 'undefined' || !rows || !rows.length) {
      window.showToast && window.showToast('Sin registros disponibles para exportar.');
      return;
    }
    const shName = String(sheetName || 'Consulta').slice(0, 31);
    const ws = XLSX.utils.json_to_sheet(sanitizeRowsForXlsx(rows));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, shName);
    const conDicc = anexarHojaDiccionario(wb);
    setWbProps(wb, fileName);
    XLSX.writeFile(wb, `${fileName}.xlsx`);
    window.showToast && window.showToast(`Excel descargado: ${fileName}.xlsx (${rows.length} filas${conDicc ? ' + diccionario' : ''})`);
  };

  window.attachExcelExportBars = function () {
    document.querySelectorAll('.table-wrap').forEach((wrap, i) => {
      const tbl = wrap.querySelector('table');
      if (!tbl) return;
      const title = tbl.dataset.title || `Cuadro_${i + 1}`;
      const esDicc = /diccionario/i.test(title);
      const nCols = tbl.querySelectorAll('thead th').length;
      const nRows = tbl.querySelectorAll('tbody tr').length;
      const suffix = esDicc ? 'descarga tabular Excel (.xlsx)' : 'descarga Excel con diccionario incluido';
      const metaDesc = nCols && nRows
        ? `${nRows} filas · ${nCols} columnas · ${suffix}`
        : (esDicc ? 'Descarga tabular Excel (.xlsx)' : 'Descarga tabular Excel con diccionario incluido');
      const prev = wrap.previousElementSibling;
      if (prev && prev.classList.contains('table-export-bar')) {
        if (prev.dataset.autoBar === '1') {
          const metaEl = prev.querySelector('.table-export-meta');
          if (metaEl) metaEl.textContent = metaDesc;
        }
        return;
      }
      const bar = document.createElement('div');
      bar.className = 'table-export-bar no-print';
      bar.dataset.autoBar = '1';
      bar.innerHTML = `<span class="table-export-meta">${metaDesc}</span>`;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn-xls btn-sm';
      btn.textContent = 'Excel (.xlsx)';
      btn.addEventListener('click', () => window.exportTableXlsx(tbl, title));
      bar.appendChild(btn);
      wrap.parentNode.insertBefore(bar, wrap);
    });
  };

  window.descargarLibroExcelMultihoja = function () {
    const D = window.CIT_ICU_DATA;
    if (typeof XLSX === 'undefined' || !D) {
      window.showToast && window.showToast('Datos o librería XLSX no disponibles.');
      return;
    }
    const wb = XLSX.utils.book_new();
    const hojas = [
      ['Estaciones_DMC', D.estaciones_dmc],
      ['Quiebres_Megasequia', D.calibracion_sensores?.quiebres_megasequia?.verano_djf],
      ['Olas_Calor_DCC_Verano', D.dcc_42y?.serie_djf],
      ['Olas_Calor_DCC_Invierno', D.dcc_42y?.serie_jja],
      ['Regimenes_Pre_Post_42a', D.dcc_42y?.comparacion_regimenes],
      ['Comunas_42a_DCC', D.dcc_42y?.comunas_42y],
      ['Radial_42a_DJF', D.dcc_42y?.resumen?.mrct_perfil_radial_42y?.VERANO_DJF],
      ['Morfometria_94_26', D.espectral_y_morfometria?.morfometria],
      ['Regimenes_30m', D.cinematica_pixel30m?.regimenes],
      ['Fases_Comunas_30m', D.cinematica_pixel30m?.comunas_fases],
      ['Borde_Radial_30m', D.archipielagos_internos_mrct?.perfil_radial],
      ['Subarchipielagos_30m', D.archipielagos_internos_mrct?.subarchipielagos],
      ['52_Comunas_RMS', D.comunas_tabla],
      ['Fourier_Armonicos', D.espectral_y_morfometria?.armonicos_12],
      ['Ciclo_Diurno_24h', D.espectral_y_morfometria?.ciclo_24h],
      ['Sintesis_H3_Urbano_Rural', D.archipielago_h3?.contraste_urbano_rural],
      ['MODIS_Dia_Noche_DJF', D.modis_nocturno_diurno?.serie_combinada_djf],
      ['MODIS_Dia_Noche_JJA', D.modis_nocturno_diurno?.serie_combinada_jja],
      ['MODIS_52_Comunas', D.modis_nocturno_diurno?.comunas_dia_noche],
      ['MODIS_Validacion_DMC', D.modis_nocturno_diurno?.validacion_dmc_detalle],
      ['Pronostico_52_Comunas_5d', D.pronostico_espacial?.comunas_52_pronostico],
      ['Pronostico_20_Estaciones_5d', D.pronostico_espacial?.estaciones_5d],
      ['Serie_42a_Backtest_DJF', D.pronostico_espacial?.serie_y_proyeccion_42y?.serie_djf_39y],
    ];
    hojas.forEach(([nombre, datos]) => {
      if (Array.isArray(datos) && datos.length > 0) {
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(sanitizeRowsForXlsx(datos)), nombre.slice(0, 31));
      }
    });
    anexarHojaDiccionario(wb);
    setWbProps(wb, 'Observatorio Isla de Calor Urbana RMS (1950–2026)');
    XLSX.writeFile(wb, 'Observatorio_Isla_de_Calor_RMS_Completo.xlsx');
    window.showToast && window.showToast('Libro Excel multihoja + Diccionario descargado.');
  };
})();
