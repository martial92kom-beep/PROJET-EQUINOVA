// Only presents the existing Communication iframe over the avatar area.
// Its browsing context and audio player stay alive; the kiosk size never changes.
export function installKioskRouteBridge(doc,win){
  const frame=doc.getElementById('communication-frame');
  const stage=doc.querySelector('.avatar-stage');
  if(!frame||!stage)return()=>{};
  let wanted=false,previousStyle;
  const restore=()=>{
    if(previousStyle!==undefined){frame.style.cssText=previousStyle;previousStyle=undefined;}
    frame.removeAttribute('data-innova-map-expanded');
  };
  const layout=()=>{
    if(!wanted||frame.hidden){restore();return;}
    const bounds=stage.getBoundingClientRect();
    const left=Math.max(4,bounds.left+4),top=Math.max(4,bounds.top+4);
    const right=Math.min(win.innerWidth-4,bounds.right-4),bottom=Math.min(win.innerHeight-4,bounds.bottom-4);
    if(right-left<120||bottom-top<90){restore();return;}
    if(previousStyle===undefined)previousStyle=frame.getAttribute('style')||'';
    const values={position:'fixed',left:left+'px',top:top+'px',right:'auto',bottom:'auto',width:(right-left)+'px',height:(bottom-top)+'px','max-height':'none','max-width':'none','z-index':'90','border-radius':'14px','box-shadow':'0 8px 28px #35102026','background':'#fff'};
    for(const [name,value] of Object.entries(values))frame.style.setProperty(name,value,'important');
    frame.setAttribute('data-innova-map-expanded','true');
  };
  const receive=event=>{
    if(event.source!==frame.contentWindow)return;
    let url;
    try{url=new URL(frame.getAttribute('src'),win.location.href);}catch{return;}
    if(!['localhost','127.0.0.1'].includes(url.hostname)||event.origin!==url.origin)return;
    if(event.data?.type==='innova:map-view'&&typeof event.data.expanded==='boolean'){
      wanted=event.data.expanded;layout();
    }else if(event.data?.type==='innova:resize'&&Number.isFinite(event.data.height)&&event.data.height>0){
      if(wanted){
        // Run after the original resize listener; the map keeps its fixed bounds.
        layout();
      }else{
        // Content can grow inside the screen without leaving a blank fixed panel.
        frame.style.setProperty('--innova-communication-height',Math.ceil(Math.min(2000,event.data.height))+'px');
      }
    }
  };
  win.addEventListener('message',receive);
  win.addEventListener('resize',layout);
  win.addEventListener('scroll',layout,true);
  win.addEventListener('pagehide',restore);
  const loaded=()=>{wanted=false;restore();};
  frame.addEventListener('load',loaded);
  const observer=new win.MutationObserver(layout);
  observer.observe(frame,{attributes:true,attributeFilter:['hidden']});
  return()=>{
    observer.disconnect();restore();
    frame.removeEventListener('load',loaded);
    win.removeEventListener('message',receive);win.removeEventListener('resize',layout);
    win.removeEventListener('scroll',layout,true);win.removeEventListener('pagehide',restore);
  };
}

if(typeof document!=='undefined'&&typeof window!=='undefined'){
  const start=()=>{
    if(!document.getElementById('communication-frame'))return;
    if(!document.getElementById('innova-kiosk-screen-css')){
      const sheet=document.createElement('link');
      sheet.id='innova-kiosk-screen-css';
      sheet.rel='stylesheet';
      sheet.href=new URL('./kiosk-screen.css',import.meta.url).href;
      document.head.append(sheet);
    }
    installKioskRouteBridge(document,window);
  };
  if(document.readyState==='complete')start();
  else document.addEventListener('DOMContentLoaded',start,{once:true});
}
