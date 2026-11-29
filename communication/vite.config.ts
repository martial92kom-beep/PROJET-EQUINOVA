import {defineConfig,loadEnv} from 'vite';

export default defineConfig(({mode})=>{
  const env=loadEnv(mode,'.','INNOVA_');
  return {
    server:{proxy:{
      '/api/ask':{
        target:env.INNOVA_AI_ORIGIN||'http://127.0.0.1:8000',
        changeOrigin:true,
        rewrite:()=>'/ask',
        proxyTimeout:50000
      },
      '/api':'http://127.0.0.1:3001'
    }},
    build:{rollupOptions:{input:{main:'index.html',voice:'test-voix.html'}}}
  };
});
