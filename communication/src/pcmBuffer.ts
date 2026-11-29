export type PcmSink={write:(chunk:ArrayBuffer)=>void;close:()=>void};

// File FIFO : conserver le début de la phrase pendant l'ouverture d'Azure.
// Aucun fichier audio ni stockage persistant ; au plus 20 secondes avant connexion.
export function createPcmBuffer(maximumBytes=16000*2*20){
  let queue:ArrayBuffer[]=[];
  let bytes=0;
  let sink:PcmSink|null=null;
  let ended=false,disposed=false,draining=false,sinkClosed=false;
  function drain(){
    if(!sink||draining||disposed)return;
    draining=true;
    try{
      while(queue.length){const chunk=queue.shift()!;bytes-=chunk.byteLength;sink.write(chunk);}
      if(ended&&!sinkClosed){sinkClosed=true;sink.close();}
    }finally{draining=false;}
  }
  return {
    write(chunk:ArrayBuffer){
      if(ended||disposed||!chunk.byteLength)return;
      if(chunk.byteLength%2)throw new Error('Invalid PCM frame');
      if(bytes+chunk.byteLength>maximumBytes)throw new Error('Speech connection took too long');
      queue.push(chunk);bytes+=chunk.byteLength;drain();
    },
    attach(next:PcmSink){
      if(disposed){next.close();return;}
      if(sink)throw new Error('Audio already connected');
      sink=next;drain();
    },
    end(){if(disposed)return;ended=true;drain();},
    dispose(){
      if(disposed)return;
      disposed=true;queue=[];bytes=0;
      if(sink&&!sinkClosed){sinkClosed=true;sink.close();}
      sink=null;
    },
    get queuedBytes(){return bytes;}
  };
}
