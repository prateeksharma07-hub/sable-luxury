import { useEffect, useRef, useState } from 'react';
import type { LightboxPlate } from './sable-data';
import './sable-showcase.css';

interface CarouselItem {
 name: string;
 code: string;
 id: string;
 src: string;
 small: string;
 avif: string;
}

const CAROUSEL_ITEMS: CarouselItem[] = [
 { name: 'PROFILE', code: '01 / SILHOUETTE', id: 'side', src: '/assets/side.webp', small: '/assets/side-480.webp', avif: '/assets/side.avif' },
 { name: 'HEEL', code: '02 / SCULPTED SOLE', id: 'heel', src: '/assets/heel.webp', small: '/assets/heel-480.webp', avif: '/assets/heel.avif' },
 { name: 'THE PAIR', code: '03 / TWIN STUDY', id: 'pair', src: '/assets/pair.webp', small: '/assets/pair-480.webp', avif: '/assets/pair.avif' },
 { name: 'ROSETTE', code: '04 / EMBOSSED MARK', id: 'macro', src: '/assets/macro.webp', small: '/assets/macro-480.webp', avif: '/assets/macro.avif' },
 { name: 'AT REST', code: '05 / PORTRAIT', id: 'portrait', src: '/assets/portrait.webp', small: '/assets/portrait-480.webp', avif: '/assets/portrait.avif' },
 { name: 'IN STRIDE', code: '06 / MOTION', id: 'walk', src: '/assets/walk.webp', small: '/assets/walk-480.webp', avif: '/assets/walk.avif' }
];

const HANGING_PRINTS = [
 { label: '01 / SIDE', avif: '/assets/side.avif', thumbAvif: '/assets/side-480.avif', src: '/assets/side.webp', thumb: '/assets/side-480.webp' },
 { label: '02 / HEEL', avif: '/assets/heel.avif', thumbAvif: '/assets/heel-480.avif', src: '/assets/heel.webp', thumb: '/assets/heel-480.webp' },
 { label: '03 / PAIR', avif: '/assets/pair.avif', thumbAvif: '/assets/pair-480.avif', src: '/assets/pair.webp', thumb: '/assets/pair-480.webp' },
 { label: '04 / MACRO', avif: '/assets/macro.avif', thumbAvif: '/assets/macro-480.avif', src: '/assets/macro.webp', thumb: '/assets/macro-480.webp' },
 { label: '05 / REST', avif: '/assets/portrait.avif', thumbAvif: '/assets/portrait-480.avif', src: '/assets/portrait.webp', thumb: '/assets/portrait-480.webp' },
 { label: '06 / STRIDE', avif: '/assets/walk.avif', thumbAvif: '/assets/walk-480.avif', src: '/assets/walk.webp', thumb: '/assets/walk-480.webp' },
 { label: '07 / STUDIO', avif: '/assets/cover.avif', thumbAvif: '/assets/cover.avif', src: '/assets/cover.webp', thumb: '/assets/cover.webp' },
 { label: '08 / HUNT', avif: '/assets/hunt.avif', thumbAvif: '/assets/hunt.avif', src: '/assets/hunt.webp', thumb: '/assets/hunt.webp' },
 { label: '09 / WAKING', avif: '/assets/first.avif', thumbAvif: '/assets/first.avif', src: '/assets/first.webp', thumb: '/assets/first.webp' },
 { label: '10 / GAZE', avif: '/assets/last.avif', thumbAvif: '/assets/last.avif', src: '/assets/last.webp', thumb: '/assets/last.webp' }
];

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export function CircularProductCarousel({
 onInspect
}: {
 onInspect?: (plate: LightboxPlate) => void;
}) {
 const stageRef = useRef<HTMLDivElement>(null);
 const cylinderRef = useRef<HTMLDivElement>(null);
 const cardRefs = useRef<Array<HTMLElement | null>>([]);
 const stateRef = useRef({
  angleDeg: 0,
  scrollBoost: 0,
  dragVel: 0,
  targetSnap: null as number | null,
  active: 0
 });
 const wakeRef = useRef<() => void>(() => {});
 const [active, setActive] = useState(0);

 useEffect(() => {
  const stage = stageRef.current;
  const cylinder = cylinderRef.current;
  if (!stage || !cylinder) return;
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  const N = CAROUSEL_ITEMS.length;
  const stepDeg = 360 / N;

  let lastTime = performance.now();
  let lastScrollY = window.scrollY;
  let raf = 0;
  let dead = false;
  let inView = false;
  let stageW = stage.clientWidth || 390;

  let pointerId: number | null = null;
  let startX = 0;
  let startY = 0;
  let lastX = 0;
  let lastMoveTime = 0;
  let moved = 0;
  let mode: 'idle' | 'pending' | 'drag' = 'idle';

  const getRadius = () => clamp(stageW * 0.31, 180, 420);

  const layoutCards = () => {
   const r = getRadius();
   const tilt = stageW < 700 ? -4 : -6;
   cylinder.style.transform = `translateZ(${(-r).toFixed(1)}px) rotateX(${tilt}deg) rotateY(${stateRef.current.angleDeg.toFixed(2)}deg)`;
   for (let i = 0; i < N; i++) {
    const card = cardRefs.current[i];
    if (!card) continue;
    const cardAngle = i * stepDeg;
    card.style.transform = `translate(-50%, -50%) rotateY(${cardAngle}deg) translateZ(${r.toFixed(1)}px)`;
    const relRad = ((stateRef.current.angleDeg + cardAngle) * Math.PI) / 180;
    const facing = (Math.cos(relRad) + 1) * 0.5;
    card.style.opacity = (0.34 + 0.66 * Math.pow(facing, 1.15)).toFixed(3);
   }
  };

  const onPointerDown = (e: PointerEvent) => {
   if (e.button !== 0 && e.pointerType === 'mouse') return;
   pointerId = e.pointerId;
   startX = e.clientX;
   startY = e.clientY;
   lastX = e.clientX;
   moved = 0;
   lastMoveTime = performance.now();
   mode = 'pending';
   stateRef.current.targetSnap = null;
  };

  const onPointerMove = (e: PointerEvent) => {
   if (pointerId !== e.pointerId || mode === 'idle') return;
   const dxTotal = e.clientX - startX;
   const dyTotal = e.clientY - startY;
   moved = Math.max(moved, Math.hypot(dxTotal, dyTotal));
   if (mode === 'pending') {
    if (moved < 6) return;
    if (Math.abs(dyTotal) > Math.abs(dxTotal) * 1.15 && e.pointerType === 'touch') {
     mode = 'idle';
     pointerId = null;
     return;
    }
    mode = 'drag';
    stage.setPointerCapture?.(e.pointerId);
   }
   const now = performance.now();
   const dt = Math.max(8, now - lastMoveTime) / 1000;
   const dx = e.clientX - lastX;
   const dDeg = (dx / Math.max(180, stageW * 0.55)) * 110;
   stateRef.current.angleDeg += dDeg;
   stateRef.current.dragVel = clamp(dDeg / dt, -260, 260);
   lastX = e.clientX;
   lastMoveTime = now;
   wake();
  };

  const endDrag = (e: PointerEvent) => {
   if (pointerId !== e.pointerId) return;
   if (mode === 'drag') {
    stage.releasePointerCapture?.(e.pointerId);
    stage.dataset.wasDragged = moved > 10 ? 'true' : 'false';
    window.setTimeout(() => {
     if (stage) stage.dataset.wasDragged = 'false';
    }, 60);
   }
   pointerId = null;
   mode = 'idle';
  };

  stage.addEventListener('pointerdown', onPointerDown);
  stage.addEventListener('pointermove', onPointerMove);
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);

  const ro = new ResizeObserver(() => {
   stageW = stage.clientWidth || 390;
   layoutCards();
  });
  ro.observe(stage);

  const startLoop = () => {
   if (!dead && !raf && !document.hidden) {
    lastTime = performance.now();
    lastScrollY = window.scrollY;
    raf = requestAnimationFrame(render);
   }
  };
  const stopLoop = () => {
   cancelAnimationFrame(raf);
   raf = 0;
  };
  const wake = () => startLoop();

  const render = (now: number) => {
   raf = 0;
   if (dead) return;
   const dt = Math.min(0.05, (now - lastTime) / 1000);
   lastTime = now;

   const curY = window.scrollY;
   const dy = curY - lastScrollY;
   lastScrollY = curY;

   const s = stateRef.current;
   if (!mq.matches) {
    const instantBoost = clamp((dy / Math.max(0.008, dt)) * 0.08, -180, 180);
    if (Math.abs(dy) > 0.25) s.scrollBoost += (instantBoost - s.scrollBoost) * 0.28;
    else s.scrollBoost *= Math.exp(-4.2 * dt);

    if (s.targetSnap !== null) {
     const diff = s.targetSnap - s.angleDeg;
     s.angleDeg += diff * Math.min(1, dt * 7.2);
     if (Math.abs(diff) < 0.12) {
      s.angleDeg = s.targetSnap;
      s.targetSnap = null;
     }
    } else if (mode !== 'drag') {
     s.angleDeg += (7.5 + s.scrollBoost + s.dragVel) * dt;
     s.dragVel *= Math.exp(-3.8 * dt);
    }
   } else if (s.targetSnap !== null) {
    s.angleDeg = s.targetSnap;
    s.targetSnap = null;
   }

   layoutCards();

   let bestIdx = 0;
   let bestCos = -2;
   for (let i = 0; i < N; i++) {
    const rad = ((s.angleDeg + i * stepDeg) * Math.PI) / 180;
    const c = Math.cos(rad);
    if (c > bestCos) {
     bestCos = c;
     bestIdx = i;
    }
   }
   if (bestIdx !== s.active) {
    s.active = bestIdx;
    setActive(bestIdx);
   }

   if (inView && !document.hidden && (!mq.matches || s.targetSnap !== null)) {
    raf = requestAnimationFrame(render);
   }
  };

  const io = new IntersectionObserver(
   entries => {
    inView = entries.some(e => e.isIntersecting);
    if (inView && !document.hidden) startLoop();
    else stopLoop();
   },
   { rootMargin: '220px' }
  );
  io.observe(stage);

  const onVis = () => {
   if (document.hidden) stopLoop();
   else if (inView) startLoop();
  };
  document.addEventListener('visibilitychange', onVis);
  wakeRef.current = startLoop;
  layoutCards();

  return () => {
   dead = true;
   wakeRef.current = () => {};
   stopLoop();
   io.disconnect();
   ro.disconnect();
   document.removeEventListener('visibilitychange', onVis);
   stage.removeEventListener('pointerdown', onPointerDown);
   stage.removeEventListener('pointermove', onPointerMove);
   stage.removeEventListener('pointerup', endDrag);
   stage.removeEventListener('pointercancel', endDrag);
  };
 }, []);

 const snapTo = (idx: number) => {
  const N = CAROUSEL_ITEMS.length;
  const wrapped = ((idx % N) + N) % N;
  const stepDeg = 360 / N;
  const targetBase = -wrapped * stepDeg;
  const current = stateRef.current.angleDeg;
  const turns = Math.round((current - targetBase) / 360);
  stateRef.current.targetSnap = targetBase + turns * 360;
  stateRef.current.scrollBoost = 0;
  stateRef.current.dragVel = 0;
  wakeRef.current();
 };

 const stepBy = (delta: number) => snapTo(stateRef.current.active + delta);

 const currentItem = CAROUSEL_ITEMS[active];

 return (
  <section
   id="lookbook"
   className="orbit-section"
   aria-label="Rosette Boot 3D cylindrical product gallery"
   aria-roledescription="carousel"
  >
   <i className="chapter-line" aria-hidden="true" />
   <div className="orbit-head mono">
    <span>03B / 3D SILHOUETTE ORBIT</span>
    <span>DRAG · ARROW KEYS · CLICK TO INSPECT</span>
   </div>

   <div
    ref={stageRef}
    className="orbit-stage"
    tabIndex={0}
    aria-label="3D gallery ring. Use Left and Right arrow keys to rotate."
    onKeyDown={e => {
     if (e.key === 'ArrowLeft') {
      e.preventDefault();
      stepBy(-1);
     } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      stepBy(1);
     } else if (e.key === 'Enter' && onInspect && (e.target as HTMLElement) === stageRef.current) {
      e.preventDefault();
      onInspect({
       src: currentItem.src,
       avif: currentItem.avif,
       title: currentItem.name,
       code: currentItem.code,
       alt: `Rosette Boot — ${currentItem.name.toLowerCase()} view`
      });
     }
    }}
   >
    <div className="orbit-word" aria-hidden="true">
     {currentItem.name}
    </div>
    <div className="orbit-ring-guide" aria-hidden="true" />
    <div ref={cylinderRef} className="orbit-cylinder">
     {CAROUSEL_ITEMS.map((item, i) => (
      <figure
       key={item.name}
       ref={el => {
        cardRefs.current[i] = el;
       }}
       className="orbit-card"
       data-active={active === i}
       role="button"
       tabIndex={0}
       aria-label={active === i ? `Inspect ${item.name} full view` : `Focus ${item.name} view`}
       onClick={() => {
        if (stageRef.current?.dataset.wasDragged === 'true') return;
        if (active === i && onInspect) {
         onInspect({
          src: item.src,
          avif: item.avif,
          title: item.name,
          code: item.code,
          alt: `Rosette Boot — ${item.name.toLowerCase()} view`
         });
        } else {
         snapTo(i);
        }
       }}
       onKeyDown={e => {
        if (e.key === 'Enter' || e.key === ' ') {
         e.preventDefault();
         if (active === i && onInspect) {
          onInspect({
           src: item.src,
           avif: item.avif,
           title: item.name,
           code: item.code,
           alt: `Rosette Boot — ${item.name.toLowerCase()} view`
          });
         } else {
          snapTo(i);
         }
        }
       }}
      >
       <picture style={{ display: 'contents' }}>
        <source
         type="image/avif"
         srcSet={`/assets/${item.id}-480.avif 480w, /assets/${item.id}.avif 880w`}
         sizes="(max-width:700px) 44vw, 260px"
        />
        <img
         src={item.src}
         srcSet={`${item.small} 480w, ${item.src} 880w`}
         sizes="(max-width:700px) 44vw, 260px"
         width="880"
         height="1168"
         loading="lazy"
         decoding="async"
         alt={`Rosette Boot — ${item.name.toLowerCase()} view`}
        />
       </picture>
       <figcaption className="mono">
        <span>{item.name}</span>
        <span>0{i + 1}</span>
       </figcaption>
      </figure>
     ))}
    </div>
   </div>

   <div className="orbit-foot">
    <div className="orbit-meta" aria-live="polite">
     <span className="mono gold">{currentItem.code}</span>
     <strong>{currentItem.name}</strong>
    </div>
    <div className="orbit-controls">
     <button type="button" className="orbit-arrow" aria-label="Previous plate" onClick={() => stepBy(-1)}>
      ←
     </button>
     <div className="orbit-dots" role="group" aria-label="Select carousel frame">
      {CAROUSEL_ITEMS.map((item, i) => (
       <button
        key={item.name}
        type="button"
        aria-label={`0${i + 1} ${item.name}`}
        aria-pressed={active === i}
        onClick={() => snapTo(i)}
       >
        0{i + 1}
       </button>
      ))}
     </div>
     <button type="button" className="orbit-arrow" aria-label="Next plate" onClick={() => stepBy(1)}>
      →
     </button>
    </div>
   </div>
  </section>
 );
}

export function HangingContactLine({
 onInspect
}: {
 onInspect?: (plate: LightboxPlate) => void;
}) {
 const stageRef = useRef<HTMLDivElement>(null);
 const cardRefs = useRef<Array<HTMLElement | null>>([]);

 useEffect(() => {
  const stage = stageRef.current;
  if (!stage) return;
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  const N = HANGING_PRINTS.length;

  let offset = 0;
  let dragVel = 0;
  let scrollSwing = 0;
  let lastScrollY = window.scrollY;
  let lastTime = performance.now();
  let raf = 0;
  let dead = false;

  let pointerId: number | null = null;
  let startX = 0;
  let startY = 0;
  let lastX = 0;
  let lastMoveTime = 0;
  let moved = 0;
  let mode: 'idle' | 'pending' | 'drag' = 'idle';

  const onPointerDown = (e: PointerEvent) => {
   if (e.button !== 0 && e.pointerType === 'mouse') return;
   pointerId = e.pointerId;
   startX = e.clientX;
   startY = e.clientY;
   lastX = e.clientX;
   moved = 0;
   lastMoveTime = performance.now();
   mode = 'pending';
  };

  const onPointerMove = (e: PointerEvent) => {
   if (pointerId !== e.pointerId || mode === 'idle') return;
   const dxTotal = e.clientX - startX;
   const dyTotal = e.clientY - startY;
   moved = Math.max(moved, Math.hypot(dxTotal, dyTotal));
   if (mode === 'pending') {
    if (moved < 6) return;
    if (Math.abs(dyTotal) > Math.abs(dxTotal) * 1.15 && e.pointerType === 'touch') {
     mode = 'idle';
     pointerId = null;
     return;
    }
    mode = 'drag';
    stage.setPointerCapture?.(e.pointerId);
   }
   const now = performance.now();
   const dt = Math.max(8, now - lastMoveTime) / 1000;
   const dx = e.clientX - lastX;
   offset += dx;
   dragVel = clamp(dx / dt, -1400, 1400);
   scrollSwing = clamp(dx * 0.42, -12, 12);
   lastX = e.clientX;
   lastMoveTime = now;
  };

  const endDrag = (e: PointerEvent) => {
   if (pointerId !== e.pointerId) return;
   if (mode === 'drag') {
    stage.releasePointerCapture?.(e.pointerId);
    stage.dataset.wasDragged = moved > 10 ? 'true' : 'false';
    window.setTimeout(() => {
     if (stage) stage.dataset.wasDragged = 'false';
    }, 60);
   }
   pointerId = null;
   mode = 'idle';
  };

  stage.addEventListener('pointerdown', onPointerDown);
  stage.addEventListener('pointermove', onPointerMove);
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);

  let stageW = Math.max(320, stage.clientWidth || 390);
  let cardW = cardRefs.current[0]?.offsetWidth || 180;
  let inView = false;
  const ro = new ResizeObserver(() => {
   stageW = Math.max(320, stage.clientWidth || 390);
   cardW = cardRefs.current[0]?.offsetWidth || 180;
   if (!raf) raf = requestAnimationFrame(render);
  });
  ro.observe(stage);

  const startLoop = () => {
   if (!dead && !raf) {
    lastTime = performance.now();
    lastScrollY = window.scrollY;
    raf = requestAnimationFrame(render);
   }
  };
  const stopLoop = () => {
   cancelAnimationFrame(raf);
   raf = 0;
  };

  const render = (now: number) => {
   raf = 0;
   if (dead) return;
   const dt = Math.min(0.05, (now - lastTime) / 1000);
   lastTime = now;

   const curY = window.scrollY;
   const dy = curY - lastScrollY;
   lastScrollY = curY;

   const w = stageW;
   const gap = w < 700 ? 20 : 40;
   const step = cardW + gap;
   const loopW = N * step;

   if (!mq.matches) {
    const counterDelta = dy * 0.65;
    if (mode !== 'drag') {
     offset += counterDelta + (15 + dragVel) * dt;
     dragVel *= Math.exp(-3.4 * dt);
    } else {
     offset += counterDelta;
    }
    const impulse = clamp((counterDelta + dragVel * dt) * 0.25, -10, 10);
    scrollSwing += (impulse - scrollSwing) * Math.min(1, dt * 8);
    scrollSwing *= Math.exp(-3.2 * dt);
   }

   const baseY = 20;
   const sag = 24;
   const tSec = now * 0.001;

   for (let i = 0; i < N; i++) {
    const card = cardRefs.current[i];
    if (!card) continue;
    let x = (((i * step + offset) % loopW) + loopW) % loopW - step;
    if (x > loopW - step) x -= loopW;
    const u = (x + cardW * 0.5) / w;
    const wireY = baseY + 4 * sag * u * (1 - u);
    const sway = mq.matches ? 0 : Math.sin(tSec * (1.2 + (i % 3) * 0.24) + i * 1.15) * 2.8 + scrollSwing;
    card.style.transform = `translate3d(${x.toFixed(1)}px, ${wireY.toFixed(1)}px, 0) rotate(${sway.toFixed(2)}deg)`;
   }

   if (inView && !document.hidden && !mq.matches) {
    raf = requestAnimationFrame(render);
   }
  };

  const io = new IntersectionObserver(
   entries => {
    inView = entries.some(e => e.isIntersecting);
    if (inView && !document.hidden) startLoop();
    else stopLoop();
   },
   { rootMargin: '220px' }
  );
  io.observe(stage);

  const onVis = () => {
   if (document.hidden) stopLoop();
   else if (inView) startLoop();
  };
  document.addEventListener('visibilitychange', onVis);
  raf = requestAnimationFrame(render);

  return () => {
   dead = true;
   stopLoop();
   io.disconnect();
   ro.disconnect();
   document.removeEventListener('visibilitychange', onVis);
   stage.removeEventListener('pointerdown', onPointerDown);
   stage.removeEventListener('pointermove', onPointerMove);
   stage.removeEventListener('pointerup', endDrag);
   stage.removeEventListener('pointercancel', endDrag);
  };
 }, []);

 return (
  <section className="contact-line-section" aria-label="Hanging archive contact prints">
   <div className="contact-line-head mono">
    <span>03C / CONTACT LINE</span>
    <span>SWIPE · CLICK ANY PRINT</span>
   </div>
   <div ref={stageRef} className="string-stage">
    <svg className="string-wire" viewBox="0 0 1200 84" preserveAspectRatio="none" aria-hidden="true">
     <path d="M0 20 Q600 68 1200 20" fill="none" stroke="#d9ab55" strokeOpacity="0.65" strokeWidth="1.5" />
    </svg>
    {HANGING_PRINTS.map((print, i) => (
     <figure
      key={print.label}
      ref={el => {
       cardRefs.current[i] = el;
      }}
      className="hanging-card"
      role={onInspect ? 'button' : undefined}
      tabIndex={onInspect ? 0 : undefined}
      aria-label={onInspect ? `Inspect contact print ${print.label}` : undefined}
      onClick={() => {
       if (!onInspect || stageRef.current?.dataset.wasDragged === 'true') return;
       onInspect({
        src: print.src,
        avif: print.avif,
        title: print.label.split(' / ')[1] || print.label,
        code: `CONTACT PRINT · ${print.label}`,
        alt: `SABLE contact print — ${print.label}`
       });
      }}
      onKeyDown={e => {
       if (!onInspect) return;
       if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onInspect({
         src: print.src,
         avif: print.avif,
         title: print.label.split(' / ')[1] || print.label,
         code: `CONTACT PRINT · ${print.label}`,
         alt: `SABLE contact print — ${print.label}`
        });
       }
      }}
     >
      <span className="hanging-clip" aria-hidden="true" />
      <picture style={{ display: 'contents' }}>
       <source type="image/avif" srcSet={print.thumbAvif} />
       <img src={print.thumb} width="480" height="640" loading="lazy" decoding="async" alt={`SABLE contact print — ${print.label}`} />
      </picture>
      <figcaption>
       <span>{print.label}</span>
       <span>SABLE</span>
      </figcaption>
     </figure>
    ))}
   </div>
  </section>
 );
}
