import https from 'node:https';

// Le test de connexion sur ce PC réussit en TLS 1.2, tandis que la
// négociation par défaut subit ECONNRESET. Les certificats restent vérifiés.
export function requestAzureToken(url, options) {
  return new Promise((resolve,reject)=>{
    const req=https.request(url,{
      method:options.method,
      headers:{...options.headers,'Content-Length':'0'},
      signal:options.signal,
      minVersion:'TLSv1.2',maxVersion:'TLSv1.2'
    },res=>{
      const chunks=[];
      res.on('data',chunk=>chunks.push(chunk));
      res.on('error',reject);
      res.on('end',()=>{
        try {
          const status=res.statusCode||502;
          const body=[204,205,304].includes(status)?null:Buffer.concat(chunks);
          resolve(new Response(body,{status}));
        } catch(error) {reject(error);}
      });
    });
    req.on('error',reject);
    req.end();
  });
}

export function createTokenProvider({key, region, request=requestAzureToken, now=Date.now, pause=ms=>new Promise(resolve=>setTimeout(resolve,ms))}) {
  let cached=null;
  let pending=null;
  async function obtain() {
    for(let attempt=0;attempt<2;attempt++) {
      // Conserver une marge sur la durée de validité du jeton Azure.
      const started=now();
      try {
        const response=await request(`https://${region}.api.cognitive.microsoft.com/sts/v1.0/issueToken`,{
          method:'POST',headers:{'Ocp-Apim-Subscription-Key':key},signal:AbortSignal.timeout(5000)
        });
        if(!response.ok) {
          const error=new Error('Azure HTTP');
          error.status=response.status;
          error.code=`AZURE_HTTP_${response.status}`;
          await response.body?.cancel();
          throw error;
        }
        const token=await response.text();
        if(!token.trim()) { const error=new Error('Empty token');error.code='AZURE_EMPTY_TOKEN';throw error; }
        cached={token,until:started+8*60*1000};
        return token;
      } catch(error) {
        const retryable=!error.status||error.status===429||error.status>=500;
        if(attempt===0&&retryable) {await pause(300);continue;}
        throw error;
      }
    }
  }
  async function getToken() {
    if(cached&&now()<cached.until)return cached.token;
    if(!pending)pending=obtain().finally(()=>{pending=null;});
    return pending;
  }
  getToken.validUntil=()=>cached?.until||0;
  return getToken;
}

export function describeTokenError(error) {
  if(error.status===401||error.status===403)return `Azure refuse l’accès (HTTP ${error.status}). Vérifie la clé et la région de la même ressource, puis redémarre le serveur.`;
  if(error.status===429)return 'Azure limite temporairement les demandes (HTTP 429). Patiente avant de réessayer.';
  if(error.status)return `Azure a répondu HTTP ${error.status}. Réessaie ; si cela persiste, relève ce code.`;
  const candidate=error.cause?.code||error.code||error.name;
  const code=typeof candidate==='string'&&/^[A-Za-z0-9_]+$/.test(candidate)?candidate:'NETWORK_ERROR';
  return `Connexion réseau à Azure interrompue (${code}), malgré une nouvelle tentative. Vérifie le réseau et réessaie.`;
}
