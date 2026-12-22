import {useLayoutEffect, useRef, useState} from 'react';
import './entry.css';

const sessionKey = 'sable-entry-v3';
const reduced = '(prefers-reduced-motion: reduce)';
function network() {
 return (navigator as Navigator & {connection?:{saveData?:boolean; effectiveType?:string}}).connection;
}
function conserveData() {
 const n = network();
 return n?.saveData || ['2g','slow-2g'].includes(n?.effectiveType || '');
}
export function shouldShowEntry() {
 if (location.hash || matchMedia(reduced).matches || conserveData() ||
     typeof HTMLDialogElement === 'undefined' || !HTMLDialogElement.prototype.showModal) return false;
 try { return !sessionStorage.getItem(sessionKey) } catch { return true }
}

export const hd = '/assets/instinct.mp4?stride=1';
export const compact = '/assets/instinct-720.mp4?stride=1';
export function replaySource() {
 return conserveData() || network()?.effectiveType === '3g' ? compact : hd;
}

export function Entry({close}:{close:()=>void}) {
 const modal = useRef<HTMLDialogElement>(null);
 const player = useRef<HTMLVideoElement>(null);
 const [sound,setSound] = useState(false);
 const [leaving,setLeaving] = useState(false);
 useLayoutEffect(()=>{
  const dialog = modal.current!;
  const video = player.current!;
  const motion = matchMedia(reduced);
  let live = true;
  dialog.showModal();
  try { sessionStorage.setItem(sessionKey,'1') } catch {}
  // A busy decoder may be making progress even before the first paint.
  // Bound startup and abandon stalls without cutting off a healthy ten-second film.
  let guard = window.setTimeout(close,4000);
  const initial = performance.now();
  const loading = () => {
   if (dialog.classList.contains('running')) return;
   window.clearTimeout(guard);
   guard=window.setTimeout(close,Math.max(0,Math.min(2400,4500-(performance.now()-initial))));
  };
  const started = () => {
   window.clearTimeout(guard);
   guard = window.setTimeout(close,14000);
   dialog.classList.add('running');
  };
  const finish = () => { if (live) close() };
  const progress = () => {
   if (!video.duration) return;
   dialog.style.setProperty('--played',String(video.currentTime/video.duration));
   if (video.currentTime >= 0.25) dialog.classList.add('wideShot');
  };
  video.addEventListener('progress',loading);
  video.addEventListener('playing',started);
  video.addEventListener('timeupdate',progress);
  motion.addEventListener('change',finish);
  window.addEventListener('hashchange',finish);
  video.muted = true;
  video.src = innerWidth < 760 ? compact : replaySource();
  video.play().catch(finish);
  return ()=>{
   live = false;
   window.clearTimeout(guard);
   video.removeEventListener('progress',loading);
   video.removeEventListener('playing',started);
   video.removeEventListener('timeupdate',progress);
   motion.removeEventListener('change',finish);
   window.removeEventListener('hashchange',finish);
   video.pause();
   video.removeAttribute('src');
   video.load();
   dialog.close();
  };
 },[close]);
 useLayoutEffect(()=>{
  if (!leaving) return;
  const timer = window.setTimeout(close,340);
  return ()=>window.clearTimeout(timer);
 },[leaving,close]);

 return <dialog className="entry" ref={modal} aria-label="SABLE opening film"
  data-leaving={leaving} onCancel={e=>{e.preventDefault();close()}}>
  <img className="entryStill" src="/assets/instinct.webp" alt="" fetchPriority="high"/>
  <video ref={player} muted={!sound} playsInline preload="auto" disablePictureInPicture
   aria-label="A black panther approaches beside a model in a long leather coat, followed by the Rosette Boot"
   onEnded={()=>setLeaving(true)} onError={close}>
   <track kind="captions" label="English" srcLang="en" src="/assets/instinct.vtt"/>
  </video>
  <div className="entryMark">SABLE</div>
  <div className="entryBar">
   <button className="entrySkip" onClick={close}>Skip intro
    <svg viewBox="0 0 24 14" width="23" height="14" stroke="currentColor" fill="none" aria-hidden="true"><path d="M0 7h22m-6-6 6 6-6 6"/></svg>
   </button>
   <div aria-hidden="true"><i/></div>
   <button className="entrySound" aria-pressed={sound} aria-label="Sound" onClick={()=>{
    const video=player.current!;
    video.muted=sound;
    if(video.textTracks[0])video.textTracks[0].mode=sound?'disabled':'showing';
    setSound(!sound);
   }}>
    <svg viewBox="0 0 22 18" width="22" height="18" stroke="currentColor" aria-hidden="true">
     <path d={sound?'M2 6v6m4-10v14m4-12v10m4-13v16m4-11v6':'M2 7v4m4-6v8m4-6v4m4-7v10m4-7v4'}/>
    </svg>Sound {sound?'on':'off'}
   </button>
  </div>
 </dialog>
}
