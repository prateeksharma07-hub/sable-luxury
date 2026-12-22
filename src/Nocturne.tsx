import {Orbit} from './Orbit';
import {hd, uhd, replaySource} from './Entry';
import {useEffect, useRef, useState} from 'react';
import {PRODUCT_COLORWAYS as finishes, type LightboxPlate} from './sable-data';

type Selector = {index:number;select:(i:number)=>void; play:()=>void};
type Inspector = {inspect:(plate:LightboxPlate)=>void};

export function Arrow({back=false}:{back?:boolean}) {
 return <svg width="23" height="18" aria-hidden="true" viewBox="0 0 24 18" fill="none" stroke="currentColor" strokeWidth="1.3" style={{transform:back?'scaleX(-1)':''}}><path d="M1 9h21M15 2l7 7-7 7"/></svg>
}
function Flare(){
 return <svg width="24" height="24" viewBox="-16 -16 32 32" fill="currentColor" aria-hidden="true">
  {[0,30,60,90,120,150].map(a=><path key={a} d="M0 -16Q1 0 3 0Q1 0 0 16Q-1 0 -3 0Q-1 0 0 -16" transform={'rotate('+a+')'}/>)}
 </svg>
}
export function Frame({index,frame='00'}:{index:number;frame?:string}){
 return <span className="frame"><img src={'/assets/rosette360/'+frame+'.webp'} width="1680" height="560" alt={'Rosette Boot in '+finishes[index].name} draggable={false} decoding="async" style={{transform:'translateX(-'+index*100/3+'%)'}}/></span>
}
function Play({play}:{play:()=>void}){
 return <button className="play" onClick={play}><span><svg width="13" height="15" viewBox="0 0 13 15" fill="currentColor" aria-hidden="true"><path d="M2 1L12 7.5L2 14Z"/></svg></span>Watch film</button>
}
function Dial({index,select}:{index:number;select:(n:number)=>void}){
 return <div className="dial"><span className="micro">0{index+1}<i/>03</span>
 <button className="circle" aria-label="Previous finish" onClick={()=>select((index+2)%3)}><Arrow back/></button>
 <button className="circle" aria-label="Next finish" onClick={()=>select((index+1)%3)}><Arrow/></button></div>
}
function Atmosphere(){
 return <div className="air" aria-hidden="true">
  <svg viewBox="0 0 900 700" preserveAspectRatio="xMidYMid slice">
   {Array.from({length:135},(_,i)=><circle key={i} cx={(Math.sin(7*i)*438+450)} cy={(i*223)%690} r={.38+(i%8)*.085} opacity={.2+i%7*.09} fill="#fffbd3"/>)}
  </svg>
 </div>
}

export function Hero({index,select,play}:Selector){
 const el=useRef<HTMLElement>(null);
 useEffect(()=>{
  const node=el.current!;
  const still=matchMedia('(prefers-reduced-motion: reduce)');
  const move=(e:PointerEvent)=>{
   if(e.pointerType!=='mouse'||still.matches) return;
   node.style.setProperty('--x',String((e.clientX/innerWidth-.5)*2));
   node.style.setProperty('--y',String((e.clientY/innerHeight-.5)*2));
  };
  node.addEventListener('pointermove',move);
  return ()=>node.removeEventListener('pointermove',move);
 },[]);
 const c=finishes[index];
 return <section ref={el} className="hero" id="top" data-finish={index}>
  <div className="space">
   <div className="aura"/><Atmosphere/>
   <div className="orbit"><i/><b/><Flare/></div>
   <div className="shadow"/>
  </div>
  <div className="intro">
   <div className="micro"><Flare/>Drop 01 <i/> 300 numbered pairs</div>
   <h1 aria-label="The Rosette Boot">Rosette<br/><em>Boot</em></h1>
   <div className="lead">
    <a className="solid" href="#boot">Shop the boot <Arrow/></a>
    <Play play={play}/>
   </div>
  </div>
  <div className="artifact">
   <div className="hover"><div className="float" key={index}><Orbit index={index}>
    {index===0?<svg viewBox="0 0 880 880" className="cut" aria-hidden="true">
     <defs><clipPath id="profile" clipPathUnits="objectBoundingBox">
      <path transform="scale(.00113636 .00085616)" clipRule="evenodd" d="M43 813L54 754L72 748L72 741L79 740Q78 678 163 663C319 646 455 548 504 324L555 328Q568 329 572 347L685 350Q690 337 707 339Q714 332 746 335L747 295C748 245 810 246 806 281C805 310 774 320 769 344C734 543 819 555 800 702L808 711L823 715L830 837L798 841L792 816L778 816L774 841L741 843L732 819L721 819L715 844L683 844L676 821L664 821L658 845L622 845L585 826L585 785L485 811L484 835L457 841L449 819L435 820L430 846L393 850L384 826L369 827L363 852L321 852L313 828L299 828L291 852L249 851L242 826L226 825L218 848L176 844L172 819L158 817L150 840L110 834L108 809L96 807L89 828L55 819L54 797L50 796L47 815ZM764 332C774 313 803 294 784 268C766 262 761 292 764 332Z"/>
     </clipPath></defs>
     <foreignObject width="880" height="1168" y="-112">
      <picture><source type="image/avif" srcSet="/assets/side.avif"/><img src="/assets/side.webp" fetchPriority="high" width="880" height="1168" alt="" style={{clipPath:'url(#profile)'}}/></picture>
     </foreignObject>
    </svg>:<Frame index={index}/>}
   </Orbit></div></div>
   <span className="dragHint" aria-hidden="true">↔ &nbsp; Drag to turn</span>
   <a href="#atelier" className="studioLink"><svg viewBox="0 0 24 24" width="19" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><path d="M12 1L22 6.5V17.5L12 23L2 17.5V6.5ZM2 6.5L12 12L22 6.5M12 12V23"/></svg>3D Studio</a>
  </div>
  <div className="heroBase">
   <div className="finish"><div role="group" aria-label="Preview finish">{finishes.map((f,i)=><button key={i} aria-label={f.name} aria-pressed={index===i} onClick={()=>select(i)}><i style={{background:f.swatch}}/></button>)}</div><span aria-live="polite">{c.name} <b>·</b> ${c.price}</span></div>
   <a href="#origin" className="down micro">Scroll <span>↓</span></a>
   <Dial index={index} select={select}/>
  </div>
 </section>
}
export function Film({close}:{close:()=>void}){
 const [quality,setQuality]=useState(replaySource);
 const dialog=useRef<HTMLDialogElement>(null);
 const [scene,setScene]=useState(0);
 const [error,setError]=useState(false);
 useEffect(()=>{
  const d=dialog.current!;
  d.showModal();
  return ()=>d.close();
 },[]);
 const name=scene===0?'film':'leather';
 return <dialog className="cinema" ref={dialog} aria-label="SABLE campaign film" onCancel={close}>
  <div className="row"><span className="brand">SABLE</span>
   {!scene&&<button className="micro" aria-label="4K upscale" aria-pressed={quality===uhd}
    onClick={()=>{setError(false);setQuality(quality===uhd?hd:uhd)}}>{quality===uhd?'4K ✓':'4K'}</button>}
   <button onClick={close}>Close ✕</button></div>
  {scene===2?<div className="endFilm"><Frame index={0}/><h2>Rosette Boot</h2><button className="under" onClick={()=>setScene(0)}>Replay film ↻</button></div>:
  <video key={scene+quality} playsInline autoPlay controls poster={'/assets/'+(scene?'leather-poster':'first')+'.webp'} onEnded={()=>setScene(scene+1)} onError={()=>setError(true)} muted={scene===1}>
   {!scene&&quality.endsWith('.mp4')&&<source type="video/mp4" src={quality}/>}
   <source type="video/webm" src={'/assets/'+name+'.webm'}/><source type="video/mp4" src={'/assets/'+name+'.mp4'} onError={()=>setError(true)}/>
   {!scene&&<track kind="captions" label="English" srcLang="en" src="/assets/film.vtt"/>}
  </video>}
  {error&&<p role="alert">Playback unavailable. Explore the stills below.</p>}
  <div className="row micro"><span>{['I / Instinct','II / Leather','III / Form'][scene]}</span><a href="#atelier" onClick={close}>3D Studio ↗</a></div>
 </dialog>
}
function Photo({id,alt,wide=false}:{id:string;alt:string;wide?:boolean}){
 const set=(ext:string)=>wide?'/assets/'+id+'.'+ext:'/assets/'+id+'-480.'+ext+' 480w, /assets/'+id+'.'+ext+' 880w';
 return <picture><source type="image/avif" srcSet={set('avif')} sizes="(max-width:700px) 92vw, 45vw"/><img loading="lazy" decoding="async" src={'/assets/'+id+'.webp'} srcSet={set('webp')} sizes="(max-width:700px) 92vw, 45vw" alt={alt} width={wide?1344:880} height={wide?752:1168}/></picture>
}
export function plate(id:string,title:string,alt:string):LightboxPlate {
 return {title,alt,src:'/assets/'+id+'.webp',avif:'/assets/'+id+'.avif',code:'SABLE  /  01'};
}
export function Campaign({play,inspect}:Inspector & {play:()=>void}){
 return <section id="origin">
  <div className="panther">
   <Photo id="cover" alt="A panther in emerald light" wide/>
   <div><p className="micro">01 / Campaign</p><h2>Under<br/><em>cover</em></h2><Play play={play}/></div>
  </div>
  <div className="diptych">
   <button onClick={()=>inspect(plate('hunt','In step','Panther and Rosette Boot in motion'))}><Photo id="hunt" alt="Panther and Rosette Boot in motion" wide/><span>01 / In step ↗</span></button>
   <div><Flare/><h2>Hidden in<br/><em>the grain</em></h2>
   <p>A panther’s markings come into view as it turns. On the Rosette Boot, a custom die presses that pattern into the leather. Light catches the edges with every step.</p><p>Cut from Italian hides, each pair is lasted in small batches and individually numbered in an edition of 300.</p></div>
   <button onClick={()=>inspect(plate('macro','Tonal relief','Embossed rosettes and woven gusset'))}><Photo id="macro" alt="Embossed rosettes and woven gusset"/><span>02 / Tonal relief ↗</span></button>
  </div>
 </section>
}

export function Collection({index,select}:Selector){
 const start=useRef(0);
 const c=finishes[index];
 return <section id="collection" data-finish={index} aria-label="Finish carousel" onKeyDown={e=>{
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();select((index+(e.key==='ArrowRight'?1:2))%3)}
 }}>
  <div className="row"><span className="micro">02 / The collection</span><Dial index={index} select={select}/></div>
  <div className="runway" onTouchStart={e=>start.current=(e.target as Element).closest('.orbital')?NaN:e.touches[0].clientX} onTouchEnd={e=>{
   const dx=e.changedTouches[0].clientX-start.current;
   if(Math.abs(dx)>45)select((index+(dx<0?1:2))%3);
  }}>
   <Atmosphere/>
   {finishes.map((f,i)=>{
    const offset=(i-index+4)%3-1;
    if(!offset)return <div className="centre" key="active" data-position="0"><Orbit index={i} runway><Frame index={i} frame="03"/></Orbit></div>;
    return <button key={f.id} aria-label={'View '+f.name} aria-pressed={false} data-position={offset} onClick={e=>{if(e.detail===0)e.currentTarget.closest("section")?.querySelector<HTMLButtonElement>(".dial button:last-child")?.focus({preventScroll:true});select(i)}}>
     <Frame index={i} frame="00"/>
     <span>{f.name}</span>
    </button>
   })}
  </div>
  <div className="description" key={index} aria-live="polite"><span className="micro">↔ Drag to turn</span><h2>{c.name}</h2><p>{c.atelierNote}</p><a className="solid" href="#atelier">Explore · ${c.price} <Arrow/></a></div>
 </section>
}
export function Lookbook({inspect}:Inspector){
 return <section id="lookbook">
  <div className="row"><h2>In <em>motion</em></h2><span className="micro">04 / Lookbook</span></div>
  <div className="plates">{[['portrait','Stillness','Seated model wearing the Rosette Boot'],['pair','The pair','Black lambskin boots in angled light'],['walk','Departure','Model walking in the Rosette Boot']].map(([id,title,alt],i)=>
   <button key={id} onClick={()=>inspect(plate(id,title,alt))}><Photo id={id} alt={alt}/><span className="row micro">0{i+1} / {title} <span>↗</span></span></button>)}</div>
  <a className="solid" href="#boot">Shop the boot <Arrow/></a>
 </section>
}
