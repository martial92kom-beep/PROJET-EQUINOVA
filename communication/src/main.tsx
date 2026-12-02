import React,{useEffect,useState,useSyncExternalStore} from 'react';
import {createRoot} from 'react-dom/client';
import {CommunicationPanel,type CommunicationMessage} from './CommunicationPanel';
import {createAssistantClient,type AssistantError} from './assistantApi';
import './page.css';

if(new URLSearchParams(window.location.search).get('embedded')==='1')document.documentElement.setAttribute('data-communication-embedded','true');

const errors:Record<'fr'|'en',Record<AssistantError,string>>={
  fr:{connection:'Impossible de joindre le service de réponses. Vérifiez que le serveur IA est démarré.',timeout:'La réponse prend trop de temps. Réessayez.',server:'Le service IA n’a pas pu répondre. Vérifiez son terminal puis réessayez.',invalid:'Le service IA a renvoyé une réponse vide ou illisible. Réessayez.'},
  en:{connection:'Could not reach the answer service. Check that the AI server is running.',timeout:'The answer is taking too long. Please retry.',server:'The AI service could not answer. Check its terminal and retry.',invalid:'The AI service returned an empty or unreadable answer. Please retry.'}
};

function CommunicationApp(){
  const [client]=useState(()=>createAssistantClient());
  const result=useSyncExternalStore(client.subscribe,client.getSnapshot,client.getSnapshot);
  useEffect(()=>()=>client.dispose(),[client]);
  function send(message:CommunicationMessage){
    // Conserver le pont existant vers l’iframe et l’historique de l’équipe.
    window.dispatchEvent(new CustomEvent<CommunicationMessage>('innova:message',{detail:message}));
    void client.submit(message);
  }
  return <CommunicationPanel
    onMessage={send}
    response={result.reply}
    responsePending={result.status==='loading'}
    responseError={result.error?errors[result.language][result.error]:''}
    onRetryResponse={()=>{void client.retry();}}
  />;
}

createRoot(document.getElementById('root')!).render(<CommunicationApp/>);
