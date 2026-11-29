import assert from 'node:assert/strict';
import {correctBuildingNames} from '../src/buildingSuggestions.ts';
import {formatTranscript} from '../src/formatTranscript.ts';
import {vocabularyForLanguage} from '../src/speechVocabulary.ts';
import {summarizeSpeechTurn,previewSpeechTurn} from '../src/speechTurn.ts';

for(const variant of ['Morriset','Morrisset','Moriset','Morisette','Morissette']){
  for(const [raw,expected,language] of [
    [variant,'Morisset','fr'],
    [`la bibliothèque ${variant}`,'la bibliothèque Morisset','fr'],
    [`Où se trouve la bibliothèque ${variant} ?`,'Où se trouve la bibliothèque Morisset ?','fr'],
    [`Où se trouvent les bibliothèques ${variant} ?`,'Où se trouvent les bibliothèques Morisset ?','fr'],
    [`Quand ferme la bibliothèque ${variant} ?`,'Quand ferme la bibliothèque Morisset ?','fr'],
    [`La bibliothèque ${variant} ouvre à 8 h.`,'La bibliothèque Morisset ouvre à 8 h.','fr'],
    [`Comment aller à la bibliothèque ${variant} ?`,'Comment aller à la bibliothèque Morisset ?','fr'],
    [`Where is ${variant} Library?`,'Where is Morisset Library?','en'],
    [`${variant} Library`,'Morisset Library','en'],
    [`What are the hours of ${variant} Library?`,'What are the hours of Morisset Library?','en'],
  ] as const)assert.equal(correctBuildingNames(raw,language),expected,raw);
  assert.equal(formatTranscript(`Où se trouve la bibliothèque ${variant}.`,'fr'), 'Où se trouve la bibliothèque Morisset ?');
}
assert.equal(formatTranscript('Où se trouve la bibliothèque Morriset.','fr',{provisional:true}), 'Où se trouve la bibliothèque Morisset.');
// Sorties réellement signalées au microphone. La même correction doit apparaître
// pendant la prise, dans le résultat final et dans les deux questions réunies.
for(const variant of ['Maurice','mauricé','mauricien','Morrissey','Morissey']){
  for(const raw of [`Où se trouve la bibliothèque ${variant} ?`,`la bibliothèque ${variant}`,`Quand ferme la bibliothèque ${variant} ?`,`Où se trouvent les bibliothèques ${variant} ?`]){
    const expected=raw.replace(variant,'Morisset');
    assert.equal(correctBuildingNames(raw,'fr'),expected,raw);
    assert.equal(correctBuildingNames(raw,'fr',{provisional:true}),expected,raw);
  }
  assert.equal(correctBuildingNames(`Where is ${variant} Library?`,'en'),'Where is Morisset Library?');
  assert.equal(correctBuildingNames(`${variant} Library`,'en'),'Morisset Library');
  for(const [raw,language] of [
    [`Où se trouve le bâtiment ${variant} ?`,'fr'],
    [`Où se trouve le pavillon ${variant} ?`,'fr'],
    [`Comment aller au bâtiment ${variant} ?`,'fr'],
    [`Je cherche le pavillon ${variant}.`,'fr'],
    [`Où je peux trouver le bâtiment ${variant} ?`,'fr'],
    [`Où je peux trouver la bibliothèque ${variant} ?`,'fr'],
    [`Où puis-je trouver le pavillon ${variant} ?`,'fr'],
    [`Où est-ce que je peux trouver le bâtiment ${variant} ?`,'fr'],
    [`le bâtiment ${variant}`,'fr'],
    [`le pavillon ${variant}`,'fr'],
    [`Where is the ${variant} building?`,'en'],
    [`Where is ${variant} Hall?`,'en'],
    [`Take me to the ${variant} building.`,'en'],
    [`${variant} building`,'en'],
    [`${variant} Hall`,'en'],
  ] as const){
    const expected=raw.replace(variant,'Morisset');
    assert.equal(correctBuildingNames(raw,language),expected,raw);
    assert.equal(previewSpeechTurn('',[],raw,language).text,expected,raw);
    const result=summarizeSpeechTurn([{id:raw,text:raw,language,percent:64,alternatives:[]}])!;
    assert.equal(result.formatted,expected.replace('bibliothèque Morisset','Bibliothèque Morisset'),raw);
    assert.equal(result.text,raw);
    assert.equal(result.percent,64);
  }
  assert.equal(formatTranscript(`Où je peux trouver le bâtiment ${variant}.`,'fr'), 'Où je peux trouver le bâtiment Morisset ?');
  for(const raw of [variant,`Où se trouve ${variant} ?`,`Je cherche ${variant}.`,`Le professeur ${variant} travaille à la bibliothèque.`,`Où se trouve la bibliothèque de ${variant} ?`,`Où se trouve le bureau de ${variant} ?`,`Je cherche ${variant} dans le bâtiment.`,`la ${variant}`]){
    assert.equal(correctBuildingNames(raw,'fr'),raw,raw);
  }
}
const reported='Où se trouve la bibliothèque Maurice ? Où se trouve la bibliothèque mauricé ?';
const corrected='Où se trouve la bibliothèque Morisset ? Où se trouve la bibliothèque Morisset ?';
assert.equal(formatTranscript(reported,'fr'),corrected);
assert.equal(previewSpeechTurn('',[],reported,'fr').text,corrected);
const summary=summarizeSpeechTurn([{id:'morisset',text:reported,language:'fr',percent:64,alternatives:[]}])!;
assert.equal(summary.formatted,'Où se trouve la Bibliothèque Morisset ? Où se trouve la Bibliothèque Morisset ?');
assert.equal(summary.text,reported);
assert.equal(summary.percent,64);
const newReport='Où je peux trouver le bâtiment mauricé? Où je peux trouver la bibliothèque mauricien?';
const newExpected='Où je peux trouver le bâtiment Morisset? Où je peux trouver la bibliothèque Morisset?';
assert.equal(formatTranscript(newReport,'fr'),newExpected);
assert.equal(previewSpeechTurn('',[],newReport,'fr').text,newExpected);
for(const raw of ['Je connais un étudiant mauricien.','Où je peux trouver un restaurant mauricien ?','Un architecte mauricien a conçu le bâtiment.','Je sais où je peux trouver Maurice.']){
  assert.equal(formatTranscript(raw,'fr'),raw,raw);
}
for(const raw of ['Je parle avec Morissette.','Morriset est mon professeur.','La bibliothèque offre un service.','Where is Maurice?','Où se trouve la bibliothèque municipale ?']){
  assert.equal(correctBuildingNames(raw,raw.startsWith('Where')?'en':'fr'),raw,raw);
}
assert.equal(formatTranscript('Ou.se trouve la bibliothèque morrissey et le complexe thème.','fr'),'Où se trouve la bibliothèque Morisset et le complexe STEM ?');
for(const raw of ['Je vais écouter Morrissey.','Where is Morrissey?','Le professeur Morrissey travaille à la bibliothèque.'])assert.equal(correctBuildingNames(raw,raw.startsWith('Where')?'en':'fr'),raw);
for(const language of ['fr','en','auto'] as const){
  const hints=vocabularyForLanguage(language);
  assert.ok(hints.includes('Morisset'));
  assert.ok(hints.every(phrase=>!/Morriset|Morrisset|Moriset(?:\b|te)|Morissette|Maurice|mauricien/iu.test(phrase)), 'Ne pas favoriser les graphies erronées dans Azure.');
}
console.log('Morisset : variantes proches, sorties Maurice / mauricé, contextes bibliothèque / bâtiment / pavillon / building / Hall, texte brut et faux positifs vérifiés.');
