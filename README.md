# SABLE — Drop 01: The Rosette Boot

A cinematic, scroll-choreographed luxury footwear concept storefront for **SABLE** (*Drop 01 · 300 Pairs*). Built around a single silhouette—matte black lambskin embossed with tonal panther rosettes on a sculpted rubber sole.

---

## Experience Highlights

- **Hero Campaign Film & Audio Envelope (`src/sable-hero.ts`):** Minimal emerald preloader (`SABLE.`) that clears as soon as the hero still decodes, silent background film preloading, tap-gated audio playback (`Wake him` / `Wake him again ↻`) with smooth fade-in/fade-out (HTMLMedia `.volume` on desktop/Android + Web Audio `GainNode` fallback for iOS Safari), `MUTE`/`UNMUTE` toggle, WebVTT + HUD captions (`He wakes`, `He walks it out`, `Look closer`), thin amber progress line, and a held final frame beneath a dark editorial scrim.
- **Scroll Transitions & 360° Atelier Turntable (`src/sable-hero-transition.ts`, `src/RosetteTurntable.tsx`):** GSAP `ScrollTrigger` + Lenis circular emerald `clip-path` wipe anchored to the hero button, pinned 36-frame sprite-atlas turntable with progressive frame loading, and three material studies (`Black Lambskin`, `Bone`, `Amber Stitch`).
- **3-Colorway Product Stage & Rosette Particle Burst (`src/ProductSection.tsx`):** Scroll-scrubbed background morph (`#004332` emerald → `#090b0a` obsidian → `#eee9dd` bone), dynamic headline/price transitions, and a 36-particle Canvas2D rosette burst (`1s` ease-out fade) on every colorway shift.
- **Kinetic Showcase (`src/EditorialShowcase.tsx`):** Scroll-velocity circular orbit carousel with outlined `Anton` background typography, followed by a counter-scrolling hanging contact-line string with catenary physics and mobile touch swipe support.
- **Interactive Storefront (`src/StoreOverlay.tsx`):** EU `36–46` size selector with an interactive `EU / US / UK / CM` Size Guide modal, `1–10` quantity stepper, slide-in bag drawer persisted in `localStorage`, and a validated concept checkout flow with order confirmation.
- **Accessibility & Performance:** Skip link, high-contrast `:focus-visible` outlines, `>= 44×44px` mobile tap targets at `390px`, full `prefers-reduced-motion` support (opens directly on the resting last frame with no pinning/scrubbing), AVIF + WebP `<picture>` delivery, compressed H.264 + VP9 WebM loops with poster images, and route/modal code splitting.

---

## Setup & Local Development

### Prerequisites
- **Node.js** 18+ and **npm**

### Install & Run
```bash
git clone <your-repo-url>
cd sable-luxury
npm install
npm run dev
```
Open the local URL printed by Vite (typically `http://localhost:5173/`).

### Production Build & Preview
```bash
npm run build     # Outputs minified static bundle to dist/
npm run preview   # Serves dist/ locally for verification
```

---

## How It Was Made

Designed and engineered as an end-to-end digital luxury flagship prototype combining generative media, motion choreography, and front-end engineering:

1. **Higgsfield (Generative Film, Stills & 360° Turntable):**
   - Generated the emerald-studio black panther campaign film (`film.mp4` / `film.webm`), atmospheric texture loops (`rosette`, `smoke`, `leather`, `light`), editorial lookbook photography, and the 36-angle 3-colorway turntable sprite atlases (`rosette360/00..35.webp`) with a unified `#004332` / `#090b0a` / `#d9ab55` palette.
2. **Codex / Antigravity (Architecture, Engineering & Optimization):**
   - Conducted a full design, motion, accessibility, and mobile audit, then built the modular React + TypeScript storefront (`ProductSection`, `EditorialShowcase`, `StoreOverlay`, `sable-hero`).
   - Engineered custom Canvas2D rosette particle physics, a hybrid iOS/Android audio fade controller, responsive `390px` touch gestures, `prefers-reduced-motion` fallbacks, and an AVIF/WebP/H.264/WebM media pipeline + Vite bundle splitting verified with mobile Lighthouse.
3. **GSAP + Lenis (Motion & Scroll Choreography):**
   - Powered the `ScrollTrigger`-scrubbed hero zoom, per-letter headline exit, circular emerald `clip-path` reveal, pinned 360° boot turntable, and 3-colorway product background/contrast morphing paired with Lenis smooth wheel scrolling.
4. **Render (Static Deployment):**
   - Built as a zero-backend static React/Vite application (`dist/`) ready for instant hosting on **Render** as a Static Site:
     - **Build Command:** `npm install && npm run build`
     - **Publish Directory:** `dist`
   - *(Also includes `vercel.json` for zero-config Vite deployment on Vercel.)*

---

*Note: Checkout and Drop 02 dispatch signup are local concept interactions (`localStorage`) with no live payment processor or mailing-list backend connected.*
