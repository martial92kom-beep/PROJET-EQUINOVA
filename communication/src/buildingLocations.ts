import {buildingLexicon,normalizeBuildingKey,type CampusBuilding} from './speechVocabulary.ts';
import {correctBuildingNames} from './buildingSuggestions.ts';

export const officialCampusMap='https://www.uottawa.ca/about-us/administration-services/facilities/campus-maps';
const buildingSource=officialCampusMap+'/building/';
// Postal addresses verified against uOttawa Facilities pages on 2026-12-01.
// Other buildings use their complete official name, never an invented coordinate.
const verifiedAddresses:Record<string,{address:string;page:string}>={
  CRX:{address:'100 Louis-Pasteur Private, Ottawa, ON K1N 6N5',page:'learning-crossroads-crx'},
  STM:{address:'150 Louis-Pasteur Private, Ottawa, ON K1N 9A7',page:'stem-complex'},
  DMS:{address:'55 Laurier Avenue East, Ottawa, ON K1N 6N5',page:'desmarais-hall'},
  MRT:{address:'65 University Private, Ottawa, ON K1N 6N5',page:'morisset-hall-mrt'},
  ARC:{address:'25 Templeton St, Ottawa, ON K1N 7P6',page:'advanced-research-complex-arc'},
  SMN:{address:'133-135 Séraphin-Marion, Ottawa, ON K1N 1A2',page:'academic-hall-smn'},
  BSC:{address:'30 Marie Curie Private, Ottawa, ON K1N 9B4',page:'biosciences-complex-bsc'},
  BRS:{address:'100 Thomas More, Ottawa, ON K1N 6N5',page:'brooks-residence'},
  CBY:{address:'161 Louis Pasteur, Ottawa, ON, Canada',page:'colonel-hall-cby'},
  FTX:{address:'57 Louis Pasteur Private, Ottawa, ON K1N 6N5',page:'fauteux-hall'},
  HGN:{address:'115 Séraphin-Marion Private, Ottawa, ON K1N 6H7',page:'hagen-hall'},
  MHN:{address:'70 Laurier Avenue East, Ottawa, ON K1N 6N5',page:'hamelin-hall'},
};
export type CampusLocation={code:string;fr:string;en:string;query:string;address?:string;sourceUrl:string};
export function locationForBuilding(building:CampusBuilding):CampusLocation{
  const code=building.codes[0],verified=verifiedAddresses[code];
  return {code,fr:building.fr,en:building.en,
    query:[building.en,'University of Ottawa',verified?.address||'Ottawa, Ontario, Canada'].join(', '),
    address:verified?.address,sourceUrl:verified?buildingSource+verified.page:officialCampusMap};
}

const locationIntent=/(?:\b(?:ou|where)\b|\b(?:adresse|address|localisation|location|situe|situee|carte|map|maps|itineraire|directions?)\b|\bcomment\b.{0,70}\b(?:aller|acceder|rendre|rejoindre|trouver)\b|\bhow\b.{0,70}\b(?:get|go|reach|find)\b|\b(?:cherche|chercher|cherchons|trouver|rejoindre|localiser|locate|find)\b|\b(?:looking for|take me to|go to)\b)/i;
const fold=(text:string)=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/œ/gi,'oe').toLowerCase();
const genericAliases=new Set(['academic','academique','centreuniversitaire','campuspourcadres','universitypress','pressesuniversitaires']);

// Resolve only the submitted question against the campus catalogue. An AI answer
// cannot inject a URL, invent a building or silently change the map destination.
export function buildingsForMap(question:string,language:'fr'|'en'):CampusLocation[]{
  if(!question.trim()||question.length>4000||/(?:https?:\/\/|www\.)/i.test(question))return [];
  if(/\b(?:sans carte|pas de carte|no map|do not show.{0,15}map)\b/i.test(fold(question)))return [];
  const text=correctBuildingNames(question,language),words=[...text.matchAll(/[\p{L}\p{N}]+/gu)];
  const matches:{code:string;start:number;end:number;building:CampusBuilding}[]=[];
  for(const {building,variants} of buildingLexicon){
    const aliases=new Set(variants.filter(v=>v.kind!=='confusion'&&!genericAliases.has(normalizeBuildingKey(v.text))).map(v=>normalizeBuildingKey(v.text)));
    for(let i=0;i<words.length;i++)for(let n=Math.min(12,words.length-i);n>=1;n--){
      const start=words[i].index!,end=words[i+n-1].index!+words[i+n-1][0].length;
      const span=text.slice(start,end),key=normalizeBuildingKey(span);
      if(!aliases.has(key)||/[?!;\n]/.test(span))continue;
      const suffix=fold(text.slice(end,end+45));
      if(key==='site'&&/^\s+(?:web|internet|officiel|arch[eé]ologique)/.test(suffix))continue;
      if(key==='arc'&&/^[-\s]+en[-\s]+ciel/.test(suffix))continue;
      // Numbers are codes only when explicitly named as a destination.
      if(/^\d+$/.test(key)&&words.length>1&&!/(?:batiment|building|campus|residence|ou(?:\s+se\s+trouve)?|where\s+is|locate|to|vers)\s*$/i.test(fold(text.slice(0,start))))continue;
      matches.push({code:building.codes[0],start,end,building});break;
    }
  }
  const bare=matches.some(m=>normalizeBuildingKey(text)===normalizeBuildingKey(text.slice(m.start,m.end)));
  if(!locationIntent.test(fold(text))&&!bare)return [];
  // Prefer complete names over shorter names contained in the same span.
  const unique=matches.filter(m=>!matches.some(other=>other.code!==m.code&&other.start<=m.start&&other.end>=m.end&&(other.start<m.start||other.end>m.end)))
    .sort((a,b)=>a.start-b.start||b.end-a.end);
  return [...new Map(unique.map(m=>[m.code,locationForBuilding(m.building)])).values()];
}

// The kiosk is physically at CRX (confirmed by the team), not at the user's
// browser location. All route requests must use this same fixed origin.
export const kioskLocation=locationForBuilding(buildingLexicon.find(({building})=>building.codes.includes('CRX'))!.building);

export function campusMapLinks(location:CampusLocation,language:'fr'|'en'){
  const embed=new URL('https://maps.google.com/maps');
  embed.search=new URLSearchParams(location.code===kioskLocation.code
    ?{q:location.query,hl:language,z:'18',output:'embed'}
    :{saddr:kioskLocation.query,daddr:location.query,dirflg:'w',hl:language,output:'embed'}).toString();
  const search=new URL('https://www.google.com/maps/search/');
  search.search=new URLSearchParams({api:'1',query:location.query}).toString();
  const directions=new URL('https://www.google.com/maps/dir/');
  directions.search=new URLSearchParams({api:'1',origin:kioskLocation.query,destination:location.query,travelmode:'walking'}).toString();
  return {embed:embed.href,search:search.href,directions:directions.href};
}
