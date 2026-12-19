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
 play:'M6 4v16l14-8Z',
 zoom:'M3 10a7 7 0 1 0 14 0 7 7 0 1 0-14 0 M15 15l6 6M7 10h6M10 7v6',
 unzoom:'M3 10a7 7 0 1 0 14 0 7 7 0 1 0-14 0 M15 15l6 6M7 10h6'
};
function icon(name){
 return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>';
}
Object.assign(paths,{
  swap:'M3 8h18l-5-5 M21 16H3l5 5',
  replay:'M4 10a8.5 8.5 0 1 1 1 7M4 4v6h6',
  sound:paths.volume,arrow:'M12 20V4m-7 7 7-7 7 7',stop:'M6 6h12v12H6z'
});
const $=id=>document.getElementById(id);
document.querySelectorAll('[data-icon]').forEach(e=>e.innerHTML=icon(e.dataset.icon));
const q=$('question'),go=$('go'),still=$('still'),feed=$('feed'),ink=$('ink'),lang=$('lang');
const track=window.ViewBotTracker, synth=window.speechSynthesis;
const choices=[
 {id:'home',url:'home.jpg',title:'Home setup',ask:['इंटरनेट की तार कहाँ लगेगी?','Internet ki taar kahan lagegi?','Where does the internet cable go?']},
 {id:'industrial',url:'industrial.jpg',title:'Factory floor',ask:['P-02 गेज कहाँ है?','P-02 gauge kahan hai?','Which one is gauge P-02?']},
 {id:'pipe',url:'pipe.jpg',title:'Leaking pipe',ask:['पाइप से पानी कहाँ टपक रहा है?','Pipe se paani kahan tapak raha hai?','Where is the water dripping from the pipe?']},
 {id:'router',url:'assets/open.jpg',title:'Router',ask:['इंटरनेट की तार कहाँ लगेगी?','Internet ki taar kahan lagegi?','Where does the internet cable go?']}
];
const requestedScene=new URLSearchParams(location.search).get('scene');
const initialScene=Math.max(0,choices.findIndex(s=>s.id===requestedScene));
const examples=$('examples');
choices.forEach((item,index)=>{
  const button=document.createElement('button'),picture=document.createElement('img');
  picture.src=item.url;picture.alt='';
  button.append(picture, ['Home','Factory','Pipe','Router'][index]);
  button.onclick=()=>openPicture(index);
  examples.append(button);
});
if(choices[initialScene].id==='industrial')lang.value='en';
const sayIn=(hi,mix,en)=>lang.value==='hi'?hi:lang.value==='hinglish'?mix:en;
let source=0,version=0,sourceId=0,stream,voice=true,spoken,recognition,ready=false,busy=false;
let response,position,drawFrom=0,lastTracking=0,dirty=false,liveTime=0;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const snap=document.createElement('canvas');
const context=snap.getContext('2d',{alpha:false});
synth?.getVoices();
function message(text,state='AI guide'){
  $('words').lang=lang.value==='hi'?'hi':'en';
  $('words').textContent=text;
  $('state').textContent=state;
}
function readyText(){
  return sayIn('क्या ढूँढना है?','Kya dhoondhna hai?','What should I find?');
}
function formatUI(){
  q.lang=lang.value==='hi'?'hi':'en';q.placeholder=readyText();
  $('note').textContent=sayIn('सवाल पूछने पर सिर्फ़ एक तस्वीर Gemini को भेजी जाती है।','Ek sawaal par ek hi frame Gemini ko jaata hai.','One frame is sent to Gemini when you ask.');
  go.title=sayIn('दिखाओ','Dikhao','Show me');
  if(source>=0)q.value=choices[source].ask[lang.selectedIndex];
}
function stopSpeech(){
  spoken=null;synth?.cancel();
  if(recognition){recognition.abort();recognition=null}
  $('mic').classList.remove('active');
}
function speak(){
  if(!voice||!synth||!response?.say)return;
  stopSpeech();
  const code=lang.value==='en'?'en-IN':'hi-IN';
  const choices=synth.getVoices().filter(v=>v.lang.replace('_','-').startsWith(code.slice(0,2)+'-'));
  const speech=spoken=new SpeechSynthesisUtterance(response.say);
  speech.lang=code;speech.rate=.94;
  const local=choices.find(v=>v.localService&&v.lang.replace('_','-')===code)||choices[0];
  if(local)speech.voice=local;
  speech.onend=speech.onerror=()=>{if(speech===spoken)spoken=null};
  try{synth.speak(speech)}catch{spoken=null}
}
function fit(){
  const w=stream?feed.videoWidth:still.naturalWidth,h=stream?feed.videoHeight:still.naturalHeight;
  if(!w||!h)return;
  const s=Math.min($('scene').clientWidth/w,$('scene').clientHeight/h);
  $('view').style.width=Math.round(s*w)+'px';$('view').style.height=Math.round(s*h)+'px';
  const k=Math.min(1,1440/Math.max(w,h));
  ink.width=Math.round(k*w);ink.height=Math.round(k*h);dirty=true;
}
function layout(box){
  const side=$('companion').classList;
  side.toggle('left',box ? (box[1]+box[3])>1000 : choices[source]?.id==='industrial');
  side.toggle('high',!!box&&(box[0]+box[2])>990);
  $('scene').classList.toggle('avoidLeft',!!box&&box[2]>755&&box[1]+box[3]<=1000);
  $('scene').classList.toggle('avoidRight',!!box&&box[2]>755&&box[1]+box[3]>1000);
}
function refresh(){
  go.disabled=busy||!ready;go.setAttribute('aria-busy',String(busy));
  $('mic').disabled=busy||!ready;
  go.innerHTML=busy?'<span class="spin"></span>':icon('arrow');
  $('again').hidden=!response;
  $('erase').hidden=!response&&!position;
}
function clearGuide(){
  version++;stopSpeech();busy=false;response=null;position=null;track.reset();
  drawViewBotInk(ink,[],null,0);layout(null);
  $('route').hidden=true;
  message(readyText());refresh();
}
function stopStream(){
  const old=stream;stream=null;
  old?.getTracks().forEach(t=>t.stop());feed.srcObject=null;
  feed.hidden=true;still.hidden=false;$('end').hidden=true;
  $('screen').hidden=!navigator.mediaDevices?.getDisplayMedia;
  $('camera').hidden=false;
}
async function openPicture(which,file){
  const id=++sourceId;
  stopStream();source=which;ready=false;clearGuide();
  const tmp=file?URL.createObjectURL(file):null;
  const url=tmp||choices[which].url;
  try{
    const img=new Image();img.src=url;await img.decode();
    if(id!==sourceId)return;
    if(!img.naturalWidth||img.naturalWidth*img.naturalHeight>60000000)throw Error();
    still.src=url;still.alt=file?'Your photo':choices[which].title;
    await still.decode();if(id!==sourceId)return;
    $('backdrop').style.backgroundImage=file?'none':'url("'+url+'")';
    $('source').textContent=file?'Photo':choices[which].title+' · Sample';
    $('filmLink').href=choices[which]?.id==='industrial'?'film.html#industrial':'film.html';
    examples.hidden=!!file;
    Array.from(examples.children).forEach((b,i)=>b.setAttribute('aria-pressed',i===which));
    if(file)q.value='';
    formatUI();fit();ready=true;refresh();
  }catch{
    if(id!==sourceId)return;
    if(file){await openPicture(initialScene);message('Could not open that photo. Try a JPEG or PNG.')}
    else message('The sample could not be loaded.');
  }finally{if(tmp)URL.revokeObjectURL(tmp)}
}
async function share(screen){
  if(stream)return;
  const id=++sourceId;
  ready=false;clearGuide();message('Waiting for permission…');
  let next;
  try{
    const devices=navigator.mediaDevices;
    next=await (screen?devices.getDisplayMedia({audio:false,video:true,selfBrowserSurface:'exclude'}):
      devices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:800}}}));
    if(id!==sourceId){next.getTracks().forEach(t=>t.stop());return}
    stream=next;feed.srcObject=stream;
    stream.getVideoTracks()[0].onended=()=>{if(stream===next)openPicture(initialScene)};
    await feed.play();if(id!==sourceId)return;
    still.hidden=true;feed.hidden=false;
    $('camera').hidden=true;$('screen').hidden=true;$('end').hidden=false;
    $('backdrop').style.backgroundImage='none';
    source=-1;examples.hidden=true;q.value='';$('source').textContent=screen?'Live screen':'Live camera';
    message(readyText());ready=true;fit();refresh();
  }catch{
    if(id!==sourceId)return;
    if(next)next.getTracks().forEach(t=>t.stop());
    await openPicture(initialScene);
    message(screen?'Window sharing stopped.':'Camera unavailable. Choose a photo or allow camera access.');
  }
}
function capture(){
  const w=stream?feed.videoWidth:still.naturalWidth,h=stream?feed.videoHeight:still.naturalHeight;
  if(!w||!h||stream&&feed.readyState<2)throw Error('No frame');
  const s=Math.min(1,1280/Math.max(w,h));
  snap.width=Math.round(w*s);snap.height=Math.round(h*s);
  context.drawImage(stream?feed:still,0,0,snap.width,snap.height);
  let jpeg=snap.toDataURL('image/jpeg',.84);
  if(jpeg.length>1850000)jpeg=snap.toDataURL('image/jpeg',.64);
  return jpeg;
}
function startInk(){
  drawFrom=performance.now();dirty=true;layout(position);
  message(response.say||readyText(),stream&&position?'Tracking':'AI guide');
  refresh();speak();
}
function lose(){
  track.reset();position=null;response=null;stopSpeech();layout(null);
  drawViewBotInk(ink,[],null,0);
  message(sayIn('तस्वीर हिल गई। स्थिर रखकर फिर पूछें।','Camera ko stable rakhkar phir poochho.','Hold the view steady and ask again.'),'Tracking paused');
  refresh();
}
function writeCost(d){
  const name=({cheap:'Fast',strong:'Spatial',reuse:'Reuse',ask:'Clarify'})[d.route]||'Request';
  const total=Number.isFinite(d.costUsd)?d.costUsd?'$'+d.costUsd.toFixed(6):'$0.00':'Unknown cost';
  const row=document.createElement('p');
  row.textContent=[name,d.model,d.reason,total].filter(Boolean).join(' · ');
  $('history').prepend(row);
  return name+'  ·  '+total;
}
async function ask(e){
  e?.preventDefault();if(busy||!ready)return;
  if(!q.value.trim()){q.focus();return}
  clearGuide();const id=version;
  busy=true;refresh();q.blur();
  message(sayIn('देख रही हूँ…','Dekh rahi hoon…','Looking…'),'Gemini');
  try{
    const jpeg=capture();
    const answer=await fetch('/api/guide',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jpeg,requestId:id,goal:q.value.trim(),lang:lang.value}),signal:AbortSignal.timeout(65000)});
    const data=await answer.json();
    if(!answer.ok||data.requestId!==id)throw Error('Invalid response');
    const route=writeCost(data);if(id!==version)return;
    $('route').hidden=false;$('route').textContent=route+'   ↗';
    if(data.error)throw Error('No answer');
    response=data;
    if(data.status==='guide'){
      if(!Array.isArray(data.box)||data.box.length!==4||!data.box.every(n=>Number.isInteger(n)&&n>=0&&n<=1000)||data.box[0]>=data.box[2]||data.box[1]>=data.box[3])throw Error('Invalid point');
      position=data.box;
      if(stream){
        if(!track.start(snap,position))return lose();
        position=track.update(feedFrame());
        if(!position)return lose();
      }
    }
    startInk();
  }catch{
    if(id!==version)return;
    response=null;position=null;track.reset();
    message(sayIn('अभी जवाब नहीं मिला। फिर पूछें।','Abhi jawab nahi mila. Phir poochho.','No answer yet. Please try again.'),'Unavailable');
  }finally{if(id===version){busy=false;refresh()}}
}
const small=document.createElement('canvas'),videoCtx=small.getContext('2d',{alpha:false});
function feedFrame(){
  if(!feed.videoWidth||!feed.videoHeight||feed.readyState<2)return null;
  const scale=Math.min(1,480/Math.max(feed.videoWidth,feed.videoHeight));
  const w=Math.round(scale*feed.videoWidth),h=Math.round(scale*feed.videoHeight);
  if(small.width!==w||small.height!==h){small.width=w;small.height=h}
  videoCtx.drawImage(feed,0,0,w,h);
  return small;
}
const wave=$('wave'),wc=wave.getContext('2d');
function animateWave(time){
  wc.clearRect(0,0,540,140);
  const t=reduce?0:time*.001;
  const amp=spoken?1:busy?.69:.35;
  wc.globalCompositeOperation='lighter';
  for(let n=0;n<17;n++){
    const z=n/16;
    wc.beginPath();
    for(let i=0;i<=540;i+=3){
      const x=i/540;
      const envelope=Math.sin(x*Math.PI)**1.45;
      const y=70+envelope*(Math.sin(t*2.5+x*8+z*3.2)*30+Math.cos(x*21-t*3.8+z*3)*amp*23+Math.sin(x*10+t*6)*amp*9);
      if(i)wc.lineTo(i,y);else wc.moveTo(i,y);
    }
    wc.lineWidth=n%4===0?2.8:1.3;
    wc.strokeStyle='hsla('+(182+z*48)+',100%,62%,'+(n%4===0?.78:.36)+')';
    wc.stroke();
  }
}
function tick(time){
  if(time-liveTime>40&&(!reduce||!liveTime)){animateWave(time);liveTime=time}
  if(position){
    if(stream&&time-lastTracking>75){
      lastTracking=time;
      const next=track.update(feedFrame());
      if(!next)lose();
      else{
        if(Math.abs(next[0]-position[0])>2||Math.abs(next[1]-position[1])>2){position=next;dirty=true;layout(position)}
      }
    }
    if(position&&dirty){
      const progress=reduce?1:Math.min(1,(time-drawFrom)/1240);
      // The hologram keeps moving, so it is redrawn every frame unless the person asked for reduced motion.
      if(hologram){drawViewBotHolo(ink,position,response.label,progress,reduce?0:time);dirty=!reduce||progress<1}
      else{drawViewBotInk(ink,position,response.label,progress);dirty=progress<1}
    }
  }
  requestAnimationFrame(tick);
}
$('ask').onsubmit=ask;q.oninput=clearGuide;
lang.onchange=()=>{formatUI();clearGuide()};
$('again').onclick=()=>{if(response)startInk()};
let hologram=true; // holographic drawing by default; the toolbar button switches back to the hand-drawn ink
$('holo').onclick=()=>{hologram=!hologram;$('holo').setAttribute('aria-pressed',hologram);dirty=true};
$('erase').onclick=clearGuide;
$('switchScene').onclick=()=>openPicture((source+1)%choices.length);
$('sound').onclick=()=>{
  voice=!voice;$('sound').innerHTML=icon(voice?'sound':'mute');
  $('sound').setAttribute('aria-pressed',voice);$('sound').title=voice?'Voice on':'Voice off';
  if(voice)speak();else stopSpeech();
};
$('full').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}
};
$('full').hidden=!document.fullscreenEnabled;
$('pick').onclick=()=>{stopSpeech();$('file').click()};
$('file').onchange=e=>{const f=e.target.files[0];if(f)openPicture(-1,f);e.target.value=''};
$('screen').onclick=()=>share(true);$('camera').onclick=()=>share(false);
$('end').onclick=()=>openPicture(initialScene);
$('info').onclick=$('route').onclick=()=>$('details').showModal();
$('close').onclick=()=>$('details').close();
window.addEventListener('resize',fit);feed.addEventListener('resize',fit);
window.addEventListener('pagehide',()=>{sourceId++;clearGuide();stopStream()});
window.addEventListener('pageshow',e=>{if(e.persisted)openPicture(initialScene)});
const Recognizer=window.SpeechRecognition||window.webkitSpeechRecognition;
// A spoken question switches the page between English and Hindi. The rule is shared with Live mode.
let spokenLang=()=>null;import('/live-text.mjs').then(m=>{spokenLang=m.spokenLang});
if(Recognizer){
  $('mic').hidden=false;
  $('mic').onclick=()=>{
    if(recognition){clearGuide();return}
    clearGuide();
    const r=recognition=new Recognizer();
    r.lang=lang.value==='en'?'en-IN':'hi-IN';
    r.onresult=e=>{
      if(recognition!==r)return;
      recognition=null;$('mic').classList.remove('active');const heard=e.results[0][0].transcript,said=spokenLang(heard,lang.value);if(said){lang.value=said;lang.onchange()}q.value=heard;ask(); // switch first: a language change resets the question box
    };
    r.onend=()=>{if(recognition===r){recognition=null;$('mic').classList.remove('active');message(readyText())}};
    r.onerror=()=>{if(recognition===r){r.onend();message(sayIn('माइक उपलब्ध नहीं है। सवाल लिखें।','Mic nahi mila. Sawaal likhein.','Please type your question.'))}};
    try{r.start();$('mic').classList.add('active');message(sayIn('सुन रही हूँ…','Sun rahi hoon…','Listening…'))}catch{r.onerror()}
  };
}
openPicture(initialScene);requestAnimationFrame(tick);
