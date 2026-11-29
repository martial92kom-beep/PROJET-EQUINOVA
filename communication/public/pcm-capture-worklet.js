// AudioWorklet : acquisition hors du fil de l'interface, PCM 16 bits little-endian.
// AudioContext fournit déjà un signal rééchantillonné à 16 kHz par le navigateur.
class InnovaPcmCapture extends AudioWorkletProcessor {
  constructor(){
    super();
    this.active=true;this.count=0;this.energy=0;this.peak=0;
    this.buffer=new ArrayBuffer(640);this.view=new DataView(this.buffer);
    this.port.onmessage=event=>{
      if(event.data?.type!=='stop'||!this.active)return;
      this.active=false;this.flush();this.port.postMessage({type:'stopped'});
    };
  }
  flush(){
    if(!this.count)return;
    const buffer=this.count===320?this.buffer:this.buffer.slice(0,this.count*2);
    const dbfs=Math.max(-100,20*Math.log10(Math.sqrt(this.energy/this.count)||1e-5));
    this.port.postMessage({type:'pcm',buffer,level:{dbfs,peak:this.peak}},[buffer]);
    this.buffer=new ArrayBuffer(640);this.view=new DataView(this.buffer);
    this.count=0;this.energy=0;this.peak=0;
  }
  process(inputs,outputs){
    for(const channel of outputs[0]||[])channel.fill(0);
    if(!this.active)return false;
    const channels=inputs[0];
    if(!channels?.length)return true;
    for(let frame=0;frame<channels[0].length;frame++){
      let sample=0;
      for(const channel of channels)sample+=channel[frame]||0;
      sample=Math.max(-1,Math.min(1,sample/channels.length));
      this.view.setInt16(this.count*2,Math.round(sample*(sample<0?32768:32767)),true);
      this.energy+=sample*sample;this.peak=Math.max(this.peak,Math.abs(sample));
      if(++this.count===320)this.flush();
    }
    return true;
  }
}
registerProcessor('innova-pcm-capture',InnovaPcmCapture);
