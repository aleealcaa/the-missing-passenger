const $ = (s, r=document) => r.querySelector(s);
const asset = n => `photo-${String(n).padStart(2,'0')}.png`;
const esc = s => String(s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const KEY='aurora-case-v1';
const fresh=()=>({started:false,chapter:1,seen:[],pinned:[],notes:'',trust:false,listened:false,marin:false,manager:false,backup:false,ending:null,endings:[],tab:'evidence'});
let state=fresh(), storageOK=true, home=true, filter='All', currentEvidence=null, zoom=100, lastFocus=null, toastTimer;
try { const saved=JSON.parse(localStorage.getItem(KEY)||'null'); if(saved&&Array.isArray(saved.seen)&&[1,2].includes(saved.chapter)){state={...fresh(),...saved};state.seen=state.seen.filter(n=>EVIDENCE.some(e=>e.id===n));state.pinned=state.pinned.filter(n=>EVIDENCE.some(e=>e.id===n));state.tab=['evidence','witnesses','timeline','notebook','conclusion'].includes(state.tab)?state.tab:'evidence';} } catch(e){storageOK=false;}
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));}catch(e){storageOK=false;}}
function toast(text){$('#toast').textContent=text;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),3000);}
const viewed=n=>state.seen.includes(n);
const available=e=>e.chapter<=state.chapter&&(!e.requiresTrust||state.trust);
const evidenceCount=()=>EVIDENCE.filter(available).length;
const truthReady=()=>[6,9,10,11,12].every(viewed)&&state.backup&&state.trust;
const silenceReady=()=>viewed(11)&&state.manager;
function progress(){return `<div class="side-note"><span class="micro">EVIDENCE REVIEWED</span><div class="side-count">${state.seen.length}<span class="muted"> / 12</span></div><progress value="${state.seen.length}" max="12" aria-label="Evidence reviewed"></progress><span>${state.chapter===1?'Some files have yet to surface.':'Every detail deserves a second look.'}</span><p>${storageOK?'Progress saved on this browser.':'Saving is unavailable. Keep this tab open.'}</p></div>`;}
function render(focus=false){
 if(home)renderHome();else if(state.ending)renderEnding();else renderWorkspace();
 if(focus){$('#main').focus({preventScroll:true});window.scrollTo({top:0,behavior:'instant'});}
}
function renderHome(){
 $('#main').innerHTML=`<section class="hero"><div class="hero-copy"><span class="eyebrow">CASE NO. 07 &nbsp; / &nbsp; MV AURORA</span><h1>The Missing<br><em>Passenger.</em></h1><p>Everyone saw her board.<br>Nobody saw her leave.</p><p>A final night at sea. A missing passenger. A story that doesn’t quite add up. The evidence is yours to examine. What happens next is yours to decide.</p><button class="primary" data-action="start">${state.started?'Resume file':'Open file'} <span aria-hidden="true">↗</span></button><div class="small-note">15–25 minutes · 12 pieces of evidence · 3 endings</div><p class="cover-lens-instructions">Move across the cover to inspect. On a phone, drag the magnifier’s handle.</p>${state.started?'<button class="text-button" data-action="restart">Start a new file</button>':''}</div><div class="hero-image"><img src="${asset(1)}" alt="Elena enjoying the farewell party aboard the Aurora." fetchpriority="high"><span class="stamp">CASE OPEN</span><div class="hero-caption">The farewell party. Before everything changed.<span>MV AURORA / MEDITERRANEAN SEA</span></div></div></section><div class="case-strip"><div><span>THE PASSENGER</span><strong>Elena Vidal, 23</strong></div><div><span>LAST KNOWN LOCATION</span><strong>Aboard the Aurora</strong></div><div><span>YOUR ROLE</span><strong>Independent investigator</strong></div><div><span>THE QUESTION</span><strong>What really happened?</strong></div></div><section class="intro-bottom"><div><span class="eyebrow">NOT EVERY CLUE TELLS THE WHOLE STORY</span><h2>A photograph can hide<br>as much as it reveals.</h2></div><div class="steps"><div><span>01</span><h3>Look closer</h3><p>Enlarge photographs. Read between the lines.</p></div><div><span>02</span><h3>Make connections</h3><p>Compare accounts. Decide whom to trust.</p></div><div><span>03</span><h3>Choose your truth</h3><p>Your decisions determine the ending.</p></div></div></section>`;
 window.AuroraCaseFolders?.mount();
 window.AuroraCoverLens?.mount();
}
const navs=[['evidence','◈','Evidence room'],['witnesses','◎','Witnesses'],['timeline','◷','Timeline'],['notebook','▤','Your notebook'],['conclusion','↗','Close the case']];
/* Optional guidance points to the next task without choosing an ending. */
function guideControl(label,attrs,kind='secondary',primary=false){return `<button class="${kind}" ${attrs}${primary?' data-guide-primary':''}>${label}</button>`;}
function guidedObjective(){
 const count=Math.min(state.seen.length,4);
 const next=EVIDENCE.find(e=>available(e)&&!viewed(e.id));
 let title,body,button;
 if(state.chapter===1){
  if(count<4){
   title=state.seen.length?'Keep looking.':'Start with one clue.';
   body='Open any four files. Inspect the image or read its transcript, then close it to return here.';
   button=next?guideControl(`Open ${state.seen.length?'next':'first'} clue: ${esc(next.title)}`,`data-evidence="${next.id}"`,'primary',true):guideControl('Browse the evidence','data-go="evidence"','primary',true);
  }else{
   title='The search can move forward.';
   body='Four files reviewed. Follow the search for the next part of the case, or keep inspecting the ship first.';
   button=guideControl('Continue the search','data-action="rescue"','primary',true);
  }
 }else{
  const keyFiles=[8,9,10,6,11],pending=keyFiles.find(id=>!viewed(id));
  if(pending){
   const file=EVIDENCE.find(e=>e.id===pending);
   title='Check the new leads.';
   body='Compare the message, boat movements, camera report and new island leads. You can question witnesses or review your choices at any time.';
   button=guideControl(`Inspect: ${esc(file.title)}`,`data-evidence="${file.id}"`,'primary',true);
  }else{
   title=state.tab==='conclusion'?'The decision is yours.':'Choose what happens next.';
   body='You have checked the main leads. Read the three ways to close the case, or keep investigating to open more options. Each decision has a confirmation step.';
   button=state.tab==='conclusion'?guideControl('Review more evidence','data-go="evidence"','secondary',true):guideControl('See the three choices','data-go="conclusion"','primary',true);
  }
 }
 const optional=[];
 if(state.chapter===2){
  const witness=(label,key)=>guideControl(label,state.tab==='witnesses'?`data-talk="${key}"`:'data-go="witnesses"');
  if(!state.listened)optional.push(witness('Give Elena time to speak','elena-listen'));
  else if(!state.trust&&[9,10,11].every(viewed))optional.push(witness('Discuss the records with Elena','elena-records'));
  else if(!state.trust){const missing=[9,10,11].find(id=>!viewed(id));optional.push(guideControl('Check the records before speaking privately',`data-evidence="${missing}"`));}
  if(state.trust&&!viewed(12))optional.push(guideControl('Read Elena’s signed statement','data-evidence="12"'));
  if(viewed(11)&&!state.manager)optional.push(witness('Hear the security manager’s offer','manager-records'));
  if(!state.backup&&state.seen.length)optional.push(guideControl('Secure copies of your reviewed evidence','data-action="backup"'));
  if(next)optional.push(guideControl('Open another unread clue',`data-evidence="${next.id}"`));
 }
 const active=state.chapter===1?0:state.tab==='conclusion'?2:1;
 return `<section class="play-guide" aria-labelledby="guide-title"><div class="guide-topline"><span class="micro">SUGGESTED NEXT STEP</span><span class="guide-count" role="status" aria-live="polite">${state.chapter===1?`${count} / 4 files to continue`:`${state.seen.length} / 12 files reviewed`}</span></div><ol class="guide-stages" aria-label="How the investigation works">${['Inspect clues','Question witnesses','Choose an ending'].map((name,i)=>`<li${i===active?' aria-current="step"':''}><span aria-hidden="true">0${i+1}</span> ${name}</li>`).join('')}</ol><h2 id="guide-title">${title}</h2><p>${body}</p><div class="guide-actions">${button}${state.chapter===2&&state.tab!=='conclusion'?guideControl('Review available choices','data-go="conclusion"'):state.chapter===1&&state.tab!=='evidence'?guideControl('Browse all clues','data-go="evidence"'):''}</div>${optional.length?`<details class="guide-more"><summary>Keep investigating — optional next steps</summary><div class="guide-optional">${optional.join('')}</div></details>`:''}<p class="guide-freedom">Explore in any order. You choose the ending.</p></section>`;
}
function renderWorkspace(){
 $('#main').innerHTML=`<div class="workspace"><aside class="sidebar"><span class="eyebrow">CASE ARCHIVE / 07</span><nav class="side-nav" aria-label="Investigation">${navs.map(([id,icon,label])=>`<button data-tab="${id}" class="${state.tab===id?'active':''}" ${state.tab===id?'aria-current="page"':''}><b aria-hidden="true">${icon}</b>${label}</button>`).join('')}</nav>${progress()}<button class="text-button" data-action="restart">↺ &nbsp; Restart case</button></aside><section class="board">${guidedObjective()}${tabContent()}</section></div>`;
}
function heading(kicker,title,desc){return `<div class="board-head"><div><span class="eyebrow">${kicker}</span><h1>${title}</h1><p>${desc}</p></div><span class="case-status">${state.chapter===1?'MISSING PERSON':'PASSENGER LOCATED'}</span></div>`;}
function tabContent(){return ({evidence:evidenceRoom,witnesses:witnesses,timeline:timeline,notebook:notebook,conclusion:conclusion}[state.tab]||evidenceRoom)();}
function evidenceRoom(){
 const places=['All','Cabin','Promenade','Deck 07','Records','Phone','Island'];
 const files=EVIDENCE.filter(e=>filter==='All'||e.place===filter);
 return heading(`CHAPTER 0${state.chapter} / ${state.chapter===1?'THE DISAPPEARANCE':'THE ISLAND'}`,'The evidence room.',state.chapter===1?'Elena’s cabin is empty. The ship’s account is an accident. Start with what you can actually see.':'Elena is alive. The question has changed: why did she leave, and why is she afraid to talk?')+
 `${state.chapter===1?`<div class="chapter-banner"><div><span class="micro">CASE UPDATE</span><p>${state.seen.length>=4?'You have reviewed enough material to follow the search beyond the ship.':'Review any four available files to follow the search beyond the ship.'}</p></div><button class="${state.seen.length>=4?'primary':'secondary'}" data-action="rescue" ${state.seen.length<4?'disabled':''}>Follow the search <span aria-hidden="true">→</span></button></div>`:!state.trust?`<div class="chapter-banner"><div><span class="micro">A WITNESS IS MORE THAN A SOURCE</span><p>Review the records and speak with Elena. Give her a reason to trust you.</p></div><button class="secondary" data-go="witnesses">Speak with Elena →</button></div>`:''}`+
 `<div class="filters" role="group" aria-label="Filter evidence by location">${places.map(p=>`<button class="filter ${filter===p?'active':''}" aria-pressed="${filter===p}" data-filter="${p}">${p}</button>`).join('')}</div><div class="evidence-grid">${files.map(card).join('')}</div><p class="small-note">${state.seen.length} reviewed · ${evidenceCount()} files currently available · Select a file to inspect and enlarge it.</p>`;
}
function card(e){
 if(!available(e))return `<div class="evidence-card locked"><div class="thumb"><span class="lock-icon" aria-hidden="true">⌑</span><span class="locked-label">${e.requiresTrust?'Witness access':'Not yet recovered'}</span></div><div class="card-meta"><span>FILE ${String(e.id).padStart(2,'0')}</span><span>LOCKED</span></div><h3>${e.requiresTrust?'A witness’s account':'An unopened lead'}</h3><p>${e.requiresTrust?'Speak with Elena after reviewing the island records.':'Continue the search to discover this file.'}</p></div>`;
 const document=[7,8,9,10,11,12].includes(e.id);
 return `<button class="evidence-card ${document?'document':''}" data-evidence="${e.id}" aria-label="Open exhibit ${e.id}: ${e.title}${viewed(e.id)?', reviewed':''}"><div class="thumb"><img src="${asset(e.id)}" alt="${esc(e.alt)}" loading="lazy"><span class="card-code">E—${String(e.id).padStart(2,'0')}</span>${viewed(e.id)?'<span class="seen-badge">✓ REVIEWED</span>':''}</div><div class="card-meta"><span>${e.type}</span><span>${e.place}</span></div><h3>${e.title}</h3><p>${e.desc}</p></button>`;
}
function openEvidence(id){
 const e=EVIDENCE.find(e=>e.id===id);if(!e||!available(e))return;
 lastFocus=document.activeElement;currentEvidence=e;zoom=100;
 if(!viewed(id)){state.seen.push(id);save();}
 $('#viewer-code').textContent=`EXHIBIT ${String(id).padStart(2,'0')} / ${e.type}`;
 $('#viewer-title').textContent=e.title;$('#evidence-image').src=asset(id);$('#evidence-image').alt=e.alt;
 $('#original-link').href=asset(id);setZoom(100);
 $('#evidence-info').innerHTML=`<span class="eyebrow">${e.place}</span><h3>${e.question}</h3><p>${e.desc}</p><button class="secondary" data-action="pin">${state.pinned.includes(id)?'✓ Pinned to notebook':'＋ Pin to notebook'}</button><details><summary>Read accessible transcript</summary><p>${e.text}</p></details><details><summary>Need an observation prompt?</summary><p class="observation">${e.lead}</p></details><p class="small-note">Look carefully before drawing a conclusion. Enlarge the image or open the original for small print.</p>`;
 $('#viewer').showModal();$('#image-scroll').scrollTo(0,0);
}
function closeEvidence(){ $('#viewer').close();render();if(lastFocus?.dataset.evidence)$(`[data-evidence="${lastFocus.dataset.evidence}"]`)?.focus({preventScroll:true}); }
function setZoom(value){zoom=Math.max(100,Math.min(250,value));const img=$('#evidence-image');img.style.width=zoom+'%';img.style.height=zoom===100?'100%':'auto';$('#zoom-label').textContent=zoom+'%';}
function witnesses(){
 return heading('PEOPLE / ACCOUNTS & CONTRADICTIONS','Everyone has a story.','Ask questions, then check the answers. An explanation is a lead until the evidence supports it.')+
 `<div class="people"><article class="person"><div class="portrait elena"><img src="${asset(1)}" alt="Elena at the party"></div><span class="eyebrow">THE PASSENGER</span><h3>Elena Vidal</h3><p>23 · Missing passenger${state.chapter===2?', found alive':''}</p><button data-talk="elena-first" ${state.chapter<2?'disabled':''}>Ask what she remembers</button><button data-talk="elena-listen" ${state.chapter<2?'disabled':''}>Give her time. Listen.</button><button data-talk="elena-records" ${state.chapter<2?'disabled':''}>Discuss the records privately</button>${state.chapter<2?'<p class="small-note">Elena has not been located.</p>':state.trust?'<p class="small-note">✓ Supplementary statement available in file 12.</p>':''}</article><article class="person"><div class="portrait marin"><img src="${asset(1)}" alt="Marin in his white crew polo"></div><span class="eyebrow">THE CREW MEMBER</span><h3>J. Marin</h3><p>Rescue-boat operator · Seen with Elena</p><button data-talk="marin-party">Ask about the party</button><button data-talk="marin-boat" ${!viewed(9)||!viewed(8)?'disabled':''}>Ask about the message & boat</button><p class="small-note">${viewed(9)&&viewed(8)?'Compare his answer with the log.':'Review files 08 and 09 for a specific question.'}</p></article><article class="person"><div class="portrait manager"><img src="${asset(15)}" alt="The security manager in navy uniform"></div><span class="eyebrow">THE SECURITY MANAGER</span><h3>Security manager</h3><p>Ship security · Access to internal records</p><button data-talk="manager-camera">Ask about the camera</button><button data-talk="manager-bag" ${!viewed(6)?'disabled':''}>Ask about the bag</button><button data-talk="manager-records" ${!viewed(11)?'disabled':''}>Confront the discharge record</button></article></div><div id="conversation" aria-live="polite"></div>`;
}
function talk(key){
 const replies={
 'elena-first':['Elena Vidal','I remember the party and going back to my cabin. The next thing I remember clearly is being on the island. I don’t want to guess about what happened in between.','She stops when you ask about the bag. You can pause instead of pressing her.'],
 'elena-listen':['Elena Vidal','Thank you for not deciding what happened before you’ve heard me. I’m worried about what they’ll do to the person who helped me.','You let her set the pace. Bring the boat log, camera report and discharge record to a private conversation.'],
 'marin-party':['J. Marin','We talked at the party. I knew Elena before that evening. That isn’t something I was trying to hide.','The party photograph supports that they knew each other. It does not explain the late-night journey.'],
 'marin-boat':['J. Marin','I sent the message. She asked me to take her ashore. I know the trip wasn’t authorized, but she came willingly. I returned alone.','This is his claim. The log confirms a journey, not consent or the passenger’s identity. Speak with Elena before deciding.'],
 'manager-camera':['Security manager','A console session doesn’t tell you who was sitting there. Several authorized people can use the system.','The technical report does not identify the operator. His explanation still needs checking.'],
 'manager-bag':['Security manager','People leave things around at parties. I was taking a bag out of the way. You’re reading too much into a photograph.','He acknowledges carrying a bag. His explanation does not establish whether it was Elena’s or what happened to it later.'],
 'manager-records':['Security manager','You have records that could hurt a lot of people. Close this as an accident. Elena goes home, Marin is left alone, and this ends here.','The manager has offered a deal. You can accept it when closing the case—or preserve the records and pursue the investigation.']
 };
 if(key.startsWith('elena')&&state.chapter<2)return;
 if(key==='marin-boat'&&(!viewed(9)||!viewed(8)))return;
 if(key==='manager-bag'&&!viewed(6))return;
 if(key==='manager-records'&&!viewed(11))return;
 if(key==='elena-listen')state.listened=true;
 if(key==='marin-boat')state.marin=true;
 if(key==='manager-records')state.manager=true;
 let reply=replies[key];
 if(key==='elena-records'){
  if(!state.listened)reply=['Elena Vidal','Please. Give me a moment before we go through all of this.','Choose to listen first. She needs control over this conversation.'];
  else if(![9,10,11].every(viewed))reply=['Elena Vidal','I need to know you have more than a theory. Have you checked the boat movements, the recording interruption, and the waste records?','Review files 09, 10 and 11 before returning.'];
  else{state.trust=true;reply=['Elena Vidal','I need to correct my first statement. I was frightened. Marin helped me leave. I copied those records. There is more I need to tell you.','She requests a second interview. Her full signed statement is now available in file 12. Check it against the other evidence.'];}
 }
 if(!reply)return;save();renderWorkspace();
 $('#conversation').innerHTML=`<div class="dialogue"><span class="eyebrow">${reply[0]}</span><blockquote>“${reply[1]}”</blockquote><p>${reply[2]}</p>${state.trust&&key==='elena-records'?'<button class="secondary" data-evidence="12">Read the signed statement →</button>':''}</div>`;
 $('#conversation').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'nearest'});
}
function timeline(){
 const events=[
 [1,'EVENING','The farewell party','Elena is photographed with Marin. A second party photograph may hold another connection.'],
 [8,'23:48','A private message','An unknown sender proposes a meeting at 01:15.'],
 [11,'00:38','A discharge recorded','The recovered record logs 1,200 litres discharged until 00:52.'],
 [4,'01:12:46','Someone crosses Deck 07','The jacket is visible. The wearer’s face is not.'],
 [10,'01:12:47','Recording disabled','CAM 04 is manually disabled; it resumes at 01:26:09.'],
 [8,'01:15','The proposed meeting','This is the requested meeting time, not proof that a meeting happened.'],
 [9,'01:18','RB-02 leaves','J. Marin is listed as operator. Purpose and authorization are blank.'],
 [9,'02:06','RB-02 returns','The log records the boat’s return. It does not list its passengers.'],
 [11,'03:10','An internal export','The recovered discharge record is exported after the boat journey.'],
 [5,'DAY 3','Elena is found','A fisherman discovers her on an island. A navy bag sits beside her.']
 ];
 return heading('RECONSTRUCTION / SHIP TIME','Put the night in order.','Only reviewed evidence appears here. The same timeline can support very different assumptions.')+`<div class="timeline">${events.filter(x=>viewed(x[0])).map(x=>`<div class="timeline-row"><time>${x[1]}</time><div><h3>${x[2]}</h3><p>${x[3]}</p><button class="text-button" data-evidence="${x[0]}">Review source E—${String(x[0]).padStart(2,'0')} ↗</button></div></div>`).join('')||'<p class="empty">Inspect a file to begin your reconstruction.</p>'}</div>`;
}
function notebook(){return heading('YOUR WORKING FILE / OBSERVATIONS','Keep the loose threads.','Record what you know, what you suspect, and what you still need to check.')+`<div class="notebook-layout"><div><label class="notebook-label" for="notes">Your private case notes</label><textarea id="notes" class="notes" placeholder="What did you actually observe? Which accounts conflict?">${esc(state.notes)}</textarea><p class="small-note" id="save-status">${storageOK?'Saved on this browser as you type.':'Browser saving is unavailable. Download your notes before leaving.'}</p><button class="secondary" data-action="download-notes">Download notes ↓</button></div><div><span class="eyebrow">PINNED EVIDENCE</span>${state.pinned.map(n=>{const e=EVIDENCE.find(e=>e.id===n);return `<div class="pinned-item"><button data-evidence="${n}">${e.title} ↗</button><small>E—${String(n).padStart(2,'0')}</small></div>`;}).join('')||'<p class="empty">Open an evidence file and select “Pin to notebook” to collect your leads here.</p>'}<div class="notice"><h3 class="serif">Preserve the record.</h3><p>${state.backup?'A copy of every reviewed record is secured in your case file. New reviewed records are included automatically.':'Before confronting a cover-up, secure copies of the records you have reviewed.'}</p><button class="secondary" data-action="backup" ${state.backup?'disabled':''}>${state.backup?'✓ Evidence copies secured':'Secure evidence copies'}</button><p class="small-note">An action within the fictional investigation. Use “Download notes” for a real text export.</p></div></div></div>`;}
function req(ok,text){return `<li class="${ok?'met':''}">${ok?'✓':'○'} ${text}</li>`;}
function conclusion(){return heading('YOUR DECISION / THREE POSSIBLE OUTCOMES','What do you believe?','Choose what to do with the evidence. You will review your decision before it becomes final.')+
 (state.chapter<2?'<div class="notice"><p>The search is still underway. Review four files and follow the search from the evidence room before closing the case.</p><button class="secondary" data-go="evidence">Return to the evidence room →</button></div>':`<div class="decision-grid"><article class="decision"><span class="eyebrow">PURSUE THE INVESTIGATION</span><h2>Submit the evidence.</h2><p>Support Elena’s account with the records and send a preserved case file to investigators.</p><ul class="requirements">${req([6,9,10,11].every(viewed),'Review files 06, 09, 10 and 11')}${req(state.trust&&viewed(12),'Gain Elena’s trust; read file 12')}${req(state.backup,'Secure copies in your notebook')}</ul><button class="primary" data-action="resolve-truth" ${!truthReady()?'disabled':''}>Build your submission →</button></article><article class="decision"><span class="eyebrow">TAKE THE DEAL</span><h2>Let her go home.</h2><p>Accept the manager’s offer. Suppress the evidence and close the disappearance as an accident.</p><ul class="requirements">${req(viewed(11),'Read the discharge record')}${req(state.manager,'Hear the manager’s offer')}${req(true,'Understand that the records stay hidden')}</ul><button class="secondary" data-action="resolve-silence" ${!silenceReady()?'disabled':''}>Consider the offer →</button></article><article class="decision"><span class="eyebrow">MAKE AN ACCUSATION</span><h2>Name Marin.</h2><p>Argue that the message and the unauthorized boat journey show he took Elena against her will.</p><ul class="requirements">${req(viewed(8)&&viewed(9),'Review the message and boat log')}${req(true,'Review the limits of those clues')}${req(true,'Confirm a formal accusation')}</ul><button class="danger" data-action="resolve-wrong" ${!viewed(8)||!viewed(9)?'disabled':''}>Review this accusation →</button></article></div><p class="small-note">You may return to the evidence room at any time before confirming a decision.</p>`);}
function showMessage(title,body){lastFocus=document.activeElement;$('#message-title').textContent=title;$('#message-body').innerHTML=body;$('#message-dialog').showModal();}
function closeMessage(){$('#message-dialog').close();lastFocus?.isConnected&&lastFocus.focus({preventScroll:true});}
function resolve(kind){
 if(state.chapter<2)return;
 if(kind==='truth'){
  if(!truthReady())return;
  showMessage('Build your evidence file.',`<p>Choose the three sources that most directly support the journey, the environmental offence, and Elena’s account.</p><form id="submission-form">${[1,4,9,11,12].map(n=>{let e=EVIDENCE.find(e=>e.id===n);return `<label><input type="checkbox" name="source" value="${n}"><span>E—${String(n).padStart(2,'0')} · ${e.title}</span></label>`;}).join('')}<p id="submission-feedback" role="status" class="small-note"></p><div class="button-row"><button type="submit" class="primary">Submit to investigators →</button><button type="button" data-action="close-message" class="secondary">Keep investigating</button></div></form>`);
 }else if(kind==='silence'){
  if(!silenceReady())return;
  showMessage('Accept the manager’s deal?',`<p>The offer requires you to suppress the records and support an accident account. Elena can return home and Marin will be left alone, but the dumping will remain hidden.</p><p class="observation">You are choosing silence with knowledge of the evidence.</p><div class="button-row"><button class="primary" data-finish="silence">Accept the deal</button><button class="secondary" data-action="close-message">Keep investigating</button></div>`);
 }else{
  if(!viewed(8)||!viewed(9))return;
  showMessage('Confirm your accusation?',`<p>The message and boat log link Marin to a secret journey. They do not establish that Elena was forced to leave.</p><p class="observation">${viewed(12)?'Elena’s signed statement says Marin helped her willingly. Accusing him would disregard that testimony.':'The jacket’s wearer is unidentified. Elena’s reason for leaving and the security interruption remain unresolved.'}</p><p>A formal accusation will close this route of the investigation.</p><div class="button-row"><button class="danger" data-finish="wrong">Confirm accusation against Marin</button><button class="secondary" data-action="close-message">Reconsider</button></div>`);
 }
}
function finish(kind){
 if(!ENDINGS[kind])return;
 if(kind==='truth'&&!truthReady()||kind==='silence'&&!silenceReady()||kind==='wrong'&&(!viewed(8)||!viewed(9)||state.chapter<2))return;
 if($('#message-dialog').open)$('#message-dialog').close();state.ending=kind;if(!state.endings.includes(kind))state.endings.push(kind);save();render(true);
}
function renderEnding(){const e=ENDINGS[state.ending];$('#main').innerHTML=`<section class="ending"><div class="ending-layout"><div><span class="eyebrow">${e.kicker}</span><h1>${e.title}</h1><p>${e.body}</p><blockquote>${e.quote}</blockquote><span class="found-endings">${state.endings.length} OF 3 ENDINGS DISCOVERED</span></div><div><a href="${asset(e.image)}" target="_blank" rel="noopener" aria-label="Open ending image at full size"><img class="ending-image" src="${asset(e.image)}" alt="${state.ending==='truth'?'Newspaper announcing an investigation into the Aurora cruise scandal.':state.ending==='silence'?'Elena reunited with her family while an Aurora Cruises advert plays on TV.':'Close-up of the security manager carrying the navy waterproof bag.'}"></a><p class="small-note">Select the image to open the full-size version.</p></div></div><div class="afterword"><span class="eyebrow">YOUR INVESTIGATION</span><p>${e.after}</p></div><div class="button-row"><button class="primary" data-action="reconsider">Return to desk ↗</button><button class="secondary" data-action="restart">Start a fresh file</button><button class="text-button" data-action="credits">Chain of custody</button></div></section>`;}
function downloadNotes(){const lines=['THE MISSING PASSENGER — YOUR CASE NOTES','',state.notes||'(No notes entered.)','','REVIEWED EVIDENCE',...state.seen.map(n=>{const e=EVIDENCE.find(e=>e.id===n);return `E-${String(n).padStart(2,'0')}: ${e.title}\n${e.text}`;}),'',`Evidence copies secured in game: ${state.backup?'Yes':'No'}`];const blob=new Blob([lines.join('\n\n')],{type:'text/plain;charset=utf-8'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='aurora-case-notes.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function action(name){switch(name){
 case 'start':state.started=true;home=false;save();render(true);break;
 case 'help':showMessage('File-handling instructions',`<ol><li><strong>Open a clue.</strong> Click a photograph or document. Use + to enlarge it, or open its transcript. Close the viewer to return to the desk.</li><li><strong>Follow your next step.</strong> The note at the top tells you what you can do next. After four files, choose “Continue the search” or “Follow the search” to begin chapter two.</li><li><strong>Ask and compare.</strong> Open “Witnesses” to ask questions. Some questions unlock after you read the relevant clues. You can pin files and keep notes.</li><li><strong>Make your decision.</strong> Open “Close the case” to see three possible actions and what each still needs. You can keep investigating before confirming.</li></ol><p>You choose the order. The guide never chooses an ending for you. To build a full submission, hear Elena’s account and secure evidence copies in your notebook.</p><p>Progress is saved on this browser when storage is available. You can download your notes. No account or personal information is required.</p><p>Content note: disappearance, threats, and non-graphic bruises. No jump scares or autoplay audio.</p>`);break;
 case 'credits':showMessage('Chain of custody / Credits',`<span class="eyebrow">VISUAL STORYTELLING / INTERACTIVE PIECE</span><p><strong>The Missing Passenger</strong> is a fictional mystery about appearances, evidence and who gets to control a public story.</p><h3>Images & development</h3><p>The 15 photographs, fictional documents and ending images were supplied by the project team. AI tools were used in this chat to develop the story, generate and edit visual assets, and help build the website.</p><p>Some visuals were developed from supplied reference photographs. Reference-image ownership and any required permissions should be recorded by the team before public distribution. The team’s final credits should name each member and their contribution.</p><h3>Reading the evidence fairly</h3><p>All characters, company records, news outlets and events belong to the fictional case. An outfit, a damaged object or an unauthorized trip cannot establish guilt on its own. Witness accounts should be compared with independent records.</p><h3>Accessibility</h3><p>All evidence includes a text transcript. Images open in a keyboard-accessible viewer with zoom controls. The story has no timed choices. Motion follows your device preferences.</p>`);break;
 case 'close':closeEvidence();break;
 case 'close-message':closeMessage();break;
 case 'zoom-in':setZoom(zoom+25);break;
 case 'zoom-out':setZoom(zoom-25);break;
 case 'fit':setZoom(100);break;
 case 'pin':if(!currentEvidence)return;{const id=currentEvidence.id;state.pinned=state.pinned.includes(id)?state.pinned.filter(n=>n!==id):[...state.pinned,id];save();$('#evidence-info [data-action="pin"]').textContent=state.pinned.includes(id)?'✓ Pinned to notebook':'＋ Pin to notebook';toast(state.pinned.includes(id)?'Evidence pinned to your notebook.':'Evidence removed from your notebook.');}break;
 case 'rescue':if(state.chapter!==1||state.seen.length<4)return;showMessage('Three days later.',`<span class="eyebrow">INCOMING UPDATE / ISLA BRUMA</span><h3>Elena has been found alive.</h3><p>A fisherman discovers her on a rocky island shore. She is exhausted, bruised, and reluctant to explain what happened. The rescue has changed the investigation.</p><p>New photographs and records are now available. Finding her is only the beginning of the truth.</p><button class="primary" data-action="chapter-two">Open chapter two →</button>`);break;
 case 'chapter-two':if(state.seen.length<4)return;closeMessage();state.chapter=2;state.tab='evidence';filter='All';save();render(true);openEvidence(5);break;
 case 'backup':state.backup=true;save();render();toast('Copies secured in your fictional case file.');break;
 case 'download-notes':downloadNotes();break;
 case 'resolve-truth':resolve('truth');break;
 case 'resolve-silence':resolve('silence');break;
 case 'resolve-wrong':resolve('wrong');break;
 case 'reconsider':state.ending=null;state.tab='evidence';save();render(true);break;
 case 'restart':showMessage('Start a new investigation?',`<p>This clears your reviewed files, witness choices and notes. Your collection of discovered endings will remain.</p><div class="button-row"><button class="primary" data-action="confirm-restart">Start a new case</button><button class="secondary" data-action="close-message">Keep my progress</button></div>`);break;
 case 'confirm-restart':{const endings=state.endings;state={...fresh(),endings};home=true;filter='All';closeMessage();save();render(true);}break;
}}
document.addEventListener('click',event=>{
 const el=event.target.closest('button,a');if(!el||el.disabled)return;
 if(el.classList.contains('brand')){event.preventDefault();home=true;render(true);return;}
 if(el.dataset.action){action(el.dataset.action);return;}
 const tab=el.dataset.tab||el.dataset.go;if(tab){state.tab=tab;save();render(true);return;}
 if(el.dataset.filter){filter=el.dataset.filter;render();$(`[data-filter="${filter}"]`)?.focus({preventScroll:true});return;}
 if(el.dataset.evidence){openEvidence(Number(el.dataset.evidence));return;}
 if(el.dataset.talk){talk(el.dataset.talk);return;}
 if(el.dataset.finish)finish(el.dataset.finish);
});
document.addEventListener('input',e=>{if(e.target.id==='notes'){state.notes=e.target.value;save();$('#save-status').textContent=storageOK?'Saved on this browser.':'Saving unavailable. Download your notes before leaving.';}});
document.addEventListener('submit',e=>{if(e.target.id!=='submission-form')return;e.preventDefault();const selected=[...new FormData(e.target).getAll('source')].map(Number);if(selected.length===3&&[9,11,12].every(n=>selected.includes(n)))finish('truth');else $('#submission-feedback').textContent='Choose exactly three sources: one for the boat journey, one recording the discharge, and Elena’s signed account. Photographs support the context but cannot establish all three on their own.';});
$('#viewer').addEventListener('cancel',e=>{e.preventDefault();closeEvidence();});
$('#message-dialog').addEventListener('cancel',e=>{e.preventDefault();closeMessage();});
render();
