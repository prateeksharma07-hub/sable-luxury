import {useLayoutEffect, useRef, useState} from 'react';
import './entry.css';

const sessionKey = 'sable-entry-v1';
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

export const hd = '/assets/nocturne-hd.mp4';
export const uhd = '/assets/nocturne-4k.mp4';
export function replaySource() {
 if (conserveData() || network()?.effectiveType === '3g') return '/assets/film.webm';
 return hd;
}

// Only spend UHD bandwidth on large displays with a smooth decoder.
async function openingSource(video:HTMLVideoElement) {
 const normal = replaySource();
 if (!video.canPlayType('video/mp4; codecs="avc1.640028, mp4a.40.2"')) return '/assets/film.webm';
 if (normal!==hd && !video.canPlayType('video/webm; codecs="vp9, opus"')) return '/assets/film.mp4';
 if (normal !== hd || innerWidth < 1200 || innerWidth * devicePixelRatio < 2560 ||
     !navigator.mediaCapabilities?.decodingInfo) return normal;
 try {
  const result = await Promise.race([
   navigator.mediaCapabilities.decodingInfo({type:'file',video:{
    contentType:'video/mp4; codecs="avc1.640c33"', width:3840, height:2160,
    bitrate:5900000, framerate:24
   }}),
   new Promise<null>(resolve=>setTimeout(()=>resolve(null),120))
  ]);
  return result?.supported && result.smooth ? uhd : normal;
 } catch { return normal }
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
  let startLimit:number|undefined;
  const loading = () => {
   startLimit = window.setTimeout(()=>{
    // Metadata can arrive before a software decoder has produced its first frame.
    if (video.readyState >= 1) startLimit = window.setTimeout(close,600);
    else close();
   },1800);
  };
  const endLimit = window.setTimeout(close,6500);
  const started = () => {
   window.clearTimeout(startLimit);
   dialog.classList.add('running');
  };
  const finish = () => { if (live) close() };
  const progress = () => {
   if (!video.duration) return;
   dialog.style.setProperty('--played',String(video.currentTime/video.duration));
   if (video.currentTime >= 1.8) dialog.classList.add('wideShot');
  };
  video.addEventListener('loadstart',loading,{once:true});
  video.addEventListener('playing',started);
  video.addEventListener('timeupdate',progress);
  motion.addEventListener('change',finish);
  window.addEventListener('hashchange',finish);
  video.muted = true;
  openingSource(video).then(src=>{
   if (!live) return;
   video.src = src;
   video.play().catch(finish);
  });
  return ()=>{
   live = false;
   window.clearTimeout(startLimit);
   window.clearTimeout(endLimit);
   video.removeEventListener('loadstart',loading);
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
  <img className="entryStill" src="/assets/first.webp" alt="" fetchPriority="high"/>
  <video ref={player} muted={!sound} playsInline preload="auto" disablePictureInPicture
   aria-label="A black panther strides alongside the Rosette Boot"
   onEnded={()=>setLeaving(true)} onError={close}>
   <track kind="captions" label="English" srcLang="en" src="/assets/film.vtt"/>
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
