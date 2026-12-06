import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import './sable-turntable.css';

gsap.registerPlugin(ScrollTrigger);

const colors = [
 { name: 'Black Lambskin', spec: 'Lambskin', desc: 'Tonal rosettes pressed directly into full-grain black lambskin.', bg: '#004332', fg: '#eee9dd', swatch: '#121715' },
 { name: 'Bone', spec: 'Bone Study', desc: 'Unbleached chalk calfskin grounded by a matte obsidian lug sole.', bg: '#090b0a', fg: '#eee9dd', swatch: '#eee9dd' },
 { name: 'Amber Stitch', spec: 'Amber Welt', desc: 'Hand-waxed amber welt stitching tracing the sculptural sole edge.', bg: '#eee9dd', fg: '#090b0a', swatch: '#d9ab55' }
];

const FRAME_COUNT = 24;
const frameAsset = (idx: number) => {
 const raw = Math.round((idx * 36) / FRAME_COUNT) % 36;
 return '/assets/rosette360/' + String(raw).padStart(2, '0') + '.webp';
};

type FrameBitmap = ImageBitmap | HTMLImageElement;

export function RosetteTurntable() {
 const root = useRef<HTMLElement>(null);
 const canvas = useRef<HTMLCanvasElement>(null);

 useEffect(() => {
  const el = root.current!;
  const c = canvas.current!;
  const ctx = c.getContext('2d');
  if (!ctx) return;

  const names = Array.from(el.querySelectorAll<HTMLElement>('.turn-spec'));
  const steps = Array.from(el.querySelectorAll<HTMLButtonElement>('.turn-choice'));
  const counter = el.querySelector<HTMLElement>('[data-turn-angle]')!;
  const progress = el.querySelector<HTMLElement>('[data-turn-progress]')!;
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');

  let dead = false;
  let loaded = false;
  let phase = 0;
  let frame = 0;
  let lastDraw = '';
  let lastBg = '';
  let lastFg = '';
  let lastAngle = '';
  let lastProg = '';
  let drawRaf = 0;
  let queueTimer: number | undefined;
  const state = { p: 0 };
  let anim: gsap.core.Tween | undefined;
  let resize: ResizeObserver | undefined;

  const bitmaps: Array<FrameBitmap | undefined> = Array(FRAME_COUNT);
  const loadingFlags: boolean[] = Array(FRAME_COUNT).fill(false);
  const ease = gsap.parseEase('power3.inOut');
  const clamp = gsap.utils.clamp(0, 1);

  const isReadyBitmap = (b: FrameBitmap | undefined): b is FrameBitmap => {
   if (!b) return false;
   if (typeof ImageBitmap !== 'undefined' && b instanceof ImageBitmap) return b.width > 0;
   const im = b as HTMLImageElement;
   return im.complete && im.naturalWidth > 0;
  };

  let pendingDraw: { idx: number; w0: number; w1: number; w2: number } = { idx: 0, w0: 1, w1: 0, w2: 0 };

  const flushCanvas = () => {
   drawRaf = 0;
   if (dead) return;
   const { idx, w0, w1, w2 } = pendingDraw;
   const actual = isReadyBitmap(bitmaps[idx]) ? idx : isReadyBitmap(bitmaps[0]) ? 0 : -1;
   if (actual < 0) return;

   const weights = [w0, w1, w2];
   const key = actual + ':' + w0.toFixed(2) + ':' + w1.toFixed(2) + ':' + w2.toFixed(2) + ':' + c.width;
   if (lastDraw === key) return;

   const im = bitmaps[actual]!;
   ctx.clearRect(0, 0, c.width, c.height);
   ctx.globalCompositeOperation = 'source-over';
   let first = true;
   for (let j = 0; j < 3; j++) {
    if (weights[j] < 0.004) continue;
    const sum = weights.slice(0, j + 1).reduce((a, b) => a + b, 0);
    ctx.globalAlpha = first ? 1 : weights[j] / sum;
    ctx.drawImage(im, j * 560, 0, 560, 560, 0, 0, c.width, c.height);
    first = false;
   }
   ctx.globalAlpha = 1;
   lastDraw = key;
   el.classList.add('turn-ready');
  };

  const scheduleCanvas = (idx: number, w0: number, w1: number, w2: number) => {
   pendingDraw = { idx, w0, w1, w2 };
   if (!drawRaf) drawRaf = requestAnimationFrame(flushCanvas);
  };

  const setFrame = () => {
   const p = clamp(state.p);
   const angle = p * 360;
   const i = Math.round(p * FRAME_COUNT) % FRAME_COUNT;
   frame = i;
   const stage = p * 3;
   const next = stage < 1 ? 0 : stage < 2 ? 1 : 2;
   const blend1 = ease(clamp((p - 0.27) / 0.12));
   const blend2 = ease(clamp((p - 0.6) / 0.12));
   const w0 = 1 - blend1;
   const w1 = blend1 * (1 - blend2);
   const w2 = blend2;

   scheduleCanvas(i, w0, w1, w2);

   const bg = gsap.utils.interpolate(colors[0].bg, colors[1].bg, blend1);
   const nextBg = gsap.utils.interpolate(bg, colors[2].bg, blend2);
   const nextFg = gsap.utils.interpolate(colors[0].fg, colors[2].fg, blend2);
   if (lastBg !== nextBg) {
    lastBg = nextBg;
    el.style.setProperty('--turn-bg', nextBg);
   }
   if (lastFg !== nextFg) {
    lastFg = nextFg;
    el.style.setProperty('--turn-fg', nextFg);
   }
   if (next !== phase || el.dataset.colorway === undefined) {
    phase = next;
    el.dataset.colorway = String(next);
    names.forEach((n, j) => {
     n.classList.toggle('is-current', j === next);
     n.setAttribute('aria-hidden', String(j !== next));
    });
    steps.forEach((n, j) => n.setAttribute('aria-pressed', String(j === next)));
   }
   el.dataset.frame = String(frame);
   const angStr = String(Math.round(angle)).padStart(3, '0') + '°';
   if (lastAngle !== angStr) {
    lastAngle = angStr;
    counter.textContent = angStr;
   }
   const progStr = 'scaleX(' + p.toFixed(4) + ')';
   if (lastProg !== progStr) {
    lastProg = progStr;
    progress.style.transform = progStr;
   }
  };

  const size = () => {
   const dpr = Math.min(devicePixelRatio || 1, 2);
   const w = Math.max(1, Math.round(c.clientWidth * dpr));
   if (c.width !== w || c.height !== w) {
    c.width = w;
    c.height = w;
    lastDraw = '';
    setFrame();
   }
  };

  const load = (i: number) => {
   if (loadingFlags[i] || bitmaps[i]) return;
   loadingFlags[i] = true;
   const url = frameAsset(i);

   if (typeof createImageBitmap === 'function' && typeof fetch === 'function') {
    fetch(url)
     .then(r => r.blob())
     .then(b => createImageBitmap(b))
     .then(bmp => {
      if (dead) {
       bmp.close();
       return;
      }
      bitmaps[i] = bmp;
      lastDraw = '';
      setFrame();
     })
     .catch(() => {
      if (dead) return;
      const im = new Image();
      im.decoding = 'async';
      im.onload = () => {
       if (!dead) {
        bitmaps[i] = im;
        lastDraw = '';
        setFrame();
       }
      };
      im.src = url;
     });
    return;
   }

   const im = new Image();
   im.decoding = 'async';
   im.onload = () => {
    if (!dead) {
     bitmaps[i] = im;
     lastDraw = '';
     setFrame();
    }
   };
   im.src = url;
  };

  const loadAll = () => {
   if (loaded) return;
   loaded = true;
   // Load primary + 4 cardinal anchor angles first, then stream remaining 24-frame stride progressively.
   const anchors = [0, 6, 12, 18];
   anchors.forEach(load);
   const rest: number[] = [];
   for (let i = 1; i < FRAME_COUNT; i++) if (!anchors.includes(i)) rest.push(i);
   const pump = () => {
    if (dead || rest.length === 0) return;
    for (let k = 0; k < 3 && rest.length > 0; k++) load(rest.shift()!);
    if (rest.length > 0) queueTimer = window.setTimeout(pump, 110);
   };
   queueTimer = window.setTimeout(pump, 140);
  };

  const io = new IntersectionObserver(
   entries => {
    if (entries.some(e => e.isIntersecting)) {
     load(0);
     if (!mq.matches) loadAll();
     io.disconnect();
    }
   },
   { rootMargin: '350px' }
  );
  io.observe(el);

  const configure = () => {
   anim?.scrollTrigger?.kill();
   anim?.kill();
   anim = undefined;
   el.classList.toggle('turn-motion', !mq.matches);
   if (mq.matches) {
    state.p = 0;
    setFrame();
    return;
   }
   anim = gsap.to(state, {
    p: 1,
    ease: 'none',
    onUpdate: setFrame,
    scrollTrigger: {
     trigger: el,
     start: 'top top',
     end: 'bottom bottom',
     scrub: 0.8,
     invalidateOnRefresh: true,
     onEnter: loadAll,
     onEnterBack: loadAll
    }
   });
   if (loaded) loadAll();
  };

  const choose = (j: number) => {
   const points = [0, 0.47, 0.8];
   if (mq.matches) {
    loadAll();
    state.p = points[j];
    setFrame();
    return;
   }
   const st = anim?.scrollTrigger;
   if (st) window.dispatchEvent(new CustomEvent('sable:scrollto', { detail: st.start + (st.end - st.start) * points[j] }));
  };

  const handlers = steps.map((s, i) => {
   const f = () => choose(i);
   s.addEventListener('click', f);
   return f;
  });

  resize = new ResizeObserver(size);
  resize.observe(c);
  size();
  mq.addEventListener('change', configure);
  configure();
  document.fonts?.ready.then(() => {
   if (!dead) size();
  });

  return () => {
   dead = true;
   cancelAnimationFrame(drawRaf);
   if (queueTimer !== undefined) window.clearTimeout(queueTimer);
   io.disconnect();
   resize?.disconnect();
   mq.removeEventListener('change', configure);
   anim?.scrollTrigger?.kill();
   anim?.kill();
   steps.forEach((s, i) => s.removeEventListener('click', handlers[i]));
   bitmaps.forEach(b => {
    if (typeof ImageBitmap !== 'undefined' && b instanceof ImageBitmap) b.close();
   });
  };
 }, []);

 return (
  <section className="rosette-turn" ref={root} aria-label="Rosette Boot colorway study">
   <div className="turn-pin">
    <div className="turn-top">
     <span className="mono">02 / THE ATELIER</span>
     <span className="mono">360° / MATERIAL STUDY</span>
    </div>
    <div className="turn-word" aria-hidden="true">
     ROSETTE.
    </div>
    <div className="turn-center">
     <img
      className="turn-fallback"
      src="/assets/boot-turn/00.webp"
      width="420"
      height="560"
      loading="lazy"
      decoding="async"
      alt="Black Rosette Boot in profile"
     />
     <canvas ref={canvas} width="560" height="560" aria-label="Scroll-controlled Rosette Boot turntable" role="img" />
     <div className="turn-angle mono" aria-hidden="true">
      <span data-turn-angle>000°</span>
      <span> / 360°</span>
     </div>
    </div>
    <div className="turn-bottom">
     <div className="turn-specs">
      {colors.map((color, i) => (
       <div key={color.name} className={'turn-spec' + (i === 0 ? ' is-current' : '')} aria-hidden={i !== 0}>
        <p className="mono">
         0{i + 1} / {color.spec}
        </p>
        <h2>{color.name}.</h2>
        <p>{color.desc}</p>
       </div>
      ))}
     </div>
     <div className="turn-controls">
      <div className="turn-options" role="group" aria-label="Concept colorways">
       {colors.map((color, i) => (
        <button type="button" className="turn-choice" key={color.name} aria-pressed={i === 0}>
         <i style={{ background: color.swatch }} />
         <span>{color.name}</span>
        </button>
       ))}
      </div>
      <p className="mono turn-note">Atelier material studies · Drop 01 issues in Black Lambskin</p>
      <div className="turn-progress" aria-hidden="true">
       <i data-turn-progress />
      </div>
      <span className="turn-hint mono">SCROLL TO ROTATE ↓</span>
     </div>
    </div>
   </div>
  </section>
 );
}
