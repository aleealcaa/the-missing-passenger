/* Physical clue inspection. Existing game functions, IDs, handlers and case data remain untouched. */
(() => {
  'use strict';
  if(window.AuroraClueInspection)return;
  const viewer=document.querySelector('#viewer'),image=document.querySelector('#evidence-image'),scroll=document.querySelector('#image-scroll'),title=document.querySelector('#viewer-title');
  if(!viewer||!image||!scroll||!title)return;
  viewer.querySelector('#evidence-info')?.classList.add('inspection-evidence-tag');
  viewer.querySelector('.dialog-header')?.classList.add('inspection-evidence-header');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const stage=document.createElement('div');stage.className='inspection-stage';
  const object=document.createElement('div');object.className='inspection-object';object.tabIndex=0;object.setAttribute('role','group');object.setAttribute('aria-label','Evidence object. Use arrow keys to rotate.');object.setAttribute('aria-describedby','inspection-help');
  const front=document.createElement('div');front.className='inspection-face inspection-front';
  const back=document.createElement('section');back.className='inspection-face inspection-back';back.setAttribute('aria-label','Reverse of this evidence');
  scroll.prepend(stage);stage.append(object);object.append(front,back);front.append(image);
  const controls=document.createElement('div');controls.className='inspection-controls';controls.setAttribute('role','group');controls.setAttribute('aria-label','Handle the evidence');
  const definitions=[['flip','Turn over'],['left','Rotate left'],['right','Rotate right'],['up','Tilt up'],['down','Tilt down'],['reset','Reset view']];
  for(const [command,label]of definitions){const button=document.createElement('button');button.type='button';button.className='inspection-key';button.dataset.inspectionAction=command;button.textContent=label;if(command==='flip')button.setAttribute('aria-pressed','false');controls.append(button);}
  const help=document.createElement('p');help.id='inspection-help';help.className='inspection-help';help.textContent='Move to tilt. Drag to rotate. Scroll or pinch to zoom. Double-tap to turn over. Arrow keys rotate when the object has focus.';
  const status=document.createElement('span');status.className='inspection-status';status.setAttribute('role','status');
  controls.append(help,status);scroll.before(controls);
  let open=false,activeId=null,flipped=false,rx=0,ry=0,held=false,syncQueued=false,layoutFrame=0,layoutSignature='',markerRevision=0;
  let entrance=false,pendingSource=null,snapshot=null,flight=null,flightAnimation=null,flightToken=0;
  let drag=null,pinch=null,lastTap=null,lastTouch=0,backdropDown=false;
  const pointers=new Map();
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  const current=()=>typeof currentEvidence!=='undefined'?currentEvidence:null;
  const editing=()=>scroll.classList.contains('is-marking-detail')||!!document.activeElement?.closest('.player-observation');
  function tell(text){status.textContent=text;}
  function markerLayout(){image.style.setProperty('--inspection-marker-revision',String(++markerRevision));}
  function transform(){
    object.style.setProperty('--inspection-glare-x',(50+ry*.65)+'%');object.style.setProperty('--inspection-glare-y',(40-rx*.55)+'%');object.style.setProperty('--inspection-shadow-x',(8-ry*.22)+'px');object.style.setProperty('--inspection-shadow-y',(14+rx*.18)+'px');
    object.style.setProperty('--inspection-rx',rx+'deg');object.style.setProperty('--inspection-ry',((flipped?180:0)+ry)+'deg');
    viewer.toggleAttribute('data-inspection-rotated',flipped||Math.abs(rx)>.05||Math.abs(ry)>.05);
    viewer.toggleAttribute('data-inspection-back',flipped);front.setAttribute('aria-hidden',String(flipped));front.inert=flipped;back.setAttribute('aria-hidden',String(!flipped));back.inert=!flipped;back.tabIndex=flipped?0:-1;
    const locked=scroll.classList.contains('is-marking-detail');for(const button of controls.querySelectorAll('button'))button.disabled=locked&&button.dataset.inspectionAction!=='reset';
    const flip=controls.querySelector('[data-inspection-action="flip"]');flip.setAttribute('aria-pressed',String(flipped));flip.textContent=flipped?'Show front':'Turn over';
    cacheSnapshot();
  }
  function flat(){rx=0;ry=0;flipped=false;held=false;object.classList.remove('is-dragging');transform();markerLayout();scheduleLayout();}
  function turn(){if(editing())return;stopFlight();rx=0;ry=0;held=false;flipped=!flipped;object.classList.add('is-turning');transform();
    if(flipped){const copy=back.querySelector('.inspection-back-copy');copy?.setAttribute('data-typewriter','');window.AuroraTypewriter?.enhance(back);}
    tell(flipped?'Reverse shown. Original evidence text.':'Front shown.');markerLayout();scheduleLayout();
  }
  function buildBack(evidence){
    const label=document.createElement('span');label.className='inspection-back-label';label.textContent='REVERSE / ORIGINAL RECORD';
    const heading=document.createElement('h3');heading.textContent=evidence.title;
    const copy=document.createElement('p');copy.className='inspection-back-copy';copy.textContent=evidence.text||evidence.desc;
    back.replaceChildren(label,heading,copy);
  }
  function sourceRect(id){
    const card=document.querySelector(`.evidence-card[data-evidence="${id}"] .thumb`),rect=card?.getBoundingClientRect();
    return rect&&rect.width>0&&rect.height>0&&rect.bottom>0&&rect.right>0&&rect.top<innerHeight&&rect.left<innerWidth?{left:rect.left,top:rect.top,width:rect.width,height:rect.height}:null;
  }
  function cacheSnapshot(){if(!viewer.open||!image.currentSrc)return;const rect=object.getBoundingClientRect();if(rect.width>0&&rect.height>0)snapshot={left:rect.left,top:rect.top,width:rect.width,height:rect.height,src:image.currentSrc,id:activeId};}
  function stopFlight(){flightToken++;flightAnimation?.cancel();flightAnimation=null;if(flight){try{if(flight.matches(':popover-open'))flight.hidePopover();}catch(_){}flight.remove();flight=null;}viewer.removeAttribute('data-inspection-entering');}
  function animateFlight(from,to,src,opening){
    if(reduced.matches||!from||!to||!src)return;
    stopFlight();const token=flightToken;
    const ghost=document.createElement('div');ghost.className='inspection-flight';ghost.setAttribute('aria-hidden','true');ghost.inert=true;
    const picture=document.createElement('img');picture.alt='';picture.src=src;ghost.append(picture);
    ghost.style.left=to.left+'px';ghost.style.top=to.top+'px';ghost.style.width=to.width+'px';ghost.style.height=to.height+'px';
    if(opening&&typeof ghost.showPopover==='function')ghost.setAttribute('popover','manual');
    (opening&&!ghost.hasAttribute('popover')?viewer:document.body).append(ghost);flight=ghost;
    if(ghost.hasAttribute('popover')){try{ghost.showPopover();}catch(_){ghost.removeAttribute('popover');viewer.append(ghost);}}
    if(opening)viewer.setAttribute('data-inspection-entering','');
    const fromTransform=`translate(${from.left-to.left}px,${from.top-to.top}px) scale(${from.width/to.width},${from.height/to.height})`;
    flightAnimation=ghost.animate([{transform:fromTransform,opacity:1},{transform:'translate(0,0) scale(1,1)',opacity:opening?1:.92}],{duration:450,easing:'cubic-bezier(.2,.7,.25,1)',fill:'both'});
    flightAnimation.finished.catch(()=>{}).then(()=>{if(token!==flightToken)return;viewer.removeAttribute('data-inspection-entering');ghost.remove();if(flight===ghost){flight=null;flightAnimation=null;}});
  }
  function layout(){
    layoutFrame=0;if(!viewer.open||!image.complete||!image.naturalWidth||!image.naturalHeight)return;
    const style=getComputedStyle(scroll),width=scroll.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight),height=scroll.clientHeight-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom);
    const amount=typeof zoom==='number'?zoom:parseFloat(document.querySelector('#zoom-label')?.textContent)||100;
    const signature=[image.currentSrc,width,height,amount,flipped,innerWidth<=760].join('|');
    if(signature!==layoutSignature){
      layoutSignature=signature;const fit=Math.min(Math.max(32,width-48)/image.naturalWidth,Math.max(32,height-48)/image.naturalHeight),factor=amount/100;
      const objectWidth=Math.max(40,image.naturalWidth*fit*factor+16);let objectHeight=Math.max(40,image.naturalHeight*fit*factor+16);
      if(flipped&&innerWidth<=760)objectHeight=Math.max(objectHeight,Math.min(320,Math.max(96,height-32)));
      object.style.width=objectWidth+'px';object.style.height=objectHeight+'px';stage.style.width=Math.max(width,objectWidth+32)+'px';stage.style.height=Math.max(height,objectHeight+32)+'px';markerLayout();
    }
    cacheSnapshot();
    if(entrance){entrance=false;const from=pendingSource?.id===activeId?pendingSource.rect:sourceRect(activeId);pendingSource=null;
      const to=snapshot&&{left:snapshot.left,top:snapshot.top,width:snapshot.width,height:snapshot.height};
      if(from&&to)animateFlight(from,to,image.currentSrc,true);else viewer.removeAttribute('data-inspection-entering');
    }
  }
  function scheduleLayout(){if(!layoutFrame)layoutFrame=requestAnimationFrame(layout);}
  function sync(){
    syncQueued=false;const evidence=current();
    if(viewer.open&&evidence){
      const opening=!open,changed=activeId!==evidence.id;
      if(opening||changed){stopFlight();open=true;activeId=evidence.id;entrance=opening;layoutSignature='';snapshot=null;pointers.clear();drag=null;pinch=null;buildBack(evidence);flat();
        if(opening&&!reduced.matches)viewer.setAttribute('data-inspection-entering','');
      }
      scheduleLayout();
    }else if(open){
      const previous=snapshot,focusId=activeId;open=false;entrance=false;stopFlight();pointers.clear();drag=null;pinch=null;flat();
      const restoreFocus=()=>{
        if(viewer.open||document.querySelector('dialog[open]')||activeId!==focusId)return;
        const focused=document.activeElement;
        if(!focused||focused===document.body||focused===document.documentElement||focused.id==='main'||!focused.isConnected||viewer.contains(focused))document.querySelector(`.evidence-card[data-evidence="${focusId}"]`)?.focus({preventScroll:true});
      };
      requestAnimationFrame(()=>{restoreFocus();requestAnimationFrame(restoreFocus);});
      if(previous&&!reduced.matches)requestAnimationFrame(()=>{if(viewer.open)return;const target=sourceRect(previous.id);if(target)animateFlight(previous,target,previous.src,false);});
    }
  }
  function scheduleSync(){if(!syncQueued){syncQueued=true;queueMicrotask(sync);}}
  function rotate(dx,dy){if(editing())return;stopFlight();held=true;rx=clamp(rx+dx,-60,60);ry=clamp(ry+dy,-60,60);object.classList.remove('is-turning');transform();tell(`Tilt ${Math.round(rx)} degrees. Rotation ${Math.round(ry)} degrees.`);}
  controls.addEventListener('click',event=>{
    const command=event.target.closest('[data-inspection-action]')?.dataset.inspectionAction;if(!command)return;
    if(command==='flip')turn();else if(command==='reset'){flat();tell('Front shown. Rotation reset.');}else rotate(command==='up'?10:command==='down'?-10:0,command==='left'?-10:command==='right'?10:0);
  });
  object.addEventListener('keydown',event=>{if(event.target!==object||event.altKey||event.ctrlKey||event.metaKey)return;const values={ArrowLeft:[0,-10],ArrowRight:[0,10],ArrowUp:[10,0],ArrowDown:[-10,0]};if(values[event.key]){event.preventDefault();event.stopPropagation();rotate(...values[event.key]);}});
  object.addEventListener('dragstart',event=>event.preventDefault());
  object.addEventListener('dblclick',event=>{if(editing()||performance.now()-lastTouch<650||event.target.closest('.inspection-back-copy'))return;event.preventDefault();turn();});
  function distance(){const values=[...pointers.values()];return values.length<2?0:Math.hypot(values[0].x-values[1].x,values[0].y-values[1].y);}
  object.addEventListener('pointerdown',event=>{
    if(editing()||event.button>0||event.target.closest('button,a,input,textarea,select,.inspection-back-copy'))return;
    event.preventDefault();stopFlight();object.focus({preventScroll:true});object.setPointerCapture(event.pointerId);pointers.set(event.pointerId,{x:event.clientX,y:event.clientY,startX:event.clientX,startY:event.clientY,time:performance.now(),type:event.pointerType,moved:false});
    if(pointers.size===2){pinch={distance:distance(),zoom:typeof zoom==='number'?zoom:100};drag=null;}
    else if(pointers.size===1){drag={id:event.pointerId,x:event.clientX,y:event.clientY,rx,ry};object.classList.add('is-dragging');object.classList.remove('is-turning');}
  });
  object.addEventListener('pointermove',event=>{
    if(editing())return;
    const pointer=pointers.get(event.pointerId);
    if(pointer){pointer.x=event.clientX;pointer.y=event.clientY;if(Math.hypot(pointer.x-pointer.startX,pointer.y-pointer.startY)>8)pointer.moved=true;
      if(pointers.size>=2&&pinch?.distance){const value=clamp(Math.round((pinch.zoom*distance()/pinch.distance)/25)*25,100,250);if(value!==zoom)setZoom(value);return;}
      if(drag?.id===event.pointerId){held=true;rx=clamp(drag.rx-(event.clientY-drag.y)*.3,-60,60);ry=clamp(drag.ry+(event.clientX-drag.x)*.3,-60,60);transform();return;}
    }
    if(event.pointerType==='mouse'&&!flipped&&!held&&!reduced.matches){const rect=object.getBoundingClientRect();rx=clamp((.5-(event.clientY-rect.top)/rect.height)*30,-15,15);ry=clamp(((event.clientX-rect.left)/rect.width-.5)*30,-15,15);object.classList.remove('is-turning');transform();}
  });
  function release(event,cancelled=false){
    const pointer=pointers.get(event.pointerId),single=pointers.size===1&&!pinch;
    pointers.delete(event.pointerId);drag=null;pinch=null;object.classList.remove('is-dragging');
    if(pointer&&single&&!cancelled&&pointer.type==='touch'&&!pointer.moved&&performance.now()-pointer.time<350){
      const now=performance.now();lastTouch=now;
      if(lastTap&&now-lastTap.time<320&&Math.hypot(pointer.x-lastTap.x,pointer.y-lastTap.y)<28){lastTap=null;turn();}else lastTap={time:now,x:pointer.x,y:pointer.y};
    }
    if(pointer?.moved)tell(`Rotation set. ${Math.round(ry)} degrees horizontally.`);cacheSnapshot();
  }
  object.addEventListener('pointerup',event=>release(event));object.addEventListener('pointercancel',event=>release(event,true));
  object.addEventListener('pointerleave',()=>{if(!pointers.size&&!held){rx=0;ry=0;transform();markerLayout();}});
  scroll.addEventListener('wheel',event=>{
    if(!viewer.open||editing()||!object.contains(event.target)||event.target.closest('.inspection-back'))return;
    event.preventDefault();stopFlight();const direction=event.deltaY>0?-25:event.deltaY<0?25:0;if(direction)setZoom(zoom+direction);
  },{passive:false});
  scroll.addEventListener('scroll',cacheSnapshot,{passive:true});
  viewer.addEventListener('pointerdown',event=>{const rect=viewer.getBoundingClientRect();backdropDown=event.target===viewer&&(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom);},true);
  viewer.addEventListener('click',event=>{if(!backdropDown)return;backdropDown=false;const rect=viewer.getBoundingClientRect();if(event.target===viewer&&(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom))viewer.querySelector('[data-action="close"]')?.click();});
  viewer.addEventListener('cancel',cacheSnapshot,true);
  document.addEventListener('click',event=>{
    const trigger=event.target.closest('[data-evidence]');if(trigger&&!viewer.open){const id=Number(trigger.dataset.evidence);pendingSource={id,rect:sourceRect(id)};}
    if(event.target.closest('#viewer [data-action="close"]'))cacheSnapshot();
  },true);
  viewer.addEventListener('focusin',()=>{if(editing()){flat();tell('Flat view for marking and notes.');}else transform();});
  viewer.addEventListener('focusout',()=>queueMicrotask(()=>{if(viewer.open)transform();}));
  object.addEventListener('transitionend',event=>{if(event.target===object){object.classList.remove('is-turning');cacheSnapshot();if(!flipped&&!rx&&!ry)markerLayout();}});
  image.addEventListener('load',()=>{layoutSignature='';scheduleLayout();});
  new MutationObserver(scheduleSync).observe(viewer,{attributes:true,attributeFilter:['open']});
  new MutationObserver(scheduleSync).observe(title,{childList:true,characterData:true,subtree:true});
  let imageSignature='';new MutationObserver(()=>{const signature=[image.getAttribute('src'),image.style.width,image.style.height].join('|');if(signature===imageSignature)return;imageSignature=signature;scheduleSync();scheduleLayout();}).observe(image,{attributes:true,attributeFilter:['src','style']});
  new MutationObserver(()=>{if(editing()){flat();tell('Flat view for marking and notes.');}else transform();}).observe(scroll,{attributes:true,attributeFilter:['class']});
  new ResizeObserver(()=>{if(viewer.open)scheduleLayout();}).observe(scroll);
  window.addEventListener('resize',()=>{stopFlight();layoutSignature='';scheduleLayout();},{passive:true});
  reduced.addEventListener('change',()=>{stopFlight();if(reduced.matches)flat();});
  viewer.dataset.inspectionReady='';
  window.AuroraClueInspection={refresh:()=>{scheduleSync();scheduleLayout();},reset:flat,turnOver:turn};
  sync();
})();
