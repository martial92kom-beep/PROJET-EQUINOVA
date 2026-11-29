import assert from 'node:assert/strict';
import {createSpeechTokenClient} from '../src/speechTokenClient.ts';
let calls=0,clock=10000;
const tokens=createSpeechTokenClient({now:()=>clock,fetcher:async()=>{calls++;return Response.json({token:'temporary-test-token',region:'canadacentral',expiresAt:clock+60000});}});
const [first,parallel]=await Promise.all([tokens.get(),tokens.get()]);
assert.equal(calls,1);assert.equal(first,parallel);
await tokens.get();assert.equal(calls,1);
clock=65000;await tokens.get();assert.equal(calls,2,'Renouveler selon la date du serveur, même si le navigateur vient de recevoir le jeton.');
tokens.invalidate();await tokens.get();assert.equal(calls,3);
let failures=0;
const failure=createSpeechTokenClient({fetcher:async()=>{failures++;return Response.json({error:'Indisponible'},{status:502});}});
await assert.rejects(failure.get(),/Indisponible/);await assert.rejects(failure.get());assert.equal(failures,2);
for(const value of [{token:'',region:'canadacentral'},{token:'test',region:'https://bad.example'}]){
  const invalid=createSpeechTokenClient({fetcher:async()=>Response.json(value)});await assert.rejects(invalid.get(),/Invalid/);
}
console.log('Préparation des jetons : requête partagée, cache, expiration serveur et reprise après erreur vérifiés.');
