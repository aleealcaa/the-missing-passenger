/* Desk files: a presentation layer around the unchanged Aurora game renderer. */
(() => {
  'use strict';
  if (window.AuroraDeskFiles) return;
  const originalMain = document.getElementById('main');
  if (!originalMain) return;
  const definitions = [
    { id: 'evidence', name: 'Evidence room', subtitle: 'Photographs & documents' },
    { id: 'witnesses', name: 'Witnesses', subtitle: 'Accounts & interviews' },
    { id: 'timeline', name: 'Timeline', subtitle: 'Reconstruct the night' },
    { id: 'notebook', name: 'Your notebook', subtitle: 'Your working file' },
    { id: 'conclusion', name: 'Close case', subtitle: 'Your decision', chapter: 2 }
  ];
  const controller = new AbortController();
  const signal = controller.signal;
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const main = originalMain;
  const anchor = document.createComment('Aurora original main location');
  main.before(anchor);
  const shell = document.createElement('section');
  shell.className = 'desk-files-shell';
  shell.dataset.deskState = 'closed';
  shell.setAttribute('aria-label', 'Investigator desk');
  const folders = document.createElement('nav');
  folders.className = 'desk-files-folders';
  folders.setAttribute('aria-label', 'Case files on the desk');
  const folderNodes = new Map();
  for (const [index, item] of definitions.entries()) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'desk-file-folder';
    button.dataset.deskFolder = item.id;
    button.setAttribute('aria-label', `Open ${item.name} file`);
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-controls', 'desk-open-file');
    button.style.setProperty('--desk-file-index', index);
    button.style.setProperty('--desk-file-angle', `${[-6, 2, -2, 5, -4][index]}deg`);
    button.style.setProperty('--desk-file-aside', `${(index - 2) * 32}px`);
    const base = document.createElement('span');
    base.className = 'desk-folder-base';
    base.setAttribute('aria-hidden', 'true');
    const cover = document.createElement('span');
    cover.className = 'desk-folder-cover';
    const tab = document.createElement('span');
    tab.className = 'desk-folder-tab';
    tab.textContent = item.name;
    const code = document.createElement('span');
    code.className = 'desk-folder-code';
    code.textContent = `AURORA / FILE 07-${index + 1}`;
    const name = document.createElement('span');
    name.className = 'desk-folder-name';
    name.textContent = item.name;
    const subtitle = document.createElement('span');
    subtitle.className = 'desk-folder-subtitle';
    subtitle.textContent = item.subtitle;
    const stamp = document.createElement('span');
    stamp.className = 'desk-folder-stamp';
    stamp.dataset.deskFolderStatus = item.id;
    stamp.textContent = index === 0 ? 'START HERE' : 'CASE 07';
    const opening = document.createElement('span');
    opening.className = 'desk-folder-opening';
    opening.textContent = 'Open file';
    cover.append(tab, code, name, subtitle, stamp, opening);
    button.append(base, cover);
    button.addEventListener('click', () => open(item.id), { signal });
    folderNodes.set(item.id, button);
    folders.append(button);
  }
  const hint = document.createElement('p');
  hint.className = 'desk-files-idle-hint';
  hint.textContent = 'Open a folder to begin. Close it to return to the desk.';
  hint.hidden = true;
  hint.setAttribute('role', 'status');
  const panel = document.createElement('article');
  panel.id = 'desk-open-file';
  panel.className = 'desk-open-file';
  panel.hidden = true;
  panel.setAttribute('aria-labelledby', 'desk-file-title');
  const toolbar = document.createElement('header');
  toolbar.className = 'desk-file-toolbar';
  const heading = document.createElement('h2');
  heading.id = 'desk-file-title';
  const closeButton = document.createElement('button');
  closeButton.type = 'button';
  closeButton.className = 'desk-close-file';
  closeButton.dataset.deskClose = '';
  closeButton.textContent = 'Close file';
  closeButton.addEventListener('click', close, { signal });
  toolbar.append(heading, closeButton);
  const brief = document.createElement('details');
  brief.className = 'desk-case-brief';
  const summary = document.createElement('summary');
  summary.textContent = 'Read the case brief';
  const briefBody = document.createElement('div');
  briefBody.className = 'desk-case-brief-body';
  brief.append(summary, briefBody);
  const content = document.createElement('div');
  content.className = 'desk-file-content';
  content.append(main);
  panel.append(toolbar, brief, content);
  const status = document.createElement('div');
  status.className = 'desk-files-screen-reader';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  shell.append(folders, hint, panel, status);
  anchor.after(shell);
  document.body.classList.add('desk-files-active');
  let phase = 'closed';
  let activeFolder = null;
  let pending = null;
  let motionTimer = 0;
  let updateFrame = 0;
  let idleTimer = 0;
  let idleDismissed = false;
  let deskScroll = 0;
  let lastFolder = folderNodes.get('evidence');
  let capturedBrief = false;
  const pieces = new WeakSet();
  const paperSelector = '.evidence-card:not(.locked),.person,.timeline-row,.decision,.notebook-layout>div,.board-witness,.notice,.dialogue';

  function gameState() {
    // Read the original lexical state. Only the original UI controls may write it.
    try { return typeof state === 'object' && state ? state : null; }
    catch (_) { return null; }
  }
  function captureBrief() {
    if (capturedBrief) return;
    const hero = main.querySelector(':scope > .hero');
    if (!hero) return;
    const fragment = document.createDocumentFragment();
    const source = hero.querySelector('.hero-copy');
    if (source) {
      const copy = source.cloneNode(true);
      copy.className = 'desk-case-source';
      copy.querySelectorAll('button,a,.cover-lens-instructions,.aurora-cover-tool,.case-folder-stack').forEach(node => node.remove());
      copy.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
      copy.querySelectorAll('*').forEach(node => [...node.attributes].filter(attr => attr.name.startsWith('data-') || attr.name.startsWith('on')).forEach(attr => node.removeAttribute(attr.name)));
      fragment.append(copy);
    }
    const partyPhoto = hero.querySelector('.hero-image');
    if (partyPhoto) {
      const copy = partyPhoto.cloneNode(true);
      copy.className = 'desk-case-photo';
      copy.querySelectorAll('button,.aurora-cover-tool,.cover-magnifier,[id]').forEach(node => node.matches('[id]') ? node.removeAttribute('id') : node.remove());
      fragment.append(copy);
    }
    // Sibling sections are outside the hero, so capture them directly when present.
    for (const [selector, name] of [['.case-strip', 'desk-case-facts'], ['.intro-bottom', 'desk-case-instructions']]) {
      if ([...fragment.children].some(child => child.className === name)) continue;
      const source = main.querySelector(`:scope > ${selector}`);
      if (!source) continue;
      const copy = source.cloneNode(true);
      copy.className = name;
      copy.querySelectorAll('button,a,[id]').forEach(node => node.matches('[id]') ? node.removeAttribute('id') : node.remove());
      fragment.append(copy);
    }
    briefBody.replaceChildren(fragment);
    capturedBrief = true;
  }
  function stopOldCover() {
    window.AuroraCoverLens?.unmount?.();
    main.querySelectorAll('.aurora-cover-tool').forEach(node => node.remove());
  }
  function updateFolders() {
    const game = gameState();
    for (const item of definitions) {
      const button = folderNodes.get(item.id);
      button.hidden = !!item.chapter && (!game || game.chapter < item.chapter);
      button.setAttribute('aria-expanded', String(phase !== 'closed' && activeFolder === item.id));
      button.classList.toggle('is-selected', activeFolder === item.id && phase !== 'closed');
    }
    const evidenceStatus = folderNodes.get('evidence').querySelector('[data-desk-folder-status]');
    const next = game?.started ? `${Array.isArray(game.seen) ? game.seen.length : 0} / 12 REVIEWED` : 'START HERE';
    if (evidenceStatus.textContent !== next) evidenceStatus.textContent = next;
  }
  function revealPapers() {
    const availablePapers = [...main.querySelectorAll(paperSelector)];
    let index = 0;
    for (const paper of availablePapers) {
      if (pieces.has(paper)) continue;
      pieces.add(paper);
      paper.classList.add('desk-file-piece');
      paper.style.setProperty('--desk-piece-delay', `${Math.min(index, 7) * 110}ms`);
      index++;
    }
  }
  function currentTab() {
    const selected = main.querySelector('.side-nav [aria-current="page"]');
    return selected?.dataset.tab || (main.querySelector('.ending') ? 'conclusion' : null);
  }
  function reconcile() {
    updateFrame = 0;
    stopOldCover();
    captureBrief();
    updateFolders();
    if (phase === 'open' || phase === 'opening') {
      if (main.querySelector(':scope > .hero')) { close(); return; }
      const tab = currentTab();
      if (tab && tab !== activeFolder) {
        activeFolder = tab;
        lastFolder = folderNodes.get(tab) || lastFolder;
        heading.textContent = main.querySelector('.ending') ? 'Case outcome' : definitions.find(item => item.id === tab)?.name || 'Case file';
        updateFolders();
      }
      revealPapers();
    }
  }
  function schedule() {
    if (!updateFrame) updateFrame = requestAnimationFrame(reconcile);
  }
  const observer = new MutationObserver(schedule);
  observer.observe(main, { childList: true, subtree: true });
  function dismissIdle() {
    idleDismissed = true;
    clearTimeout(idleTimer);
    hint.hidden = true;
    shell.classList.remove('has-idle-hint');
  }
  document.addEventListener('pointerdown', dismissIdle, { capture: true, signal });
  document.addEventListener('keydown', dismissIdle, { capture: true, signal });
  idleTimer = setTimeout(() => {
    if (!idleDismissed && phase === 'closed') {
      hint.hidden = false;
      shell.classList.add('has-idle-hint');
    }
  }, 8000);
  function ghostFor(button, closing = false) {
    if (reduced() || !button) return null;
    const rect = button.getBoundingClientRect();
    const ghost = button.cloneNode(true);
    ghost.removeAttribute('data-desk-folder');
    ghost.removeAttribute('aria-controls');
    ghost.removeAttribute('aria-expanded');
    ghost.setAttribute('aria-hidden', 'true');
    ghost.setAttribute('inert', '');
    ghost.setAttribute('tabindex', '-1');
    ghost.classList.add('desk-folder-ghost');
    if (closing) ghost.classList.add('is-closing');
    ghost.style.left = `${rect.left}px`;
    ghost.style.top = `${rect.top}px`;
    ghost.style.width = `${rect.width}px`;
    ghost.style.height = `${rect.height}px`;
    document.body.append(ghost);
    return ghost;
  }
  function originalNavigation(tab) {
    const start = main.querySelector('.hero-copy [data-action="start"]');
    if (start) start.click();
    const target = main.querySelector(`.side-nav [data-tab="${tab}"]`);
    if (target && target.getAttribute('aria-current') !== 'page') target.click();
  }
  function open(tab = 'evidence', options = {}) {
    const definition = definitions.find(item => item.id === tab);
    const game = gameState();
    if (!definition || (definition.chapter && (!game || game.chapter < definition.chapter))) return Promise.resolve(false);
    if (phase === 'opening' || phase === 'closing') return pending || Promise.resolve(false);
    if (phase === 'open') {
      originalNavigation(tab);
      activeFolder = currentTab() || tab;
      lastFolder = folderNodes.get(activeFolder) || lastFolder;
      heading.textContent = main.querySelector('.ending') ? 'Case outcome' : definitions.find(item => item.id === activeFolder)?.name || definition.name;
      updateFolders();
      return Promise.resolve(true);
    }
    dismissIdle();
    captureBrief();
    stopOldCover();
    deskScroll = window.scrollY;
    activeFolder = tab;
    lastFolder = folderNodes.get(tab);
    const ghost = ghostFor(lastFolder);
    const wasStarted = !!game?.started;
    phase = 'opening';
    shell.dataset.deskState = phase;
    document.body.classList.add('desk-has-open-file');
    folders.inert = true;
    panel.hidden = false;
    heading.textContent = definition.name;
    originalNavigation(tab);
    activeFolder = currentTab() || tab;
    heading.textContent = main.querySelector('.ending') ? 'Case outcome' : definitions.find(item => item.id === activeFolder)?.name || definition.name;
    brief.open = !wasStarted;
    revealPapers();
    updateFolders();
    pending = new Promise(resolve => {
      motionTimer = setTimeout(() => {
        ghost?.remove();
        phase = 'open';
        shell.dataset.deskState = phase;
        pending = null;
        if (options.focusMain) main.focus({ preventScroll: true });
        else closeButton.focus({ preventScroll: true });
        status.textContent = `${heading.textContent} file open. Close file returns to the desk without clearing your progress.`;
        document.dispatchEvent(new CustomEvent('aurora:folder-open', { detail: { folder: activeFolder, name: heading.textContent } }));
        resolve(true);
      }, reduced() ? 0 : 600);
    });
    return pending;
  }
  function close() {
    if (document.querySelector('dialog[open]')) return Promise.resolve(false);
    if (phase === 'closed') return Promise.resolve(true);
    if (phase === 'closing') return pending || Promise.resolve(false);
    if (phase === 'opening') return (pending || Promise.resolve()).then(close);
    dismissIdle();
    phase = 'closing';
    shell.dataset.deskState = phase;
    const closedFolder = activeFolder;
    // Closing is presentation-only: original DOM, notes, selections and state remain in place.
    pending = new Promise(resolve => {
      motionTimer = setTimeout(() => {
        panel.hidden = true;
        phase = 'closed';
        shell.dataset.deskState = phase;
        document.body.classList.remove('desk-has-open-file');
        folders.inert = false;
        updateFolders();
        window.scrollTo({ top: deskScroll, behavior: 'instant' });
        (lastFolder?.hidden ? folderNodes.get('evidence') : lastFolder)?.focus({ preventScroll: true });
        status.textContent = 'File closed. Your progress is unchanged. Choose another folder.';
        document.dispatchEvent(new CustomEvent('aurora:folder-closed', { detail: { folder: closedFolder } }));
        pending = null;
        resolve(true);
      }, reduced() ? 0 : 600);
    });
    return pending;
  }
  document.querySelector('.skip')?.addEventListener('click', event => {
    if (phase === 'closed') { event.preventDefault(); open('evidence', { focusMain: true }); }
  }, { signal });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && phase === 'open' && !document.querySelector('dialog[open]')) {
      if (event.target.matches('input,textarea,select') || event.target.isContentEditable) return;
      event.preventDefault();
      close();
    }
  }, { signal });
  function destroy() {
    controller.abort();
    observer.disconnect();
    cancelAnimationFrame(updateFrame);
    clearTimeout(motionTimer);
    clearTimeout(idleTimer);
    document.querySelectorAll('.desk-folder-ghost').forEach(node => node.remove());
    anchor.before(main);
    shell.remove();
    anchor.remove();
    document.body.classList.remove('desk-files-active', 'desk-has-open-file');
    delete window.AuroraDeskFiles;
  }
  window.AuroraDeskFiles = {
    open, close, refresh: schedule, destroy,
    getState: () => ({ phase, folder: activeFolder }),
    folders: definitions.map(item => ({ id: item.id, name: item.name }))
  };
  captureBrief();
  stopOldCover();
  updateFolders();
})();
