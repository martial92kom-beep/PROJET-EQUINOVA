import assert from 'node:assert/strict';
import {readSpeechAlternatives} from '../src/speechAlternatives.ts';
import {campusBuildings,vocabularyForLanguage} from '../src/speechVocabulary.ts';
const choices=readSpeechAlternatives(JSON.stringify({NBest:[
  {Display:' Où est CRX ? ',Confidence:0.86},
  {Display:'Où est CRX ?',Confidence:0.8},
  {Display:'Où est le STEM ?',Confidence:0},
  {Display:'Autre proposition',Confidence:'0.9'},
  {Display:null,Confidence:1},
  {Display:'Dernière',Confidence:2},
  {Display:'Ignorée',Confidence:1},
]}));
assert.equal(choices.length,4);
assert.deepEqual(choices[0],{text:'Où est CRX ?',percent:86});
assert.equal(choices[1].percent,0);
assert.equal(choices[2].percent,null);
assert.equal(choices[3].percent,null);
for(const value of ['bad','null','{}',JSON.stringify({NBest:3})])assert.deepEqual(readSpeechAlternatives(value),[]);
for(const language of ['fr','en','auto'] as const){
  const vocabulary=vocabularyForLanguage(language);
  for(const building of campusBuildings){
    for(const code of building.codes)assert.ok(vocabulary.includes(code));
    if(language!=='auto')assert.ok(vocabulary.includes(building[language]));
  }
  assert.equal(vocabulary.length,new Set(vocabulary).size);
  assert.ok(vocabulary.length<=500,'Garder le vocabulaire priorisé dans son budget de latence.');
  for(const building of campusBuildings){
    if(language==='auto')for(const lang of ['fr','en'] as const)assert.ok(vocabulary.includes(building[lang]));
  }
}
// Building names can be spoken in either language inside the same question.
assert.ok(vocabularyForLanguage('fr').includes('Learning Crossroads'));
assert.ok(vocabularyForLanguage('en').includes('Carrefour des apprentissages'));
console.log('Propositions vocales et vocabulaire bilingue : tests réussis.');
