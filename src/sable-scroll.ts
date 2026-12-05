// Native scroll choreography, with no external runtime dependency.
export function mountScroll(root: HTMLElement) {
 const media=window.matchMedia('(prefers-reduced-motion: reduce)');
 let raf=0;let observer:IntersectionObserver|undefined;
 const clamp=(x:number)=>Math.max(0,Math.min(1,x));
 const q=(s:string)=>root.querySelector<HTMLElement>(s);
 const story=q('.story-chapter'),object=q('.object-chapter'),hero=q('.hero'),marquee=q('.rarity-marquee'),count=q('[data-count]');
 const intro=hero?.querySelector('h1');
 const original=intro?.innerHTML;
 if(intro) { for(const node of Array.from(intro.childNodes)) if(node.nodeType===3){const fragment=document.createDocumentFragment();for(const char of node.textContent||''){const span=document.createElement('span');span.className='hero-letter';span.textContent=char;fragment.append(span)}node.replaceWith(fragment)}}
 const boot=object?.querySelector<HTMLImageElement>('[data-boot-turn]');let bootLoaded=false,lastBoot=-1;const bootImages:HTMLImageElement[]=[];
 const words=Array.from(root.querySelectorAll<HTMLElement>('.story-word'));
 const specs=Array.from(root.querySelectorAll<HTMLElement>('.object-spec'));
 const loops=Array.from(root.querySelectorAll<HTMLVideoElement>('[data-loop]'));
 const wipe=Array.from(root.querySelectorAll<HTMLElement>('.look figure,.main-shot'));
 const lines=Array.from(root.querySelectorAll<HTMLElement>('.chapter-line'));
 function progress(el:HTMLElement){const r=el.getBoundingClientRect();return clamp(-r.top/Math.max(1,r.height-innerHeight))}
 function frame(){
  raf=0;if(media.matches)return;
  if(hero){const p=clamp(-hero.getBoundingClientRect().top/Math.max(1,hero.clientHeight));hero.style.setProperty('--exit',String(p));if(hero.dataset.phase==='idle')hero.querySelectorAll<HTMLElement>('.hero-letter').forEach((el,i)=>{const v=clamp((p-i*.012)*1.65);el.style.transform='translateY('+(-v*105)+'%)';el.style.opacity=String(1-v)})}
  if(story){const p=progress(story);words.forEach((w,i)=>w.style.opacity=String(.24+.76*clamp(p*(words.length+3)-i*.9)))}
  if(object){const p=progress(object);object.style.setProperty('--object-progress',String(p));specs.forEach((s,i)=>{s.style.opacity=String(.28+.72*clamp(p*4-i));s.style.transform='translateY('+((1-clamp(p*4-i))*10)+'px)'});if(boot){const r=object.getBoundingClientRect();if(!bootLoaded&&r.top<innerHeight*1.5&&r.bottom>0){bootLoaded=true;for(let i=0;i<40;i++){const im=new Image();im.onload=schedule;im.src='/assets/boot-turn/'+String(i).padStart(2,'0')+'.webp';bootImages.push(im)}}const idx=Math.round(p*39);if(idx!==lastBoot&&bootImages[idx]?.complete&&bootImages[idx]?.naturalWidth){boot.src=bootImages[idx].src;lastBoot=idx}}}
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
 return()=>{window.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule);media.removeEventListener('change',configure);observer?.disconnect();cancelAnimationFrame(raf);loops.forEach(v=>v.pause());if(intro&&original)intro.innerHTML=original}
}
