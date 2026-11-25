import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import {ResponseVoice} from './ResponseVoice';
import type {AssistantReply,ReplyLanguage} from './responseSpeech';
import {getSelectedVoiceCharacter,selectVoiceCharacter,voiceCharacters,type VoiceCharacterId} from './replyVoiceCharacter';
import './style.css';
import './page.css';

function VoiceDemo(){
  const samples={fr:'Salut ! Bienvenue chez les Gee-Gees. Pose-moi ta question, je suis là pour t’aider.',en:'Hi! Welcome to the Gee-Gees. Ask me a question. I am here to help.'};
  const [text,setText]=useState(samples.fr);
  const [language,setLanguage]=useState<ReplyLanguage>('fr');
  const [response,setResponse]=useState<AssistantReply|null>(null);
  const [count,setCount]=useState(0);
  const [character,setCharacter]=useState(getSelectedVoiceCharacter);
  return <main className="innova-communication">
    <div className="ic-titlebar"><h2>La voix de votre mascotte</h2><select aria-label="Langue de la réponse" value={language} onChange={event=>{const next=event.target.value as ReplyLanguage;setLanguage(next);if(Object.values(samples).includes(text))setText(samples[next]);}}><option value="fr">Français</option><option value="en">English</option></select></div>
    <label className="ic-voice-choice">Voix de la mascotte<select aria-label="Voix de la mascotte" value={character} onChange={event=>{const next=event.target.value as VoiceCharacterId;selectVoiceCharacter(next);setCharacter(next);}}>{voiceCharacters.map(choice=><option key={choice.id} value={choice.id}>{choice.label}</option>)}</select></label>
    <p className="ic-demo-help">Choisissez une voix, puis écoutez-la en français ou en anglais. Vous pouvez aussi saisir votre propre texte.</p>
    <textarea aria-label="Texte de la réponse" value={text} onChange={event=>setText(event.target.value)}/>
    <div className="ic-actions ic-demo-actions"><button type="button" className="ic-primary" disabled={!text.trim()} onClick={()=>{setCount(count+1);setResponse({id:String(count+1),text,language});}}>Afficher et lire</button><a href="/">Retour au prototype</a></div>
    <ResponseVoice response={response}/>
  </main>;
}
createRoot(document.getElementById('root')!).render(<VoiceDemo/>);
