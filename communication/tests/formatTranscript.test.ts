import { strict as assert } from 'node:assert';
import { formatTranscript } from '../src/formatTranscript.ts';

for (const [raw,language,expected] of [
  ['Ou.se trouve crx.', 'fr', 'Où se trouve CRX ?'],
  ['Où.se trouve CRX.', 'fr', 'Où se trouve CRX ?'],
  ['Comment aller au CRX.', 'fr', 'Comment aller au CRX ?'],
  ['Comment aller au CRX?', 'fr', 'Comment aller au CRX ?'],
  ['Where.is crx.', 'en', 'Where is CRX?'],
  ['How can I get to CRX.', 'en', 'How can I get to CRX?'],
  ['Le CRX est ouvert.', 'fr', 'Le CRX est ouvert.'],
  ['Je sais où se trouve CRX.', 'fr', 'Je sais où se trouve CRX.'],
  ['Bonjour. Où se trouve CRX.', 'fr', 'Bonjour. Où se trouve CRX.'],
  ['Visitez https://www.uottawa.ca.', 'fr', 'Visitez https://www.uottawa.ca.'],
  ['Combien coûte 3.14 unités.', 'fr', 'Combien coûte 3.14 unités.'],
  ['Où se trouvent ces RX.', 'fr', 'Où se trouvent CRX ?'],
  ['Où se trouve serix ?', 'fr', 'Où se trouve CRX ?'],
  ['Où se trouve stheme?', 'fr', 'Où se trouve STEM ?'],
  ['Où se trouve steme ?', 'fr', 'Où se trouve STEM ?'],
  ['Où se trouve le complexe thème ?', 'fr', 'Où se trouve le complexe STEM ?'],
  ['Quel est le thème du cours ?', 'fr', 'Quel est le thème du cours ?'],
  ['Où se trouve le système ?', 'fr', 'Où se trouve le système ?'],
  ['Où se trouve le pavillon serix.', 'fr', 'Où se trouve le pavillon CRX ?'],
  ['Je travaille avec serix.', 'fr', 'Je travaille avec serix.'],
  ['Le mot stheme est mal écrit.', 'fr', 'Le mot stheme est mal écrit.'],
  ['Où se trouve serix ? Où se trouve stheme?', 'fr', 'Où se trouve CRX ? Où se trouve STEM?'],
  ['', 'fr', ''],
] as const) assert.equal(formatTranscript(raw, language), expected);
console.log('Ponctuation et confusions ciblées : 23 cas validés.');
