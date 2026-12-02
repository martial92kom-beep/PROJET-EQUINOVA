import {visibleReplyEnd,type WordCue} from './replyTiming.ts';
import * as SpeechSDK from 'microsoft-cognitiveservices-speech-sdk';
import {ReplyVoiceError,type ReplyVoiceRuntime,type ReplyLanguage} from './responseSpeech';
import {buildReplySsml,defaultVoiceCharacter,getSelectedVoiceCharacter,getVoiceCharacter} from './replyVoiceCharacter';

export const replyVoices=getVoiceCharacter(defaultVoiceCharacter).voices;

async function synthesize(text:string,language:ReplyLanguage,signal:AbortSignal):Promise<{audio:ArrayBuffer;cues:WordCue[]}>{
  const character=getSelectedVoiceCharacter();
  const response=await fetch('/api/speech-token',{method:'POST',signal:AbortSignal.any([signal,AbortSignal.timeout(15000)])});
  if(!response.ok)throw new ReplyVoiceError(response.status===401||response.status===403?'authentication':response.status===429?'quota':'connection');
  const data=await response.json();
  signal.throwIfAborted();
  if(typeof data.token!=='string'||!data.token||typeof data.region!=='string'||!/^[a-z0-9-]+$/.test(data.region))throw new ReplyVoiceError('connection');
  const config=SpeechSDK.SpeechConfig.fromAuthorizationToken(data.token,data.region);
  config.setProperty(SpeechSDK.PropertyId.SpeechServiceResponse_RequestWordBoundary,'true');
  config.speechSynthesisVoiceName=getVoiceCharacter(character).voices[language];
  config.speechSynthesisOutputFormat=SpeechSDK.SpeechSynthesisOutputFormat.Audio24Khz48KBitRateMonoMp3;
  // Pas de lecture implicite du SDK : notre lecteur peut être arrêté avant le micro.
  const synthesizer=new SpeechSDK.SpeechSynthesizer(config,null);
  const cues:WordCue[]=[];let cursor=0;
  synthesizer.wordBoundary=(_sender,event)=>{
    if(event.boundaryType!==SpeechSDK.SpeechSynthesisBoundaryType.Word)return;
    const start=text.indexOf(event.text,cursor);
    if(start<0)return;
    cursor=start+event.text.length;
    cues.push({seconds:event.audioOffset/10000000,end:cursor});
  };
  return new Promise((resolve,reject)=>{
    let settled=false;
    const finish=(audio:ArrayBuffer|null,error?:unknown)=>{
      if(settled)return;settled=true;
      clearTimeout(timer);signal.removeEventListener('abort',abort);
      try{synthesizer.close();}catch{ /* La session est déjà terminée. */ }
      if(error)reject(error);else resolve({audio:audio!,cues:cues.sort((a,b)=>a.seconds-b.seconds)});
    };
    const abort=()=>finish(null,new DOMException('Cancelled','AbortError'));
    const timer=setTimeout(()=>finish(null,new ReplyVoiceError('connection')),45000);
    signal.addEventListener('abort',abort,{once:true});
    if(signal.aborted){abort();return;}
    try{
      synthesizer.speakSsmlAsync(buildReplySsml(text,language,character),result=>{
        if(result.reason===SpeechSDK.ResultReason.SynthesizingAudioCompleted&&result.audioData?.byteLength){finish(result.audioData);return;}
        const code=SpeechSDK.CancellationDetails.fromResult(result).ErrorCode;
        finish(null,new ReplyVoiceError(code===SpeechSDK.CancellationErrorCode.AuthenticationFailure?'authentication':code===SpeechSDK.CancellationErrorCode.TooManyRequests?'quota':'connection'));
      },()=>finish(null,new ReplyVoiceError('connection')));
    }catch{finish(null,new ReplyVoiceError('connection'));}
  });
}

export const azureReplyVoiceRuntime:ReplyVoiceRuntime={
  profileKey:getSelectedVoiceCharacter,
  synthesize,
  createAudio(data,cues=[]){
    if(typeof Audio==='undefined')throw new ReplyVoiceError('unsupported');
    const url=URL.createObjectURL(new Blob([data],{type:'audio/mpeg'}));
    const audio=new Audio(url);audio.preload='auto';
    let frame=0;
    const cancelFrame=()=>{cancelAnimationFrame(frame);frame=0;};
    const stop=()=>{cancelFrame();audio.pause();try{audio.currentTime=0;}catch{ /* Pas encore chargé. */ }};
    return {
      async play(ended,failed,progress){
        audio.onended=()=>{cancelFrame();ended();};audio.onerror=()=>{cancelFrame();failed();};
        stop();await audio.play();
        let last=-1;
        const tick=()=>{
          const end=visibleReplyEnd(cues,audio.currentTime);
          if(end!==last){last=end;progress?.(end);}
          if(!audio.paused&&!audio.ended)frame=requestAnimationFrame(tick);
        };
        tick();
      },
      stop,
      dispose(){stop();audio.onended=null;audio.onerror=null;audio.removeAttribute('src');audio.load();URL.revokeObjectURL(url);}
    };
  }
};
