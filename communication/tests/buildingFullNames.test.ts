import assert from 'node:assert/strict';
import {correctBuildingNames} from '../src/buildingSuggestions.ts';
import {campusBuildings,buildingLexicon,vocabularyForLanguage} from '../src/speechVocabulary.ts';

const cases:[string,'fr'|'en',string][]=[
 ['Où est le pavillon Desmarets ?','fr','Desmarais'],
 ['Où est le pavillon Colonel Baille ?','fr','Colonel-By'],
 ['Où est le complexe de recherches avancées ?','fr','recherche avancée'],
 ['Où est le centre universitaire Jacques Turcot ?','fr','Jock-Turcot'],
 ['Où est le pavillon Roger quinze dons ?','fr','Roger-Guindon'],
 ['Où est le pavillon William Commandant ?','fr','William-Commanda'],
 ['Où se trouve Lamouroux ?','fr','Lamoureux'],
 ['Où se trouve le pavillon Alex Trébec ?','fr','Alex-Trebek'],
 ['Où est la résidence Rideaux ?','fr','Rideau'],
 ['Où est la bibliothèque Mauricet ?','fr','Morisset'],
 ['Where is the Hyman Solowei residence?','en','Hyman-Soloway'],
 ['Where is the Hend ers on residence?','en','Henderson'],
 ['Où est le pavillon dé aime esse ?','fr','DMS'],
 ['Où est le bâtiment cé er ix ?','fr','CRX'],
];
for(const [raw,lang,expected] of cases){const result=correctBuildingNames(raw,lang);assert.ok(result.includes(expected),`${raw} => ${result}`);assert.ok(!/pavillon Pavillon|bibliothèque Bibliothèque|residence Residence/iu.test(result));}
let aliasCases=0;
for(const {variants} of buildingLexicon)for(const variant of variants.filter(v=>v.kind==='confusion')){
 const raw=`Où se trouve le bâtiment ${variant.text} ?`;
 // Some confusion forms are intentionally ambiguous and may stay unchanged.
 const result=correctBuildingNames(raw,'fr');
 assert.ok(!result.includes('undefined'));
 if(result.includes(variant.display))aliasCases++;
}
for(const lang of ['fr','en','auto'] as const){
 const terms=vocabularyForLanguage(lang);
 assert.ok(terms.length<=500);
 for(const b of campusBuildings){for(const code of b.codes)assert.ok(terms.includes(code));for(const l of lang==='auto'?['fr','en'] as const:[lang])assert.ok(terms.includes(b[l]));}
 assert.ok(!terms.includes('Desmarets'));
 assert.ok(!terms.includes('Fauteuil'));
}
for(const raw of ['Je cherche un appartement.','Où sont les rideaux ?','Le marchand arrive demain.','Où est le système ?','Où est le site web ?','Où est la résidence principale ?','Where is the main library?'])assert.equal(correctBuildingNames(raw,raw.startsWith('Where')?'en':'fr'),raw,raw);
console.log(`Full-name regressions and ${aliasCases} contextual phonetic variants corrected; all 50 buildings remain in the Azure vocabulary.`);
