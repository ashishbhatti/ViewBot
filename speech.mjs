// Optional offline dictation on the loopback server. No audio files or keys in the worker.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const python = process.env.VIEWBOT_VOICE_PYTHON || fileURLToPath(new URL('./.voice/bin/python',import.meta.url));
const worker = fileURLToPath(new URL('./speech.py',import.meta.url));
const maxBytes = 16_000 * 2 * 12; // 12 seconds, signed 16-bit mono samples
let running = false;

function recognize(data, lang) {
  return new Promise((resolve,reject)=>{
    const proc = spawn(python,['-I',worker,lang], {
      env: { HOME: process.env.HOME, PATH: process.env.PATH, HF_HUB_OFFLINE:'1', HF_HUB_DISABLE_TELEMETRY:'1' },
      timeout: 25_000, stdio:['pipe','pipe','ignore']
    });
    let text='';
    proc.stdout.setEncoding('utf8');
    proc.stdout.on('data',s=>{ text+=s; });
    proc.on('error',reject);
    proc.stdin.on('error',()=>{}); // a failed startup is handled by close/error
    proc.on('close',code=>code===0 ? resolve(text.trim().slice(0,320)) : reject(new Error('Voice unavailable')));
    proc.stdin.end(data);
  });
}

export async function handleSpeech(req, json, transcribe=recognize, enabled=existsSync(python)) {
  const host=req.headers.host||'';
  const loopback=/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host) &&
    ['::1','127.0.0.1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress);
  if(!loopback || (req.headers.origin && req.headers.origin!=='http://'+host))return json(403,{local:false});
  if(req.method==='GET')return json(200,{local:enabled});
  if(req.method!=='POST')return json(405,{error:'method'});
  if(!enabled)return json(503,{error:'unavailable'});
  if(req.headers['content-type']!=='application/octet-stream')return json(415,{error:'type'});
  if(Number(req.headers['content-length'])>maxBytes)return json(413,{error:'length'});
  const chunks=[];
  let size=0;
  for await (const chunk of req){
    size+=chunk.length;
    if(size>maxBytes)return json(413,{error:'length'});
    chunks.push(chunk);
  }
  if(size<4800 || size%2)return json(400,{error:'length'});
  if(running)return json(429,{error:'busy'});
  const lang=req.headers['x-viewbot-language']==='en'?'en':'hi';
  running=true;
  try{
    const text=await transcribe(Buffer.concat(chunks),lang);
    return json(200,{text});
  }catch{
    return json(503,{error:'unavailable'});
  }finally{running=false}
}
