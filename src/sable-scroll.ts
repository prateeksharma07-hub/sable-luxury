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

 function progress(el: HTMLElement) {
  const r = el.getBoundingClientRect();
  return clamp(-r.top / Math.max(1, r.height - innerHeight));
 }

 function frame() {
  raf = 0;
  if (media.matches) return;
  if (story) {
   const p = progress(story);
   words.forEach((w, i) => (w.style.opacity = String(0.24 + 0.76 * clamp(p * (words.length + 3) - i * 0.9))));
  }
  if (marquee) {
   const r = marquee.getBoundingClientRect();
   marquee.style.transform = 'translateX(' + -clamp((innerHeight - r.top) / (innerHeight + r.height)) * 27 + '%)';
  }
  if (count) {
   const r = count.getBoundingClientRect();
   count.textContent = String(Math.max(1, Math.round(clamp((innerHeight - r.top) / (0.65 * innerHeight)) * 10)));
  }
  wipe.forEach((e, i) => {
   const r = e.getBoundingClientRect(),
    p = clamp((innerHeight - r.top) / (innerHeight * 0.4));
   e.style.setProperty('--wipe', String((1 - p) * 12) + '%');
   e.style.setProperty('--drift', String((0.5 - p) * (i % 2 ? 12 : 6)) + 'px');
  });
  lines.forEach(e => {
   const r = e.getBoundingClientRect();
   e.style.transform = 'scaleX(' + clamp((innerHeight - r.top) / (innerHeight * 0.4)) + ')';
  });
  if (footer) {
   const r = footer.getBoundingClientRect();
   footer.style.setProperty('--mask', String((1 - clamp((innerHeight - r.top) / (innerHeight * 0.45))) * 100) + '%');
  }
 }

 function schedule() {
  if (!media.matches && !raf) raf = requestAnimationFrame(frame);
 }

 const pickLoopSrc = (v: HTMLVideoElement) => {
  const webm = v.dataset.loopWebm;
  if (webm && v.canPlayType('video/webm; codecs="vp9"')) return webm;
  return v.dataset.loop || '';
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
