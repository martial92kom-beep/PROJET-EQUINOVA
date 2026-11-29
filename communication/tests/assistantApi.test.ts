import assert from 'node:assert/strict';
import {createAssistantClient,readApiAnswer} from '../src/assistantApi.ts';

const fr={text:'Où se trouve le CRX ?',language:'fr' as const};
const en={text:'Where is Morisset Library?',language:'en' as const};
const answer={status:'success',answer:'Réponse du service IA.',sources:['Pavillions.txt']};
assert.deepEqual(readApiAnswer(answer,'fr'),{text:answer.answer,language:'fr'});
assert.deepEqual(readApiAnswer({...answer,answer:'English answer.'},'en'),{text:'English answer.',language:'en'});
for(const value of [null,'texte',{}, {result:'Ancien format'}, {status:'success',answer:' '}, {status:'error',answer:'Erreur'}, {status:'success',answer:{text:'invalide'}}])assert.equal(readApiAnswer(value,'fr'),null);

const calls:{url:string;body:unknown}[]=[];
const client=createAssistantClient({fetcher:async(url,init)=>{
  calls.push({url:String(url),body:JSON.parse(String(init?.body))});
  assert.equal(init?.method,'POST');
  assert.equal((init?.headers as Record<string,string>)['Content-Type'],'application/json');
  return Response.json(answer);
}});
assert.equal(await client.submit(fr),true);
assert.deepEqual(calls,[{url:'/api/ask',body:fr}]);
assert.equal(client.getSnapshot().reply?.text,answer.answer,'answer doit être converti vers le texte affiché et lu.');
assert.equal(client.getSnapshot().status,'idle');
assert.equal(await client.submit({...en,text:`  ${en.text}  `}),true);
assert.equal(client.getSnapshot().reply?.language,'en');
client.dispose();

let attempt=0;
const retry=createAssistantClient({fetcher:async()=>{
  if(++attempt===1)throw new TypeError('network');
  return Response.json(answer);
}});
assert.equal(await retry.submit(fr),false);
assert.equal(retry.getSnapshot().error,'connection');
assert.equal(await retry.retry(),true,'La question doit être conservée pour réessayer sans la ressaisir.');
assert.equal(retry.getSnapshot().error,null);
retry.dispose();

for(const [response,expected] of [[new Response('trace privée',{status:500}),'server'],[new Response('<html>erreur</html>'),'invalid'],[Response.json({status:'success',answer:''}),'invalid']] as const){
  const failed=createAssistantClient({fetcher:async()=>response});
  assert.equal(await failed.submit(fr),false);
  assert.equal(failed.getSnapshot().error,expected);
  assert.equal(failed.getSnapshot().reply,null);
  failed.dispose();
}

function deferred<T>(){let resolve!:(value:T)=>void;const promise=new Promise<T>(yes=>{resolve=yes;});return {promise,resolve};}
const first=deferred<Response>(),second=deferred<Response>();
const signals:AbortSignal[]=[];
let index=0;
const latest=createAssistantClient({fetcher:async(_url,init)=>{signals.push(init!.signal!);return index++===0?first.promise:second.promise;}});
const oldRequest=latest.submit(fr);
assert.equal(latest.getSnapshot().status,'loading');
const newRequest=latest.submit(en);
assert.equal(signals[0].aborted,true);
second.resolve(Response.json({...answer,answer:'Latest English reply.'}));
assert.equal(await newRequest,true);
first.resolve(Response.json(answer));
assert.equal(await oldRequest,false);
assert.equal(latest.getSnapshot().reply?.text,'Latest English reply.','Une réponse tardive ne doit pas remplacer la plus récente.');
latest.dispose();

const delayed=deferred<Response>();
const cancelled=createAssistantClient({fetcher:async()=>delayed.promise});
const pending=cancelled.submit(fr);cancelled.cancel();
delayed.resolve(Response.json(answer));
assert.equal(await pending,false);
assert.equal(cancelled.getSnapshot().reply,null);
cancelled.dispose();

const timedOut=createAssistantClient({timeoutMs:5,fetcher:async(_url,init)=>new Promise((_resolve,reject)=>{
  init!.signal!.addEventListener('abort',()=>reject(new DOMException('Aborted','AbortError')),{once:true});
})});
assert.equal(await timedOut.submit(fr),false);
assert.equal(timedOut.getSnapshot().error,'timeout');
timedOut.dispose();
console.log('API de réponses : contrat Python, langues, erreurs, relance et annulation vérifiés.');
