/* Tactile cover shortcuts. Navigation uses the game's existing controls. */
(() => {
  'use strict';
  function mount() {
    const cover = document.querySelector('#main > .hero');
    if (!cover || cover.querySelector(':scope > .case-folder-stack')) return;
    const opening = cover.querySelector('.hero-copy [data-action="start"]');
    if (!opening) return;
    const resume = /resume/i.test(opening.textContent);
    const stack = document.createElement('section');
    stack.className = 'case-folder-stack';
    stack.setAttribute('aria-label', 'Open a case folder');
    stack.innerHTML = `<div class="case-folder-papers" role="group" aria-label="Case folders">
      <button type="button" class="case-folder case-folder-records" data-folder-destination="evidence" aria-label="Open the case board. Records, photographs and witness shortcuts are pinned together."><span class="case-folder-tab">Records</span><span class="case-folder-index" aria-hidden="true">04 / SHIP RECORDS</span></button>
      <button type="button" class="case-folder case-folder-witnesses" data-folder-destination="evidence" aria-label="Open the case board. Find witness shortcuts beside all the evidence."><span class="case-folder-tab">Witnesses</span><span class="case-folder-index" aria-hidden="true">03 / ACCOUNTS</span></button>
      <button type="button" class="case-folder case-folder-photos" data-folder-destination="evidence" aria-label="Open the case board. Browse photographs beside all the evidence."><span class="case-folder-tab">Photographs</span><span class="case-folder-index" aria-hidden="true">02 / EXHIBITS</span></button>
      <button type="button" class="case-folder case-folder-main" data-action="start" data-folder-destination="evidence" aria-label="${resume ? 'Resume' : 'Open'} the case board. Start here."><span class="case-folder-tab">Case 07</span><span class="case-folder-kicker">MV AURORA</span><span class="case-folder-title">ELENA<br>VIDAL</span><span class="case-folder-subtitle">MISSING PASSENGER</span><span class="case-folder-open">${resume ? 'Resume case' : 'Open case'} <span aria-hidden="true">→</span></span><span class="case-folder-start">START HERE</span></button>
      <svg class="case-folder-boat" viewBox="0 0 64 40" aria-hidden="true" focusable="false"><path d="M32 2 12 27h20Z" fill="var(--paper-light)"/><path d="m32 2 20 25H32Z" fill="var(--paper)"/><path d="M3 25h58L48 39H16Z" fill="var(--paper-edge)"/><path d="M32 2 12 25M32 2l20 23M32 2v23M3 25l29 8 29-8M32 33v6M3 25h58L48 39H16Z" fill="none" stroke="var(--ink)" stroke-width="1" stroke-linejoin="round"/></svg>
    </div><p class="case-folder-note">Open any folder to see the case board. Some clues are still sealed.</p>`;
    cover.classList.add('has-case-folders');
    cover.append(stack);
    stack.querySelectorAll('[data-folder-destination]').forEach(button => {
      button.addEventListener('click', event => {
        event.preventDefault();
        event.stopPropagation();
        const destination = 'evidence';
        // Opening/resuming and destination changes go through the existing handlers.
        opening.click();
        let tab = document.querySelector(`.side-nav [data-tab="${destination}"]`);
        if (!tab) {
          // Reopen a completed file through its existing control; collected endings remain saved.
          document.querySelector('.ending [data-action="reconsider"]')?.click();
          tab = document.querySelector(`.side-nav [data-tab="${destination}"]`);
        }
        if (!tab) return;
        tab.click();
        if (destination === 'evidence') {
          const filterButton = [...document.querySelectorAll('.filters [data-filter]')].find(item => item.dataset.filter === 'All');
          filterButton?.click();
        }
      });
    });
  }
  window.AuroraCaseFolders = { mount };
})();
