import http from 'node:http';
import { createTokenProvider, describeTokenError } from './speech-token.mjs';
// Serveur de développement local : ne pas exposer directement sur Internet.
const region = process.env.AZURE_SPEECH_REGION || '';
const key = process.env.AZURE_SPEECH_KEY || '';
const getToken=createTokenProvider({key,region});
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
    const token=await getToken();
    res.end(JSON.stringify({token, region,expiresAt:getToken.validUntil()}));
  } catch(error) {
    const message=describeTokenError(error);
    console.error(message);
    res.writeHead(502); res.end(JSON.stringify({error:message}));
  }
}).listen(3001,'127.0.0.1',()=>console.log('Serveur vocal : http://127.0.0.1:3001'));
