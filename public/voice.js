// Shared, one-question microphone. Raw audio goes only to ViewBot on loopback.
// Other deployments keep the browser's SpeechRecognition implementation.
(() => {
  const loopback=['localhost','127.0.0.1','[::1]'].includes(location.hostname);
  const Native=window.SpeechRecognition||window.webkitSpeechRecognition;
  const Context=window.AudioContext||window.webkitAudioContext;
  const localReady=loopback && Context && window.AudioWorkletNode && navigator.mediaDevices?.getUserMedia
    ? fetch('/api/voice',{cache:'no-store',signal:AbortSignal.timeout(3000)})
        .then(r=>r.ok?r.json():null).then(r=>!!r?.local).catch(()=>false)
    : Promise.resolve(false);

  const lines={
    permission:['Allow microphone access for this site and your browser in system settings.','साइट और ब्राउज़र को माइक की अनुमति दें।','Site aur browser ko mic ki permission dein.'],
    missing:['No microphone found. Connect one and try again.','माइक जोड़ें और फिर कोशिश करें।','Mic connect karke phir try karein.'],
    busy:['Mic busy. Close other recording apps and retry.','दूसरे रिकॉर्डिंग ऐप बंद करके फिर कोशिश करें।','Recording apps band karke phir try karein.'],
    unsupported:['Speech recognition is unavailable here. Try Chrome or keyboard dictation.','यहाँ आवाज़ से लिखने के लिए Chrome या कीबोर्ड का माइक आज़माएँ।','Chrome ya keyboard mic try karein.'],
    network:['Browser speech service failed. Try Chrome or keyboard dictation.','ब्राउज़र आवाज़ नहीं पहचान सका। कीबोर्ड का माइक आज़माएँ।','Speech service nahi chali. Keyboard mic try karein.'],
    secure:['Open ViewBot on HTTPS or localhost to use the mic.','माइक के लिए ViewBot को HTTPS या localhost पर खोलें।','Mic ke liye HTTPS ya localhost par kholein.'],
    silent:['No speech detected. Speak closer and try again.','आवाज़ नहीं मिली। माइक के पास बोलें।','Awaaz nahi mili. Mic ke paas bolein.'],
    failed:['Local transcription failed. Retry or use keyboard dictation.','आवाज़ समझ नहीं आई। फिर कोशिश करें।','Awaaz samajh nahi aayi. Phir try karein.'],
    blocked:['Waiting for microphone access…','माइक की अनुमति का इंतज़ार है…','Mic ki permission ka intezaar hai…'],
    local:['Listening locally · Tap mic to finish','सुन रही हूँ · रोकने के लिए माइक दबाएँ','Sun rahi hoon · Rokne ke liye mic dabayein'],
    browser:['Listening · Tap mic to finish','सुन रही हूँ · रोकने के लिए माइक दबाएँ','Sun rahi hoon · Rokne ke liye mic dabayein'],
    waiting:['Transcribing…','सवाल लिख रही हूँ…','Sawaal likh rahi hoon…'],
    cancel:['Cancel','रद्द करें','Cancel'],
    close:['Dismiss','बंद करें','Band karein']
  };
  const errors={'not-allowed':'permission','service-not-allowed':'network','audio-capture':'missing','no-speech':'silent',network:'network',
    NotAllowedError:'permission',SecurityError:'permission',NotFoundError:'missing',NotReadableError:'busy',AbortError:'busy'};
  // Average source samples when the device does not run at the requested 16 kHz.
  function pcm16(chunks,length,rate){
    const mono=new Float32Array(length);
    let offset=0;
    for(const block of chunks){mono.set(block,offset);offset+=block.length}
    const ratio=rate/16000, count=Math.min(192000,Math.floor(length/ratio));
    const out=new DataView(new ArrayBuffer(count*2));
    for(let i=0;i<count;i++){
      let sum=0;
      const from=Math.floor(i*ratio),to=Math.max(from+1,Math.floor((i+1)*ratio));
      for(let j=from;j<to;j++)sum+=mono[j];
      out.setInt16(i*2,Math.round(32767*Math.min(1,Math.max(-1,sum/(to-from)))),true);
    }
    return out.buffer;
  }

  window.viewBotVoice=({mic,lang,bar,before,onText,onActive=()=>{}})=>{
    const label=bar.querySelector('span'),meter=bar.querySelector('meter'),dismiss=bar.querySelector('button');
    let active=null,local=false;
    const translate=k=>lines[k][lang.value==='hi'?1:lang.value==='hinglish'?2:0];
    localReady.then(ready=>{local=ready});
    function status(key){
      bar.hidden=!key;meter.hidden=key!=='local';
      label.textContent=key?translate(key):'';
      dismiss.textContent=translate(active?'cancel':'close');
      mic.setAttribute('aria-pressed',String(!!active));
      mic.classList.toggle('listening',!!active);
      onActive(!!active);
    }
    function release(s){
      clearTimeout(s.timer);
      s.rec?.abort();
      s.rec=null;
      if(s.node)s.node.port.onmessage=null;
      s.stream?.getTracks().forEach(track=>track.stop());
      s.stream=null;
      s.ctx?.close().catch(()=>{});s.ctx=null;
      s.chunks=[];
    }
    function end(s,error){
      if(active!==s)return;
      active=null;
      if(s){release(s);s.controller.abort()}
      status(error);
    }
    function cancel(){end(active)}
    function done(s,text){
      if(s!==active)return;
      const q=(text||'').trim().slice(0,320);
      end(s,q?null:'silent');
      if(q)onText(q);
    }
    function timeout(s,ms,key){clearTimeout(s.timer);s.timer=setTimeout(()=>end(s,key),ms)}
    async function finish(s){
      if(active!==s||s.sending)return;
      if(!s.node){
        if(!s.rec)return cancel();
        s.sending=true;
        status('waiting');timeout(s,8000,'network');
        try{s.rec.stop()}catch{end(s,'network')}
        return;
      }
      if(s.count<s.ctx.sampleRate*.2 || s.peak<.002)return end(s,'silent');
      s.sending=true;
      const body=pcm16(s.chunks,s.count,s.ctx.sampleRate);
      release(s);status('waiting');timeout(s,28000,'failed');
      try{
        const res=await fetch('/api/voice',{method:'POST',headers:{'Content-Type':'application/octet-stream','X-ViewBot-Language':lang.value},
          body,signal:s.controller.signal,redirect:'error'});
        if(!res.ok)throw Error('Speech unavailable');
        done(s,(await res.json()).text);
      }catch{end(s,'failed')}
    }
    async function listen(s){
      // Begin within the user's gesture. A late permission grant cannot re-open a retired session.
      const ctx=s.ctx=new Context();
      const started=ctx.resume();
      const opened=navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true},video:false})
        .then(stream=>{
          if(active!==s)stream.getTracks().forEach(t=>t.stop());
          else s.stream=stream;
        });
      await Promise.all([opened,started,ctx.audioWorklet.addModule('/mic-worklet.js')]);
      if(s!==active)return;
      const src=ctx.createMediaStreamSource(s.stream);
      const node=s.node=new AudioWorkletNode(ctx,'viewbot-capture');
      s.stream.getAudioTracks()[0].onended=()=>{if(!s.sending)end(s,'missing')};
      src.connect(node);node.connect(ctx.destination);
      status('local');meter.value=0;
      const rate=ctx.sampleRate;
      let lastVoice=0,voiced=0,nextMeter=0,noise=.001;
      timeout(s,12500,'silent');
      node.port.onmessage=({data})=>{
        if(s!==active||s.sending)return;
        s.chunks.push(data);s.count+=data.length;
        let energy=0;
        for(const sample of data)energy+=sample*sample;
        const level=Math.sqrt(energy/data.length);
        s.peak=Math.max(level,s.peak);
        if(s.count>=nextMeter){meter.value=Math.min(1,level*10);nextMeter=s.count+rate/22}
        // Ignore an initial click. Require speech before accepting a pause as the end.
        if(level>Math.max(.005,noise*3.3)){
          voiced+=data.length;
          if(voiced>rate*.095)lastVoice=s.count;
        }else noise=noise*.98+.02*Math.min(level,.012);
        if(lastVoice&&s.count-lastVoice>rate*.95||s.count>=rate*11.9)finish(s);
        else if(!lastVoice && s.count>rate*6)end(s,'silent');
      };
    }
    function native(s){
      if(!Native)return end(s,'unsupported');
      const rec=s.rec=new Native();
      rec.lang=lang.value==='en'?'en-IN':'hi-IN';
      rec.onstart=()=>{if(s===active){status('browser');timeout(s,14500,'silent')}};
      rec.onresult=e=>done(s,e.results?.[0]?.[0]?.transcript);
      rec.onerror=e=>end(s,errors[e.error]||'unsupported');
      rec.onend=()=>end(s,'silent');
      rec.start();
    }
    mic.onclick=async()=>{
      if(active)return finish(active);
      before();
      const s=active={controller:new AbortController(),chunks:[],count:0,peak:0};
      if(!window.isSecureContext)return end(s,'secure');
      status('blocked');timeout(s,16000,'permission');
      try{
        if(loopback&&!local)await localReady;
        if(active!==s)return;
        if(local)await listen(s);else native(s);
      }catch(e){end(s,errors[e.name]||'failed')}
    };
    dismiss.onclick=cancel;
    window.addEventListener('pagehide',cancel);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel()});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&active)cancel()});
    return {cancel,get active(){return !!active}};
  };
})();
