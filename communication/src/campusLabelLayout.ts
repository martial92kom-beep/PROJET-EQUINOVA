import type {CampusFootprint,CampusPoint,CampusDestination} from './campus3d.ts';

export type LabelRect={x:number;y:number;width:number;height:number};
export type ProjectedCampusLabel={id:string;x:number;y:number;width:number;height:number;priority:number;previousSlot?:number};
export type CampusLabelPlacement=LabelRect&{id:string;slot:number;anchorX:number;anchorY:number};
export function rectsOverlap(a:LabelRect,b:LabelRect,gap=0){
  return a.x<b.x+b.width+gap&&a.x+a.width+gap>b.x&&a.y<b.y+b.height+gap&&a.y+a.height+gap>b.y;
}
export function polygonArea(ring:CampusPoint[]){
  let area=0;
  for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length];area+=a[0]*b[1]-b[0]*a[1];}
  return Math.abs(area)/2;
}
export function pointInFootprint(point:CampusPoint,ring:CampusPoint[]){
  let inside=false;
  for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length];
    if((a[1]>point[1])!==(b[1]>point[1])&&point[0]<(b[0]-a[0])*(point[1]-a[1])/(b[1]-a[1])+a[0])inside=!inside;
  }
  return inside;
}
// An arithmetic average can sit in the courtyard of an L/U-shaped building.
// Prefer its area centroid; otherwise take the centre of an interior span.
export function footprintLabelPoint(ring:CampusPoint[]):CampusPoint{
  if(!ring.length)return [0,0];
  let twiceArea=0,cx=0,cy=0;
  for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length],cross=a[0]*b[1]-b[0]*a[1];
    twiceArea+=cross;cx+=(a[0]+b[0])*cross;cy+=(a[1]+b[1])*cross;
  }
  const minX=Math.min(...ring.map(p=>p[0])),maxX=Math.max(...ring.map(p=>p[0]));
  const minY=Math.min(...ring.map(p=>p[1])),maxY=Math.max(...ring.map(p=>p[1]));
  const centroid:CampusPoint=Math.abs(twiceArea)>1e-8?[cx/(3*twiceArea),cy/(3*twiceArea)]:[(minX+maxX)/2,(minY+maxY)/2];
  if(pointInFootprint(centroid,ring))return centroid;
  const middle:CampusPoint=[(minX+maxX)/2,(minY+maxY)/2];
  if(pointInFootprint(middle,ring))return middle;
  let result=ring[0],best=-1;
  for(const ratio of [.5,.25,.75,.125,.875]){
    const y=minY+(maxY-minY)*ratio,x:number[]=[];
    for(let i=0;i<ring.length;i++){
      const a=ring[i],b=ring[(i+1)%ring.length];
      if((a[1]>y)!==(b[1]>y))x.push(a[0]+(y-a[1])*(b[0]-a[0])/(b[1]-a[1]));
    }
    x.sort((a,b)=>a-b);
    for(let i=1;i<x.length;i+=2)if(x[i]-x[i-1]>best){best=x[i]-x[i-1];result=[(x[i]+x[i-1])/2,y];}
  }
  return result;
}

// A complex can consist of several OSM polygons carrying the same short code.
// Keep one label, preferring the catalogue's actual destination footprint.
export function uniqueLabelBuildings(buildings:CampusFootprint[],destinations:Record<string,CampusDestination>,excludedCodes:string[]){
  const excluded=new Set(excludedCodes),chosen=new Map<string,CampusFootprint>();
  for(const building of buildings){
    if(!building.code||excluded.has(building.code))continue;
    const previous=chosen.get(building.code),preferred=destinations[building.code]?.buildingId;
    if(!previous||building.id===preferred||(previous.id!==preferred&&polygonArea(building.ring)>polygonArea(previous.ring)))chosen.set(building.code,building);
  }
  return [...chosen.values()].sort((a,b)=>a.code!.localeCompare(b.code!));
}

export function placeCampusLabels(labels:ProjectedCampusLabel[],viewport:{width:number;height:number},blocked:LabelRect[]=[]):CampusLabelPlacement[]{
  const placed:CampusLabelPlacement[]=[],seen=new Set<string>(),margin=6;
  for(const label of [...labels].sort((a,b)=>b.priority-a.priority||a.id.localeCompare(b.id))){
    const {x,y,width,height}=label;
    if(seen.has(label.id)||![x,y,width,height].every(Number.isFinite)||width<=0||height<=0||width>viewport.width-2*margin||height>viewport.height-2*margin||x<0||y<0||x>viewport.width||y>viewport.height)continue;
    seen.add(label.id);
    const slots=[
      [x-width/2,y-height-7],[x+9,y-height/2],[x-width-9,y-height/2],
      [x-width/2,y+9],[x-width-7,y-height-10],[x+7,y-height-10],
      [x-width/2,y-height*2-17],[x-width/2,y+height+17],
    ];
    const order=slots.map((_,index)=>index);
    if(label.previousSlot!==undefined&&order.includes(label.previousSlot)){order.splice(order.indexOf(label.previousSlot),1);order.unshift(label.previousSlot);}
    for(const slot of order){
      let [left,top]=slots[slot];
      if(label.priority>1){left=Math.max(margin,Math.min(viewport.width-width-margin,left));top=Math.max(margin,Math.min(viewport.height-height-margin,top));}
      const rect={x:left,y:top,width,height};
      if(left<margin||top<margin||left+width>viewport.width-margin||top+height>viewport.height-margin)continue;
      const gap=slot===label.previousSlot?4:6;
      if([...blocked,...placed].some(other=>rectsOverlap(rect,other,gap)))continue;
      placed.push({...rect,id:label.id,slot,anchorX:x,anchorY:y});break;
    }
  }
  return placed;
}
