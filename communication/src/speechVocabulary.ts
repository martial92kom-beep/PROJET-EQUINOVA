// Liste fournie par l’équipe : indications lexicales, pas une source de réponses.
// Chaque code est indépendant (ATK et TBK sont deux variantes).
export const campusBuildings = [
  { codes:['ARC'], fr:'Complexe de recherche avancée', en:'Advanced Research Complex' },
  { codes:['ATK','TBK'], fr:'Pavillon des diplômés Alex-Trebek', en:'Alex Trebek Alumni Hall' },
  { codes:['BRS'], fr:'Brooks', en:'Brooks' },
  { codes:['BSC'], fr:'Complexe de biosciences — phase II', en:'Biosciences Complex — Phase II' },
  { codes:['CBY'], fr:'Pavillon Colonel-By', en:'Colonel By Hall' },
  { codes:['CEL'], fr:'Campus pour cadres de Telfer', en:'Telfer’s Executive Campus' },
  { codes:['CRG'], fr:'CRAGE — Complexe de biosciences, phase I', en:'CAREG — Biosciences Complex, Phase I' },
  { codes:['CRX'], fr:'Carrefour des apprentissages', en:'Learning Crossroads' },
  { codes:['CTE'], fr:'Centrale thermique', en:'Power Plant' },
  { codes:['DMS'], fr:'Pavillon Desmarais', en:'Desmarais Hall' },
  { codes:['DRO'], fr:'Pavillon D’Iorio', en:'D’Iorio Hall' },
  { codes:['FSS'], fr:'Pavillon des sciences sociales', en:'Social Sciences Building' },
  { codes:['FTX'], fr:'Pavillon Fauteux', en:'Fauteux Hall' },
  { codes:['GNN'], fr:'Pavillon Gendron', en:'Gendron Hall' },
  { codes:['GSD'], fr:'Maison des étudiants diplômés', en:'GSAED Grad House' },
  { codes:['HGN'], fr:'Pavillon Hagen', en:'Hagen Hall' },
  { codes:['LABO'], fr:'LabO — Cour des arts', en:'LabO Arts Court' },
  { codes:['LMX'], fr:'Pavillon Lamoureux', en:'Lamoureux Hall' },
  { codes:['LPR'], fr:'Louis-Pasteur', en:'Louis-Pasteur' },
  { codes:['MHN'], fr:'Pavillon Hamelin', en:'Hamelin Hall' },
  { codes:['MNO'], fr:'Complexe sportif Minto', en:'Minto Sports Complex' },
  { codes:['MNT'], fr:'Pavillon Montpetit', en:'Montpetit Hall' },
  { codes:['MRN'], fr:'Pavillon Marion', en:'Marion Hall' },
  { codes:['MRT'], fr:'Bibliothèque Morisset', en:'Morisset Library' },
  { codes:['ODL'], fr:'Maison Odell', en:'Odell House' },
  { codes:['PRZ'], fr:'Pavillon Pérez', en:'Pérez Hall' },
  { codes:['RGN'], fr:'Pavillon Roger-Guindon', en:'Roger-Guindon Hall' },
  { codes:['SCR'], fr:'Paroisse Sacré-Cœur', en:'Sacré-Coeur Church' },
  { codes:['SMD'], fr:'Pavillon Simard', en:'Simard Hall' },
  { codes:['SMN'], fr:'Pavillon Académique', en:'Academic Hall' },
  { codes:['STE'], fr:'Édifice E.I.T.I.', en:'S.I.T.E. Building' },
  { codes:['STM'], fr:'Complexe STEM', en:'STEM Complex' },
  { codes:['TBT'], fr:'Pavillon Tabaret', en:'Tabaret Hall' },
  { codes:['UCU'], fr:'Centre universitaire Jock-Turcot', en:'Jock Turcot University Centre' },
  { codes:['VNR'], fr:'Pavillon Vanier', en:'Vanier Hall' },
  { codes:['WCA'], fr:'Pavillon William-Commanda', en:'William Commanda Hall' },
  { codes:['WLD'], fr:'Wilbrod', en:'Wilbrod' },
  { codes:['ANX'], fr:'Résidence Annex', en:'Annex Residence' },
  { codes:['FRL'], fr:'Résidence Friel', en:'Friel Residence' },
  { codes:['HNN'], fr:'Résidence Henderson', en:'Henderson Residence' },
  { codes:['HSY'], fr:'Résidence Hyman-Soloway', en:'Hyman Soloway Residence' },
  { codes:['LBC'], fr:'Résidence LeBlanc', en:'Leblanc Residence' },
  { codes:['MNN'], fr:'Résidence Mann', en:'Mann Residence' },
  { codes:['MRD'], fr:'Résidence Marchand', en:'Marchand Residence' },
  { codes:['RDU'], fr:'Résidence Rideau', en:'Rideau Residence' },
  { codes:['STN'], fr:'Résidence Stanton', en:'Stanton Residence' },
  { codes:['THN'], fr:'Résidence Thompson', en:'Thompson Residence' },
  { codes:['90U'], fr:'Complexe résidentiel', en:'Residential Complex' },
  { codes:['740'], fr:'Campus Kanata-Nord', en:'Kanata North campus' },
  { codes:['99'], fr:'Presses de l’Université d’Ottawa', en:'University of Ottawa Press' },
];

export type CampusBuilding = typeof campusBuildings[number];
export type BuildingVariant = {text:string; display:string; kind:'name'|'code'|'spelling'|'confusion'; language:'fr'|'en'|'both'; requiredContext?:'building'};
export const normalizeBuildingKey=(text:string)=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/œ/gi,'oe').toLowerCase().replace(/[^a-z0-9]/g,'');

const shortNames:Record<string,string[]>={
  ARC:['Recherche avancée'],ATK:['Alex-Trebek','Alex Trebek','Pavillon Alex-Trebek'],BRS:['Brooks'],
  BSC:['Biosciences phase II','Biosciences phase 2','Complexe de biosciences phase deux'],
  CBY:['Colonel-By','Colonel By'],CEL:['Campus Telfer','Campus pour cadres'],
  CRG:['CRAGE','CAREG','Biosciences phase I','Biosciences phase 1','Complexe de biosciences phase un'],
  CRX:['Carrefour des apprentissages'],CTE:['Centrale thermique'],DMS:['Desmarais'],DRO:['D’Iorio','D Iorio'],
  FSS:['Sciences sociales'],FTX:['Fauteux'],GNN:['Gendron'],GSD:['Maison des étudiants diplômés','GSAED'],
  HGN:['Hagen'],LABO:['LabO','Cour des arts','Arts Court'],LMX:['Lamoureux'],LPR:['Louis-Pasteur','Louis Pasteur'],
  MHN:['Hamelin'],MNO:['Minto','Complexe Minto'],MNT:['Montpetit'],MRN:['Marion'],MRT:['Morisset'],ODL:['Odell'],
  PRZ:['Pérez','Perez'],RGN:['Roger-Guindon','Roger Guindon'],SCR:['Sacré-Cœur','Sacré Coeur'],SMD:['Simard'],
  SMN:['Académique','Academic'],STE:['SITE','S.I.T.E.','EITI','E.I.T.I.','Pavillon SITE'],STM:['STEM','Complexe STEM'],
  TBT:['Tabaret'],UCU:['Jock-Turcot','Jock Turcot','Centre universitaire'],VNR:['Vanier'],WCA:['William-Commanda','William Commanda'],
  WLD:['Wilbrod'],ANX:['Annex'],FRL:['Friel'],HNN:['Henderson'],HSY:['Hyman-Soloway','Hyman Soloway'],LBC:['LeBlanc'],
  MNN:['Mann'],MRD:['Marchand'],RDU:['Rideau'],STN:['Stanton'],THN:['Thompson'],
  '90U':['90 U','quatre-vingt-dix U','ninety U'],'740':['Kanata-Nord','Kanata North','Campus Kanata','sept cent quarante','seven forty'],
  '99':['Presses universitaires','University Press','quatre-vingt-dix-neuf','ninety nine'],
};
const reportedConfusions:Record<string,string[]>={CRX:['serix','cériks','cérix','cérikse','crix','ces RX','c r ix'],STM:['steme','stheme','thème','système']};
const alphabet={
  fr:{A:'a',B:'bé',C:'cé',D:'dé',E:'e',F:'effe',G:'gé',H:'ache',I:'i',J:'ji',K:'ka',L:'elle',M:'emme',N:'enne',O:'o',P:'pé',Q:'ku',R:'erre',S:'esse',T:'té',U:'u',V:'vé',W:'double vé',X:'iks',Y:'i grec',Z:'zède'},
  en:{A:'ay',B:'bee',C:'see',D:'dee',E:'ee',F:'ef',G:'jee',H:'aitch',I:'eye',J:'jay',K:'kay',L:'el',M:'em',N:'en',O:'oh',P:'pee',Q:'cue',R:'ar',S:'ess',T:'tee',U:'you',V:'vee',W:'double you',X:'ex',Y:'why',Z:'zed'},
};

// Plausible phonetic spellings of proper names. Ordinary words require an
// explicit building/residence/library context before being corrected.
const nameConfusions:Record<string,{name:string;forms:string[];explicit?:boolean}>={
 ATK:{name:'Alex-Trebek',forms:['Alex Trébec','Alex Trebeck','Alex Trébèque']},
 BRS:{name:'Brooks',forms:['Brouks','Brook']},
 CBY:{name:'Colonel-By',forms:['Colonel Baille','Colonel Bai','Colonel Bye']},
 CEL:{name:'Telfer',forms:['Telfeur','Telfère']},
 DMS:{name:'Desmarais',forms:['Desmarets','Desmaré','Démarais','Desmarès']},
 DRO:{name:'D’Iorio',forms:['Diorio','Di Orio','Dioriou','Dioriau']},
 FTX:{name:'Fauteux',forms:['Foteu','Fauteu','Fauteuil'],explicit:true},
 GNN:{name:'Gendron',forms:['Gendront','Jendron','Gendreau'],explicit:true},
 HGN:{name:'Hagen',forms:['Haguen','Hagueune']},
 LMX:{name:'Lamoureux',forms:['Lamoureaux','Lamouroux','Lamourou','L’amoureux'],explicit:true},
 LPR:{name:'Louis-Pasteur',forms:['Louis Pasteure','Louie Pasteur']},
 MHN:{name:'Hamelin',forms:['Amelin','Hamelain']},
 MNO:{name:'Minto',forms:['Mintau','Minteau','Mintooh']},
 MNT:{name:'Montpetit',forms:['Mon petit','Mont petit','Montpetie'],explicit:true},
 MRN:{name:'Marion',forms:['Marillon','Mariom']},
 MRT:{name:'Morisset',forms:['Mauricé','Mauricet','Maurisset','Morrissette','Morisète','Morrissett']},
 ODL:{name:'Odell',forms:['Odel','O’Dell']},
 PRZ:{name:'Pérez',forms:['Pérès','Peresse']},
 RGN:{name:'Roger-Guindon',forms:['Roger Guindont','Roger Gindon','Roger Guindons','Roger quinze dons'],explicit:true},
 SCR:{name:'Sacré-Cœur',forms:['Sacré coeur','Sacre keur']},
 SMD:{name:'Simard',forms:['Simart','Cimard','Simare']},
 TBT:{name:'Tabaret',forms:['Tabarais','Tabarret','Tabarè','Tabaré']},
 UCU:{name:'Jock-Turcot',forms:['Jacques Turcot','Joc Turcotte','Jock Turcotte','Jock Turco'],explicit:true},
 VNR:{name:'Vanier',forms:['Vannier','Vanié','Vannière']},
 WCA:{name:'William-Commanda',forms:['William Comanda','William Commanda','William Commandant'],explicit:true},
 WLD:{name:'Wilbrod',forms:['Wilbroad','Wilbro','Willbrod']},
 ANX:{name:'Annex',forms:['Annexe']},
 FRL:{name:'Friel',forms:['Freal','Fryel','Frielle']},
 HNN:{name:'Henderson',forms:['Hendersen','Hendersonne']},
 HSY:{name:'Hyman-Soloway',forms:['Hyman Solowei','Hymen Soloway','Haiman Soloway']},
 LBC:{name:'LeBlanc',forms:['Leblan','Le Blan']},
 MNN:{name:'Mann',forms:['Manne'],explicit:true},
 MRD:{name:'Marchand',forms:['Marchant'],explicit:true},
 RDU:{name:'Rideau',forms:['Rido','Rideaux'],explicit:true},
 STN:{name:'Stanton',forms:['Stantonne','Stanten']},
 THN:{name:'Thompson',forms:['Tompson','Thomson','Tomson']},
};

export function variantsForBuilding(building:CampusBuilding):BuildingVariant[]{
  const variants:BuildingVariant[]=[{text:building.fr,display:building.fr,kind:'name',language:'fr'},{text:building.en,display:building.en,kind:'name',language:'en'}];
  for(const code of building.codes){
    variants.push({text:code,display:code,kind:'code',language:'both'});
    if(/^[A-Z]{3,4}$/.test(code)){
      variants.push({text:[...code].join(' '),display:code,kind:'spelling',language:'both'});
      for(const language of ['fr','en'] as const){
        const letters=alphabet[language] as Record<string,string>;
        variants.push({text:[...code].map(letter=>letters[letter]).join(' '),display:code,kind:'spelling',language});
        const alternatives:Record<string,string[]>=language==='fr'?{F:['ef'],H:['hache'],L:['el'],M:['em','aime'],N:['en','haine'],R:['air','ère','er'],S:['es'],X:['ix','ixe'],Y:['igrec'],Z:['zèd']}:{H:['aitch'],R:['are'],W:['double u'],Z:['zee']};
        let combinations:string[][]=[[]];
        for(const letter of code)combinations=combinations.flatMap(parts=>[letters[letter],...(alternatives[letter]||[])].map(spoken=>[...parts,spoken]));
        for(const parts of combinations.slice(0,64))variants.push({text:parts.join(' '),display:code,kind:'spelling',language});
      }
    }
  }
  const primary=building.codes[0];
  for(const name of shortNames[primary]||[]){
    const spokenNumber=/^(?:quatre|ninety|sept|seven)/iu.test(name)&&['90U','740','99'].includes(primary);
    variants.push({text:name,display:spokenNumber?primary:name,kind:spokenNumber?'spelling':'name',language:name===building.fr&&building.fr!==building.en?'fr':'both'});
  }
  for(const confusion of reportedConfusions[primary]||[])variants.push({text:confusion,display:primary==='STM'?'STEM':primary,kind:'confusion',language:'fr'});
  // Variantes proches du nom propre observé : corriger le nom, pas le remplacer
  // par MRT. Ces graphies ne sont jamais envoyées comme indications à Azure.
  if(primary==='MRT')for(const text of ['Morriset','Morrisset','Morisette','Morissette']){
    variants.push({text,display:'Morisset',kind:'confusion',language:'both'});
  }
  // « Maurice », « mauricé » et « mauricien » sont des sorties observées pour Morisset.
  // Exiger un bâtiment nommé (bibliothèque, bâtiment, pavillon, building, hall…)
  // pour préserver le prénom Maurice dans les autres phrases.
  if(primary==='MRT')for(const text of ['Maurice','mauricien'])variants.push({text,display:'Morisset',kind:'confusion',language:'both',requiredContext:'building'});
  // Sortie observée dans l'essai Azure audio ; garder le nom de personne ailleurs.
  if(primary==='MRT')for(const text of ['Morrissey','Morissey'])variants.push({text,display:'Morisset',kind:'confusion',language:'both',requiredContext:'building'});
  const aliases=nameConfusions[primary];
  if(aliases)for(const text of aliases.forms)variants.push({text,display:aliases.name,kind:'confusion',language:'both',...(aliases.explicit&&['fauteuil','lamoureux','monpetit','marchant','rideaux','manne'].includes(normalizeBuildingKey(text))?{requiredContext:'building' as const}:{})});
  return [...new Map(variants.map(v=>[`${v.language}|${v.kind}|${v.text}|${v.display}`,v])).values()];
}

export const buildingLexicon=campusBuildings.map(building=>({building,variants:variantsForBuilding(building)}));

// Expressions générées pour chaque entrée, pas uniquement CRX et STEM.
export function vocabularyForLanguage(language:'fr'|'en'|'auto'):string[]{
  const languages:('fr'|'en')[]=language==='auto'?['fr','en']:[language];
  const phrases:string[]=['uOttawa','INNOVA'];
  const add=(phrase:string)=>{if(!phrases.includes(phrase))phrases.push(phrase);};
  // Cover every building's full names first, then codes and shorter names.
  for(const {building} of buildingLexicon){for(const lang of ['fr','en'] as const)add(building[lang]);for(const code of building.codes)add(code);}
  for(const {variants} of buildingLexicon)for(const variant of variants){
    if(variant.kind==='name'&&(language==='auto'||variant.language==='both'||variant.language===language))add(variant.text);
  }
  const spellings=buildingLexicon.map(({variants})=>variants.filter(v=>v.kind==='spelling'&&(language==='auto'||v.language==='both'||v.language===language)));
  // Every code gets its plain spelling and one spoken spelling per language
  // before optional context phrases or additional letter pronunciations.
  for(const variants of spellings)for(const lang of ['both',...languages]){const first=variants.find(v=>v.language===lang);if(first)add(first.text);}
  for(const {building} of buildingLexicon)for(const lang of languages)add(lang==='fr'?`où se trouve ${building.fr}`:`where is ${building.en}`);
  for(let i=0;i<64;i++)for(const variants of spellings)if(variants[i])add(variants[i].text);
  if(languages.includes('fr'))add('Université d’Ottawa');
  if(languages.includes('en'))add('University of Ottawa');
  return phrases.slice(0,500);
}
export const speechVocabulary=vocabularyForLanguage('auto');
