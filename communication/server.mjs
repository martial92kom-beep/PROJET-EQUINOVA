import http from 'node:http';
// Serveur de développement local : ne pas exposer directement sur Internet.
const region = process.env.AZURE_SPEECH_REGION || '';
const key = process.env.AZURE_SPEECH_KEY || '';
http.createServer(async (req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  if (req.url !== '/api/speech-token' || req.method !== 'POST') {
    res.writeHead(404); return res.end(JSON.stringify({error:'Route introuvable.'}));
  }
  if (!key || !/^[a-z0-9-]+$/.test(region)) {
    res.writeHead(503); return res.end(JSON.stringify({error:'Configure AZURE_SPEECH_KEY et AZURE_SPEECH_REGION dans .env, puis redémarre npm run dev.'}));
  }
  try {
    const response = await fetch(`https://${region}.api.cognitive.microsoft.com/sts/v1.0/issueToken`, {
      method:'POST', headers:{'Ocp-Apim-Subscription-Key':key}, signal:AbortSignal.timeout(12000)
    });
    if (!response.ok) {
      console.error("Erreur Azure HTTP :", response.status);
      throw new Error("token");
    };
    res.end(JSON.stringify({token:await response.text(), region}));
} catch (erreur) {
    console.error("Connexion Azure :", erreur.name);
    console.error("Cause :", erreur.cause?.code || erreur.code || erreur.message);
    res.writeHead(502); res.end(JSON.stringify({error:'Connexion Azure impossible. Vérifie la clé, la région et Internet.'}));
  }
}).listen(3001,'127.0.0.1',()=>console.log('Serveur vocal : http://127.0.0.1:3001'));
