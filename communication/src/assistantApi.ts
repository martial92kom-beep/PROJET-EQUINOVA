import type {AssistantReply,ReplyLanguage} from './responseSpeech.ts';

export type AssistantQuestion={text:string;language:ReplyLanguage};
export type AssistantError='connection'|'timeout'|'server'|'invalid';
export type AssistantSnapshot={status:'idle'|'loading'|'error';reply:AssistantReply|null;error:AssistantError|null;language:ReplyLanguage};

// Contrat de IA-Traitement/api.py : POST /ask {text, language}
// retourne {status: 'success', answer, sources}. La conversion reste ici,
// dans Communication, sans modifier le moteur ni son API.
export function readApiAnswer(value:unknown,language:ReplyLanguage):AssistantReply|null{
  if(!value||typeof value!=='object')return null;
  const data=value as Record<string,unknown>;
  if(data.status!=='success'||typeof data.answer!=='string'||!data.answer.trim())return null;
  return {text:data.answer,language};
}

export function createAssistantClient({fetcher=fetch,endpoint='/api/ask',timeoutMs=45000}:{fetcher?:typeof fetch;endpoint?:string;timeoutMs?:number}={}){
  let snapshot:AssistantSnapshot={status:'idle',reply:null,error:null,language:'fr'};
  let generation=0;
  let pending:AbortController|null=null;
  let lastQuestion:AssistantQuestion|null=null;
  const subscribers=new Set<()=>void>();
  const update=(next:AssistantSnapshot)=>{snapshot=next;subscribers.forEach(listener=>listener());};

  async function submit(question:AssistantQuestion):Promise<boolean>{
    if(!question.text.trim())return false;
    const run=++generation;
    pending?.abort();
    const controller=new AbortController();
    pending=controller;
    lastQuestion={text:question.text.trim(),language:question.language};
    const sent=lastQuestion;
    let timedOut=false;
    const timer=setTimeout(()=>{timedOut=true;controller.abort();},timeoutMs);
    update({status:'loading',reply:null,error:null,language:sent.language});
    try{
      const response=await fetcher(endpoint,{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify(sent),signal:controller.signal
      });
      if(run!==generation)return false;
      if(!response.ok){update({status:'error',reply:null,error:'server',language:sent.language});return false;}
      let data:unknown;
      try{data=await response.json();}
      catch{if(run===generation)update({status:'error',reply:null,error:'invalid',language:sent.language});return false;}
      if(run!==generation)return false;
      const reply=readApiAnswer(data,sent.language);
      if(!reply){update({status:'error',reply:null,error:'invalid',language:sent.language});return false;}
      update({status:'idle',reply:{...reply,id:`answer-${run}`},error:null,language:sent.language});
      return true;
    }catch{
      if(run!==generation)return false;
      update({status:'error',reply:null,error:timedOut?'timeout':'connection',language:sent.language});
      return false;
    }finally{
      clearTimeout(timer);
      if(run===generation)pending=null;
    }
  }

  function cancel(){
    generation++;pending?.abort();pending=null;lastQuestion=null;
    update({status:'idle',reply:null,error:null,language:snapshot.language});
  }
  return {
    submit,retry:()=>lastQuestion?submit(lastQuestion):Promise.resolve(false),cancel,
    getSnapshot:()=>snapshot,
    subscribe:(listener:()=>void)=>{subscribers.add(listener);return()=>{subscribers.delete(listener);};},
    dispose:()=>{cancel();subscribers.clear();}
  };
}
