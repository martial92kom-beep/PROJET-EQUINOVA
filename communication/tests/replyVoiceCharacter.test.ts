import assert from 'node:assert/strict';
import {buildReplySsml,defaultVoiceCharacter,getSelectedVoiceCharacter,getVoiceCharacter,selectVoiceCharacter,voiceCharacters} from '../src/replyVoiceCharacter.ts';
import {createReplySpeaker} from '../src/responseSpeech.ts';

// Le texte de la réponse ne doit pouvoir fermer une balise ni injecter sa voix.
const text='Salut <voice name="autre"> & bienvenue !\u0000';
for(const character of voiceCharacters)for(const language of ['fr','en'] as const){
  const ssml=buildReplySsml(text,language,character.id);
  assert.equal((ssml.match(/<voice /g)||[]).length,1);
  assert.equal((ssml.match(/<prosody /g)||[]).length,1);
  assert.ok(ssml.includes('&lt;voice name=&quot;autre&quot;&gt; &amp;'));
  assert.ok(ssml.includes(`xml:lang="${language==='fr'?'fr-CA':'en-CA'}"`));
  assert.ok(!ssml.includes('\u0000'));
  assert.ok(ssml.endsWith('</prosody></voice></speak>'));
}
assert.equal(getVoiceCharacter('__proto__').id,defaultVoiceCharacter);
selectVoiceCharacter('accueillante');assert.equal(getSelectedVoiceCharacter(),'accueillante');
selectVoiceCharacter(defaultVoiceCharacter);

// Changer de personnage doit refaire le son, même avec un texte identique.
let character='cartoon',requests=0,disposed=0;
const speaker=createReplySpeaker({profileKey:()=>character,async synthesize(){requests++;return new ArrayBuffer(8);},createAudio(){return {async play(){},stop(){},dispose(){disposed++;}};}});
const reply={text:'Salut !',language:'fr' as const};
await speaker.speak(reply);await speaker.speak(reply);assert.equal(requests,1);
character='accueillante';await speaker.speak(reply);assert.equal(requests,2);assert.equal(disposed,1);
speaker.dispose();
console.log('Voix de mascotte : SSML sûr, choix FR/EN et changement de profil sans ancien son validés.');
