/* Quiet desk life. Entirely decorative; never reads or writes investigation state. */
(() => {
  'use strict';
  if (window.AuroraAmbientLife) return;
  const mobile = matchMedia('(max-width:760px)');
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const listeners = new AbortController();
  const timers = new Map();
  const effects = new Set();
  const stats = { walks: 0, folderEvents: 0, randomCycles: 0, moth: 0, steam: 0, pencil: 0 };
  const overlay = document.createElement('div');
  overlay.id = 'aurora-ambient-life';
  overlay.className = 'ambient-life-overlay';
  overlay.setAttribute('aria-hidden', 'true');
  overlay.setAttribute('inert', '');
  const trail = document.createElement('div');
  trail.className = 'ambient-life-trail';
  const prints = Array.from({ length: 12 }, (_, index) => {
    const print = document.createElement('span');
    print.className = 'ambient-bootprint';
    print.dataset.foot = index % 2 ? 'right' : 'left';
    print.style.setProperty('--ambient-step-delay', `${index * 125}ms`);
    // Original boot sole, with a round toe, a separated heel and short lug marks.
    print.innerHTML = '<svg viewBox="0 0 32 70" aria-hidden="true" focusable="false"><path class="ambient-sole-body" d="M16 3C8 3 4 10 4 21c0 11 3 20 7 28l13-2c3-8 5-18 5-27C29 9 24 3 16 3ZM11 54l-1 10c0 3 3 4 8 3l8-2 1-13Z"/><path class="ambient-sole-tread" d="m9 14 13-1M8 21l16-1M9 29l14-1m-12 9 11-2m-9 7 8-2m-8 18 10-2m-10 7 9-2M16 8l1 36"/></svg>';
    trail.append(print);
    return print;
  });
  const moth = document.createElement('div');
  moth.className = 'ambient-moth';
  moth.dataset.ambientDetail = 'moth';
  moth.innerHTML = '<svg viewBox="0 0 36 24" aria-hidden="true" focusable="false"><path class="ambient-moth-left" d="M17 12C9-2 0 1 4 13c1 6 8 7 13 1Z"/><path class="ambient-moth-right" d="M19 12C27-2 36 1 32 13c-1 6-8 7-13 1Z"/><path class="ambient-moth-body" d="m18 8-1 12h2L18 8Zm-1 1-4-5m6 5 4-5"/></svg>';
  const steam = document.createElement('div');
  steam.className = 'ambient-coffee-steam';
  steam.dataset.ambientDetail = 'steam';
  steam.innerHTML = '<svg viewBox="0 0 100 104" aria-hidden="true" focusable="false"><g class="ambient-steam-cup"><path d="M-8 74C5 60 39 61 47 76c7 14-2 27-9 33H-8Z"/><path class="ambient-coffee-rim" d="M-5 75c11-12 41-12 49 1-8 10-37 12-49-1Z"/><path class="ambient-coffee-handle" d="M42 77c22-5 27 16 4 18"/></g><g class="ambient-steam-curls"><path d="M16 60c-9-13 11-16 3-29M31 58c-7-10 10-15 3-25"/></g></svg>';
  const pencil = document.createElement('div');
  pencil.className = 'ambient-pencil';
  pencil.dataset.ambientDetail = 'pencil';
  pencil.innerHTML = '<svg viewBox="0 0 100 14" aria-hidden="true" focusable="false"><path class="ambient-pencil-wood" d="m0 7 17-6v12Z"/><path class="ambient-pencil-tip" d="m0 7 7-3v6Z"/><path class="ambient-pencil-paint" d="M17 1h77v12H17Z"/><path class="ambient-pencil-line" d="M18 5h75M18 10h75"/><path class="ambient-pencil-end" d="M94 1h5v12h-5Z"/></svg>';
  overlay.append(trail, moth, steam, pencil);
  document.body.append(overlay);
  let destroyed = false;
  let eligible = !mobile.matches && !reduced.matches;
  let visible = document.visibilityState === 'visible';
  let loadWalkStarted = false;
  let walkActive = false;
  let activePrintCount = 0;
  let lastPath = null;
  const recentPaths = [];
  let lastWalkReason = null;
  let lastFolder = null;
  let nextRandomDelay = null;
  let lastAccentTime = -Infinity;
  let lastPencilTime = -Infinity;
  const canRun = () => !destroyed && eligible && visible;

  function cancelTimer(name) {
    const timer = timers.get(name);
    if (!timer) return;
    if (timer.handle !== null) clearTimeout(timer.handle);
    timers.delete(name);
  }
  function arm(timer) {
    if (!canRun() || timer.handle !== null) return;
    timer.startedAt = performance.now();
    timer.handle = setTimeout(() => {
      timer.handle = null;
      if (!canRun()) { timer.remaining = 0; return; }
      timers.delete(timer.name);
      timer.callback();
    }, timer.remaining);
  }
  function scheduleTimer(name, delay, callback) {
    cancelTimer(name);
    const timer = { name, remaining: delay, startedAt: 0, handle: null, callback };
    timers.set(name, timer);
    arm(timer);
  }
  function remaining(timer) {
    return Math.max(0, timer.remaining - (timer.handle === null ? 0 : performance.now() - timer.startedAt));
  }
  function pauseTimers() {
    for (const timer of timers.values()) {
      if (timer.handle !== null) {
        timer.remaining = remaining(timer);
        clearTimeout(timer.handle);
        timer.handle = null;
      }
    }
  }
  function resumeTimers() { for (const timer of timers.values()) arm(timer); }
  function stopWalk() {
    cancelTimer('walk-end');
    walkActive = false;
    activePrintCount = 0;
    trail.classList.remove('is-walking');
  }
  function clearDetail(kind) {
    cancelTimer(`detail-${kind}`);
    effects.delete(kind);
    ({ moth, steam, pencil })[kind]?.classList.remove('is-active');
  }
  function clearVisuals() {
    stopWalk();
    for (const kind of ['moth', 'steam', 'pencil']) clearDetail(kind);
  }
  function positionWalk(reason) {
    const width = innerWidth;
    const height = innerHeight;
    const limit = (value, min, max) => Math.max(min, Math.min(max, value));
    const random = (min, max) => min + Math.random() * (max - min);
    const reverse = stats.walks % 2 === 0;
    const phase = ((stats.walks + 1) * .61803398875) % 1;
    let count = 12;
    let startX = width * (reverse ? random(.8, .91) : random(.07, .19));
    let endX = width * (reverse ? random(.24, .4) : random(.61, .8));
    let startY = height * random(.8, .91);
    let endY = Math.max(72, height * random(.12, .29));
    let target = 'desk';
    if (reason === 'folder-open') {
      const file = document.querySelector('.desk-file-toolbar') || document.querySelector('.desk-open-file:not([hidden])');
      const rect = file?.getBoundingClientRect();
      if (rect?.width && rect?.height) {
        count = 6 + Math.floor(Math.random() * 3);
        endX = limit(rect.left + rect.width * .5 + random(-20, 20), 32, width - 48);
        endY = limit(rect.top - 20 + random(-8, 8), 40, height - 64);
        startX = width * (reverse ? random(.85, .93) : random(.06, .14));
        startY = limit(endY + (endY < 120 ? 1 : -1) * height * random(.15, .24), 24, height - 64);
        target = 'file';
      }
    }
    // Counter-based subpixel drift also keeps paths distinct with a seeded RNG.
    startX += phase * 7;
    let key = [count, startX, startY, endX, endY].map(n => Number(n).toFixed(2)).join(':');
    for (let attempt = 0; recentPaths.includes(key) && attempt < 64; attempt++) {
      startX += .11;
      endX = limit(endX + (reverse ? -1.37 : 1.37), 24, width - 40);
      endY = limit(endY + .73, 24, height - 48);
      key = [count, startX, startY, endX, endY].map(n => Number(n).toFixed(2)).join(':');
    }
    recentPaths.push(key);
    if (recentPaths.length > 64) recentPaths.shift();
    lastPath = { startX, startY, endX, endY, count, target, key };
    activePrintCount = count;
    const dx = endX - startX;
    const dy = endY - startY;
    const distance = Math.hypot(dx, dy) || 1;
    const nx = -dy / distance;
    const ny = dx / distance;
    const angle = Math.atan2(dy, dx) * 180 / Math.PI + 90;
    prints.forEach((print, index) => {
      print.hidden = index >= count;
      if (index >= count) return;
      const fraction = index / (count - 1);
      const side = index % 2 ? 11 : -11;
      print.style.setProperty('--ambient-step-x', `${startX + dx * fraction + nx * side}px`);
      print.style.setProperty('--ambient-step-y', `${startY + dy * fraction + ny * side}px`);
      print.style.setProperty('--ambient-step-angle', `${angle + (index % 2 ? 5 : -5)}deg`);
    });
    trail.dataset.reason = reason;
  }
  function triggerWalk(reason = 'manual') {
    if (!canRun()) return false;
    // A new trigger reuses the same pool, never adds a second trail or extra nodes.
    stopWalk();
    positionWalk(String(reason));
    void trail.offsetWidth;
    trail.classList.add('is-walking');
    walkActive = true;
    stats.walks++;
    lastWalkReason = String(reason);
    scheduleTimer('walk-end', 6000, stopWalk);
    return true;
  }
  function triggerDetail(kind) {
    if (!canRun() || !['moth', 'steam', 'pencil'].includes(kind)) return false;
    // Only one accent is visible at a time; the footprints have their own bounded pool.
    for (const active of [...effects]) clearDetail(active);
    const node = ({ moth, steam, pencil })[kind];
    node.classList.remove('is-active');
    void node.offsetWidth;
    node.classList.add('is-active');
    effects.add(kind);
    stats[kind]++;
    lastAccentTime = performance.now();
    if (kind === 'pencil') lastPencilTime = performance.now();
    scheduleTimer(`detail-${kind}`, kind === 'pencil' ? 1000 : 5200, () => clearDetail(kind));
    return true;
  }
  function scheduleRandom() {
    if (destroyed) return;
    nextRandomDelay = 25000 + Math.floor(Math.random() * 15001);
    scheduleTimer('random-walk', nextRandomDelay, () => {
      stats.randomCycles++;
      // Keep native modal reading calm; the next normal interval remains scheduled.
      if (!document.querySelector('dialog[open]')) {
        triggerWalk('random');
        if (performance.now() - lastAccentTime > 60000 && Math.random() < .32) triggerDetail(Math.random() < .5 ? 'moth' : 'steam');
      }
      scheduleRandom();
    });
  }
  function refresh() {
    if (destroyed) return;
    const previousEligible = eligible;
    eligible = !mobile.matches && !reduced.matches;
    visible = document.visibilityState === 'visible';
    overlay.hidden = !eligible;
    overlay.classList.toggle('is-paused', !canRun());
    overlay.dataset.ambientEnabled = String(eligible);
    overlay.dataset.ambientPaused = String(!canRun());
    if (!canRun()) {
      pauseTimers();
      // A media preference change cancels motion completely. A hidden tab merely pauses it.
      if (!eligible && previousEligible) clearVisuals();
      return;
    }
    if (!loadWalkStarted) {
      loadWalkStarted = true;
      triggerWalk('load');
    }
    if (!timers.has('random-walk')) scheduleRandom();
    resumeTimers();
  }
  function onFolderOpen(event) {
    stats.folderEvents++;
    lastFolder = event.detail?.folder || event.detail?.name || null;
    if (!canRun()) return;
    triggerWalk('folder-open');
    if (performance.now() - lastPencilTime > 8000) triggerDetail('pencil');
  }
  document.addEventListener('visibilitychange', refresh, { signal: listeners.signal });
  document.addEventListener('aurora:folder-open', onFolderOpen, { signal: listeners.signal });
  window.addEventListener('resize', refresh, { signal: listeners.signal });
  mobile.addEventListener('change', refresh);
  reduced.addEventListener('change', refresh);
  function getState() {
    return {
      enabled: eligible && !destroyed,
      paused: !canRun(),
      visible,
      destroyed,
      footprintCount: destroyed ? 0 : prints.length,
      poolCapacity: prints.length,
      activeFootprints: walkActive ? activePrintCount : 0,
      lastPath: lastPath ? { ...lastPath } : null,
      activeEffects: [...effects],
      timerCount: timers.size,
      runningTimerCount: [...timers.values()].filter(timer => timer.handle !== null).length,
      timers: [...timers.values()].map(timer => ({ name: timer.name, remainingMs: Math.round(remaining(timer)), running: timer.handle !== null })),
      nextRandomDelayMs: nextRandomDelay,
      nextRandomInMs: timers.has('random-walk') ? Math.round(remaining(timers.get('random-walk'))) : null,
      lastWalkReason,
      lastFolder,
      counters: { ...stats }
    };
  }
  function destroy() {
    if (destroyed) return;
    destroyed = true;
    listeners.abort();
    mobile.removeEventListener('change', refresh);
    reduced.removeEventListener('change', refresh);
    for (const name of [...timers.keys()]) cancelTimer(name);
    effects.clear();
    walkActive = false;
    overlay.remove();
  }
  window.AuroraAmbientLife = { getState, triggerWalk, triggerDetail, refresh, destroy };
  refresh();
})();
