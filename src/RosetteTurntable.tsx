import {useEffect,useRef} from 'react';
import gsap from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import './sable-turntable.css';

gsap.registerPlugin(ScrollTrigger);
const colors=[
 {name:'Black Lambskin',spec:'Lambskin',desc:'Tonal rosettes pressed directly into full-grain black lambskin.',bg:'#004332',fg:'#eee9dd',swatch:'#121715'},
 {name:'Bone',spec:'Bone Study',desc:'Unbleached chalk calfskin grounded by a matte obsidian lug sole.',bg:'#090b0a',fg:'#eee9dd',swatch:'#eee9dd'},
 {name:'Amber Stitch',spec:'Amber Welt',desc:'Hand-waxed amber welt stitching tracing the sculptural sole edge.',bg:'#eee9dd',fg:'#090b0a',swatch:'#d9ab55'}
];
const src=(i:number)=>'/assets/rosette360/'+String(i).padStart(2,'0')+'.webp';
export function RosetteTurntable(){
 const root=useRef<HTMLElement>(null);
 const canvas=useRef<HTMLCanvasElement>(null);
 const panel=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  const el=root.current!,c=canvas.current!,pin=panel.current!;
  const ctx=c.getContext('2d');if(!ctx)return;
  const names=Array.from(el.querySelectorAll<HTMLElement>('.turn-spec'));
  const steps=Array.from(el.querySelectorAll<HTMLButtonElement>('.turn-choice'));
  const counter=el.querySelector<HTMLElement>('[data-turn-angle]')!;
  const progress=el.querySelector<HTMLElement>('[data-turn-progress]')!;
  const mq=window.matchMedia('(prefers-reduced-motion: reduce)');
  let dead=false,loaded=false,phase=0,frame=0,lastDraw='',lastBg='',lastFg='',state={p:0};
  let anim:gsap.core.Tween|undefined, resize:ResizeObserver|undefined;
  const images:Array<HTMLImageElement|undefined>=Array(36);
  const ease=gsap.parseEase('power3.inOut'),clamp=gsap.utils.clamp(0,1);
  const setFrame=()=>{
   const p=clamp(state.p), angle=p*360;
   const i=Math.round(p*36)%36;
   frame=i;
   const stage=p*3;
   const next=stage<1?0:stage<2?1:2;
   const blend1=ease(clamp((p-.27)/.12)),blend2=ease(clamp((p-.60)/.12));
   const weights=[1-blend1,blend1*(1-blend2),blend2];
   const actual=images[i]?.complete&&images[i]?.naturalWidth?i:images[0]?.complete&&images[0]?.naturalWidth?0:-1;
   const key=actual+':'+weights.map(x=>x.toFixed(3)).join(':')+':'+c.width;
   if(actual>=0&&lastDraw!==key){
    const im=images[actual]!;
    ctx.clearRect(0,0,c.width,c.height);
    ctx.globalCompositeOperation='source-over';
    ctx.globalAlpha=1;
    // Crossfade identical alpha silhouettes without doubling edge opacity.
    let first=true;
    for(let j=0;j<3;j++){
     if(weights[j]<.001)continue;
     ctx.globalAlpha=first?1:weights[j]/weights.slice(0,j+1).reduce((a,b)=>a+b,0);
     ctx.drawImage(im,j*560,0,560,560,0,0,c.width,c.height);first=false;
    }
    ctx.globalAlpha=1;lastDraw=key;el.classList.add('turn-ready');
   }
   const bg=gsap.utils.interpolate(colors[0].bg,colors[1].bg,blend1);
   const nextBg=gsap.utils.interpolate(bg,colors[2].bg,blend2);
   const nextFg=gsap.utils.interpolate(colors[0].fg,colors[2].fg,blend2);
   if(lastBg!==nextBg){lastBg=nextBg;el.style.setProperty('--turn-bg',nextBg);}
   if(lastFg!==nextFg){lastFg=nextFg;el.style.setProperty('--turn-fg',nextFg);}
   if(next!==phase||el.dataset.colorway===undefined){
    phase=next;el.dataset.colorway=String(next);
    names.forEach((n,j)=>{n.classList.toggle('is-current',j===next);n.setAttribute('aria-hidden',String(j!==next))});
    steps.forEach((n,j)=>n.setAttribute('aria-pressed',String(j===next)));
   }
   el.dataset.frame=String(frame);
   counter.textContent=String(Math.round(angle)).padStart(3,'0')+'°';
   progress.style.transform='scaleX('+p+')';
  };
  const size=()=>{const dpr=Math.min(devicePixelRatio||1,1.5);const w=Math.max(1,Math.round(c.clientWidth*dpr));if(c.width!==w||c.height!==w){c.width=w;c.height=w;lastDraw='';setFrame()}};
  const load=(i:number)=>{if(images[i])return;const im=new Image();images[i]=im;im.onload=()=>{if(!dead){lastDraw='';setFrame()}};im.decoding='async';im.src=src(i)};
  let queueTimer:number|undefined;
  const loadAll=()=>{
   if(loaded)return;
   loaded=true;
   // Load primary + 6 anchor angles first, then stream remaining frames progressively.
   const anchors=[0,6,12,18,24,30];
   anchors.forEach(load);
   const rest:number[]=[];
   for(let i=1;i<36;i++)if(!anchors.includes(i))rest.push(i);
   const pump=()=>{
    if(dead||rest.length===0)return;
    for(let k=0;k<4&&rest.length>0;k++)load(rest.shift()!);
    if(rest.length>0)queueTimer=window.setTimeout(pump,90);
   };
   queueTimer=window.setTimeout(pump,120);
  };
  const io=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){load(0);if(!mq.matches)loadAll();io.disconnect()}},{rootMargin:'350px'});
  io.observe(el);
  const configure=()=>{
   anim?.scrollTrigger?.kill();anim?.kill();anim=undefined;
   el.classList.toggle('turn-motion',!mq.matches);
   if(mq.matches){state.p=0;setFrame();return}
   anim=gsap.to(state,{p:1,ease:'none',onUpdate:setFrame,scrollTrigger:{
    trigger:el,start:'top top',end:'bottom bottom',scrub:.8,invalidateOnRefresh:true,onEnter:loadAll,onEnterBack:loadAll
   }});
   if(loaded)loadAll();
  };
  const choose=(j:number)=>{
   const points=[0,.47,.80];
   if(mq.matches){loadAll();state.p=points[j];setFrame();return}
   const st=anim?.scrollTrigger;if(st)window.dispatchEvent(new CustomEvent('sable:scrollto',{detail:st.start+(st.end-st.start)*points[j]}));
  };
  const handlers=steps.map((s,i)=>{const f=()=>choose(i);s.addEventListener('click',f);return f});
  resize=new ResizeObserver(size);resize.observe(c);size();
  mq.addEventListener('change',configure);configure();
  document.fonts?.ready.then(()=>{if(!dead)size()});
  return()=>{dead=true;if(queueTimer!==undefined)window.clearTimeout(queueTimer);io.disconnect();resize?.disconnect();mq.removeEventListener('change',configure);anim?.scrollTrigger?.kill();anim?.kill();steps.forEach((s,i)=>s.removeEventListener('click',handlers[i]));images.forEach(im=>{if(im)im.onload=null})};
 },[]);
 return <section className="rosette-turn" ref={root} aria-label="Rosette Boot colorway study">
  <div className="turn-pin" ref={panel}>
   <div className="turn-top"><span className="mono">02 / THE ATELIER</span><span className="mono">360° / MATERIAL STUDY</span></div>
   <div className="turn-word" aria-hidden="true">ROSETTE.</div>
   <div className="turn-center"><img className="turn-fallback" src="/assets/boot-turn/00.webp" width="420" height="560" loading="lazy" decoding="async" alt="Black Rosette Boot in profile"/><canvas ref={canvas} width="560" height="560" aria-label="Scroll-controlled Rosette Boot turntable" role="img"/><div className="turn-angle mono" aria-hidden="true"><span data-turn-angle>000°</span><span> / 360°</span></div></div>
   <div className="turn-bottom"><div className="turn-specs">{colors.map((color,i)=><div key={color.name} className={'turn-spec'+(i===0?' is-current':'')} aria-hidden={i!==0}><p className="mono">0{i+1} / {color.spec}</p><h2>{color.name}.</h2><p>{color.desc}</p></div>)}</div>
    <div className="turn-controls"><div className="turn-options" role="group" aria-label="Concept colorways">{colors.map((color,i)=><button type="button" className="turn-choice" key={color.name} aria-pressed={i===0}><i style={{background:color.swatch}}/><span>{color.name}</span></button>)}</div><p className="mono turn-note">Atelier material studies · Drop 01 issues in Black Lambskin</p><div className="turn-progress" aria-hidden="true"><i data-turn-progress/></div><span className="turn-hint mono">SCROLL TO ROTATE ↓</span></div>
   </div>
  </div>
 </section>
}
