/* Visual typing only. Full original text remains available to assistive technology. */
(()=>{'use strict';if(window.AuroraTypewriter)return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),done=new WeakSet(),active=new Map(),controls=new Map();let frame=0,last=0,scan=0;
 const selectors='#evidence-info>h3,#evidence-info>p:not(.small-note),#evidence-info details[open] p,#message-body>h3,#message-body>p:not([role]),.dialogue blockquote,.desk-case-source>p,[data-typewriter]';
 function control(host){if(controls.has(host))return controls.get(host);const b=document.createElement('button');b.type='button';b.className='typewriter-skip';b.textContent='Show full text';b.dataset.typewriterSkip='';b.hidden=true;b.addEventListener('click',()=>finishHost(host));host.append(b);controls.set(host,b);return b;}
 function update(){for(const [host,b]of controls){const visible=[...active.values()].some(t=>t.host===host);b.hidden=!visible;if(!host.isConnected){b.remove();controls.delete(host);}}}
 function finish(node){const t=active.get(node);if(!t)return;t.chars.forEach(c=>c.style.opacity='1');node.classList.remove('is-typing');node.dataset.typingState='complete';active.delete(node);update();}
 function finishHost(host){for(const [node,t]of [...active])if(t.host===host)finish(node);}
 function tick(now){frame=0;const delta=last?Math.min(80,now-last):0;last=now;
  for(const [node,t]of [...active]){if(!node.isConnected){active.delete(node);continue;}if(!node.getClientRects().length||node.closest('[aria-hidden="true"]')){finish(node);continue;}t.elapsed+=delta;const upto=Math.min(t.chars.length,Math.floor(t.elapsed/30));for(;t.index<upto;t.index++)t.chars[t.index].style.opacity='1';if(t.index>=t.chars.length)finish(node);}
  update();if(active.size&&!document.hidden)frame=requestAnimationFrame(tick);else last=0;
 }
 function run(){if(!frame&&active.size&&!document.hidden){last=0;frame=requestAnimationFrame(tick);}}
 function type(node){if(done.has(node)||!node.isConnected||!node.getClientRects().length||node.closest('.player-observation,.aurora-cover-snapshot,[aria-hidden="true"]')||node.querySelector('button,a,input,textarea,select,[id]'))return;
  done.add(node);const text=node.innerText||node.textContent;if(!text.trim()||text.length>1800||reduced.matches){node.dataset.typingState='complete';return;}
  const source=document.createElement('span');source.className='typewriter-source';while(node.firstChild)source.append(node.firstChild);
  const visual=document.createElement('span');visual.className='typewriter-visual';visual.setAttribute('aria-hidden','true');const chars=Array.from(text).map(letter=>{const c=document.createElement('span');c.textContent=letter;c.style.opacity='0';visual.append(c);return c;});
  node.append(source,visual);node.classList.add('typewriter-target','is-typing');node.dataset.typingState='typing';const host=node.closest('dialog')||document.body;
  control(host);active.set(node,{chars,index:0,elapsed:0,host});update();run();
 }
 function enhance(root=document){if(root.matches?.(selectors))type(root);root.querySelectorAll?.(selectors).forEach(type);}
 function schedule(){if(!scan)scan=requestAnimationFrame(()=>{scan=0;enhance();});}
 document.addEventListener('click',e=>{const target=e.target.closest('.typewriter-target.is-typing');if(target)finish(target);});
 document.addEventListener('keydown',e=>{if(!['Enter',' '].includes(e.key)||e.target.closest('button,a,input,textarea,select,summary,[contenteditable="true"]'))return;const host=e.target.closest('dialog')||document.querySelector('dialog[open]')||document.body;if(host&&[...active.values()].some(t=>t.host===host)){e.preventDefault();finishHost(host);}});
 document.addEventListener('toggle',e=>{if(e.target.matches('details[open]'))enhance(e.target);},true);
 document.addEventListener('visibilitychange',()=>{cancelAnimationFrame(frame);frame=0;last=0;if(!document.hidden)run();});
 reduced.addEventListener('change',()=>{if(reduced.matches)for(const n of [...active.keys()])finish(n);});
 document.addEventListener('aurora:folder-closed',()=>finishHost(document.body));
 document.querySelectorAll('dialog').forEach(dialog=>new MutationObserver(()=>{if(dialog.open)enhance(dialog);else finishHost(dialog);}).observe(dialog,{attributes:true,attributeFilter:['open']}));
 new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true});
 window.AuroraTypewriter={enhance,skip:()=>{for(const n of [...active.keys()])finish(n);}};enhance();
})();
