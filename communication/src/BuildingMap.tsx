import React,{useEffect,useState} from 'react';
import {campusMapLinks,kioskLocation,type CampusLocation} from './buildingLocations';
import {loadCampus3D,type Campus3DData} from './campus3d';
import {Campus3D} from './Campus3DView';
import './campus3d.css';

export function MapIcon(){return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></svg>;}
function RecenterIcon(){return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="1.5"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4"/></svg>;}

export function BuildingMap({locations,language,expanded=false,active=true,onExpand,onBack}:{locations:CampusLocation[];language:'fr'|'en';expanded?:boolean;active?:boolean;onExpand?:()=>void;onBack?:()=>void}){
  const [selected,setSelected]=useState(locations.find(place=>place.code!==kioskLocation.code)?.code||locations[0].code);
  const [state,setState]=useState<'loading'|'ready'|'error'|'offline'>(()=>navigator.onLine?'loading':'offline');
  const [attempt,setAttempt]=useState(0),[replay,setReplay]=useState(0),[recenter,setRecenter]=useState(0);
  const [data,setData]=useState<Campus3DData|null>(null),[dataError,setDataError]=useState(false),[renderError,setRenderError]=useState(false);
  const [mode,setMode]=useState<'3d'|'2d'>('3d');
  const location=locations.find(place=>place.code===selected)||locations[0];
  const name=location[language],links=campusMapLinks(location,language),destination=data?.destinations[location.code];
  const supported=Boolean(destination)&&!renderError,show3d=mode==='3d'&&supported;
  const loading3d=mode==='3d'&&!data&&!dataError;
  const fr=language==='fr',here=location.code===kioskLocation.code;
  const routeLabel=here?(fr?'Vous êtes au CRX':'You are at CRX'):`CRX → ${location.code}`;
  useEffect(()=>{let live=true;loadCampus3D().then(value=>{if(live)setData(value);}).catch(()=>{if(live)setDataError(true);});return()=>{live=false;};},[]);
  useEffect(()=>{setRenderError(false);setMode('3d');setState(navigator.onLine?'loading':'offline');},[location.code,language]);
  useEffect(()=>{setState(navigator.onLine?'loading':'offline');},[attempt]);
  useEffect(()=>{
    const online=()=>{setState('loading');setAttempt(n=>n+1);},offline=()=>setState('offline');
    window.addEventListener('online',online);window.addEventListener('offline',offline);
    return()=>{window.removeEventListener('online',online);window.removeEventListener('offline',offline);};
  },[]);
  const resetView=()=>{setRecenter(value=>value+1);if(!show3d)setAttempt(value=>value+1);};
  return <section className={`ic-building-map ic-campus-map${expanded?' ic-route-expanded':''}${locations.length>1?' ic-has-destinations':''}`} onKeyDown={event=>{if(event.key==='Escape'&&expanded){event.preventDefault();onBack?.();}}} aria-label={fr?`Trajet depuis le CRX : ${name}`:`Route from CRX: ${name}`}>
    {expanded&&<div className="ic-campus-heading">
      <span className="ic-campus-eyebrow">uOTTAWA <span/> {fr?'VOTRE ITINÉRAIRE':'YOUR ROUTE'}</span>
      <div className="ic-campus-title"><span className="ic-campus-origin-code">CRX</span><span className="ic-campus-connection" aria-hidden="true"><i/><i/><i/></span><strong>{here?(fr?'Vous êtes ici':'You are here'):location.code}</strong></div>
      <span className="ic-campus-building-name">{name}</span>
    </div>}
    <div className="ic-map-window ic-campus-viewport">
      {loading3d?<div className="ic-campus-loading" role="status"><span className="ic-campus-loading-cube"/>{fr?'Préparation du campus en 3D…':'Preparing the 3D campus…'}</div>:show3d&&data&&destination?<Campus3D data={data} destination={destination} code={location.code} language={language} active={active} replay={replay} recenter={recenter} onError={()=>setRenderError(true)}/>:<>
        {(state==='loading'||state==='error'||state==='offline')&&<div className={`ic-map-placeholder ic-map-${state}`} role="status"><MapIcon/><span>{state==='loading'?(fr?'Chargement du trajet…':'Loading route…'):state==='offline'?(fr?'La carte 2D nécessite Internet.':'The 2D map needs Internet.'):(fr?'La carte ne s’est pas chargée.':'The map did not load.')}</span>{state!=='loading'&&<button type="button" onClick={()=>setAttempt(value=>value+1)}>{fr?'Réessayer':'Retry'}</button>}</div>}
        {state!=='offline'&&state!=='error'&&<iframe key={`${location.code}-${language}-${attempt}`} src={links.embed} title={fr?`Itinéraire à pied du CRX vers ${name}`:`Walking route from CRX to ${name}`} onLoad={()=>setState('ready')} onError={()=>setState('error')} referrerPolicy="strict-origin-when-cross-origin" allowFullScreen/>}
      </>}
    </div>
    {expanded?<div className="ic-campus-bottom">
      {locations.length>1&&<select aria-label={fr?'Destination du trajet':'Route destination'} value={location.code} onChange={event=>setSelected(event.target.value)}>{locations.map(place=><option key={place.code} value={place.code}>{place.code} · {place[language]}</option>)}</select>}
      {!show3d&&!loading3d&&<span className="ic-campus-fallback">{fr?'Itinéraire Google Maps intégré':'Embedded Google Maps route'}</span>}
      <div className="ic-campus-toolbar">
        <button type="button" className="ic-campus-return" onClick={onBack} aria-label={fr?'Retour à la question et à la réponse':'Back to question and answer'}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m11 6-6 6 6 6M5 12h14"/></svg>{fr?'Retour':'Back'}</button>
        {show3d&&!here&&<button type="button" className="ic-campus-replay" onClick={()=>setReplay(value=>value+1)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 9a8 8 0 1 1 0 6M4 4v5h5"/></svg>{fr?'Rejouer':'Replay'}</button>}
        {supported&&<button type="button" className="ic-campus-view" onClick={()=>setMode(value=>value==='3d'?'2d':'3d')} aria-label={show3d?(fr?'Passer à la carte 2D':'Switch to 2D map'):(fr?'Passer au campus 3D':'Switch to 3D campus')}>{show3d?'2D':'3D'}</button>}
        <button type="button" className="ic-campus-recenter" onClick={resetView} aria-label={fr?'Recentrer le trajet':'Recenter route'} title={fr?'Recentrer le trajet':'Recenter route'}><RecenterIcon/></button>
      </div>
    </div>:<div className="ic-map-footer"><span className="ic-map-place"><span className="ic-map-code">{here?'CRX':`CRX → ${location.code}`}</span><span>{here?routeLabel:name}</span></span><button type="button" className="ic-map-directions" onClick={onExpand}>{fr?'Agrandir':'Enlarge'}</button></div>}
  </section>;
}
