import {campusBuildings} from './speechVocabulary.ts';
export type WordCue={seconds:number;end:number};
const codes=new Set(campusBuildings.flatMap(b=>b.codes).filter(c=>/^[A-Z]{3}$/.test(c)));
// Keep the original display offsets even when speech omits Markdown and spells codes.
export function replyProjection(original:string){
  let chars:{char:string;end:number}[]=[];
  for(let i=0;i<original.length;i++)chars.push({char:original[i],end:i+1});
  const replace=(pattern:RegExp,fn:(match:RegExpExecArray,part:typeof chars)=>typeof chars)=>{
    const text=chars.map(c=>c.char).join('');let cursor=0;const next:typeof chars=[];
    for(const match of text.matchAll(pattern)){
      next.push(...chars.slice(cursor,match.index));
      next.push(...fn(match,chars.slice(match.index,match.index!+match[0].length)));
      cursor=match.index!+match[0].length;
    }
    next.push(...chars.slice(cursor));chars=next;
  };
  const blank=(_m:RegExpExecArray,p:typeof chars)=>[{char:' ',end:p.at(-1)?.end||0}];
  replace(/```[\s\S]*?```/g,blank);
  replace(/!\[[^\]]*\]\([^)]*\)/g,blank);
  replace(/\[([^\]]+)\]\([^)]*\)/g,(m,p)=>p.slice(1,1+m[1].length));
  replace(/https?:\/\/\S+/g,blank);
  replace(/^\s{0,3}(?:#{1,6}|[-*+]|\d+[.)])\s+/gm,()=>[]);
  replace(/[*_`]/g,()=>[]);
  replace(/\b[A-Z]{3}\b/g,(m,p)=>codes.has(m[0])?p.flatMap((c,i)=>i?[{char:' ',end:p[i-1].end},c]:[c]):p);
  replace(/\s+/g,(_m,p)=>[{char:' ',end:p.at(-1)!.end}]);
  while(chars[0]?.char===' ')chars.shift();while(chars.at(-1)?.char===' ')chars.pop();
  return {text:chars.map(c=>c.char).join(''),ends:chars.map(c=>c.end)};
}
export function visibleReplyEnd(cues:WordCue[],seconds:number){
  let end=0;for(const cue of cues){if(cue.seconds>seconds)break;end=Math.max(end,cue.end);}return end;
}
