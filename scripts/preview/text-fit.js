// Finds words nobody can read: cut off by their own card, pressed against its edge, or hidden behind another element.
// Runs in the page.  __fit(selector) -> [[kind, element, text, detail], ...]
window.__fit=(selector='.app-shell')=>{
  const roots=[...document.querySelectorAll(selector)],bad=[],seen=new Set(),still=document.createElement('style');
  // Decoration is normally click-through; make it hittable so an icon lying on a word is noticed. Weather, sparkles and blurred layers stay out of it.
  still.textContent='*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}*{pointer-events:auto!important;content-visibility:visible!important}canvas,.board-gl,.x-readout:not(.on),.x-readout:not(.on) *{pointer-events:none!important}';document.head.append(still);
  const name=e=>(e.getAttribute&&e.getAttribute('class')||e.tagName).toString().split(/\s+/).slice(0,3).join('.'),px=v=>parseFloat(v)||0;
  const shown=e=>e.checkVisibility?e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}):e.getClientRects().length>0;
  const painted=e=>{if(!shown(e))return false;const s=getComputedStyle(e);return e.matches('img,svg,svg *,video,.i3')||s.backgroundImage!=='none'&&s.webkitBackgroundClip!=='text'||!/^(transparent|rgba\(\d+, \d+, \d+, 0\))$/.test(s.backgroundColor)};
  const lines=t=>{const r=document.createRange();r.selectNodeContents(t);return[...r.getClientRects()].filter(q=>q.width>1&&q.height>1)};
  const add=(kind,e,s,x)=>{const k=kind+name(e)+s;if(!seen.has(k)){seen.add(k);bad.push([kind,name(e),s.slice(0,28),x])}};
  for(const root of roots){
    const walk=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),all=[];let t;
    while((t=walk.nextNode())){const s=t.nodeValue.replace(/\s+/g,' ').trim(),e=t.parentElement;if(s&&e&&!e.closest('script,style,select,template,[hidden],.sr,.sr-only,.visually-hidden,svg,[inert]')&&shown(e))all.push([t,e,s])}
    for(const[t,e,s]of all){
      if(!t.isConnected)continue;
      let q=lines(t);if(!q.length)continue;
      // what lies outside its own scrolling panel is not on screen yet: bring it in before judging
      let box=null;for(let k=e.parentElement;k&&k!==document.body&&!box;k=k.parentElement)if(/auto|scroll/.test(getComputedStyle(k).overflowY)&&k.scrollHeight>k.clientHeight+2)box=k.getBoundingClientRect();
      if(q[0].top<Math.max(70,box?box.top:0)||q[q.length-1].bottom>Math.min(innerHeight-90,box?box.bottom:innerHeight)||q[0].left<0||q[0].right>innerWidth){e.scrollIntoView({block:'center',inline:'nearest'});q=lines(t)}
      // cut by a clipping ancestor (a sideways scroller is meant to run on; an ellipsis is a decision, reported separately)
      let a=e,dots=false,done=false,strip=null;
      for(;a&&a!==document.body&&!done;a=a.parentElement){
        const c=getComputedStyle(a);if(c.textOverflow==='ellipsis'||c.webkitLineClamp!=='none')dots=true;
        if(c.overflowX==='visible'&&c.clipPath==='none')continue;
        if(/auto|scroll/.test(c.overflowX)&&a.scrollWidth>a.clientWidth+2){strip=a;break}
        const r=a.getBoundingClientRect(),out=Math.max(...q.map(l=>Math.max(l.right-r.right,r.left-l.left)));
        if(dots){if(a.scrollWidth>a.clientWidth+1||out>1){add('dots',e,s,Math.round(Math.max(out,a.scrollWidth-a.clientWidth)));done=true;break}dots=false}
        if(out>.5){add('cut',e,s,`${name(a)} +${Math.round(out)}`);done=true}
      }
      if(done)continue;
      const card=(()=>{for(let k=e;k&&k!==document.body;k=k.parentElement){const c=getComputedStyle(k);if(px(c.borderRadius)>=9&&painted(k))return k}return null})();
      if(card&&!(strip&&card.contains(strip))){const r=card.getBoundingClientRect(),q0=q.filter(l=>(l.top+l.bottom)/2>r.top&&(l.top+l.bottom)/2<r.bottom),gap=Math.min(...q0.map(l=>Math.min(r.right-l.right,l.left-r.left)));if(q0.length&&gap<1&&r.width>q[0].width*.7)add('edge',e,s,`${name(card)} ${gap.toFixed(1)}`)}
      // lines past a "two lines, then an ellipsis" limit are left out on purpose
      const clamp=(()=>{for(let k=e;k&&k!==document.body;k=k.parentElement)if(getComputedStyle(k).webkitLineClamp!=='none')return k.getBoundingClientRect().bottom;return 1e9})();
      for(const l of q){
        const y=(l.top+l.bottom)/2;let hit=null;if(y>clamp)break;
        for(const f of[.04,.27,.5,.73,.96]){
          const x=l.left+l.width*f;if(x<1||x>innerWidth-1||y<1||y>innerHeight-1)continue;const top=document.elementFromPoint(x,y);
          if(!top||top===e||e.contains(top)||top.contains(e))continue;
          let k=top;while(k&&!k.contains(e)&&!painted(k))k=k.parentElement; // walk up from the thing on top to whatever really paints there
          const own=[...top.childNodes].filter(n=>n.nodeType===3&&n.nodeValue.trim()).flatMap(lines).some(b=>b.left<=x&&b.right>=x&&b.top+b.height*.2<=y&&b.bottom-b.height*.2>=y);
          if((k&&!k.contains(e)&&getComputedStyle(k).webkitBackgroundClip!=='text')||own){hit=k&&!k.contains(e)?k:top;break}
        }
        if(hit){add('under',e,s,name(hit));break}
      }
    }
  }
  still.remove();return bad;
};
