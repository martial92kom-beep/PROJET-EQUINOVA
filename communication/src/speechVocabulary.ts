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
const reportedConfusions:Record<string,string[]>={CRX:['serix','cériks','ces RX','c r ix'],STM:['steme','stheme','thème','système']};
const alphabet={
  fr:{A:'a',B:'bé',C:'cé',D:'dé',E:'e',F:'effe',G:'gé',H:'ache',I:'i',J:'ji',K:'ka',L:'elle',M:'emme',N:'enne',O:'o',P:'pé',Q:'ku',R:'erre',S:'esse',T:'té',U:'u',V:'vé',W:'double vé',X:'iks',Y:'i grec',Z:'zède'},
  en:{A:'ay',B:'bee',C:'see',D:'dee',E:'ee',F:'ef',G:'jee',H:'aitch',I:'eye',J:'jay',K:'kay',L:'el',M:'em',N:'en',O:'oh',P:'pee',Q:'cue',R:'ar',S:'ess',T:'tee',U:'you',V:'vee',W:'double you',X:'ex',Y:'why',Z:'zed'},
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
  return variants;
}

export const buildingLexicon=campusBuildings.map(building=>({building,variants:variantsForBuilding(building)}));

// Expressions générées pour chaque entrée, pas uniquement CRX et STEM.
export function vocabularyForLanguage(language:'fr'|'en'|'auto'):string[]{
  const languages:('fr'|'en')[]=language==='auto'?['fr','en']:[language];
  const phrases:string[]=['uOttawa','INNOVA'];
  for(const {building,variants} of buildingLexicon){
    for(const variant of variants){
      if(variant.kind==='confusion')continue; // Ne pas apprendre l'orthographe erronée à Azure.
      if(language==='auto'||variant.language==='both'||variant.language===language)phrases.push(variant.text);
    }
  }
  // Priorité aux noms et épellations des 50 bâtiments avant les contextes.
  // Une seule formulation utile par langue évite de multiplier les phrases redondantes.
  for(const {building} of buildingLexicon)for(const lang of languages){
    phrases.push(lang==='fr'?`où se trouve ${building.fr}`:`where is ${building.en}`);
  }
  if(languages.includes('fr'))phrases.push('Université d’Ottawa');
  if(languages.includes('en'))phrases.push('University of Ottawa');
  // Nom fréquent à la borne, avec les deux ordres entendus dans les questions.
  if(languages.includes('fr'))phrases.push('Morisset','la bibliothèque Morisset','où est la bibliothèque Morisset','comment aller à la bibliothèque Morisset','les horaires de la bibliothèque Morisset','le bâtiment Morisset','le pavillon Morisset','où se trouve le bâtiment Morisset','où se trouve le pavillon Morisset');
  if(languages.includes('en'))phrases.push('Morisset','Morisset Library','the Morisset Library','where is Morisset Library','Morisset Library hours','Morisset building','Morisset Hall','where is the Morisset building');
  return [...new Set(phrases)].slice(0,500);
}
export const speechVocabulary=vocabularyForLanguage('auto');
