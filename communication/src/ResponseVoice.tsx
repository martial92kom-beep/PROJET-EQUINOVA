import React,{useEffect,useRef,useState,useSyncExternalStore} from 'react';
import {createReplySpeaker,readAssistantReply,type AssistantReply,type ReplyLanguage,type VoiceErrorCode} from './responseSpeech';
import {azureReplyVoiceRuntime} from './responseSpeechAzure';
import './style.css';

export type ResponseVoiceProps={response?:AssistantReply|null;language?:ReplyLanguage;listening?:boolean;autoRead?:boolean;showText?:boolean;hidden?:boolean};
const errors:Record<ReplyLanguage,Record<VoiceErrorCode,string>>={
  fr:{connection:'Lecture indisponible. Vérifiez la connexion Azure puis réessayez.',authentication:'Accès vocal refusé. Vérifiez la configuration Azure du serveur.',quota:'Limite Azure atteinte. Patientez puis réessayez.',playback:'Lecture audio impossible. Vérifiez la sortie audio puis réessayez.',autoplay:'Cliquez sur « Lire » pour autoriser la lecture.',unsupported:'Lecture indisponible dans ce navigateur.',empty:'Aucun texte à lire.', 'too-long':'Réponse trop longue pour une seule lecture. Le texte reste affiché.'},
  en:{connection:'Speech unavailable. Check the Azure connection and retry.',authentication:'Speech access denied. Check the server’s Azure configuration.',quota:'Azure limit reached. Wait and retry.',playback:'Audio playback failed. Check the audio output and retry.',autoplay:'Click “Read” to enable playback.',unsupported:'Audio playback is unavailable in this browser.',empty:'No text to read.','too-long':'This response is too long for a single playback. The text remains available.'}
};

export function ResponseVoice({response,language='fr',listening=false,autoRead=true,showText=true,hidden=false}:ResponseVoiceProps){
  const [received,setReceived]=useState<AssistantReply|null>(null);
  const [enabled,setEnabled]=useState(true);
  const [speaker]=useState(()=>createReplySpeaker(azureReplyVoiceRuntime));
  const snapshot=useSyncExternalStore(speaker.subscribe,speaker.getSnapshot,speaker.getSnapshot);
  const lastAuto=useRef('');
  const eventSequence=useRef(0);
  const reply=response===undefined?received:response;
  const lang=reply?.language||language;
  const key=reply?JSON.stringify([reply.id,reply.text,reply.language]):'';
  useEffect(()=>{
    const receive=(event:Event)=>{
      const next=readAssistantReply((event as CustomEvent).detail,language);
      if(next)setReceived({...next,id:next.id||`event-${++eventSequence.current}`});
    };
    const stop=()=>speaker.stop();
    window.addEventListener('innova:reply',receive);
    window.addEventListener('innova:voice-stop',stop);
    window.addEventListener('pagehide',stop);
    return()=>{window.removeEventListener('innova:reply',receive);window.removeEventListener('innova:voice-stop',stop);window.removeEventListener('pagehide',stop);};
  },[language,speaker]);
  useEffect(()=>()=>{lastAuto.current='';speaker.dispose();},[speaker]);
  useEffect(()=>{if(listening||!enabled)speaker.stop();},[listening,enabled,speaker]);
  useEffect(()=>{
    if(!key){lastAuto.current='';speaker.stop();return;}
    if(lastAuto.current===key)return;
    lastAuto.current=key;
    speaker.stop();
    if(autoRead&&enabled&&!listening&&reply)void speaker.speak(reply);
  },[key,autoRead,enabled,listening,speaker]);
  const synchronized=enabled&&autoRead&&!listening;
  const visibleText=!synchronized||snapshot.error||(snapshot.replyText===reply?.text&&snapshot.status==='idle')?(reply?.text||''):snapshot.replyText===reply?.text?(reply?.text||'').slice(0,snapshot.visibleEnd||0):'';
  const textRegion=useRef<HTMLDivElement>(null);
  useEffect(()=>{const el=textRegion.current;if(el)el.scrollTop=el.scrollHeight;},[visibleText]);
  if(!reply)return null;
  const active=snapshot.status==='loading'||snapshot.status==='speaking';
  const play=()=>{if(!listening)void speaker.speak(reply);};
  return <section hidden={hidden} className="ic-reply" aria-label={lang==='fr'?'Réponse':'Answer'} lang={lang}>
    {showText&&<div className="ic-reply-body"><div ref={textRegion} key={key} className="ic-reply-text" role="region" tabIndex={0} aria-label={lang==='fr'?'Texte de la réponse':'Answer text'} aria-busy={active}>{visibleText||'\u00a0'}</div>{active&&<span className="ic-generating-dots" role="status" aria-label={lang==='fr'?'Réponse en cours de lecture':'Answer is being read'}><i/><i/><i/></span>}</div>}
    <div className="ic-voice-controls">
      <button type="button" disabled={listening} onClick={active?speaker.stop:play} aria-label={lang==='fr'?(active?'Arrêter la lecture':'Lire la réponse'):(active?'Stop reading':'Read the answer')}>
        <svg className="ic-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4ZM15 8a6 6 0 0 1 0 8M18 5a10 10 0 0 1 0 14"/></svg>
        {lang==='fr'?(active?'Arrêter':'Lire'):(active?'Stop':'Read')}
      </button>
      <label className="ic-voice-enabled"><input type="checkbox" checked={enabled} onChange={event=>setEnabled(event.target.checked)}/>{lang==='fr'?'Lecture automatique':'Automatic reading'}</label>
      <span className="ic-voice-status" role="status">{snapshot.status==='loading'?(lang==='fr'?'Préparation…':'Preparing…'):snapshot.status==='speaking'?(lang==='fr'?'Lecture…':'Reading…'):''}</span>
    </div>
    {snapshot.error&&<p className="ic-error" role="alert">{errors[lang][snapshot.error]}</p>}
  </section>;
}
