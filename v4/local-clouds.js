// A shallow volume at two altitudes. Optical depth and sunlight are integrated along each sightline.
(() => {
  if (!window.customElements || customElements.get('local-clouds')) return;
  const lattice = new Float32Array(32 * 32 * 32);
  let seed = 76123;
  for (let i = 0; i < lattice.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    lattice[i] = seed / 4294967296;
  }
  const fade = x => x * x * (3 - 2 * x);
  const mix = (a,b,t) => a + (b-a)*t;
  function noise(x,y,z) {
    const a=Math.floor(x), b=Math.floor(y), c=Math.floor(z);
    const u=fade(x-a), v=fade(y-b), w=fade(z-c);
    const row=((b&31)<<5), next=(((b+1)&31)<<5);
    const left=a&31, right=(a+1)&31, front=(c&31)<<10, back=((c+1)&31)<<10;
    function slice(k) {
      return mix(mix(lattice[k+row+left],lattice[k+row+right],u),
        mix(lattice[k+next+left],lattice[k+next+right],u),v);
    }
    return mix(slice(front),slice(back),w);
  }
  function field(x,y,z) {
    return .52*noise(x,y,z)+.26*noise(x*2.17+3,y*2.17,z*2.17)+.14*noise(x*4.6,y*4.6+9,z*4.6)+.08*noise(x*10.2+z,y*10.2,z*10.2);
  }
  class LocalClouds extends HTMLElement {
    connectedCallback() {
      this.canvas=document.createElement('canvas');
      this.replaceChildren(this.canvas);
      this.context=this.canvas.getContext('2d');
      if(!this.context)return;
      this.visible=true;
      this.motion=matchMedia('(prefers-reduced-motion: reduce)');
      this.refresh=()=>{clearTimeout(this.timer);if(this.visible&&!document.hidden)this.draw()};
      this.observer=new IntersectionObserver(([entry])=>{this.visible=entry.isIntersecting;this.refresh()});
      this.observer.observe(this);
      document.addEventListener('visibilitychange',this.refresh);
      this.motion.addEventListener('change',this.refresh);
      this.refresh();
    }
    disconnectedCallback() {
      clearTimeout(this.timer);
      this.observer?.disconnect();
      if(this.refresh)document.removeEventListener('visibilitychange',this.refresh);
      this.motion?.removeEventListener('change',this.refresh);
    }
    draw() {
      const width=Math.min(224,Math.max(96,Math.round(this.clientWidth*.47)));
      const height=Math.max(32,Math.min(112,Math.round(width*this.clientHeight/Math.max(1,this.clientWidth))));
      if(!this.frame||width!==this.canvas.width||height!==this.canvas.height){
        this.canvas.width=width;this.canvas.height=height;
        this.frame=this.context.createImageData(width,height);
      }
      const time=this.motion.matches?0:performance.now()/1000;
      const cover=Number(this.dataset.cover)/100,angle=Number(this.dataset.bearing)*Math.PI/180;
      const speed=Math.min(70,Number(this.dataset.wind))*.0009;
      const dx=-Math.sin(angle)*speed*time,dy=-Math.cos(angle)*speed*time;
      const elevation=Number(this.dataset.elevation),light=Number(this.dataset.sun)*Math.PI/180;
      const daylight=Math.max(.14,Math.min(1,(elevation+13)/24));
      const warm=1-Math.min(1,Math.abs(elevation-3)/18);
      const threshold=.68-.40*cover, pixels=this.frame.data;
      const origin=Number(this.dataset.seed)||0;
      for(let y=0,index=0;y<height;y++){
        const depth=1/(.62+.85*(1-y/height));
        for(let x=0;x<width;x++,index+=4){
          const xx=(x/width-.5)*6.4*depth+origin,yy=depth*4;
          let opacity=0,brightness=0;
          for(let layer=0;layer<4;layer++){
            const scale=layer===3?1.65:1;
            const px=xx*scale+dx*scale+layer*.12,py=yy*scale+dy*scale;
            const z=layer*.34+time*(.014+layer*.0015)+origin;
            const density=Math.max(0,field(px,py,z)-threshold-(layer===3?.07:0));
            if(density<=0)continue;
            const absorb=(1-opacity)*Math.min(.85,density*(layer===3?1.35:3.9));
            const occlusion=field(px+Math.sin(light)*.22,py+Math.cos(light)*.22,z+.25)-threshold;
            brightness+=absorb*Math.max(.48,Math.min(1,.99-occlusion*.80+density*.24));
            opacity+=absorb;
          }
          const lit=brightness/Math.max(.001,opacity)*daylight;
          pixels[index]=255*lit; pixels[index+1]=(253-18*warm)*lit;
          pixels[index+2]=(255-37*warm)*lit+(1-daylight)*13;
          pixels[index+3]=255*opacity;
        }
      }
      this.context.putImageData(this.frame,0,0);
      if(!this.motion.matches)this.timer=setTimeout(()=>this.draw(),140);
    }
  }
  customElements.define('local-clouds',LocalClouds);
})();
