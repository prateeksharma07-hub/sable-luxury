import { useEffect, useRef, useState } from 'react';
import {
 PRODUCT_COLORWAYS,
 TOTAL_ATLAS_FRAMES,
 TURNTABLE_VIEWS,
 findNearestLoadedAtlas,
 getAtlasProgress,
 loadAtlasFrame,
 scrollToSection
} from './sable-data';
import './sable-turntable.css';

const HOTSPOTS = [
 {
  id: 'hide',
  num: '01',
  title: 'Embossed Rosette Hide',
  body: 'Full-grain Italian hides pressed with custom rosette dies—quiet in shadow, revealed only in angled light.',
  x: '36%',
  y: '34%'
 },
 {
  id: 'gusset',
  num: '02',
  title: 'Woven Elastic Gussets',
  body: 'High-tension tonal side gussets paired with a rear leather pull for an unbroken ankle line.',
  x: '64%',
  y: '28%'
 },
 {
  id: 'sole',
  num: '03',
  title: 'Sculpted Lug Sole',
  body: 'Architectural rubber sole crafted for grounded stride; finished with waxed amber storm-welt stitching on RB–003.',
  x: '52%',
  y: '72%'
 }
] as const;

const DEG_PER_FRAME = 360 / TOTAL_ATLAS_FRAMES;

function wrapDeg(d: number) {
 return ((d % 360) + 360) % 360;
}

export function RosetteTurntable({
 colorwayIndex,
 onSelectColorway
}: {
 colorwayIndex: number;
 onSelectColorway: (idx: number) => void;
}) {
 const sectionRef = useRef<HTMLElement>(null);
 const stageRef = useRef<HTMLDivElement>(null);
 const canvasRef = useRef<HTMLCanvasElement>(null);
 const pedestalRef = useRef<HTMLDivElement>(null);
 const ringRef = useRef<HTMLDivElement>(null);
 const angleReadoutRef = useRef<HTMLSpanElement>(null);
 const compassRef = useRef<HTMLSpanElement>(null);

 const [activeAngle, setActiveAngle] = useState(30); // Start on dramatic 3/4 view (frame 03).
 const [autoOrbit, setAutoOrbit] = useState(true);
 const [ready, setReady] = useState(false);
 const [loadPct, setLoadPct] = useState(0);
 const [activeHotspot, setActiveHotspot] = useState<string | null>(null);
 const [dragging, setDragging] = useState(false);

 const colorRef = useRef(colorwayIndex);
 const blendRef = useRef({
  fromPanel: PRODUCT_COLORWAYS[colorwayIndex].panelIndex,
  toPanel: PRODUCT_COLORWAYS[colorwayIndex].panelIndex,
  t: 1
 });
 const simRef = useRef({
  angle: 30,
  vel: 0,
  targetAngle: null as number | null,
  auto: true,
  tiltX: 0,
  tiltY: 0,
  targetTiltX: 0,
  targetTiltY: 0,
  inView: false,
  reduced: false,
  dragging: false,
  lastDrawnKey: ''
 });
 const wakeRef = useRef<() => void>(() => {});
 const loadStreamRef = useRef<() => void>(() => {});

 // Sync user colorway changes cleanly with a smooth crossfade — never overridden by scroll.
 useEffect(() => {
  const prev = colorRef.current;
  if (prev !== colorwayIndex) {
   blendRef.current = {
    fromPanel: PRODUCT_COLORWAYS[prev].panelIndex,
    toPanel: PRODUCT_COLORWAYS[colorwayIndex].panelIndex,
    t: simRef.current.reduced ? 1 : 0
   };
   colorRef.current = colorwayIndex;
   simRef.current.lastDrawnKey = '';
   wakeRef.current();
  }
 }, [colorwayIndex]);

 useEffect(() => {
  simRef.current.auto = autoOrbit;
  if (autoOrbit) wakeRef.current();
 }, [autoOrbit]);

 useEffect(() => {
  const section = sectionRef.current;
  const stage = stageRef.current;
  const canvas = canvasRef.current;
  if (!section || !stage || !canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(pointer: fine)');
  simRef.current.reduced = mq.matches;
  if (mq.matches) {
   setAutoOrbit(false);
   simRef.current.auto = false;
  }

  let dead = false;
  let raf = 0;
  let lastTime = performance.now();
  let streamStarted = false;
  let streamTimer = 0;
  let lastReportedDeg = -1;

  const sizeCanvas = () => {
   const dpr = Math.min(window.devicePixelRatio || 1, 2);
   const size = Math.max(240, Math.round(Math.min(canvas.clientWidth || 520, 620) * dpr));
   if (canvas.width !== size || canvas.height !== size) {
    canvas.width = size;
    canvas.height = size;
    simRef.current.lastDrawnKey = '';
    wake();
   }
  };

  const drawFrame = () => {
   const s = simRef.current;
   const normDeg = wrapDeg(s.angle);
   const frameIdx = Math.round(normDeg / DEG_PER_FRAME) % TOTAL_ATLAS_FRAMES;
   const found = findNearestLoadedAtlas(frameIdx);
   if (!found) return;

   const b = blendRef.current;
   const key = `${found.index}:${b.fromPanel}:${b.toPanel}:${b.t.toFixed(2)}:${canvas.width}`;
   if (s.lastDrawnKey === key) return;
   s.lastDrawnKey = key;

   const w = canvas.width;
   const h = canvas.height;
   ctx.clearRect(0, 0, w, h);
   ctx.globalCompositeOperation = 'source-over';

   if (b.t >= 0.99 || b.fromPanel === b.toPanel) {
    ctx.globalAlpha = 1;
    ctx.drawImage(found.source, b.toPanel * 560, 0, 560, 560, 0, 0, w, h);
   } else {
    ctx.globalAlpha = 1 - b.t;
    ctx.drawImage(found.source, b.fromPanel * 560, 0, 560, 560, 0, 0, w, h);
    ctx.globalAlpha = b.t;
    ctx.drawImage(found.source, b.toPanel * 560, 0, 560, 560, 0, 0, w, h);
    ctx.globalAlpha = 1;
   }
   setReady(true);
  };

  const step = (now: number) => {
   raf = 0;
   if (dead) return;
   const dt = Math.min(0.05, (now - lastTime) / 1000);
   lastTime = now;
   const s = simRef.current;
   const b = blendRef.current;

   let needsMore = false;

   // Colorway crossfade progression.
   if (b.t < 1) {
    b.t = Math.min(1, b.t + dt * 4.2);
    if (b.t < 1) needsMore = true;
   }

   // Angle kinematics: target snap > drag > inertia > gentle auto-orbit.
   if (s.targetAngle !== null) {
    let diff = wrapDeg(s.targetAngle - s.angle);
    if (diff > 180) diff -= 360;
    if (s.reduced || Math.abs(diff) < 0.25) {
     s.angle = wrapDeg(s.targetAngle);
     s.targetAngle = null;
    } else {
     s.angle = wrapDeg(s.angle + diff * Math.min(1, dt * 8.5));
     needsMore = true;
    }
   } else if (!s.dragging) {
    if (Math.abs(s.vel) > 0.4) {
     s.angle = wrapDeg(s.angle + s.vel * dt);
     s.vel *= Math.exp(-4.4 * dt);
     needsMore = true;
    } else {
     s.vel = 0;
     if (s.auto && !s.reduced) {
      s.angle = wrapDeg(s.angle + 18 * dt);
      needsMore = true;
     }
    }
   }

   // Smooth 3D pedestal tilt.
   const dtx = s.targetTiltX - s.tiltX;
   const dty = s.targetTiltY - s.tiltY;
   if (Math.abs(dtx) > 0.01 || Math.abs(dty) > 0.01) {
    s.tiltX += dtx * Math.min(1, dt * 7);
    s.tiltY += dty * Math.min(1, dt * 7);
    needsMore = true;
   } else {
    s.tiltX = s.targetTiltX;
    s.tiltY = s.targetTiltY;
   }

   if (pedestalRef.current) {
    pedestalRef.current.style.transform = `rotateX(${(s.tiltY * 7).toFixed(2)}deg) rotateY(${(s.tiltX * 9).toFixed(2)}deg)`;
   }
   if (ringRef.current) {
    ringRef.current.style.transform = `translate(-50%, 0) rotateX(74deg) rotateZ(${(-s.angle).toFixed(1)}deg)`;
   }

   const roundedDeg = Math.round(wrapDeg(s.angle)) % 360;
   if (roundedDeg !== lastReportedDeg) {
    lastReportedDeg = roundedDeg;
    const degStr = String(roundedDeg).padStart(3, '0') + '°';
    if (angleReadoutRef.current) angleReadoutRef.current.textContent = degStr;
    if (compassRef.current) compassRef.current.style.transform = `rotate(${roundedDeg}deg)`;
    stage.setAttribute('aria-valuenow', String(roundedDeg));
    setActiveAngle(roundedDeg);
   }

   drawFrame();

   if (s.inView && !document.hidden && (needsMore || s.dragging)) {
    raf = requestAnimationFrame(step);
   }
  };

  const wake = () => {
   if (dead || raf || document.hidden) return;
   lastTime = performance.now();
   raf = requestAnimationFrame(step);
  };
  wakeRef.current = wake;

  const startAtlasStream = () => {
   if (streamStarted || dead) return;
   streamStarted = true;
   // Load anchor frames first for immediate crisp 360° coverage, then fill all 36 frames progressively.
   const anchors = [3, 9, 18, 27, 0, 32];
   anchors.forEach(idx => {
    loadAtlasFrame(idx)
     .then(() => {
      if (dead) return;
      simRef.current.lastDrawnKey = '';
      setLoadPct(Math.round(getAtlasProgress() * 100));
      wake();
     })
     .catch(() => {});
   });

   const rest: number[] = [];
   for (let i = 0; i < TOTAL_ATLAS_FRAMES; i++) {
    if (!anchors.includes(i)) rest.push(i);
   }
   const pump = () => {
    if (dead || rest.length === 0) return;
    const batch = rest.splice(0, 3);
    Promise.allSettled(batch.map(i => loadAtlasFrame(i))).then(() => {
     if (dead) return;
     simRef.current.lastDrawnKey = '';
     setLoadPct(Math.round(getAtlasProgress() * 100));
     wake();
     if (rest.length > 0) streamTimer = window.setTimeout(pump, 90);
    });
   };
   streamTimer = window.setTimeout(pump, 140);
  };
  loadStreamRef.current = startAtlasStream;

  // Pointer drag-to-spin & spatial tilt.
  let pointerId: number | null = null;
  let startX = 0;
  let startY = 0;
  let lastX = 0;
  let lastMoveTime = 0;
  let mode: 'idle' | 'pending' | 'drag' = 'idle';

  const onPointerDown = (e: PointerEvent) => {
   if (e.button !== 0 && e.pointerType === 'mouse') return;
   if ((e.target as HTMLElement).closest('button')) return;
   pointerId = e.pointerId;
   startX = e.clientX;
   startY = e.clientY;
   lastX = e.clientX;
   lastMoveTime = performance.now();
   mode = 'pending';
   simRef.current.targetAngle = null;
   simRef.current.vel = 0;
  };

  const onPointerMove = (e: PointerEvent) => {
   // Gentle 3D tilt for fine pointers hovering over the stage.
   if (finePointer.matches && mode !== 'drag' && simRef.current.inView && !simRef.current.reduced) {
    const r = stage.getBoundingClientRect();
    simRef.current.targetTiltX = ((e.clientX - r.left) / Math.max(1, r.width)) * 2 - 1;
    simRef.current.targetTiltY = -(((e.clientY - r.top) / Math.max(1, r.height)) * 2 - 1);
    wake();
   }
   if (pointerId !== e.pointerId || mode === 'idle') return;
   const dxTotal = e.clientX - startX;
   const dyTotal = e.clientY - startY;
   if (mode === 'pending') {
    if (Math.hypot(dxTotal, dyTotal) < 5) return;
    if (Math.abs(dyTotal) > Math.abs(dxTotal) * 1.25 && e.pointerType === 'touch') {
     mode = 'idle';
     pointerId = null;
     return;
    }
    mode = 'drag';
    simRef.current.dragging = true;
    setDragging(true);
    setAutoOrbit(false);
    simRef.current.auto = false;
    stage.setPointerCapture?.(e.pointerId);
    startAtlasStream();
   }
   const now = performance.now();
   const dt = Math.max(8, now - lastMoveTime) / 1000;
   const dx = e.clientX - lastX;
   const degDelta = (dx / Math.max(240, stage.clientWidth * 0.55)) * 180;
   simRef.current.angle = wrapDeg(simRef.current.angle - degDelta);
   simRef.current.vel = Math.max(-420, Math.min(420, -degDelta / dt));
   lastX = e.clientX;
   lastMoveTime = now;
   wake();
  };

  const endDrag = (e: PointerEvent) => {
   if (pointerId !== e.pointerId) return;
   if (mode === 'drag') {
    stage.releasePointerCapture?.(e.pointerId);
    simRef.current.dragging = false;
    setDragging(false);
    wake();
   }
   pointerId = null;
   mode = 'idle';
  };

  const onPointerLeave = () => {
   simRef.current.targetTiltX = 0;
   simRef.current.targetTiltY = 0;
   if (simRef.current.inView) wake();
  };

  stage.addEventListener('pointerdown', onPointerDown);
  stage.addEventListener('pointermove', onPointerMove);
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);
  stage.addEventListener('pointerleave', onPointerLeave);

  const io = new IntersectionObserver(
   entries => {
    const visible = entries.some(e => e.isIntersecting);
    simRef.current.inView = visible;
    if (visible) {
     startAtlasStream();
     wake();
    } else {
     cancelAnimationFrame(raf);
     raf = 0;
    }
   },
   { rootMargin: '320px 0px' }
  );
  io.observe(section);

  const ro = new ResizeObserver(sizeCanvas);
  ro.observe(canvas);

  const onVis = () => {
   if (document.hidden) {
    cancelAnimationFrame(raf);
    raf = 0;
   } else if (simRef.current.inView) {
    wake();
   }
  };
  document.addEventListener('visibilitychange', onVis);

  const onMq = () => {
   simRef.current.reduced = mq.matches;
   if (mq.matches) {
    setAutoOrbit(false);
    simRef.current.auto = false;
    simRef.current.targetTiltX = 0;
    simRef.current.targetTiltY = 0;
    simRef.current.tiltX = 0;
    simRef.current.tiltY = 0;
   }
   wake();
  };
  mq.addEventListener('change', onMq);

  sizeCanvas();
  // Ensure initial 3/4 frame loads promptly even before scroll hits margin.
  loadAtlasFrame(3)
   .then(() => {
    if (!dead) {
     simRef.current.lastDrawnKey = '';
     wake();
    }
   })
   .catch(() => {});

  return () => {
   dead = true;
   cancelAnimationFrame(raf);
   window.clearTimeout(streamTimer);
   io.disconnect();
   ro.disconnect();
   document.removeEventListener('visibilitychange', onVis);
   mq.removeEventListener('change', onMq);
   stage.removeEventListener('pointerdown', onPointerDown);
   stage.removeEventListener('pointermove', onPointerMove);
   stage.removeEventListener('pointerup', endDrag);
   stage.removeEventListener('pointercancel', endDrag);
   stage.removeEventListener('pointerleave', onPointerLeave);
  };
 }, []);

 const jumpToAngle = (deg: number) => {
  setAutoOrbit(false);
  simRef.current.auto = false;
  simRef.current.vel = 0;
  simRef.current.targetAngle = wrapDeg(deg);
  loadStreamRef.current();
  wakeRef.current();
 };

 const stepBy = (delta: number) => {
  setAutoOrbit(false);
  simRef.current.auto = false;
  simRef.current.vel = 0;
  const base = simRef.current.targetAngle ?? simRef.current.angle;
  simRef.current.targetAngle = wrapDeg(base + delta);
  loadStreamRef.current();
  wakeRef.current();
 };

 const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
  if (e.key === 'ArrowLeft') {
   e.preventDefault();
   stepBy(e.shiftKey ? -30 : -10);
  } else if (e.key === 'ArrowRight') {
   e.preventDefault();
   stepBy(e.shiftKey ? 30 : 10);
  } else if (e.key === 'Home') {
   e.preventDefault();
   jumpToAngle(0);
  } else if (e.key === 'End') {
   e.preventDefault();
   jumpToAngle(180);
  } else if (e.key === ' ' || e.key === 'Enter') {
   if ((e.target as HTMLElement).tagName === 'BUTTON') return;
   e.preventDefault();
   setAutoOrbit(v => !v);
  }
 };

 const cw = PRODUCT_COLORWAYS[colorwayIndex];
 const activeSpot = HOTSPOTS.find(h => h.id === activeHotspot) || null;
 const currentPresetFrame = Math.round(activeAngle / DEG_PER_FRAME) % TOTAL_ATLAS_FRAMES;

 return (
  <section
   ref={sectionRef}
   id="atelier"
   className="rosette-stage3d"
   data-theme={cw.theme}
   aria-label="Interactive 360-degree Rosette Boot showroom"
  >
   <i className="chapter-line" aria-hidden="true" />
   <div className="atelier-shell">
    <div className="atelier-topbar mono">
     <span>02 / THE ATELIER · 360° STUDIO</span>
     <span className="atelier-topbar-right">
      {loadPct > 0 && loadPct < 100 ? `LOADING 3D FRAMES ${loadPct}%` : 'DRAG · ARROW KEYS · SPACE'}
     </span>
    </div>

    <div className="atelier-grid">
     {/* Left Spatial Info Rail */}
     <div className="atelier-info">
      <p className="mono atelier-ref">
       0{colorwayIndex + 1} / {cw.specLabel.toUpperCase()} · {cw.refCode}
      </p>
      <h2 key={cw.id} className="atelier-title">
       {cw.name}.
      </h2>
      <p className="atelier-price">
       ${cw.price.toLocaleString('en-US')} <span>USD · DROP 01</span>
      </p>
      <p className="atelier-desc">{cw.atelierNote}</p>

      {/* Colorway switcher (syncs directly with Product Configurator, never hijacked by scroll) */}
      <div className="atelier-block">
       <span className="mono atelier-label">FINISH</span>
       <div className="atelier-swatches" role="group" aria-label="Showroom colorway finish">
        {PRODUCT_COLORWAYS.map((c, i) => (
         <button
          key={c.id}
          type="button"
          className="atelier-swatch"
          aria-pressed={colorwayIndex === i}
          onClick={() => onSelectColorway(i)}
         >
          <i style={{ background: c.swatch }} aria-hidden="true" />
          <span>{c.shortName}</span>
         </button>
        ))}
       </div>
      </div>

      {/* Angle Presets */}
      <div className="atelier-block">
       <span className="mono atelier-label">ANGLE PRESETS</span>
       <div className="atelier-presets" role="group" aria-label="Camera angle presets">
        {TURNTABLE_VIEWS.map(v => {
         const presetDeg = v.frame * DEG_PER_FRAME;
         const diff = (((currentPresetFrame - v.frame) % 36) + 54) % 36 - 18;
         const near = Math.abs(diff) <= 2;
         return (
          <button
           key={v.padded}
           type="button"
           className="atelier-preset-btn"
           aria-pressed={near}
           onClick={() => jumpToAngle(presetDeg)}
          >
           {v.shortLabel}
          </button>
         );
        })}
       </div>
      </div>

      {/* Spatial Spec Readout */}
      {activeSpot ? (
       <div className="atelier-callout" role="status">
        <div className="atelier-callout-head">
         <span className="mono">{activeSpot.num} / DETAIL</span>
         <button type="button" onClick={() => setActiveHotspot(null)} aria-label="Close detail note">
          ✕
         </button>
        </div>
        <strong>{activeSpot.title}</strong>
        <p>{activeSpot.body}</p>
       </div>
      ) : (
       <p className="mono atelier-hotspot-hint">
        Tap numbered markers on the boot to inspect construction.
       </p>
      )}

      <div className="atelier-actions">
       <button
        type="button"
        className="atelier-cta"
        onClick={() => scrollToSection('boot')}
       >
        <span>CONFIGURE {cw.shortName.toUpperCase()} · ${cw.price}</span>
        <span>↓</span>
       </button>
      </div>
     </div>

     {/* Center / Right True 3D Interactive Pedestal */}
     <div
      ref={stageRef}
      className={`atelier-stage${dragging ? ' is-dragging' : ''}`}
      role="slider"
      tabIndex={0}
      aria-label="Interactive 360-degree Rosette Boot turntable. Drag horizontally or use Left and Right arrow keys to rotate."
      aria-valuemin={0}
      aria-valuemax={359}
      aria-valuenow={activeAngle}
      aria-valuetext={`${activeAngle} degrees, ${cw.name}`}
      onKeyDown={onKeyDown}
     >
      <div className="atelier-backdrop-word" aria-hidden="true">
       ROSETTE
      </div>

      {/* Spatial 3D floor pedestal & orbital compass ring */}
      <div className="atelier-floor-wrap" aria-hidden="true">
       <div ref={ringRef} className="atelier-floor-ring">
        <span className="ring-tick ring-0">0°</span>
        <span className="ring-tick ring-90">90°</span>
        <span className="ring-tick ring-180">180°</span>
        <span className="ring-tick ring-270">270°</span>
       </div>
       <div className="atelier-floor-shadow" />
      </div>

      <div ref={pedestalRef} className="atelier-pedestal">
       <div className={`atelier-boot-wrap${ready ? ' is-ready' : ''}`}>
        <img
         className="atelier-fallback"
         src="/assets/boot-turn/00.webp"
         width="420"
         height="560"
         loading="lazy"
         decoding="async"
         alt={`${cw.name} Rosette Boot`}
         draggable={false}
        />
        <canvas
         ref={canvasRef}
         width={560}
         height={560}
         className="atelier-canvas"
         aria-hidden="true"
        />
       </div>

       {/* Clickable 3D-space construction hotspots */}
       <div className="atelier-hotspots">
        {HOTSPOTS.map(h => (
         <button
          key={h.id}
          type="button"
          className="atelier-pin"
          style={{ left: h.x, top: h.y }}
          aria-pressed={activeHotspot === h.id}
          aria-label={`Inspect ${h.title}`}
          onClick={e => {
           e.stopPropagation();
           setActiveHotspot(cur => (cur === h.id ? null : h.id));
          }}
         >
          <span>{h.num}</span>
         </button>
        ))}
       </div>
      </div>

      {/* Floating HUD Telemetry */}
      <div className="atelier-hud">
       <div className="atelier-compass" aria-hidden="true">
        <span ref={compassRef} className="atelier-compass-needle" />
       </div>
       <div className="atelier-readout mono">
        <span ref={angleReadoutRef}>030°</span>
        <span>/ 360°</span>
       </div>
       <button
        type="button"
        className="atelier-orbit-toggle mono"
        aria-pressed={autoOrbit}
        onClick={e => {
         e.stopPropagation();
         setAutoOrbit(v => !v);
        }}
       >
        {autoOrbit ? 'PAUSE Ⅱ' : 'ORBIT ↻'}
       </button>
       <button
        type="button"
        className="atelier-step-btn"
        aria-label="Rotate boot left"
        onClick={e => {
         e.stopPropagation();
         stepBy(-30);
        }}
       >
        ←
       </button>
       <button
        type="button"
        className="atelier-step-btn"
        aria-label="Rotate boot right"
        onClick={e => {
         e.stopPropagation();
         stepBy(30);
        }}
       >
        →
       </button>
      </div>
     </div>
    </div>
   </div>
  </section>
 );
}
