/* Esquemas SVG simples e interactivos para encabezados de olas.html y visor.html */
(function () {
  'use strict';

  /* ----- 1. OLAS DE CALOR: ¿Qué es una ola de calor? (día vs. madrugada) ----- */
  const OLAS_MODES = {
    dia: {
      sky1: '#152236', sky2: '#233852',
      umbralTxt: 'Umbral P90 · 32,2 °C',
      badgeTxt: '≥ 3 tardes seguidas sobre P90 = Ola de calor DMC',
      urbPath: 'M 55 186 C 105 182, 130 162, 175 138 C 215 116, 250 96, 300 84 C 345 76, 385 88, 435 104 C 485 120, 520 156, 585 178',
      rurPath: 'M 55 190 C 105 186, 130 166, 175 142 C 215 120, 250 100, 300 88 C 345 80, 385 92, 435 108 C 485 124, 520 160, 585 182',
      urbColor: '#f87171',
      rurColor: '#38bdf8',
      gapOpacity: '0',
      dayTag: 'Tarde: ciudad y valle suben juntos (+0,05 °C · sin amplificación urbana)',
      summary: 'Durante la tarde, la radiación solar calienta de manera similar a la ciudad y al valle agrícola: sube todo el piso regional, pero la brecha urbana casi no cambia.',
    },
    noche: {
      sky1: '#07111e', sky2: '#102138',
      umbralTxt: 'Umbral P90 · 15,4 °C',
      badgeTxt: '≥ 3 madrugadas sobre P90 = Racha u ola nocturna',
      urbPath: 'M 55 178 C 105 170, 130 150, 175 124 C 215 104, 250 92, 300 84 C 345 78, 385 88, 435 102 C 485 122, 520 154, 585 174',
      rurPath: 'M 55 198 C 105 198, 130 186, 175 172 C 215 162, 250 156, 300 154 C 345 152, 385 158, 435 168 C 485 178, 520 192, 585 198',
      urbColor: '#fb923c',
      rurColor: '#38bdf8',
      gapOpacity: '1',
      dayTag: 'Madrugada (00–05 h): la ciudad libera calor acumulado y amplifica la brecha',
      summary: 'De madrugada el valle agrícola se enfría rápido, mientras pavimentos y muros frenan el enfriamiento urbano y suman +0,58 a +1,98 °C extra sobre el aire rural.',
    },
  };

  window.setOlasHeroModo = function (mode, btn) {
    const m = OLAS_MODES[mode];
    if (!m) return;
    const setAttr = (id, k, v) => { const el = document.getElementById(id); if (el) el.setAttribute(k, v); };
    const setTxt = (id, t) => { const el = document.getElementById(id); if (el) el.textContent = t; };
    setAttr('olasSky1', 'stop-color', m.sky1);
    setAttr('olasSky2', 'stop-color', m.sky2);
    setAttr('olasCurveUrb', 'd', m.urbPath);
    setAttr('olasCurveUrb', 'stroke', m.urbColor);
    setAttr('olasCurveRur', 'd', m.rurPath);
    setAttr('olasCurveRur', 'stroke', m.rurColor);
    setAttr('olasGapGroup', 'opacity', m.gapOpacity);
    setTxt('olasUmbralTxt', m.umbralTxt);
    setTxt('olasBadgeTxt', m.badgeTxt);
    setTxt('olasDayTag', m.dayTag);
    setTxt('olasHeroSummary', m.summary);
    document.querySelectorAll('[data-olas-hero]').forEach(b => {
      const on = b.dataset.olasHero === mode;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  };

  /* ----- 2. VISOR H3: ¿Qué permite ver cada hexágono? (3 vistas simples) ----- */
  const VISOR_MODES = {
    mide: {
      summary: 'Al pulsar cualquier hexágono (~64 ha) se consulta su temperatura de día y de noche, su vegetación, el suelo sellado y cuántos residentes del Censo 2024 viven allí.',
    },
    cambio: {
      summary: 'Cada celda guarda siete veranos desde 1994 hasta 2026 y el cubo de 42 años (1985–2026): puede animar el mapa con ▶ o pulsar un año en la curva derecha.',
    },
    compara: {
      summary: 'Con «Comparar desde aquí» o los pares rápidos en un clic puede superponer dos barrios (A frente a B) para ver cómo diverge un parque respecto de un polo industrial.',
    },
  };

  window.setVisorHeroModo = function (mode) {
    const m = VISOR_MODES[mode];
    if (!m) return;
    ['mide', 'cambio', 'compara'].forEach(k => {
      const g = document.getElementById(`vhLayer_${k}`);
      if (g) g.setAttribute('opacity', k === mode ? '1' : '0');
    });
    const hexB = document.getElementById('vhHexNeighborB');
    if (hexB) {
      hexB.setAttribute('fill', mode === 'compara' ? 'rgba(14,116,144,0.45)' : 'rgba(59,110,156,0.16)');
      hexB.setAttribute('stroke', mode === 'compara' ? '#38bdf8' : 'rgba(148,163,184,0.42)');
      hexB.setAttribute('stroke-width', mode === 'compara' ? '2.2' : '1.1');
    }
    const lblA = document.getElementById('vhHexLabelA');
    const lblB = document.getElementById('vhHexLabelB');
    if (lblA) lblA.textContent = mode === 'compara' ? 'B' : 'H3';
    if (lblB) lblB.setAttribute('opacity', mode === 'compara' ? '1' : '0');
    const sum = document.getElementById('visorHeroSummary');
    if (sum) sum.textContent = m.summary;
    document.querySelectorAll('[data-visor-hero]').forEach(b => {
      const on = b.dataset.visorHero === mode;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  };
})();
