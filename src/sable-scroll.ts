// Native scroll choreography, with lazy video loading and support for async Suspense mounts.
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
 const lastWipe: Array<{ w: string; d: string }> = [];
 const lastLineScale: string[] = [];

 const refreshNodes = () => {
  story = q('.story-chapter');
  marquee = q('.rarity-marquee');
  count = q('[data-count]');
  footer = q('.final-mask');
  words = Array.from(root.querySelectorAll<HTMLElement>('.story-word'));
  loops = Array.from(root.querySelectorAll<HTMLVideoElement>('[data-loop]'));
  wipe = Array.from(root.querySelectorAll<HTMLElement>('.look figure,.main-shot'));
  lines = Array.from(root.querySelectorAll<HTMLElement>('.chapter-line'));
  observeLoops();
 };

 function frame() {
  raf = 0;
  if (media.matches) return;
  const vh = window.innerHeight || 1;

  // PASS 1: Batch all layout reads before any style/DOM mutation (zero forced reflow).
  const storyRect = story ? story.getBoundingClientRect() : null;
  const marqueeRect = marquee ? marquee.getBoundingClientRect() : null;
  const countRect = count ? count.getBoundingClientRect() : null;
  const footerRect = footer ? footer.getBoundingClientRect() : null;
  const wipeRects = wipe.map(e => e.getBoundingClientRect());
  const lineRects = lines.map(e => e.getBoundingClientRect());

  // PASS 2: Apply writes only for near-viewport elements when values changed.
  if (storyRect && storyRect.bottom > -150 && storyRect.top < vh + 150) {
   const p = clamp(-storyRect.top / Math.max(1, storyRect.height - vh));
   for (let i = 0; i < words.length; i++) {
    const val = (0.24 + 0.76 * clamp(p * (words.length + 3) - i * 0.9)).toFixed(3);
    if (lastWordOp[i] !== val) {
     lastWordOp[i] = val;
     words[i].style.opacity = val;
    }
   }
  }
  if (marquee && marqueeRect && marqueeRect.bottom > -150 && marqueeRect.top < vh + 150) {
   const tx = (-clamp((vh - marqueeRect.top) / (vh + marqueeRect.height)) * 27).toFixed(2) + '%';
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
   const p = clamp((vh - r.top) / (vh * 0.4));
   const w = ((1 - p) * 12).toFixed(2) + '%';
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
   const s = clamp((vh - r.top) / (vh * 0.4)).toFixed(3);
   if (lastLineScale[i] !== s) {
    lastLineScale[i] = s;
    lines[i].style.transform = 'scaleX(' + s + ')';
   }
  }
  if (footer && footerRect && footerRect.bottom > -150 && footerRect.top < vh + 150) {
   const mask = ((1 - clamp((vh - footerRect.top) / (vh * 0.45))) * 100).toFixed(1) + '%';
   if (lastFooterMask !== mask) {
    lastFooterMask = mask;
    footer.style.setProperty('--mask', mask);
   }
  }
 }

 function schedule() {
  if (!media.matches && !raf) raf = requestAnimationFrame(frame);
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
   loops.forEach(v => v.pause());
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
   { rootMargin: '150px' }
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
 window.addEventListener('resize', schedule);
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
