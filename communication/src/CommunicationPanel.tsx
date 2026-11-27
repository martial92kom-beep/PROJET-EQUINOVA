
import React, { useEffect, useRef, useState } from 'react';
import * as SpeechSDK from 'microsoft-cognitiveservices-speech-sdk';
import { vocabularyForLanguage } from './speechVocabulary';
import { readSpeechConfidence } from './speechConfidence';
import { readSpeechAlternatives, type SpeechAlternative } from './speechAlternatives';
import { formatTranscript } from './formatTranscript';
import { suggestBuildings, type BuildingSuggestion } from './buildingSuggestions';
import { monitorMicrophone, type MicrophoneLevel } from './microphoneLevel';
import {createTurnController,summarizeSpeechTurn,previewSpeechTurn,type SpeechSegment} from './speechTurn';
import {speechProfile} from './speechProfile';
import {ResponseVoice} from './ResponseVoice';
import type {AssistantReply} from './responseSpeech';
import './style.css';

type Language = 'fr' | 'en';

export type CommunicationMessage = {
  text:string;
  language:Language;
  inputMethod:'voice'|'keyboard';
  timestamp:string
};

export type CommunicationPanelProps = {
  onMessage?:(message:CommunicationMessage)=>void;
  initialLanguage?:Language;
  response?:AssistantReply|null
};

const labels = {
  fr:{title:'Votre question',mic:'Parler',stop:'Arrêter',keyboard:'Clavier',send:'Envoyer',clear:'Effacer',placeholder:'Posez votre question…',ready:'Prêt à vous écouter',listening:'Je vous écoute…',connecting:'Connexion…',empty:'Aucune parole reconnue. Réessayez.',hide:'Fermer',position:'Recentrer',language:'Langue de saisie',auto:'Auto · FR / EN',drag:'Déplacer le clavier',space:'Espace',confidence:'Confiance',details:'Détails de transcription'},
  en:{title:'Your question',mic:'Speak',stop:'Stop',keyboard:'Keyboard',send:'Send',clear:'Clear',placeholder:'Ask your question…',ready:'Ready to listen',listening:'Listening…',connecting:'Connecting…',empty:'No speech recognized. Please try again.',hide:'Close',position:'Centre',language:'Input language',auto:'Auto · FR / EN',drag:'Move keyboard',space:'Space',confidence:'Confidence',details:'Transcription details'}
};

export function CommunicationPanel({onMessage,initialLanguage='fr',response}:CommunicationPanelProps={}){
  const [language,setLanguage]=useState<Language>(initialLanguage);
  const [mode,setMode]=useState<'auto'|Language>('auto');
  const [text,setText]=useState('');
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
  const media=useRef<MediaStream|null>(null);
  const stopMeter=useRef<(()=>void)|null>(null);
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
  const buildingSuggestions=speechConfidence?suggestBuildings(speechConfidence.formatted,speechConfidence.language):[];

  function stop(){
    generation.current++;
    if(turnIsActive.current){setText(committedText.current);turnIsActive.current=false;}
    turnCleanup.current?.();turnCleanup.current=null;finishListening.current=null;
    stopMeter.current?.();stopMeter.current=null;
    const current=recognizer.current; recognizer.current=null;
    if(current) current.close();
    audio.current?.close(); audio.current=null;
    media.current?.getTracks().forEach(track=>track.stop());media.current=null;
    setState('idle');
  }

  useEffect(()=>()=>{generation.current++;turnCleanup.current?.();stopMeter.current?.();recognizer.current?.close();audio.current?.close();media.current?.getTracks().forEach(track=>track.stop());},[]);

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

      parentOrigin = new URL(document.referrer).origin;

    } catch {

      return;

    }

    // Autoriser uniquement le serveur local de
    // l'interface principale du prototype.

    const originesAutorisees = [
  'http://127.0.0.1:8001',
  'http://localhost:8001',
  'http://127.0.0.1:8002',
  'http://localhost:8002'
];

    if (!originesAutorisees.includes(parentOrigin)) return;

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

  async function start(){
    if(state!=='idle')return;
    setError('');setSpeechConfidence(null);setState('connecting');
    setMicLevel(null);committedText.current=text;turnIsActive.current=true;
    // Éviter que le microphone ne capte une réponse encore lue par le navigateur.
    window.dispatchEvent(new CustomEvent('innova:voice-stop'));
    window.speechSynthesis?.cancel();
    const run=++generation.current;
    try{
      const response=await fetch('/api/speech-token',{method:'POST',signal:AbortSignal.timeout(15000)});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error);
      if(run!==generation.current)return;
      const config=SpeechSDK.SpeechConfig.fromAuthorizationToken(data.token,data.region);
      const locale=language==='fr'?speechProfile.frenchLocale:speechProfile.englishLocale;
      config.speechRecognitionLanguage=locale;
      config.outputFormat=SpeechSDK.OutputFormat.Detailed;
      config.setProperty(SpeechSDK.PropertyId.SpeechServiceConnection_InitialSilenceTimeoutMs,'8000');
      // Azure produit des segments courts, que l'application conserve dans une même prise.
      config.setProperty(SpeechSDK.PropertyId.Speech_SegmentationSilenceTimeoutMs,'500');
      if(!navigator.mediaDevices?.getUserMedia)throw new Error(language==='fr'?'Microphone indisponible. Ouvre la page sur localhost ou en HTTPS.':'Microphone unavailable. Use localhost or HTTPS.');
      const stream=await navigator.mediaDevices.getUserMedia({audio:{
        echoCancellation:true,noiseSuppression:speechProfile.noiseReduction,autoGainControl:true,channelCount:{ideal:1}
      }});
      if(run!==generation.current){stream.getTracks().forEach(track=>track.stop());return;}
      media.current=stream;
      try{stopMeter.current=monitorMicrophone(stream,level=>{if(run===generation.current)setMicLevel(level);});}catch{ /* La mesure est facultative ; la transcription reste disponible. */ }
      const mic=SpeechSDK.AudioConfig.fromStreamInput(stream);audio.current=mic;
      const rec= mode==='auto'
        ? SpeechSDK.SpeechRecognizer.FromConfig(config,SpeechSDK.AutoDetectSourceLanguageConfig.fromLanguages([speechProfile.frenchLocale,speechProfile.englishLocale]),mic)
        : new SpeechSDK.SpeechRecognizer(config,mic);
      recognizer.current=rec;
      const phraseList=SpeechSDK.PhraseListGrammar.fromRecognizer(rec);
      phraseList.addPhrases(vocabularyForLanguage(mode));
      // Comparer aux mêmes phrases : un biais plus fort peut favoriser des noms à tort.
      phraseList.setWeight(speechProfile.vocabularyWeight);
      const segments:SpeechSegment[]=[];
      const seen=new Set<string>();
      const baseText=text;
      let controller:ReturnType<typeof createTurnController>|null=null;
      let flushTimer:ReturnType<typeof setTimeout>|undefined;
      let finishing=false;
      const cleanup=()=>{controller?.dispose();if(flushTimer!==undefined)clearTimeout(flushTimer);};
      turnCleanup.current=cleanup;
      const finalize=()=>{
        if(run!==generation.current)return;
        if(!segments.length)setError(previous=>previous||t.empty);
        stop();
      };
      const finish=()=>{
        if(finishing||run!==generation.current)return;
        finishing=true;controller?.dispose();setState('finishing');
        // Attendre les derniers résultats finaux avant de fermer les pistes audio.
        flushTimer=setTimeout(()=>{
          if(run===generation.current){setError(language==='fr'?'Fin de transcription trop lente. Les segments déjà reçus sont conservés.':'Finalization timed out. Completed segments have been kept.');finalize();}
        },5000);
        rec.stopContinuousRecognitionAsync(finalize,()=>{
          if(run===generation.current){setError(language==='fr'?'La transcription a été interrompue ; les segments déjà reçus sont conservés.':'Transcription interrupted; completed segments have been kept.');finalize();}
        });
      };
      finishListening.current=finish;
      rec.recognizing=(_,event)=>{
        if(run!==generation.current)return;
        const preview=previewSpeechTurn(baseText,segments,event.result.text,language);

        setText(preview.text);
        if(event.result.text)controller?.activity();
      };
      rec.speechStartDetected=()=>{if(run===generation.current)controller?.activity();};
      rec.recognized=(_,event)=>{
        if(run!==generation.current)return;
        const result=event.result;
        if(result.reason===SpeechSDK.ResultReason.RecognizedSpeech&&result.text.trim()&&!seen.has(result.resultId)){
          seen.add(result.resultId);
          let resultLanguage=language;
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
        }
      };
      rec.canceled=(_,event)=>{
        if(run!==generation.current||finishing)return;
        setError(language==='fr'?`Azure a interrompu l’écoute (code ${event.errorCode}). Les segments reçus sont conservés.`:`Azure stopped listening (code ${event.errorCode}). Completed segments have been kept.`);
        finalize();
      };
      rec.sessionStopped=()=>{if(run===generation.current&&!finishing)finalize();};
      rec.startContinuousRecognitionAsync(()=>{
        if(run!==generation.current||finishing)return;
        setState('listening');
        controller=createTurnController({silenceMs:speechProfile.pauseMs,onFinish:finish});
      },()=>{if(run===generation.current){setError(language==='fr'?'Impossible de démarrer le microphone. Vérifie ses autorisations et la connexion Azure.':'Could not start listening. Check microphone permissions and Azure.');stop();}});
    }catch(cause){if(run===generation.current){
      const name=cause instanceof Error?cause.name:'';
      const specific:Record<string,string>=language==='fr'?{
        NotAllowedError:'Accès au microphone refusé. Autorise-le dans les paramètres du navigateur.',
        NotFoundError:'Aucun microphone détecté. Branche un microphone puis réessaie.',
        NotReadableError:'Microphone indisponible ou utilisé par une autre application.',
        OverconstrainedError:'Le microphone sélectionné n’est plus disponible. Choisis le microphone par défaut.'
      }:{NotAllowedError:'Microphone permission denied. Allow it in your browser settings.',NotFoundError:'No microphone found.',NotReadableError:'Microphone unavailable or busy.',OverconstrainedError:'Selected microphone unavailable. Choose the default microphone.'};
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
  function changeText(value:string){setText(value);setSpeechConfidence(null);source.current='keyboard';}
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
    if(!text.trim()||busy)return;
    window.dispatchEvent(new CustomEvent('innova:voice-stop'));
    const message:CommunicationMessage={text:text.trim(),language,inputMethod:source.current,timestamp:new Date().toISOString()};
    try{
      if(onMessage)onMessage(message);
      else window.dispatchEvent(new CustomEvent<CommunicationMessage>('innova:message',{detail:message}));
    }catch{
      setError(language==='fr'?'Impossible de transmettre la question. Réessayez.':'Could not send the question. Please try again.');return;
    }
    setText('');setError('');setSpeechConfidence(null);selection.current={start:0,end:0};source.current='keyboard';
  }
  const rows=['1234567890','qwertyuiop','asdfghjkl','zxcvbnm',...(language==='fr'?['éèêàâçùîô']:[]),".,?!'-"];
  const lowConfidence=speechConfidence!==null&&speechConfidence.percent!==null&&speechConfidence.percent<75;
  return <section className="innova-communication" lang={language} aria-label={t.title}>
    <div className="ic-titlebar">
      <h2>{t.title}</h2>
      <select aria-label={t.language} value={mode} disabled={busy} onChange={event=>{const value=event.target.value as typeof mode;setMode(value);if(value!=='auto')setLanguage(value);}}>
        <option value="auto">{t.auto}</option><option value="fr">Français</option><option value="en">English</option>
      </select>
    </div>
    <textarea ref={input} rows={3} value={text} placeholder={t.placeholder} aria-label={t.placeholder} aria-busy={busy} readOnly={busy} spellCheck={false} onSelect={remember} onChange={event=>{changeText(event.target.value);selection.current={start:event.target.selectionStart,end:event.target.selectionEnd};}}/>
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
      <button type="button" className="ic-primary" disabled={state==='finishing'} onClick={busy?finishOrCancel:start}>{busy?<svg className="ic-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/></svg>:<svg className="ic-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M8 22h8"/></svg>}{busy?t.stop:t.mic}</button>
      <button type="button" className="ic-primary" disabled={busy} aria-expanded={keyboard} onClick={()=>setKeyboard(!keyboard)}><svg className="ic-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 9h.01M10 9h.01M14 9h.01M18 9h.01M6 12h.01M10 12h.01M14 12h.01M18 12h.01M7 16h10"/></svg>{t.keyboard}</button>
      <button type="button" className="ic-clear" disabled={busy||!text} aria-label={t.clear} title={t.clear} onClick={()=>{changeText('');selection.current={start:0,end:0};}}><svg className="ic-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/></svg></button>
      <button type="button" className="ic-send" disabled={busy||!text.trim()} onClick={send}>{t.send}</button>
    </div>
    {error&&<p className="ic-error" role="alert">{error}</p>}
    <ResponseVoice response={response} language={language} listening={busy}/>
    {keyboard&&<div ref={panel} className="ic-keyboard" style={{left:position.x,top:position.y}} aria-label={t.keyboard}>
      <div className="ic-keyboard-heading"><div className="ic-handle" onPointerDown={event=>{event.currentTarget.setPointerCapture(event.pointerId);drag.current={id:event.pointerId,x:event.clientX,y:event.clientY,left:position.x,top:position.y};}} onPointerMove={event=>{const d=drag.current;if(!d||d.id!==event.pointerId)return;const r=panel.current!.getBoundingClientRect();setPosition({x:Math.min(Math.max(0,d.left+event.clientX-d.x),Math.max(0,window.innerWidth-r.width)),y:Math.min(Math.max(0,d.top+event.clientY-d.y),Math.max(0,window.innerHeight-r.height))});}} onPointerUp={()=>drag.current=null} onPointerCancel={()=>drag.current=null}>⠿ {t.drag}</div><button type="button" onClick={centre}>{t.position}</button><button type="button" onClick={()=>setKeyboard(false)}>{t.hide} ×</button></div>
      <div className="ic-keys">{rows.map((row,index)=><div className="ic-key-row" key={index}>{[...row].map(letter=><button type="button" disabled={busy} key={letter} onPointerDown={event=>event.preventDefault()} onClick={()=>key(letter)}>{shift?letter.toUpperCase():letter}</button>)}</div>)}<div className="ic-key-row"><button type="button" disabled={busy} aria-pressed={shift} onClick={()=>setShift(!shift)}>⇧</button><button type="button" className="ic-space" disabled={busy} onPointerDown={event=>event.preventDefault()} onClick={()=>key(' ')}>{t.space}</button><button type="button" disabled={busy} aria-label={language==='fr'?'Supprimer un caractère':'Backspace'} onPointerDown={event=>event.preventDefault()} onClick={()=>key('⌫')}>⌫</button><button type="button" disabled={busy||!text.trim()} onClick={send}>{t.send}</button></div></div>
    </div>}
  </section>;
}
