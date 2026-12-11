/* Optional player observations and exhibit navigation. This module never changes case requirements. */
(() => {
  'use strict';
  if(window.AuroraEvidenceInteractions)return;
  const viewer=document.querySelector('#viewer');
  const image=document.querySelector('#evidence-image');
  const imageScroll=document.querySelector('#image-scroll');
  const title=document.querySelector('#viewer-title');
  if(!viewer||!image||!imageScroll||!title)return;
  window.AuroraEvidenceInteractions={refresh:()=>mount()};
  const STORE='aurora-player-observations-v1';
  let observations={},persistent=true,marking=false,activeId=null,layoutFrame=0,navigated=false;
  try {
    const parsed=JSON.parse(localStorage.getItem(STORE)||'{}');
    if(parsed&&typeof parsed==='object'&&!Array.isArray(parsed)) {
      for(const [key,value] of Object.entries(parsed)) {
        if(!/^\d+$/.test(key)||!value||typeof value!=='object')continue;
        const x=Number(value.x),y=Number(value.y);
        if(Number.isFinite(x)&&Number.isFinite(y))observations[key]={x:Math.min(1,Math.max(0,x)),y:Math.min(1,Math.max(0,y)),note:typeof value.note==='string'?value.note.slice(0,600):''};
      }
    }
  } catch(_) {persistent=false;}
  const nav=document.createElement('nav');
  nav.className='exhibit-navigation';nav.setAttribute('aria-label','Browse available evidence');
  const marker=document.createElement('button');
  marker.type='button';marker.className='player-detail-marker';marker.hidden=true;
  marker.setAttribute('aria-label','Your marked detail. Edit the observation.');
  marker.title='Your marked detail';imageScroll.append(marker);
  function persist(){
    try{localStorage.setItem(STORE,JSON.stringify(observations));persistent=true;}
    catch(_){persistent=false;}
  }
  function current(){return typeof currentEvidence!=='undefined'?currentEvidence:null;}
  function list(){return typeof EVIDENCE!=='undefined'?EVIDENCE.filter(e=>available(e)):[];}
  function status(text){const node=viewer.querySelector('[data-ei-status]');if(node)node.textContent=text;}
  function updateStatus(){status(persistent?'Your observation is saved in this browser.':'Saving is unavailable. Your observation stays in this tab only.');}
  function imageBox(){
    if(!image.naturalWidth||!image.naturalHeight)return null;
    const rect=image.getBoundingClientRect();
    const scale=Math.min(rect.width/image.naturalWidth,rect.height/image.naturalHeight);
    const width=image.naturalWidth*scale,height=image.naturalHeight*scale;
    // Existing viewer uses centered object-fit:contain; exclude its letterbox space.
    return {left:rect.left+(rect.width-width)/2,top:rect.top+(rect.height-height)/2,width,height};
  }
  function placeMarker(){
    const entry=observations[activeId],box=imageBox();
    marker.hidden=!viewer.open||!entry||!box;
    if(marker.hidden)return;
    const scrollRect=imageScroll.getBoundingClientRect();
    marker.style.left=(box.left-scrollRect.left-imageScroll.clientLeft+imageScroll.scrollLeft+entry.x*box.width)+'px';
    marker.style.top=(box.top-scrollRect.top-imageScroll.clientTop+imageScroll.scrollTop+entry.y*box.height)+'px';
  }
  function queueLayout(){cancelAnimationFrame(layoutFrame);layoutFrame=requestAnimationFrame(placeMarker);}
  function setMarking(value){
    marking=value;imageScroll.classList.toggle('is-marking-detail',value);
    viewer.querySelectorAll('[data-ei-mark]').forEach(button=>{button.setAttribute('aria-pressed',String(value));button.textContent=value?'Tap image to mark':'Mark a detail';});
    status(value?'Click or tap a detail in the image. Your mark is a personal observation, not new evidence.':'Marking paused. You can still edit your observation.');
  }
  function setPoint(x,y){
    if(activeId===null)return;
    const previous=observations[activeId];
    observations[activeId]={x,y,note:previous?.note||''};persist();setMarking(false);placeMarker();
    const note=viewer.querySelector('[data-ei-note]');if(note)note.focus();
    updateStatus();
  }
  function makeButton(text,attribute){const b=document.createElement('button');b.type='button';b.className='ei-key';b.textContent=text;b.setAttribute(attribute,'');return b;}
  function mount(){
    const evidence=current();if(!viewer.open||!evidence)return;
    if(activeId!==evidence.id){activeId=evidence.id;marking=false;imageScroll.classList.remove('is-marking-detail');}
    const files=list(),index=files.findIndex(e=>e.id===evidence.id);
    const previous=makeButton('← Previous file','data-ei-previous');previous.disabled=index<=0;
    const next=makeButton('Next file →','data-ei-next');next.disabled=index<0||index>=files.length-1;
    const position=document.createElement('span');position.className='ei-position';position.textContent=`${index+1} of ${files.length} available`;
    const quickMark=makeButton(marking?'Tap image to mark':'Mark a detail','data-ei-mark');quickMark.setAttribute('aria-pressed',String(marking));
    nav.replaceChildren(previous,position,next,quickMark);
    const panel=viewer.querySelector('.image-panel');if(panel&&!nav.isConnected)panel.prepend(nav);
    const info=viewer.querySelector('#evidence-info');if(!info)return;
    let notes=info.querySelector('.player-observation');
    if(!notes){notes=document.createElement('section');notes.className='player-observation';info.append(notes);}
    notes.replaceChildren();
    const heading=document.createElement('h3');heading.textContent='Your observation';
    const explanation=document.createElement('p');explanation.textContent='Circle a detail and note what you notice. This is your interpretation, not a confirmed clue.';
    const controls=document.createElement('div');controls.className='ei-mark-controls';
    const mark=makeButton(marking?'Tap the image to place your mark':'Mark a detail','data-ei-mark');mark.setAttribute('aria-pressed',String(marking));
    const center=makeButton('Place a centre mark','data-ei-centre');
    controls.append(mark,center);
    const label=document.createElement('label');label.htmlFor='player-observation-note';label.textContent='What did you notice?';
    const note=document.createElement('textarea');note.id='player-observation-note';note.className='player-observation-note';note.dataset.eiNote='';note.maxLength=600;note.rows=3;note.placeholder='Write an observation or a question…';note.value=observations[activeId]?.note||'';
    const clear=makeButton('Clear my mark and note','data-ei-clear');
    const feedback=document.createElement('p');feedback.className='ei-status';feedback.dataset.eiStatus='';feedback.setAttribute('role','status');feedback.textContent=persistent?'Optional. Your notes are saved in this browser.':'Saving is unavailable. Notes stay in this tab only.';
    notes.append(heading,explanation,controls,label,note,clear,feedback);queueLayout();
  }
  viewer.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(button?.hasAttribute('data-ei-previous')||button?.hasAttribute('data-ei-next')){
      const files=list(),index=files.findIndex(e=>e.id===current()?.id),direction=button.hasAttribute('data-ei-next')?1:-1,target=files[index+direction];
      if(target){navigated=true;openEvidence(target.id);queueMicrotask(()=>{mount();const nextFocus=viewer.querySelector(direction===1?'[data-ei-next]':'[data-ei-previous]');if(nextFocus&&!nextFocus.disabled)nextFocus.focus({preventScroll:true});else{const alternative=viewer.querySelector(direction===1?'[data-ei-previous]':'[data-ei-next]');if(alternative&&!alternative.disabled)alternative.focus({preventScroll:true});}});}return;
    }
    if(button?.hasAttribute('data-ei-mark')){setMarking(!marking);return;}
    if(button?.hasAttribute('data-ei-centre')){setPoint(.5,.5);return;}
    if(button?.hasAttribute('data-ei-clear')){
      delete observations[activeId];persist();const note=viewer.querySelector('[data-ei-note]');if(note)note.value='';marker.hidden=true;setMarking(false);status(persistent?'Your mark and observation were cleared.':'Cleared for this tab. Browser saving is unavailable.');return;
    }
    if(event.target===marker){viewer.querySelector('[data-ei-note]')?.focus();return;}
    if(marking&&event.target===image){const box=imageBox();if(!box)return;const x=(event.clientX-box.left)/box.width,y=(event.clientY-box.top)/box.height;if(x>=0&&x<=1&&y>=0&&y<=1)setPoint(x,y);}
  });
  viewer.addEventListener('input',event=>{
    if(!event.target.hasAttribute('data-ei-note')||activeId===null)return;
    const entry=observations[activeId]||{x:.5,y:.5,note:''};entry.note=event.target.value.slice(0,600);observations[activeId]=entry;persist();queueLayout();updateStatus();
  });
  viewer.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&marking){event.preventDefault();event.stopPropagation();setMarking(false);viewer.querySelector('[data-ei-mark]')?.focus();}
  });
  image.addEventListener('load',queueLayout);
  imageScroll.addEventListener('scroll',queueLayout,{passive:true});
  new ResizeObserver(queueLayout).observe(image);
  new MutationObserver(queueLayout).observe(image,{attributes:true,attributeFilter:['style','src']});
  new MutationObserver(()=>{
    if(viewer.open){navigated=false;mount();}
    else{
      marker.hidden=true;marking=false;imageScroll.classList.remove('is-marking-detail');
      if(navigated){const id=activeId;queueMicrotask(()=>{const trigger=document.querySelector(`#main [data-evidence="${id}"]`);(trigger||document.querySelector('#main'))?.focus({preventScroll:true});});}
      navigated=false;
    }
  }).observe(viewer,{attributes:true,attributeFilter:['open']});
  document.addEventListener('click',event=>{
    if(!event.target.closest('[data-action="confirm-restart"]'))return;
    observations={};activeId=null;marking=false;navigated=false;marker.hidden=true;imageScroll.classList.remove('is-marking-detail');
    try{localStorage.removeItem(STORE);}catch(_){persistent=false;}
  });
  new MutationObserver(()=>{if(viewer.open)mount();}).observe(title,{childList:true,characterData:true,subtree:true});
  mount();
})();
