import {useRef, useState, useEffect} from 'react';
import type {Camera} from './boot';
import {PRODUCT_COLORWAYS, type LightboxPlate} from './sable-data';
import {Frame, plate} from './Nocturne';

const views: [string,number,number,number,Camera['focus'],string,string][]=[
 ['Profile',.28,.12,1,[435,282,0],'00','Drag to rotate · Arrow keys to turn and tilt'],
 ['Rosettes',.52,.32,1.82,[392,220,0],'32','Light traces the pressed pattern across the vamp.'],
 ['Heel',-1.98,.22,1.1,[584,306,0],'09','A folded leather pull sits above the back seam.'],
 ['Sole',.12,-.78,1.13,[415,73,0],'18','Deep lugs frame the arch of the sculpted sole.']
];
const gallery=[['side','Profile'],['heel','Heel'],['pair','Pair'],['macro','Texture']];
const limited=(n:number,lo:number,hi:number)=>Math.min(hi,Math.max(lo,n));

export default function Studio({index,paused,inspect}:{index:number;paused:boolean;inspect:(p:LightboxPlate)=>void}){
 const canvas=useRef<HTMLCanvasElement>(null);
 const [ready,setReady]=useState(false);
 const [fallback,setFallback]=useState(false);
 const [view,setView]=useState(0);
 const [images,setImages]=useState(false);
 const [angle,setAngle]=useState('00');
 const [zoom,setZoom]=useState(1);
 const visible=useRef(false);
 const camera=useRef<Camera>({yaw:.28,pitch:.12,zoom:1,focus:[435,282,0],finish:index,lamp:0});
 const invalidate=useRef(()=>{});
 const animation=useRef(0);
 const dragging=useRef<{x:number;y:number;id:number}|null>(null);
 const photo=images||fallback;
 const cw=PRODUCT_COLORWAYS[index];
 useEffect(()=>{
  if(photo)return;
  const el=canvas.current!;
  let dead=false,frame=0,started=false;
  let engine:ReturnType<typeof import('./boot').createBoot>|undefined;
  const nav=navigator as Navigator & {deviceMemory?:number;connection?:{saveData?:boolean}};
  const light=!!nav.connection?.saveData||(nav.deviceMemory||8)<=4||navigator.hardwareConcurrency<=4||innerWidth<720;
  let ratio=Math.min(devicePixelRatio,light?1.4:1.65);
  let slow=0,previous=0;
  const size=()=>{
   const width=el.clientWidth,height=el.clientHeight;
   if(!width||!height)return;
   const scale=Math.min(ratio,Math.sqrt((light?490000:1420000)/(width*height)));
   const w=Math.round(width*scale),h=Math.round(height*scale);
   if(el.width!==w||el.height!==h){el.width=w;el.height=h}
  };
  const draw=(time:number)=>{
   frame=0;
   if(dead||!engine||!visible.current||document.hidden||el.closest('[inert]'))return;
   const delta=time-previous;previous=time;
   if(delta>31&&delta<140&&++slow>=5&&ratio>.8){ratio=Math.max(.8,ratio*.8);slow=0;size()}
   engine.draw(camera.current);
   setReady(true);
  };
  const request=()=>{if(!frame&&engine&&visible.current&&!dead)frame=requestAnimationFrame(draw)};
  invalidate.current=request;
  const resize=new ResizeObserver(()=>{size();request()});
  const fail=()=>{if(!dead){setFallback(true);setReady(false)}};
  const load=async()=>{
   if(started||dead)return;
   started=true;
   try{
    const img=new Image();
    img.src=light?'/assets/side-480.webp':'/assets/side.webp';
    const [mod]=await Promise.all([import('./boot'),img.decode()]);
    if(dead)return;
    engine=mod.createBoot(el,img,light);
    resize.observe(el);size();request();
   }catch{fail()}
  };
  const io=new IntersectionObserver(([entry])=>{
   visible.current=entry.isIntersecting;
   if(visible.current){void load();request()}
   else cancelAnimationFrame(animation.current);
  },{rootMargin:'180px 0px'});
  io.observe(el);
  el.addEventListener('webglcontextlost',fail);
  document.addEventListener('visibilitychange',request);
  return ()=>{
   dead=true;io.disconnect();resize.disconnect();
   document.removeEventListener('visibilitychange',request);
   el.removeEventListener('webglcontextlost',fail);
   cancelAnimationFrame(frame);cancelAnimationFrame(animation.current);
   engine?.release();invalidate.current=()=>{};
  };
 },[photo]);
 useEffect(()=>{camera.current.finish=index;if(!paused)invalidate.current()},[index,paused]);
 function select(i:number){
  cancelAnimationFrame(animation.current);
  setView(i);
  const [,yaw,pitch,z,focus,frame]=views[i];
  setAngle(frame);setZoom(z);
  const c=camera.current,from={...c},start=performance.now();
  const turn=Math.atan2(Math.sin(yaw-from.yaw),Math.cos(yaw-from.yaw));
  const move=(now:number)=>{
   const t=matchMedia('(prefers-reduced-motion: reduce)').matches||photo?1:limited((now-start)/330,0,1);
   const f=1-(1-t)**3;
   c.yaw=from.yaw+f*turn;c.pitch=from.pitch+f*(pitch-from.pitch);
   c.focus=focus.map((v,j)=>from.focus[j]+(v-from.focus[j])*f) as Camera['focus'];
   c.zoom=from.zoom+(z-from.zoom)*f;
   invalidate.current();
   if(t<1)animation.current=requestAnimationFrame(move);
  };
  move(start);
 }
 function turn(dx:number,dy=0){
  cancelAnimationFrame(animation.current);
  if(photo){
   const list=['00','03','09','18','27','32'];
   setAngle(a=>list[(list.indexOf(a)+(dx>0?1:5))%6]);return;
  }
  const c=camera.current;
  c.yaw+=dx;c.pitch=limited(c.pitch+dy,-1.26,1.26);invalidate.current();
 }
 function scale(by:number){
  cancelAnimationFrame(animation.current);
  const z=limited(camera.current.zoom+by,.72,photo?1.5:2.3);
  camera.current.zoom=z;setZoom(z);invalidate.current();
 }
 return <div className="studio">
  <div className="row"><span className="micro">03 / {photo?'Photo studio':'3D Studio'}</span>
   {!fallback&&<button className="under" onClick={()=>{setImages(!images);setReady(false);select(0)}}>{images?'View in 3D':'View photos'}</button>}</div>
  <div className="stage">
   <div className="ground"/>
   {(!ready||photo)&&<div className="standin" style={{transform:'scale('+(photo?Math.min(1.5,zoom):1)+')'}}><Frame index={index} frame={angle}/></div>}
   <div className="gesture" role="group" tabIndex={0} aria-label={cw.name+(photo?' image views':' interactive model')+'. Use left and right arrows to turn, plus and minus to zoom, Home to reset.'} onKeyDown={e=>{
    const actions:Record<string,()=>void>={ArrowLeft:()=>turn(-.25),ArrowRight:()=>turn(.25),Home:()=>select(0),'+':()=>scale(.2),'=':()=>scale(.2),'-':()=>scale(-.2)};
    if(!photo){actions.ArrowUp=()=>turn(0,.16);actions.ArrowDown=()=>turn(0,-.16)}
    if(actions[e.key]){e.preventDefault();actions[e.key]()}
   }} onPointerDown={e=>{
    if(e.button!==0)return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragging.current={x:e.clientX,y:e.clientY,id:e.pointerId};
   }} onLostPointerCapture={()=>dragging.current=null} onPointerMove={e=>{
    const d=dragging.current;
    if(!d||e.pointerId!==d.id)return;
    const dx=e.clientX-d.x;
    if(photo&&Math.abs(dx)<42)return;
    turn(dx*.012,(e.clientY-d.y)*.008);d.x=e.clientX;d.y=e.clientY;
   }}>
    {!photo&&<canvas ref={canvas} aria-hidden="true"/>}
   </div>
   <div className="tools">
    <button aria-label="Rotate left" onClick={()=>turn(-.45)}>↶</button><button aria-label="Rotate right" onClick={()=>turn(.45)}>↷</button>
    <button aria-label="Zoom out" disabled={zoom<=.72} onClick={()=>scale(-.2)}>−</button><button aria-label="Zoom in" disabled={zoom>=(photo?1.5:2.3)} onClick={()=>scale(.2)}>+</button>
    <button onClick={()=>select(0)}>Reset</button>
   </div>
  </div>
  {!photo?<><div className="views">{views.map(([label],i)=><button key={i} aria-pressed={view===i} onClick={()=>select(i)}>{label}</button>)}</div>
   <p aria-live="polite">{views[view][6]}</p></>:<p>Drag or use the arrows for six photographic views.</p>}
  <div className="thumbnails" aria-label="Black Lambskin photographs">
   {gallery.map(([id,label])=><button key={id} aria-label={'Inspect Black Lambskin '+label} onClick={()=>inspect(plate(id,'Black Lambskin · '+label,'Rosette Boot in Black Lambskin, '+label))}><img src={'/assets/'+id+'-thumb.webp'} alt="" width="54" height="62" loading="lazy"/></button>)}
   <span>Black Lambskin<br/>Details ↗</span>
  </div>
 </div>
}
