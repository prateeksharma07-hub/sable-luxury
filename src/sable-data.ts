export interface ProductColorway {
 id: 'black-lambskin' | 'bone' | 'amber-stitch';
 name: string;
 shortName: string;
 refCode: string;
 headlineTop: string;
 headlineBottom: string;
 price: number;
 specLabel: string;
 desc: string;
 atelierNote: string;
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
 theme: 'emerald' | 'bone' | 'light';
}

export const PRODUCT_COLORWAYS: ProductColorway[] = [
 {
  id: 'black-lambskin',
  name: 'Black Lambskin',
  shortName: 'Black',
  refCode: 'SABLE / RB–001',
  headlineTop: 'THE ROSETTE',
  headlineBottom: 'BOOT.',
  price: 890,
  specLabel: 'Lambskin',
  desc: 'Full-grain black lambskin pressed with tonal rosettes on a sculpted rubber sole.',
  atelierNote: 'Tonal rosettes pressed directly into full-grain black lambskin.',
  bg: '#004332',
  fg: '#eee9dd',
  muted: 'rgba(238,233,221,0.78)',
  border: 'rgba(238,233,221,0.26)',
  accent: '#d9ab55',
  btnBg: '#eee9dd',
  btnFg: '#090b0a',
  shotBg: 'rgba(0,0,0,0.24)',
  errorColor: '#ffb08a',
  swatch: '#121715',
  panelIndex: 0,
  theme: 'emerald'
 },
 {
  id: 'bone',
  name: 'Bone',
  shortName: 'Bone',
  refCode: 'SABLE / RB–002',
  headlineTop: 'ROSETTE',
  headlineBottom: 'IN BONE.',
  price: 940,
  specLabel: 'Bone Study',
  desc: 'Unbleached matte calfskin with pressed rosettes, anchored on a dark vulcanized sole.',
  atelierNote: 'Unbleached chalk calfskin grounded by a matte obsidian lug sole.',
  bg: '#090b0a',
  fg: '#eee9dd',
  muted: 'rgba(238,233,221,0.78)',
  border: 'rgba(238,233,221,0.25)',
  accent: '#d9ab55',
  btnBg: '#eee9dd',
  btnFg: '#090b0a',
  shotBg: 'rgba(255,255,255,0.04)',
  errorColor: '#ffb08a',
  swatch: '#eee9dd',
  panelIndex: 1,
  theme: 'bone'
 },
 {
  id: 'amber-stitch',
  name: 'Amber Stitch',
  shortName: 'Amber',
  refCode: 'SABLE / RB–003',
  headlineTop: 'AMBER',
  headlineBottom: 'STITCH.',
  price: 980,
  specLabel: 'Amber Welt',
  desc: 'Obsidian lambskin framed with waxed amber storm-welt stitching along the sole.',
  atelierNote: 'Hand-waxed amber welt stitching tracing the sculptural sole edge.',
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
  panelIndex: 2,
  theme: 'light'
 }
];

export const EU_SIZES = ['36', '37', '38', '39', '40', '41', '42', '43', '44', '45', '46'];

export const BLACK_GALLERY = [
 { id: 'side', src: '/assets/side.webp', small: '/assets/side-480.webp', thumb: '/assets/side-thumb.webp', label: '01 / Profile', shortLabel: 'Profile', width: 880, height: 1168 },
 { id: 'heel', src: '/assets/heel.webp', small: '/assets/heel-480.webp', thumb: '/assets/heel-thumb.webp', label: '02 / Heel', shortLabel: 'Heel', width: 880, height: 1168 },
 { id: 'pair', src: '/assets/pair.webp', small: '/assets/pair-480.webp', thumb: '/assets/pair-thumb.webp', label: '03 / The pair', shortLabel: 'Pair', width: 880, height: 1168 },
 { id: 'macro', src: '/assets/macro.webp', small: '/assets/macro-480.webp', thumb: '/assets/macro-thumb.webp', label: '04 / Rosette detail', shortLabel: 'Detail', width: 880, height: 1168 }
] as const;

export const TURNTABLE_VIEWS = [
 { frame: 3, padded: '03', label: '01 / 3-Quarter', shortLabel: '3/4' },
 { frame: 9, padded: '09', label: '02 / Profile', shortLabel: 'Profile' },
 { frame: 18, padded: '18', label: '03 / Heel', shortLabel: 'Heel' },
 { frame: 32, padded: '32', label: '04 / Front', shortLabel: 'Front' }
] as const;

export interface LightboxPlate {
 src: string;
 avif?: string;
 title: string;
 code: string;
 alt: string;
}

// Shared off-main-thread sprite atlas cache for all 36 transparent 360° angles.
// Each atlas image is 1680x560 (3 panels of 560x560: Black, Bone, Amber Stitch).
export const TOTAL_ATLAS_FRAMES = 36;
export type AtlasSource = ImageBitmap | HTMLImageElement;

const atlasBitmapCache = new Map<number, AtlasSource>();
const atlasPromiseCache = new Map<number, Promise<AtlasSource>>();

export function atlasUrl(frame: number): string {
 const idx = ((Math.round(frame) % TOTAL_ATLAS_FRAMES) + TOTAL_ATLAS_FRAMES) % TOTAL_ATLAS_FRAMES;
 return `/assets/rosette360/${String(idx).padStart(2, '0')}.webp`;
}

export function getCachedAtlas(frame: number): AtlasSource | undefined {
 const idx = ((Math.round(frame) % TOTAL_ATLAS_FRAMES) + TOTAL_ATLAS_FRAMES) % TOTAL_ATLAS_FRAMES;
 return atlasBitmapCache.get(idx);
}

export function findNearestLoadedAtlas(frame: number): { index: number; source: AtlasSource } | null {
 const target = ((Math.round(frame) % TOTAL_ATLAS_FRAMES) + TOTAL_ATLAS_FRAMES) % TOTAL_ATLAS_FRAMES;
 const exact = atlasBitmapCache.get(target);
 if (exact) return { index: target, source: exact };
 for (let dist = 1; dist <= TOTAL_ATLAS_FRAMES / 2; dist++) {
  const fwd = (target + dist) % TOTAL_ATLAS_FRAMES;
  const fSrc = atlasBitmapCache.get(fwd);
  if (fSrc) return { index: fwd, source: fSrc };
  const bwd = (target - dist + TOTAL_ATLAS_FRAMES) % TOTAL_ATLAS_FRAMES;
  const bSrc = atlasBitmapCache.get(bwd);
  if (bSrc) return { index: bwd, source: bSrc };
 }
 return null;
}

export function loadAtlasFrame(frame: number): Promise<AtlasSource> {
 const idx = ((Math.round(frame) % TOTAL_ATLAS_FRAMES) + TOTAL_ATLAS_FRAMES) % TOTAL_ATLAS_FRAMES;
 const cached = atlasBitmapCache.get(idx);
 if (cached) return Promise.resolve(cached);
 const pending = atlasPromiseCache.get(idx);
 if (pending) return pending;

 const url = atlasUrl(idx);
 const fallbackImg = () =>
  new Promise<HTMLImageElement>((resolve, reject) => {
   const im = new Image();
   im.decoding = 'async';
   im.onload = () => {
    atlasBitmapCache.set(idx, im);
    resolve(im);
   };
   im.onerror = err => {
    atlasPromiseCache.delete(idx);
    reject(err);
   };
   im.src = url;
  });

 let p: Promise<AtlasSource>;
 if (typeof createImageBitmap === 'function' && typeof fetch === 'function') {
  p = fetch(url)
   .then(r => {
    if (!r.ok) throw new Error('Atlas fetch failed');
    return r.blob();
   })
   .then(b => createImageBitmap(b))
   .then(bmp => {
    atlasBitmapCache.set(idx, bmp);
    return bmp;
   })
   .catch(() => fallbackImg());
 } else {
  p = fallbackImg();
 }

 atlasPromiseCache.set(idx, p);
 return p;
}

export function getAtlasProgress(): number {
 return atlasBitmapCache.size / TOTAL_ATLAS_FRAMES;
}

// Smooth navigation helper that respects Lenis when active and reduced-motion preferences.
export function scrollToSection(idOrY: string | number) {
 const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 let top = 0;
 if (typeof idOrY === 'number') {
  top = idOrY;
 } else {
  const target = document.getElementById(idOrY);
  if (!target) return;
  const navH = document.querySelector<HTMLElement>('.site-nav')?.offsetHeight || 64;
  top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - navH);
 }
 if (reduced) {
  window.scrollTo({ top, behavior: 'auto' });
  return;
 }
 window.dispatchEvent(new CustomEvent('sable:scrollto', { detail: top }));
}
