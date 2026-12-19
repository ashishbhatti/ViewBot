'use strict';
const el=id=>document.getElementById(id);
const paths={
 volume:'M4 9h4l5-4v14l-5-4H4z M16 9q3 3 0 6 M19 6q6 6 0 12',
 mute:'M3 9h4l5-4v14l-5-4H3zM16 10l5 5m0-5-5 5',
 focus:'M3 8V5q0-2 2-2h3M16 3h3q2 0 2 2v3M21 16v3q0 2-2 2h-3M8 21H5q-2 0-2-2v-3M8 12a4 4 0 1 1 8 0 4 4 0 1 1-8 0',
 route:'M3 17a3 3 0 1 0 6 0 3 3 0 1 0-6 0 M15 6a3 3 0 1 0 6 0 3 3 0 1 0-6 0 M15 6H7a3 3 0 0 0 0 6h10a3 3 0 1 1 0 6H9',
 help:'M2.5 12a9.5 9.5 0 1 0 19 0 9.5 9.5 0 1 0-19 0 M9 9a3 3 0 0 1 6 .2c0 2.1-3 2.4-3 4.1 M12 16.7v.2',
 info:'M2.5 12a9.5 9.5 0 1 0 19 0 9.5 9.5 0 1 0-19 0 M12 16v-5M12 7.6v.2',
 camera:'M5 6h2.5L9 3.8h6L16.5 6H19q2 0 2 2v10q0 2-2 2H5q-2 0-2-2V8q0-2 2-2 M8 13a4 4 0 1 0 8 0 4 4 0 1 0-8 0',
 screen:'M4 4h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V6q0-2 2-2M12 18v3M8 21h8',
 upload:'M12 16V3m-5 5 5-5 5 5M4 15v3q0 2 2 2h12q2 0 2-2v-3',
 image:'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2 M3 17l5-4 4 3 5-6 4 5M6.5 8a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0',
 expand:'M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5',
 collapse:'M8 4v5H3m18 0h-5V4M3 15h5v5m8 0v-5h5',
 eye:'M2 12Q12-3 22 12 12 27 2 12M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
 spark:'M9 3q.6 8 7.5 9Q9.5 13 9 21 8 13 2 12 8 11 9 3Z M18 2v6m-3-3h6M19 16v4m-2-2h4',
 language:'M2 6h12M8 3v3m3 0q-.5 7-8 11M5 9q1.5 4 6 6M12 21l4.5-11 4.5 11m-7-4h5',
 down:'M6 9l6 6 6-6', right:'M4 12h16m-6-6 6 6-6 6', use:'M6 18 18 6M7 6h11v11',
 mic:'M9 5a3 3 0 1 1 6 0v6a3 3 0 1 1-6 0zM5 10v1a7 7 0 0 0 14 0v-1M12 18v4m-3 0h6',
 pointer:'M4 3l16 7-7 3-3 7Z M13 13l7 7',
 x:'M6 6l12 12m0-12L6 18',
 lock:'M7 10V7a5 5 0 0 1 10 0v3M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2 M12 15v2',
 play:'M6 4v16l14-8Z'
};
function icon(name){
 return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>';
}
document.querySelectorAll('[data-icon]').forEach(i=>i.innerHTML=icon(i.dataset.icon));
const photo=el('photo'), overlay=el('overlay'), goal=el('goal'), lang=el('lang'), send=el('send');
const inputCanvas=document.createElement('canvas');
const ctx=inputCanvas.getContext('2d',{willReadFrequently:true});
const practicePhotos={
 open:'Empty blue and yellow sockets, orange cable unplugged',
 wan:'Orange cable plugged into the blue WAN socket',
 lan:'Orange cable plugged into a yellow socket'
};
const messages={
 hi:{send:'दिखाओ',loading:'देख रहे हैं…',hear:'सुन रहे हैं…',question:'कहाँ देखना है?',err:'अभी जवाब नहीं मिल पाया। फिर से कोशिश करें।',empty:'पहले अपना सवाल लिखें।',unknown:'इस तस्वीर में पोर्ट साफ़ नहीं दिख रहा। नीले या पीले पोर्ट के बारे में पूछें।',ideas:['इंटरनेट की तार कहाँ लगेगी?','बाएँ से दूसरा पीला पोर्ट कहाँ है?','USB पोर्ट कहाँ है?','नारंगी तार किस पोर्ट में है?','नीला पोर्ट कहाँ है?','दाएँ से पहला पीला पोर्ट दिखाओ।']},
 en:{send:'Show me',loading:'Looking…',hear:'Listening…',question:'What should I find?',err:'Guidance unavailable. Try again.',empty:'Type a question first.',unknown:'I can’t locate that here. Try the blue or yellow ports in a router photo.',ideas:['Where does the internet cable go?','Show the second yellow port from the left','Where is the USB port?','Which port has the orange cable?','Where is the blue port?','Show the first yellow port from the right']},
 hinglish:{send:'Dikhao',loading:'Dekh rahe hain…',hear:'Sun rahe hain…',question:'Kya dhoondhna hai?',err:'Abhi jawab nahi mila. Phir se try karein.',empty:'Pehle apna sawaal likhiye.',unknown:'Yahaan clear nahi dikh raha. Blue ya yellow port ke baare mein poochhiye.',ideas:['Internet ki taar kahan lagegi?','Left se doosra yellow port dikhao','USB port kahan hai?','Orange cable kis port mein hai?','Blue port kahan hai?','Right se pehla yellow port dikhao']}
};
messages.hi.ideas.push('पावर बटन कहाँ है?', 'मॉडल नंबर दिखाओ।', 'सेटिंग्स कहाँ हैं?', 'खोजने के लिए कहाँ दबाऊँ?');
messages.hinglish.ideas.push('Power button kahan hai?', 'Model number dikhao', 'Settings kahan hain?', 'Search karne ke liye kahan tap karun?');
messages.en.ideas.push('Where is the power button?', 'Show me the model number', 'Where are the settings?', 'Where can I search?');
let current='open',rev=0,request=null,jpeg='',hint=null,showMark=true,voice=true,speechInput=null,listening=false,loadId=0;
let screenPhoto=false,loadingImage=false;
let practice=location.protocol==='file:',modelReady=null;
let queries=0,unknown=0,subtotal=0,toastID;
const speakAPI=window.speechSynthesis;
const words=()=>messages[lang.value];
function toast(s){clearTimeout(toastID);el('toast').textContent=s;el('toast').hidden=false;toastID=setTimeout(()=>el('toast').hidden=true,4400)}
function speak(line){
  if(!voice||!line)return;
  const v=rev;
  const unavailable=()=>{if(rev===v)el('voiceHint').textContent='No matching voice available. The instruction is shown above.'};
  if(!speakAPI||!window.SpeechSynthesisUtterance)return unavailable();
  try{
    const locale=lang.value==='en'?'en-IN':'hi-IN', all=speakAPI.getVoices();
    const available=all.filter(x=>x.lang.replace('_','-').toLowerCase().startsWith(locale.slice(0,2)+'-'));
    if(all.length&&!available.length)return unavailable();
    speakAPI.cancel();
    const u=new SpeechSynthesisUtterance(line);
    u.lang=locale;u.rate=.94;
    const preferred=available.find(x=>x.lang===locale&&x.localService)||available.find(x=>x.lang===locale)||available[0];
    if(preferred)u.voice=preferred;
    u.onerror=e=>{if(!['canceled','interrupted'].includes(e.error))unavailable()};
    speakAPI.speak(u);
  }catch{unavailable()}
}
function listeningStop(){
 if(listening){listening=false;speechInput?.abort();el('mic').classList.remove('listening')}
}
function wipe(){
  rev++;request?.abort();request=null;listeningStop();speakAPI?.cancel();
  hint=null;showMark=true;draw();el('reply').hidden=true;el('examples').hidden=false;
  el('voiceHint').textContent='';el('say').textContent='';el('statusFlag').hidden=true;
  el('sendLabel').textContent=words().send;send.classList.remove('busy');send.removeAttribute('aria-busy');send.disabled=!jpeg||loadingImage;
}
function examples(){
  const ideas=words().ideas;
  const group=current==='open'?[1,practice?5:2]:current==='upload'?(practice?[4,1]:screenPhoto?[8,9]:[6,7]):[3,1];
  el('ideas').replaceChildren();
  for(const idx of group){
    const item=document.createElement('button');
    item.type='button';item.lang=lang.value==='hi'?'hi':'en';item.textContent=ideas[idx];item.insertAdjacentHTML('beforeend',icon('use'));
    item.onclick=()=>{wipe();goal.value=ideas[idx];goal.focus()};el('ideas').append(item)
  }
  goal.placeholder=words().question;goal.lang=el('lang').value==='hi'?'hi':'en';
}
function setSourceButtons(){
 document.querySelectorAll('[data-scene]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.scene===current));
 el('photoTag').querySelector('span').textContent=current==='upload'?(screenPhoto?'Screen capture':'Your photo'):'Sample photo';
}
async function source(name,file,isScreen=false){
  const id=++loadId;
  loadingImage=true;wipe();
  const temp=file?URL.createObjectURL(file):null;
  const img=new Image();img.src=temp||document.querySelector('[data-scene="'+name+'"] img').src;
  try{
    await img.decode();
    if(loadId!==id)return;
    if(!img.naturalWidth||!img.naturalHeight||img.naturalWidth*img.naturalHeight>60000000)throw Error();
    const scale=Math.min(1,1280/Math.max(img.naturalWidth,img.naturalHeight));
    inputCanvas.width=Math.round(img.naturalWidth*scale);
    inputCanvas.height=Math.round(img.naturalHeight*scale);
    ctx.fillStyle='#fff';ctx.fillRect(0,0,inputCanvas.width,inputCanvas.height);
    ctx.drawImage(img,0,0,inputCanvas.width,inputCanvas.height);
    let url=inputCanvas.toDataURL('image/jpeg',.84);
    if(url.length>1850000)url=inputCanvas.toDataURL('image/jpeg',.64);
    if(!url.startsWith('data:image/jpeg')||url.length>1900000)throw Error();
    const defaultPrompt=Object.values(messages).some(x=>x.ideas.includes(goal.value));
    jpeg=url;current=name;screenPhoto=isScreen;
    photo.src=url;photo.alt=file?(isScreen?'Your selected screen':'Your selected photo'):practicePhotos[name];
    if(file&&defaultPrompt)goal.value='';
    else if(!file&&(!goal.value||defaultPrompt))goal.value=words().ideas[name==='open'?0:3];
    setSourceButtons();examples();wipe();fit();
    if(file)goal.focus();
  }catch{
    if(loadId!==id)return;
    send.disabled=!jpeg;toast('Could not read the picture. Use a smaller JPEG, PNG or WebP photo.');
  }finally{
    if(temp)URL.revokeObjectURL(temp);
    if(loadId===id){loadingImage=false;send.disabled=!jpeg}
  }
}
function fit(){
 const s=el('stage'),f=el('frame');
 if(!inputCanvas.width||!s.clientWidth)return;
 const scale=Math.min(s.clientWidth/inputCanvas.width,s.clientHeight/inputCanvas.height);
 f.style.width=Math.floor(scale*inputCanvas.width)+'px';f.style.height=Math.floor(scale*inputCanvas.height)+'px';draw();
}
function valid(b){
 return Array.isArray(b)&&b.length===4&&b.every(n=>Number.isInteger(n)&&n>=0&&n<=1000)&&b[2]>b[0]&&b[3]>b[1];
}
function draw(){
  const w=overlay.clientWidth,h=overlay.clientHeight,ratio=Math.min(3,window.devicePixelRatio||1);
  overlay.width=Math.round(w*ratio);overlay.height=Math.round(h*ratio);
  el('marks').hidden=!hint;
  if(!hint||!showMark||!w||!h)return;
  const c=overlay.getContext('2d');c.scale(ratio,ratio);
  const [y1,x1,y2,x2]=hint.box;
  const x=w*(x1+x2)/2000,y=h*(y1+y2)/2000;
  const rx=Math.max(8,w*(x2-x1)/2000),ry=Math.max(8,h*(y2-y1)/2000);
  const color='#185afc', thick=Math.max(3,Math.min(5,w/155));
  function line(){for(const [stroke,width] of [['#12295782',thick+4],['white',thick+2.2],[color,thick]]){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}}
  c.lineJoin=c.lineCap='round';c.beginPath();c.ellipse(x,y,rx,ry,0,0,2*Math.PI);
  c.fillStyle='#1a55ff1a';c.fill();line();
  const font=Math.max(12,Math.min(17,w*.023)),height=font+17;
  c.font='600 '+font+'px system-ui,sans-serif';
  let label=(hint.label||'Here').slice(0,42);
  while(label.length>2&&c.measureText(label).width>w*.54)label=label.slice(0,-2)+'…';
  const width=Math.min(w-6,c.measureText(label).width+24);
  if(w<85||h<height*2)return;
  const above=y-ry>height+31||y+ry>h-height-30,sign=above?-1:1;
  const lean=x>w*.6?-1:1;
  const ax=Math.min(w-width/2-5,Math.max(width/2+5,x+lean*(rx+w*.105)));
  const ay=Math.max(height/2+6,Math.min(h-height/2-6,y+sign*(ry+height/2+h*.131)));
  const A=[ax,ay-sign*height/2],B=[x+lean*rx*.45,y+sign*ry*.895];
  const control=[B[0]+lean*(Math.abs(A[0]-B[0])*.17),A[1]-sign*h*.03];
  if(Math.abs(B[1]-A[1])>12){
    const d=Math.atan2(B[1]-control[1],B[0]-control[0]);
    c.beginPath();c.moveTo(...A);c.quadraticCurveTo(...control,...B);
    for(const a of [-.54,.54]){c.moveTo(...B);c.lineTo(B[0]-3.1*thick*Math.cos(d+a),B[1]-3.1*thick*Math.sin(d+a))}line();
  }
  c.fillStyle=color;c.beginPath();c.roundRect(ax-width/2,ay-height/2,width,height,10);c.fill();
  c.strokeStyle='#ffffff';c.lineWidth=1.5;c.stroke();c.fillStyle='white';c.textAlign='center';c.textBaseline='middle';c.fillText(label,ax,ay);
}
function showReply(data,shouldSpeak){
  el('reply').hidden=false;el('examples').hidden=true;
  el('reply').classList.toggle('failure',!!data.error);
  hint=data.status==='guide'&&valid(data.box)&&!data.error?data:null;
  el('replyTitle').textContent=data.error?'Guidance unavailable':hint?(practice?'On-device detection':data.label||'Your guide'):data.status==='done'?'Complete':'Check the photo';
  el('say').lang=goal.lang;el('say').textContent=data.say||data.error||words().err;
  el('voiceHint').textContent='';el('replay').hidden=!!data.error;
  el('marks').innerHTML=icon('eye')+' Hide mark';
  el('receipt').hidden=practice;
  if(!practice)renderReceipt(data);
  draw();if(shouldSpeak&&!data.error)speak(data.say);
}
function money(n){return Number.isFinite(n)&&n>=0?'$'+(n===0?'0.00':n.toFixed(6).replace(/0+$/,'').replace(/\.$/,'')):'Unknown'}
const routeNames={cheap:'Fast',strong:'Spatial',reuse:'Reuse',ask:'Clarify',error:'Error'};
function routeKey(data){
  return data.error?'error':Object.hasOwn(routeNames,data.route)?data.route:'ask';
}
function modelName(data){
  return data.route==='reuse'?'Saved answer':data.route==='ask'?'No model call':data.model||'—';
}
function renderReceipt(data){
  const key=routeKey(data);
  el('routeTag').className='pill '+key;
  el('routeTag').textContent=routeNames[key];
  el('routeModel').textContent=modelName(data);
  el('routePrice').textContent=money(data.costUsd);
  el('routeReason').textContent=(data.reason||data.error||'No route information')+
    (data.ms>0?' · '+(data.ms/1000).toFixed(1)+' s':'');
}
let serverBudget=0;
function updateSpend(data){
  if(Number.isFinite(data.budgetUsd))serverBudget=data.budgetUsd;
  const used=data.knownSpentUsd,unknowns=data.unknownCalls;
  if(!serverBudget||!Number.isFinite(used))return;
  el('spend').hidden=false;
  el('budgetBar').max=serverBudget;el('budgetBar').value=used;
  el('meterValue').textContent=money(used)+' of $'+serverBudget.toFixed(2);
  el('budgetNote').textContent=(unknowns>0?unknowns+' calls with unknown cost excluded. ':'')+
     (used>=serverBudget?'Budget reached. New model calls are paused.':'Shared across tabs since the server started. New calls pause at the limit.');
}
function record(data,dt){
  const tr=document.createElement('tr');
  const cell=(s,field)=>{const c=document.createElement('td');c.textContent=s;c.dataset.field=field;tr.append(c);return c};
  const a=cell('','Route'),tag=document.createElement('b');
  const key=routeKey(data);
  tag.className='pill '+key;tag.textContent=routeNames[key];a.append(tag,document.createTextNode(data.reason||data.error||'No route information'));
  cell(modelName(data),'Model');
  const u=data.usage;
  cell(u&&Number.isFinite(u.inTokens)&&Number.isFinite(u.outTokens)?u.inTokens+' / '+u.outTokens:'—','Tokens in / out');
  cell(Math.round(data.ms??dt)+' ms','Latency');cell(money(data.costUsd),'Est. cost');
  el('log').prepend(tr);el('count').textContent=++queries;
  el('session').hidden=false;el('empty').hidden=true;
  if(Number.isFinite(data.costUsd)&&data.costUsd>=0)subtotal+=data.costUsd;else unknown++;
  el('unknown').textContent=unknown?unknown+' unknown':'';
  el('total').textContent=money(subtotal);
  updateSpend(data);
}
async function ask(e){
  e?.preventDefault();if(!jpeg||request||send.disabled)return;wipe();
  const q=goal.value.trim();
  if(!q){goal.focus();return toast(words().empty)}
  const id=rev,t=performance.now();
  if(practice){
    const result=window.findPorts?.(ctx.getImageData(0,0,inputCanvas.width,inputCanvas.height),q,lang.value);
    return showReply(result||{status:'ask',say:words().unknown},true);
  }
  request=new AbortController();
  const controller=request,timeout=setTimeout(()=>controller.abort(),65000);
  send.disabled=true;send.setAttribute('aria-busy','true');
  el('statusFlag').textContent=words().loading;el('statusFlag').hidden=false;
  send.classList.add('busy');el('sendLabel').textContent=words().loading;
  try{
    const res=await fetch('/api/guide',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({goal:q,lang:lang.value,jpeg,requestId:id}),signal:controller.signal});
    const data=await res.json();
    if(id!==rev)return;
    if(!res.ok||data.requestId!==id){
      throw Error(!res.ok?'request':'outdated');
    }
    if(data.status==='guide'&&!valid(data.box))Object.assign(data,{box:[],status:'ask',error:'Invalid location',say:words().err});
    record(data,performance.now()-t);showReply(data,true);
  }catch{
    if(id!==rev)return;
    const error={status:'ask',error:'Guidance unavailable',say:words().err,reason:'Request did not complete',costUsd:null};
    record(error,performance.now()-t);showReply(error,false);
  }finally{
    clearTimeout(timeout);
    if(id===rev){request=null;el('statusFlag').hidden=true;send.disabled=false;send.removeAttribute('aria-busy');send.classList.remove('busy');el('sendLabel').textContent=words().send}
  }
}
function setMode(local){
  practice=local;
  el('practice').setAttribute('aria-pressed',local);
  el('live').setAttribute('aria-pressed',!local);
  el('empty').querySelector('p').textContent=local?'On-device practice makes no model calls.':'Ask a question to see the model, route and cost.';
  el('live').disabled=location.protocol==='file:'||modelReady===false;
  el('modeText').textContent=local?'On device':'Gemini';
  el('mode').classList.toggle('practice',local);
  el('disclosure').querySelector('span').textContent=local?'Practice uses colors and shapes on this device. No AI calls.':'Your photo and question may be sent to Gemini when you ask.';
  wipe();examples();el('modes').close();
}
async function checkServer(){
  let state='Start the local Dikhao server to use Gemini.';
  if(location.protocol!=='file:'){
    try{
      const res=await fetch('/api/status',{cache:'no-store',signal:AbortSignal.timeout(2200)});
      if(res.ok){
        const data=await res.json();modelReady=data.ready??data.hasKey??data.configured;
        updateSpend(data);
        el('live').disabled=modelReady===false;
        if(modelReady===false&&!practice)setMode(true);
      }
      state=modelReady===true?'A model key is configured.':modelReady===false?'Gemini needs a key. On-device practice is available.':'Live model access is unverified.';
    }catch{}
  }
  el('readyState').textContent=state;
}
el('query').onsubmit=ask;
goal.oninput=wipe;
goal.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&!e.shiftKey){e.preventDefault();ask()}};
lang.onchange=()=>{
  const old=Object.values(messages).map(x=>x.ideas.indexOf(goal.value)).find(i=>i>=0);
  if(old!==undefined)goal.value=words().ideas[old];wipe();examples();
};
el('pick').onclick=()=>el('upload').click();
for(const id of ['pick','takePhoto','pickScreen'])el(id).addEventListener('click',listeningStop,true);
if(window.setupCapture)window.setupCapture({
  photoButton:el('takePhoto'),screenButton:el('pickScreen'),fileInput:el('camera'),
  onPhoto:file=>source('upload',file,file.name==='screen.png'),notify:toast
});
else el('takePhoto').onclick=()=>el('camera').click();
for(const id of ['upload','camera'])el(id).onchange=e=>{const file=e.target.files[0];if(file)source('upload',file);e.target.value=''};
document.addEventListener('paste',event=>{
  if(document.querySelector('dialog[open]'))return;
  const file=Array.from(event.clipboardData?.files||[]).find(f=>f.type.startsWith('image/'));
  if(file){event.preventDefault();source('upload',file,/screen|screenshot/i.test(file.name))}
});
document.querySelectorAll('[data-scene]').forEach(b=>b.onclick=()=>source(b.dataset.scene));
el('sound').onclick=()=>{
 voice=!voice;el('sound').setAttribute('aria-pressed',voice);
 el('sound').innerHTML=icon(voice?'volume':'mute')+'<span>Voice '+(voice?'on':'off')+'</span>';
 if(!voice)speakAPI?.cancel();else if(!el('reply').hidden)speak(el('say').textContent);
};
el('replay').onclick=()=>{if(!voice)el('sound').click();else speak(el('say').textContent)};
el('resetReply').onclick=wipe;
el('marks').onclick=()=>{showMark=!showMark;draw();el('marks').innerHTML=icon('eye')+(showMark?' Hide mark':' Show mark')};
el('expand').onclick=()=>{
 const large=el('stage').classList.toggle('expanded');document.body.classList.toggle('enlarged',large);
 el('expand').innerHTML=icon(large?'collapse':'expand');el('expand').setAttribute('aria-label',large?'Close photo':'Expand photo');fit()
};
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('enlarged'))el('expand').click()});
for(const btn of ['help','routingHelp'])el(btn).onclick=()=>el('about').showModal();
el('closeHelp').onclick=()=>el('about').close();
el('mode').onclick=()=>{el('modes').showModal();checkServer()};
el('closeMode').onclick=()=>el('modes').close();
el('live').onclick=()=>setMode(false);
el('practice').onclick=()=>setMode(true);
const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
if(Recognition){
 el('mic').hidden=false;
 el('mic').onclick=()=>{
   if(listening){listeningStop();return}
   wipe();speechInput=new Recognition();const rec=speechInput;
   rec.lang=lang.value==='en'?'en-IN':'hi-IN';rec.continuous=false;rec.interimResults=false;
   rec.onresult=e=>{if(rec!==speechInput||!listening)return;goal.value=e.results[0][0].transcript;listening=false;el('mic').classList.remove('listening');ask()};
   rec.onend=()=>{if(rec===speechInput){listening=false;el('mic').classList.remove('listening')}};
   rec.onerror=e=>{if(e.error!=='aborted'&&rec===speechInput)toast('Microphone unavailable. Type your question instead.')};
   try{rec.start();listening=true;el('mic').classList.add('listening');toast(words().hear)}catch{rec.onend();toast('Type your question instead.')}
 };
}
el('guideTab').onclick=()=>window.scrollTo({top:0,behavior:'smooth'});
new ResizeObserver(fit).observe(el('stage'));
setMode(practice);source('open');checkServer();
