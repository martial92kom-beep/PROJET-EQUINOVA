export type MicrophoneLevel={dbfs:number;peak:number};
export function measureLevel(samples:Float32Array):MicrophoneLevel{
  if(!samples.length)return {dbfs:-100,peak:0};
  let energy=0,peak=0;
  for(const value of samples){energy+=value*value;peak=Math.max(peak,Math.abs(value));}
  return {dbfs:Math.max(-100,20*Math.log10(Math.sqrt(energy/samples.length)||1e-5)),peak};
}

// Mesure le niveau numérique, sans enregistrer ni diffuser le son dans les haut-parleurs.
// Ce niveau n'est ni un niveau sonore en dB SPL ni une mesure du rapport voix/bruit.
export function monitorMicrophone(stream:MediaStream,onLevel:(level:MicrophoneLevel)=>void):()=>void{
  const context=new AudioContext();
  const source=context.createMediaStreamSource(stream);
  const analyser=context.createAnalyser();analyser.fftSize=2048;
  source.connect(analyser);
  const samples=new Float32Array(analyser.fftSize);
  void context.resume().catch(()=>{});
  const timer=window.setInterval(()=>{if(context.state==='running'){analyser.getFloatTimeDomainData(samples);onLevel(measureLevel(samples));}},120);
  return ()=>{clearInterval(timer);source.disconnect();analyser.disconnect();void context.close().catch(()=>{});};
}
