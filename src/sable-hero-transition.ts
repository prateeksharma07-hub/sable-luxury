import gsap from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

gsap.registerPlugin(ScrollTrigger);

export function mountHeroTransition(hero: HTMLElement) {
 const query = <T extends HTMLElement>(s:string) => hero.querySelector<T>(s)!;
 const intro=query('[data-intro]'), end=query('[data-end]'), heading=intro.querySelector('h1')!, wake=query('[data-wake]');
 const endCta=end.querySelector<HTMLElement>('.end-actions a')||wake;
 const posterFirst=query('.hero-first'), posterLast=query('.hero-last'), filmEl=query<HTMLVideoElement>('.film'), stage=query('.hero-stage');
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
  const wipe=document.createElement('div');wipe.className='instinct-wipe';wipe.setAttribute('aria-hidden','true');
  const darken=document.createElement('div');darken.className='instinct-darken';darken.setAttribute('aria-hidden','true');
  stage.append(darken,wipe);
  hero.classList.add('instinct-motion');
  const lenis=new Lenis({autoRaf:false,duration:1.05,smoothWheel:true,syncTouch:false,anchors:true,prevent:node=>Boolean(node.closest('.bag-overlay, .sable-overlay, .film-ui'))});
  const onScroll=()=>ScrollTrigger.update();
  lenis.on('scroll',onScroll);
  const tick=(t:number)=>lenis.raf(t*1000);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);
  const state={p:0};
  let x=0,y=0,radius=0;
  const measure=()=>{
   const target=hero.dataset.phase==='end'?endCta:wake;
   const a=stage.getBoundingClientRect(),b=target.getBoundingClientRect();
   x=b.left+b.width/2-a.left;y=b.top+b.height/2-a.top;
   radius=Math.max(...[[0,0],[a.width,0],[0,a.height],[a.width,a.height]].map(([cx,cy])=>Math.hypot(cx-x,cy-y)))+8;
  };
  const ease=gsap.parseEase('power3.inOut'), clamp=gsap.utils.clamp(0,1);
  const clearVisuals=()=>{
   posterFirst.style.transform='';
   posterLast.style.transform='';
   filmEl.style.transform='';
   darken.style.opacity='0';
   end.style.transform='';end.style.opacity='';
   for(let i=0;i<letters.length;i++){letters[i].style.transform='';letters[i].style.opacity='';}
   wipe.style.clipPath='circle(0px at '+x+'px '+y+'px)';
   wipe.style.visibility='hidden';
   wipe.style.opacity='0';
  };
  const paint=()=>{
   const phase=hero.dataset.phase;
   if(phase!=='idle'&&phase!=='end'){clearVisuals();return;}
   const p=state.p;
   const zoom=ease(clamp(p/0.85));
   const scaleStr='scale('+(1+zoom*.25)+')';
   darken.style.opacity=(zoom*.58).toFixed(3);
   if(phase==='end'){
    posterFirst.style.transform='';
    posterLast.style.transform=scaleStr;
    filmEl.style.transform=hero.dataset.held==='true'?scaleStr:'';
   }else{
    posterLast.style.transform='';
    filmEl.style.transform='';
    posterFirst.style.transform=scaleStr;
   }
   if(phase==='idle'){
    end.style.transform='';end.style.opacity='';
    for(let i=0;i<letters.length;i++){
     const v=ease(clamp((p-.04-i*.013)/.48));
     letters[i].style.transform='translate3d(0,'+(-115*v)+'%,0)';
     letters[i].style.opacity=String(1-v);
    }
   }else{
    for(let i=0;i<letters.length;i++){letters[i].style.transform='';letters[i].style.opacity='';}
    const v=ease(clamp((p-.04)/.5));
    end.style.transform='translate3d(0,'+(-24*v)+'px,0)';
    end.style.opacity=String(1-v);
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
  const phaseObserver=new MutationObserver(()=>{measure();paint();if(hero.dataset.phase==='playing'||hero.dataset.phase==='loading')lenis.stop();else lenis.start()});
  phaseObserver.observe(hero,{attributes:true,attributeFilter:['data-phase','data-ready','data-held']});
  // Keep media controls functional: the existing controller alone owns playback.
  const onResize=()=>{measure();paint()};window.addEventListener('resize',onResize,{passive:true});
  const onScrollTo=(e:Event)=>{const top=(e as CustomEvent<number>).detail;if(typeof top==='number')lenis.scrollTo(top,{duration:0.9})};
  window.addEventListener('sable:scrollto',onScrollTo);
  document.fonts?.ready.then(()=>{if(wipe.isConnected){measure();paint();ScrollTrigger.refresh()}});
  dispose=()=>{
   phaseObserver.disconnect();window.removeEventListener('resize',onResize);window.removeEventListener('sable:scrollto',onScrollTo);
   animation.scrollTrigger?.kill();animation.kill();gsap.ticker.remove(tick);lenis.off('scroll',onScroll);lenis.destroy();
   clearVisuals();darken.remove();wipe.remove();hero.classList.remove('instinct-motion');
   heading.innerHTML=original;if(originalLabel===null)heading.removeAttribute('aria-label');else heading.setAttribute('aria-label',originalLabel);
  };
 }
 mq.addEventListener('change',setup);setup();
 return()=>{mq.removeEventListener('change',setup);dispose()};
}
