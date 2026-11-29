import assert from 'node:assert/strict';
import {createPcmBuffer} from '../src/pcmBuffer.ts';
const frame=(value:number)=>new Int16Array([value,value+1]).buffer;
const samples=(chunk:ArrayBuffer)=>Array.from(new Int16Array(chunk));
const queue=createPcmBuffer();
queue.write(frame(10));queue.write(frame(20));
assert.equal(queue.queuedBytes,8,'Le début doit exister avant la connexion Azure.');
const received:number[]=[],events:string[]=[];
queue.attach({write:chunk=>{received.push(...samples(chunk));events.push('audio');},close:()=>events.push('end')});
queue.write(frame(30));queue.end();queue.end();queue.write(frame(99));
assert.deepEqual(received,[10,11,20,21,30,31]);
assert.deepEqual(events,['audio','audio','audio','end']);
assert.equal(queue.queuedBytes,0);

const stoppedEarly=createPcmBuffer();
stoppedEarly.write(frame(1));stoppedEarly.end();
const early:number[]=[],order:string[]=[];
stoppedEarly.attach({write:chunk=>{early.push(...samples(chunk));order.push('audio');},close:()=>order.push('end')});
assert.deepEqual(early,[1,2]);assert.deepEqual(order,['audio','end'],'Arrêter pendant la connexion doit conserver la courte phrase.');

const cancelled=createPcmBuffer();cancelled.write(frame(40));cancelled.dispose();
let discarded=0,closed=0;
cancelled.attach({write:()=>discarded++,close:()=>closed++});
cancelled.write(frame(50));assert.equal(discarded,0);assert.equal(closed,1);
assert.equal(cancelled.queuedBytes,0);

const bounded=createPcmBuffer(4);bounded.write(frame(60));
assert.throws(()=>bounded.write(frame(70)),/too long/,'Une panne ne doit pas créer un enregistrement illimité.');
const preserved:number[]=[];bounded.attach({write:data=>preserved.push(...samples(data)),close(){}});
assert.deepEqual(preserved,[60,61],'Le premier son ne doit jamais être remplacé par le dernier.');
assert.throws(()=>createPcmBuffer().write(new ArrayBuffer(3)),/Invalid PCM/);

const reentrant=createPcmBuffer();reentrant.write(frame(1));reentrant.write(frame(3));
const fifo:number[]=[];
reentrant.attach({write:data=>{fifo.push(...samples(data));if(fifo.length===2)reentrant.write(frame(5));},close(){}});
assert.deepEqual(fifo,[1,2,3,4,5,6]);
console.log('Capture immédiate : début conservé, FIFO, arrêt avant connexion, annulation et limite mémoire vérifiés.');
