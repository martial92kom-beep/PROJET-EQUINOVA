import {replyProjection,type WordCue} from './replyTiming.ts';

export type ReplyLanguage='fr'|'en';
export type AssistantReply={id?:string;text:string;language:ReplyLanguage};
export type VoiceErrorCode='connection'|'authentication'|'quota'|'playback'|'autoplay'|'unsupported'|'empty'|'too-long';
export type VoiceSnapshot={status:'idle'|'loading'|'speaking'|'error';error:VoiceErrorCode|null;replyText?:string;visibleEnd?:number};
export class ReplyVoiceError extends Error{
  code:VoiceErrorCode;
  constructor(code:VoiceErrorCode){super(code);this.name='ReplyVoiceError';this.code=code;}
}
export type ReplyAudio={play:(ended:()=>void,failed:()=>void,progress?:(end:number)=>void)=>Promise<void>;stop:()=>void;dispose:()=>void};
export type ReplyVoiceRuntime={synthesize:(text:string,language:ReplyLanguage,signal:AbortSignal)=>Promise<ArrayBuffer|{audio:ArrayBuffer;cues:WordCue[]}>;createAudio:(data:ArrayBuffer,cues?:WordCue[])=>ReplyAudio;profileKey?:()=>string};

export function spokenReplyText(text:string):string{return replyProjection(text).text;}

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
    snapshot={...snapshot,status,error};subscribers.forEach(subscriber=>subscriber());
  };
  function stop(){
    generation++;pending?.abort();pending=null;cached?.audio.stop();update('idle');
  }
  async function speak(reply:AssistantReply):Promise<boolean>{
    stop();
    const projection=replyProjection(reply.text);
    const text=projection.text;
    snapshot={...snapshot,replyText:reply.text,visibleEnd:0};
    if(!text){update('error','empty');return false;}
    if(text.length>10000){update('error','too-long');return false;}
    const run=generation;
    const key=JSON.stringify([reply.text,text,reply.language,runtime.profileKey?.()]);
    const controller=new AbortController();pending=controller;
    update('loading');
    try{
      if(cached?.key!==key){
        cached?.audio.dispose();cached=null;
        const data=await runtime.synthesize(text,reply.language,controller.signal);
        if(run!==generation)return false;
        const audio=data instanceof ArrayBuffer?data:data.audio;
        const cues=data instanceof ArrayBuffer?[]:data.cues.map(cue=>({...cue,end:projection.ends[cue.end-1]||0}));
        cached={key,audio:runtime.createAudio(audio,cues)};
      }
      if(run!==generation)return false;
      let finished=false;
      await cached.audio.play(()=>{
        finished=true;
        if(run===generation){snapshot={...snapshot,visibleEnd:reply.text.length};update('idle');}
      },()=>{
        finished=true;
        if(run===generation){cached?.audio.dispose();cached=null;update('error','playback');}
      },end=>{
        if(run!==generation)return;
        snapshot={...snapshot,visibleEnd:Math.max(snapshot.visibleEnd||0,end)};
        update('speaking');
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
