// The hero is an authored, static fragment. Playback is managed by one media
// state machine; React owns the surrounding page and its shopping controls.
export const heroMarkup = `
<div class="hero-depth-layer" data-hero-depth>
 <img class="hero-poster hero-first" src="/assets/rosette-ad.webp" width="1280" height="720" alt="The black SABLE Rosette Boot in profile">
 <img class="hero-poster hero-last" src="/assets/rosette-ad.webp" width="1280" height="720" alt="The black SABLE Rosette Boot in profile">
 <video class="film" poster="/assets/rosette-ad.webp" playsinline webkit-playsinline preload="none" muted disableremoteplayback aria-label="SABLE campaign film"></video>
</div>
<div class="hero-ambient-grid" aria-hidden="true"><i></i><i></i><i></i></div>
<div class="hero-glow" aria-hidden="true"></div>
<div class="sable-preloader" data-preloader aria-hidden="true"><span>SABLE<i>.</i></span><b></b></div>
<div class="shade"></div>
<div class="hero-copy intro-copy" data-intro>
 <p class="mono gold hero-eyebrow"><span class="eyebrow-dot" aria-hidden="true"></span>DROP 01 · EDITION OF 300 PAIRS</p>
 <h1>BORN<br>BLACK.</h1>
 <p class="hero-line">Concealed rosettes pressed into matte black lambskin. Revealed only in motion.</p>
 <div class="hero-cta-cluster">
  <button class="wake" type="button" data-wake aria-label="Play the Rosette Boot film">
   <svg class="wake-ring" viewBox="0 0 112 112" aria-hidden="true"><circle cx="56" cy="56" r="54" class="ring-base"/><circle cx="56" cy="56" r="54" pathLength="100" class="ring-fill"/></svg>
   <span><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M6 3L20 12L6 21Z"/></svg><span data-wake-label>Play film</span></span>
  </button>
  <div class="hero-quick-links">
   <a class="hero-pill-primary" href="#atelier">EXPLORE 360° STUDIO ↓</a>
   <a class="hero-pill-secondary" href="#boot">ACQUIRE · $890 ↗</a>
  </div>
 </div>
</div>
<div class="hero-copy end-copy" data-end inert aria-hidden="true">
 <p class="mono gold hero-eyebrow"><span class="eyebrow-dot" aria-hidden="true"></span>DROP 01 · EDITION OF 300 PAIRS</p>
 <h1>SILENCE<br>IN LEATHER.</h1>
 <p class="hero-line">One silhouette. Tonal embossed hide on a sculpted rubber sole.</p>
 <div class="end-actions">
  <a class="end-primary" href="#boot">ACQUIRE THE BOOT · $890 ↗</a>
  <a class="end-secondary" href="#atelier">SPIN 360° ↻</a>
  <button type="button" data-replay aria-label="Replay the Rosette Boot film">Replay film ↻</button>
 </div>
</div>
<div class="film-ui" data-film-ui inert aria-hidden="true">
 <select data-quality aria-label="Film quality"><option value="720">720p</option><option value="1080">1080p</option><option value="2160">4K (upscaled)</option></select>
 <div class="film-buttons"><button type="button" data-pause>PAUSE</button><button type="button" data-skip>SKIP ↗</button></div>
 <div class="track" role="progressbar" aria-label="Film progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i data-progress></i></div>
</div>
<p class="hero-status mono" data-status role="status" aria-live="polite"></p>
<div class="hero-telemetry mono" aria-hidden="true">
 <span>SABLE / RB–001</span>
 <span>01 / 06</span>
</div>`;

type Phase='idle'|'loading'|'playing'|'end';
export function mountHero(root: HTMLElement) {
 const get = <T extends HTMLElement>(s:string) => root.querySelector<T>(s)!;
 const v=get<HTMLVideoElement>('video'), intro=get('[data-intro]'), end=get('[data-end]'), ui=get('[data-film-ui]');
 const wake=get<HTMLButtonElement>('[data-wake]'), replay=get<HTMLButtonElement>('[data-replay]'), pause=get<HTMLButtonElement>('[data-pause]'), skip=get<HTMLButtonElement>('[data-skip]');
 const status=get('[data-status]'), bar=get('[data-progress]'), track=get('.track'), quality=get<HTMLSelectElement>('[data-quality]');
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const network=(navigator as Navigator & {connection?:{saveData?:boolean;effectiveType?:string}}).connection;
 quality.value=innerWidth<760 || network?.saveData || /[23]g/.test(network?.effectiveType||'')?'720':'1080';
 const events=new AbortController();
 const on=(target:EventTarget,key:string,fn:EventListener)=>target.addEventListener(key,fn,{signal:events.signal});
 let phase:Phase='idle',origin:Phase='idle',serial=0,timer=0;
 function state(next:Phase){
  phase=next;
  const resting=next==='loading'?origin:next;
  root.dataset.phase=next;
  root.dataset.resting=resting;
  root.dataset.poster=resting;
  root.dataset.held='false';
  for(const [el,visible] of [[intro,resting==='idle'],[end,resting==='end'],[ui,next==='playing']] as const){
   el.inert=!visible;
   el.setAttribute('aria-hidden',String(!visible));
  }
  wake.disabled=replay.disabled=next==='loading';
 }
 function finish(error=''){
  ++serial;
  clearTimeout(timer);
  const focus=ui.contains(document.activeElement);
  v.pause();
  state(error?origin:'end');
  status.textContent=error;
  if(focus)(phase==='end'?replay:wake).focus({preventScroll:true});
 }
 function fail(){
  if(phase==='playing'||phase==='loading')finish('Film unavailable. Please try again.');
 }
 function guard(){
  clearTimeout(timer);
  timer=window.setTimeout(fail,8000);
 }
 function play(){
  const id=serial;
  guard();
  v.play().catch(()=>{if(id===serial)fail()});
 }
 function start(){
  if(phase==='loading'||phase==='playing')return;
  origin=phase;
  state('loading');
  status.textContent='';
  bar.style.transform='scaleX(0)';
  track.setAttribute('aria-valuenow','0');
  ++serial;
  const url='/assets/rosette-'+quality.value+'.mp4';
  if(v.getAttribute('src')!==url||v.error)v.src=url;
  else v.currentTime=0;
  v.muted=true;
  play();
 }
 on(wake,'click',start);
 on(replay,'click',start);
 on(quality,'change',()=>{
  const time=v.currentTime,paused=v.paused,id=++serial;
  v.src='/assets/rosette-'+quality.value+'.mp4';
  v.addEventListener('loadedmetadata',()=>{
   if(serial!==id)return;
   v.currentTime=Math.min(time,v.duration);
   if(paused)clearTimeout(timer);
  },{once:true,signal:events.signal});
  v.preload='auto';
  guard();
  if(!paused)play();
 });
 on(v,'playing',()=>{
  if(phase!=='loading'&&phase!=='playing'){v.pause();return}
  clearTimeout(timer);
  const focus=phase==='loading'&&root.contains(document.activeElement);
  state('playing');
  pause.textContent='PAUSE';
  if(focus)pause.focus({preventScroll:true});
 });
 on(v,'timeupdate',()=>{
  if(phase!=='playing'||!v.duration)return;
  const p=v.currentTime/v.duration;
  bar.style.transform='scaleX('+p+')';
  track.setAttribute('aria-valuenow',String(Math.round(p*100)));
 });
 on(v,'waiting',()=>{if(!v.paused)guard()});
 on(v,'error',fail);
 on(v,'ended',()=>{if(phase==='playing')finish()});
 on(pause,'click',()=>{
  if(v.paused)play();
  else {clearTimeout(timer);v.pause();pause.textContent='RESUME'}
 });
 on(skip,'click',()=>finish());
 on(document,'keydown',e=>{if((e as KeyboardEvent).key==='Escape'&&(phase==='playing'||phase==='loading'))finish()});
 on(document,'visibilitychange',()=>{if(document.hidden&&(phase==='playing'||phase==='loading'))finish()});
 on(motion,'change',()=>{if(motion.matches)finish()});
 const ready=()=>{
  get('[data-preloader]').dataset.ready='true';
  root.dataset.ready='true';
 };
 const poster=get<HTMLImageElement>('.hero-first');
 if(poster.complete)ready();else {on(poster,'load',ready);on(poster,'error',ready)}
 const loader=window.setTimeout(ready,1200);
 state(motion.matches?'end':'idle');
 return ()=>{++serial;events.abort();clearTimeout(timer);clearTimeout(loader);v.pause();v.removeAttribute('src');v.load()};
}
