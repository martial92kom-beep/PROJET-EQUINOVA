import assert from 'node:assert/strict';
import {campusBuildings} from '../src/speechVocabulary.ts';
import {buildingsForMap,campusMapLinks,locationForBuilding,kioskLocation} from '../src/buildingLocations.ts';

for(const building of campusBuildings){
 for(const language of ['fr','en'] as const){
  const prefix=language==='fr'?'Où se trouve ':'Where is ';
  for(const name of [building[language],...building.codes]){
   const places=buildingsForMap(prefix+name+' ?',language);
   assert.ok(places.some(p=>p.code===building.codes[0]),`${language} ${name}: ${places.map(p=>p.code)}`);
   assert.equal(places.filter(p=>p.code===building.codes[0]).length,1);
  }
 }
 const location=locationForBuilding(building);
 const links=campusMapLinks(location,'fr');
 assert.equal(new URL(links.embed).origin,'https://maps.google.com');
 if(location.code==='CRX'){
  assert.equal(new URL(links.embed).searchParams.get('q'),location.query);
  assert.equal(new URL(links.embed).searchParams.has('saddr'),false,'Do not request a route from CRX to itself.');
 }else{
  assert.equal(new URL(links.embed).searchParams.get('saddr'),kioskLocation.query);
  assert.equal(new URL(links.embed).searchParams.get('daddr'),location.query);
  assert.equal(new URL(links.embed).searchParams.get('dirflg'),'w');
 }
 assert.ok(location.query.includes('University of Ottawa'));
 assert.equal(new URL(links.directions).searchParams.get('destination'),location.query);
 assert.equal(new URL(links.directions).searchParams.get('travelmode'),'walking');
 assert.equal(new URL(links.directions).searchParams.get('origin'),kioskLocation.query,'Every route starts at the team-confirmed CRX kiosk.');
}
for(const [query,code] of [
 ['Où est la bibliothèque mauricé ?','MRT'],
 ['Où est le pavillon Desmarets ?','DMS'],
 ['Where is the STEM complex?','STM'],
 ['Où est le bâtiment cé er ix ?','CRX'],
 ['Find Desmarais Hall','DMS'],['Je voudrais trouver le pavillon Desmarais','DMS'],['CRX','CRX'],['STEM','STM'],['Where is Learning Crossroads?','CRX'],
 ['Comment aller au pavillon Roger Guindon ?','RGN'],
] as const)assert.ok(buildingsForMap(query,query.startsWith('Where')?'en':'fr').some(p=>p.code===code),query);
assert.deepEqual(buildingsForMap('Où se trouvent CRX et STEM ?','fr').map(p=>p.code),['CRX','STM']);
for(const query of ['Bonjour','Quel est le prix du repas ?','Quels services offre le CRX ?','Where is the website?','Où est le site web officiel ?','Où est cet arc en ciel ?','Quels sont les horaires de Morisset ?','Where is the main library?','Où est le bâtiment inconnu ?','https://example.com/CRX','Pas de carte pour CRX','Where is room 740?','Où est la salle 99 ?'])assert.deepEqual(buildingsForMap(query,query.startsWith('Where')?'en':'fr'),[],query);
assert.equal(buildingsForMap('Où est le CRX ?','fr')[0].address,'100 Louis-Pasteur Private, Ottawa, ON K1N 6N5');
assert.equal(campusMapLinks(locationForBuilding(campusBuildings[0]),'en').embed.includes('hl=en'),true);
console.log('Maps: all 50 buildings, names/codes FR/EN, corrections, multiple destinations, safe URLs and non-location questions verified.');
