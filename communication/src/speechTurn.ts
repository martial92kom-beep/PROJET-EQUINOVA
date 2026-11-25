import {formatTranscript} from './formatTranscript.ts';
import {canonicalizeBuildingNames} from './buildingSuggestions.ts';
import type {SpeechAlternative} from './speechAlternatives.ts';

export type SpeechSegment={id:string;text:string;language:'fr'|'en';percent:number|null;alternatives:SpeechAlternative[]};
export function previewSpeechTurn(baseText:string,segments:SpeechSegment[],interim:string,fallbackLanguage:'fr'|'en'){
  const language=segments.at(-1)?.language||fallbackLanguage;
  const partial=formatTranscript(interim,language,{provisional:true});
  const committed=summarizeSpeechTurn(segments)?.formatted||'';
  return {partial,text:[baseText,committed,partial].filter(Boolean).join(' '),committedText:[baseText,committed].filter(Boolean).join(' ')};
}
export function summarizeSpeechTurn(segments:SpeechSegment[]){
  if(!segments.length)return null;
  const raw=segments.map(segment=>segment.text).join(' ');
  let formatted='';
  for(const segment of segments){
    let next=formatTranscript(segment.text,segment.language,{evidence:segment.alternatives.map(alternative=>alternative.text)});
    // Une frontière Azure après le verbe ne doit pas transformer le complément
    // suivant en une autre phrase (« Où se trouve. Le pavillon… »).
    if(/(?:\b(?:où|ou)\s+(?:se\s+trouve(?:nt)?|est|sont)|\bwhere\s+(?:is|are))\s*[.?!]\s*$/iu.test(formatted)
      && !/^(?:où|comment|pourquoi|quand|where|how|why|when)\b/iu.test(next)){
      formatted=formatted.replace(/[.?!]\s*$/u,'').trimEnd();
      next=next.replace(/^(Le|La|Les|The)(?=\s)/u,word=>word.toLowerCase());
    }
    formatted=[formatted,next].filter(Boolean).join(' ');
  }
  formatted=formatTranscript(canonicalizeBuildingNames(formatted,segments[segments.length-1].language),segments[segments.length-1].language);
  // On ne transforme pas la confiance d'un segment en confiance de toute la prise.
  const alternatives:SpeechAlternative[]=[];
  for(let i=0;i<segments.length;i++)for(const candidate of segments[i].alternatives){
    if(candidate.text===segments[i].text)continue;
    const text=segments.map((segment,j)=>i===j?candidate.text:segment.text).join(' ');
    if(!alternatives.some(previous=>previous.text===text))alternatives.push({text,percent:segments.length===1?candidate.percent:null});
  }
  return {text:raw,formatted,language:segments[segments.length-1].language,percent:segments.length===1?segments[0].percent:null,alternatives:alternatives.slice(0,6),segmentCount:segments.length};
}

export type FinishReason='silence'|'initial-silence'|'limit'|'manual';
type Timer=ReturnType<typeof setTimeout>;
// Un cycle indépendant par prise. Les événements tardifs ne rouvrent pas le micro.
export function createTurnController({onFinish,silenceMs,initialMs=8000,maximumMs=45000,schedule=(fn:()=>void,ms:number)=>setTimeout(fn,ms),unschedule=(timer:Timer)=>clearTimeout(timer)}:{
  onFinish:(reason:FinishReason)=>void;silenceMs:number;initialMs?:number;maximumMs?:number;
  schedule?:(fn:()=>void,ms:number)=>Timer;unschedule?:(timer:Timer)=>void;
}){
  let ended=false;
  let initial:Timer|undefined,silence:Timer|undefined,maximum:Timer|undefined;
  const clear=()=>{for(const timer of [initial,silence,maximum])if(timer!==undefined)unschedule(timer);initial=silence=maximum=undefined;};
  const finish=(reason:FinishReason)=>{if(ended)return;ended=true;clear();onFinish(reason);};
  initial=schedule(()=>finish('initial-silence'),initialMs);
  maximum=schedule(()=>finish('limit'),maximumMs);
  return {
    activity(){if(ended)return;if(initial!==undefined)unschedule(initial);if(silence!==undefined)unschedule(silence);initial=silence=undefined;},
    recognized(){if(ended)return;this.activity();silence=schedule(()=>finish('silence'),silenceMs);},
    finish(){finish('manual');},
    dispose(){ended=true;clear();},
  };
}
