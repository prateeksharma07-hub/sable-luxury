// Batched native scroll choreography: zero forced reflow, header progress hairline,
// lazy H.264-first ambient loops, and full reduced-motion support.
export function mountScroll(root: HTMLElement) {
 const media = window.matchMedia('(prefers-reduced-motion: reduce)');
 let raf = 0;
 let observer: IntersectionObserver | undefined;
 const clamp = (x: number) => Math.max(0, Math.min(1, x));
 const q = (s: string) => root.querySelector<HTMLElement>(s);

 let story = q('.story-chapter');
 let marquee = q('.rarity-marquee');
 let count = q('[data-count]');
 let footer = q('.final-mask');
 let navBar = document.querySelector<HTMLElement>('.site-nav');
 let navProg = document.querySelector<HTMLElement>('[data-nav-progress]');
 let words: HTMLElement[] = [];
 let loops: HTMLVideoElement[] = [];
 let wipe: HTMLElement[] = [];
 let lines: HTMLElement[] = [];

 const observeLoops = () => {
  if (!observer) return;
  loops.forEach(v => observer!.observe(v));
 };

 const lastWordOp: string[] = [];
 let lastMarquee = '';
 let lastCount = '';
 let lastFooterMask = '';
 let lastNavProg = '';
 let lastScrolled = false;
 const lastWipe: Array<{ w: string; d: string }> = [];
 const lastLineScale: string[] = [];

 const refreshNodes = () => {
  story = q('.story-chapter');
  marquee = q('.rarity-marquee');
  count = q('[data-count]');
  footer = q('.final-mask');
  navBar = document.querySelector<HTMLElement>('.site-nav');
  navProg = document.querySelector<HTMLElement>('[data-nav-progress]');
  words = Array.from(root.querySelectorAll<HTMLElement>('.story-word'));
  loops = Array.from(root.querySelectorAll<HTMLVideoElement>('[data-loop]'));
  wipe = Array.from(root.querySelectorAll<HTMLElement>('.look figure'));
  lines = Array.from(root.querySelectorAll<HTMLElement>('.chapter-line'));
  observeLoops();
 };

 function frame() {
  raf = 0;
  const vh = window.innerHeight || 1;
  const sy = window.scrollY;
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);

  // Header solid backdrop + progress hairline always stay synced (even in reduced motion).
  const isScrolled = sy > 48;
  if (navBar && lastScrolled !== isScrolled) {
   lastScrolled = isScrolled;
   navBar.dataset.scrolled = isScrolled ? 'true' : 'false';
  }
  if (navProg) {
   const p = clamp(sy / maxScroll).toFixed(4);
   if (lastNavProg !== p) {
    lastNavProg = p;
    navProg.style.transform = `scaleX(${p})`;
   }
  }

  if (media.matches) return;

  // PASS 1: Batch all layout reads before any style mutation.
  const storyRect = story ? story.getBoundingClientRect() : null;
  const marqueeRect = marquee ? marquee.getBoundingClientRect() : null;
  const countRect = count ? count.getBoundingClientRect() : null;
  const footerRect = footer ? footer.getBoundingClientRect() : null;
  const wipeRects = wipe.map(e => e.getBoundingClientRect());
  const lineRects = lines.map(e => e.getBoundingClientRect());

  // PASS 2: Apply writes only for near-viewport elements when values changed.
  if (storyRect && storyRect.bottom > -120 && storyRect.top < vh + 120) {
   const p = clamp((vh * 0.85 - storyRect.top) / Math.max(1, storyRect.height + vh * 0.15));
   for (let i = 0; i < words.length; i++) {
    const val = (0.28 + 0.72 * clamp(p * (words.length + 5) - i * 0.95)).toFixed(3);
    if (lastWordOp[i] !== val) {
     lastWordOp[i] = val;
     words[i].style.opacity = val;
    }
   }
  }
  if (marquee && marqueeRect && marqueeRect.bottom > -150 && marqueeRect.top < vh + 150) {
   const tx = (-clamp((vh - marqueeRect.top) / (vh + marqueeRect.height)) * 28).toFixed(2) + '%';
   if (lastMarquee !== tx) {
    lastMarquee = tx;
    marquee.style.transform = 'translate3d(' + tx + ',0,0)';
   }
  }
  if (count && countRect && countRect.bottom > -100 && countRect.top < vh + 100) {
   const nextCount = String(Math.max(1, Math.round(clamp((vh - countRect.top) / (0.65 * vh)) * 10)));
   if (lastCount !== nextCount) {
    lastCount = nextCount;
    count.textContent = nextCount;
   }
  }
  for (let i = 0; i < wipe.length; i++) {
   const r = wipeRects[i];
   if (r.bottom < -150 || r.top > vh + 150) continue;
   const p = clamp((vh - r.top) / (vh * 0.45));
   const w = ((1 - p) * 10).toFixed(2) + '%';
   const d = ((0.5 - p) * (i % 2 ? 12 : 6)).toFixed(1) + 'px';
   const prev = lastWipe[i];
   if (!prev || prev.w !== w || prev.d !== d) {
    lastWipe[i] = { w, d };
    wipe[i].style.setProperty('--wipe', w);
    wipe[i].style.setProperty('--drift', d);
   }
  }
  for (let i = 0; i < lines.length; i++) {
   const r = lineRects[i];
   if (r.bottom < -100 || r.top > vh + 100) continue;
   const s = clamp((vh - r.top) / (vh * 0.42)).toFixed(3);
   if (lastLineScale[i] !== s) {
    lastLineScale[i] = s;
    lines[i].style.transform = 'scaleX(' + s + ')';
   }
  }
  if (footer && footerRect && footerRect.bottom > -150 && footerRect.top < vh + 150) {
   const mask = ((1 - clamp((vh - footerRect.top) / (vh * 0.48))) * 100).toFixed(1) + '%';
   if (lastFooterMask !== mask) {
    lastFooterMask = mask;
    footer.style.setProperty('--mask', mask);
   }
  }
 }

 function schedule() {
  if (!raf) raf = requestAnimationFrame(frame);
 }

 const pickLoopSrc = (v: HTMLVideoElement) => {
  const mp4 = v.dataset.loop || '';
  if (mp4 && v.canPlayType('video/mp4; codecs="avc1.42E01E"')) return mp4;
  const webm = v.dataset.loopWebm;
  if (webm && v.canPlayType('video/webm; codecs="vp9"')) return webm;
  return mp4 || webm || '';
 };

 function configure() {
  root.classList.toggle('scroll-motion', !media.matches);
  observer?.disconnect();
  if (media.matches) {
   if (count) count.textContent = '10';
   words.forEach(w => {
    w.style.opacity = '1';
   });
   loops.forEach(v => v.pause());
   schedule();
   return;
  }
  observer = new IntersectionObserver(
   entries =>
    entries.forEach(e => {
     const v = e.target as HTMLVideoElement;
     if (e.isIntersecting) {
      if (!v.src) {
       const src = pickLoopSrc(v);
       if (src) {
        v.src = src;
        v.load();
       }
      }
      if (!v.hasAttribute('data-scrub')) v.play().catch(() => {});
     } else {
      v.pause();
     }
    }),
   { rootMargin: '160px' }
  );
  observeLoops();
  schedule();
 }

 refreshNodes();
 const mo = new MutationObserver(() => {
  refreshNodes();
  schedule();
 });
 mo.observe(root, { childList: true, subtree: true });

 window.addEventListener('scroll', schedule, { passive: true });
 window.addEventListener('resize', schedule, { passive: true });
 media.addEventListener('change', configure);
 configure();

 return () => {
  mo.disconnect();
  window.removeEventListener('scroll', schedule);
  window.removeEventListener('resize', schedule);
  media.removeEventListener('change', configure);
  observer?.disconnect();
  cancelAnimationFrame(raf);
  loops.forEach(v => v.pause());
 };
}
