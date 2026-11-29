import assert from 'node:assert/strict';
import {captureMicrophone,prepareMicrophoneCapture} from '../src/microphoneCapture.ts';
function deferred<T>(){let resolve!:(value:T)=>void;const promise=new Promise<T>(done=>{resolve=done;});return {promise,resolve};}
const original=new Map(['AudioContext','AudioWorkletNode','document','navigator'].map(name=>[name,Object.getOwnPropertyDescriptor(globalThis,name)]));
const contexts:FakeContext[]=[],nodes:FakeNode[]=[];
let requests=0;
function stream(){const track={stops:0,stop(){this.stops++;}};return {track,getTracks:()=>[track]};}
let microphone=()=>Promise.resolve(stream());
class FakeContext{
  sampleRate=16000;state='suspended';resumes=0;closes=0;destination={};
  audioWorklet={addModule:async(url:URL)=>{assert.ok(url.href.endsWith('/pcm-capture-worklet.js'));}};
  constructor(){contexts.push(this);}
  async resume(){this.resumes++;this.state='running';}
  async close(){this.closes++;this.state='closed';}
  createMediaStreamSource(){return {connect(){},disconnect(){}};}
}
class FakeNode{
  onprocessorerror:(()=>void)|null=null;
  port={onmessage:null as ((event:any)=>void)|null,close(){},postMessage:(_message:any)=>{
    queueMicrotask(()=>{this.emit(22);this.port.onmessage?.({data:{type:'stopped'}});});
  }};
  constructor(){nodes.push(this);}
  connect(){}disconnect(){}
  emit(value:number){this.port.onmessage?.({data:{type:'pcm',buffer:new Int16Array([value]).buffer,level:{dbfs:-20,peak:0.1}}});}
}
try{
  Object.defineProperties(globalThis,{
    AudioContext:{configurable:true,value:FakeContext},AudioWorkletNode:{configurable:true,value:FakeNode},
    document:{configurable:true,value:{baseURI:'http://127.0.0.1:5173/?embedded=1'}},
    navigator:{configurable:true,value:{mediaDevices:{getUserMedia:()=>{requests++;return microphone();}}}}
  });
  const prepared=prepareMicrophoneCapture();await prepared.ready;
  assert.equal(requests,0,'Préparer le processeur ne doit ni demander ni ouvrir le microphone.');
  const input=stream();microphone=async()=>input;
  const recorded:number[]=[];let firstFrames=0;
  const capture=captureMicrophone({prepared,onData:chunk=>recorded.push(new Int16Array(chunk)[0]),onFirstFrame:()=>firstFrames++,onLevel(){},onError(error){throw error;}});
  assert.equal(requests,1,'La demande du micro doit partir immédiatement, sans attente de réseau.');
  await capture.ready;assert.equal(firstFrames,0);
  nodes.at(-1)!.emit(11);nodes.at(-1)!.emit(12);
  assert.equal(firstFrames,1,'L’état écoute doit correspondre au premier paquet capturé.');
  await capture.finish();assert.deepEqual(recorded,[11,12,22],'La fin doit inclure le dernier fragment avant la fermeture.');
  assert.equal(input.track.stops,1);assert.equal(contexts[0].closes,0,'Réutiliser le traitement préparé pour la question suivante.');
  capture.cancel();assert.equal(input.track.stops,1);
  prepared.dispose();assert.equal(contexts[0].closes,1);

  const pending=deferred<ReturnType<typeof stream>>();microphone=()=>pending.promise;
  const early=captureMicrophone({onData(){assert.fail('Audio après annulation');},onFirstFrame(){assert.fail('Écoute après annulation');},onLevel(){},onError(){}});
  early.cancel();const late=stream();pending.resolve(late);
  await assert.rejects(early.ready,error=>error.name==='AbortError');assert.equal(late.track.stops,1);
  assert.equal(contexts.at(-1)!.closes,1,'Fermer aussi le traitement d’une autorisation tardive.');

  microphone=async()=>{throw new DOMException('Denied','NotAllowedError');};
  const denied=captureMicrophone({onData(){},onFirstFrame(){},onLevel(){},onError(){}});
  await assert.rejects(denied.ready,error=>error.name==='NotAllowedError');assert.equal(contexts.at(-1)!.closes,1);

  const brokenInput=stream();microphone=async()=>brokenInput;let errors=0;
  const broken=captureMicrophone({onData(){throw new Error('Consumer failed');},onFirstFrame(){},onLevel(){},onError(){errors++;}});
  await broken.ready;nodes.at(-1)!.emit(1);
  assert.equal(errors,1);assert.equal(brokenInput.track.stops,1);
}finally{
  for(const [name,descriptor] of original){if(descriptor)Object.defineProperty(globalThis,name,descriptor);else Reflect.deleteProperty(globalThis,name);}
}
console.log('Microphone : préparation sans capture, départ immédiat, arrêt propre, refus et autorisation tardive vérifiés.');
