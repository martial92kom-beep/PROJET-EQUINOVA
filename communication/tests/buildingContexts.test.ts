import assert from 'node:assert/strict';
import {correctBuildingNames,canonicalizeBuildingNames} from '../src/buildingSuggestions.ts';
import {campusBuildings,normalizeBuildingKey,variantsForBuilding} from '../src/speechVocabulary.ts';

for(const [raw,language,expected] of [
  ['C’est où Desmarai ?','fr','C’est où Desmarais ?'],
  ['Comment rejoindre le pavillon Lamoureu ?','fr','Comment rejoindre le pavillon Lamoureux ?'],
  ['J’ai un cours au pavillon Montpeti salle 101.','fr','J’ai un cours au pavillon Montpetit salle 101.'],
  ['Donne-moi le chemin vers le pavillon Tabare.','fr','Donne-moi le chemin vers le pavillon Tabaret.'],
  ['Je vais à Moriset.','fr','Je vais à Morisset.'],
  ['Take me to Henderso Residence.','en','Take me to Henderson Residence.'],
  ['I have a class in Moriset Library.','en','I have a class in Morisset Library.'],
  ['How do I reach Desmarai Hall?','en','How do I reach Desmarais Hall?'],
  ['Desmarai','fr','Desmarais'],
  ['Moriset','fr','Morisset'],
  ['Where is Desmraais Hall?','en','Where is Desmarais Hall?'],
] as const)assert.equal(correctBuildingNames(raw,language),expected,raw);
for(const raw of ['Bonjour','Merci beaucoup','Je travaille avec serix.','Le thème du cours est un système.','Where are the books?','Les cours sont au premier étage.'])assert.equal(correctBuildingNames(raw,raw.startsWith('Where')?'en':'fr'),raw);
let cases=0;
for(const building of campusBuildings){
  for(const [prefix,language] of [['C’est où ','fr'],['Je veux rejoindre ','fr'],['Où je peux trouver ','fr'],['Take me to ','en'],['How do I reach ','en']] as const){
    const full=building[language];
    const raw=prefix+full.toLowerCase()+' ?';
    assert.equal(normalizeBuildingKey(canonicalizeBuildingNames(raw,language)),normalizeBuildingKey(prefix+full+' ?'));
    assert.ok(canonicalizeBuildingNames(raw,language).includes(full),`${building.codes[0]} ${prefix}`);
    cases++;
  }
  for(const variant of variantsForBuilding(building).filter(value=>value.kind==='name'&&value.language!=='en')){
    // Les noms propres utilisables seuls restent disponibles sans formule imposée.
    const actual=correctBuildingNames(variant.text,'fr');
    assert.equal(normalizeBuildingKey(actual),normalizeBuildingKey(variant.display),variant.text);
  }
}
assert.equal(canonicalizeBuildingNames('Où se trouve le bâtiment sept cent quarante ?','fr'),'Où se trouve le bâtiment 740 ?');
console.log(`${cases} formulations supplémentaires vérifiées sur les 50 bâtiments, avec noms seuls et faux positifs.`);
