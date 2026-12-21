import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import './sable.css';
import { heroMarkup, mountHero } from './sable-hero';
import { scrollToSection, type LightboxPlate, type ProductColorway } from './sable-data';
import type { BagItem, OrderConfirmation } from './StoreOverlay';

const RosetteTurntable = lazy(() => import('./RosetteTurntable').then(m => ({ default: m.RosetteTurntable })));
const ProductSection = lazy(() => import('./ProductSection').then(m => ({ default: m.ProductSection })));
const CircularProductCarousel = lazy(() => import('./EditorialShowcase').then(m => ({ default: m.CircularProductCarousel })));
const HangingContactLine = lazy(() => import('./EditorialShowcase').then(m => ({ default: m.HangingContactLine })));
const SizeGuideModal = lazy(() => import('./StoreOverlay').then(m => ({ default: m.SizeGuideModal })));
const BagDrawer = lazy(() => import('./StoreOverlay').then(m => ({ default: m.BagDrawer })));
const CheckoutOverlay = lazy(() => import('./StoreOverlay').then(m => ({ default: m.CheckoutOverlay })));
const LightboxModal = lazy(() => import('./StoreOverlay').then(m => ({ default: m.LightboxModal })));

const walk = '/assets/walk.webp';
const portrait = '/assets/portrait.webp';
const hunt = '/assets/hunt.webp';

function normalizeBag(raw: unknown): BagItem[] {
 if (!Array.isArray(raw)) return [];
 const merged = new Map<string, BagItem>();
 for (const entry of raw) {
  if (typeof entry === 'string') {
   const id = 'black-lambskin:' + entry;
   const prev = merged.get(id);
   merged.set(id, { id, colorwayId: 'black-lambskin', colorwayName: 'Black Lambskin', size: entry, price: 890, qty: Math.min(10, (prev?.qty || 0) + 1), swatch: '#121715' });
  } else if (entry && typeof entry === 'object') {
   const e = entry as Partial<BagItem> & { colorway?: string };
   const size = String(e.size || '40');
   const colorwayName = String(e.colorwayName || e.colorway || 'Black Lambskin');
   const colorwayId = String(e.colorwayId || colorwayName.toLowerCase().replace(/\s+/g, '-'));
   const price = Number(e.price) || 890;
   const qty = Math.max(1, Math.min(10, Number(e.qty) || 1));
   const swatch = String(e.swatch || '#121715');
   const id = colorwayId + ':' + size;
   const prev = merged.get(id);
   merged.set(id, { id, colorwayId, colorwayName, size, price, qty: Math.min(10, (prev?.qty || 0) + qty), swatch });
  }
 }
 return Array.from(merged.values());
}

const SectionPlaceholder = ({ bg }: { bg: string }) => <div style={{ minHeight: '520px', background: bg }} aria-hidden="true" />;

function TiltPlate({
 className,
 plate,
 onInspect,
 children
}: {
 className?: string;
 plate: LightboxPlate;
 onInspect: (p: LightboxPlate) => void;
 children: React.ReactNode;
}) {
 const ref = useRef<HTMLElement>(null);

 const onMove = (e: React.PointerEvent<HTMLElement>) => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (e.pointerType !== 'mouse') return;
  const el = ref.current;
  if (!el) return;
  const r = el.getBoundingClientRect();
  const x = (e.clientX - r.left) / Math.max(1, r.width) - 0.5;
  const y = (e.clientY - r.top) / Math.max(1, r.height) - 0.5;
  el.style.transform = `perspective(900px) rotateX(${(-y * 7).toFixed(2)}deg) rotateY(${(x * 8).toFixed(2)}deg) translateZ(8px)`;
 };

 const onLeave = () => {
  if (ref.current) ref.current.style.transform = '';
 };

 return (
  <figure
   ref={ref}
   className={`tilt-plate${className ? ' ' + className : ''}`}
   role="button"
   tabIndex={0}
   aria-label={`Inspect ${plate.title}`}
   onPointerMove={onMove}
   onPointerLeave={onLeave}
   onClick={() => onInspect(plate)}
   onKeyDown={e => {
    if (e.key === 'Enter' || e.key === ' ') {
     e.preventDefault();
     onInspect(plate);
    }
   }}
  >
   {children}
  </figure>
 );
}

export default function Sable() {
 const hero = useRef<HTMLElement>(null);
 const page = useRef<HTMLElement>(null);

 // Single source of truth for selected colorway — shared between Atelier 3D & Product Configurator.
 // Scrolling NEVER overrides this selection.
 const [colorwayIndex, setColorwayIndex] = useState(0);
 const [bag, setBag] = useState<BagItem[]>([]);
 const [selectedSize, setSelectedSize] = useState('');
 const [bagOpen, setBagOpen] = useState(false);
 const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
 const [checkoutOpen, setCheckoutOpen] = useState(false);
 const [lightbox, setLightbox] = useState<LightboxPlate | null>(null);
 const [confirmation, setConfirmation] = useState<OrderConfirmation | null>(null);
 const [email, setEmail] = useState('');
 const [signed, setSigned] = useState(false);

 useEffect(() => {
  const heroEl = hero.current;
  const pageEl = page.current;
  if (!heroEl) return;
  const disposeFilm = mountHero(heroEl);

  let disposed = false;
  let disposeTransition = () => {};
  let disposeScroll = () => {};

  const bootMotion = () => {
   if (disposed) return;
   Promise.all([
    import('./sable-hero-transition'),
    import('./sable-hero-transition.css'),
    import('./sable-scroll')
   ])
    .then(([ht, , sc]) => {
     if (disposed) return;
     disposeTransition = ht.mountHeroTransition(heroEl);
     if (pageEl) disposeScroll = sc.mountScroll(pageEl);
    })
    .catch(() => {});
  };

  const ric = window as unknown as {
   requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
   cancelIdleCallback?: (id: number) => void;
  };
  let timer = 0;
  if (ric.requestIdleCallback) {
   timer = ric.requestIdleCallback(bootMotion, { timeout: 220 });
  } else {
   timer = window.setTimeout(bootMotion, 60);
  }

  return () => {
   disposed = true;
   if (ric.cancelIdleCallback) ric.cancelIdleCallback(timer);
   else window.clearTimeout(timer);
   disposeTransition();
   disposeScroll();
   disposeFilm();
  };
 }, []);

 useEffect(() => {
  try {
   const b = localStorage.getItem('sable-bag');
   if (b) setBag(normalizeBag(JSON.parse(b)));
   setSigned(!!localStorage.getItem('sable-drop02'));
  } catch {}
 }, []);

 useEffect(() => {
  const locked = bagOpen || sizeGuideOpen || checkoutOpen || Boolean(lightbox);
  if (!locked) return;
  const prev = document.documentElement.style.overflow;
  document.documentElement.style.overflow = 'hidden';
  return () => {
   document.documentElement.style.overflow = prev;
  };
 }, [bagOpen, sizeGuideOpen, checkoutOpen, lightbox]);

 function saveBag(next: BagItem[]) {
  setBag(next);
  try {
   localStorage.setItem('sable-bag', JSON.stringify(next));
  } catch {}
 }

 function add(size: string, colorway: ProductColorway, qty: number) {
  const id = colorway.id + ':' + size;
  const existing = bag.find(item => item.id === id);
  const next = existing
   ? bag.map(item => (item.id === id ? { ...item, qty: Math.min(10, item.qty + qty) } : item))
   : [...bag, { id, colorwayId: colorway.id, colorwayName: colorway.name, size, price: colorway.price, qty, swatch: colorway.swatch }];
  saveBag(next);
  setConfirmation(null);
  setBagOpen(true);
 }

 function updateQty(id: string, delta: number) {
  saveBag(bag.map(item => (item.id === id ? { ...item, qty: Math.max(1, Math.min(10, item.qty + delta)) } : item)));
 }

 function removeItem(id: string) {
  saveBag(bag.filter(item => item.id !== id));
 }

 const handleNavJump = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
  e.preventDefault();
  scrollToSection(id);
 };

 const bagCount = bag.reduce((sum, item) => sum + item.qty, 0);

 return (
  <main ref={page} id="main-content" className="sable">
   <a className="skip-link mono" href="#boot">
    Skip to Rosette Boot
   </a>

   {/* Persistent Refined Navigation */}
   <header className="site-nav" data-scrolled="false">
    <a className="brand" href="#top" onClick={e => handleNavJump(e, 'top')}>
     SABLE<span>.</span>
    </a>
    <nav className="nav-links" aria-label="Primary sections">
     <a href="#origin" onClick={e => handleNavJump(e, 'origin')}>
      ORIGIN
     </a>
     <a href="#atelier" onClick={e => handleNavJump(e, 'atelier')}>
      360° STUDIO
     </a>
     <a href="#boot" onClick={e => handleNavJump(e, 'boot')}>
      THE BOOT
     </a>
     <a href="#lookbook" onClick={e => handleNavJump(e, 'lookbook')}>
      LOOKBOOK
     </a>
     <a href="#dispatch" onClick={e => handleNavJump(e, 'dispatch')}>
      DISPATCH
     </a>
    </nav>
    <button type="button" className="nav-bag-btn" onClick={() => setBagOpen(true)} aria-label={`Open shopping bag, ${bagCount} items`}>
     <span>BAG</span>
     <span className="nav-bag-count">{bagCount}</span>
    </button>
    <span className="nav-progress" data-nav-progress aria-hidden="true" />
   </header>

   {/* 00 / CAMPAIGN FILM HERO */}
   <section ref={hero} id="top" className="hero" data-phase="idle" data-resting="idle" aria-label="SABLE campaign film">
    <div className="hero-stage" dangerouslySetInnerHTML={{ __html: heroMarkup }} />
   </section>

   {/* 01 / THE ORIGIN & HOUSE MANIFESTO */}
   <section id="origin" className="story-chapter" aria-label="Origin and brand story">
    <i className="chapter-line" aria-hidden="true" />
    <div className="story-pattern" aria-hidden="true">
     <video data-loop="/assets/rosette.mp4" data-loop-webm="/assets/rosette.webm" poster="/assets/rosette-poster.webp" muted playsInline loop preload="none" />
    </div>
    <div className="origin-shell">
     <div className="origin-grid">
      <div className="origin-copy">
       <p className="mono gold">01 / THE ORIGIN</p>
       <h2>
        THE ART
        <br />
        OF INSTINCT.
       </h2>
       <p className="story-text">
        {'A black panther holds its markings beneath the surface. SABLE translates that restraint into embossed lambskin—quiet in shadow, distinct in direct light.'.split(' ').map((word, i) => (
         <span className="story-word" key={i}>
          {word}{' '}
         </span>
        ))}
       </p>
       <p className="editorial-caption">Study I — Tonal relief in obsidian leather.</p>
      </div>
      <div className="origin-visual-wrap">
       <TiltPlate
        className="origin-plate"
        plate={{
         src: hunt,
         avif: '/assets/hunt.avif',
         title: 'THE HUNT',
         code: 'STUDY I / CAMPAIGN PLATE',
         alt: 'Black panther stalking beside the embossed black Rosette Boot in emerald light'
        }}
        onInspect={setLightbox}
       >
        <picture style={{ display: 'contents' }}>
         <source type="image/avif" srcSet="/assets/hunt.avif" />
         <img src={hunt} width="1280" height="720" loading="lazy" decoding="async" alt="Black panther stalking beside the Rosette Boot in emerald studio light" />
        </picture>
        <figcaption className="mono">
         <span>01 / INSTINCT IN MOTION</span>
         <span>INSPECT ↗</span>
        </figcaption>
       </TiltPlate>
      </div>
     </div>

     <div className="house-story">
      <div className="house-lead">
       <p className="mono gold">01B / THE HOUSE</p>
       <h3>
        ONE SILHOUETTE.
        <br />
        THREE HUNDRED PAIRS.
       </h3>
      </div>
      <div className="house-body">
       <p>
        SABLE rejects seasonal excess in favor of singular discipline. Each drop examines a single form, cut from full-grain Italian hides and pressed with custom rosette dies that catch light only in movement.
       </p>
       <p>
        Every pair of the Rosette Boot is individually numbered, lasted in small batches, and never restocked once the edition closes.
       </p>
      </div>
      <div className="house-ledger" aria-label="Edition specifications">
       <div>
        <strong>300</strong>
        <span className="mono">NUMBERED PAIRS</span>
       </div>
       <div>
        <strong>03</strong>
        <span className="mono">MATERIAL FINISHES</span>
       </div>
       <div>
        <strong>IT</strong>
        <span className="mono">FULL-GRAIN LAMBSKIN</span>
       </div>
      </div>
     </div>
    </div>
   </section>

   <div className="motion-transition" aria-hidden="true">
    <video data-loop="/assets/smoke.mp4" data-loop-webm="/assets/smoke.webm" poster="/assets/smoke-poster.webp" muted playsInline loop preload="none" />
    <i className="chapter-line" />
   </div>

   {/* 02 / INTERACTIVE 3D ATELIER SHOWROOM */}
   <Suspense fallback={<SectionPlaceholder bg="#004332" />}>
    <RosetteTurntable colorwayIndex={colorwayIndex} onSelectColorway={setColorwayIndex} />
   </Suspense>

   <div className="motion-transition" aria-hidden="true">
    <video data-loop="/assets/leather.mp4" data-loop-webm="/assets/leather.webm" poster="/assets/leather-poster.webp" muted playsInline loop preload="none" />
    <i className="chapter-line" />
   </div>

   {/* 03 / SPATIAL PRODUCT CONFIGURATOR (ZERO SCROLL OVERRIDE, ZERO CLIPPING) */}
   <Suspense fallback={<SectionPlaceholder bg="#004332" />}>
    <ProductSection
     colorwayIndex={colorwayIndex}
     onSelectColorway={setColorwayIndex}
     size={selectedSize}
     onSelectSize={setSelectedSize}
     onOpenSizeGuide={() => setSizeGuideOpen(true)}
     onAddToBag={add}
    />
   </Suspense>

   {/* 03B & 03C / TRUE 3D CYLINDRICAL GALLERY & CONTACT LINE */}
   <Suspense fallback={<div style={{ minHeight: '600px', background: '#090b0a' }} aria-hidden="true" />}>
    <CircularProductCarousel onInspect={setLightbox} />
    <HangingContactLine onInspect={setLightbox} />
   </Suspense>

   {/* 04 / MELANISM */}
   <section className="melanism">
    <i className="chapter-line" aria-hidden="true" />
    <div>
     <p className="mono">04 / MELANISM</p>
     <strong>
      1 IN <span data-count>10</span>.
     </strong>
    </div>
    <div>
     <h3>
      BLACK IS A DISCIPLINE,
      <br />
      NOT AN ABSENCE.
     </h3>
     <p>
      Melanism deepens the coat without erasing its pattern. Light reveals the rosette only at an angle—never loud, always present.
     </p>
    </div>
    <div className="rarity-strip" aria-hidden="true">
     <div className="rarity-marquee">BORN BLACK. &nbsp; BORN BLACK. &nbsp; BORN BLACK. &nbsp; BORN BLACK.</div>
    </div>
   </section>

   {/* 05 / LOOK 01 EDITORIAL SPREAD */}
   <section className="look">
    <i className="chapter-line" aria-hidden="true" />
    <div className="look-heading">
     <p className="mono">05 / LOOK 01</p>
     <h2>IN MOTION.</h2>
     <p className="mono">AUTUMN · EDITION 01</p>
    </div>
    <div className="look-grid">
     <TiltPlate
      plate={{
       src: portrait,
       avif: '/assets/portrait.avif',
       title: '01 / STILLNESS',
       code: 'LOOK 01 · EDITORIAL PLATE',
       alt: 'Seated model wearing the Rosette Boot'
      }}
      onInspect={setLightbox}
     >
      <picture style={{ display: 'contents' }}>
       <source type="image/avif" srcSet="/assets/portrait-480.avif 480w, /assets/portrait.avif 880w" sizes="(max-width:700px) 90vw, 45vw" />
       <img src={portrait} srcSet="/assets/portrait-480.webp 480w, /assets/portrait.webp 880w" sizes="(max-width:700px) 90vw, 45vw" width="880" height="1168" loading="lazy" decoding="async" alt="Seated model wearing the Rosette Boot" />
      </picture>
      <figcaption>
       <span>01 / STILLNESS</span>
       <span className="mono">INSPECT ↗</span>
      </figcaption>
     </TiltPlate>
     <TiltPlate
      plate={{
       src: walk,
       avif: '/assets/walk.avif',
       title: '02 / DEPARTURE',
       code: 'LOOK 01 · EDITORIAL PLATE',
       alt: 'Model walking away wearing the Rosette Boot'
      }}
      onInspect={setLightbox}
     >
      <picture style={{ display: 'contents' }}>
       <source type="image/avif" srcSet="/assets/walk-480.avif 480w, /assets/walk.avif 880w" sizes="(max-width:700px) 90vw, 45vw" />
       <img src={walk} srcSet="/assets/walk-480.webp 480w, /assets/walk.webp 880w" sizes="(max-width:700px) 90vw, 45vw" width="880" height="1168" loading="lazy" decoding="async" alt="Model walking away wearing the Rosette Boot" />
      </picture>
      <figcaption>
       <span>02 / DEPARTURE</span>
       <span className="mono">INSPECT ↗</span>
      </figcaption>
     </TiltPlate>
    </div>
   </section>

   <div className="motion-transition" aria-hidden="true">
    <video data-loop="/assets/light.mp4" data-loop-webm="/assets/light.webm" poster="/assets/light-poster.webp" muted playsInline loop preload="none" />
    <i className="chapter-line" />
   </div>

   {/* 06 / PRIVATE DISPATCH FOOTER */}
   <footer id="dispatch">
    <i className="chapter-line" aria-hidden="true" />
    <div className="final-mask">
     <h2>LIMITED TO 300.</h2>
    </div>
    <div className="footer-grid">
     <div>
      <p className="mono gold">06 / PRIVATE DISPATCH</p>
      <h2 className="footer-sub">
       DROP 02.
       <br />
       ON NOTICE.
      </h2>
      <form
       onSubmit={e => {
        e.preventDefault();
        try {
         localStorage.setItem('sable-drop02', email);
         setSigned(true);
        } catch {}
       }}
      >
       <label htmlFor="email">Receive private release access.</label>
       <div>
        <input id="email" type="email" required placeholder="Your email address" value={email} onChange={e => setEmail(e.target.value)} />
        <button type="submit">JOIN ↗</button>
       </div>
       {signed && <p role="status" className="dispatch-status">Registered locally on this device.</p>}
      </form>
     </div>
     <div className="footer-links mono" aria-label="Footer navigation">
      <a href="#origin" onClick={e => handleNavJump(e, 'origin')}>01 / ORIGIN</a>
      <a href="#atelier" onClick={e => handleNavJump(e, 'atelier')}>02 / 360° STUDIO</a>
      <a href="#boot" onClick={e => handleNavJump(e, 'boot')}>03 / THE ROSETTE BOOT</a>
      <a href="#lookbook" onClick={e => handleNavJump(e, 'lookbook')}>03B / LOOKBOOK</a>
      <button type="button" onClick={() => setSizeGuideOpen(true)}>SIZE GUIDE ↗</button>
      <button type="button" onClick={() => setBagOpen(true)}>OPEN BAG ({bagCount})</button>
     </div>
    </div>
    <div className="foot-bottom">
     <a className="brand" href="#top" onClick={e => handleNavJump(e, 'top')}>
      SABLE<span>.</span>
     </a>
     <span className="mono">© SABLE / EDITION 01</span>
    </div>
   </footer>

   {sizeGuideOpen && (
    <Suspense fallback={null}>
     <SizeGuideModal open={sizeGuideOpen} currentSize={selectedSize} onSelectSize={setSelectedSize} onClose={() => setSizeGuideOpen(false)} />
    </Suspense>
   )}
   {bagOpen && (
    <Suspense fallback={null}>
     <BagDrawer
      open={bagOpen}
      bag={bag}
      onUpdateQty={updateQty}
      onRemove={removeItem}
      onCheckout={() => {
       setBagOpen(false);
       setConfirmation(null);
       setCheckoutOpen(true);
      }}
      onClose={() => setBagOpen(false)}
     />
    </Suspense>
   )}
   {checkoutOpen && (
    <Suspense fallback={null}>
     <CheckoutOverlay
      open={checkoutOpen}
      bag={bag}
      confirmation={confirmation}
      onCompleteOrder={order => {
       setConfirmation(order);
       saveBag([]);
      }}
      onBackToBag={() => {
       setCheckoutOpen(false);
       setBagOpen(true);
      }}
      onClose={() => {
       setCheckoutOpen(false);
       setConfirmation(null);
      }}
     />
    </Suspense>
   )}
   {lightbox && (
    <Suspense fallback={null}>
     <LightboxModal plate={lightbox} onClose={() => setLightbox(null)} />
    </Suspense>
   )}
  </main>
 );
}
