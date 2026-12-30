(() => {
  if (window !== top || !/^https?:$/.test(location.protocol)) return;
  let key, saved, timer, retry, root, restoring, dirty;
  const pageKey = () => 'selene:position:1:' + location.pathname.replace(/\/$/, '') + location.search;
  const range = el => el.scrollHeight - el.clientHeight;
  function flush() {
    clearTimeout(timer);
    if (!dirty || restoring || !root || range(root) < 1) return;
    dirty = false;
    try {
      localStorage.setItem(key, JSON.stringify({y:Math.max(0,root.scrollTop), height:range(root), nested:root!==document.scrollingElement}));
    } catch {}
  }
  function stop() { clearTimeout(retry); restoring=false; }
  function start() {
    stop();
    key=pageKey(); dirty=false; root=null; saved=null;
    try { saved=JSON.parse(localStorage.getItem(key)); } catch {}
    if (!saved || !(saved.y>0 && saved.height>=saved.y)) return;
    restoring=true;
    const until=performance.now()+15000;
    let stable=0, last=0;
    function restore() {
      if(!restoring || performance.now()>until) return stop();
      const doc=document.scrollingElement;
      if(saved.nested && !root) {
        for(let el=document.elementFromPoint(innerWidth/2,innerHeight/2);el && el!==doc;el=el.parentElement) {
          if(range(el)>0 && /auto|scroll/.test(getComputedStyle(el).overflowY)){root=el;break;}
        }
      } else if(!saved.nested) root=doc;
      if(root && range(root)>0) {
        const h=range(root);
        const y=h<saved.height*.8 ? Math.min(saved.y,h) : saved.y*h/saved.height;
        if(Math.abs(root.scrollTop-y)>1) root.scrollTo({top:y,behavior:'instant'});
        stable=h===last?stable+1:0; last=h;
        if(stable>=5 && h>=saved.height*.8) return stop();
      }
      retry=setTimeout(restore,250);
    }
    restore();
  }
  for(const event of ['wheel','touchstart','pointerdown','keydown']) addEventListener(event,stop,{capture:true,passive:true});
  addEventListener('scroll',e=>{
    if(restoring || key!==pageKey()) return;
    const el=e.target===document?document.scrollingElement:e.target;
    if(!el || el.clientHeight<innerHeight*.4 || range(el)<1) return;
    root=el;dirty=true;clearTimeout(timer);timer=setTimeout(flush,180);
  },true);
  addEventListener('pagehide',flush);
  addEventListener('selene-save-position',flush);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()});
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',start,{once:true}); else start();
  if(window.navigation) navigation.addEventListener('currententrychange',()=>{if(key!==pageKey()){flush();start();}});
})();
