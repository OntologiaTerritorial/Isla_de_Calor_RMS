/* Figuras pedagógicas interactivas (Fig. 1.1, 1.2, 3.1) y controles Reproducir/Pausar para GIFs */
(function () {
  'use strict';

  const FIG_NOTES = {
    fig1_1: [
      { id: 'rural', title: '1 · Valle agrícola irrigado (referencia rural)', text: 'Los cultivos y suelos húmedos usan parte de la radiación solar para evaporar agua (calor latente, <em>Q</em><sub>E</sub>), manteniendo más fresca la superficie y el aire nocturno.' },
      { id: 'brisa', title: '2 · Brisa nocturna convergente', text: 'La diferencia de temperatura y presión entre el campo frío y la ciudad cálida induce flujos de aire suaves desde el borde rural hacia el interior urbano (Oke, 1987).' },
      { id: 'satelite', title: '3 · Sensor satelital térmico (SUHI · 30 m)', text: 'Capta la radiación infrarroja emitida por techos, pavimentos y copas arbóreas desde órbita (~10:30 h en Landsat). Mide temperatura de piel superficial, no aire bajo sombra.' },
      { id: 'canon', title: '4 · Cañón urbano y bajo factor de visión del cielo (SVF)', text: 'Entre fachadas cercanas el sol rebota varias veces de día y durante la noche cuesta disipar el calor hacia el cielo abierto (Oke, 1981).' },
      { id: 'calor', title: '5 · Calor sensible (<em>Q</em><sub>H</sub>), almacenamiento (Δ<em>Q</em><sub>S</sub>) y calor antropogénico (<em>Q</em><sub>F</sub>)', text: 'Asfalto, hormigón y techumbres absorben energía solar durante la tarde y la devuelven lentamente tras el ocaso, sumándose al calor antropogénico (tráfico y climatización).' },
      { id: 'abrigo', title: '6 · Abrigo meteorológico a 2 m (CLUHI)', text: 'Termómetros en caseta ventilada bajo estándar OMM miden la temperatura real del aire que envuelve calles y viviendas, cuya anomalía urbana es máxima de madrugada.' },
    ],
    fig1_2: [
      { id: 'rural', title: '1 · Valle agrícola irrigado (borde rural)', text: 'Suelo permeable con vegetación activa al poniente de Santiago. Funciona como referencia fresca continental para calcular la isla de calor superficial (SUHI).' },
      { id: 'ubl', title: '2 · Domo o capa límite urbana (UBL)', text: 'Envolvente de aire cálido por encima de los techos. No es una cúpula lisa: se eleva sobre zonas densas o industriales y desciende sobre parques y oasis verdes (Oke, 1976).' },
      { id: 'cuenca', title: '3 · Cuenca semicerrada y relieve andino', text: 'La cordillera y el cordón de la Costa restringen la ventilación lateral; en invierno, la subsidencia genera inversiones térmicas en el 71,4 % de las madrugadas.' },
      { id: 'archipielago', title: '4 · Archipiélago térmico (núcleos Gi* p < 0,01)', text: 'En lugar de un solo punto caliente central, el calor urbano forma varios núcleos interconectados sobre ejes industriales, autopistas y barrios compactos.' },
      { id: 'oasis', title: '5 · Islas frías e infraestructura verde-azul', text: 'Parques metropolitanos, cerros isla y corredores fluviales actúan como refugios térmicos locales que rompen la continuidad del domo cálido.' },
    ],
    fig3_1: [
      { id: 'dmc', title: '1 · Serie diaria continua DMC (1950–2026)', text: 'Los termómetros de estación entregan un dato diario ininterrumpido (Tmín y serie horaria), permitiendo seguir el pulso atmosférico estación por estación.' },
      { id: 'prisma', title: '2 · Prisma matemático de Fourier (k = 1..12)', text: 'Así como un prisma separa luz blanca en colores, Fourier separa el ciclo solar anual (k = 1) de ondas semestrales y pulsos meteorológicos breves (Bloomfield, 2000).' },
      { id: 'k1', title: '3 · Onda solar anual (k = 1; 365,25 días)', text: 'Explica el 98,7 % de la varianza de la temperatura mínima absoluta en Santiago (y 67,7 % de la energía armónica de la brecha urbana CLUHI), mostrando el retardo urbano.' },
      { id: 'acoplamiento', title: '4 · Acoplamiento satelital piel (30 m) y aire (2 m)', text: 'Anclar cada escena Landsat despejada a su día exacto sobre la onda estacional evita confundir diferencias de fecha (enero frente a marzo) con calentamiento urbano.' },
    ],
  };

  function initInteractiveFigures() {
    document.querySelectorAll('svg[data-interactive-fig="1"]').forEach(svg => {
      if (svg.dataset.figReady === '1') return;
      svg.dataset.figReady = '1';
      const key = svg.dataset.figKey;
      const notes = FIG_NOTES[key] || [];
      if (!notes.length) return;
      const fig = svg.closest('figure') || svg.parentElement;
      const detail = fig.querySelector('.cit-fig-detail');
      const idxLbl = fig.querySelector('.cit-fig-step-lbl');
      const zones = Array.from(svg.querySelectorAll('[data-zone]'));
      let cur = 0;

      function selectZone(i) {
        cur = (i + notes.length) % notes.length;
        const n = notes[cur];
        zones.forEach(z => {
          const on = z.dataset.zone === n.id;
          z.classList.toggle('is-active', on);
          z.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        if (detail) detail.innerHTML = `<strong>${n.title}</strong><br/><span>${n.text}</span>`;
        if (idxLbl) idxLbl.textContent = `${cur + 1} / ${notes.length}`;
      }

      zones.forEach(z => {
        z.setAttribute('tabindex', '0');
        z.setAttribute('role', 'button');
        const idx = notes.findIndex(n => n.id === z.dataset.zone);
        z.setAttribute('aria-label', idx >= 0 ? notes[idx].title.replace(/<[^>]+>/g, '') : z.dataset.zone);
        const go = (ev) => { ev.stopPropagation(); if (idx >= 0) selectZone(idx); };
        z.addEventListener('click', go);
        z.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(e); }
        });
      });

      const prevBtn = fig.querySelector('.cit-fig-prev');
      const nextBtn = fig.querySelector('.cit-fig-next');
      if (prevBtn) prevBtn.addEventListener('click', () => selectZone(cur - 1));
      if (nextBtn) nextBtn.addEventListener('click', () => selectZone(cur + 1));
      selectZone(0);
    });
  }

  function initGifControls() {
    const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.querySelectorAll('img[data-gif-pause="1"]').forEach(img => {
      if (img.dataset.gifReady === '1') return;
      img.dataset.gifReady = '1';
      const wrap = document.createElement('div');
      wrap.className = 'cit-gif-wrap';
      img.parentNode.insertBefore(wrap, img);
      wrap.appendChild(img);

      const canvas = document.createElement('canvas');
      canvas.className = 'cit-gif-poster';
      canvas.setAttribute('aria-hidden', 'true');
      wrap.appendChild(canvas);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cit-gif-btn no-print';
      btn.setAttribute('aria-pressed', 'false');
      btn.textContent = '❚❚ Pausar';
      wrap.appendChild(btn);

      let paused = false;
      function drawFrame() {
        const w = img.naturalWidth || img.clientWidth || 640;
        const h = img.naturalHeight || img.clientHeight || 360;
        if (!w || !h) return false;
        canvas.width = w;
        canvas.height = h;
        try {
          canvas.getContext('2d').drawImage(img, 0, 0, w, h);
          return true;
        } catch (_) {
          return false;
        }
      }
      function setPaused(next) {
        if (next) {
          const ok = drawFrame();
          if (!ok) {
            if (window.showToast) window.showToast('No fue posible capturar el fotograma en este navegador.');
            return;
          }
          paused = true;
          wrap.classList.add('is-paused');
          btn.setAttribute('aria-pressed', 'true');
          btn.textContent = '▶ Reanudar';
        } else {
          paused = false;
          wrap.classList.remove('is-paused');
          btn.setAttribute('aria-pressed', 'false');
          btn.textContent = '❚❚ Pausar';
        }
      }
      btn.addEventListener('click', (e) => { e.stopPropagation(); setPaused(!paused); });
      if (prefersReduced) {
        if (img.complete) setPaused(true);
        else img.addEventListener('load', () => setPaused(true), { once: true });
      }
    });
  }

  window.initCitInteractiveMedia = function () {
    initInteractiveFigures();
    initGifControls();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', window.initCitInteractiveMedia);
  else window.initCitInteractiveMedia();
})();
