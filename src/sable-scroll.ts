// Native scroll choreography, with no external runtime dependency.
export function mountScroll(root: HTMLElement) {
 const media=window.matchMedia('(prefers-reduced-motion: reduce)');
 let raf=0;let observer:IntersectionObserver|undefined;
 const clamp=(x:number)=>Math.max(0,Math.min(1,x));
 const q=(s:string)=>root.querySelector<HTMLElement>(s);
 const story=q('.story-chapter'),marquee=q('.rarity-marquee'),count=q('[data-count]');
 const words=Array.from(root.querySelectorAll<HTMLElement>('.story-word'));
 const loops=Array.from(root.querySelectorAll<HTMLVideoElement>('[data-loop]'));
 const wipe=Array.from(root.querySelectorAll<HTMLElement>('.look figure,.main-shot'));
 const lines=Array.from(root.querySelectorAll<HTMLElement>('.chapter-line'));
 function progress(el:HTMLElement){const r=el.getBoundingClientRect();return clamp(-r.top/Math.max(1,r.height-innerHeight))}
 function frame(){
  raf=0;if(media.matches)return;
  if(story){const p=progress(story);words.forEach((w,i)=>w.style.opacity=String(.24+.76*clamp(p*(words.length+3)-i*.9)))}
  if(marquee){const r=marquee.getBoundingClientRect();marquee.style.transform='translateX('+(-clamp((innerHeight-r.top)/(innerHeight+r.height))*27)+'%)'}
  if(count){const r=count.getBoundingClientRect();count.textContent=String(Math.max(1,Math.round(clamp((innerHeight-r.top)/(.65*innerHeight))*10)))}
  wipe.forEach((e,i)=>{const r=e.getBoundingClientRect(),p=clamp((innerHeight-r.top)/(innerHeight*.4));e.style.setProperty('--wipe',String((1-p)*12)+'%');e.style.setProperty('--drift',String((.5-p)*(i%2?12:6))+'px')});
  lines.forEach(e=>{const r=e.getBoundingClientRect();e.style.transform='scaleX('+clamp((innerHeight-r.top)/(innerHeight*.4))+')'});
  const footer=q('.final-mask');if(footer){const r=footer.getBoundingClientRect();footer.style.setProperty('--mask',String((1-clamp((innerHeight-r.top)/(innerHeight*.45)))*100)+'%')}
 }
 function schedule(){if(!media.matches&&!raf)raf=requestAnimationFrame(frame)}
 function configure(){root.classList.toggle('scroll-motion',!media.matches);observer?.disconnect();if(media.matches){if(count)count.textContent='10';loops.forEach(v=>v.pause());return}
 observer=new IntersectionObserver(entries=>entries.forEach(e=>{const v=e.target as HTMLVideoElement;if(e.isIntersecting){if(!v.src&&v.dataset.loop){v.src=v.dataset.loop;v.load()}if(!v.hasAttribute('data-scrub'))v.play().catch(()=>{})}else v.pause()}),{rootMargin:'100px'});loops.forEach(v=>observer!.observe(v));schedule()}
 window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);media.addEventListener('change',configure);configure();
 return()=>{window.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule);media.removeEventListener('change',configure);observer?.disconnect();cancelAnimationFrame(raf);loops.forEach(v=>v.pause())}
}
