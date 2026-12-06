import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import './sable-product.css';

gsap.registerPlugin(ScrollTrigger);

export interface ProductColorway {
 id: string;
 name: string;
 refCode: string;
 headlineTop: string;
 headlineBottom: string;
 price: number;
 desc: string;
 bg: string;
 fg: string;
 muted: string;
 border: string;
 accent: string;
 btnBg: string;
 btnFg: string;
 shotBg: string;
 errorColor: string;
 swatch: string;
 panelIndex: number;
}

export const PRODUCT_COLORWAYS: ProductColorway[] = [
 {
  id: 'black-lambskin',
  name: 'Black Lambskin',
  refCode: 'SABLE / RB–001',
  headlineTop: 'THE ROSETTE',
  headlineBottom: 'BOOT.',
  price: 890,
  desc: 'Full-grain black lambskin pressed with tonal rosettes on a sculpted rubber sole.',
  bg: '#004332',
  fg: '#eee9dd',
  muted: 'rgba(238,233,221,0.74)',
  border: 'rgba(238,233,221,0.26)',
  accent: '#d9ab55',
  btnBg: '#eee9dd',
  btnFg: '#090b0a',
  shotBg: 'rgba(0,0,0,0.24)',
  errorColor: '#ffb08a',
  swatch: '#121715',
  panelIndex: 0
 },
 {
  id: 'bone',
  name: 'Bone',
  refCode: 'SABLE / RB–002',
  headlineTop: 'ROSETTE',
  headlineBottom: 'IN BONE.',
  price: 940,
  desc: 'Unbleached matte calfskin with pressed rosettes, anchored on a dark vulcanized sole.',
  bg: '#090b0a',
  fg: '#eee9dd',
  muted: 'rgba(238,233,221,0.74)',
  border: 'rgba(238,233,221,0.25)',
  accent: '#d9ab55',
  btnBg: '#eee9dd',
  btnFg: '#090b0a',
  shotBg: 'rgba(255,255,255,0.04)',
  errorColor: '#ffb08a',
  swatch: '#eee9dd',
  panelIndex: 1
 },
 {
  id: 'amber-stitch',
  name: 'Amber Stitch',
  refCode: 'SABLE / RB–003',
  headlineTop: 'AMBER',
  headlineBottom: 'STITCH.',
  price: 980,
  desc: 'Obsidian lambskin framed with waxed amber storm-welt stitching along the sole.',
  bg: '#eee9dd',
  fg: '#090b0a',
  muted: '#53584e',
  border: 'rgba(9,11,10,0.24)',
  accent: '#79591e',
  btnBg: '#090b0a',
  btnFg: '#eee9dd',
  shotBg: 'rgba(0,67,50,0.08)',
  errorColor: '#8b300c',
  swatch: '#d9ab55',
  panelIndex: 2
 }
];

const BLACK_GALLERY = [
 { id: 'side', src: '/assets/side.webp', small: '/assets/side-480.webp', thumb: '/assets/side-thumb.webp', label: '01 / Profile', width: 880, height: 1168 },
 { id: 'heel', src: '/assets/heel.webp', small: '/assets/heel-480.webp', thumb: '/assets/heel-thumb.webp', label: '02 / Heel', width: 880, height: 1168 },
 { id: 'pair', src: '/assets/pair.webp', small: '/assets/pair-480.webp', thumb: '/assets/pair-thumb.webp', label: '03 / The pair', width: 880, height: 1168 },
 { id: 'macro', src: '/assets/macro.webp', small: '/assets/macro-480.webp', thumb: '/assets/macro-thumb.webp', label: '04 / Rosette detail', width: 880, height: 1168 }
];

const TURNTABLE_VIEWS = [
 { frame: '03', label: '01 / 3-Quarter' },
 { frame: '09', label: '02 / Profile' },
 { frame: '18', label: '03 / Heel' },
 { frame: '32', label: '04 / Front' }
];

const SIZES = ['36', '37', '38', '39', '40', '41', '42', '43', '44', '45', '46'];

const atlasCache=new Map<string,Promise<HTMLImageElement>>();
function loadAtlas(frame:string){
 const url='/assets/rosette360/'+frame+'.webp';
 let p=atlasCache.get(url);
 if(!p){
  p=new Promise((resolve,reject)=>{
   const im=new Image();
   im.decoding='async';
   im.onload=()=>resolve(im);
   im.onerror=reject;
   im.src=url;
  });
  atlasCache.set(url,p);
 }
 return p;
}

function AtlasPanel({ frame, panelIndex, className, label }: { frame: string; panelIndex: number; className?: string; label: string }) {
 const ref = useRef<HTMLCanvasElement>(null);
 useEffect(() => {
  const c = ref.current;
  if (!c) return;
  const ctx = c.getContext('2d');
  if (!ctx) return;
  let dead = false;
  loadAtlas(frame).then(im => {
   if (dead) return;
   c.width = 560;
   c.height = 560;
   ctx.clearRect(0, 0, 560, 560);
   ctx.drawImage(im, panelIndex * 560, 0, 560, 560, 0, 0, 560, 560);
  }).catch(() => {});
  return () => {
   dead = true;
  };
 }, [frame, panelIndex]);
 return <canvas ref={ref} width={560} height={560} className={className} role="img" aria-label={label} />;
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
 ctx.lineWidth = 1.45;
 ctx.lineCap = 'round';
 // Organic panther rosette: 3 broken crescents around an off-center spot.
 const r = p.size;
 const arcs = p.kind % 2 === 0
  ? [[0.15, 1.55], [2.1, 3.65], [4.2, 5.55]]
  : [[0.35, 1.9], [2.45, 3.85], [4.45, 5.8]];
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
 size,
 onSelectSize,
 onOpenSizeGuide,
 onAddToBag
}: {
 size: string;
 onSelectSize: (s: string) => void;
 onOpenSizeGuide: () => void;
 onAddToBag: (size: string, colorway: ProductColorway, qty: number) => void;
}) {
 const sectionRef = useRef<HTMLElement>(null);
 const pinRef = useRef<HTMLDivElement>(null);
 const shotRef = useRef<HTMLDivElement>(null);
 const burstCanvasRef = useRef<HTMLCanvasElement>(null);
 const triggerRef = useRef<ScrollTrigger | null>(null);
 const activeRef = useRef(0);
 const burstStopRef = useRef<() => void>(() => {});

 const [colorIndex, setColorIndex] = useState(0);
 const [selected, setSelected] = useState(0);
 const [qty, setQty] = useState(1);
 const [error, setError] = useState('');

 const burstRosettes = (nextIndex: number) => {
  const canvas = burstCanvasRef.current;
  const pin = pinRef.current;
  const shot = shotRef.current;
  if (!canvas || !pin || !shot) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  burstStopRef.current();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.max(1, pin.clientWidth);
  const h = Math.max(1, pin.clientHeight);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);

  const pinRect = pin.getBoundingClientRect();
  const shotRect = shot.getBoundingClientRect();
  const cx = shotRect.left - pinRect.left + shotRect.width / 2;
  const cy = shotRect.top - pinRect.top + shotRect.height / 2;

  const cw = PRODUCT_COLORWAYS[nextIndex];
  const palette = nextIndex === 2
   ? ['#79591e', '#090b0a', '#004332']
   : ['#d9ab55', '#eee9dd', '#69b098'];

  const count = 36;
  const particles: Particle[] = Array.from({ length: count }, (_, i) => {
   const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.28;
   const dist = 90 + Math.random() * Math.min(w, h) * 0.42;
   return {
    x0: cx + (Math.random() - 0.5) * 32,
    y0: cy + (Math.random() - 0.5) * 32,
    vx: Math.cos(angle) * dist,
    vy: Math.sin(angle) * dist,
    size: 4.5 + Math.random() * 5.5,
    rot: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 2.8,
    kind: i,
    color: palette[i % palette.length] || cw.accent
   };
  });

  let raf = 0;
  let dead = false;
  const start = performance.now();
  const duration = 1000;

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

 useEffect(() => {
  const el = sectionRef.current;
  const pin = pinRef.current;
  if (!el || !pin) return;

  const pageEl = el.closest<HTMLElement>('.sable');
  const setPageBg = (bg: string) => { if (pageEl) pageEl.style.setProperty('--page-bg', bg); };
  const clearPageBg = () => { if (pageEl) pageEl.style.removeProperty('--page-bg'); };

  const applyTheme = (p: number, isActive = true) => {
   const clamped = Math.max(0, Math.min(1, p));
   const b1 = gsap.utils.clamp(0, 1, (clamped - 0.24) / 0.16);
   const b2 = gsap.utils.clamp(0, 1, (clamped - 0.58) / 0.16);

   const bg1 = gsap.utils.interpolate(PRODUCT_COLORWAYS[0].bg, PRODUCT_COLORWAYS[1].bg, b1);
   const bg = gsap.utils.interpolate(bg1, PRODUCT_COLORWAYS[2].bg, b2);
   el.style.setProperty('--prod-bg', bg);
   if (isActive) setPageBg(bg);

   // Keep foreground/UI crisp across dark-to-light switch around b2 = 0.5.
   const light = b2 >= 0.5;
   const target = light ? PRODUCT_COLORWAYS[2] : PRODUCT_COLORWAYS[0];
   el.style.setProperty('--prod-fg', target.fg);
   el.style.setProperty('--prod-muted', target.muted);
   el.style.setProperty('--prod-border', target.border);
   el.style.setProperty('--prod-accent', target.accent);
   el.style.setProperty('--prod-btn-bg', target.btnBg);
   el.style.setProperty('--prod-btn-fg', target.btnFg);
   el.style.setProperty('--prod-shot-bg', b2 >= 0.5 ? PRODUCT_COLORWAYS[2].shotBg : b1 >= 0.5 ? PRODUCT_COLORWAYS[1].shotBg : PRODUCT_COLORWAYS[0].shotBg);
   el.style.setProperty('--prod-error', target.errorColor);

   const next = clamped < 0.34 ? 0 : clamped < 0.68 ? 1 : 2;
   if (next !== activeRef.current) {
    activeRef.current = next;
    setColorIndex(next);
    burstRosettes(next);
   }
  };

  const mm = gsap.matchMedia();
  mm.add(
   {
    desktop: '(min-width: 701px) and (prefers-reduced-motion: no-preference)',
    mobile: '(max-width: 700px) and (prefers-reduced-motion: no-preference)',
    reduced: '(prefers-reduced-motion: reduce)'
   },
   context => {
    const { desktop, reduced } = context.conditions as { desktop: boolean; mobile: boolean; reduced: boolean };
    if (reduced) {
     triggerRef.current = null;
     return;
    }
    const state = { p: 0 };
    let tween: gsap.core.Tween | undefined;
    const stBase = {
     onEnter: () => setPageBg(el.style.getPropertyValue('--prod-bg') || PRODUCT_COLORWAYS[0].bg),
     onEnterBack: () => setPageBg(el.style.getPropertyValue('--prod-bg') || PRODUCT_COLORWAYS[2].bg),
     onLeave: clearPageBg,
     onLeaveBack: clearPageBg
    };
    tween = gsap.to(state, {
     p: 1,
     ease: 'none',
     onUpdate: () => applyTheme(state.p, tween?.scrollTrigger?.isActive ?? false),
     scrollTrigger: desktop
      ? {
         ...stBase,
         trigger: el,
         pin,
         start: 'top top',
         end: () => '+=' + Math.round(window.innerHeight * 2.2),
         scrub: 0.55,
         anticipatePin: 1,
         invalidateOnRefresh: true
        }
      : {
         ...stBase,
         trigger: el,
         start: 'top 55%',
         end: 'bottom 45%',
         scrub: 0.45,
         invalidateOnRefresh: true
        }
    });
    triggerRef.current = tween.scrollTrigger || null;
    ScrollTrigger.refresh();
    return () => {
     clearPageBg();
     triggerRef.current = null;
     tween.scrollTrigger?.kill();
     tween.kill();
    };
   }
  );

  return () => {
   burstStopRef.current();
   mm.revert();
  };
 }, []);

 const selectColorway = (idx: number) => {
  const st = triggerRef.current;
  const stops = [0.12, 0.5, 0.88];
  if (st) {
   const top = st.start + (st.end - st.start) * stops[idx];
   window.dispatchEvent(new CustomEvent('sable:scrollto', { detail: top }));
  } else {
   const cw = PRODUCT_COLORWAYS[idx];
   const el = sectionRef.current;
   if (el) {
    el.style.setProperty('--prod-bg', cw.bg);
    el.style.setProperty('--prod-fg', cw.fg);
    el.style.setProperty('--prod-muted', cw.muted);
    el.style.setProperty('--prod-border', cw.border);
    el.style.setProperty('--prod-accent', cw.accent);
    el.style.setProperty('--prod-btn-bg', cw.btnBg);
    el.style.setProperty('--prod-btn-fg', cw.btnFg);
    el.style.setProperty('--prod-shot-bg', cw.shotBg);
    el.style.setProperty('--prod-error', cw.errorColor);
   }
   if (idx !== activeRef.current) {
    activeRef.current = idx;
    setColorIndex(idx);
    burstRosettes(idx);
   }
  }
 };

 const cw = PRODUCT_COLORWAYS[colorIndex];
 const shotLabel = colorIndex === 0 ? BLACK_GALLERY[selected].label : TURNTABLE_VIEWS[selected].label;

 const handleAdd = () => {
  if (!size) {
   setError('Select your EU size first.');
   return;
  }
  setError('');
  onAddToBag(size, cw, qty);
 };

 return (
  <section ref={sectionRef} className="product" id="boot" data-colorway={cw.id}>
   <div ref={pinRef} className="product-pin">
    <i className="chapter-line" />
    <canvas ref={burstCanvasRef} className="rosette-burst-canvas" aria-hidden="true" />
    <div className="product-kicker mono">
     <span>03 / THE OBJECT</span>
     <span>DROP 01 · 300 PAIRS · {cw.name.toUpperCase()}</span>
    </div>
    <div className="gallery">
     <div ref={shotRef} className="main-shot">
      {colorIndex === 0 ? (
       <picture style={{ display: 'contents' }}>
        <source
         type="image/avif"
         srcSet={`/assets/${BLACK_GALLERY[selected].id}-480.avif 480w, /assets/${BLACK_GALLERY[selected].id}.avif ${BLACK_GALLERY[selected].width}w`}
         sizes="(max-width:700px) 90vw, 48vw"
        />
        <img
         src={BLACK_GALLERY[selected].src}
         srcSet={`${BLACK_GALLERY[selected].small} 480w, ${BLACK_GALLERY[selected].src} ${BLACK_GALLERY[selected].width}w`}
         sizes="(max-width:700px) 90vw, 48vw"
         width={BLACK_GALLERY[selected].width}
         height={BLACK_GALLERY[selected].height}
         loading="lazy"
         decoding="async"
         alt={`${cw.name} — ${shotLabel}`}
        />
       </picture>
      ) : (
       <AtlasPanel
        frame={TURNTABLE_VIEWS[selected].frame}
        panelIndex={cw.panelIndex}
        label={`${cw.name} — ${shotLabel}`}
       />
      )}
      <span className="mono">{shotLabel}</span>
     </div>
     <div className="thumbs">
      {(colorIndex === 0 ? BLACK_GALLERY : TURNTABLE_VIEWS).map((item, i) => (
       <button
        key={item.label}
        type="button"
        aria-label={item.label}
        aria-pressed={selected === i}
        onClick={() => setSelected(i)}
       >
        {colorIndex === 0 ? (
         <picture style={{ display: 'contents' }}>
          <source type="image/avif" srcSet={`/assets/${(item as typeof BLACK_GALLERY[number]).id}-thumb.avif`} />
          <img src={(item as typeof BLACK_GALLERY[number]).thumb} width="200" height="200" loading="lazy" decoding="async" alt="" />
         </picture>
        ) : (
         <AtlasPanel frame={(item as typeof TURNTABLE_VIEWS[number]).frame} panelIndex={cw.panelIndex} label="" />
        )}
        <span>{item.label.split(' / ')[1]}</span>
       </button>
      ))}
     </div>
    </div>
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
         aria-pressed={colorIndex === i}
         onClick={() => selectColorway(i)}
        >
         <i style={{ background: c.swatch }} />
         <span>{c.name}</span>
        </button>
       ))}
      </div>
     </div>
     <div className="size-title">
      <span>SELECT SIZE / EU {size ? `· ${size}` : ''}</span>
      <button type="button" className="size-guide-btn" onClick={onOpenSizeGuide}>
       SIZE GUIDE ↗
      </button>
     </div>
     <div className="sizes">
      {SIZES.map(s => (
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
       <span>↗</span>
      </button>
     </div>
     <p className="mono small edition-note">01 / 300 PAIRS WORLDWIDE</p>
     <details>
      <summary>Construction &amp; care</summary>
      <p>
       Embossed Italian lambskin, woven elastic gussets, rear leather pull, and sculpted rubber sole. Buff lightly with a dry cloth; store away from direct heat.
      </p>
     </details>
    </div>
   </div>
  </section>
 );
}
