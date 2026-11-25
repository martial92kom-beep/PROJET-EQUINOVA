import assert from 'node:assert/strict';
import {correctBuildingNames,suggestBuildings} from '../src/buildingSuggestions.ts';
import {formatTranscript} from '../src/formatTranscript.ts';
import {campusBuildings,normalizeBuildingKey} from '../src/speechVocabulary.ts';
import {summarizeSpeechTurn} from '../src/speechTurn.ts';

for(const [raw,expected] of [
  ['Où se trouve le pavillon Desmarai ?', 'Où se trouve le pavillon Desmarais ?'],
  ['Où se trouve la bibliothèque Moriset ?', 'Où se trouve la bibliothèque Morisset ?'],
  ['Où se trouve le pavillon Montpeti ?', 'Où se trouve le pavillon Montpetit ?'],
  ['Je cherche la résidence Henderso.', 'Je cherche la résidence Henderson.'],
  ['Comment aller au pavillon Lamoureu ?', 'Comment aller au pavillon Lamoureux ?'],
  ['Où se trouve serix ?', 'Où se trouve CRX ?'],
  ['Où se trouve le complexe steme ?', 'Où se trouve le complexe STEM ?'],
  ['Où se trouve le complexe thème ?', 'Où se trouve le complexe STEM ?'],
] as const){
  assert.equal(correctBuildingNames(raw,'fr'),expected);
  assert.deepEqual(suggestBuildings(expected,'fr'),[]);
}
assert.equal(correctBuildingNames('Where is Desmarai Hall?','en'),'Where is Desmarais Hall?');
assert.equal(correctBuildingNames('Where is Moriset Library?','en'),'Where is Morisset Library?');
assert.equal(correctBuildingNames('Où se trouve le pavillon Moriset pour mon cours ?','fr'),'Où se trouve le pavillon Morisset pour mon cours ?');
assert.equal(correctBuildingNames('Je veux aller au pavillon Montpeti salle 101.','fr'),'Je veux aller au pavillon Montpetit salle 101.');
assert.equal(correctBuildingNames('Where is Desmarai Hall for my exam?','en'),'Where is Desmarais Hall for my exam?');
assert.equal(correctBuildingNames('Où se trouve Moriset ? Où est Desmarai ?','fr'),'Où se trouve Morisset ? Où est Desmarais ?');
for(const raw of ['Où se trouve le système ?','Quel est le thème du cours ?','Où se trouve le site web officiel ?','Où est cet arc en ciel ?','Je travaille avec serix.','Where are the books?','Où se trouve MNT ?','Où se trouve MRN ?'])assert.equal(correctBuildingNames(raw,raw.startsWith('Where')?'en':'fr'),raw);
// Une hypothèse incomplète ne doit pas être allongée par un nom supposé.
assert.equal(correctBuildingNames('Où se trouve Moriset','fr',{provisional:true}),'Où se trouve Moriset');
assert.equal(formatTranscript('Où se trouve serix','fr',{provisional:true}),'Où se trouve CRX');
const raw='Où se trouve le pavillon Desmarai ?';
const summary=summarizeSpeechTurn([{id:'1',text:raw,language:'fr',percent:64,alternatives:[]}])!;
assert.equal(summary.text,raw);
assert.equal(summary.percent,64);
assert.ok(summary.formatted.includes('Desmarais'));
// Mesurer la couverture des règles sans assimiler cela à des essais acoustiques.
let automaticallyCorrected=0;
for(const building of campusBuildings){
  const last=[...building.fr.matchAll(/[\p{L}\p{N}]/gu)].at(-1)!.index!;
  const typo=building.fr.slice(0,last)+building.fr.slice(last+1);
  const query=`Où se trouve le bâtiment ${typo} ?`;
  const result=correctBuildingNames(query,'fr');
  const expected=`Où se trouve le bâtiment ${building.fr} ?`;
  if(normalizeBuildingKey(result)===normalizeBuildingKey(expected))automaticallyCorrected++;
  // Enlever le dernier I de phase II donne une autre phase valide : on ne peut
  // pas deviner la phase initialement voulue et on ne doit pas l'intervertir.
  if(building.codes[0]==='BSC')assert.ok(!result.includes('phase II'));
  else assert.equal(normalizeBuildingKey(result),normalizeBuildingKey(expected),building.codes[0]);
}
assert.ok(automaticallyCorrected>25);
console.log(`Correction automatique : ${automaticallyCorrected}/50 variantes textuelles correspondent à la référence ; la différence entre phases I/II n’est pas devinée.`);
