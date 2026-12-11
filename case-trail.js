/* An optional navigation trail. Footprints never unlock evidence or choose an ending. */
(()=>{
 'use strict';
 if(window.AuroraCaseTrail)return;
 window.AuroraCaseTrail={refresh:enhance};
 const steps=[
  {label:'Inspect clues',tab:'evidence'},
  {label:'Hear witnesses',tab:'witnesses'},
  {label:'Choose an ending',tab:'conclusion'}
 ];
 // Original shoe-sole drawing: a split forefoot, heel and alternating tread blocks.
 function sole(extra=''){
  return `<svg class="case-sole ${extra}" viewBox="0 0 34 72" aria-hidden="true" focusable="false"><path class="case-sole-shape" d="M17 2C8 2 3 10 3 23c0 10 3 21 7 28l16-3c3-10 5-18 5-27C31 9 26 2 17 2Zm-6 54-1 10c0 4 4 5 9 4 7-1 10-4 9-8l-1-9Z"/><g class="case-sole-tread"><path d="m7 15 18-3m-19 10 21-3M7 30l20-3M9 38l16-3m-13 9 10-2m-8 19 10-2m-10 7 10-2"/><path d="m15 7 2 39"/></g></svg>`;
 }
 function currentState(){
  try {return typeof state==='object'?state:null;}catch(_){return null;}
 }
 function enhance(){
  const guide=document.querySelector('.play-guide');
  if(!guide)return;
  const list=guide.querySelector('.guide-stages');
  if(!list||list.dataset.caseTrail==='ready')return;
  const s=currentState();
  const active=s?.tab==='witnesses'?1:s?.tab==='conclusion'?2:0;
  const count=Array.isArray(s?.seen)?s.seen.length:0;
  const status=[`${count} / 12 reviewed`,s?.listened?'Elena heard':s?.marin?'Marin heard':s?.manager?'Offer heard':'Ask questions',s?.chapter===2?'Review your options':'After the search'];
  list.dataset.caseTrail='ready';
  list.classList.add('case-trail');
  list.setAttribute('aria-label','Follow the investigation trail. Choose any step.');
  const label=document.createElement('span');label.className='case-trail-label';label.textContent='Follow the trail';
  list.before(label);
  list.innerHTML=steps.map((step,i)=>`<li${i===active?' aria-current="step"':''}><button type="button" class="case-trail-step${i===active?' is-current':''}" data-go="${step.tab}"${i===active?' aria-current="step"':''} aria-label="Step ${i+1}: ${step.label}. ${status[i]}.${i===active?' Current step.':''}">${sole()}<span class="case-trail-copy"><span class="case-trail-number" aria-hidden="true">0${i+1}</span><span class="case-trail-name">${step.label}</span><span class="case-trail-progress">${status[i]}</span></span></button></li>`).join('');
 }
 function addMarginPrints(){
  if(document.querySelector('.case-margin-prints'))return;
  const marks=document.createElement('div');marks.className='case-margin-prints';marks.setAttribute('aria-hidden','true');marks.setAttribute('inert','');
  marks.innerHTML=Array.from({length:6},(_,i)=>`<span class="case-margin-print case-margin-print-${i+1}">${sole()}</span>`).join('');
  document.body.append(marks);
 }
 function start(){
  addMarginPrints();enhance();
  const main=document.querySelector('#main');
  if(main)new MutationObserver(enhance).observe(main,{childList:true,subtree:true});
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
