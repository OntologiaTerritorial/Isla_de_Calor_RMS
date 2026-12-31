/* Carruseles SVG simples y normalizados para encabezados de olas.html y visor.html */
(function () {
  'use strict';

  const STEP_MS = 5500;
  const reducedMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function makeCarousel(opts) {
    let idx = 0;
    let userPaused = false;
    let hoverPaused = false;
    let timer = null;

    const stage = document.getElementById(opts.stageId);
    const fill = document.getElementById(opts.progId);
    const btnPlay = document.getElementById(opts.toggleId);

    function syncPlayBtn() {
      if (!btnPlay) return;
      btnPlay.textContent = userPaused ? '▶' : '⏸';
      btnPlay.setAttribute('aria-pressed', userPaused ? 'true' : 'false');
      btnPlay.title = userPaused ? 'Reanudar carrusel' : 'Pausar carrusel';
    }

    function restartProgress() {
      if (!fill) return;
      fill.style.transition = 'none';
      if (reducedMotion() || userPaused || hoverPaused || document.hidden) {
        fill.style.width = '38%';
        return;
      }
      fill.style.width = '0%';
      void fill.offsetWidth;
      fill.style.transition = `width ${STEP_MS}ms linear`;
      fill.style.width = '100%';
    }

    function schedule() {
      clearTimeout(timer);
      restartProgress();
      if (reducedMotion() || userPaused || hoverPaused || document.hidden) return;
      timer = setTimeout(() => {
        idx = (idx + 1) % opts.keys.length;
        opts.apply(opts.keys[idx]);
        schedule();
      }, STEP_MS);
    }

    function select(key, fromUser) {
      const pos = opts.keys.indexOf(key);
      if (pos < 0) return;
      idx = pos;
      opts.apply(key);
      if (fromUser) schedule();
    }

    function togglePause() {
      userPaused = !userPaused;
      syncPlayBtn();
      schedule();
    }

    if (stage) {
      stage.addEventListener('mouseenter', () => { hoverPaused = true; schedule(); });
      stage.addEventListener('mouseleave', () => { hoverPaused = false; schedule(); });
      stage.addEventListener('focusin', () => { hoverPaused = true; schedule(); });
      stage.addEventListener('focusout', () => { hoverPaused = false; schedule(); });
    }
    if (btnPlay) btnPlay.addEventListener('click', togglePause);
    document.addEventListener('visibilitychange', schedule);

    opts.apply(opts.keys[0]);
    syncPlayBtn();
    schedule();
    return { select, togglePause };
  }

  /* ----- 1. OLAS DE CALOR: 3 pasos en lenguaje ciudadano ----- */
  const OLAS_MODES = {
    que: {
      sky1: '#152236', sky2: '#233852',
      badgeTxt: '3 o más días seguidos arriba = Ola de calor',
      umbralTxt: 'Límite de la fecha',
      urbPath: 'M 55 198 C 105 196, 138 176, 178 148 C 218 122, 255 98, 310 88 C 362 80, 405 94, 448 118 C 492 142, 530 178, 588 194',
      rurPath: 'M 55 198 C 105 196, 138 176, 178 148 C 218 122, 255 98, 310 88 C 362 80, 405 94, 448 118 C 492 142, 530 178, 588 194',
      urbColor: '#f87171',
      rurOpacity: '0',
      legRurOpacity: '0',
      legUrbTxt: 'Temperatura diaria',
      gapOpacity: '0',
      noteTxt: 'Solo 1 de cada 10 días históricos supera la línea amarilla',
      summary: 'Un solo día muy caluroso no basta. Hay ola de calor cuando la temperatura supera por tres o más días seguidos lo normal para esa época del año (incluso en primavera u otoño).',
    },
    tarde: {
      sky1: '#1b263b', sky2: '#2b3c56',
      badgeTxt: 'De tarde (15:00 h): ciudad y campo suben parejos',
      umbralTxt: 'Límite tarde (~32 °C)',
      urbPath: 'M 55 196 C 105 190, 138 168, 178 142 C 218 118, 255 96, 310 86 C 362 78, 405 90, 448 112 C 492 134, 530 170, 588 190',
      rurPath: 'M 55 200 C 105 194, 138 172, 178 146 C 218 122, 255 100, 310 90 C 362 82, 405 94, 448 116 C 492 138, 530 174, 588 194',
      urbColor: '#f87171',
      rurOpacity: '1',
      legRurOpacity: '1',
      legUrbTxt: 'Ciudad (Santiago)',
      gapOpacity: '0',
      noteTxt: 'Bajo sol directo, ciudad y valle agrícola registran alzas casi iguales',
      summary: 'A media tarde el sol calienta casi por igual a la ciudad y al valle agrícola vecino: sube el calor en toda la cuenca, pero la diferencia entre ambos lugares apenas cambia.',
    },
    noche: {
      sky1: '#07111e', sky2: '#102138',
      badgeTxt: 'De madrugada (00–05 h): el calor queda atrapado en la ciudad',
      umbralTxt: 'Límite noche (~15 °C)',
      urbPath: 'M 55 190 C 105 182, 138 160, 178 132 C 218 108, 255 94, 310 86 C 362 80, 405 92, 448 110 C 492 130, 530 166, 588 186',
      rurPath: 'M 55 212 C 105 210, 138 198, 178 184 C 218 174, 255 168, 310 164 C 362 162, 405 170, 448 180 C 492 192, 530 206, 588 212',
      urbColor: '#fb923c',
      rurOpacity: '1',
      legRurOpacity: '1',
      legUrbTxt: 'Ciudad (Santiago)',
      gapOpacity: '1',
      noteTxt: 'El campo se refresca rápido; asfalto y muros retienen el calor hasta el amanecer',
      summary: 'Al caer la noche el campo se enfría rápido, pero calles y edificios siguen soltando el calor del día (+0,6 a +2,0 °C extra). Eso frena el descanso y agrava el impacto en la salud.',
    },
  };

  function applyOlas(mode) {
    const m = OLAS_MODES[mode];
    if (!m) return;
    const setAttr = (id, k, v) => { const el = document.getElementById(id); if (el) el.setAttribute(k, v); };
    const setTxt = (id, t) => { const el = document.getElementById(id); if (el) el.textContent = t; };
    setAttr('olasSky1', 'stop-color', m.sky1);
    setAttr('olasSky2', 'stop-color', m.sky2);
    setAttr('olasCurveUrb', 'd', m.urbPath);
    setAttr('olasCurveUrb', 'stroke', m.urbColor);
    setAttr('olasCurveRur', 'd', m.rurPath);
    setAttr('olasCurveRur', 'opacity', m.rurOpacity);
    setAttr('olasLegRur', 'opacity', m.legRurOpacity);
    setAttr('olasGapGroup', 'opacity', m.gapOpacity);
    setTxt('olasLegUrbTxt', m.legUrbTxt);
    setTxt('olasUmbralTxt', m.umbralTxt);
    setTxt('olasBadgeTxt', m.badgeTxt);
    setTxt('olasDayTag', m.noteTxt);
    setTxt('olasHeroSummary', m.summary);
    document.querySelectorAll('[data-olas-hero]').forEach(b => {
      const on = b.dataset.olasHero === mode;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  /* ----- 2. VISOR H3: 3 vistas en carrusel dinámico ----- */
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

  function applyVisor(mode) {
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
  }

  let olasCar = null;
  let visorCar = null;

  window.setOlasHeroModo = function (mode) {
    if (olasCar) olasCar.select(mode, true);
    else applyOlas(mode);
  };
  window.setVisorHeroModo = function (mode) {
    if (visorCar) visorCar.select(mode, true);
    else applyVisor(mode);
  };

  function init() {
    if (document.getElementById('olasHeroStage')) {
      olasCar = makeCarousel({
        stageId: 'olasHeroStage', progId: 'olasHeroProg', toggleId: 'btnOlasHeroToggle',
        keys: ['que', 'tarde', 'noche'], apply: applyOlas,
      });
    }
    if (document.getElementById('visorHeroStage')) {
      visorCar = makeCarousel({
        stageId: 'visorHeroStage', progId: 'visorHeroProg', toggleId: 'btnVisorHeroToggle',
        keys: ['mide', 'cambio', 'compara'], apply: applyVisor,
      });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
