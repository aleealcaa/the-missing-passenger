/* Corkboard comparison threads. Personal connections are separate from the case's facts and progress. */
(() => {
  'use strict';
  if(window.AuroraCaseBoard)return;
  const main=document.querySelector('#main');
  if(!main)return;
  const KEY='aurora-player-connections-v1';
  const BASE=[[2,3],[4,10],[8,9],[6,5]];
  let links=new Set(),persistent=true,grid=null,layer=null,toolbar=null,surface=null,resize=null,mode=false,selected=null,frame=0,settleUntil=0;
  const pair=(a,b)=>[Math.min(a,b),Math.max(a,b)].join(':');
  try {
    const stored=JSON.parse(localStorage.getItem(KEY)||'[]');
    if(Array.isArray(stored))for(const value of stored){
      if(typeof value!=='string'||!/^\d+:\d+$/.test(value))continue;
      const [a,b]=value.split(':').map(Number);
      if(a!==b&&EVIDENCE.some(e=>e.id===a)&&EVIDENCE.some(e=>e.id===b))links.add(pair(a,b));
    }
  }catch(_){persistent=false;}
  function save(){try{localStorage.setItem(KEY,JSON.stringify([...links]));persistent=true;}catch(_){persistent=false;}}
  function announce(text){const node=toolbar?.querySelector('[data-board-status]');if(node)node.textContent=text;}
  function cards(){return grid?[...grid.querySelectorAll('button.evidence-card[data-evidence]')].filter(card=>{const e=EVIDENCE.find(item=>item.id===Number(card.dataset.evidence));return e&&available(e);}):[];}
  function updateControls(){
    if(!toolbar)return;
    const button=toolbar.querySelector('[data-board-connect]');button.setAttribute('aria-pressed',String(mode));button.textContent=mode?'Finish connecting':'Connect two clues';
    toolbar.querySelector('[data-board-clear]').disabled=links.size===0;
    toolbar.querySelector('[data-board-summary]').textContent=`Comparison threads — not conclusions. ${links.size} personal connection${links.size===1?'':'s'} ${persistent?'saved in this browser':'kept in this tab only'}.`;
    grid?.classList.toggle('is-connecting-clues',mode);
    for(const card of cards())card.classList.toggle('case-thread-selected',Number(card.dataset.evidence)===selected);
  }
  function setMode(value){mode=value;selected=null;updateControls();announce(value?'Choose the first clue, then a second clue. Select the same pair again to remove your connection.':'Connection mode is off. Open clues as usual.');}
  function svgNode(name,attrs={}){const node=document.createElementNS('http://www.w3.org/2000/svg',name);for(const [key,value]of Object.entries(attrs))node.setAttribute(key,value);return node;}
  function draw(){
    frame=0;if(!grid?.isConnected||!layer)return;
    const obscured=!!document.querySelector('dialog[open]');layer.toggleAttribute('hidden',obscured);
    if(obscured)return;
    const bounds=grid.getBoundingClientRect(),width=grid.clientWidth,height=grid.clientHeight;
    if(!width||!height){layer.replaceChildren();return;}
    layer.setAttribute('viewBox',`0 0 ${width} ${height}`);
    const positions=new Map();
    for(const card of cards()){
      const pin=card.querySelector('.case-thread-pin');if(!pin)continue;
      const rect=pin.getBoundingClientRect();positions.set(Number(card.dataset.evidence),{x:rect.left+rect.width/2-bounds.left,y:rect.top+rect.height/2-bounds.top});
    }
    const comparisons=new Set(BASE.map(([a,b])=>pair(a,b)));
    const all=new Set([...comparisons,...links]);
    const fragment=document.createDocumentFragment();
    for(const key of all){
      const [a,b]=key.split(':').map(Number),start=positions.get(a),end=positions.get(b);if(!start||!end)continue;
      const dx=end.x-start.x,dy=end.y-start.y;
      let c1x,c1y,c2x,c2y;
      if(Math.abs(dx)<64){
        const bend=(a%2?1:-1)*Math.min(144,width*.3);
        c1x=Math.max(8,Math.min(width-8,start.x+bend));c2x=Math.max(8,Math.min(width-8,end.x+bend));
        c1y=start.y+dy*.32;c2y=start.y+dy*.72;
      }else{
        const sag=Math.min(88,Math.max(28,Math.abs(dx)*.16));
        c1x=start.x+dx*.32;c2x=start.x+dx*.7;c1y=start.y+dy*.25+sag;c2y=start.y+dy*.75+sag;
      }
      const d=`M ${start.x.toFixed(2)} ${start.y.toFixed(2)} C ${c1x.toFixed(2)} ${c1y.toFixed(2)}, ${c2x.toFixed(2)} ${c2y.toFixed(2)}, ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
      const group=svgNode('g',{'data-board-pair':key,class:links.has(key)?'case-thread is-personal':'case-thread'});
      group.append(svgNode('path',{d,class:'case-thread-shadow'}),svgNode('path',{d,class:'case-thread-yarn'}),svgNode('path',{d,class:'case-thread-fibre'}));
      fragment.append(group);
    }
    // Strings pass over photographs and gaps, while typed/handwritten descriptions stay clear.
    const defs=svgNode('defs'),clip=svgNode('clipPath',{id:'aurora-thread-clearance',clipPathUnits:'userSpaceOnUse'});
    let clearance=`M 0 0 H ${width} V ${height} H 0 Z`;
    for(const card of cards()){
      const meta=card.querySelector('.card-meta');if(!meta)continue;
      const c=card.getBoundingClientRect(),m=meta.getBoundingClientRect();
      const left=Math.max(0,c.left-bounds.left-3),right=Math.min(width,c.right-bounds.left+3);
      const top=Math.max(0,m.top-bounds.top-4),bottom=Math.min(height,c.bottom-bounds.top+4);
      clearance+=` M ${left} ${top} H ${right} V ${bottom} H ${left} Z`;
    }
    clip.append(svgNode('path',{d:clearance,'clip-rule':'evenodd','fill-rule':'evenodd'}));defs.append(clip);
    const routes=svgNode('g',{'clip-path':'url(#aurora-thread-clearance)'});routes.append(fragment);
    layer.replaceChildren(defs,routes);
    if(performance.now()<settleUntil)frame=requestAnimationFrame(draw);
  }
  function schedule(physical=false){
    if(physical&&!matchMedia('(prefers-reduced-motion: reduce)').matches)settleUntil=performance.now()+320;
    if(!frame)frame=requestAnimationFrame(draw);
  }
  function removeBoard(){resize?.disconnect();resize=null;cancelAnimationFrame(frame);frame=0;settleUntil=0;grid=null;layer=null;toolbar=null;surface=null;mode=false;selected=null;}
  function mount(){
    const next=main.querySelector('.evidence-grid');
    if(!next){removeBoard();return;}
    if(next===grid){schedule();return;}
    removeBoard();grid=next;grid.classList.add('has-case-threads');
    surface=document.createElement('section');surface.className='case-board-surface';surface.setAttribute('aria-label','Pinned case board');
    const boardHeader=document.createElement('div');boardHeader.className='case-board-heading';
    const boardTitle=document.createElement('h2');boardTitle.textContent=`Case board / ${typeof filter!=='undefined'&&filter!=='All'?filter:'All files'}`;
    const boardDescription=document.createElement('p');boardDescription.textContent='People, photographs and records. Open any pinned file to inspect it.';boardHeader.append(boardTitle,boardDescription);
    const witnessStrip=document.createElement('nav');witnessStrip.className='case-board-witnesses';witnessStrip.setAttribute('aria-label','Pinned witness shortcuts');
    for(const person of [{name:'Elena Vidal',role:'Passenger',image:1,kind:'elena'},{name:'J. Marin',role:'Crew member',image:1,kind:'marin'},{name:'Security manager',role:'Ship security',image:15,kind:'manager'}]){
      const shortcut=document.createElement('button');shortcut.type='button';shortcut.className=`board-witness board-witness-${person.kind}`;shortcut.dataset.go='witnesses';shortcut.setAttribute('aria-label',`${person.name}. Open the witness list.`);
      const photo=document.createElement('img');photo.src=asset(person.image);photo.alt='';photo.loading='lazy';
      const copy=document.createElement('span');copy.className='board-witness-copy';const name=document.createElement('strong');name.textContent=person.name;const role=document.createElement('span');role.className='board-witness-role';role.textContent=person.role;const action=document.createElement('span');action.className='board-witness-action';action.textContent='Speak with witnesses →';copy.append(name,role,action);shortcut.append(photo,copy);witnessStrip.append(shortcut);
    }
    grid.before(surface);surface.append(boardHeader,witnessStrip,grid);
    toolbar=document.createElement('section');toolbar.className='case-board-tools';toolbar.setAttribute('aria-label','Personal clue connections');
    const heading=document.createElement('h2');heading.textContent='Follow the threads.';
    const summary=document.createElement('p');summary.dataset.boardSummary='';
    const controls=document.createElement('div');controls.className='case-board-buttons';
    const connect=document.createElement('button');connect.type='button';connect.className='secondary';connect.dataset.boardConnect='';connect.setAttribute('aria-pressed','false');
    const clear=document.createElement('button');clear.type='button';clear.className='secondary';clear.dataset.boardClear='';clear.textContent='Clear my connections';
    const status=document.createElement('p');status.dataset.boardStatus='';status.className='case-board-status';status.setAttribute('role','status');status.textContent='Optional: link clues you want to compare. Your connections do not change the evidence.';
    controls.append(connect,clear);toolbar.append(heading,summary,controls,status);surface.insertBefore(toolbar,grid);
    layer=svgNode('svg',{class:'case-thread-layer','aria-hidden':'true',focusable:'false',preserveAspectRatio:'none'});grid.prepend(layer);
    for(const card of cards()){
      const thumb=card.querySelector('.thumb');if(!thumb)continue;
      const pin=document.createElement('span');pin.className='case-thread-pin';pin.setAttribute('aria-hidden','true');thumb.append(pin);
    }
    resize=new ResizeObserver(()=>schedule());resize.observe(grid);for(const card of cards())resize.observe(card);
    grid.addEventListener('pointerover',()=>schedule(true));grid.addEventListener('pointerout',()=>schedule(true));grid.addEventListener('focusin',()=>schedule(true));grid.addEventListener('focusout',()=>schedule(true));grid.addEventListener('transitionend',()=>schedule());grid.addEventListener('load',()=>schedule(),true);
    updateControls();schedule();
  }
  main.addEventListener('click',event=>{
    const toggle=event.target.closest('[data-board-connect]');if(toggle){setMode(!mode);return;}
    const clear=event.target.closest('[data-board-clear]');if(clear){links.clear();save();selected=null;updateControls();schedule();announce('Your personal connections were cleared. Suggested comparison threads remain.');return;}
    const card=event.target.closest('button.evidence-card[data-evidence]');if(!mode||!card||!grid?.contains(card))return;
    event.preventDefault();event.stopImmediatePropagation();
    const id=Number(card.dataset.evidence);
    if(selected===null){selected=id;updateControls();announce(`First clue selected: ${EVIDENCE.find(e=>e.id===id).title}. Choose a second clue.`);return;}
    if(selected===id){selected=null;updateControls();announce('First selection cancelled. Choose a clue.');return;}
    const key=pair(selected,id),existed=links.has(key);if(existed)links.delete(key);else links.add(key);
    selected=null;save();updateControls();schedule();announce(existed?'Personal connection removed. Choose another pair or finish connecting.':'Personal connection added. This is your comparison, not proof. Choose another pair or finish connecting.');
  },true);
  main.addEventListener('keydown',event=>{if(mode&&event.key==='Escape'){event.preventDefault();event.stopPropagation();setMode(false);toolbar?.querySelector('[data-board-connect]')?.focus();}},true);
  document.addEventListener('click',event=>{
    if(!event.target.closest('[data-action="confirm-restart"]'))return;
    links.clear();try{localStorage.removeItem(KEY);}catch(_){persistent=false;}selected=null;mode=false;schedule();
  });
  new MutationObserver(records=>{
    if(records.some(record=>[...record.addedNodes,...record.removedNodes].some(node=>node.nodeType===1&&(node.matches?.('.evidence-grid')||node.querySelector?.('.evidence-grid')))))mount();
  }).observe(main,{childList:true,subtree:true});
  for(const dialog of document.querySelectorAll('dialog'))new MutationObserver(()=>{if(dialog.open&&mode)setMode(false);schedule();}).observe(dialog,{attributes:true,attributeFilter:['open']});
  document.fonts?.ready.then(()=>schedule());
  window.addEventListener('resize',()=>schedule(),{passive:true});
  window.AuroraCaseBoard={refresh:mount};mount();
})();
