import assert from 'node:assert/strict';
import {replyProjection,visibleReplyEnd} from '../src/replyTiming.ts';
import {createReplySpeaker,type ReplyAudio} from '../src/responseSpeech.ts';

for(const original of ['Où est le CRX ?','## Réponse\nLe **CRX**. [Source](https://example.com)', 'The STEM complex & Morisset Library.']){
  const projection=replyProjection(original);
  assert.equal(projection.text.length,projection.ends.length);
  assert.ok(projection.ends.every((end,i)=>end>0&&end<=original.length&&(!i||end>=projection.ends[i-1])));
}
const raw='Le **CRX** est ouvert.';
const map=replyProjection(raw);
assert.equal(map.text,'Le C R X est ouvert.');
assert.equal(raw.slice(0,map.ends[map.text.indexOf('X')]),'Le **CRX');
const cues=[{seconds:0.2,end:2},{seconds:1,end:8}];
assert.equal(visibleReplyEnd(cues,0),0);
assert.equal(visibleReplyEnd(cues,0.2),2);
assert.equal(visibleReplyEnd(cues,0.99),2);
assert.equal(visibleReplyEnd(cues,1),8);
assert.equal(visibleReplyEnd(cues,10),8);
let progress:((end:number)=>void)|undefined;
let ended=()=>{};
let mapped=0;
let syntheses=0;
const speaker=createReplySpeaker({
  async synthesize(){syntheses++;return {audio:new ArrayBuffer(1),cues:[{seconds:0.2,end:8}]};},
  createAudio(_audio,timing){
    mapped=timing![0].end;
    return {async play(done,_failed,tick){ended=done;progress=tick;},stop(){},dispose(){}} satisfies ReplyAudio;
  }
});
await speaker.speak({text:raw,language:'fr'});
assert.equal(speaker.getSnapshot().visibleEnd,0,'No complete answer before audio progress.');
progress!(mapped);
assert.equal(speaker.getSnapshot().visibleEnd,8,'Spelled CRX maps back to original display characters.');
const oldProgress=progress!;
speaker.stop();
oldProgress(raw.length);
assert.equal(speaker.getSnapshot().visibleEnd,8,'Stopped audio cannot reveal stale words.');
await speaker.speak({text:raw,language:'fr'});
assert.equal(syntheses,1,'Replay uses cached timing and audio.');
assert.equal(speaker.getSnapshot().visibleEnd,0,'Replay starts from the first word.');
ended();
assert.equal(speaker.getSnapshot().visibleEnd,raw.length);
speaker.dispose();
console.log('Word timing, Markdown/code offsets, replay and cancellation verified.');
