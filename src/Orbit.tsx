import {useEffect, useRef, useState, type ReactNode} from 'react';
import type {Camera} from './boot';
import {PRODUCT_COLORWAYS} from './sable-data';

// The opening and the runway share this component. The poster remains visible
// until a real frame has rendered. No continuous ticker or speculative GPU work.
export function Orbit({index,runway=false,children}:{index:number;runway?:boolean;children:ReactNode}){
 const host=useRef<HTMLDivElement>(null);
 const [active,setActive]=useState(false);
 const [ready,setReady]=useState(false);
 const [unsupported,setUnsupported]=useState(false);
 const [angle,setAngle]=useState(0);
 const cam=useRef<Camera>({yaw:0,pitch:.09,zoom:1.1,focus:[435,286,0],finish:index,lamp:0});
 const render=useRef(()=>{});
 const animate=useRef(0);
 const drag=useRef<{x:number;y:number;id:number}|null>(null);
 const failed=useRef(false);
 useEffect(()=>{
  const node=host.current!;
  const io=new IntersectionObserver(([entry])=>{
   if(!entry.isIntersecting){
    setActive(false);setReady(false);setAngle(0);
    cam.current.yaw=0;cam.current.pitch=.09;
   }else if(runway&&!failed.current&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    setActive(true);
   }
  });
  io.observe(node);
  return ()=>io.disconnect();
 },[runway]);
 useEffect(()=>{
  if(!active)return;
  const canvas=host.current!.querySelector('canvas')!;
  let engine:ReturnType<typeof import('./boot').createBoot>|undefined;
  let disposed=false,frame=0;
  const fail=()=>{
   if(disposed)return;
   failed.current=true;setUnsupported(true);setAngle(Math.round(cam.current.yaw*3/Math.PI));setReady(false);setActive(false);
  };
  const request=()=>{
   if(frame||!engine||disposed)return;
   frame=requestAnimationFrame(()=>{
    frame=0;
    if(document.hidden||canvas.closest('[inert]'))return;
    engine?.draw(cam.current);setReady(true);
   });
  };
  const resize=new ResizeObserver(()=>{
   const n=Math.min(850,Math.ceil(canvas.clientWidth*Math.min(1.4,devicePixelRatio)));
   if(n&&canvas.width!==n){canvas.width=canvas.height=n;request()}
  });
  const img=new Image();
  img.src=innerWidth<650?'/assets/side-480.webp':'/assets/side.webp';
  canvas.addEventListener('webglcontextlost',fail);
  Promise.all([import('./boot'),img.decode()]).then(([module])=>{
   if(disposed)return;
   const n=Math.min(850,Math.ceil(canvas.clientWidth*Math.min(1.4,devicePixelRatio)));
   canvas.width=canvas.height=n;
   engine=module.createBoot(canvas,img,innerWidth<720||navigator.hardwareConcurrency<=4);
   resize.observe(canvas);render.current=request;
   if(runway&&cam.current.yaw===0&&!drag.current&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    const start=performance.now();
    function enter(now:number){
     const t=Math.max(0,1-(now-start)/580);
     cam.current.yaw=.32-t*t*1.28;
     request();
     if(t>0)animate.current=requestAnimationFrame(enter);
    }
    enter(start);
   }else request();
  }).catch(fail);
  document.addEventListener('visibilitychange',request);
  return ()=>{
   disposed=true;resize.disconnect();
   document.removeEventListener('visibilitychange',request);
   canvas.removeEventListener('webglcontextlost',fail);
   cancelAnimationFrame(frame);cancelAnimationFrame(animate.current);
   engine?.release();
   render.current=()=>{};
  };
 },[active,runway]);
 useEffect(()=>{
  const c=cam.current;
  const change=c.finish!==index;
  const sign=(index-c.finish+3)%3===1?1:-1;
  c.finish=index;
  if(!change||!ready||!runway||matchMedia('(prefers-reduced-motion: reduce)').matches){
   render.current();return;
  }
  cancelAnimationFrame(animate.current);
  const start=performance.now(),from=c.yaw;
  const changeLight=(now:number)=>{
   const t=Math.max(0,Math.min(1,(now-start)/390));
   const sweep=sign*Math.sin(t*Math.PI);
   c.yaw=from+sweep*.49;c.lamp=sweep*.78;
   render.current();
   if(t<1)animate.current=requestAnimationFrame(changeLight);
  };
  animate.current=requestAnimationFrame(changeLight);
 },[index,ready,runway]);
 function rotate(x:number,y:number){
  cancelAnimationFrame(animate.current);
  cam.current.lamp=0;cam.current.yaw+=x;
  cam.current.pitch=Math.max(-.85,Math.min(.85,cam.current.pitch+y));
  if(!failed.current){setActive(true);render.current()}
  else setAngle(Math.round(cam.current.yaw*3/Math.PI));
 }
 const frames=['00','03','09','18','27','32'];
 return <div className={'orbital'+(runway?' onRunway':'')} tabIndex={0} role="group"
  aria-label={PRODUCT_COLORWAYS[index].name+'. Drag or use arrow keys to rotate. Home resets the view.'}
  ref={host} onKeyDown={e=>{
   if(e.key==='Home'){rotate(-cam.current.yaw,.09-cam.current.pitch)}
   else if(['ArrowRight','ArrowLeft','ArrowUp','ArrowDown'].includes(e.key)){
    const step=unsupported?1.05:.28;
    rotate(e.key==='ArrowRight'?step:e.key==='ArrowLeft'?-step:0,e.key==='ArrowUp'?.13:e.key==='ArrowDown'?-.13:0);
   }else return;
   e.stopPropagation();e.preventDefault();
  }} onPointerDown={e=>{
   if(e.button!==0)return;
   drag.current={x:e.clientX,y:e.clientY,id:e.pointerId};
   e.currentTarget.setPointerCapture(e.pointerId);
  }} onPointerMove={e=>{
   const d=drag.current;
   if(!d||d.id!==e.pointerId)return;
   rotate((e.clientX-d.x)*.012,(e.clientY-d.y)*.006);d.x=e.clientX;d.y=e.clientY;
  }} onLostPointerCapture={()=>{drag.current=null}}>
  <div className="poster" hidden={ready}>
   {unsupported&&angle!==0?<span className="frame"><img alt="" src={'/assets/rosette360/'+frames[(angle%6+6)%6]+'.webp'} style={{transform:'translateX(-'+index*100/3+'%)'}}/></span>:children}
  </div>
  {active&&<canvas aria-hidden="true"/>}
 </div>
}
