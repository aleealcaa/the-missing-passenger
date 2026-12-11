/* An optical lens for the whole case cover. It never reads or changes game state. */
(() => {
  'use strict';
  let dispose = () => {};
  const clamp = (value, min, max) => Math.max(min, Math.min(Math.max(min, max), value));

  function mount() {
    dispose();
    const cover = document.querySelector('#main > .hero');
    if (!cover) return;
    const controller = new AbortController();
    const signal = controller.signal;
    const host = document.createElement('div');
    host.className = 'aurora-cover-tool';
    host.innerHTML = '<div class="aurora-lens-window" aria-hidden="true"><div class="aurora-lens-content"></div></div><button type="button" class="aurora-lens-handle" aria-label="Move magnifier across the cover. Drag or use arrow keys. Press Enter to change magnification." title="Drag across the cover · Arrow keys move · Enter changes zoom"><span class="aurora-lens-grip" aria-hidden="true"></span></button>';
    const glass = host.querySelector('.aurora-lens-window');
    const content = host.querySelector('.aurora-lens-content');
    const handle = host.querySelector('button');
    // Three invisible calibration points provide the cover's actual affine plane,
    // including its rotation and any scaled/translated ancestors or page scrolling.
    const probes = [[0, 0], [100, 0], [0, 100]].map(([x, y]) => {
      const p = document.createElement('span');
      p.className = 'aurora-lens-probe';
      p.setAttribute('aria-hidden', 'true');
      p.style.left = `${x}px`;
      p.style.top = `${y}px`;
      cover.append(p);
      return p;
    });
    cover.append(host);
    let x = cover.clientWidth * .72;
    let y = Math.min(256, cover.clientHeight * .35);
    let zoom = 2;
    let dragging = false;
    let offsetX = 0;
    let offsetY = 0;
    let frame = 0;
    let active = true;

    function localPoint(clientX, clientY) {
      const [o, px, py] = probes.map(p => p.getBoundingClientRect());
      const ax = (px.left - o.left) / 100;
      const ay = (px.top - o.top) / 100;
      const bx = (py.left - o.left) / 100;
      const by = (py.top - o.top) / 100;
      const determinant = ax * by - ay * bx;
      if (Math.abs(determinant) < .00001) return { x, y };
      const dx = clientX - o.left;
      const dy = clientY - o.top;
      return { x: (dx * by - dy * bx) / determinant, y: (dy * ax - dx * ay) / determinant };
    }

    function paint() {
      if (!cover.isConnected || !active) return;
      const diameter = host.offsetWidth;
      const radius = diameter / 2;
      // Keep glass and the slanted handle on the paper, including at 320px.
      x = clamp(x, radius + 8, cover.clientWidth - radius - 36);
      y = clamp(y, radius + 8, cover.clientHeight - radius - 76);
      host.style.left = `${x}px`;
      host.style.top = `${y}px`;
      const centre = glass.clientWidth / 2;
      content.style.transform = `translate(${centre - x * zoom}px,${centre - y * zoom}px) scale(${zoom})`;
      host.dataset.zoom = String(zoom);
      host.dataset.coverX = x.toFixed(1);
      host.dataset.coverY = y.toFixed(1);
    }

    function refresh() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (!cover.isConnected) { dispose(); return; }
        const snapshot = cover.cloneNode(true);
        snapshot.querySelectorAll('.aurora-cover-tool,.aurora-lens-probe,.cover-magnifier').forEach(node => node.remove());
        snapshot.classList.add('aurora-cover-snapshot');
        snapshot.setAttribute('aria-hidden', 'true');
        snapshot.setAttribute('inert', '');
        snapshot.removeAttribute('id');
        snapshot.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
        snapshot.querySelectorAll('*').forEach(node => {
          [...node.attributes].filter(a => a.name.startsWith('data-') || a.name.startsWith('on') || ['for','aria-labelledby','aria-describedby'].includes(a.name)).forEach(a => node.removeAttribute(a.name));
          if (node.matches('a,button,input,textarea,select,[tabindex]')) node.setAttribute('tabindex', '-1');
        });
        snapshot.style.setProperty('width', `${cover.offsetWidth}px`, 'important');
        snapshot.style.setProperty('height', `${cover.offsetHeight}px`, 'important');
        content.replaceChildren(snapshot);
        paint();
      });
    }

    cover.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse' && !dragging) return;
      if (!dragging && event.target.closest('.aurora-lens-handle')) return;
      const point = localPoint(event.clientX, event.clientY);
      x = point.x - (dragging ? offsetX : 0);
      y = point.y - (dragging ? offsetY : 0);
      host.classList.add('is-inspecting');
      paint();
    }, { signal });
    cover.addEventListener('pointerleave', () => {
      if (!dragging && document.activeElement !== handle) host.classList.remove('is-inspecting');
    }, { signal });
    handle.addEventListener('pointerdown', event => {
      if (event.button !== 0) return;
      const point = localPoint(event.clientX, event.clientY);
      offsetX = point.x - x;
      offsetY = point.y - y;
      dragging = true;
      handle.setPointerCapture(event.pointerId);
      host.classList.add('is-inspecting');
      event.preventDefault();
    }, { signal });
    const release = () => { dragging = false; };
    handle.addEventListener('pointerup', release, { signal });
    handle.addEventListener('pointercancel', release, { signal });
    handle.addEventListener('lostpointercapture', release, { signal });
    handle.addEventListener('focus', () => host.classList.add('is-inspecting'), { signal });
    handle.addEventListener('blur', () => host.classList.remove('is-inspecting'), { signal });
    handle.addEventListener('click', () => { zoom = zoom === 2 ? 2.5 : 2; paint(); }, { signal });
    handle.addEventListener('keydown', event => {
      const step = event.shiftKey ? 40 : 16;
      const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
      if (moves[event.key]) {
        event.preventDefault();
        x += moves[event.key][0];
        y += moves[event.key][1];
        paint();
      }
      if (event.key === 'Escape') { host.classList.remove('is-inspecting'); handle.blur(); }
    }, { signal });
    const resize = new ResizeObserver(refresh);
    resize.observe(cover);
    const removal = new MutationObserver(() => { if (!cover.isConnected) dispose(); });
    removal.observe(cover.parentElement, { childList: true });
    cover.querySelectorAll('img').forEach(img => img.addEventListener('load', refresh, { signal }));
    window.addEventListener('resize', refresh, { signal });
    dispose = () => {
      if (!active) return;
      active = false;
      cancelAnimationFrame(frame);
      controller.abort();
      resize.disconnect();
      removal.disconnect();
      host.remove();
      probes.forEach(p => p.remove());
    };
    refresh();
    document.fonts?.ready.then(() => { if (active) refresh(); });
  }
  window.AuroraCoverLens = { mount, unmount: () => dispose() };
})();
