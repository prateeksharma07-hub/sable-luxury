import { useEffect, useRef, useState } from 'react';
import './sable-showcase.css';

interface CarouselItem {
 name: string;
 code: string;
 id: string;
 src: string;
 small: string;
}

const CAROUSEL_ITEMS: CarouselItem[] = [
 { name: 'PROFILE', code: '01 / SILHOUETTE', id: 'side', src: '/assets/side.webp', small: '/assets/side-480.webp' },
 { name: 'HEEL', code: '02 / SCULPTED SOLE', id: 'heel', src: '/assets/heel.webp', small: '/assets/heel-480.webp' },
 { name: 'THE PAIR', code: '03 / TWIN STUDY', id: 'pair', src: '/assets/pair.webp', small: '/assets/pair-480.webp' },
 { name: 'ROSETTE', code: '04 / EMBOSSED MARK', id: 'macro', src: '/assets/macro.webp', small: '/assets/macro-480.webp' },
 { name: 'AT REST', code: '05 / PORTRAIT', id: 'portrait', src: '/assets/portrait.webp', small: '/assets/portrait-480.webp' },
 { name: 'IN STRIDE', code: '06 / MOTION', id: 'walk', src: '/assets/walk.webp', small: '/assets/walk-480.webp' }
];

const HANGING_PRINTS = [
 { label: '01 / SIDE', avif: '/assets/side-480.avif', src: '/assets/side-480.webp' },
 { label: '02 / HEEL', avif: '/assets/heel-480.avif', src: '/assets/heel-480.webp' },
 { label: '03 / PAIR', avif: '/assets/pair-480.avif', src: '/assets/pair-480.webp' },
 { label: '04 / MACRO', avif: '/assets/macro-480.avif', src: '/assets/macro-480.webp' },
 { label: '05 / REST', avif: '/assets/portrait-480.avif', src: '/assets/portrait-480.webp' },
 { label: '06 / STRIDE', avif: '/assets/walk-480.avif', src: '/assets/walk-480.webp' },
 { label: '07 / STUDIO', avif: '/assets/cover.avif', src: '/assets/cover.webp' },
 { label: '08 / HUNT', avif: '/assets/hunt.avif', src: '/assets/hunt.webp' },
 { label: '09 / WAKING', avif: '/assets/first.avif', src: '/assets/first.webp' },
 { label: '10 / GAZE', avif: '/assets/last.avif', src: '/assets/last.webp' }
];

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export function CircularProductCarousel() {
 const stageRef = useRef<HTMLDivElement>(null);
 const cardRefs = useRef<Array<HTMLElement | null>>([]);
 const stateRef = useRef({
  angle: 0,
  scrollBoost: 0,
  dragVel: 0,
  targetSnap: null as number | null,
  active: 0
 });
 const wakeRef = useRef<() => void>(() => {});
 const [active, setActive] = useState(0);

 useEffect(() => {
  const stage = stageRef.current;
  if (!stage) return;
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  const N = CAROUSEL_ITEMS.length;
  const step = (Math.PI * 2) / N;

  let lastTime = performance.now();
  let lastScrollY = window.scrollY;
  let raf = 0;
  let dead = false;

  // Touch & pointer drag state (pan-y stays free for vertical mobile scroll).
  let pointerId: number | null = null;
  let startX = 0;
  let startY = 0;
  let lastX = 0;
  let lastMoveTime = 0;
  let mode: 'idle' | 'pending' | 'drag' = 'idle';

  const onPointerDown = (e: PointerEvent) => {
   if (e.button !== 0 && e.pointerType === 'mouse') return;
   pointerId = e.pointerId;
   startX = e.clientX;
   startY = e.clientY;
   lastX = e.clientX;
   lastMoveTime = performance.now();
   mode = 'pending';
   stateRef.current.targetSnap = null;
  };

  const onPointerMove = (e: PointerEvent) => {
   if (pointerId !== e.pointerId || mode === 'idle') return;
   const dxTotal = e.clientX - startX;
   const dyTotal = e.clientY - startY;
   if (mode === 'pending') {
    if (Math.hypot(dxTotal, dyTotal) < 7) return;
    if (Math.abs(dyTotal) > Math.abs(dxTotal) * 1.15) {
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
   const rx = Math.max(120, Math.min(stage.clientWidth * 0.36, 420));
   const dAngle = (dx / rx) * 1.35;
   stateRef.current.angle += dAngle;
   stateRef.current.dragVel = clamp(dAngle / dt, -5, 5);
   lastX = e.clientX;
   lastMoveTime = now;
  };

  const endDrag = (e: PointerEvent) => {
   if (pointerId !== e.pointerId) return;
   if (mode === 'drag') stage.releasePointerCapture?.(e.pointerId);
   pointerId = null;
   mode = 'idle';
  };

  stage.addEventListener('pointerdown', onPointerDown);
  stage.addEventListener('pointermove', onPointerMove);
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);

  let stageW = stage.clientWidth || 390;
  let stageH = stage.clientHeight || 460;
  let inView = false;
  const ro = new ResizeObserver(() => {
   stageW = stage.clientWidth || 390;
   stageH = stage.clientHeight || 460;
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

   const s = stateRef.current;
   if (!mq.matches) {
    // Scroll velocity directly accelerates rotation.
    const instantBoost = clamp((dy / Math.max(0.008, dt)) * 0.0018, -4.5, 4.5);
    if (Math.abs(dy) > 0.2) s.scrollBoost += (instantBoost - s.scrollBoost) * 0.32;
    else s.scrollBoost *= Math.exp(-4.2 * dt);

    if (s.targetSnap !== null) {
     const diff = s.targetSnap - s.angle;
     s.angle += diff * Math.min(1, dt * 6.5);
     if (Math.abs(diff) < 0.004) {
      s.angle = s.targetSnap;
      s.targetSnap = null;
     }
    } else if (mode !== 'drag') {
     const baseOmega = 0.16;
     s.angle += (baseOmega + s.scrollBoost + s.dragVel) * dt;
     s.dragVel *= Math.exp(-3.6 * dt);
    }
   } else if (s.targetSnap !== null) {
    s.angle = s.targetSnap;
    s.targetSnap = null;
   }

   const rx = Math.min(stageW * 0.34, 420);
   const ry = Math.min(stageH * 0.17, 108);

   let bestIdx = 0;
   let bestCos = -2;

   for (let i = 0; i < N; i++) {
    const theta = s.angle + i * step;
    const cos = Math.cos(theta);
    const sin = Math.sin(theta);
    if (cos > bestCos) {
     bestCos = cos;
     bestIdx = i;
    }
    const card = cardRefs.current[i];
    if (!card) continue;
    const depth = (cos + 1) * 0.5;
    const x = sin * rx;
    const y = (cos - 0.12) * ry;
    const scale = 0.56 + 0.46 * depth;
    const opacity = 0.32 + 0.68 * Math.pow(depth, 1.25);
    card.style.transform = `translate3d(calc(-50% + ${x.toFixed(1)}px), calc(-50% + ${y.toFixed(1)}px), 0) scale(${scale.toFixed(3)})`;
    card.style.zIndex = String(Math.round(depth * 20) + 1);
    card.style.opacity = opacity.toFixed(3);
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
  raf = requestAnimationFrame(render);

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
  const step = (Math.PI * 2) / N;
  const targetBase = -idx * step;
  const current = stateRef.current.angle;
  const turns = Math.round((current - targetBase) / (Math.PI * 2));
  stateRef.current.targetSnap = targetBase + turns * Math.PI * 2;
  stateRef.current.scrollBoost = 0;
  stateRef.current.dragVel = 0;
  wakeRef.current();
 };

 const currentItem = CAROUSEL_ITEMS[active];

 return (
  <section className="orbit-section" aria-label="Rosette Boot circular product gallery" aria-roledescription="carousel">
   <i className="chapter-line" />
   <div className="orbit-head mono">
    <span>03B / SILHOUETTE ORBIT</span>
    <span>SCROLL OR SWIPE TO ROTATE</span>
   </div>
   <div ref={stageRef} className="orbit-stage">
    <div className="orbit-word" aria-hidden="true">
     {currentItem.name}
    </div>
    <div className="orbit-ring-guide" aria-hidden="true" />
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
      aria-label={`Focus ${item.name} view`}
      onClick={() => snapTo(i)}
      onKeyDown={e => {
       if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        snapTo(i);
       }
      }}
     >
      <picture style={{ display: 'contents' }}>
       <source
        type="image/avif"
        srcSet={`/assets/${item.id}-480.avif 480w, /assets/${item.id}.avif 880w`}
        sizes="(max-width:700px) 38vw, 260px"
       />
       <img
        src={item.src}
        srcSet={`${item.small} 480w, ${item.src} 880w`}
        sizes="(max-width:700px) 38vw, 260px"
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
   <div className="orbit-foot">
    <div className="orbit-meta" aria-live="polite">
     <span className="mono gold">{currentItem.code}</span>
     <strong>{currentItem.name}</strong>
    </div>
    <div className="orbit-dots" role="group" aria-label="Select carousel frame">
     {CAROUSEL_ITEMS.map((item, i) => (
      <button key={item.name} type="button" aria-label={`0${i + 1} ${item.name}`} aria-pressed={active === i} onClick={() => snapTo(i)}>
       0{i + 1}
      </button>
     ))}
    </div>
   </div>
  </section>
 );
}

export function HangingContactLine() {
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
  let mode: 'idle' | 'pending' | 'drag' = 'idle';

  const onPointerDown = (e: PointerEvent) => {
   if (e.button !== 0 && e.pointerType === 'mouse') return;
   pointerId = e.pointerId;
   startX = e.clientX;
   startY = e.clientY;
   lastX = e.clientX;
   lastMoveTime = performance.now();
   mode = 'pending';
  };

  const onPointerMove = (e: PointerEvent) => {
   if (pointerId !== e.pointerId || mode === 'idle') return;
   const dxTotal = e.clientX - startX;
   const dyTotal = e.clientY - startY;
   if (mode === 'pending') {
    if (Math.hypot(dxTotal, dyTotal) < 7) return;
    if (Math.abs(dyTotal) > Math.abs(dxTotal) * 1.15) {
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
   if (mode === 'drag') stage.releasePointerCapture?.(e.pointerId);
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
   const gap = w < 700 ? 22 : 42;
   const step = cardW + gap;
   const loopW = N * step;

   if (!mq.matches) {
    // Move opposite to scroll progression: scrolling down (dy > 0) glides prints counter-direction cleanly.
    const counterDelta = dy * 0.72;
    if (mode !== 'drag') {
     offset += counterDelta + (16 + dragVel) * dt;
     dragVel *= Math.exp(-3.4 * dt);
    } else {
     offset += counterDelta;
    }
    const impulse = clamp((counterDelta + dragVel * dt) * 0.28, -11, 11);
    scrollSwing += (impulse - scrollSwing) * Math.min(1, dt * 8);
    scrollSwing *= Math.exp(-3.2 * dt);
   }

   // Quadratic Bezier catenary wire in SVG (viewBox 0 0 1200 84): M0,20 Q600,68 1200,20 => base=20, sag=24.
   const baseY = 20;
   const sag = 24;
   const tSec = now * 0.001;

   for (let i = 0; i < N; i++) {
    const card = cardRefs.current[i];
    if (!card) continue;
    let x = ((i * step + offset) % loopW + loopW) % loopW - step;
    if (x > loopW - step) x -= loopW;
    const u = (x + cardW * 0.5) / w;
    const wireY = baseY + 4 * sag * u * (1 - u);
    const sway = mq.matches ? 0 : Math.sin(tSec * (1.25 + (i % 3) * 0.24) + i * 1.15) * 3.1 + scrollSwing;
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
  <section className="contact-line-section" aria-label="Hanging contact prints">
   <div className="contact-line-head mono">
    <span>03C / CONTACT LINE</span>
    <span>COUNTER-SCROLL · TOUCH SWIPE</span>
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
     >
      <span className="hanging-clip" aria-hidden="true" />
      <picture style={{ display: 'contents' }}>
       <source type="image/avif" srcSet={print.avif} />
       <img src={print.src} width="480" height="640" loading="lazy" decoding="async" alt={`SABLE contact print — ${print.label}`} />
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
