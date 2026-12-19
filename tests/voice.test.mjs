import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { handleSpeech } from '../speech.mjs';

function request(data = Buffer.alloc(5000), headers = {}) {
  return Object.assign(Readable.from([data]), {
    method:'POST', socket:{remoteAddress:'127.0.0.1'},
    headers:{host:'localhost:5180',origin:'http://localhost:5180','content-type':'application/octet-stream',...headers}
  });
}
const json=(status,body)=>({status,body});

test('local microphone is optional and restricted to same-origin loopback requests', async ()=>{
  const get=Object.assign(request(),{method:'GET'});
  assert.deepEqual(await handleSpeech(get,json,null,false),{status:200,body:{local:false}});
  assert.equal((await handleSpeech(request(),json,null,false)).status,503);
  assert.equal((await handleSpeech(request(undefined,{origin:'https://example.org'}),json,null,true)).status,403);
  get.socket.remoteAddress='192.168.0.9';
  assert.equal((await handleSpeech(get,json,null,true)).status,403);
});

test('only short complete mono PCM requests reach transcription',async ()=>{
  assert.equal((await handleSpeech(request(undefined,{'content-type':'text/plain'}),json,null,true)).status,415);
  for(const [bytes,status] of [[2,400],[5001,400],[384002,413]]) {
    assert.equal((await handleSpeech(request(Buffer.alloc(bytes)),json,null,true)).status,status);
  }
  const out=await handleSpeech(request(undefined,{'x-viewbot-language':'en'}),json,
    async (data,lang)=>lang+' '+data.length,true);
  assert.deepEqual(out,{status:200,body:{text:'en 5000'}});
});

test('a failed or busy worker cannot leak errors or block the next question',async ()=>{
  let busy;
  const err=await handleSpeech(request(),json,async ()=>{
    busy=await handleSpeech(request(),json,null,true);
    throw new Error('private failure');
  },true);
  assert.equal(busy.status,429);
  assert.deepEqual(err,{status:503,body:{error:'unavailable'}});
  assert.deepEqual(await handleSpeech(request(),json,async()=>'सवाल',true),{status:200,body:{text:'सवाल'}});
});
