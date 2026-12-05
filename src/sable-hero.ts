// The hero is an authored, static fragment. Playback is managed by one media
// state machine; React owns the surrounding page and its shopping controls.
export const heroMarkup = `
<img class="hero-poster hero-first" src="/assets/first.webp" width="854" height="480" alt="Black panther in an emerald studio" fetchpriority="high">
<img class="hero-poster hero-last" src="/assets/last.webp" width="854" height="480" alt="" aria-hidden="true" fetchpriority="low" decoding="async">
<video class="film" poster="/assets/first.webp" playsinline webkit-playsinline preload="none" muted disableremoteplayback aria-label="SABLE campaign film"></video>
<div class="sable-preloader" data-preloader aria-hidden="true"><span>SABLE<i>.</i></span><b></b></div>
<div class="shade"></div>
<div class="hero-copy intro-copy" data-intro>
 <p class="mono gold">DROP 01 · 300 PAIRS</p><h1>BORN<br>BLACK.</h1>
 <p class="hero-line">A black panther carries its markings in the dark. So do we.</p>
 <button class="wake" type="button" data-wake aria-label="Wake him — play film with sound">
  <svg class="wake-ring" viewBox="0 0 112 112" aria-hidden="true"><circle cx="56" cy="56" r="54" class="ring-base"/><circle cx="56" cy="56" r="54" pathLength="100" class="ring-fill"/></svg>
  <span><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M3 9v6h4l5 4V5L7 9H3zm12 0a4 4 0 010 6m3-9a8 8 0 010 12"/></svg><span data-wake-label>Wake him</span></span>
 </button>
</div>
<div class="hero-copy end-copy" data-end inert aria-hidden="true">
 <p class="mono gold">DROP 01 · 300 PAIRS</p><h1>HE CAME<br>FOR YOU.</h1>
 <p class="hero-line">The wild, in its most refined form.</p>
 <div class="end-actions"><a href="#boot">SHOP THE BOOT · $890 ↗</a><button type="button" data-replay>Wake him again ↻</button></div>
</div>
<div class="film-ui" data-film-ui inert aria-hidden="true">
 <div class="mono film-caption" data-caption aria-live="off"></div>
 <div class="film-buttons"><button type="button" data-sound aria-pressed="true">SOUND ON</button><button type="button" data-skip>SKIP ↗</button></div>
 <div class="track" role="progressbar" aria-label="Film progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i data-progress></i></div>
</div>
<p class="hero-status mono" data-status role="status" aria-live="polite"></p>
<span class="hero-index mono">01 / 01</span>`;

type Phase='idle'|'loading'|'playing'|'end';
export function mountHero(root: HTMLElement) {
 const get = <T extends HTMLElement>(s:string) => root.querySelector<T>(s)!;
 const v=get<HTMLVideoElement>('video'), intro=get('[data-intro]'), end=get('[data-end]'), ui=get('[data-film-ui]');
 const wake=get<HTMLButtonElement>('[data-wake]'), replay=get<HTMLButtonElement>('[data-replay]'), sound=get<HTMLButtonElement>('[data-sound]'), skip=get<HTMLButtonElement>('[data-skip]');
 const label=get('[data-wake-label]'), status=get('[data-status]'), caption=get('[data-caption]'), bar=get('[data-progress]'), track=get('.track');
 const ring=root.querySelector<SVGCircleElement>('.ring-fill')!;
 const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
 let phase:Phase='idle', origin:'idle'|'end'='idle', token=0, timer:number|undefined, frame=0, disposed=false;
 let load=0, asked=false, played=false, warmTimer:number|undefined, warmed=false;
 const first=get<HTMLImageElement>('.hero-first'), last=get<HTMLImageElement>('.hero-last'), preloader=get('[data-preloader]');
 const apple=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)||(/^((?!chrome|android).)*safari/i.test(navigator.userAgent));
 const webm='/assets/film.webm', mp4='/assets/film.mp4';
 let chosen=!apple&&v.canPlayType('video/webm; codecs="vp9, opus"')?webm:mp4;
 const connection=(navigator as Navigator & {connection?:{saveData?:boolean;effectiveType?:string}}).connection;
 function prepare(warm:boolean){
  if(!v.getAttribute('src')){v.preload=warm&&!apple?'auto':'none';v.src=chosen;}
  else if(warm&&!apple&&!warmed){v.preload='auto';v.load()}
  if(warm)warmed=true;
 }
 function scheduleWarm(){
  if(motion.matches||connection?.saveData||/2g/.test(connection?.effectiveType||''))return;
  if(warmTimer!==undefined)return;
  warmTimer=window.setTimeout(()=>{warmTimer=undefined;if(!disposed&&phase==='idle'&&!document.hidden)prepare(true)},600);
 }
 function dismissLoader(){preloader.dataset.ready='true';scheduleWarm()}

 const cleanup: Array<()=>void>=[];
 function on(target:EventTarget,event:string,fn:EventListener){target.addEventListener(event,fn);cleanup.push(()=>target.removeEventListener(event,fn))}
 function show(el:HTMLElement,visible:boolean){el.inert=!visible;el.setAttribute('aria-hidden',String(!visible))}
 function clearTimer(){if(timer!==undefined){window.clearTimeout(timer);timer=undefined}}
 function stopFrame(){cancelAnimationFrame(frame);frame=0}
 function setPhase(next:Phase){
  phase=next;root.dataset.phase=next;
  const resting=next==='loading'?origin:next;
  root.dataset.resting=resting;root.dataset.poster=next==='playing'?origin:resting;
  show(intro,resting==='idle');show(end,resting==='end');show(ui,next==='playing');
  wake.setAttribute('aria-busy',String(next==='loading'));replay.setAttribute('aria-busy',String(next==='loading'));
  wake.disabled=next==='loading';replay.disabled=next==='loading';
  label.textContent=next==='loading'?'Loading film':'Wake him';
 }
 function buffered(){
  const d=v.duration;if(!Number.isFinite(d)||d<=0)return;
  let contiguous=0;
  for(let i=0;i<v.buffered.length;i++){if(v.buffered.start(i)<=contiguous+.08)contiguous=Math.max(contiguous,v.buffered.end(i));else break}
  load=Math.max(load,Math.min(1,contiguous/d));
  ring.style.strokeDashoffset=String(100-load*100);
  wake.dataset.loaded=String(Math.round(load*100));
 }
 function syncSound(){sound.textContent=v.muted?'SOUND OFF':'SOUND ON';sound.setAttribute('aria-pressed',String(!v.muted))}
 function paint(){
  const d=v.duration,t=v.currentTime,p=Number.isFinite(d)&&d>0?Math.min(1,Math.max(0,t/d)):0;
  bar.style.transform='scaleX('+p+')';track.setAttribute('aria-valuenow',String(Math.round(p*100)));
  // Timing is in seconds, not percentage. This approved four-second preview
  // has two beats; the macro and “Look closer” belong to the missing Take 2.
  const next=t<.15?'':t<1.85?'He wakes':t<2.1?'':'He walks it out';
  if(caption.textContent!==next)caption.textContent=next;
 }
 function tick(){if(disposed||phase!=='playing')return;paint();frame=requestAnimationFrame(tick)}
 function beginFrames(){stopFrame();tick()}
 function fail(message:string){
  ++token;clearTimer();stopFrame();asked=false;v.pause();v.muted=true;syncSound();setPhase(origin);status.textContent=message;
 }
 function finish(focus:boolean){
  ++token;clearTimer();stopFrame();asked=false;v.pause();v.muted=true;syncSound();bar.style.transform='scaleX(1)';track.setAttribute('aria-valuenow','100');status.textContent='';setPhase('end');
  if(focus&&root.contains(document.activeElement))replay.focus({preventScroll:true});
 }
 function start(){
  if(disposed||phase==='loading'||phase==='playing')return;
  origin=phase==='end'?'end':'idle';const id=++token;asked=true;played=false;status.textContent='';bar.style.transform='scaleX(0)';track.setAttribute('aria-valuenow','0');caption.textContent='';
  setPhase('loading');
  if(warmTimer!==undefined){window.clearTimeout(warmTimer);warmTimer=undefined}
  prepare(false);
  v.preload='auto';
  // Safari requires the actual unmute and play in the original gesture.
  v.playsInline=true;v.setAttribute('webkit-playsinline','');v.disableRemotePlayback=true;
  if(v.error){load=0;ring.style.strokeDashoffset='100';wake.dataset.loaded='0';v.load();}
  try{v.currentTime=0}catch{/* metadata may not yet exist */}
  // Must run synchronously in the trusted click. Never play on mount or preload.
  v.muted=false;syncSound();
  timer=window.setTimeout(()=>{if(id===token&&!played)fail('The film is taking too long to load. Please try again.')},15000);
  try{const promise=v.play();if(promise)promise.catch(()=>{if(id===token)fail('The film could not play. Please try again.')})}catch{if(id===token)fail('The film could not play. Please try again.')}
 }
 on(wake,'click',start);on(replay,'click',start);
 on(sound,'click',()=>{if(phase==='playing'){v.muted=!v.muted;syncSound()}});
 on(skip,'click',()=>{if(phase==='playing')finish(true)});
 for(const e of ['progress','loadedmetadata','loadeddata','canplay','canplaythrough','durationchange'])on(v,e,buffered);
 on(v,'playing',()=>{if(!asked){v.pause();v.muted=true;return}played=true;clearTimer();setPhase('playing');status.textContent='';beginFrames()});
 on(v,'waiting',()=>{if(phase==='playing'){status.textContent='Loading film…';stopFrame();clearTimer();const id=token;timer=window.setTimeout(()=>{if(id===token&&phase==='playing')fail('Playback stalled. Please try again.')},15000)}});
 on(v,'timeupdate',()=>{if(phase==='playing')paint()});
 on(v,'ended',()=>{if(phase==='playing')finish(true)});
 on(v,'error',()=>{
  if(chosen===webm){chosen=mp4;v.src=mp4;load=0;ring.style.strokeDashoffset='100';wake.dataset.loaded='0';}
  if(asked)fail('The film is unavailable. Please try again.');else if(chosen===mp4&&v.error)status.textContent='Film unavailable. Tap to retry.';
 });
 on(v,'webkitendfullscreen',()=>{if(phase==='playing'&&v.paused&&!v.ended)fail('Playback was interrupted. Tap to replay.')});
 on(document,'visibilitychange',()=>{if(document.hidden&&phase==='playing'){v.pause();v.muted=true;fail('Playback paused. Tap to replay.')}else if(!document.hidden&&phase==='idle')scheduleWarm()});
 on(first,'load',dismissLoader);on(first,'error',dismissLoader);
 if(motion.matches){if(last.complete)dismissLoader();else{on(last,'load',dismissLoader);on(last,'error',dismissLoader)}}
 else if(first.complete)dismissLoader();
 const loaderTimer=window.setTimeout(dismissLoader,1800);
 on(v,'volumechange',syncSound);
 on(motion,'change',()=>{if(motion.matches){origin='end';finish(false)}});
 v.pause();v.defaultMuted=true;v.muted=true;syncSound();buffered();
 setPhase(motion.matches?'end':'idle');
 return ()=>{disposed=true;++token;clearTimer();stopFrame();window.clearTimeout(loaderTimer);if(warmTimer!==undefined)window.clearTimeout(warmTimer);v.pause();v.muted=true;cleanup.forEach(fn=>fn())};
}
