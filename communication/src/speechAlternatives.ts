export type SpeechAlternative = {text:string; percent:number|null};
export function readSpeechAlternatives(json:string):SpeechAlternative[] {
  try {
    const parsed=JSON.parse(json);
    if(!Array.isArray(parsed?.NBest))return [];
    const choices:SpeechAlternative[]=[];
    for(const candidate of parsed.NBest){
      const text=typeof candidate?.Display==='string'?candidate.Display.trim():'';
      if(!text||choices.some(choice=>choice.text===text))continue;
      const score=candidate.Confidence;
      choices.push({text,percent:typeof score==='number'&&Number.isFinite(score)&&score>=0&&score<=1?Math.round(score*100):null});
      if(choices.length===4)break;
    }
    return choices;
  }catch{return [];}
}
