/* Esquema interactivo vectorial de portada: Corte atmosférico vivo (A+B: pulso SVG + 2 tiempos por panel) */
(function () {
  'use strict';

  const MODES = {
    dia: {
      skyTop: '#0d294a', skyMid: '#1a4973', skyBot: '#2d628c',
      curveLabel: 'Perfil piel superficial SUHI (~10:30 h · Landsat 30 m)',
      curveColor: '#f87171',
      curvePath: 'M 40 286 C 110 286, 150 264, 200 248 C 250 232, 275 180, 320 174 C 365 168, 390 218, 432 232 C 460 240, 476 280, 502 278 C 528 276, 548 220, 590 206 C 640 190, 680 176, 730 172',
      domeOpacity: 0.22,
      invOpacity: 0,
      orbType: 'sun',
      summary: 'Bajo sol directo, los techos industriales (Quilicura +5,5 °C) superan al aire; los parques caen y el secano se recalienta sobre la ciudad (−3,6 °C frente a cerros secos).',
      metrics: {
        valle: 'Referencia rural · cota 520 m',
        borde: 'Frentes +3,28 °C/déc en valle irrigado',
        industria: 'SUHI día +5,50 °C (Quilicura)',
        canon: 'SUHI día +1,26 °C (Providencia)',
        domo: 'Aire 2 m aún moderado',
        oasis: 'Oasis LL −1,35 °C · −0,91 °C/+0,10 NDVI',
      },
    },
    noche: {
      skyTop: '#040a14', skyMid: '#09182b', skyBot: '#122943',
      curveLabel: 'Burbuja de aire CLUHI (~01:30 h) y MODIS noche (1 km)',
      curveColor: '#fb923c',
      curvePath: 'M 40 294 C 115 292, 165 278, 225 256 C 285 234, 330 208, 390 194 C 445 182, 472 232, 502 236 C 534 240, 560 198, 598 206 C 648 216, 682 274, 730 288',
      domeOpacity: 0.90,
      invOpacity: 0,
      orbType: 'moon',
      summary: 'Tras el ocaso desaparece la paradoja del secano (+0,29 °C) y el calor atrapado se concentra en los cañones edificados del eje centro-oriente (Providencia +4,04 °C; CLUHI P95 +6,59 °C).',
      metrics: {
        valle: 'Enfriamiento radiativo rápido',
        borde: 'Pulso P90 nocturno (5 días)',
        industria: 'Bodegas liberan calor menor',
        canon: 'MODIS noche +4,04 °C (Providencia)',
        domo: 'CLUHI +2,54 °C medio · P95 +6,59 °C',
        oasis: 'Corredor fresco local de madrugada',
      },
    },
    invierno: {
      skyTop: '#0a192c', skyMid: '#18324d', skyBot: '#294969',
      curveLabel: 'Tapa de inversión térmica invernal (mayo–agosto, 71,4 %)',
      curveColor: '#38bdf8',
      curvePath: 'M 40 264 C 120 264, 180 260, 250 256 C 340 252, 450 250, 540 248 C 610 246, 675 232, 730 218',
      domeOpacity: 0.42,
      invOpacity: 0.92,
      orbType: 'inv',
      summary: 'En el 71,4 % de las madrugadas invernales, aire frío queda confinado bajo ~1.000 m entre cerro Lo Prado (1.068 m) y Pudahuel (474 m), con +3,91 °C medios de inversión.',
      metrics: {
        valle: 'Drenaje frío nocturno al fondo',
        borde: 'SUHI JJA estable (p = 0,466)',
        industria: 'Calentamiento urbano +2,12 °C',
        canon: 'Gradiente inv. +2,82 °C/km',
        domo: 'Inversión +3,91 °C (08 h: +4,68 °C)',
        oasis: 'Ventilación bloqueada bajo 1.000 m',
      },
    },
  };

  // Cada nodo tiene 2 actos intrapanel (1/2 Magnitud con conteo animado; 2/2 Contraste/impacto)
  const NODES = {
    valle: {
      kicker: '1 · Línea base',
      title: 'Valle agrícola irrigado (cero rural)',
      href: 'monografia.html?cap=sec2',
      cta: 'Ir al capítulo 2 (red DMC) →',
      beats: [
        { num: { to: 520, dec: 0, pre: 'Cota ', suf: ' m s. n. m.' }, desc: 'Las 20 estaciones DMC se clasificaron con 5 variables territoriales y se nivelaron a 520 m para aislar urbanización de altitud andina.' },
        { num: { to: 77, dec: 0, pre: '', suf: ' años de serie DMC' }, desc: 'En la madrugada estival, los polos fríos nocturnos siguen fuera de la ciudad: San Pedro (−1,82 °C), Melipilla (−1,35 °C) y Talagante (−1,07 °C).' },
      ],
    },
    borde: {
      kicker: '2 · Frontera de expansión',
      title: 'Borde periurbano del Gran Santiago',
      href: 'monografia.html?cap=sec7#sec8MapPronAnchor',
      cta: 'Ver pronóstico y fronteras (Cap. 7) →',
      beats: [
        { num: { to: 13260, dec: 0, pre: '', suf: ' ha en frontera GS' }, desc: 'Quintil superior de susceptibilidad de coalescencia en el borde contiguo del Gran Santiago, junto con la ventana sinóptica de 5 días.' },
        { num: { to: 0.950, dec: 3, pre: 'ROC-AUC ', suf: ' (fuera de muestra)' }, desc: 'Validación temporal disjunta (1994–2011 → 2014–2026) sin fuga censal: captura el 96,3 % de las transiciones reales.' },
      ],
    },
    industria: {
      kicker: '3 · Piel diurna (30 m)',
      title: 'Polos industriales y núcleos internos',
      href: 'visor.html?var=suhi_irr',
      cta: 'Explorar visor H3 →',
      beats: [
        { num: { to: 5.50, dec: 2, pre: '+', suf: ' °C (Quilicura día)' }, desc: 'Techumbres industriales del eje norponiente encabezan el exceso radiativo diurno frente al valle agrícola irrigado (MODIS 1 km día; hasta +8,18 °C en corte Landsat 30 m 2026).' },
        { num: { to: 2768.0, dec: 1, pre: 'Isla mayor ', suf: ' ha' }, desc: 'Entre 1994 y 2026 las macroislas regionales se fundieron de 32 a 12 componentes y el núcleo dominante duplicó su extensión.' },
      ],
    },
    canon: {
      kicker: '4 · Calor nocturno (1 km)',
      title: 'Cañón edificado del eje centro-oriente',
      href: 'monografia.html?cap=sec3#sec4MapNocheAnchor',
      cta: 'Ver mapa MODIS noche (Cap. 3) →',
      beats: [
        { num: { to: 4.04, dec: 2, pre: '+', suf: ' °C (Providencia noche)' }, desc: 'Tras el ocaso el máximo térmico migra desde la periferia industrial hacia los cañones edificados: Ñuñoa (+3,31 °C) y Las Condes (+2,83 °C).' },
        { num: { to: 0.9478, dec: 4, pre: 'r = ', suf: ' vs. aire 00–05 h' }, desc: '27 años de MODIS nocturno (2000–2026) confirman un estrecho acoplamiento con la temperatura del aire registrada en estaciones DMC.' },
      ],
    },
    domo: {
      kicker: '5 · Atmósfera y escalas',
      title: 'Domo urbano, Fourier e inversión andina',
      href: 'monografia.html?cap=sec4',
      cta: 'Ir al capítulo 4 (atmósfera) →',
      beats: [
        { num: { to: 3.91, dec: 2, pre: '+', suf: ' °C inversión media' }, desc: 'En el 71,4 % de las madrugadas invernales, el aire frío queda confinado bajo ~1.000 m entre cerro Lo Prado (1.068 m) y Pudahuel (474 m).' },
        { num: { to: 4.68, dec: 2, pre: '+', suf: ' °C a las 08:00 h' }, desc: 'La onda estacional suavizada exhibe +2,72 días de retardo de Fourier; se integra junto con wavelet COI y series NOAA (1950–2026).' },
      ],
    },
    oasis: {
      kicker: '6 · Islas de frío y mitigación',
      title: 'Oasis vegetados, sombra y cartera E3',
      href: 'monografia.html?cap=sec3#sec6CoolAnchor',
      cta: 'Ver islas de frío (Cap. 3) →',
      beats: [
        { num: { to: -1.35, dec: 2, pre: '', suf: ' °C (Oasis LL)' }, desc: '3.250 ha vegetadas en el Gran Santiago (50.844 hab.) contrastan con la sombra de cañón (LH: 88,1 % impermeable), que puede revertir de noche.' },
        { num: { to: 273, dec: 0, pre: '', suf: ' cálidas vs. 3 frías' }, desc: 'Asimetría extrema Gi* (p < 0,01): los oasis retroceden −4.678,9 ha bajo olas de calor; la cartera E3 prioriza 22.921,1 ha.' },
      ],
    },
  };

  const SLIDES = [
    { mode: 'noche',    node: 'canon'     },
    { mode: 'dia',      node: 'industria' },
    { mode: 'dia',      node: 'oasis'     },
    { mode: 'invierno', node: 'domo'      },
    { mode: 'noche',    node: 'valle'     },
    { mode: 'invierno', node: 'borde'     },
  ];
  const BEAT_MS = 3200; // 2 actos × 3,2 s = 6,4 s por panel

  let curMode = 'noche';
  let curNode = 'canon';
  let slideIdx = 0;
  let beatIdx = 0;
  let userPaused = false;
  let hoverPaused = false;
  let timerId = null;
  let countRaf = null;
  let progressEl = null;
  let hexCursorEl = null;
  let hexSvgBase = null;
  let hexSvgLit = null;
  let toggleBtn = null;
  let beatPill = null;

  function formatMetric(val, dec, pre, suf) {
    const absStr = Math.abs(val).toFixed(dec);
    const parts = absStr.split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    const numTxt = (val < 0 ? '−' : '') + parts.join(',');
    return `${pre || ''}${numTxt}${suf || ''}`;
  }

  function animateMetric(el, spec, doAnim) {
    if (!el || !spec) return;
    if (countRaf !== null) {
      window.cancelAnimationFrame(countRaf);
      countRaf = null;
    }
    if (!doAnim || userPaused || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) {
      el.textContent = formatMetric(spec.to, spec.dec, spec.pre, spec.suf);
      return;
    }
    const start = performance.now();
    const dur = 680;
    const step = (now) => {
      const t = Math.max(0, Math.min(1, (now - start) / dur));
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = formatMetric(spec.to * eased, spec.dec, spec.pre, spec.suf);
      if (t < 1) {
        countRaf = window.requestAnimationFrame(step);
      } else {
        el.textContent = formatMetric(spec.to, spec.dec, spec.pre, spec.suf);
        countRaf = null;
      }
    };
    countRaf = window.requestAnimationFrame(step);
  }

  function syncModeButtons(mode) {
    document.querySelectorAll('.inicio-mode-btn').forEach(b => {
      const attr = b.getAttribute('onclick') || '';
      const on = attr.includes(`'${mode}'`);
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function flashFade(el) {
    if (!el) return;
    el.classList.remove('is-fading');
    void el.offsetWidth;
    el.classList.add('is-fading');
  }

  function hexLerpRgb(c1, c2, t) {
    const k = Math.max(0, Math.min(1, t));
    return `rgb(${Math.round(c1[0] + (c2[0] - c1[0]) * k)},${Math.round(c1[1] + (c2[1] - c1[1]) * k)},${Math.round(c1[2] + (c2[2] - c1[2]) * k)})`;
  }

  function hexThermalColor(v, mode) {
    const t = Math.max(0, Math.min(1, v));
    if (mode === 'invierno') {
      const stops = [[14, 116, 144], [56, 189, 248], [100, 147, 181], [245, 158, 11]];
      if (t < 0.35) return hexLerpRgb(stops[0], stops[1], t / 0.35);
      if (t < 0.72) return hexLerpRgb(stops[1], stops[2], (t - 0.35) / 0.37);
      return hexLerpRgb(stops[2], stops[3], (t - 0.72) / 0.28);
    }
    const stops = [[14, 116, 144], [52, 211, 153], [245, 158, 11], [251, 146, 60], [239, 68, 68]];
    if (t < 0.24) return hexLerpRgb(stops[0], stops[1], t / 0.24);
    if (t < 0.50) return hexLerpRgb(stops[1], stops[2], (t - 0.24) / 0.26);
    if (t < 0.76) return hexLerpRgb(stops[2], stops[3], (t - 0.50) / 0.26);
    return hexLerpRgb(stops[3], stops[4], (t - 0.76) / 0.24);
  }

  function thermalValueAt(u, mode) {
    if (mode === 'dia') {
      return 0.14
        + 0.86 * Math.exp(-Math.pow(u - 0.41, 2) / 0.018)
        + 0.56 * Math.exp(-Math.pow(u - 0.78, 2) / 0.022)
        + 0.54 * Math.exp(-Math.pow(u - 0.94, 2) / 0.015)
        - 0.48 * Math.exp(-Math.pow(u - 0.66, 2) / 0.0038);
    }
    if (mode === 'invierno') {
      return 0.16
        + 0.22 * Math.exp(-Math.pow(u - 0.55, 2) / 0.06)
        + 0.56 * Math.exp(-Math.pow(u - 0.93, 2) / 0.022);
    }
    // noche (default): valle frío -> cúpula cálida centro-oriente -> Andes fríos
    return 0.10
      + 0.42 * Math.exp(-Math.pow(u - 0.38, 2) / 0.022)
      + 0.86 * Math.exp(-Math.pow(u - 0.58, 2) / 0.022)
      + 0.84 * Math.exp(-Math.pow(u - 0.77, 2) / 0.018)
      - 0.36 * Math.exp(-Math.pow(u - 0.66, 2) / 0.0032);
  }

  function buildHexStripSvg(isLit) {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 760 26');
    svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
    svg.setAttribute('class', isLit ? 'inicio-hex-svg is-lit' : 'inicio-hex-svg is-base');
    const r = 8.4;
    const dx = r * Math.sqrt(3);
    const dy = r * 1.5;
    for (let row = 0; row < 2; row++) {
      const cy = 6.8 + row * dy;
      const off = row % 2 === 1 ? dx * 0.5 : 0;
      for (let cx = 6 + off; cx <= 756; cx += dx) {
        const poly = document.createElementNS(NS, 'polygon');
        const pts = [];
        for (let k = 0; k < 6; k++) {
          const ang = (60 * k - 30) * (Math.PI / 180);
          pts.push(`${(cx + (r - 0.85) * Math.cos(ang)).toFixed(1)},${(cy + (r - 0.85) * Math.sin(ang)).toFixed(1)}`);
        }
        poly.setAttribute('points', pts.join(' '));
        poly.dataset.u = (cx / 760).toFixed(4);
        poly.setAttribute('stroke-width', isLit ? '0.85' : '0.7');
        svg.appendChild(poly);
      }
    }
    return svg;
  }

  function syncHexStripColors(mode) {
    [hexSvgBase, hexSvgLit].forEach((svg, idx) => {
      if (!svg) return;
      const lit = idx === 1;
      svg.querySelectorAll('polygon').forEach(p => {
        const u = parseFloat(p.dataset.u || '0.5');
        const v = thermalValueAt(u, mode);
        const col = hexThermalColor(v, mode);
        p.setAttribute('fill', col);
        p.setAttribute('fill-opacity', lit ? String((0.52 + 0.40 * Math.max(0, Math.min(1, v))).toFixed(2)) : '0.26');
        p.setAttribute('stroke', col);
        p.setAttribute('stroke-opacity', lit ? '0.92' : '0.38');
      });
    });
  }

  function resetProgressBar(accentColor) {
    if (!progressEl) return;
    const isReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const startPct = beatIdx === 0 ? 0 : 50;
    const endPct = beatIdx === 0 ? 50 : 100;
    progressEl.style.transition = 'none';
    if (hexCursorEl) {
      hexCursorEl.style.transition = 'none';
      if (accentColor) hexCursorEl.style.setProperty('--hex-scan-col', accentColor);
    }
    if (isReduced || userPaused || hoverPaused || document.hidden) {
      const staticPct = isReduced ? 68 : (beatIdx === 0 ? 35 : 75);
      progressEl.style.clipPath = `inset(0 ${100 - staticPct}% 0 0)`;
      if (hexCursorEl) hexCursorEl.style.left = `${staticPct}%`;
      return;
    }
    progressEl.style.clipPath = `inset(0 ${100 - startPct}% 0 0)`;
    if (hexCursorEl) hexCursorEl.style.left = `${startPct}%`;
    void progressEl.offsetWidth;
    progressEl.style.transition = `clip-path ${BEAT_MS}ms linear`;
    progressEl.style.clipPath = `inset(0 ${100 - endPct}% 0 0)`;
    if (hexCursorEl) {
      hexCursorEl.style.transition = `left ${BEAT_MS}ms linear`;
      hexCursorEl.style.left = `${endPct}%`;
    }
  }

  function syncPulseOverlay() {
    const svg = document.getElementById('svgHeroAtmosfera');
    const curve = document.getElementById('svgThermalCurve');
    if (!svg || !curve) return;
    let pulse = document.getElementById('svgThermalPulse');
    if (!pulse) {
      pulse = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      pulse.setAttribute('id', 'svgThermalPulse');
      pulse.setAttribute('fill', 'none');
      pulse.setAttribute('stroke-width', '3.6');
      pulse.setAttribute('stroke-linecap', 'round');
      pulse.setAttribute('pathLength', '100');
      pulse.setAttribute('pointer-events', 'none');
      curve.insertAdjacentElement('afterend', pulse);
    }
    pulse.setAttribute('d', curve.getAttribute('d') || '');
    pulse.setAttribute('stroke', '#ffffff');
    pulse.classList.toggle('is-paused', userPaused || hoverPaused || document.hidden);
  }

  function ensureSonarRings() {
    document.querySelectorAll('#svgHeroAtmosfera [data-node]').forEach(g => {
      if (g.querySelector('.ini-sonar-ring')) return;
      const base = g.querySelector('.ini-ring');
      if (!base) return;
      const sonar = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      sonar.setAttribute('class', 'ini-sonar-ring');
      sonar.setAttribute('cx', base.getAttribute('cx') || '0');
      sonar.setAttribute('cy', base.getAttribute('cy') || '0');
      sonar.setAttribute('r', base.getAttribute('r') || '12');
      g.insertBefore(sonar, base);
    });
  }

  function clearTimer() {
    if (timerId !== null) {
      window.clearTimeout(timerId);
      timerId = null;
    }
  }

  function scheduleNext() {
    clearTimer();
    const m = MODES[curMode] || MODES.noche;
    resetProgressBar(m.curveColor);
    const pulse = document.getElementById('svgThermalPulse');
    if (pulse) pulse.classList.toggle('is-paused', userPaused || hoverPaused || document.hidden);
    if (userPaused || hoverPaused || document.hidden) return;
    timerId = window.setTimeout(() => {
      if (beatIdx === 0) {
        beatIdx = 1;
        updateDetail(true);
        scheduleNext();
      } else {
        beatIdx = 0;
        slideIdx = (slideIdx + 1) % SLIDES.length;
        const next = SLIDES[slideIdx];
        applySlide(next.mode, next.node, true);
      }
    }, BEAT_MS);
  }

  function updateToggleUI() {
    if (!toggleBtn) return;
    toggleBtn.textContent = userPaused ? '▶' : '‖';
    toggleBtn.setAttribute('aria-pressed', userPaused ? 'true' : 'false');
    toggleBtn.setAttribute('aria-label', userPaused ? 'Reanudar carrusel' : 'Pausar carrusel');
    toggleBtn.setAttribute('title', userPaused ? 'Reanudar carrusel automático' : 'Pausar carrusel automático');
  }

  function updateDetail(animate) {
    const n = NODES[curNode] || NODES.canon;
    const beat = n.beats[beatIdx] || n.beats[0];
    const kEl = document.getElementById('iniNodeKicker');
    const tEl = document.getElementById('iniNodeTitle');
    const vEl = document.getElementById('iniNodeMetric');
    const dEl = document.getElementById('iniNodeDesc');
    const aEl = document.getElementById('iniNodeLink');
    if (kEl) kEl.textContent = n.kicker;
    if (tEl) tEl.textContent = n.title;
    if (beatPill) beatPill.textContent = `${beatIdx + 1}/2`;
    if (dEl) {
      dEl.textContent = beat.desc;
      if (animate) flashFade(dEl);
    }
    if (aEl) { aEl.href = n.href; aEl.textContent = n.cta; }
    animateMetric(vEl, beat.num, animate);
    if (animate && vEl) flashFade(vEl);
    document.querySelectorAll('#svgHeroAtmosfera [data-node]').forEach(g => {
      g.classList.toggle('is-active', g.getAttribute('data-node') === curNode);
    });
  }

  function applySlide(mode, node, animate) {
    const modeChanged = mode !== curMode;
    curMode = mode;
    curNode = node;
    const m = MODES[mode];
    syncModeButtons(mode);
    const g1 = document.getElementById('skyStop1');
    const g2 = document.getElementById('skyStop2');
    const g3 = document.getElementById('skyStop3');
    if (g1) g1.setAttribute('stop-color', m.skyTop);
    if (g2) g2.setAttribute('stop-color', m.skyMid);
    if (g3) g3.setAttribute('stop-color', m.skyBot);

    const curve = document.getElementById('svgThermalCurve');
    const curveGlow = document.getElementById('svgThermalCurveGlow');
    if (curve) { curve.setAttribute('d', m.curvePath); curve.setAttribute('stroke', m.curveColor); }
    if (curveGlow) { curveGlow.setAttribute('d', m.curvePath); curveGlow.setAttribute('stroke', m.curveColor); }
    syncPulseOverlay();

    const dome = document.getElementById('svgDomeLayer');
    if (dome) dome.setAttribute('opacity', String(m.domeOpacity));
    const inv = document.getElementById('svgInvLayer');
    if (inv) inv.setAttribute('opacity', String(m.invOpacity));
    const sun = document.getElementById('svgSunOrb');
    const moon = document.getElementById('svgMoonOrb');
    if (sun) sun.setAttribute('opacity', m.orbType === 'sun' ? '1' : '0');
    if (moon) moon.setAttribute('opacity', m.orbType === 'moon' ? '1' : '0');

    const lbl = document.getElementById('svgModeCaption');
    if (lbl) lbl.textContent = m.curveLabel;
    syncHexStripColors(mode);
    const sum = document.getElementById('iniModeSummary');
    if (sum) {
      sum.textContent = m.summary;
      if (animate && modeChanged) flashFade(sum);
    }
    updateDetail(animate);
    scheduleNext();
  }

  window.setInicioModo = function (mode, btn) {
    if (!MODES[mode]) return;
    beatIdx = 0;
    const matchIdx = SLIDES.findIndex(s => s.mode === mode);
    if (matchIdx >= 0) slideIdx = matchIdx;
    const nextNode = btn && matchIdx >= 0 ? SLIDES[matchIdx].node : curNode;
    applySlide(mode, nextNode, Boolean(btn));
  };

  window.selInicioNodo = function (key) {
    if (!NODES[key]) return;
    beatIdx = 0;
    const matchIdx = SLIDES.findIndex(s => s.mode === curMode && s.node === key);
    if (matchIdx >= 0) slideIdx = matchIdx;
    curNode = key;
    updateDetail(true);
    scheduleNext();
  };

  function mountCarouselControls() {
    const modeBar = document.querySelector('.inicio-mode-bar');
    if (modeBar && !modeBar.querySelector('.inicio-carousel-toggle')) {
      toggleBtn = document.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.className = 'inicio-carousel-toggle';
      toggleBtn.addEventListener('click', () => {
        userPaused = !userPaused;
        updateToggleUI();
        scheduleNext();
      });
      modeBar.appendChild(toggleBtn);
      updateToggleUI();
    }
    const svg = document.getElementById('svgHeroAtmosfera');
    if (svg && !document.querySelector('.inicio-hex-track')) {
      const track = document.createElement('div');
      track.className = 'inicio-hex-track';
      track.setAttribute('aria-hidden', 'true');
      hexSvgBase = buildHexStripSvg(false);
      hexSvgLit = buildHexStripSvg(true);
      progressEl = document.createElement('div');
      progressEl.className = 'inicio-hex-reveal';
      progressEl.appendChild(hexSvgLit);
      hexCursorEl = document.createElement('div');
      hexCursorEl.className = 'inicio-hex-cursor';
      track.appendChild(hexSvgBase);
      track.appendChild(progressEl);
      track.appendChild(hexCursorEl);
      svg.insertAdjacentElement('afterend', track);
      syncHexStripColors(curMode);
    }
    const meta = document.querySelector('.inicio-detail-meta');
    if (meta && !meta.querySelector('.ini-beat-pill')) {
      beatPill = document.createElement('span');
      beatPill.className = 'ini-beat-pill';
      beatPill.textContent = '1/2';
      meta.appendChild(beatPill);
    }
    ensureSonarRings();
  }

  document.addEventListener('DOMContentLoaded', () => {
    const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) userPaused = true;

    document.querySelectorAll('#svgHeroAtmosfera [data-node]').forEach(g => {
      const k = g.getAttribute('data-node');
      g.setAttribute('tabindex', '0');
      g.setAttribute('role', 'button');
      g.addEventListener('click', () => window.selInicioNodo(k));
      g.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); window.selInicioNodo(k); }
      });
    });

    const stage = document.querySelector('.inicio-stage');
    if (stage) {
      stage.addEventListener('mouseenter', () => { hoverPaused = true; scheduleNext(); });
      stage.addEventListener('mouseleave', () => { hoverPaused = false; scheduleNext(); });
      stage.addEventListener('focusin', () => { hoverPaused = true; scheduleNext(); });
      stage.addEventListener('focusout', e => {
        if (!stage.contains(e.relatedTarget)) { hoverPaused = false; scheduleNext(); }
      });
    }
    document.addEventListener('visibilitychange', () => scheduleNext());

    mountCarouselControls();
    applySlide(SLIDES[0].mode, SLIDES[0].node, !reduceMotion);

    // Actualizar lectura NOAA desde data_visor/live_noaa.json (si está disponible)
    if (typeof fetch === 'function' && window.location.protocol !== 'file:') {
      fetch(`data_visor/live_noaa.json?t=${Math.floor(Date.now() / 1800000)}`, { cache: 'no-store' })
        .then(r => (r.ok ? r.json() : null))
        .then(n => {
          if (!n || typeof n.oni_anom_c !== 'number') return;
          const sgn = n.oni_anom_c >= 0 ? '+' : '−';
          const v = `${sgn}${Math.abs(n.oni_anom_c).toFixed(2).replace('.', ',')} °C`;
          const pulseEl = document.getElementById('homePulseNoaaVal');
          if (pulseEl) pulseEl.textContent = `${n.fase || 'ENOS'} ${v}`;
          const chip = document.querySelector('.inicio-enso-chip');
          if (chip) chip.textContent = `NOAA · ${n.fase || 'ENOS'} ${v}`;
        })
        .catch(() => {});
    }
  });
})();
