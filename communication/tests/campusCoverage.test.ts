import assert from 'node:assert/strict';
import {campusBuildings,buildingLexicon,vocabularyForLanguage,normalizeBuildingKey} from '../src/speechVocabulary.ts';
import {canonicalizeBuildingNames,suggestBuildings,searchBuildings} from '../src/buildingSuggestions.ts';

assert.equal(campusBuildings.length,50);
let exactCases=0,spelledCases=0,typoCases=0;
for(const {building,variants} of buildingLexicon){
  for(const language of ['fr','en'] as const){
    const prefix=language==='fr'?'Où se trouve ':'Where is ';
    const full=building[language];
    const query=prefix+full.toLowerCase()+' ?';
    const canonical=canonicalizeBuildingNames(query,language);
    assert.ok(canonical.includes(full),`${building.codes[0]} ${language} : ${canonical}`);
    assert.deepEqual(suggestBuildings(prefix+full+' ?',language),[],`${building.codes[0]} : nom exact proposé comme une erreur`);
    const terms=vocabularyForLanguage(language);
    assert.ok(terms.includes(full));
    assert.ok(terms.includes((language==='fr'?'où se trouve ':'where is ')+full));
    exactCases++;
    for(const variant of variants.filter(item=>item.kind==='spelling'&&(item.language==='both'||item.language===language))){
      const restored=canonicalizeBuildingNames(prefix+variant.text+' ?',language);
      assert.ok(restored.includes(variant.display),`${variant.text} : ${restored}`);
      spelledCases++;
    }
    // Une faute de saisie simule un résultat textuel imparfait, pas un essai audio.
    const lastLetter=[...full.matchAll(/[\p{L}\p{N}]/gu)].at(-1)!.index!;
    const missing=full.slice(0,lastLetter)+full.slice(lastLetter+1);
    const fuzzy=suggestBuildings(prefix+(language==='fr'?'le bâtiment ':'the building ')+missing+' ?',language);
    assert.ok(fuzzy.some(candidate=>candidate.label.includes(full)),`${building.codes[0]} ${language} : ${missing}`);
    typoCases++;
  }
  for(const code of building.codes)assert.ok(searchBuildings(code,'fr').some(result=>result.code.split(' / ').includes(code)));
}
for(const text of ['Quel est le thème du cours ?','Ce cours explique les systèmes.','Le site web du cours est utile.','Où se trouve le site web officiel ?','Où est cet arc en ciel ?']){
  assert.equal(canonicalizeBuildingNames(text,'fr'),text);
  assert.deepEqual(suggestBuildings(text,'fr'),[]);
}
const both=suggestBuildings('Où se trouve le pavillon Moriset et où est Desmarai ?','fr');
assert.ok(both.some(candidate=>candidate.label.includes('Morisset')));
assert.ok(both.some(candidate=>candidate.label.includes('Desmarais')));
assert.ok(both.every(candidate=>candidate.replacement.includes('et')));
for(const language of ['fr','en','auto'] as const){
  const terms=vocabularyForLanguage(language);
  assert.ok(terms.length<2000);
  assert.equal(terms.length,new Set(terms).size);
  assert.ok(!terms.includes('serix'));
  assert.ok(!terms.includes('système'));
}
assert.equal(normalizeBuildingKey('Sacré-Cœur'),normalizeBuildingKey('Sacre Coeur'));
console.log(`Catalogue : ${exactCases} noms FR/EN, ${spelledCases} épellations et ${typoCases} cas textuels avec faute vérifiés sur les 50 entrées.`);
