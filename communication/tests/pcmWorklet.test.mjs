import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
let Processor;
const messages=[];
const sandbox={AudioWorkletProcessor:class{constructor(){this.port={onmessage:null,postMessage:message=>messages.push(message.type==='pcm'?{...message,buffer:message.buffer.slice(0)}:message)};}},registerProcessor:(name,value)=>{assert.equal(name,'innova-pcm-capture');Processor=value;}};
vm.runInNewContext(readFileSync(new URL('../public/pcm-capture-worklet.js',import.meta.url),'utf8'),sandbox);
const processor=new Processor();
const original=Float32Array.from({length:1000},(_,index)=>Math.sin(index/8)*0.7);
for(let offset=0;offset<original.length;offset+=128){
  const output=new Float32Array(128).fill(1);
  assert.equal(processor.process([[original.slice(offset,offset+128)]],[[output]]),true);
  assert.ok(output.every(sample=>sample===0),'Aucun retour de la voix vers les haut-parleurs.');
}
processor.port.onmessage({data:{type:'stop'}});
processor.port.onmessage({data:{type:'stop'}});
const packets=messages.filter(message=>message.type==='pcm');
const decoded=packets.flatMap(packet=>{const view=new DataView(packet.buffer);return Array.from({length:view.byteLength/2},(_,index)=>view.getInt16(index*2,true));});
assert.equal(decoded.length,original.length,'Le dernier paquet incomplet doit être conservé.');
assert.deepEqual(decoded,Array.from(original,sample=>Math.round(sample*(sample<0?32768:32767))));
assert.equal(packets[0].buffer.byteLength,640,'Paquets de 20 ms à 16 kHz.');
assert.equal(messages.at(-1).type,'stopped');
assert.equal(messages.filter(message=>message.type==='stopped').length,1);
assert.equal(processor.process([[original]],[[new Float32Array(128)]]),false);

messages.length=0;
const stereo=new Processor();
stereo.process([[new Float32Array(320).fill(0.8),new Float32Array(320).fill(0.2)]],[[new Float32Array(320)]]);
assert.equal(new DataView(messages[0].buffer).getInt16(0,true),16384);
assert.ok(messages[0].level.peak>0.49&&messages[0].level.peak<0.51);
console.log('AudioWorklet : PCM exact, 20 ms, mixage mono, dernier paquet et absence de retour sonore vérifiés.');
