import assert from 'node:assert/strict';
import {suggestBuildings} from '../src/buildingSuggestions.ts';
import {measureLevel} from '../src/microphoneLevel.ts';
import {vocabularyForLanguage} from '../src/speechVocabulary.ts';
for(const text of ['Où se trouve steme ?','Où se trouve le complexe stheme ?','Où se trouve le système ?'])assert.match(suggestBuildings(text,'fr')[0]?.label||'',/^STEM/);
assert.match(suggestBuildings('Où se trouve serix ?','fr')[0]?.label||'',/^CRX/);
assert.match(suggestBuildings('Où est Moriset ?','fr')[0]?.label||'',/Morisset/);
assert.match(suggestBuildings('Where is Moriset Library?','en')[0]?.label||'',/Morisset/);
for(const text of ['Où se trouve CRX ?','Où se trouve STEM ?','Explique le système.','Quel est le thème du cours ?','Où se trouve blablazzzzzz ?','Où se trouve CRX ? Et STEM ?'])assert.deepEqual(suggestBuildings(text,'fr'),[]);
assert.equal(measureLevel(new Float32Array()).dbfs,-100);
assert.equal(measureLevel(new Float32Array([0,0])).peak,0);
assert.equal(measureLevel(new Float32Array([1,-1])).dbfs,0);
assert.ok(Math.abs(measureLevel(new Float32Array([.5,-.5])).dbfs+6.0206)<.001);
for(const language of ['fr','en','auto'] as const){const terms=vocabularyForLanguage(language);assert.ok(terms.length<2000);assert.equal(terms.length,new Set(terms).size);}
console.log('Suggestions des bâtiments et mesure du niveau micro : tests réussis.');
