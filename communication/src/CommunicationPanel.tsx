
import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as SpeechSDK from 'microsoft-cognitiveservices-speech-sdk';
import { vocabularyForLanguage } from './speechVocabulary';
import { readSpeechConfidence } from './speechConfidence';
import { readSpeechAlternatives, type SpeechAlternative } from './speechAlternatives';
import { formatTranscript } from './formatTranscript';
import { suggestBuildings, type BuildingSuggestion } from './buildingSuggestions';
import type {MicrophoneLevel} from './microphoneLevel';
import {captureMicrophone,prepareMicrophoneCapture,type PreparedMicrophone,type MicrophoneCapture} from './microphoneCapture';
import {createPcmBuffer} from './pcmBuffer';
import {createSpeechTokenClient} from './speechTokenClient';
import {createTurnController,summarizeSpeechTurn,previewSpeechTurn,type SpeechSegment} from './speechTurn';
import {speechProfile} from './speechProfile';
import {ResponseVoice} from './ResponseVoice';
import {BuildingMap,MapIcon} from './BuildingMap';
import {buildingsForMap} from './buildingLocations';
import {observeEmbeddedLayout} from './embeddedLayout';
import type {AssistantReply} from './responseSpeech';
import './style.css';

type Language = 'fr' | 'en';

// Keep a previously accepted local parent across an iframe-only dev reload.
function communicationParentOrigin():string|null{
  const allowed=['http://127.0.0.1:5500','http://localhost:5500','http://127.0.0.1:8001','http://localhost:8001','http://127.0.0.1:8002','http://localhost:8002'];
  try{const origin=new URL(document.referrer).origin;if(allowed.includes(origin)){sessionStorage.setItem('innova:local-parent',origin);return origin;}}catch{}
  try{const origin=sessionStorage.getItem('innova:local-parent');if(origin&&allowed.includes(origin))return origin;}catch{}
  return null;
}

export type CommunicationMessage = {
  text:string;
  language:Language;
  inputMethod:'voice'|'keyboard';
  timestamp:string
};

export type CommunicationPanelProps = {
  onMessage?:(message:CommunicationMessage)=>void;
  initialLanguage?:Language;
  response?:AssistantReply|null;
  responsePending?:boolean;
  responseError?:string;
  onRetryResponse?:()=>void
};

const labels = {
  fr:{title:'Votre question',mic:'Parler',stop:'Arrêter',keyboard:'Clavier',send:'Envoyer',clear:'Effacer',placeholder:'Posez votre question…',ready:'Prêt à vous écouter',listening:'Je vous écoute…',connecting:'Ouverture du micro…',empty:'Aucune parole reconnue. Réessayez.',hide:'Fermer',position:'Recentrer',language:'Langue de saisie',auto:'Auto · FR / EN',drag:'Déplacer le clavier',space:'Espace',confidence:'Confiance',details:'Détails de transcription'},
  en:{title:'Your question',mic:'Speak',stop:'Stop',keyboard:'Keyboard',send:'Send',clear:'Clear',placeholder:'Ask your question…',ready:'Ready to listen',listening:'Listening…',connecting:'Opening microphone…',empty:'No speech recognized. Please try again.',hide:'Close',position:'Centre',language:'Input language',auto:'Auto · FR / EN',drag:'Move keyboard',space:'Space',confidence:'Confidence',details:'Transcription details'}
};

export function CommunicationPanel({onMessage,initialLanguage='fr',response,responsePending=false,responseError='',onRetryResponse}:CommunicationPanelProps={}){
  const [language,setLanguage]=useState<Language>(initialLanguage);
  const [mode,setMode]=useState<'auto'|Language>('auto');
  const [text,setText]=useState('');
  const [mapQuestion,setMapQuestion]=useState('');
  const [mapOpen,setMapOpen]=useState(false);
  const [mapFocus,setMapFocus]=useState(false);
  const mapLocations=useMemo(()=>buildingsForMap(mapQuestion,language),[mapQuestion,language]);
  const [speechConfidence,setSpeechConfidence]=useState<{text:string;formatted:string;percent:number|null;alternatives:SpeechAlternative[];language:Language;segmentCount?:number}|null>(null);
  const [micLevel,setMicLevel]=useState<MicrophoneLevel|null>(null);
  const [state,setState]=useState<'idle'|'connecting'|'listening'|'finishing'>('idle');
  const [error,setError]=useState('');
  const [keyboard,setKeyboard]=useState(false);
  const [shift,setShift]=useState(false);
  const [position,setPosition]=useState({x:0,y:0});
  const input=useRef<HTMLTextAreaElement>(null);
  const panel=useRef<HTMLDivElement>(null);
  const recognizer=useRef<SpeechSDK.SpeechRecognizer|null>(null);
  const audio=useRef<SpeechSDK.AudioConfig|null>(null);
  const capture=useRef<MicrophoneCapture|null>(null);
  const preparedMicrophone=useRef<PreparedMicrophone|null>(null);
  const pcmBuffer=useRef<ReturnType<typeof createPcmBuffer>|null>(null);
  const [speechTokens]=useState(()=>createSpeechTokenClient());
  const turnCleanup=useRef<(()=>void)|null>(null);
  const finishListening=useRef<(()=>void)|null>(null);
  const committedText=useRef('');
  const turnIsActive=useRef(false);
  const generation=useRef(0);
  const source=useRef<'voice'|'keyboard'>('keyboard');
  const drag=useRef<{id:number;x:number;y:number;left:number;top:number}|null>(null);
  const selection=useRef({start:0,end:0});
  const t=labels[language];
  const busy=state!=='idle';
  const hasMap=mapLocations.length>0;
  const mapActive=hasMap&&mapOpen&&!busy;
  useEffect(()=>{
    if(window.parent===window)return;
    const origin=communicationParentOrigin();if(!origin)return;
    const expanded=mapActive&&mapFocus;
    window.parent.postMessage({type:'innova:map-view',expanded},origin);
    return()=>{if(expanded)window.parent.postMessage({type:'innova:map-view',expanded:false},origin);};
  },[mapActive,mapFocus]);
  const buildingSuggestions=speechConfidence?suggestBuildings(speechConfidence.formatted,speechConfidence.language):[];

  function stop(){
    generation.current++;
    if(turnIsActive.current){setText(committedText.current);turnIsActive.current=false;}
    turnCleanup.current?.();turnCleanup.current=null;finishListening.current=null;
    try { capture.current?.cancel(); } catch {}
    capture.current=null;
    try { pcmBuffer.current?.dispose(); } catch {}
    pcmBuffer.current=null;
    const current=recognizer.current; recognizer.current=null;
    if(current) {
      try { current.close(); } catch {}
    }
    const currentAudio=audio.current; audio.current=null;
    if(currentAudio) {
      try { currentAudio.close(); } catch {}
    }
    setState('idle');
  }

  useEffect(()=>{void speechTokens.get().catch(()=>{});},[speechTokens]);
  useEffect(()=>{
    try{const prepared=prepareMicrophoneCapture();preparedMicrophone.current=prepared;void prepared.ready.catch(()=>{if(preparedMicrophone.current===prepared){prepared.dispose();preparedMicrophone.current=null;}});}catch{ /* Afficher une erreur seulement si l'utilisateur demande le micro. */ }
    return()=>{preparedMicrophone.current?.dispose();preparedMicrophone.current=null;};
  },[]);
  useEffect(()=>()=>{generation.current++;turnCleanup.current?.();capture.current?.cancel();pcmBuffer.current?.dispose();recognizer.current?.close();audio.current?.close();},[]);

  // ==========================================
  // AJOUT MARTIAL - INTEGRATION ACCES RAPIDES
  // ET SYNCHRONISATION FR/EN
  // ==========================================

  useEffect(() => {

    // Ne rien modifier en mode autonome.

    if (window.parent === window) return;

    const embedded =
      new URLSearchParams(window.location.search)
        .get('embedded') === '1';

    if (!embedded) return;

    let parentOrigin: string;

    try {

      const resolvedOrigin=communicationParentOrigin();if(!resolvedOrigin)return;
      parentOrigin = resolvedOrigin;

    } catch {

      return;

    }

    // Autoriser uniquement le serveur local de
    // l'interface principale du prototype.

const originesAutorisees = [
  'http://127.0.0.1:5500',
  'http://localhost:5500',
  'http://127.0.0.1:8001',
  'http://localhost:8001',
  'http://127.0.0.1:8002',
  'http://localhost:8002'
];

    if (!originesAutorisees.includes(parentOrigin)) return;

    const stopLayout=observeEmbeddedLayout(parentOrigin);
    let questionRecue = false;

    function recevoirMessage(event: MessageEvent) {

      if (
        event.source !== window.parent ||
        event.origin !== parentOrigin
      ) return;

      const data = event.data;

      // Synchroniser la langue de l'interface.

      if (data?.type === 'innova:language') {

        if (data.langue === 'fr' || data.langue === 'en') {

          setLanguage(data.langue);

          setMode(previous =>
            previous === 'auto' ? 'auto' : data.langue
          );

        }

        return;

      }

      // Recevoir une question des accès rapides.

      if (data?.type === 'innova:quick-question') {

        const question = data.question;

        if (
          !question ||
          typeof question.text !== 'string' ||
          !question.text.trim() ||
          !['fr', 'en'].includes(question.language)
        ) return;

        // Éviter de recevoir deux fois la même question.

        if (!questionRecue) {

          questionRecue = true;

          stop();

          setLanguage(question.language);

          setMode(previous =>
            previous === 'auto' ? 'auto' : question.language
          );

          // Insérer le texte dans la zone de saisie.

          setText(question.text);
          setMapQuestion('');setMapOpen(false);setMapFocus(false);

          setError('');

          setSpeechConfidence(null);

          source.current = 'keyboard';

          const cursor = question.text.length;

          selection.current = {
            start: cursor,
            end: cursor
          };

          requestAnimationFrame(() => {

            input.current?.focus();

            input.current?.setSelectionRange(cursor,cursor);

          });

        }

        // Confirmer la réception à l'interface principale.

        window.parent.postMessage({

          type: 'innova:quick-accepted'

        }, parentOrigin);

        // Aucun envoi automatique à l'intelligence artificielle.

      }

    }

    // Transmettre les questions uniquement lorsque
    // l'utilisateur clique sur Envoyer.

    function transmettreMessage(event: Event) {

      const message =
        (event as CustomEvent<CommunicationMessage>).detail;

      if (
        !message ||
        typeof message.text !== 'string'
      ) return;

      window.parent.postMessage({

        type: 'innova:message',

        message

      }, parentOrigin);

    }

    window.addEventListener('message', recevoirMessage);

    window.addEventListener(
      'innova:message',
      transmettreMessage
    );

    // Informer l'interface principale que le module est prêt.

    window.parent.postMessage({

      type: 'innova:ready'

    }, parentOrigin);

    window.parent.postMessage({

      type: 'innova:quick-ready'

    }, parentOrigin);

    return () => {
      stopLayout();
      window.removeEventListener(
        'message',
        recevoirMessage
      );

      window.removeEventListener(
        'innova:message',
        transmettreMessage
      );

    };

  }, []);

  // ==========================================
  // FIN AJOUT MARTIAL
  // ==========================================

  function centre(){
    const rect=panel.current?.getBoundingClientRect();
    setPosition({x:Math.max(8,(window.innerWidth-(rect?.width??700))/2),y:Math.max(8,window.innerHeight-(rect?.height??330)-16)});
  }
  useEffect(()=>{if(keyboard)centre();},[keyboard,language]);
  useEffect(()=>{const resize=()=>{if(keyboard)centre();};window.addEventListener('resize',resize);return()=>window.removeEventListener('resize',resize);},[keyboard]);

  function warmSpeech(){
    if(state!=='idle')return;
    void speechTokens.get().catch(()=>{});
    void preparedMicrophone.current?.context.resume().catch(()=>{});
  }
  async function start(){
    if(state!=='idle'||turnIsActive.current)return;
    setMapOpen(false);
    setError('');setSpeechConfidence(null);setState('connecting');
    setMicLevel(null);committedText.current=text;turnIsActive.current=true;
    window.dispatchEvent(new CustomEvent('innova:voice-stop'));
    window.speechSynthesis?.cancel();
    const run=++generation.current;
    const pcm=createPcmBuffer();pcmBuffer.current=pcm;
    const segments:SpeechSegment[]=[],seen=new Set<string>();
    const baseText=text;
    let controller:ReturnType<typeof createTurnController>|null=null;
    let flushTimer:ReturnType<typeof setTimeout>|undefined;
    let captureLimit:ReturnType<typeof setTimeout>|undefined;
    let setupTimer:ReturnType<typeof setTimeout>|undefined;
    let finishing=false,captureEnded=false,engineStarted=false,queuedMs=0;
    const cleanup=()=>{
      controller?.dispose();
      for(const timer of [flushTimer,captureLimit,setupTimer])if(timer!==undefined)clearTimeout(timer);
    };
    turnCleanup.current=cleanup;
    const finalize=()=>{
      if(run!==generation.current)return;
      if(!segments.length)setError(previous=>previous||t.empty);
      stop();
    };
    const finish = () => {
      if (finishing || run !== generation.current) return;
      finishing = true;
      controller?.dispose();
      setState('finishing');

      const forceExit = setTimeout(() => {
        if (run === generation.current) {
          if (!segments.length) setError(previous => previous || t.empty);
          stop();
        }
      }, 2000);

      const finishNow = () => {
        clearTimeout(forceExit);
        if (run !== generation.current) return;
        captureEnded = true;
        pcm.end();
        finalize();
      };

      if (capture.current) {
        try {
          void Promise.resolve(capture.current.finish()).then(finishNow, finishNow);
        } catch {
          finishNow();
        }
      } else {
        finishNow();
      }
    };
    finishListening.current=finish;
    setupTimer=setTimeout(()=>{
      if(run===generation.current){setError(language==='fr'?'La connexion vocale prend trop de temps. Réessaie.':'Speech connection is taking too long. Please retry.');stop();}
    },20000);
    try{
      // Capturer AVANT d'attendre Azure : le début de la phrase reste dans la FIFO.
      const device=captureMicrophone({
        prepared:preparedMicrophone.current||undefined,
        noiseReduction:speechProfile.noiseReduction,
        onData:chunk=>{if(run===generation.current)pcm.write(chunk);},
        onFirstFrame:()=>{
          if(run!==generation.current||finishing)return;
          setState('listening');captureLimit=setTimeout(finish,45000);
        },
        onLevel:level=>{if(run===generation.current)setMicLevel(level);},
        onError:()=>{
          if(run===generation.current){setError(language==='fr'?'La capture du microphone a été interrompue. Réessaie.':'Microphone capture was interrupted. Please retry.');stop();}
        }
      });
      capture.current=device;
      const [,data]=await Promise.all([device.ready,speechTokens.get()]);
      if(run!==generation.current)return;
      const config=SpeechSDK.SpeechConfig.fromAuthorizationToken(data.token,data.region);
      config.speechRecognitionLanguage=language==='fr'?speechProfile.frenchLocale:speechProfile.englishLocale;
      config.outputFormat=SpeechSDK.OutputFormat.Detailed;
      config.setProperty(SpeechSDK.PropertyId.SpeechServiceConnection_InitialSilenceTimeoutMs,'8000');
      config.setProperty(SpeechSDK.PropertyId.Speech_SegmentationSilenceTimeoutMs,'500');
      const push=SpeechSDK.AudioInputStream.createPushStream(SpeechSDK.AudioStreamFormat.getWaveFormatPCM(16000,16,1));
      const mic=SpeechSDK.AudioConfig.fromStreamInput(push);audio.current=mic;
      const rec=mode==='auto'
        ?SpeechSDK.SpeechRecognizer.FromConfig(config,SpeechSDK.AutoDetectSourceLanguageConfig.fromLanguages([speechProfile.frenchLocale,speechProfile.englishLocale]),mic)
        :new SpeechSDK.SpeechRecognizer(config,mic);
      recognizer.current=rec;
      const phraseList=SpeechSDK.PhraseListGrammar.fromRecognizer(rec);
      phraseList.addPhrases(vocabularyForLanguage(mode));
      phraseList.setWeight(speechProfile.vocabularyWeight);
      queuedMs=pcm.queuedBytes/32;
      pcm.attach({write:chunk=>push.write(chunk),close:()=>push.close()});
      rec.recognizing=(_,event)=>{
        if(run!==generation.current)return;
        const preview=previewSpeechTurn(baseText,segments,event.result.text,language);
        setText(preview.text);
        if(event.result.text&&!finishing)controller?.activity();
      };
      rec.speechStartDetected=()=>{if(run===generation.current&&!finishing)controller?.activity();};
      rec.recognized=(_,event)=>{
        if(run!==generation.current)return;
        const result=event.result;
        if(result.reason===SpeechSDK.ResultReason.RecognizedSpeech&&result.text.trim()&&!seen.has(result.resultId)){
          seen.add(result.resultId);
          let resultLanguage=segments.at(-1)?.language||language;
          if(mode==='auto'){
            const detected=SpeechSDK.AutoDetectSourceLanguageResult.fromResult(result).language;
            if(detected){resultLanguage=detected.startsWith('fr')?'fr':'en';setLanguage(resultLanguage);}
          }
          const rawJson=result.properties.getProperty(SpeechSDK.PropertyId.SpeechServiceResponse_JsonResult);
          segments.push({id:result.resultId,text:result.text,language:resultLanguage,percent:readSpeechConfidence(rawJson),alternatives:readSpeechAlternatives(rawJson)});
          const summary=summarizeSpeechTurn(segments)!;
          setSpeechConfidence(summary);
          const updated=[baseText,summary.formatted].filter(Boolean).join(' ');
          committedText.current=updated;
          setText(updated);selection.current={start:updated.length,end:updated.length};source.current='voice';
          if(!finishing)controller?.recognized();
        }else if(result.reason===SpeechSDK.ResultReason.NoMatch){setText(committedText.current);}
      };
      rec.canceled=(_,event)=>{
        if(run!==generation.current)return;
        if(event.reason!==SpeechSDK.CancellationReason.EndOfStream){
          if(event.errorCode===SpeechSDK.CancellationErrorCode.AuthenticationFailure)speechTokens.invalidate();
          setError(language==='fr'?`Azure a interrompu l’écoute (code ${event.errorCode}). Les segments reçus sont conservés.`:`Azure stopped listening (code ${event.errorCode}). Completed segments have been kept.`);
        }
        finalize();
      };
      rec.sessionStopped=()=>{if(run===generation.current)finalize();};
      rec.startContinuousRecognitionAsync(()=>{
        if(run!==generation.current)return;
        engineStarted=true;if(setupTimer!==undefined)clearTimeout(setupTimer);
        if(!finishing)controller=createTurnController({silenceMs:speechProfile.pauseMs,onFinish:finish});
      },()=>{if(run===generation.current){setError(language==='fr'?'Impossible de lancer la transcription Azure. Vérifie la connexion puis réessaie.':'Could not start Azure transcription. Check the connection and retry.');stop();}});
    }catch(cause){if(run===generation.current){
      const name=cause instanceof Error?cause.name:'';
      const specific:Record<string,string>=language==='fr'?{
        NotAllowedError:'Accès au microphone refusé. Autorise-le dans les paramètres du navigateur.',
        NotFoundError:'Aucun microphone détecté. Branche un microphone puis réessaie.',
        NotReadableError:'Microphone indisponible ou utilisé par une autre application.',
        NotSupportedError:'La capture rapide nécessite un navigateur récent comme Chrome ou Edge.',
        OverconstrainedError:'Le microphone sélectionné n’est plus disponible. Choisis le microphone par défaut.'
      }:{NotAllowedError:'Microphone permission denied. Allow it in your browser settings.',NotFoundError:'No microphone found.',NotReadableError:'Microphone unavailable or busy.',NotSupportedError:'Fast capture requires a recent browser such as Chrome or Edge.',OverconstrainedError:'Selected microphone unavailable. Choose the default microphone.'};
      setError(specific[name]||(cause instanceof Error?cause.message:'Erreur de connexion'));stop();
    }}
  }
  function chooseAlternative(alternative:SpeechAlternative){
    if(!speechConfidence||busy)return;
    const formatted=formatTranscript(alternative.text,speechConfidence.language);
    setText(previous=>previous.endsWith(speechConfidence.formatted)?previous.slice(0,-speechConfidence.formatted.length)+formatted:previous);
    setSpeechConfidence({...speechConfidence,text:alternative.text,formatted,percent:alternative.percent});
    source.current='voice';
  }
  function restoreRawTranscript(){
    if(!speechConfidence||busy)return;
    setText(previous=>previous.endsWith(speechConfidence.formatted)?previous.slice(0,-speechConfidence.formatted.length)+speechConfidence.text:previous);
    setSpeechConfidence({...speechConfidence,formatted:speechConfidence.text});
  }
  function confirmBuilding(suggestion:BuildingSuggestion){
    if(!speechConfidence||busy)return;
    setText(previous=>previous.endsWith(speechConfidence.formatted)?previous.slice(0,-speechConfidence.formatted.length)+suggestion.replacement:previous);
    setSpeechConfidence({...speechConfidence,formatted:suggestion.replacement});
    source.current='keyboard';
  }
  function changeText(value:string){setMapQuestion('');setMapOpen(false);setMapFocus(false);setText(value);setSpeechConfidence(null);source.current='keyboard';}
  function finishOrCancel(){if(state==='connecting'||!finishListening.current)stop();else finishListening.current();}
  function remember(){if(input.current)selection.current={start:input.current.selectionStart,end:input.current.selectionEnd};}
  function key(value:string){
    const {start,end}=selection.current;
    const left=value==='⌫'&&start===end?Math.max(0,start-1):start;
    const insert=value==='⌫'?'':shift?value.toUpperCase():value;
    changeText(text.slice(0,left)+insert+text.slice(end));
    const cursor=left+insert.length;selection.current={start:cursor,end:cursor};
    requestAnimationFrame(()=>{input.current?.focus();input.current?.setSelectionRange(cursor,cursor);});
  }
  function send(){
    if(!text.trim()||busy||responsePending)return;
    window.dispatchEvent(new CustomEvent('innova:voice-stop'));
    const message:CommunicationMessage={text:text.trim(),language,inputMethod:source.current,timestamp:new Date().toISOString()};
    try{
      if(onMessage)onMessage(message);
      else window.dispatchEvent(new CustomEvent<CommunicationMessage>('innova:message',{detail:message}));
    }catch{
      setError(language==='fr'?'Impossible de transmettre la question. Réessayez.':'Could not send the question. Please try again.');return;
    }
    setMapQuestion(message.text);setMapOpen(buildingsForMap(message.text,language).length>0);setMapFocus(true);setKeyboard(false);
    setError('');setSpeechConfidence(null);selection.current={start:text.length,end:text.length};source.current='keyboard';
  }
  const rows=['1234567890','qwertyuiop','asdfghjkl','zxcvbnm',...(language==='fr'?['éèêàâçùîô']:[]),".,?!'-"];
  const lowConfidence=speechConfidence!==null&&speechConfidence.percent!==null&&speechConfidence.percent<75;
  return <section className={`innova-communication${response||responsePending||responseError||hasMap?' ic-with-reply':''}${busy?' ic-is-listening':''}${hasMap?' ic-has-map':''}${mapActive?' ic-map-active':''}${mapActive&&mapFocus?' ic-map-focus':''}`} lang={language} aria-label={t.title}>
    {/*<div className="ic-titlebar">
      <h2>{t.title}</h2>
      <select aria-label={t.language} value={mode} disabled={busy} onChange={event=>{const value=event.target.value as typeof mode;setMode(value);if(value!=='auto')setLanguage(value);}}>
        <option value="auto">{t.auto}</option><option value="fr">Français</option><option value="en">English</option>
      </select>
    </div>*/}
    <textarea ref={input} rows={3} value={text} placeholder={t.placeholder} aria-label={t.placeholder} aria-busy={busy} readOnly={busy} spellCheck={false} onSelect={remember} onChange={event=>{changeText(event.target.value);selection.current={start:event.target.selectionStart,end:event.target.selectionEnd};}}/>
    {hasMap&&<div className="ic-map-tabs" role="group" aria-label={language==='fr'?'Afficher la réponse ou la carte':'Show answer or map'}>
      <button type="button" aria-pressed={!mapActive} onClick={()=>setMapOpen(false)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 4h16v12H9l-5 4V4Z"/><path d="M8 8h8M8 12h5"/></svg>{language==='fr'?'Réponse':'Answer'}{responsePending&&<span className="ic-map-wait" aria-label={language==='fr'?'En préparation':'Preparing'}/>}
      </button>
      <button type="button" aria-pressed={mapActive} disabled={busy} onClick={()=>{setMapOpen(true);setKeyboard(false);}}><MapIcon/>{language==='fr'?'Carte':'Map'}<span className="ic-map-tab-code">{mapLocations.length>1?mapLocations.length:mapLocations[0].code}</span></button>
    </div>}
    {hasMap&&<div className="ic-map-panel" hidden={!mapActive}><BuildingMap key={mapQuestion} locations={mapLocations} language={language} expanded={mapFocus} active={mapActive} onExpand={()=>setMapFocus(true)} onBack={()=>{setMapFocus(false);setMapOpen(false);}}/></div>}
    {responsePending&&!mapActive&&<div className="ic-answer-pending" role="status"><span>{language==='fr'?'Préparation de la réponse':'Preparing your answer'}</span><span className="ic-generating-dots" aria-hidden="true"><i/><i/><i/></span></div>}
    {responseError&&!mapActive&&<div className="ic-answer-error"><p className="ic-error" role="alert">{responseError}</p>{onRetryResponse&&<button type="button" disabled={responsePending} onClick={onRetryResponse}>{language==='fr'?'Réessayer':'Retry'}</button>}</div>}
    <ResponseVoice response={response} language={language} listening={busy} hidden={mapActive}/>
    <div className="ic-meta">
      <div className="ic-status" role="status"><span className={busy?'ic-dot ic-active':'ic-dot'}/>{state==='connecting'?t.connecting:state==='listening'?t.listening:state==='finishing'?(language==='fr'?'Finalisation…':'Finalizing…'):t.ready}
        {busy&&micLevel&&<meter className="ic-level" min={-70} max={0} value={micLevel.dbfs} aria-label={language==='fr'?'Niveau du microphone':'Microphone level'}/>}
      </div>
      {speechConfidence&&<details className={lowConfidence?'ic-confidence ic-low':'ic-confidence'}>
        <summary aria-label={t.details} title={language==='fr'?'Estimation du moteur vocal, pas un pourcentage de mots corrects. Cliquez pour les détails.':'Speech engine estimate, not a percentage of correct words. Open for details.'}><span>{t.confidence}</span><strong>{speechConfidence.percent===null?'—':speechConfidence.percent+' %'}</strong></summary>
        <div className="ic-confidence-body">
          <p className="ic-raw">{language==='fr'?'Texte reconnu :':'Recognized text:'} « {speechConfidence.text} »</p>
          <p>{language==='fr'?'Le score concerne le texte brut. Les noms de bâtiments peuvent avoir été corrigés automatiquement.':'The score applies to the raw transcript. Building names may have been corrected automatically.'}</p>
          {(speechConfidence.segmentCount||0)>1&&<p>{language==='fr'?'Plusieurs segments réunis : pas de score global.':'Multiple segments combined: no overall score.'}</p>}
          {speechConfidence.formatted!==speechConfidence.text&&<button type="button" disabled={busy} onClick={restoreRawTranscript}>{language==='fr'?'Restaurer le texte brut':'Restore raw text'}</button>}
          {buildingSuggestions.length>0&&<div className="ic-suggestions"><p>{language==='fr'?'Nom incertain :':'Uncertain building name:'}</p>{buildingSuggestions.map(suggestion=><button type="button" key={suggestion.label} disabled={busy} onClick={()=>confirmBuilding(suggestion)}>{suggestion.label}</button>)}</div>}
          {speechConfidence.alternatives.filter(choice=>choice.text!==speechConfidence.text).length>0&&<details className="ic-alternatives"><summary>{language==='fr'?'Autres transcriptions':'Other transcriptions'}</summary>{speechConfidence.alternatives.filter(choice=>choice.text!==speechConfidence.text).map(choice=><button type="button" key={choice.text} disabled={busy} onClick={()=>chooseAlternative(choice)}>{formatTranscript(choice.text,speechConfidence.language)}</button>)}</details>}
        </div>
      </details>}
    </div>
    <div className="ic-actions">
      <button type="button" className="ic-primary" disabled={state==='finishing'} onPointerDown={event=>{if(event.button===0)warmSpeech();}} onKeyDown={event=>{if(event.key==='Enter'||event.key===' ')warmSpeech();}} onClick={busy?finishOrCancel:start}>{busy?<svg className="ic-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/></svg>:<svg className="ic-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M8 22h8"/></svg>}{busy?t.stop:t.mic}</button>
      <button type="button" className="ic-primary" disabled={busy} aria-expanded={keyboard} onClick={()=>setKeyboard(!keyboard)}><svg className="ic-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 9h.01M10 9h.01M14 9h.01M18 9h.01M6 12h.01M10 12h.01M14 12h.01M18 12h.01M7 16h10"/></svg>{t.keyboard}</button>
      <button type="button" className="ic-clear" disabled={busy||!text} aria-label={t.clear} title={t.clear} onClick={()=>{changeText('');selection.current={start:0,end:0};}}><svg className="ic-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/></svg></button>
      <button type="button" className="ic-send" disabled={busy||responsePending||!text.trim()} onClick={send}>{t.send}</button>
    </div>
    {error&&!mapActive&&<p className="ic-error" role="alert">{error}</p>}
    {keyboard&&<div ref={panel} className="ic-keyboard" style={{left:position.x,top:position.y}} aria-label={t.keyboard}>
      <div className="ic-keyboard-heading"><div className="ic-handle" onPointerDown={event=>{event.currentTarget.setPointerCapture(event.pointerId);drag.current={id:event.pointerId,x:event.clientX,y:event.clientY,left:position.x,top:position.y};}} onPointerMove={event=>{const d=drag.current;if(!d||d.id!==event.pointerId)return;const r=panel.current!.getBoundingClientRect();setPosition({x:Math.min(Math.max(0,d.left+event.clientX-d.x),Math.max(0,window.innerWidth-r.width)),y:Math.min(Math.max(0,d.top+event.clientY-d.y),Math.max(0,window.innerHeight-r.height))});}} onPointerUp={()=>drag.current=null} onPointerCancel={()=>drag.current=null}>⠿ {t.drag}</div><button type="button" onClick={centre}>{t.position}</button><button type="button" onClick={()=>setKeyboard(false)}>{t.hide} ×</button></div>
      <div className="ic-keys">{rows.map((row,index)=><div className="ic-key-row" key={index}>{[...row].map(letter=><button type="button" disabled={busy} key={letter} onPointerDown={event=>event.preventDefault()} onClick={()=>key(letter)}>{shift?letter.toUpperCase():letter}</button>)}</div>)}<div className="ic-key-row"><button type="button" disabled={busy} aria-pressed={shift} onClick={()=>setShift(!shift)}>⇧</button><button type="button" className="ic-space" disabled={busy} onPointerDown={event=>event.preventDefault()} onClick={()=>key(' ')}>{t.space}</button><button type="button" disabled={busy} aria-label={language==='fr'?'Supprimer un caractère':'Backspace'} onPointerDown={event=>event.preventDefault()} onClick={()=>key('⌫')}>⌫</button><button type="button" disabled={busy||responsePending||!text.trim()} onClick={send}>{t.send}</button></div></div>
    </div>}
  </section>;
}
