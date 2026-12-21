import { useEffect, useRef, useState } from 'react';
import {
 BLACK_GALLERY,
 EU_SIZES,
 PRODUCT_COLORWAYS,
 TOTAL_ATLAS_FRAMES,
 TURNTABLE_VIEWS,
 findNearestLoadedAtlas,
 loadAtlasFrame,
 type ProductColorway
} from './sable-data';
import './sable-product.css';

export type { ProductColorway };
export { PRODUCT_COLORWAYS };

function AtlasPanel({
 frame,
 panelIndex,
 className,
 label
}: {
 frame: number;
 panelIndex: number;
 className?: string;
 label: string;
}) {
 const ref = useRef<HTMLCanvasElement>(null);
 useEffect(() => {
  const c = ref.current;
  if (!c) return;
  const ctx = c.getContext('2d');
  if (!ctx) return;
  let dead = false;
  loadAtlasFrame(frame)
   .then(im => {
    if (dead) return;
    c.width = 560;
    c.height = 560;
    ctx.clearRect(0, 0, 560, 560);
    ctx.drawImage(im, panelIndex * 560, 0, 560, 560, 0, 0, 560, 560);
   })
   .catch(() => {});
  return () => {
   dead = true;
  };
 }, [frame, panelIndex]);
 return <canvas ref={ref} width={560} height={560} className={className} role="img" aria-label={label} />;
}

function ProductSpin360({
 panelIndex,
 colorwayName
}: {
 panelIndex: number;
 colorwayName: string;
}) {
 const canvasRef = useRef<HTMLCanvasElement>(null);
 const [angle, setAngle] = useState(30);
 const [dragging, setDragging] = useState(false);
 const simRef = useRef({ angle: 30, vel: 0, dragging: false, lastKey: '' });
 const wakeRef = useRef<() => void>(() => {});

 useEffect(() => {
  simRef.current.lastKey = '';
  wakeRef.current();
 }, [panelIndex]);

 useEffect(() => {
  const canvas = canvasRef.current;
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  let dead = false;
  let raf = 0;
  let lastTime = performance.now();
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');

  const draw = () => {
   const norm = ((simRef.current.angle % 360) + 360) % 360;
   const idx = Math.round((norm / 360) * TOTAL_ATLAS_FRAMES) % TOTAL_ATLAS_FRAMES;
   const found = findNearestLoadedAtlas(idx);
   if (!found) {
    loadAtlasFrame(idx).then(() => {
     if (!dead) {
      simRef.current.lastKey = '';
      wake();
     }
    }).catch(() => {});
    return;
   }
   const key = `${found.index}:${panelIndex}`;
   if (simRef.current.lastKey === key) return;
   simRef.current.lastKey = key;
   ctx.clearRect(0, 0, canvas.width, canvas.height);
   ctx.drawImage(found.source, panelIndex * 560, 0, 560, 560, 0, 0, canvas.width, canvas.height);
  };

  const step = (now: number) => {
   raf = 0;
   if (dead) return;
   const dt = Math.min(0.05, (now - lastTime) / 1000);
   lastTime = now;
   const s = simRef.current;
   let more = false;
   if (!s.dragging && Math.abs(s.vel) > 0.5 && !mq.matches) {
    s.angle = ((s.angle + s.vel * dt) % 360 + 360) % 360;
    s.vel *= Math.exp(-4.5 * dt);
    setAngle(Math.round(s.angle) % 360);
    more = true;
   }
   draw();
   if (more || s.dragging) raf = requestAnimationFrame(step);
  };

  const wake = () => {
   if (dead || raf) return;
   lastTime = performance.now();
   raf = requestAnimationFrame(step);
  };
  wakeRef.current = wake;

  // Warm cardinal frames in case user jumped straight to #boot.
  [0, 3, 9, 18, 27].forEach(i => loadAtlasFrame(i).then(() => { if (!dead) { simRef.current.lastKey = ''; wake(); } }).catch(() => {}));
  for (let i = 0; i < TOTAL_ATLAS_FRAMES; i++) {
   if (i % 3 === 0) loadAtlasFrame(i).catch(() => {});
  }
  wake();

  return () => {
   dead = true;
   cancelAnimationFrame(raf);
  };
 }, [panelIndex]);

 const dragRef = useRef<{ id: number | null; x: number; t: number }>({ id: null, x: 0, t: 0 });

 const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
  if (e.button !== 0 && e.pointerType === 'mouse') return;
  dragRef.current = { id: e.pointerId, x: e.clientX, t: performance.now() };
  simRef.current.dragging = true;
  simRef.current.vel = 0;
  setDragging(true);
  e.currentTarget.setPointerCapture?.(e.pointerId);
  // Preload all remaining frames on first drag.
  for (let i = 0; i < TOTAL_ATLAS_FRAMES; i++) loadAtlasFrame(i).catch(() => {});
 };

 const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
  if (dragRef.current.id !== e.pointerId) return;
  const now = performance.now();
  const dt = Math.max(8, now - dragRef.current.t) / 1000;
  const dx = e.clientX - dragRef.current.x;
  const deltaDeg = (dx / Math.max(220, e.currentTarget.clientWidth * 0.7)) * 180;
  simRef.current.angle = ((simRef.current.angle - deltaDeg) % 360 + 360) % 360;
  simRef.current.vel = Math.max(-360, Math.min(360, -deltaDeg / dt));
  dragRef.current.x = e.clientX;
  dragRef.current.t = now;
  setAngle(Math.round(simRef.current.angle) % 360);
  wakeRef.current();
 };

 const endDrag = (e: React.PointerEvent<HTMLCanvasElement>) => {
  if (dragRef.current.id !== e.pointerId) return;
  e.currentTarget.releasePointerCapture?.(e.pointerId);
  dragRef.current.id = null;
  simRef.current.dragging = false;
  setDragging(false);
  wakeRef.current();
 };

 const onKeyDown = (e: React.KeyboardEvent<HTMLCanvasElement>) => {
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
   e.preventDefault();
   const delta = (e.key === 'ArrowRight' ? 1 : -1) * (e.shiftKey ? 30 : 10);
   simRef.current.angle = ((simRef.current.angle + delta) % 360 + 360) % 360;
   setAngle(Math.round(simRef.current.angle) % 360);
   wakeRef.current();
  }
 };

 return (
  <div className="prod-spin-wrap">
   <canvas
    ref={canvasRef}
    width={560}
    height={560}
    className={`prod-spin-canvas${dragging ? ' is-dragging' : ''}`}
    role="slider"
    tabIndex={0}
    aria-label={`Interactive 360-degree view of ${colorwayName}`}
    aria-valuemin={0}
    aria-valuemax={359}
    aria-valuenow={angle}
    onPointerDown={onPointerDown}
    onPointerMove={onPointerMove}
    onPointerUp={endDrag}
    onPointerCancel={endDrag}
    onKeyDown={onKeyDown}
   />
   <span className="mono prod-shot-badge">360° · {String(angle).padStart(3, '0')}°</span>
  </div>
 );
}

interface Particle {
 x0: number;
 y0: number;
 vx: number;
 vy: number;
 size: number;
 rot: number;
 spin: number;
 kind: number;
 color: string;
}

function drawRosette(ctx: CanvasRenderingContext2D, p: Particle, t: number, easeOut: number) {
 const x = p.x0 + p.vx * easeOut;
 const y = p.y0 + p.vy * easeOut + 18 * t * t;
 const alpha = t < 0.14 ? t / 0.14 : Math.max(0, Math.pow(1 - (t - 0.14) / 0.86, 1.35));
 const scale = 0.55 + 0.55 * easeOut;
 ctx.save();
 ctx.translate(x, y);
 ctx.rotate(p.rot + p.spin * t);
 ctx.scale(scale, scale);
 ctx.globalAlpha = alpha;
 ctx.strokeStyle = p.color;
 ctx.fillStyle = p.color;
 ctx.lineWidth = 1.4;
 ctx.lineCap = 'round';
 const r = p.size;
 const arcs =
  p.kind % 2 === 0
   ? [
      [0.15, 1.55],
      [2.1, 3.65],
      [4.2, 5.55]
     ]
   : [
      [0.35, 1.9],
      [2.45, 3.85],
      [4.45, 5.8]
     ];
 for (let i = 0; i < arcs.length; i++) {
  ctx.beginPath();
  ctx.arc(0, 0, r, arcs[i][0], arcs[i][1]);
  ctx.stroke();
 }
 ctx.beginPath();
 ctx.arc(r * 0.14, -r * 0.1, Math.max(1.1, r * 0.24), 0, Math.PI * 2);
 ctx.fill();
 ctx.restore();
}

export function ProductSection({
 colorwayIndex,
 onSelectColorway,
 size,
 onSelectSize,
 onOpenSizeGuide,
 onAddToBag
}: {
 colorwayIndex: number;
 onSelectColorway: (idx: number) => void;
 size: string;
 onSelectSize: (s: string) => void;
 onOpenSizeGuide: () => void;
 onAddToBag: (size: string, colorway: ProductColorway, qty: number) => void;
}) {
 const sectionRef = useRef<HTMLElement>(null);
 const shotRef = useRef<HTMLDivElement>(null);
 const burstCanvasRef = useRef<HTMLCanvasElement>(null);
 const sizeGridRef = useRef<HTMLDivElement>(null);
 const prevColorRef = useRef(colorwayIndex);
 const burstStopRef = useRef<() => void>(() => {});

 const [selected, setSelected] = useState(0);
 const [viewMode, setViewMode] = useState<'studio' | 'spin'>('studio');
 const [zoomed, setZoomed] = useState(false);
 const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });
 const [qty, setQty] = useState(1);
 const [error, setError] = useState('');

 const cw = PRODUCT_COLORWAYS[colorwayIndex];

 const burstRosettes = (nextIndex: number) => {
  const canvas = burstCanvasRef.current;
  const section = sectionRef.current;
  const shot = shotRef.current;
  if (!canvas || !section || !shot) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  burstStopRef.current();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.max(1, section.clientWidth);
  const h = Math.max(1, section.clientHeight);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);

  const sRect = section.getBoundingClientRect();
  const shRect = shot.getBoundingClientRect();
  const cx = shRect.left - sRect.left + shRect.width / 2;
  const cy = shRect.top - sRect.top + shRect.height / 2;

  const palette = nextIndex === 2 ? ['#79591e', '#090b0a', '#004332'] : ['#d9ab55', '#eee9dd', '#69b098'];

  const count = 30;
  const particles: Particle[] = Array.from({ length: count }, (_, i) => {
   const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.28;
   const dist = 80 + Math.random() * Math.min(w, h) * 0.34;
   return {
    x0: cx + (Math.random() - 0.5) * 28,
    y0: cy + (Math.random() - 0.5) * 28,
    vx: Math.cos(angle) * dist,
    vy: Math.sin(angle) * dist,
    size: 4 + Math.random() * 5,
    rot: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 2.6,
    kind: i,
    color: palette[i % palette.length]
   };
  });

  let raf = 0;
  let dead = false;
  const start = performance.now();
  const duration = 900;

  const frame = (now: number) => {
   if (dead) return;
   const t = Math.min(1, (now - start) / duration);
   const easeOut = 1 - Math.pow(1 - t, 3);
   ctx.save();
   ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
   ctx.clearRect(0, 0, w, h);
   for (let i = 0; i < particles.length; i++) drawRosette(ctx, particles[i], t, easeOut);
   ctx.restore();
   if (t < 1) raf = requestAnimationFrame(frame);
   else ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  burstStopRef.current = () => {
   dead = true;
   cancelAnimationFrame(raf);
   ctx.clearRect(0, 0, canvas.width, canvas.height);
  };
  raf = requestAnimationFrame(frame);
 };

 // Trigger subtle burst ONLY when colorway changes due to explicit user selection — NEVER on scroll.
 useEffect(() => {
  if (prevColorRef.current !== colorwayIndex) {
   prevColorRef.current = colorwayIndex;
   burstRosettes(colorwayIndex);
   setZoomed(false);
  }
 }, [colorwayIndex]);

 useEffect(() => () => burstStopRef.current(), []);

 const shotLabel =
  viewMode === 'spin'
   ? 'Interactive 360°'
   : colorwayIndex === 0
     ? BLACK_GALLERY[selected].label
     : TURNTABLE_VIEWS[selected].label;

 const handleAdd = () => {
  if (!size) {
   setError('Select your EU size first.');
   const firstSize = sizeGridRef.current?.querySelector<HTMLButtonElement>('button');
   firstSize?.focus({ preventScroll: true });
   return;
  }
  setError('');
  onAddToBag(size, cw, qty);
 };

 const onShotMove = (e: React.PointerEvent<HTMLDivElement>) => {
  if (viewMode !== 'studio' || !zoomed) return;
  const r = e.currentTarget.getBoundingClientRect();
  setZoomOrigin({
   x: Math.max(0, Math.min(100, ((e.clientX - r.left) / Math.max(1, r.width)) * 100)),
   y: Math.max(0, Math.min(100, ((e.clientY - r.top) / Math.max(1, r.height)) * 100))
  });
 };

 return (
  <section
   ref={sectionRef}
   className="product"
   id="boot"
   data-colorway={cw.id}
   data-theme={cw.theme}
   aria-label="Configure and acquire The Rosette Boot"
  >
   <i className="chapter-line" aria-hidden="true" />
   <canvas ref={burstCanvasRef} className="rosette-burst-canvas" aria-hidden="true" />

   <div className="product-shell">
    <div className="product-kicker mono">
     <span>03 / THE OBJECT · ACQUIRE</span>
     <span>DROP 01 · 300 PAIRS · {cw.name.toUpperCase()}</span>
    </div>

    <div className="product-layout">
     {/* Left: Interactive Gallery & 360° Spin Stage */}
     <div className="gallery">
      <div className="gallery-mode-bar" role="group" aria-label="Product viewer mode">
       <button
        type="button"
        className="gallery-mode-btn mono"
        aria-pressed={viewMode === 'studio'}
        onClick={() => {
         setViewMode('studio');
         setZoomed(false);
        }}
       >
        STILLS
       </button>
       <button
        type="button"
        className="gallery-mode-btn mono"
        aria-pressed={viewMode === 'spin'}
        onClick={() => {
         setViewMode('spin');
         setZoomed(false);
        }}
       >
        360° SPIN ↻
       </button>
       {viewMode === 'studio' && (
        <button
         type="button"
         className="gallery-zoom-btn mono"
         aria-pressed={zoomed}
         onClick={() => setZoomed(z => !z)}
        >
         {zoomed ? 'RESET ZOOM' : 'ZOOM +'}
        </button>
       )}
      </div>

      <div
       ref={shotRef}
       className={`main-shot${zoomed && viewMode === 'studio' ? ' is-zoomed' : ''}`}
       onPointerMove={onShotMove}
       onPointerLeave={() => {
        if (zoomed) setZoomOrigin({ x: 50, y: 50 });
       }}
       onClick={() => {
        if (viewMode === 'studio') setZoomed(z => !z);
       }}
      >
       {viewMode === 'spin' ? (
        <ProductSpin360 panelIndex={cw.panelIndex} colorwayName={cw.name} />
       ) : colorwayIndex === 0 ? (
        <picture style={{ display: 'contents' }}>
         <source
          type="image/avif"
          srcSet={`/assets/${BLACK_GALLERY[selected].id}-480.avif 480w, /assets/${BLACK_GALLERY[selected].id}.avif ${BLACK_GALLERY[selected].width}w`}
          sizes="(max-width:760px) 92vw, 46vw"
         />
         <img
          src={BLACK_GALLERY[selected].src}
          srcSet={`${BLACK_GALLERY[selected].small} 480w, ${BLACK_GALLERY[selected].src} ${BLACK_GALLERY[selected].width}w`}
          sizes="(max-width:760px) 92vw, 46vw"
          width={BLACK_GALLERY[selected].width}
          height={BLACK_GALLERY[selected].height}
          loading="lazy"
          decoding="async"
          style={{ transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%` }}
          alt={`${cw.name} — ${shotLabel}`}
         />
        </picture>
       ) : (
        <div
         className="prod-atlas-stage"
         style={{ transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%` }}
        >
         <AtlasPanel
          frame={TURNTABLE_VIEWS[selected].frame}
          panelIndex={cw.panelIndex}
          label={`${cw.name} — ${shotLabel}`}
         />
        </div>
       )}
       {viewMode === 'studio' && <span className="mono prod-shot-badge">{shotLabel}</span>}
      </div>

      <div className="thumbs">
       {(colorwayIndex === 0 ? BLACK_GALLERY : TURNTABLE_VIEWS).map((item, i) => (
        <button
         key={item.label}
         type="button"
         aria-label={item.label}
         aria-pressed={viewMode === 'studio' && selected === i}
         onClick={() => {
          setViewMode('studio');
          setSelected(i);
          setZoomed(false);
         }}
        >
         {colorwayIndex === 0 ? (
          <picture style={{ display: 'contents' }}>
           <source type="image/avif" srcSet={`/assets/${(item as (typeof BLACK_GALLERY)[number]).id}-thumb.avif`} />
           <img
            src={(item as (typeof BLACK_GALLERY)[number]).thumb}
            width="200"
            height="200"
            loading="lazy"
            decoding="async"
            alt=""
           />
          </picture>
         ) : (
          <AtlasPanel
           frame={(item as (typeof TURNTABLE_VIEWS)[number]).frame}
           panelIndex={cw.panelIndex}
           label=""
          />
         )}
         <span>{item.shortLabel}</span>
        </button>
       ))}
      </div>
     </div>

     {/* Right: Unclipped, Always-Accessible Purchase Configurator */}
     <div className="details">
      <p className="mono product-ref">{cw.refCode}</p>
      <h2 key={cw.id}>
       {cw.headlineTop}
       <br />
       {cw.headlineBottom}
      </h2>
      <p className="price">
       ${cw.price.toLocaleString('en-US')} <span>USD</span>
      </p>
      <p className="description">{cw.desc}</p>

      <div className="prod-colorways">
       <div className="size-title">
        <span>COLORWAY</span>
        <span>{cw.name.toUpperCase()}</span>
       </div>
       <div className="prod-colorway-row" role="group" aria-label="Product colorway">
        {PRODUCT_COLORWAYS.map((c, i) => (
         <button
          key={c.id}
          type="button"
          className="prod-swatch"
          aria-pressed={colorwayIndex === i}
          onClick={() => onSelectColorway(i)}
         >
          <i style={{ background: c.swatch }} aria-hidden="true" />
          <span>{c.name}</span>
         </button>
        ))}
       </div>
      </div>

      <div className="size-title">
       <span>SELECT SIZE / EU{size ? ` · ${size}` : ''}</span>
       <button type="button" className="size-guide-btn" onClick={onOpenSizeGuide}>
        SIZE GUIDE ↗
       </button>
      </div>
      <div ref={sizeGridRef} className="sizes" role="group" aria-label="EU shoe size">
       {EU_SIZES.map(s => (
        <button
         key={s}
         type="button"
         aria-pressed={size === s}
         onClick={() => {
          onSelectSize(s);
          setError('');
         }}
        >
         {s}
        </button>
       ))}
      </div>

      {error && (
       <p role="status" className="error">
        {error}
       </p>
      )}

      <div className="prod-purchase-row">
       <div className="prod-qty" role="group" aria-label="Quantity">
        <button
         type="button"
         aria-label="Decrease quantity"
         disabled={qty <= 1}
         onClick={() => setQty(q => Math.max(1, q - 1))}
        >
         −
        </button>
        <span>{qty}</span>
        <button
         type="button"
         aria-label="Increase quantity"
         disabled={qty >= 10}
         onClick={() => setQty(q => Math.min(10, q + 1))}
        >
         +
        </button>
       </div>
       <button type="button" className="add" onClick={handleAdd}>
        <span>ADD TO BAG · ${(cw.price * qty).toLocaleString('en-US')}</span>
        <span aria-hidden="true">↗</span>
       </button>
      </div>

      <p className="mono small edition-note">
       01 / 300 PAIRS WORLDWIDE · COMPLIMENTARY EXPRESS SHIPPING
      </p>

      <details>
       <summary>Construction &amp; care</summary>
       <p>
        Embossed Italian lambskin, woven elastic gussets, rear leather pull, and sculpted rubber sole. Buff lightly with a dry cloth; store away from direct heat.
       </p>
      </details>
     </div>
    </div>
   </div>
  </section>
 );
}
