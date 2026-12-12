/* Discovery animation only. Existing clue availability, state and connection handlers are untouched. */
(()=>{'use strict';if(window.AuroraBoardLife)return;
 const main=document.querySelector('#main'),reduced=matchMedia('(prefers-reduced-motion: reduce)');if(!main)return;
 const known=new Set(),records=new Map(),nodes=new Map(),animations=new Set(),pins=new Set();let frame=0,hiddenAt=0;
 const pair=(a,b)=>[Math.min(a,b),Math.max(a,b)].join(':');
 [[2,3],[4,10],[8,9],[6,5]].forEach(([a,b])=>{if(viewed(a)&&viewed(b))known.add(pair(a,b));});
 EVIDENCE.filter(available).forEach(e=>pins.add(e.id));
 try{const saved=JSON.parse(localStorage.getItem('aurora-player-connections-v1')||'[]');if(Array.isArray(saved))saved.forEach(k=>{if(typeof k==='string'&&/^\d+:\d+$/.test(k))known.add(k);});}catch(_){}
 function play(node,keys,options){const a=node.animate(keys,options);animations.add(a);a.finished.then(()=>animations.delete(a),()=>animations.delete(a));if(document.hidden)a.pause();return a;}
 function paperDelay(a,b){return Math.min(1400,Math.max(...[a,b].map(id=>{const c=main.querySelector(`.evidence-card[data-evidence="${id}"]`);return c?parseFloat(c.style.getPropertyValue('--desk-piece-delay'))||0:0;}))+540);}
 function enhance(){frame=0;const now=performance.now(),blocked=!!document.querySelector('dialog[open]');
  for(const g of main.querySelectorAll('.case-thread-layer .case-thread')){
   const key=g.dataset.boardPair,[a,b]=key.split(':').map(Number),eligible=g.classList.contains('is-personal')||(viewed(a)&&viewed(b));
   g.dataset.lifeThreadReady='';g.dataset.lifeLearned=String(eligible);g.style.visibility=eligible?'visible':'hidden';if(!eligible||blocked)continue;
   if(!known.has(key)){known.add(key);records.set(key,{start:now+paperDelay(a,b),end:now+paperDelay(a,b)+700});}
   const previous=nodes.get(key);if(previous===g)continue;if(previous)previous.getAnimations({subtree:true}).forEach(a=>a.cancel());nodes.set(key,g);
   const record=records.get(key);
   for(const path of g.querySelectorAll('path')){
    const length=path.getTotalLength();path.style.strokeDasharray='';path.style.strokeDashoffset='0';
    if(!record||record.end<=now||reduced.matches)continue;
    path.style.strokeDasharray=String(length);
    const progress=Math.max(0,Math.min(1,(now-record.start)/700));path.style.strokeDashoffset=String(length*(1-progress));
    const animation=play(path,[{strokeDashoffset:length*(1-progress)},{strokeDashoffset:0}],{delay:Math.max(0,record.start-now),duration:Math.max(1,record.end-Math.max(now,record.start)),easing:'linear',fill:'both'});
    animation.finished.then(()=>{path.style.strokeDashoffset='0';path.style.strokeDasharray='';},()=>{});
   }
  }
  for(const pin of main.querySelectorAll('.case-thread-pin')){
   const card=pin.closest('[data-evidence]'),id=Number(card?.dataset.evidence);if(pins.has(id))continue;pins.add(id);
   if(!reduced.matches)play(pin,[{opacity:0,transform:'scale(.7)'},{opacity:1,transform:'scale(1.12)',offset:.75},{opacity:1,transform:'scale(1)'}],{delay:parseFloat(card.style.getPropertyValue('--desk-piece-delay'))||0,duration:180,easing:'ease-out',fill:'both'});
  }
  const heading=main.querySelector('.case-board-heading');if(heading&&!heading.querySelector('.life-board-sticky')){
   const note=document.createElement('aside');note.className='life-board-sticky';note.setAttribute('aria-label','A margin reminder');note.textContent='Look closer. Question everything.';heading.append(note);
  }
 }
 function schedule(){if(!frame)frame=requestAnimationFrame(enhance);}
 new MutationObserver(schedule).observe(main,{childList:true,subtree:true});
 document.querySelectorAll('dialog').forEach(d=>new MutationObserver(schedule).observe(d,{attributes:true,attributeFilter:['open']}));
 document.addEventListener('visibilitychange',()=>{if(document.hidden){hiddenAt=performance.now();animations.forEach(a=>a.pause());}else{const gap=hiddenAt?performance.now()-hiddenAt:0;records.forEach(r=>{r.start+=gap;r.end+=gap;});hiddenAt=0;animations.forEach(a=>a.play());schedule();}});
 document.addEventListener('click',e=>{if(e.target.closest('[data-action="confirm-restart"]')){known.clear();records.clear();nodes.clear();pins.clear();animations.forEach(a=>a.cancel());schedule();}});
 reduced.addEventListener('change',()=>{if(reduced.matches){animations.forEach(a=>a.cancel());main.querySelectorAll('.case-thread-layer path').forEach(p=>{p.style.strokeDashoffset='0';p.style.strokeDasharray='';});}schedule();});
 window.AuroraBoardLife={refresh:schedule,getState:()=>({known:[...known],activeAnimations:animations.size,learned:main.querySelectorAll('[data-life-learned="true"]').length})};schedule();
})();
