import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {footprintLabelPoint,pointInFootprint,uniqueLabelBuildings,placeCampusLabels,rectsOverlap,type ProjectedCampusLabel} from '../src/campusLabelLayout.ts';
import type {Campus3DData,CampusFootprint,CampusPoint} from '../src/campus3d.ts';

const courtyard:CampusPoint[]=[[0,0],[6,0],[6,6],[4,6],[4,2],[2,2],[2,6],[0,6],[0,0]];
assert.ok(pointInFootprint(footprintLabelPoint(courtyard),courtyard),'A label stays on a concave building, not in its courtyard.');
const square:CampusPoint[]=[[0,0],[10,0],[10,10],[0,10],[0,0]];
assert.deepEqual(footprintLabelPoint(square),[5,5]);
const base:CampusFootprint={id:1,code:'BRS',height:10,estimatedHeight:true,ring:square};
const data:Campus3DData=JSON.parse(readFileSync(new URL('../public/campus3d/campus.json',import.meta.url),'utf8'));
const all=uniqueLabelBuildings(data.buildings,data.destinations,['CRX','DMS']);
assert.equal(new Set(all.map(b=>b.code)).size,all.length,'Only one label per building code, even for multi-part complexes.');
assert.ok(all.every(b=>b.code!=='CRX'&&b.code!=='DMS'),'Origin and destination do not also get a neighbour label.');
assert.equal(uniqueLabelBuildings([base,{...base,id:2}],{BRS:{...data.destinations.BRS,buildingId:2}},[])[0].id,2);
for(const building of all)assert.ok(pointInFootprint(footprintLabelPoint(building.ring),building.ring),`Anchor inside ${building.code}`);

const viewport={width:448,height:430};
const blocked=[{x:12,y:10,width:260,height:36},{x:12,y:335,width:355,height:68},{x:390,y:275,width:45,height:125}];
const labels:ProjectedCampusLabel[]=[
  {id:'origin',x:224,y:170,width:146,height:28,priority:2},
  {id:'destination',x:226,y:171,width:55,height:30,priority:3},
  {id:'neighbour-a',x:221,y:172,width:40,height:22,priority:1},
  {id:'neighbour-b',x:240,y:180,width:40,height:22,priority:1},
  {id:'edge',x:3,y:250,width:150,height:28,priority:2},
  {id:'controls',x:410,y:320,width:40,height:22,priority:1},
];
const placements=placeCampusLabels(labels,viewport,blocked);
assert.ok(placements.some(p=>p.id==='origin'));assert.ok(placements.some(p=>p.id==='destination'));
for(const p of placements){
  assert.ok(p.x>=6&&p.y>=6&&p.x+p.width<=442&&p.y+p.height<=424,'No clipped labels.');
  assert.ok(!blocked.some(rect=>rectsOverlap(rect,p)),'Labels avoid the HUD, route card and touch controls.');
  assert.ok(!placements.some(other=>other!==p&&rectsOverlap(other,p)),'No overlapping labels.');
}
const again=placeCampusLabels(labels.map(label=>({...label,previousSlot:placements.find(p=>p.id===label.id)?.slot})),viewport,blocked);
assert.deepEqual(again,placements,'Repeated frames retain their label positions.');
assert.deepEqual(placeCampusLabels([{id:'hidden',x:-100,y:30,width:40,height:22,priority:1}],viewport,blocked),[]);
assert.deepEqual(placeCampusLabels([{id:'zero',x:30,y:30,width:0,height:0,priority:1}],viewport,blocked),[]);
console.log('Campus labels: duplicate codes, concave footprints, overlapping pins, screen edges, controls and stable placement verified.');
