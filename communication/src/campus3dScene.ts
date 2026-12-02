import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {pointOnRoute,routeBounds,type Campus3DData,type CampusDestination,type CampusPoint} from './campus3d';
import {footprintLabelPoint,uniqueLabelBuildings,placeCampusLabels,type ProjectedCampusLabel,type LabelRect} from './campusLabelLayout';

export type CampusScene={dispose:()=>void;replay:()=>void;recenter:()=>void;zoom:(factor:number)=>void;pause:(value:boolean)=>void};
type SceneOptions={host:HTMLDivElement;labels:HTMLDivElement;data:Campus3DData;destination:CampusDestination;code:string;language:'fr'|'en';mode?:'3d'|'2d';reducedMotion:boolean;onProgress:(value:number)=>void;onFailure:()=>void};

const vector=(point:CampusPoint,y=0)=>new THREE.Vector3(point[0],y,point[1]);
function shape(points:CampusPoint[]){return new THREE.Shape(points.map(([x,z])=>new THREE.Vector2(x,-z)));}
function strip(points:CampusPoint[],width:number,y:number){
  const vertices:number[]=[];
  for(let i=1;i<points.length;i++){
    const [ax,az]=points[i-1],[bx,bz]=points[i],length=Math.hypot(bx-ax,bz-az);
    if(length<.01)continue;
    const dx=-(bz-az)/length*width/2,dz=(bx-ax)/length*width/2;
    vertices.push(ax+dx,y,az+dz,ax-dx,y,az-dz,bx+dx,y,bz+dz,ax-dx,y,az-dz,bx-dx,y,bz-dz,bx+dx,y,bz+dz);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geometry.computeVertexNormals();
  return geometry;
}

export function createCampusScene(options:SceneOptions):CampusScene{
  const {host,labels,data,destination,code,language,reducedMotion,onProgress,onFailure}=options;
  const flat=options.mode==='2d';
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.65));
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.24;
  renderer.shadowMap.enabled=!flat;renderer.shadowMap.type=THREE.PCFShadowMap;
  renderer.domElement.setAttribute('aria-label',flat?(language==='fr'?'Plan du campus. Glissez pour déplacer, pincez pour zoomer.':'Campus map. Drag to pan, pinch to zoom.'):(language==='fr'?'Campus en trois dimensions. Glissez pour tourner, pincez pour zoomer.':'Three-dimensional campus. Drag to rotate, pinch to zoom.'));
  renderer.domElement.setAttribute('role','img');
  host.append(renderer.domElement);
  const scene=new THREE.Scene();scene.background=new THREE.Color('#eaf0ed');
  scene.fog=new THREE.Fog('#eaf0ed',950,2400);
  const camera=new THREE.PerspectiveCamera(36,1,1,6000);
  const controls=new OrbitControls(camera,renderer.domElement);
  controls.enableDamping=true;controls.dampingFactor=.065;controls.maxPolarAngle=Math.PI*.43;controls.minPolarAngle=.18;
  controls.minDistance=85;controls.maxDistance=2400;controls.enablePan=true;controls.screenSpacePanning=false;
  controls.touches.ONE=THREE.TOUCH.ROTATE;controls.touches.TWO=THREE.TOUCH.DOLLY_PAN;
  if(flat){controls.enableRotate=false;controls.minPolarAngle=.0001;controls.maxPolarAngle=.0001;controls.touches.ONE=THREE.TOUCH.PAN;controls.mouseButtons.LEFT=THREE.MOUSE.PAN;}
  const hemisphere=new THREE.HemisphereLight('#ffffff','#a8b9ad',2.15);scene.add(hemisphere);
  const sun=new THREE.DirectionalLight('#fff5e6',3.2);sun.position.set(-320,650,180);sun.castShadow=true;
  sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.45;sun.shadow.bias=-.00006;
  const bounds=routeBounds([...destination.route,data.origin.point,destination.point],220);
  const centre=new THREE.Vector3((bounds.minX+bounds.maxX)/2,0,(bounds.minZ+bounds.maxZ)/2);
  sun.target.position.copy(centre);scene.add(sun.target);scene.add(sun);
  const shadowExtent=Math.max(400,bounds.maxX-bounds.minX,bounds.maxZ-bounds.minZ)*.65;
  Object.assign(sun.shadow.camera,{left:-shadowExtent,right:shadowExtent,top:shadowExtent,bottom:-shadowExtent,near:1,far:2000});
  sun.position.add(centre);sun.shadow.camera.updateProjectionMatrix();
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(5000,5000),new THREE.MeshStandardMaterial({color:'#e6ece7',roughness:1}));
  ground.rotation.x=-Math.PI/2;ground.position.y=-.25;ground.receiveShadow=true;scene.add(ground);
  const materials=new Map<string,THREE.MeshStandardMaterial>();
  const material=(color:string)=>{if(!materials.has(color))materials.set(color,new THREE.MeshStandardMaterial({color,roughness:.78,metalness:.02,side:THREE.DoubleSide}));return materials.get(color)!;};
  const buckets=new Map<string,THREE.BufferGeometry[]>();
  const addGeometry=(color:string,geometry:THREE.BufferGeometry)=>{if(!buckets.has(color))buckets.set(color,[]);buckets.get(color)!.push(geometry);};
  const inRange=(point:CampusPoint,extra=140)=>point[0]>bounds.minX-extra&&point[0]<bounds.maxX+extra&&point[1]>bounds.minZ-extra&&point[1]<bounds.maxZ+extra;
  for(const park of data.green){if(!park.some(p=>inRange(p)))continue;const geometry=new THREE.ShapeGeometry(shape(park));geometry.rotateX(-Math.PI/2);geometry.translate(0,.07,0);addGeometry('#c6dac7',geometry);}
  for(const water of data.water){if(!water.some(p=>inRange(p)))continue;const geometry=new THREE.ShapeGeometry(shape(water));geometry.rotateX(-Math.PI/2);geometry.translate(0,.08,0);addGeometry('#8fb9ba',geometry);}
  const walks=new Set(['footway','path','pedestrian','steps','cycleway']);
  for(const way of data.ways){
    if(!way.points.some(p=>inRange(p)))continue;
    const walk=walks.has(way.kind);
    addGeometry(walk?'#f6f5ed':'#c7cfcc',strip(way.points,way.width,.12));
    if(!walk)addGeometry('#edf0eb',strip(way.points,Math.max(.35,way.width-1.4),.145));
  }
  for(const building of data.buildings){
    if(!building.ring.some(p=>inRange(p)))continue;
    const origin=building.id===data.origin.buildingId,selected=building.id===destination.buildingId;
    const color=selected&&!origin?'#921e43':origin?'#217a79':building.code?'#d5d9d4':'#e0e2db';
    const height=flat ? 0.6 : building.height;
    const geometry=new THREE.ExtrudeGeometry(shape(building.ring),{depth:height,bevelEnabled:false,steps:1});
    geometry.rotateX(-Math.PI/2);addGeometry(color,geometry);
    const roof=new THREE.ShapeGeometry(shape(building.ring));roof.rotateX(-Math.PI/2);roof.translate(0,height+.08,0);
    addGeometry(selected&&!origin?'#b94969':origin?'#449d96':building.code?'#f4f3e9':'#eeeee5',roof);
    // Thin roof silhouettes make real footprints legible at kiosk scale.
    const outline=strip(building.ring,.45,height+.11);addGeometry(selected?'#dba0af':'#fcfcf6',outline);
  }
  for(const [color,geometries] of buckets){
    const combined=mergeGeometries(geometries.map(g=>g.index?g.toNonIndexed():g),false);
    if(combined){const mesh=new THREE.Mesh(combined,material(color));mesh.castShadow=!['#c6dac7','#8fb9ba','#f6f5ed','#c7cfcc','#edf0eb'].includes(color);mesh.receiveShadow=true;scene.add(mesh);}
    for(const geometry of geometries)geometry.dispose();
  }
  const trees=data.trees.filter(p=>inRange(p,40));
  if(trees.length){
    const crowns=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.9,1),material('#79a889'),trees.length);
    const trunks=new THREE.InstancedMesh(new THREE.CylinderGeometry(.35,.5,4,5),material('#887d68'),trees.length);
    const dummy=new THREE.Object3D();
    trees.forEach((point,i)=>{const size=.8+(i%7)*.1;dummy.position.copy(vector(point,5.2));dummy.scale.set(size,1.15*size,size);dummy.rotation.y=i*1.618;dummy.updateMatrix();crowns.setMatrixAt(i,dummy.matrix);dummy.position.y=2;dummy.scale.setScalar(1);dummy.updateMatrix();trunks.setMatrixAt(i,dummy.matrix);});
    crowns.castShadow=true;trunks.castShadow=true;scene.add(crowns,trunks);
  }
  // All route points are vertices of the mapped pedestrian network. This is
  // a visual playback, not the visitor's real-time GPS position.
  const route=destination.route;
  const routeHalo=new THREE.Mesh(strip(route,7,.27),new THREE.MeshBasicMaterial({color:'#ffffff',side:THREE.DoubleSide,transparent:true,opacity:.96,depthWrite:false}));scene.add(routeHalo);
  const routeMesh=new THREE.Mesh(strip(route,3.9,.32),new THREE.MeshBasicMaterial({color:'#00a8b4',side:THREE.DoubleSide,toneMapped:false}));scene.add(routeMesh);
  const travelMesh=new THREE.Mesh(strip(route,4,.37),new THREE.MeshBasicMaterial({color:'#036f78',side:THREE.DoubleSide,toneMapped:false}));scene.add(travelMesh);
  const marker=new THREE.Group();
  const disc=new THREE.Mesh(new THREE.CylinderGeometry(3.8,3.8,.65,24),material('#ffffff'));disc.position.y=.6;marker.add(disc);
  const arrowShape=new THREE.Shape([new THREE.Vector2(0,4.7),new THREE.Vector2(3.5,-3.1),new THREE.Vector2(0,-1.5),new THREE.Vector2(-3.5,-3.1)]);
  const arrow=new THREE.Mesh(new THREE.ExtrudeGeometry(arrowShape,{depth:1.1,bevelEnabled:true,bevelSize:.3,bevelThickness:.3,bevelSegments:1}),material('#007f8a'));
  arrow.rotation.x=-Math.PI/2;arrow.position.y=1.3;marker.add(arrow);scene.add(marker);
  const pins:THREE.Group[]=[];
  const stops:Array<[CampusPoint,string]>=code==='CRX'?[[data.origin.entrance,'#218c80']]:[[data.origin.entrance,'#218c80'],[destination.entrance,'#961c42']];
  for(const [point,color] of stops){
    const pin=new THREE.Group();pin.position.copy(vector(point,.45));
    const ring=new THREE.Mesh(new THREE.RingGeometry(5.5,7.2,40),new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide,transparent:true,opacity:.5}));ring.rotation.x=-Math.PI/2;pin.add(ring);
    const stem=new THREE.Mesh(new THREE.CylinderGeometry(.65,.65,14,10),material(color));stem.position.y=7;pin.add(stem);
    const ball=new THREE.Mesh(new THREE.SphereGeometry(3.3,20,12),material(color));ball.position.y=15;pin.add(ball);scene.add(pin);pins.push(pin);
  }
  const labelLines=document.createElementNS('http://www.w3.org/2000/svg','svg');
  labelLines.classList.add('ic-campus-label-lines');labelLines.setAttribute('aria-hidden','true');labels.append(labelLines);
  const labelEntries:{id:string;element:HTMLDivElement;line:SVGLineElement;position:THREE.Vector3;priority:number;slot?:number}[]=[];
  const addLabel=(buildingCode:string,text:string,point:CampusPoint,height:number,kind:string,priority=1)=>{
    const element=document.createElement('div');element.className=`ic-campus-label ${kind}`;element.textContent=text;
    element.dataset.buildingCode=buildingCode;element.style.visibility='hidden';
    const line=document.createElementNS('http://www.w3.org/2000/svg','line');line.style.visibility='hidden';labelLines.append(line);
    labels.append(element);labelEntries.push({id:kind+'-'+buildingCode,element,line,position:vector(point,height),priority});
  };
  addLabel('CRX',language==='fr'?'VOUS ÊTES ICI · CRX':'YOU ARE HERE · CRX',data.origin.entrance,25,'ic-campus-origin',2);
  if(code!=='CRX')addLabel(code,code,destination.entrance,25,'ic-campus-destination',3);
  const footprintLabels=uniqueLabelBuildings(data.buildings.filter(b=>b.ring.some(p=>inRange(p,0))),data.destinations,['CRX',code]);
  for(const building of footprintLabels){
    const point=footprintLabelPoint(building.ring);
    addLabel(building.code!,building.code!,point,flat?2:building.height+5,'ic-campus-neighbour');
  }
  const frameRoute=()=>{
    const b=routeBounds([...route,data.origin.point,destination.point],58),target=new THREE.Vector3((b.minX+b.maxX)/2,5,(b.minZ+b.maxZ)/2);
    const aspect=Math.max(.35,host.clientWidth/Math.max(1,host.clientHeight));
    const width=Math.max(135,b.maxX-b.minX),depth=Math.max(135,b.maxZ-b.minZ);
    const distance=Math.max(width/aspect,depth)*1.2;
    controls.target.copy(target);camera.position.copy(target).add(flat?new THREE.Vector3(0,distance*1.65,.01):new THREE.Vector3(-distance*.47,distance*.96,distance*.95));controls.update();
  };
  const resize=()=>{const width=host.clientWidth,height=host.clientHeight;if(width<1||height<1)return;renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();frameRoute();};
  const observer=new ResizeObserver(resize);observer.observe(host);resize();
  let disposed=false,raf=0,start=performance.now()+900,elapsed=0,paused=false,hidden=false,last=performance.now(),lastNotify=0,progress=reducedMotion?1:0;
  const animationSeconds=Math.min(17,Math.max(9,destination.meters/22));
  const project=new THREE.Vector3();
  const draw=(now:number)=>{
    if(disposed)return;raf=requestAnimationFrame(draw);
    const delta=Math.min(.1,(now-last)/1000);last=now;
    if(hidden||!host.clientWidth||!host.clientHeight)return;
    if(!paused&&!reducedMotion&&now>start)elapsed+=delta;
    progress=reducedMotion?1:Math.min(1,elapsed/animationSeconds);
    const {point,direction}=pointOnRoute(route,progress);marker.position.copy(vector(point,1));marker.rotation.y=Math.atan2(-direction[0],-direction[1]);marker.visible=code!=='CRX';
    const count=travelMesh.geometry.getAttribute('position').count;
    travelMesh.geometry.setDrawRange(0,Math.min(count,Math.floor(progress*Math.max(0,route.length-1))*6));
    pins.forEach((pin,i)=>{const ring=pin.children[0];ring.scale.setScalar(reducedMotion?1:1+.15*Math.sin(now*.002+i));});
    controls.update();renderer.render(scene,camera);
    const compass=host.parentElement?.querySelector<SVGElement>('.ic-campus-north svg');
    if(compass){const north=new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion.clone().invert());compass.style.transform=`rotate(${Math.atan2(north.x,north.y)*180/Math.PI}deg)`;}
    const hostRect=host.getBoundingClientRect(),blocked:LabelRect[]=[];
    for(const overlay of host.parentElement?.querySelectorAll<HTMLElement>('.ic-campus-hud,.ic-campus-north,.ic-campus-guidance,.ic-campus-low-controls,.ic-campus-credit')||[]){
      const rect=overlay.getBoundingClientRect();
      if(rect.width&&rect.height)blocked.push({x:rect.left-hostRect.left,y:rect.top-hostRect.top,width:rect.width,height:rect.height});
    }
    const projected:ProjectedCampusLabel[]=[];
    for(const item of labelEntries){
      project.copy(item.position).project(camera);
      if(project.z<=-1||project.z>=1)continue;
      // visibility:hidden preserves dimensions. display:none used to give zero
      // width on the next frame, causing repeated hide/show and clipped codes.
      projected.push({id:item.id,x:(project.x*.5+.5)*host.clientWidth,y:(-project.y*.5+.5)*host.clientHeight,width:item.element.offsetWidth,height:item.element.offsetHeight,priority:item.priority,previousSlot:item.slot});
    }
    const placements=new Map(placeCampusLabels(projected,{width:host.clientWidth,height:host.clientHeight},blocked).map(item=>[item.id,item]));
    for(const item of labelEntries){
      const placement=placements.get(item.id);
      item.element.style.visibility=placement?'visible':'hidden';item.line.style.visibility='hidden';
      if(!placement)continue;
      item.slot=placement.slot;item.element.style.transform=`translate3d(${placement.x}px,${placement.y}px,0)`;
      const endX=Math.max(placement.x+3,Math.min(placement.x+placement.width-3,placement.anchorX));
      const endY=Math.max(placement.y+3,Math.min(placement.y+placement.height-3,placement.anchorY));
      if(Math.hypot(endX-placement.anchorX,endY-placement.anchorY)>14){
        item.line.setAttribute('x1',String(placement.anchorX));item.line.setAttribute('y1',String(placement.anchorY));
        item.line.setAttribute('x2',String(endX));item.line.setAttribute('y2',String(endY));item.line.style.visibility='visible';
      }
    }
    if(now-lastNotify>180){onProgress(progress);lastNotify=now;}
  };
  raf=requestAnimationFrame(draw);
  const visibility=()=>{hidden=document.hidden;};document.addEventListener('visibilitychange',visibility);
  const lost=(event:Event)=>{event.preventDefault();onFailure();};renderer.domElement.addEventListener('webglcontextlost',lost);
  return {
    recenter:frameRoute,
    replay:()=>{elapsed=0;progress=0;start=performance.now();paused=false;frameRoute();onProgress(0);},
    zoom:factor=>{camera.position.sub(controls.target).multiplyScalar(factor).add(controls.target);controls.update();},
    pause:value=>{paused=value;},
    dispose:()=>{
      disposed=true;cancelAnimationFrame(raf);observer.disconnect();controls.dispose();document.removeEventListener('visibilitychange',visibility);renderer.domElement.removeEventListener('webglcontextlost',lost);
      const geometries=new Set<THREE.BufferGeometry>(),allMaterials=new Set<THREE.Material>();
      scene.traverse(object=>{if(object instanceof THREE.Mesh){geometries.add(object.geometry);for(const m of Array.isArray(object.material)?object.material:[object.material])allMaterials.add(m);}});
      geometries.forEach(g=>g.dispose());allMaterials.forEach(m=>m.dispose());renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();labels.replaceChildren();
    }
  };
}
