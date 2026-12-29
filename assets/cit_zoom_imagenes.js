/* Modal sobrio y accesible para ampliar, hacer zum (ratón y táctil) y descargar láminas */
(function () {
  let zoom = 1;
  let panX = 0;
  let panY = 0;
  let drag = false;
  let activePointerId = null;
  let startX = 0;
  let startY = 0;
  let lastFocus = null;
  let activeDownload = null;

  function ensureModal() {
    let m = document.getElementById('citMediaModal');
    if (m) return m;
    m = document.createElement('div');
    m.id = 'citMediaModal';
    m.className = 'cit-modal no-print';
    m.setAttribute('role', 'dialog');
    m.setAttribute('aria-modal', 'true');
    m.setAttribute('aria-labelledby', 'citModalTitle');
    m.innerHTML = `
      <div class="cit-modal-bar">
        <span id="citModalTitle" class="cit-modal-title">Vista ampliada</span>
        <div class="cit-modal-actions">
          <button type="button" class="btn btn-sm btn-header-ghost" id="citZoomOut" aria-label="Reducir ampliación">−</button>
          <span id="citZoomPct" class="mono" style="font-size:0.78rem;color:#e2e8f0;min-width:48px;text-align:center;">100 %</span>
          <button type="button" class="btn btn-sm btn-header-ghost" id="citZoomIn" aria-label="Ampliar vista">+</button>
          <button type="button" class="btn btn-sm btn-header-ghost" id="citZoomReset">Ajustar</button>
          <button type="button" class="btn-xls btn-sm" id="citModalDownload">Descargar imagen</button>
          <button type="button" class="btn btn-sm btn-header-primary" id="citModalClose">Cerrar (Esc)</button>
        </div>
      </div>
      <div id="citModalStage" class="cit-modal-stage">
        <div id="citModalViewport" class="cit-modal-viewport"></div>
      </div>
    `;
    document.body.appendChild(m);

    const vp = m.querySelector('#citModalViewport');
    const st = m.querySelector('#citModalStage');

    function applyTransform() {
      vp.style.transform = `translate(${panX}px, ${panY}px) scale(${zoom})`;
      m.querySelector('#citZoomPct').textContent = `${Math.round(zoom * 100)} %`;
    }
    m._reset = () => { zoom = 1; panX = 0; panY = 0; applyTransform(); };

    m.querySelector('#citZoomIn').addEventListener('click', () => { zoom = Math.min(3.5, zoom + 0.3); applyTransform(); });
    m.querySelector('#citZoomOut').addEventListener('click', () => { zoom = Math.max(0.6, zoom - 0.3); applyTransform(); });
    m.querySelector('#citZoomReset').addEventListener('click', m._reset);
    m.querySelector('#citModalClose').addEventListener('click', closeModal);
    m.querySelector('#citModalDownload').addEventListener('click', () => { if (activeDownload) activeDownload(); });

    st.addEventListener('wheel', e => {
      e.preventDefault();
      zoom = Math.min(3.5, Math.max(0.6, zoom + (e.deltaY < 0 ? 0.15 : -0.15)));
      applyTransform();
    }, { passive: false });

    st.addEventListener('pointerdown', e => {
      if (e.target.closest('button')) return;
      drag = true;
      activePointerId = e.pointerId;
      startX = e.clientX - panX;
      startY = e.clientY - panY;
      st.style.cursor = 'grabbing';
      if (st.setPointerCapture) try { st.setPointerCapture(e.pointerId); } catch (_) {}
    });
    st.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== activePointerId) return;
      panX = e.clientX - startX;
      panY = e.clientY - startY;
      applyTransform();
    });
    const endDrag = () => { drag = false; activePointerId = null; st.style.cursor = 'grab'; };
    st.addEventListener('pointerup', endDrag);
    st.addEventListener('pointercancel', endDrag);
    st.addEventListener('click', e => { if (e.target === st) closeModal(); });

    document.addEventListener('keydown', e => {
      if (m.style.display !== 'flex') return;
      if (e.key === 'Escape') { closeModal(); return; }
      if (e.key === 'Tab') {
        const focusables = m.querySelectorAll('button:not([disabled])');
        if (!focusables.length) return;
        const first = focusables[0], last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    return m;
  }

  function openModalFor(m) {
    lastFocus = document.activeElement;
    m._reset();
    m.style.display = 'flex';
    const closeBtn = m.querySelector('#citModalClose');
    if (closeBtn) closeBtn.focus();
  }

  function closeModal() {
    const m = document.getElementById('citMediaModal');
    if (m) m.style.display = 'none';
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
    lastFocus = null;
  }

  function triggerHrefDownload(href, name) {
    const a = document.createElement('a');
    a.href = href; a.download = name;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    window.showToast && window.showToast(`Imagen descargada: ${name}`);
  }

  function exportSvgWithRasterToPng(svgEl, baseImgUrl, outName) {
    const clone = svgEl.cloneNode(true);
    const vb = (svgEl.getAttribute('viewBox') || '0 0 1200 675').split(/\s+/).map(Number);
    const w = vb[2] || 1200, h = vb[3] || 675;
    clone.setAttribute('width', String(w));
    clone.setAttribute('height', String(h));

    const finishRender = finalSvgNode => {
      const xml = new XMLSerializer().serializeToString(finalSvgNode);
      const url = URL.createObjectURL(new Blob([xml], { type: 'image/svg+xml;charset=utf-8' }));
      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = w * 2; canvas.height = h * 2;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          triggerHrefDownload(canvas.toDataURL('image/png'), `${outName}.png`);
        } catch (err) {
          if (baseImgUrl) triggerHrefDownload(baseImgUrl, `${outName}.jpg`);
        }
        URL.revokeObjectURL(url);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        if (baseImgUrl) triggerHrefDownload(baseImgUrl, `${outName}.jpg`);
      };
      img.src = url;
    };

    const innerImg = clone.querySelector('image');
    if (innerImg && baseImgUrl) {
      fetch(baseImgUrl).then(r => r.blob()).then(blob => new Promise(res => {
        const rd = new FileReader(); rd.onloadend = () => res(rd.result); rd.readAsDataURL(blob);
      })).then(dataUrl => {
        innerImg.setAttribute('href', dataUrl);
        finishRender(clone);
      }).catch(() => { if (baseImgUrl) triggerHrefDownload(baseImgUrl, `${outName}.jpg`); });
    } else {
      finishRender(clone);
    }
  }

  window.abrirZoomSvg = function (selectorOrEl, titulo) {
    const svgEl = typeof selectorOrEl === 'string' ? document.querySelector(selectorOrEl) : selectorOrEl;
    if (!svgEl) return;
    const m = ensureModal();
    const vp = m.querySelector('#citModalViewport');
    vp.innerHTML = '';
    const clone = svgEl.cloneNode(true);
    clone.removeAttribute('id');
    clone.querySelectorAll('[onclick],[onkeydown]').forEach(el => {
      el.removeAttribute('onclick'); el.removeAttribute('onkeydown'); el.removeAttribute('tabindex');
    });
    const grad = clone.querySelector('#ublGrad');
    if (grad) {
      grad.setAttribute('id', 'ublGradModal');
      clone.querySelectorAll('[fill="url(#ublGrad)"]').forEach(el => el.setAttribute('fill', 'url(#ublGradModal)'));
    }
    clone.style.width = 'min(88vw, 1280px)';
    clone.style.height = 'auto';
    clone.style.maxHeight = '82vh';
    clone.style.background = '#ffffff';
    vp.appendChild(clone);
    m.querySelector('#citModalTitle').textContent = titulo || svgEl.dataset.zoomTitle || 'Esquema ampliado';
    const baseImg = svgEl.dataset.baseImg || null;
    const fname = (titulo || 'Esquema_RMS').replace(/[^\w\-]+/g, '_').slice(0, 56);
    activeDownload = () => exportSvgWithRasterToPng(svgEl, baseImg, fname);
    openModalFor(m);
  };

  window.abrirZoomImg = function (imgEl) {
    if (!imgEl || !imgEl.src) return;
    const m = ensureModal();
    const vp = m.querySelector('#citModalViewport');
    vp.innerHTML = '';
    const big = document.createElement('img');
    big.src = imgEl.src; big.alt = imgEl.alt || 'Imagen ampliada';
    big.style.maxWidth = '90vw'; big.style.maxHeight = '82vh'; big.style.borderRadius = '0.45rem'; big.style.background = '#ffffff';
    vp.appendChild(big);
    const titulo = imgEl.dataset.zoomTitle || imgEl.alt || 'Imagen del observatorio';
    m.querySelector('#citModalTitle').textContent = titulo;
    const ext = imgEl.src.split('.').pop().split('?')[0] || 'png';
    const fname = `${titulo.replace(/[^\w\-]+/g, '_').slice(0, 56)}.${ext}`;
    activeDownload = () => triggerHrefDownload(imgEl.src, fname);
    openModalFor(m);
  };

  function bindZoomAccessibility(el, fn) {
    el.setAttribute('tabindex', '0');
    el.setAttribute('role', 'button');
    el.title = 'Clic o Enter para ampliar, hacer zum o descargar';
    el.addEventListener('click', fn);
    el.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('img.cit-zoomable, .card img').forEach(img => {
      if (img.closest('.leaflet-container')) return;
      img.classList.add('cit-zoomable');
      bindZoomAccessibility(img, () => window.abrirZoomImg(img));
    });
    document.querySelectorAll('svg.cit-zoomable').forEach(svg => {
      if (svg.dataset.interactiveFig === '1') return;
      bindZoomAccessibility(svg, () => window.abrirZoomSvg(svg, svg.dataset.zoomTitle));
    });
  });
})();
