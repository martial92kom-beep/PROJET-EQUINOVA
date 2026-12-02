// Coordinates are local metres: east (x), south (z). Geographic data is OSM,
// supplied locally; rendering never asks for the visitor's location.
export type CampusPoint=[number,number];
export type CampusFootprint={id:number;ring:CampusPoint[];height:number;estimatedHeight:boolean;code?:string;name?:string};
export type CampusWay={id:number;points:CampusPoint[];kind:string;name?:string;width:number};
export type CampusDestination={point:CampusPoint;entrance:CampusPoint;buildingId?:number;route:CampusPoint[];meters:number;steps:boolean;wayIds:number[]};
export type Campus3DData={version:1;source:string;licence:string;attribution:string;downloaded:string;projection:{lat:number;lon:number};origin:{code:'CRX';point:CampusPoint;entrance:CampusPoint;buildingId:number};buildings:CampusFootprint[];ways:CampusWay[];green:CampusPoint[][];water:CampusPoint[][];trees:CampusPoint[];destinations:Record<string,CampusDestination>};

let dataPromise:Promise<Campus3DData>|undefined;
export function loadCampus3D():Promise<Campus3DData>{
  return dataPromise??=fetch(new URL('campus3d/campus.json',document.baseURI).href,{signal:AbortSignal.timeout(12000)}).then(async response=>{
    if(!response.ok)throw new Error('Campus data unavailable');
    const data:Campus3DData=await response.json();
    if(data.version!==1||data.origin?.code!=='CRX'||!data.destinations||!data.buildings?.length)throw new Error('Invalid campus data');
    return data;
  }).catch(error=>{dataPromise=undefined;throw error;});
}
export const distance2D=(a:CampusPoint,b:CampusPoint)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
export function routeLength(points:CampusPoint[]){return points.slice(1).reduce((sum,point,i)=>sum+distance2D(points[i],point),0);}

// Arc-length interpolation preserves corners: never smooth a walking route
// through a building or cut across the street when animating the marker.
export function pointOnRoute(points:CampusPoint[],progress:number):{point:CampusPoint;direction:CampusPoint}{
  if(!points.length)return {point:[0,0],direction:[0,-1]};
  let remaining=Math.max(0,Math.min(1,Number.isFinite(progress)?progress:0))*routeLength(points);
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],length=distance2D(a,b);
    if(length===0)continue;
    if(remaining<=length||i===points.length-1){
      const t=Math.min(1,remaining/length);
      return {point:[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],direction:[(b[0]-a[0])/length,(b[1]-a[1])/length]};
    }
    remaining-=length;
  }
  return {point:points[points.length-1],direction:[0,-1]};
}
export function routeBounds(points:CampusPoint[],padding=65){
  if(!points.length)points=[[0,0]];
  const x=points.map(p=>p[0]),z=points.map(p=>p[1]);
  return {minX:Math.min(...x)-padding,maxX:Math.max(...x)+padding,minZ:Math.min(...z)-padding,maxZ:Math.max(...z)+padding};
}
export function walkingEstimate(meters:number,language:'fr'|'en'){
  const minutes=Math.max(1,Math.ceil(meters/75));
  const distance=meters>=1000?`${(meters/1000).toFixed(1).replace('.',language==='fr'?',':'.')} km`:`${Math.round(meters/5)*5} m`;
  return {minutes,distance,label:language==='fr'?`Environ ${minutes} min à pied · ${distance}`:`About ${minutes} min walk · ${distance}`};
}
