import {campusBuildings} from './speechVocabulary.ts';

export type ReplyLanguage='fr'|'en';
export type AssistantReply={id?:string;text:string;language:ReplyLanguage};
export type VoiceErrorCode='connection'|'authentication'|'quota'|'playback'|'autoplay'|'unsupported'|'empty'|'too-long';
export type VoiceSnapshot={status:'idle'|'loading'|'speaking'|'error';error:VoiceErrorCode|null};
export class ReplyVoiceError extends Error{
  code:VoiceErrorCode;
  constructor(code:VoiceErrorCode){super(code);this.name='ReplyVoiceError';this.code=code;}
}
export type ReplyAudio={play:(ended:()=>void,failed:()=>void)=>Promise<void>;stop:()=>void;dispose:()=>void};
export type ReplyVoiceRuntime={synthesize:(text:string,language:ReplyLanguage,signal:AbortSignal)=>Promise<ArrayBuffer>;createAudio:(data:ArrayBuffer)=>ReplyAudio;profileKey?:()=>string};

const spelledCodes=new Set(campusBuildings.flatMap(building=>building.codes).filter(code=>/^[A-Z]{3}$/.test(code)));
// Le texte affiché reste intact. Seule la copie destinée à la voix perd le
// balisage et les URL, et épelle les codes de bâtiments écrits en capitales.
export function spokenReplyText(text:string):string{
  return text.replace(/```[\s\S]*?```/g,' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g,' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g,'$1')
    .replace(/https?:\/\/\S+/g,' ')
    .replace(/^\s{0,3}(?:#{1,6}|[-*+]|\d+[.)])\s+/gm,'')
    .replace(/[*_`]/g,'')
    .replace(/\b[A-Z]{3}\b/g,word=>spelledCodes.has(word)?[...word].join(' '):word)
    .replace(/\s+/g,' ').trim();
}

export function readAssistantReply(value:unknown,fallback:ReplyLanguage):AssistantReply|null{
  if(!value||typeof value!=='object')return null;
  const reply=value as Record<string,unknown>;
  if(typeof reply.text!=='string'||!reply.text.trim())return null;
  if(reply.language!==undefined&&reply.language!=='fr'&&reply.language!=='en')return null;
  return {text:reply.text,language:(reply.language as ReplyLanguage|undefined)??fallback,...(typeof reply.id==='string'?{id:reply.id}:{})};
}

export function createReplySpeaker(runtime:ReplyVoiceRuntime){
  let snapshot:VoiceSnapshot={status:'idle',error:null};
  const subscribers=new Set<()=>void>();
  let generation=0;
  let pending:AbortController|null=null;
  let cached:{key:string;audio:ReplyAudio}|null=null;
  const update=(status:VoiceSnapshot['status'],error:VoiceErrorCode|null=null)=>{
    snapshot={status,error};subscribers.forEach(subscriber=>subscriber());
  };
  function stop(){
    generation++;pending?.abort();pending=null;cached?.audio.stop();update('idle');
  }
  async function speak(reply:AssistantReply):Promise<boolean>{
    stop();
    const text=spokenReplyText(reply.text);
    if(!text){update('error','empty');return false;}
    if(text.length>10000){update('error','too-long');return false;}
    const run=generation;
    const key=JSON.stringify([text,reply.language,runtime.profileKey?.()]);
    const controller=new AbortController();pending=controller;
    update('loading');
    try{
      if(cached?.key!==key){
        cached?.audio.dispose();cached=null;
        const data=await runtime.synthesize(text,reply.language,controller.signal);
        if(run!==generation)return false;
        cached={key,audio:runtime.createAudio(data)};
      }
      if(run!==generation)return false;
      let finished=false;
      await cached.audio.play(()=>{
        finished=true;
        if(run===generation)update('idle');
      },()=>{
        finished=true;
        if(run===generation){cached?.audio.dispose();cached=null;update('error','playback');}
      });
      if(run!==generation)return false;
      pending=null;
      if(!finished)update('speaking');
      return true;
    }catch(cause){
      if(run!==generation)return false;
      pending=null;cached?.audio.stop();
      const code=cause instanceof ReplyVoiceError?cause.code:cause instanceof Error&&cause.name==='NotAllowedError'?'autoplay':'connection';
      update('error',code);return false;
    }
  }
  return {
    speak,stop,getSnapshot:()=>snapshot,
    subscribe:(subscriber:()=>void)=>{subscribers.add(subscriber);return()=>{subscribers.delete(subscriber);};},
    dispose:()=>{stop();cached?.audio.dispose();cached=null;}
  };
}
