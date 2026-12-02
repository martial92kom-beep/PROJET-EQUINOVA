import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pointOnRoute,routeLength,routeBounds,walkingEstimate,type Campus3DData,type CampusPoint} from '../src/campus3d.ts';

assert.equal(routeLength([[0,0],[3,4],[6,8]]),10);
const corner:CampusPoint[]=[[0,0],[10,0],[10,10]];
assert.deepEqual(pointOnRoute(corner,0).point,[0,0]);
assert.deepEqual(pointOnRoute(corner,.25).point,[5,0]);
assert.deepEqual(pointOnRoute(corner,.5).point,[10,0]);
assert.deepEqual(pointOnRoute(corner,.75).point,[10,5]);
assert.deepEqual(pointOnRoute(corner,2).point,[10,10]);
assert.deepEqual(pointOnRoute(corner,-1).point,[0,0]);
assert.deepEqual(pointOnRoute(corner,NaN).point,[0,0]);
assert.deepEqual(pointOnRoute([[1,1],[1,1],[1,4]],.5).point,[1,2.5]);
assert.deepEqual(pointOnRoute([[2,3]],1).point,[2,3]);
assert.ok(Number.isFinite(routeBounds([],0).minX));
assert.equal(walkingEstimate(330,'fr').minutes,5);
assert.equal(walkingEstimate(1200,'fr').distance,'1,2 km');
assert.equal(walkingEstimate(1200,'en').distance,'1.2 km');

const data:Campus3DData=JSON.parse(readFileSync(new URL('../public/campus3d/campus.json',import.meta.url),'utf8'));
assert.equal(data.origin.code,'CRX');assert.equal(data.licence,'ODbL-1.0');
assert.ok(data.buildings.length>1000);assert.ok(data.trees.length>100);
for(const code of ['CRX','STM','STE','MRT','DMS','TBT','CBY','MNO','MNT','UCU','HGN','MHN','FSS','ANX','FRL'])assert.ok(data.destinations[code],`${code} has a genuinely mapped route.`);
// Every animated segment must actually exist in the downloaded OSM network.
// No fabricated straight connector or spline may cut a corner.
const key=(point:CampusPoint)=>point.join(',');
const edges=new Set<string>(),ways=new Set<number>();
for(const way of data.ways){ways.add(way.id);for(let i=1;i<way.points.length;i++){
  edges.add(key(way.points[i-1])+'|'+key(way.points[i]));edges.add(key(way.points[i])+'|'+key(way.points[i-1]));
}}
for(const [code,route] of Object.entries(data.destinations)){
  assert.deepEqual(route.route[0],data.origin.entrance,`${code}: fixed CRX departure`);
  assert.deepEqual(route.route.at(-1),route.entrance,`${code}: mapped arrival point`);
  assert.ok(route.wayIds.every(id=>ways.has(id)),`${code}: source ways exist`);
  assert.ok(Math.abs(routeLength(route.route)-route.meters)<.12,`${code}: measured distance`);
  assert.ok(route.route.every(point=>point.length===2&&point.every(Number.isFinite)));
  for(let i=1;i<route.route.length;i++)assert.ok(edges.has(key(route.route[i-1])+'|'+key(route.route[i])),`${code}: no imaginary link`);
}
assert.equal(data.destinations.CRX.meters,0);assert.equal(data.destinations.CRX.route.length,1);
assert.equal(data.destinations['740'],undefined,'A distant campus without a local model uses the real 2D route.');
console.log(`Campus 3D: ${Object.keys(data.destinations).length} CRX routes follow OSM ways; lengths, corners, arrival, estimates and remote-campus fallback verified.`);
