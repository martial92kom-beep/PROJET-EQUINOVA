// Mesurer le contenu réel de Communication, sans hauteur liée à l'iframe.
export function observeEmbeddedLayout(parentOrigin:string):()=>void {
  const root=document.getElementById('root');
  if(!root)return()=>{};
  document.documentElement.setAttribute('data-communication-embedded','true');
  let scheduled=0;
  let previous=0;
  let keyboard:Element|null=null;

  function measure(){
    scheduled=0;
    const bounds=root!.getBoundingClientRect();
    if(bounds.width===0)return;
    const nextKeyboard=root!.querySelector('.ic-keyboard');
    if(nextKeyboard!==keyboard){
      if(keyboard)resize.unobserve(keyboard);
      keyboard=nextKeyboard;
      if(keyboard)resize.observe(keyboard);
    }
    // Le clavier flottant a besoin de sa propre place sous la carte.
    let height=bounds.height+(keyboard?keyboard.getBoundingClientRect().height+16:0);
    const details=root!.querySelector('.ic-confidence[open] .ic-confidence-body');
    if(details)height=Math.max(height,details.getBoundingClientRect().bottom+8);
    height=Math.ceil(height);
    if(height===previous)return;
    previous=height;
    window.parent.postMessage({type:'innova:resize',height},parentOrigin);
  }
  function schedule(){
    if(!scheduled)scheduled=requestAnimationFrame(measure);
  }
  const resize=new ResizeObserver(schedule);
  resize.observe(root);
  const mutations=new MutationObserver(schedule);
  mutations.observe(root,{subtree:true,childList:true,attributes:true,characterData:true});
  window.addEventListener('resize',schedule);
  schedule();
  return()=>{
    cancelAnimationFrame(scheduled);
    resize.disconnect();
    mutations.disconnect();
    window.removeEventListener('resize',schedule);
    document.documentElement.removeAttribute('data-communication-embedded');
  };
}
