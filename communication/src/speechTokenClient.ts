type SpeechToken={token:string;region:string;expiresAt:number};
export function createSpeechTokenClient({fetcher=fetch,now=Date.now}:{fetcher?:typeof fetch;now?:()=>number}={}){
  let cached:SpeechToken|null=null;
  let pending:Promise<SpeechToken>|null=null;
  return {
    get(){
      if(cached&&cached.expiresAt-now()>10000)return Promise.resolve(cached);
      if(!pending)pending=(async()=>{
        const response=await fetcher('/api/speech-token',{method:'POST',signal:AbortSignal.timeout(15000)});
        const data=await response.json();
        if(!response.ok)throw new Error(typeof data?.error==='string'?data.error:'Speech connection failed');
        if(typeof data?.token!=='string'||!data.token||typeof data.region!=='string'||!/^[a-z0-9-]+$/.test(data.region))throw new Error('Invalid speech token');
        // Utiliser l'expiration du serveur : son jeton peut être déjà en cache.
        const expiresAt=typeof data.expiresAt==='number'&&Number.isFinite(data.expiresAt)?Math.min(data.expiresAt,now()+8*60*1000):now()+30000;
        cached={token:data.token,region:data.region,expiresAt};return cached;
      })().finally(()=>{pending=null;});
      return pending;
    },
    invalidate(){cached=null;}
  };
}
