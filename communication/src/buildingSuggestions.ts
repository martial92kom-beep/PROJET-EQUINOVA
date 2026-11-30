import {buildingLexicon,normalizeBuildingKey,type BuildingVariant} from './speechVocabulary.ts';

export type BuildingSuggestion={label:string;replacement:string};
type Token={text:string;start:number;end:number};
const tokensOf=(text:string):Token[]=>[...text.matchAll(/[\p{L}\p{N}]+(?:['’][\p{L}]+)*/gu)].map(match=>({text:match[0],start:match.index!,end:match.index!+match[0].length}));
const frenchFindingIntroduction=/\b(?:où|ou)\s+(?:(?:est-ce\s+que\s+)?(?:(?:je|tu)\s+(?:peux|pourrais)|(?:on|il|elle)\s+(?:peut|pourrait)|nous\s+(?:pouvons|pourrions)|vous\s+(?:pouvez|pourriez)|(?:ils|elles)\s+(?:peuvent|pourraient))|est-ce\s+qu['’]on\s+peut|puis-je|peut-on|pouvons-nous|pouvez-vous|pourrais-je|pourrait-on)?\s*(?:trouver|localiser|rejoindre)\b/iu;
export const isFrenchFindingQuestion=(text:string)=>frenchFindingIntroduction.exec(text)?.index===0;
const contextPattern=/(?:\b(?:où|ou)\s+(?:se\s+trouve(?:nt)?|est|sont)|\b(?:c['’]est|est)\s+où|\bcomment\b[^.?!\n]{0,45}\b(?:aller|accéder|rendre|rejoindre)|\b(?:cherche|cherchons|recherche|rejoindre|localiser)|\b(?:adresse|horaires?|direction|accès|itinéraire|informations?|chemin)\s+(?:de|du|des|sur|pour|vers)|\b(?:aller|rendre|vais|va)\s+(?:au|à)|\b(?:au|du)\s+(?:centre\s+universitaire|pavillon|bâtiment|complexe|campus)|\b(?:à\s+la|dans\s+la)\s+(?:bibliothèque|résidence)|\b(?:where\s+(?:is|are)|how\b[^.?!\n]{0,35}\b(?:get|go|reach)|looking\s+for|find|locate|directions?\s+to|take\s+me\s+to|(?:address|hours)\s+(?:of|for)|class\s+(?:at|in)))/iu;
function distance(a:string,b:string):number{
  let previous=Array.from({length:b.length+1},(_,i)=>i);
  let beforePrevious:number[]=[];
  for(let i=1;i<=a.length;i++){
    const next=[i];
    for(let j=1;j<=b.length;j++){
      let cost=Math.min(next[j-1]+1,previous[j]+1,previous[j-1]+(a[i-1]===b[j-1]?0:1));
      if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])cost=Math.min(cost,beforePrevious[j-2]+1);
      next.push(cost);
    }
    beforePrevious=previous;
    previous=next;
  }
  return previous[b.length];
}

function phonetic(text:string):string{
  return normalizeBuildingKey(text).replace(/ph/g,'f').replace(/eaux?|au/g,'o').replace(/ou/g,'u').replace(/ck|qu|cq/g,'k').replace(/c(?=[eiy])/g,'s').replace(/c/g,'k').replace(/([a-z])\1+/g,'$1').replace(/(?:es|e|s)$/,'');
}
const eligibleVariant=(variant:BuildingVariant,language:'fr'|'en')=>variant.kind==='name'||variant.language==='both'||variant.language===language;
function ordinaryWord(text:string,start:number,end:number):boolean{
  const after=text.slice(end,end+30),value=normalizeBuildingKey(text.slice(start,end));
  return (value==='site'&&/^\s+(?:web|internet|officiel|de\s+rencontre|archéologique|touristique)/iu.test(after))
    ||(value==='arc'&&/^[-\s]+en[-\s]+ciel/iu.test(after));
}

// Seuls les noms exacts et les codes épelés sont harmonisés automatiquement.
export function canonicalizeBuildingNames(text:string,language:'fr'|'en'):string{
  const bare=bareBuildingName(text);
  if(!contextPattern.test(text)&&!frenchFindingIntroduction.test(text)&&!bare||/(?:https?:\/\/|www\.)/i.test(text))return text;
  const tokens=tokensOf(text),replacements:{start:number;end:number;text:string}[]=[];
  const lookup=new Map<string,{variant:BuildingVariant;id:string}[]>();
  for(const {building,variants} of buildingLexicon)for(const variant of variants){
    if(variant.kind==='confusion'||!eligibleVariant(variant,language))continue;
    const key=normalizeBuildingKey(variant.text),list=lookup.get(key)||[];
    list.push({variant,id:building.codes[0]});lookup.set(key,list);
  }
  for(let i=0;i<tokens.length;i++)for(let n=Math.min(12,tokens.length-i);n>=1;n--){
    const start=tokens[i].start,end=tokens[i+n-1].end,span=text.slice(start,end);
    if(/[;?!\n]/u.test(span)||ordinaryWord(text,start,end))continue;
    const matches=lookup.get(normalizeBuildingKey(span));
    if(!matches||new Set(matches.map(match=>match.id)).size!==1)continue;
    const best=matches.find(match=>match.variant.text===span)||matches.find(match=>match.variant.kind==='code')||matches[0];
    if(/^\d+$/.test(best.variant.display)&&!bare&&!/(?:bâtiment|building|campus|résidence|residence)\s*$/iu.test(text.slice(Math.max(0,start-20),start))
      &&!destinations(text).some(destination=>destination.start===start&&destination.end>=end))continue;
    const actualEnd=best.variant.text.endsWith('.')&&text[end]==='.'?end+1:end;
    if(text.slice(start,actualEnd)!==best.variant.display)replacements.push({start,end:actualEnd,text:best.variant.display});
    i+=n-1;break;
  }
  for(const replacement of replacements.reverse())text=text.slice(0,replacement.start)+replacement.text+text.slice(replacement.end);
  return text;
}

type Destination={text:string;fullText:string;start:number;end:number;explicit:boolean;complex:boolean};
function bareBuildingName(text:string):boolean{
  const value=text.trim().replace(/[.?!]+$/u,'').trim();
  // Un nom ou un code donné seul est courant sur une borne. Écarter les phrases
  // et les mots fonctionnels pour ne pas modifier une conversation générale.
  return value.length>=3&&value.length<=65&&tokensOf(value).length<=8
    && !/\b(?:je|tu|il|elle|nous|vous|ils|elles|merci|bonjour|salut|cours|arrive|arrivent|travaille|demain|tomorrow|please|hello|thanks|the|my|is|are|what|how|why)\b/iu.test(value);
}
function destinations(text:string):Destination[]{
  const found:Destination[]=[];
  const introductions=/(?:\b(?:où|ou)\s+(?:se\s+trouve(?:nt)?|est|sont)|\b(?:c['’]est|est)\s+où|\bcomment\b[^.?!\n]{0,45}\b(?:aller|accéder|rendre)\s+(?:au|à(?:\s+la|\s+l['’])?)|\b(?:aller|rendre|vais|va)\s+(?:au|à(?:\s+la|\s+l['’])?)|\b(?:je\s+cherche|nous\s+cherchons|je\s+recherche|rejoindre|localiser)|\b(?:adresse|horaires?|direction|accès|itinéraire|informations?|chemin)\s+(?:de|du|des|sur|pour|vers)|\b(?:au|du)\s+(?=centre\s+universitaire|pavillon|bâtiment|complexe|campus)|\b(?:à\s+la|dans\s+la)\s+(?=bibliothèques?|résidence)|\b(?=bibliothèques?\s+)|\b(?:where\s+(?:is|are)|how\b[^.?!\n]{0,35}\b(?:get|go)\s+to|how\b[^.?!\n]{0,35}\breach|go\s+to|take\s+me\s+to|looking\s+for|directions?\s+to|locate|class\s+(?:at|in)|(?:address|hours)\s+(?:of|for)))(?=\s|\b)\s*/giu;
  // Un bâtiment nommé explicitement reste reconnaissable quelle que soit la
  // formulation de la question ; les questions avec « trouver » couvrent aussi
  // les codes et noms prononcés sans le mot bâtiment.
  const explicitNameIntroduction=/\b(?=(?:centre\s+universitaire|pavillon|bâtiment|complexe|bibliothèques?|résidence|campus|building|hall|library|residence)\s+)/iu;
  const allIntroductions=new RegExp(`(?:${introductions.source}|${frenchFindingIntroduction.source}|${explicitNameIntroduction.source})\\s*`,'giu');
  for(const match of text.matchAll(allIntroductions)){
    const begin=match.index!+match[0].length;
    let tail=text.slice(begin).split(/[?!;\n]/u)[0];
    const sentenceEnd=[...tail.matchAll(/\.(?=\s|$)/gu)].find(dot=>!/(?:\p{L}\.){2,}$/u.test(tail.slice(0,dot.index!+1)));
    if(sentenceEnd)tail=tail.slice(0,sentenceEnd.index);
    let offset=0;
    for(const part of tail.split(/\s+(?:et|and)\s+/iu)){
      const local=tail.indexOf(part,offset);offset=local+part.length;
      const prefix=part.match(/^(?:(?:le|la|les|the|au|du|à|de)\s+|l['’])?(?:(?:centre\s+universitaire|pavillon|bâtiment|complexe(?:\s+sportif)?|bibliothèques?|résidence|building|hall|library|residence)\s+)?/iu)?.[0]||'';
      let candidate=part.slice(prefix.length).trim();
      candidate=candidate.replace(/\s+(?:s['’]il\s+(?:vous|te)\s+plaît|please|demain|tomorrow|aujourd['’]hui|today)$/iu,'').trim();
      // Conserver la suite de la phrase sans l'inclure dans le nom à reconnaître.
      // « Campus pour cadres » reste intact : seuls les compléments ciblés coupent.
      candidate=candidate.split(/\s+(?=(?:salle|room)\s+\d|(?:pour|for)\s+(?:mon|ma|mes|un|une|le|la|les|my|a|the)\b|(?:au|on)\s+(?:premier|deuxième|troisième|first|second|third)\b)/iu)[0].trim();
      candidate=candidate.split(/\s+(?=(?:ouvre|ferme|est|sont|opens?|closes?|is|are)\b)/iu)[0].trim();
      const suffix=candidate.match(/\s+(?:building|hall|library|residence|complex)$/i)?.[0]||'';
      candidate=candidate.slice(0,candidate.length-suffix.length).trim();
      if(!candidate||candidate.split(/\s+/).length>8)continue;
      const start=begin+local+prefix.length+part.slice(prefix.length).indexOf(candidate);
      if(start<begin||ordinaryWord(text,start,start+candidate.length))continue;
      const fullText=part.trim().replace(/^(?:(?:le|la|les|the|au|du|à|de)\s+|l['’])/iu,'').trim();
      found.push({text:candidate,fullText,start,end:start+candidate.length,explicit:/(?:centre\s+universitaire|pavillon|bâtiment|complexe|bibliothèque|résidence|building|hall|library|residence)/iu.test(prefix+suffix),complex:/complexe|complex/iu.test(prefix+suffix)});
    }
  }
  if(!found.length&&bareBuildingName(text)){
    const fullText=text.trim().replace(/[.?!]+$/u,'').trim();
    const prefix=fullText.match(/^(?:(?:le|la|les|the)\s+|l['’])?(?:(?:centre\s+universitaire|pavillon|bâtiment|complexe(?:\s+sportif)?|bibliothèques?|résidence|building|hall|library|residence)\s+)?/iu)?.[0]||'';
    const rest=fullText.slice(prefix.length);
    const suffix=rest.match(/\s+(?:building|hall|library|residence|complex)$/iu)?.[0]||'';
    const candidate=rest.slice(0,rest.length-suffix.length).trim();
    const start=text.indexOf(fullText)+prefix.length;
    if(candidate)found.push({text:candidate,fullText,start,end:start+candidate.length,explicit:/(?:centre\s+universitaire|pavillon|bâtiment|complexe|bibliothèque|résidence|building|hall|library|residence)/iu.test(prefix+suffix),complex:/complexe|complex/iu.test(prefix+suffix)});
  }
  // Une détection du mot « complexe » à l'intérieur d'un nom officiel déjà
  // reconnu ne doit pas créer une deuxième destination incomplète à corriger.
  const exactNames=found.filter(destination=>{
    const keys=[normalizeBuildingKey(destination.text),normalizeBuildingKey(destination.fullText)];
    return buildingLexicon.some(({variants})=>variants.some(variant=>variant.kind!=='confusion'&&keys.includes(normalizeBuildingKey(variant.text))));
  });
  return found.filter(destination=>!exactNames.some(parent=>parent.start<=destination.start&&parent.end>=destination.end&&(parent.start<destination.start||parent.end>destination.end)));
}

function rankBuildings(destination:Destination,language:'fr'|'en'){
    const target=normalizeBuildingKey(destination.text);
    return buildingLexicon.map(({building,variants})=>{
      const relevant=variants.filter(variant=>eligibleVariant(variant,language)&&(!variant.requiredContext||destination.explicit));
      const canonical=relevant.some(variant=>variant.kind!=='confusion'&&(normalizeBuildingKey(variant.text)===target||normalizeBuildingKey(variant.text)===normalizeBuildingKey(destination.fullText)));
      let best=Infinity;
      let chosen:BuildingVariant|null=null,chosenErrors=Infinity;
      for(const variant of relevant){
        const stripKind=(value:string)=>value.replace(/^(?:pavillon|bâtiment|bibliothèque|résidence|complexe(?: sportif)?|maison|édifice|building|library|residence)\s+/iu,'').replace(/\s+(?:hall|building|library|residence|complex)$/iu,'');
        const originalAlias=normalizeBuildingKey(variant.text);
        const core=stripKind(variant.text);
        const useCore=variant.kind==='name'&&distance(target,normalizeBuildingKey(core))<distance(target,originalAlias);
        const selected=useCore?{...variant,text:core,display:stripKind(variant.display)}:variant;
        const alias=normalizeBuildingKey(selected.text);
        if(variant.kind==='confusion'&&alias===target){best=0;chosen=variant;chosenErrors=0;continue;}
        if(variant.kind==='confusion')continue;
        if(variant.kind==='code'&&alias.length<=4)continue;
        const compared=target;
        const errors=distance(compared,alias),maxErrors=alias.length<=5?1:Math.min(3,Math.floor(alias.length*.27));
        if(errors>maxErrors||Math.abs(compared.length-alias.length)>maxErrors)continue;
        const similarity=errors/Math.max(compared.length,alias.length);
        const soundMatch=compared.length>=4&&phonetic(compared)===phonetic(alias);
        const rank=similarity-(soundMatch ? 0.12 : 0);
        if(rank<best){best=rank;chosen=selected;chosenErrors=errors;}
      }
      const main=building.codes[0],replacement=main==='STM'?'STEM':main==='STE'?'SITE':main;
      return {canonical,rank:best,label:`${replacement} — ${building[language]}`,code:main,variant:chosen,errors:chosenErrors,display:replacement};
    }).sort((a,b)=>a.rank-b.rank||a.label.localeCompare(b.label));
}

const ordinaryDestinations=new Set(['systeme','theme','site','arc','cours','aide','salle','sante','bourse','livre','livres','service','services','horaires','system','theme','books','book','main','hall','room','rooms','course','courses','health','food','library','help','map','maps','building','buildings','office','offices']);
export type AutomaticBuildingOptions={provisional?:boolean;evidence?:string[]};

// Le choix automatique exige une destination plausible, un candidat nettement
// distinct et une petite différence. Le texte brut reste disponible dans l'UI.
export function correctBuildingNames(text:string,language:'fr'|'en',options:AutomaticBuildingOptions={}):string{
  const exact=canonicalizeBuildingNames(text,language);
  if(/(?:https?:\/\/|www\.)/i.test(exact))return exact;
  const changes:{start:number;end:number;text:string}[]=[];
  for(const destination of destinations(exact)){
    const target=normalizeBuildingKey(destination.text);
    if(target.length<3||target.length>65)continue;
    // Une variante réservée aux bâtiments ne doit pas être réintroduite par
    // la comparaison floue lorsque la phrase peut désigner une personne.
    if(!destination.explicit&&buildingLexicon.some(({variants})=>variants.some(variant=>variant.requiredContext==='building'&&normalizeBuildingKey(variant.text)===target)))continue;
    const candidates=rankBuildings(destination,language);
    if(candidates.some(candidate=>candidate.canonical))continue;
    const best=candidates[0],runner=candidates[1];
    if(!best?.variant||!Number.isFinite(best.rank))continue;
    const common=ordinaryDestinations.has(target);
    if(common&&!(target==='theme'&&destination.complex&&best.code==='STM'))continue;
    const unique=(!Number.isFinite(runner.rank)||runner.rank-best.rank>=.08);
    if(!unique)continue;
    const knownConfusion=best.variant.kind==='confusion'&&best.errors===0;
    const alias=normalizeBuildingKey(best.variant.text);
    const supportedByAlternative=(options.evidence||[]).some(evidence=>{
      const key=normalizeBuildingKey(evidence);
      return key.includes(normalizeBuildingKey(best.variant!.display));
    });
    const nearName=best.variant.kind==='name'&&alias.length>=(destination.explicit?4:5)
      && (best.errors===1&&best.rank<=.2||best.errors===2&&alias.length>=8&&best.rank<=(destination.explicit?.24:.18)||destination.explicit&&best.errors===3&&alias.length>=14&&best.rank<=.2||supportedByAlternative&&best.errors<=2&&best.rank<=.25);
    if(!knownConfusion&&(options.provisional||!nearName))continue;
    // Ne jamais corriger un numéro de phase au profit de l'autre complexe.
    const phase=target.match(/phase(i{1,2}|1|2|un|deux)$/)?.[1];
    const expectedPhase=alias.match(/phase(i{1,2}|1|2|un|deux)$/)?.[1];
    if(phase&&expectedPhase&&phase!==expectedPhase)continue;
    const replacement=best.variant.display;
    if(!changes.some(change=>destination.start<change.end&&destination.end>change.start))changes.push({start:destination.start,end:destination.end,text:replacement});
  }
  let corrected=exact;
  for(const change of changes.sort((a,b)=>b.start-a.start)){
    const replacement=change.text.endsWith('.')&&corrected[change.end]==='.'?change.text.slice(0,-1):change.text;
    corrected=corrected.slice(0,change.start)+replacement+corrected.slice(change.end);
  }
  return corrected;
}

// Propositions restantes, pour les cas réellement ambigus que l'auto-correction
// ne doit pas imposer (ex. « système » dans une question de localisation).
export function suggestBuildings(text:string,language:'fr'|'en'):BuildingSuggestion[]{
  const suggestions:BuildingSuggestion[]=[];
  for(const destination of destinations(text)){
    const target=normalizeBuildingKey(destination.text);
    if(target.length<3||target.length>65)continue;
    const candidates=rankBuildings(destination,language);
    if(candidates.some(candidate=>candidate.canonical))continue;
    for(const candidate of candidates.filter(candidate=>Number.isFinite(candidate.rank)).slice(0,3)){
      const replacement=text.slice(0,destination.start)+candidate.display+text.slice(destination.end);
      if(!suggestions.some(suggestion=>suggestion.replacement===replacement))suggestions.push({label:candidate.label,replacement});
    }
  }
  return suggestions.slice(0,6);
}

export function searchBuildings(query:string,language:'fr'|'en'){
  const key=normalizeBuildingKey(query);
  return buildingLexicon.filter(({variants})=>!key||variants.some(variant=>variant.kind!=='confusion'&&normalizeBuildingKey(variant.text).includes(key)))
    .map(({building})=>({code:building.codes.join(' / '),name:building[language]}));
}
