// The hero is an authored, static fragment. Playback is managed by one media
// state machine; React owns the surrounding page and its shopping controls.
export const heroMarkup = `
<div class="hero-depth-layer" data-hero-depth>
 <picture><source type="image/avif" srcset="/assets/first.avif"><img class="hero-poster hero-first" src="/assets/first.webp" width="854" height="480" alt="Black panther in an emerald studio" fetchpriority="high" decoding="sync"></picture>
 <picture><source type="image/avif" srcset="/assets/last.avif"><img class="hero-poster hero-last" src="/assets/last.webp" width="854" height="480" alt="Black panther emerging alongside the Rosette Boot in emerald studio light" loading="lazy" fetchpriority="low" decoding="async"></picture>
 <video class="film" poster="/assets/first.webp" playsinline webkit-playsinline preload="none" muted disableremoteplayback aria-label="SABLE campaign film"><track kind="captions" src="/assets/film.vtt" srclang="en" label="English"></video>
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
  <button class="wake" type="button" data-wake aria-label="Wake him — play the SABLE campaign film with sound">
   <svg class="wake-ring" viewBox="0 0 112 112" aria-hidden="true"><circle cx="56" cy="56" r="54" class="ring-base"/><circle cx="56" cy="56" r="54" pathLength="100" class="ring-fill"/></svg>
   <span><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M3 9v6h4l5 4V5L7 9H3zm12 0a4 4 0 010 6m3-9a8 8 0 010 12"/></svg><span data-wake-label>Wake him</span></span>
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
  <button type="button" data-replay aria-label="Wake him again — replay the SABLE campaign film with sound">Wake him again ↻</button>
 </div>
</div>
<div class="film-ui" data-film-ui inert aria-hidden="true">
 <div class="mono film-caption" data-caption aria-live="polite" aria-atomic="true"></div>
 <div class="film-buttons"><button type="button" data-sound aria-pressed="false" aria-label="Mute film audio">MUTE</button><button type="button" data-skip>SKIP ↗</button></div>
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
 const wake=get<HTMLButtonElement>('[data-wake]'), replay=get<HTMLButtonElement>('[data-replay]'), sound=get<HTMLButtonElement>('[data-sound]'), skip=get<HTMLButtonElement>('[data-skip]');
 const label=get('[data-wake-label]'), status=get('[data-status]'), caption=get('[data-caption]'), bar=get('[data-progress]'), track=get('.track');
 const ring=root.querySelector<SVGCircleElement>('.ring-fill')!;
 const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
 let phase:Phase='idle', origin:'idle'|'end'='idle', token=0, timer:number|undefined, frame=0, disposed=false;
 let load=0, asked=false, played=false, warmTimer:number|undefined, warmed=false, held=false, replaying=false;
 let fadeOutTimer:number|undefined, fadeStarted=false;
 const first=get<HTMLImageElement>('.hero-first'), last=get<HTMLImageElement>('.hero-last'), preloader=get('[data-preloader]');
 const apple=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)||(/^((?!chrome|android).)*safari/i.test(navigator.userAgent));
 const webm='/assets/film.webm', mp4='/assets/film.mp4';
 let chosen=!apple&&v.canPlayType('video/webm; codecs="vp9, opus"')?webm:mp4;
 const connection=(navigator as Navigator & {connection?:{saveData?:boolean;effectiveType?:string}}).connection;
 const canPreloadFilm=()=>!motion.matches&&!connection?.saveData&&!/2g/.test(connection?.effectiveType||'');

 // Hybrid audio fade: element .volume on desktop/Chrome Android; Web Audio GainNode on iOS Safari where .volume is read-only.
 const volumeWritable=(()=>{try{const prev=v.volume;v.volume=0.5;const ok=Math.abs(v.volume-0.5)<0.05;v.volume=prev;return ok;}catch{return false;}})();
 let audioCtx:AudioContext|null=null, gainNode:GainNode|null=null, audioRaf=0;
 function stopAudioFade(){cancelAnimationFrame(audioRaf);audioRaf=0;}
 function ensureAudioGraph(){
  if(volumeWritable||gainNode)return;
  const Ctor=window.AudioContext||(window as unknown as {webkitAudioContext?:typeof AudioContext}).webkitAudioContext;
  if(!Ctor)return;
  try{
   audioCtx=new Ctor();
   const src=audioCtx.createMediaElementSource(v);
   gainNode=audioCtx.createGain();
   gainNode.gain.setValueAtTime(1,audioCtx.currentTime);
   src.connect(gainNode);
   gainNode.connect(audioCtx.destination);
  }catch{
   audioCtx=null;gainNode=null;
  }
 }
 function unlockAudioInGesture(){
  if(volumeWritable)return;
  ensureAudioGraph();
  if(audioCtx&&audioCtx.state!=='running'){
   audioCtx.resume().then(()=>{
    if(!disposed&&phase==='playing'&&!v.muted&&!fadeStarted&&gainNode&&audioCtx){
     const now=audioCtx.currentTime;
     gainNode.gain.cancelScheduledValues(now);
     gainNode.gain.setValueAtTime(0,now);
     gainNode.gain.linearRampToValueAtTime(1,now+0.45);
    }
   }).catch(()=>{});
  }
 }
 function setAudioLevel(val:number){
  const clamped=Math.max(0,Math.min(1,val));
  if(volumeWritable){try{v.volume=clamped}catch{}}
  else if(gainNode&&audioCtx){gainNode.gain.cancelScheduledValues(audioCtx.currentTime);gainNode.gain.setValueAtTime(clamped,audioCtx.currentTime);}
 }
 function rampAudio(from:number,to:number,ms:number,onDone?:()=>void){
  stopAudioFade();
  clearFadeOutTimer();
  if(!volumeWritable&&gainNode&&audioCtx){
   const now=audioCtx.currentTime;
   gainNode.gain.cancelScheduledValues(now);
   gainNode.gain.setValueAtTime(from,now);
   gainNode.gain.linearRampToValueAtTime(to,now+ms/1000);
   if(onDone){fadeOutTimer=window.setTimeout(onDone,ms);}
   return;
  }
  if(!volumeWritable){if(onDone)onDone();return;}
  setAudioLevel(from);
  const startMs=performance.now();
  const step=(now:number)=>{
   if(disposed){stopAudioFade();return;}
   const t=Math.min(1,(now-startMs)/Math.max(1,ms));
   const eased=t<0.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
   setAudioLevel(from+(to-from)*eased);
   if(t<1)audioRaf=requestAnimationFrame(step);
   else{audioRaf=0;if(onDone)onDone();}
  };
  audioRaf=requestAnimationFrame(step);
 }

 function prepare(warm:boolean){
  if(!v.getAttribute('src')){v.preload=warm?'auto':'none';v.src=chosen;if(warm)v.load();}
  else if(warm&&!warmed){v.preload='auto';v.load();}
  if(warm)warmed=true;
 }
 function scheduleWarm(){
  if(!canPreloadFilm()||warmed)return;
  if(warmTimer!==undefined){window.clearTimeout(warmTimer);warmTimer=undefined;}
  prepare(true);
 }
 function dismissLoader(){
  if(disposed||preloader.dataset.ready==='true')return;
  preloader.dataset.ready='true';
  root.dataset.ready='true';
  if(warmTimer===undefined&&canPreloadFilm()&&!warmed){
   warmTimer=window.setTimeout(()=>{warmTimer=undefined;if(!disposed&&phase==='idle'&&!document.hidden)scheduleWarm();},220);
  }
 }

 const cleanup: Array<()=>void>=[];
 function on(target:EventTarget,event:string,fn:EventListener){target.addEventListener(event,fn);cleanup.push(()=>target.removeEventListener(event,fn))}
 function show(el:HTMLElement,visible:boolean){el.inert=!visible;el.setAttribute('aria-hidden',String(!visible))}
 function clearTimer(){if(timer!==undefined){window.clearTimeout(timer);timer=undefined}}
 function clearFadeOutTimer(){if(fadeOutTimer!==undefined){window.clearTimeout(fadeOutTimer);fadeOutTimer=undefined}}
 function stopFrame(){cancelAnimationFrame(frame);frame=0}
 function setHeld(next:boolean){held=next;root.dataset.held=next?'true':'false'}
 function setPhase(next:Phase){
  phase=next;root.dataset.phase=next;
  const resting=next==='loading'?origin:next;
  root.dataset.resting=resting;root.dataset.poster=next==='playing'?origin:resting;
  show(intro,resting==='idle');show(end,resting==='end');show(ui,next==='playing');
  wake.setAttribute('aria-busy',String(next==='loading'));replay.setAttribute('aria-busy',String(next==='loading'));
  wake.disabled=next==='loading';replay.disabled=next==='loading';
  label.textContent='Wake him';
 }
 function buffered(){
  const d=v.duration;if(!Number.isFinite(d)||d<=0)return;
  let contiguous=0;
  for(let i=0;i<v.buffered.length;i++){if(v.buffered.start(i)<=contiguous+.08)contiguous=Math.max(contiguous,v.buffered.end(i));else break}
  load=Math.max(load,Math.min(1,contiguous/d));
  ring.style.strokeDashoffset=String(100-load*100);
  wake.dataset.loaded=String(Math.round(load*100));
 }
 function syncSound(){
  const muted=v.muted;
  sound.textContent=muted?'UNMUTE':'MUTE';
  sound.setAttribute('aria-pressed',String(muted));
  sound.setAttribute('aria-label',muted?'Unmute film audio':'Mute film audio');
 }
 function setCaption(next:string){
  if(caption.textContent!==next){
   caption.textContent=next;
   caption.dataset.active=next?'true':'false';
  }
 }
 function paint(){
  if(v.seeking||replaying)return;
  const d=v.duration,t=v.currentTime,p=Number.isFinite(d)&&d>0?Math.min(1,Math.max(0,t/d)):0;
  bar.style.transform='scaleX('+p+')';track.setAttribute('aria-valuenow',String(Math.round(p*100)));
  // Timed to the 4.042s campaign film: He wakes -> He walks it out -> Look closer.
  const next=t<0.15?'':t<1.45?'He wakes':t<1.62?'':t<2.92?'He walks it out':t<3.08?'':'Look closer';
  setCaption(next);
  if(Number.isFinite(d)&&d>1.2&&!fadeStarted&&t>=d-0.55){
   fadeStarted=true;
   if(!v.muted)rampAudio(volumeWritable?v.volume:1,0,480);
  }
 }
 function tick(){if(disposed||phase!=='playing')return;paint();frame=requestAnimationFrame(tick)}
 function beginFrames(){stopFrame();tick()}
 function fail(message:string){
  ++token;clearTimer();clearFadeOutTimer();stopFrame();stopAudioFade();asked=false;replaying=false;
  v.pause();v.muted=true;setAudioLevel(0);syncSound();setHeld(false);setCaption('');setPhase(origin);status.textContent=message;
 }
 function holdLastFrame(){
  const d=v.duration;
  if(Number.isFinite(d)&&d>0){
   try{if(v.currentTime<d-0.06)v.currentTime=Math.max(0,d-0.04)}catch{}
   setHeld(v.readyState>=2);
  }else{
   setHeld(false);
  }
 }
 function finish(focus:boolean,fromEnd=false){
  ++token;clearTimer();clearFadeOutTimer();stopFrame();stopAudioFade();asked=false;replaying=false;
  const finalize=()=>{
   v.pause();v.muted=true;setAudioLevel(0);syncSound();
   if(!fromEnd)holdLastFrame();else setHeld(v.readyState>=2);
   bar.style.transform='scaleX(1)';track.setAttribute('aria-valuenow','100');setCaption('');status.textContent='';setPhase('end');
   if(focus&&root.contains(document.activeElement))replay.focus({preventScroll:true});
  };
  if(!fromEnd&&phase==='playing'&&!v.muted){
   rampAudio(volumeWritable?v.volume:1,0,180,finalize);
  }else{
   finalize();
  }
 }
 function start(){
  if(disposed||phase==='loading'||phase==='playing')return;
  origin=phase==='end'?'end':'idle';const id=++token;asked=true;played=false;fadeStarted=false;
  clearFadeOutTimer();stopAudioFade();status.textContent='';
  bar.style.transform='scaleX(0)';track.setAttribute('aria-valuenow','0');setCaption('');
  const needsSeek=v.currentTime>0.05||v.ended;
  replaying=needsSeek;
  setHeld(false);
  setPhase(!needsSeek&&v.readyState>=3?'playing':'loading');
  if(warmTimer!==undefined){window.clearTimeout(warmTimer);warmTimer=undefined}
  prepare(true);
  v.playsInline=true;v.setAttribute('webkit-playsinline','');v.disableRemotePlayback=true;
  if(v.error){load=0;ring.style.strokeDashoffset='100';wake.dataset.loaded='0';v.load();}
  if(needsSeek){try{v.currentTime=0}catch{replaying=false}}
  unlockAudioInGesture();
  v.muted=false;
  setAudioLevel(0);
  syncSound();
  timer=window.setTimeout(()=>{if(id===token&&!played)fail('The film could not start in time. Please try again.')},15000);
  try{const promise=v.play();if(promise)promise.catch(()=>{if(id===token)fail('The film could not play. Please try again.')})}catch{if(id===token)fail('The film could not play. Please try again.')}
 }
 on(wake,'click',start);on(replay,'click',start);
 on(sound,'click',()=>{
  if(phase!=='playing')return;
  unlockAudioInGesture();
  if(v.muted){
   v.muted=false;syncSound();
   rampAudio(0,1,240);
  }else{
   rampAudio(volumeWritable?v.volume:1,0,180,()=>{v.muted=true;syncSound()});
  }
 });
 on(skip,'click',()=>{if(phase==='playing')finish(true,false)});
 for(const e of ['progress','loadedmetadata','loadeddata','canplay','canplaythrough','durationchange'])on(v,e,buffered);
 on(v,'seeked',()=>{if(replaying){replaying=false;if(phase==='playing'||asked)paint()}});
 on(v,'playing',()=>{
  if(!asked){v.pause();v.muted=true;return}
  played=true;if(!v.seeking&&v.currentTime<0.5)replaying=false;clearTimer();setPhase('playing');status.textContent='';
  if(!v.muted&&!fadeStarted)rampAudio(0,1,450);
  beginFrames();
 });
 on(v,'waiting',()=>{if(phase==='playing'){stopFrame();clearTimer();const id=token;timer=window.setTimeout(()=>{if(id===token&&phase==='playing')fail('Playback stalled. Please try again.')},15000)}});
 on(v,'timeupdate',()=>{if(phase==='playing')paint()});
 on(v,'ended',()=>{if(phase==='playing')finish(true,true)});
 on(v,'error',()=>{
  if(chosen===webm){
   chosen=mp4;v.src=mp4;v.preload='auto';load=0;ring.style.strokeDashoffset='100';wake.dataset.loaded='0';v.load();
   if(asked){const id=token;try{const p=v.play();if(p)p.catch(()=>{if(id===token)fail('The film could not play. Please try again.')})}catch{if(id===token)fail('The film could not play. Please try again.')}}
   return;
  }
  if(asked)fail('The film is unavailable. Please try again.');else if(chosen===mp4&&v.error)status.textContent='Film unavailable. Tap to retry.';
 });
 on(v,'webkitendfullscreen',()=>{if(phase==='playing'&&v.paused&&!v.ended)fail('Playback was interrupted. Tap to replay.')});
 on(document,'visibilitychange',()=>{if(document.hidden&&phase==='playing'){v.pause();v.muted=true;setAudioLevel(0);fail('Playback paused. Tap to replay.')}else if(!document.hidden&&phase==='idle')scheduleWarm()});
 const waitImage=(img:HTMLImageElement)=>img.complete?Promise.resolve():new Promise<void>(resolve=>{
  const done=()=>{img.removeEventListener('load',done);img.removeEventListener('error',done);resolve()};
  img.addEventListener('load',done,{once:true});img.addEventListener('error',done,{once:true});
 });
 const heroImage=motion.matches?last:first;
 waitImage(heroImage).then(()=>heroImage.decode?.().catch(()=>{})).then(dismissLoader);
 const loaderTimer=window.setTimeout(dismissLoader,1200);
 on(v,'volumechange',syncSound);
 on(motion,'change',()=>{if(motion.matches){origin='end';finish(false,false)}});
 v.pause();v.defaultMuted=true;v.muted=true;setAudioLevel(0);syncSound();buffered();
 setHeld(false);
 if(v.textTracks?.[0])v.textTracks[0].mode='hidden';
 if(motion.matches)dismissLoader();
 setPhase(motion.matches?'end':'idle');
 return ()=>{disposed=true;++token;clearTimer();clearFadeOutTimer();stopFrame();stopAudioFade();if(audioCtx)audioCtx.close().catch(()=>{});window.clearTimeout(loaderTimer);if(warmTimer!==undefined)window.clearTimeout(warmTimer);v.pause();v.muted=true;cleanup.forEach(fn=>fn())};
}
