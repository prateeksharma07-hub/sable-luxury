import gsap from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

gsap.registerPlugin(ScrollTrigger);

export function mountHeroTransition(hero: HTMLElement) {
 const query = <T extends HTMLElement>(s:string) => hero.querySelector<T>(s)!;
 const intro=query('[data-intro]'), heading=intro.querySelector('h1')!, wake=query('[data-wake]');
 const poster=query('.hero-first'), stage=query('.hero-stage');
 const original=heading.innerHTML;
 const originalLabel=heading.getAttribute('aria-label');
 const mq=window.matchMedia('(prefers-reduced-motion: reduce)');
 let dispose=()=>{};
 function setup(){
  dispose();
  if(mq.matches)return;
  const text=heading.innerText.replace(/\s+/g,' ').trim();
  heading.setAttribute('aria-label',text);
  for(const node of Array.from(heading.childNodes)){
   if(node.nodeType!==Node.TEXT_NODE)continue;
   const fragment=document.createDocumentFragment();
   for(const char of node.textContent||''){
    const span=document.createElement('span');
    span.className='instinct-letter';span.setAttribute('aria-hidden','true');span.textContent=char;fragment.append(span);
   }
   node.replaceWith(fragment);
  }
  const letters=Array.from(heading.querySelectorAll<HTMLElement>('.instinct-letter'));
  const wipe=document.createElement('div');wipe.className='instinct-wipe';wipe.setAttribute('aria-hidden','true');stage.append(wipe);
  hero.classList.add('instinct-motion');
  const lenis=new Lenis({duration:1.05,smoothWheel:true,syncTouch:false,anchors:true,prevent:node=>Boolean(node.closest('.bag-overlay, .film-ui'))});
  const onScroll=()=>ScrollTrigger.update();
  lenis.on('scroll',onScroll);
  const tick=(t:number)=>lenis.raf(t*1000);
  gsap.ticker.add(tick);
  const state={p:0};
  let x=0,y=0,radius=0;
  const measure=()=>{
   const a=stage.getBoundingClientRect(),b=wake.getBoundingClientRect();
   x=b.left+b.width/2-a.left;y=b.top+b.height/2-a.top;
   radius=Math.max(...[[0,0],[a.width,0],[0,a.height],[a.width,a.height]].map(([cx,cy])=>Math.hypot(cx-x,cy-y)))+8;
  };
  const ease=gsap.parseEase('power3.inOut'), clamp=gsap.utils.clamp(0,1);
  const paint=()=>{
   const p=hero.dataset.phase==='idle'?state.p:0;
   const zoom=ease(clamp(p/0.85));
   gsap.set(poster,{scale:1+zoom*.25,filter:'brightness('+(1-zoom*.57)+')'});
   for(let i=0;i<letters.length;i++){
    const v=ease(clamp((p-.04-i*.013)/.48));
    gsap.set(letters[i],{yPercent:-115*v,opacity:1-v});
   }
   const w=ease(clamp((p-.28)/.62));
   wipe.style.clipPath='circle('+(radius*w)+'px at '+x+'px '+y+'px)';
   wipe.style.visibility=w>0?'visible':'hidden';
   wipe.style.opacity=String(clamp(w*12));
  };
  measure();paint();
  const animation=gsap.to(state,{p:1,ease:'none',onUpdate:paint,scrollTrigger:{
   trigger:hero,start:'top top',end:'bottom top',scrub:.8,invalidateOnRefresh:true,onRefresh:()=>{measure();paint()}
  }});
  const phaseObserver=new MutationObserver(()=>{paint();if(hero.dataset.phase==='playing'||hero.dataset.phase==='loading')lenis.stop();else lenis.start()});
  phaseObserver.observe(hero,{attributes:true,attributeFilter:['data-phase']});
  // Keep media controls functional: the existing controller alone owns playback.
  const onResize=()=>{measure();paint()};window.addEventListener('resize',onResize,{passive:true});
  document.fonts?.ready.then(()=>{if(wipe.isConnected){measure();ScrollTrigger.refresh()}});
  dispose=()=>{
   phaseObserver.disconnect();window.removeEventListener('resize',onResize);
   animation.scrollTrigger?.kill();animation.kill();gsap.ticker.remove(tick);lenis.off('scroll',onScroll);lenis.destroy();
   gsap.set(poster,{clearProps:'transform,filter'});wipe.remove();hero.classList.remove('instinct-motion');
   heading.innerHTML=original;if(originalLabel===null)heading.removeAttribute('aria-label');else heading.setAttribute('aria-label',originalLabel);
  };
 }
 mq.addEventListener('change',setup);setup();
 return()=>{mq.removeEventListener('change',setup);dispose()};
}
