import React,{useEffect,useRef,useState} from 'react';
import {walkingEstimate,type Campus3DData,type CampusDestination} from './campus3d';
import type {CampusScene} from './campus3dScene';

export function Campus3D({data,destination,code,language,active,replay,recenter,onError,mode='3d'}:{data:Campus3DData;destination:CampusDestination;code:string;language:'fr'|'en';active:boolean;replay:number;recenter:number;onError:()=>void;mode?:'3d'|'2d'}){
  const host=useRef<HTMLDivElement>(null),labels=useRef<HTMLDivElement>(null),scene=useRef<CampusScene|null>(null);
  const [ready,setReady]=useState(false),[progress,setProgress]=useState(0),[paused,setPaused]=useState(false);
  const fr=language==='fr',here=code==='CRX',estimate=walkingEstimate(destination.meters,language);
  const onErrorRef=useRef(onError);onErrorRef.current=onError;
  useEffect(()=>{
    if(!active)return;
    let cancelled=false;setReady(false);setProgress(0);setPaused(false);
    import('./campus3dScene').then(({createCampusScene})=>{
      if(cancelled||!host.current||!labels.current)return;
      scene.current=createCampusScene({host:host.current,labels:labels.current,data,destination,code,language,mode,reducedMotion:window.matchMedia('(prefers-reduced-motion: reduce)').matches,onProgress:setProgress,onFailure:()=>onErrorRef.current()});
      setReady(true);
    }).catch(()=>{if(!cancelled)onErrorRef.current();});
    return()=>{cancelled=true;scene.current?.dispose();scene.current=null;};
  },[data,destination,code,language,active,mode]);
  useEffect(()=>{if(replay){scene.current?.replay();setPaused(false);}},[replay]);
  useEffect(()=>{if(recenter)scene.current?.recenter();},[recenter]);
  return <div className="ic-campus-three" data-renderer={ready?'webgl':'loading'} data-map-mode={mode}>
    <div ref={host} className="ic-campus-canvas"/>
    <div ref={labels} className="ic-campus-labels" aria-hidden="true"/>
    {!ready&&<div className="ic-campus-loading" role="status"><span className="ic-campus-loading-cube"/>{fr?'Le campus prend forme…':'Bringing the campus to life…'}</div>}
    {ready&&<>
      <div className="ic-campus-hud"><span className="ic-campus-3d-badge">{mode==='3d'?'3D':'2D'}</span><span>{here?(fr?'Vous êtes au bon endroit':'You are in the right place'):estimate.label}</span></div>
      <div className="ic-campus-north" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m12 2 7 19-7-4-7 4Z" fill="#8f1838"/></svg><span>N</span></div>
      <div className="ic-campus-guidance" aria-live="polite">
        <span>{here?(fr?'Carrefour des apprentissages':'Learning Crossroads'):progress>=1?(fr?'Vous voici à destination':'This is your destination'):(fr?'Suivez le chemin turquoise':'Follow the turquoise path')}</span>
        {!here&&<span className="ic-campus-playback">{fr?'Aperçu du trajet':'Route preview'}</span>}
        {destination.steps&&<small>{fr?'Ce trajet comporte des escaliers.':'This route includes steps.'}</small>}
        {!here&&<div className="ic-campus-progress" role="progressbar" aria-label={fr?'Aperçu du trajet':'Route preview'} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress*100)}><i style={{width:`${progress*100}%`}}/></div>}
      </div>
      <div className="ic-campus-low-controls">
        {!here&&<button type="button" className="ic-campus-pause" aria-label={paused?(fr?'Reprendre l’animation':'Resume animation'):(fr?'Mettre l’animation en pause':'Pause animation')} onClick={()=>{scene.current?.pause(!paused);setPaused(value=>!value);}}><svg viewBox="0 0 24 24" aria-hidden="true">{paused?<path d="m8 5 11 7-11 7Z" fill="currentColor"/>:<><rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor"/></>}</svg></button>}
        <div className="ic-campus-zoom"><button type="button" aria-label={fr?'Zoom avant':'Zoom in'} onClick={()=>scene.current?.zoom(.8)}>+</button><button type="button" aria-label={fr?'Zoom arrière':'Zoom out'} onClick={()=>scene.current?.zoom(1.25)}>−</button></div>
      </div>
      <div className="ic-campus-credit"><span>© OpenStreetMap contributors · ODbL</span><span>{mode==='3d'?(fr?'Maquette 3D · hauteurs indicatives':'3D model · indicative heights'):(fr?'Plan du campus · départ CRX':'Campus map · from CRX')}</span></div>
    </>}
  </div>;
}
