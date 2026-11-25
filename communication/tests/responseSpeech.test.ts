import assert from 'node:assert/strict';
import {createReplySpeaker,readAssistantReply,spokenReplyText,ReplyVoiceError,type AssistantReply,type ReplyVoiceRuntime} from '../src/responseSpeech.ts';

const fr:AssistantReply={id:'fr',text:'Bonjour. Voici la réponse au sujet du CRX.',language:'fr'};
const en:AssistantReply={id:'en',text:'Hello. Here is the answer about CRX.',language:'en'};
function deferred<T>(){let resolve!:(value:T)=>void;let reject!:(error:unknown)=>void;const promise=new Promise<T>((yes,no)=>{resolve=yes;reject=no;});return {promise,resolve,reject};}
function fixture(synthesize?:ReplyVoiceRuntime['synthesize']){
  const requests:{text:string;language:string;signal:AbortSignal}[]=[];
  const audios:{plays:number;stops:number;disposed:number;ended:()=>void;failed:()=>void;block:boolean}[]=[];
  const speaker=createReplySpeaker({
    synthesize(text,language,signal){requests.push({text,language,signal});return synthesize?synthesize(text,language,signal):Promise.resolve(new ArrayBuffer(8));},
    createAudio(){
      const item={plays:0,stops:0,disposed:0,ended:()=>{},failed:()=>{},block:false};audios.push(item);
      return {
        async play(ended,failed){item.plays++;item.ended=ended;item.failed=failed;if(item.block){item.block=false;throw new DOMException('Gesture required','NotAllowedError');}},
        stop(){item.stops++;},dispose(){item.disposed++;}
      };
    }
  });
  return {speaker,requests,audios};
}

const written='## Réponse\nLe **CRX** et le complexe STEM. [Source officielle](https://www.uottawa.ca/exemple)';
assert.equal(spokenReplyText(written),'Réponse Le C R X et le complexe STEM. Source officielle');
assert.ok(written.includes('**CRX**'));
assert.deepEqual(readAssistantReply({text:'Réponse.'},'fr'),{text:'Réponse.',language:'fr'});
assert.deepEqual(readAssistantReply({text:'Answer.',language:'en',id:'1'},'fr'),{text:'Answer.',language:'en',id:'1'});
for(const invalid of [null,'Answer',{}, {answer:'Answer.'},{text:' '},{text:'Bonjour',language:'de'}])assert.equal(readAssistantReply(invalid,'fr'),null);

const basic=fixture();
await basic.speaker.speak(fr);
assert.equal(basic.speaker.getSnapshot().status,'speaking');
assert.equal(basic.requests[0].language,'fr');
assert.ok(basic.requests[0].text.includes('C R X'));
basic.audios[0].ended();assert.equal(basic.speaker.getSnapshot().status,'idle');
await basic.speaker.speak(fr);
assert.equal(basic.requests.length,1,'Relire ne doit pas refaire la synthèse Azure.');
assert.equal(basic.audios[0].plays,2);
await basic.speaker.speak(en);
assert.equal(basic.requests[1].language,'en');
assert.equal(basic.audios[0].disposed,1);
basic.speaker.stop();assert.equal(basic.speaker.getSnapshot().status,'idle');
basic.audios[1].ended();assert.equal(basic.speaker.getSnapshot().status,'idle');
basic.speaker.dispose();assert.equal(basic.audios[1].disposed,1);

const delayed=deferred<ArrayBuffer>();
const interrupted=fixture(()=>delayed.promise);
const oldRequest=interrupted.speaker.speak(fr);
assert.equal(interrupted.speaker.getSnapshot().status,'loading');
interrupted.speaker.stop();
assert.equal(interrupted.requests[0].signal.aborted,true);
delayed.resolve(new ArrayBuffer(8));assert.equal(await oldRequest,false);
assert.equal(interrupted.audios.length,0,'Une réponse tardive après Parler ne doit produire aucun lecteur.');
assert.equal(interrupted.speaker.getSnapshot().status,'idle');

const jobs=[deferred<ArrayBuffer>(),deferred<ArrayBuffer>()];let index=0;
const superseded=fixture(()=>jobs[index++].promise);
const first=superseded.speaker.speak(fr),second=superseded.speaker.speak(en);
jobs[1].resolve(new ArrayBuffer(8));await second;
jobs[0].resolve(new ArrayBuffer(8));await first;
assert.equal(superseded.audios.length,1,'Seule la dernière réponse doit être lue.');
assert.equal(superseded.speaker.getSnapshot().status,'speaking');
superseded.speaker.dispose();

const blocked=fixture();await blocked.speaker.speak(fr);blocked.speaker.stop();blocked.audios[0].block=true;
assert.equal(await blocked.speaker.speak(fr),false);
assert.equal(blocked.speaker.getSnapshot().error,'autoplay');
assert.equal(await blocked.speaker.speak(fr),true,'Le bouton Lire doit pouvoir réutiliser le son après un refus de lecture automatique.');
assert.equal(blocked.requests.length,1);blocked.speaker.dispose();

const brokenAudio=fixture();await brokenAudio.speaker.speak(fr);brokenAudio.audios[0].failed();
assert.equal(brokenAudio.speaker.getSnapshot().error,'playback');
assert.equal(brokenAudio.audios[0].disposed,1);
await brokenAudio.speaker.speak(fr);assert.equal(brokenAudio.requests.length,2,'Un son invalide ne doit pas rester bloqué dans le cache.');
brokenAudio.speaker.dispose();

const failed=fixture(async()=>{throw new ReplyVoiceError('authentication');});
assert.equal(await failed.speaker.speak(fr),false);
assert.equal(failed.speaker.getSnapshot().error,'authentication');
assert.equal(failed.audios.length,0);
const empty=fixture();
await empty.speaker.speak({...fr,text:'   '});assert.equal(empty.requests.length,0);
await empty.speaker.speak({...fr,text:'a'.repeat(10001)});assert.equal(empty.requests.length,0);
assert.equal(empty.speaker.getSnapshot().error,'too-long');
console.log('Réponse vocale : FR/EN, relecture en cache, interruption, réponses tardives, lecture bloquée et conservation du texte validées.');
