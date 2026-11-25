import type {ReplyLanguage} from './responseSpeech.ts';

export const voiceCharacters=[
  {id:'cartoon',label:'Masculine · plus grave et cartoon',voices:{fr:'fr-CA-ThierryNeural',en:'en-CA-LiamNeural'},pitch:'-14%',rate:'+5%'},
  {id:'accueillante',label:'Féminine · énergique et accueillante',voices:{fr:'fr-CA-SylvieNeural',en:'en-CA-ClaraNeural'},pitch:'+0%',rate:'+4%'}
] as const;
export type VoiceCharacterId=typeof voiceCharacters[number]['id'];
export const defaultVoiceCharacter:VoiceCharacterId='cartoon';
const preferenceKey='innova:reply-voice-character';
let selectedCharacter:VoiceCharacterId=defaultVoiceCharacter;
export const getVoiceCharacter=(id:unknown)=>voiceCharacters.find(character=>character.id===id)||voiceCharacters[0];

export function getSelectedVoiceCharacter():VoiceCharacterId{
  if(typeof window!=='undefined'){
    try{
      const saved=window.localStorage.getItem(preferenceKey);
      if(saved&&voiceCharacters.some(character=>character.id===saved))return saved as VoiceCharacterId;
    }catch{ /* Une préférence en mémoire suffit si le stockage est bloqué. */ }
  }
  return selectedCharacter;
}
export function selectVoiceCharacter(id:VoiceCharacterId){
  selectedCharacter=getVoiceCharacter(id).id;
  if(typeof window!=='undefined'){
    try{window.localStorage.setItem(preferenceKey,selectedCharacter);}catch{ /* Préférence locale facultative. */ }
    window.dispatchEvent(new CustomEvent('innova:voice-stop'));
  }
}

const escapeXml=(text:string)=>text
  .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,' ')
  .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');

export function buildReplySsml(text:string,language:ReplyLanguage,id:VoiceCharacterId):string{
  const character=getVoiceCharacter(id);
  const locale=language==='fr'?'fr-CA':'en-CA';
  return `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="${locale}"><voice name="${character.voices[language]}"><prosody pitch="${character.pitch}" rate="${character.rate}">${escapeXml(text)}</prosody></voice></speak>`;
}
