import type {MicrophoneLevel} from './microphoneLevel';

export type MicrophoneCapture={ready:Promise<void>;finish:()=>Promise<void>;cancel:()=>void};
export type PreparedMicrophone={context:AudioContext;ready:Promise<void>;dispose:()=>void};
// Préparer le traitement audio n'ouvre pas le microphone et ne capture aucun son.
export function prepareMicrophoneCapture():PreparedMicrophone{
  const context=new AudioContext({sampleRate:16000,latencyHint:'interactive'});
  if(!context.audioWorklet||context.sampleRate!==16000){void context.close().catch(()=>{});throw new DOMException('AudioWorklet 16 kHz unavailable','NotSupportedError');}
  const ready=context.audioWorklet.addModule(new URL('./pcm-capture-worklet.js',document.baseURI));
  return {context,ready,dispose:()=>{if(context.state!=='closed')void context.close().catch(()=>{});}};
}
export function captureMicrophone({onData,onFirstFrame,onLevel,onError,noiseReduction=true,prepared}:{
  onData:(chunk:ArrayBuffer)=>void;onFirstFrame:()=>void;
  onLevel:(level:MicrophoneLevel)=>void;onError:(error:unknown)=>void;noiseReduction?:boolean;prepared?:PreparedMicrophone;
}):MicrophoneCapture{
  let context:AudioContext|undefined,stream:MediaStream|undefined;
  let source:MediaStreamAudioSourceNode|undefined,node:AudioWorkletNode|undefined;
  let closed=false,first=true,lastLevel=0;
  let finishPromise:Promise<void>|null=null,finishResolve:(()=>void)|undefined;
  let finishTimer:ReturnType<typeof setTimeout>|undefined;
  function cancel(){
    if(closed)return;closed=true;
    if(finishTimer!==undefined)clearTimeout(finishTimer);
    if(node){node.port.onmessage=null;node.port.close();node.disconnect();}
    source?.disconnect();stream?.getTracks().forEach(track=>track.stop());
    if(!prepared&&context&&context.state!=='closed')void context.close().catch(()=>{});
    finishResolve?.();
  }
  const ready=(async()=>{
    try{
      if(!navigator.mediaDevices?.getUserMedia)throw new Error('Microphone requires localhost or HTTPS');
      // Ces opérations partent dans le clic, avant toute attente d'un jeton réseau.
      const processing=prepared||prepareMicrophoneCapture();
      context=processing.context;
      const resumed=context.resume();
      const module=processing.ready;
      const microphone=navigator.mediaDevices.getUserMedia({audio:{
        echoCancellation:true,noiseSuppression:noiseReduction,autoGainControl:true,
        channelCount:{ideal:1}
      }}).then(result=>{
        if(closed){result.getTracks().forEach(track=>track.stop());throw new DOMException('Cancelled','AbortError');}
        stream=result;return result;
      });
      const results=await Promise.all([microphone,resumed,module]);
      if(closed)throw new DOMException('Cancelled','AbortError');
      source=context.createMediaStreamSource(results[0]);
      node=new AudioWorkletNode(context,'innova-pcm-capture',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[1]});
      node.port.onmessage=event=>{
        if(closed)return;
        if(event.data?.type==='stopped'){cancel();return;}
        if(event.data?.type!=='pcm'||!(event.data.buffer instanceof ArrayBuffer))return;
        try{
          onData(event.data.buffer);
          if(first){first=false;onFirstFrame();}
          if(performance.now()-lastLevel>=120){lastLevel=performance.now();onLevel(event.data.level);}
        }catch(error){cancel();onError(error);}
      };
      node.onprocessorerror=()=>{cancel();onError(new Error('Audio processor stopped'));};
      source.connect(node);node.connect(context.destination);
    }catch(error){cancel();throw error;}
  })();
  return {
    ready,cancel,
    finish(){
      if(finishPromise)return finishPromise;
      if(closed)return Promise.resolve();
      finishPromise=new Promise(resolve=>{finishResolve=resolve;});
      if(node){
        // L'acquittement garantit l'envoi des dernières <20 ms avant la fin du flux.
        finishTimer=setTimeout(cancel,250);
        node.port.postMessage({type:'stop'});
      }else cancel();
      return finishPromise;
    }
  };
}
