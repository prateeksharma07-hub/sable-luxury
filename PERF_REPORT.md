# SABLE Performance & Smoothness Audit (`perf-fix`)

## Step 1: Baseline Measurements (Before Fixes)

Measured on the unmodified production build (`npm run build` → `vite preview` at `http://127.0.0.1:4173/`) via headless Chrome (`1440×900` desktop, `390×844` mobile with **4× CPU throttling** via CDP `Emulation.setCPUThrottlingRate`, and Lighthouse Mobile CLI).

### Baseline Metrics Table

| Metric | Desktop `1440×900` (1× CPU) | Mobile `390×844` (4× CPU) | Target |
|---|---:|---:|---:|
| **Scroll Avg FPS** | **53.7 FPS** | **35.6 FPS** | 55–60 / 45+ FPS |
| **Scroll 95th-pct Low FPS** | 30.0 FPS | 12.0 FPS | — |
| **Dropped Frames (>33.4 ms / >50 ms)** | 5 / 0 (of 318) | **44 / 31** (of 322) | Minimize |
| **Max Frame Delta** | 50.0 ms | **283.3 ms** | < 33 ms |
| **Long Tasks (>50 ms)** | 2 (`109 ms`) | **37 (`3,090 ms`)** | 0–2 |
| **Layout Shifts (CLS during scroll)** | **6.6696** | **3.7615** | ~0 |
| **JS Heap Used / Total** | 4.43 MB / 8.67 MB | 4.44 MB / 7.17 MB | Low & stable |
| **Transfer Size (JS / CSS / Img / Video)** | 142.1 / 13.1 / 1824.9 / 1609.0 KB | 142.1 / 13.1 / 1785.4 / 1609.0 KB | Minimal |
| **Console / Page Errors** | 0 | 0 | 0 |
| **Horizontal Overflow** | `false` (`1440px`) | `false` (`390px`) | `false` |

### Baseline Lighthouse Mobile Scores
- **Performance:** `99` (`FCP 1.5 s`, `LCP 1.5 s`, `TBT 80 ms`, `CLS 0.003`)
- **Accessibility:** `100`
- **Best Practices:** `100`
- **SEO:** `100`

*(Note: Lighthouse measures initial load at `scrollY = 0`—it did not catch the severe mid-scroll FPS drop to `35.6 FPS`, `3,090 ms` of mobile long tasks, or `CLS 6.67` caused during scroll!)*

### CDP Trace Breakdown (Mobile 390px @ 4× CPU During Scroll)
- **`FunctionCall`:** `2,540.2 ms` (spikes up to `31.0 ms`)
- **`UpdateLayoutTree`:** `839.6 ms` (spikes up to `19.0 ms`)
- **`Paint`:** `490.4 ms`
- **`Layout`:** `468.8 ms`

---

## Ranked Bottlenecks (With Code & Trace Evidence)

1. **Forced Synchronous Layout Thrashing & Unthrottled Writes in Scroll Loop**
   - **Evidence:** `src/sable-scroll.ts:46-71` interleaves `style.opacity` / `textContent` writes with `getBoundingClientRect()` reads inside `.forEach()` loops on every scroll frame (`count.textContent = ...` executes every frame even when text is `'10'`), while `src/sable.css:175-177` applies CSS `transition: opacity .18s linear` / `transform .18s linear` on scrubbed `.story-word` and `.chapter-line`. Trace: `UpdateLayoutTree: 839.6 ms`, `Layout: 468.8 ms`.
2. **GSAP `pin: true` Fixed/Spacer Transitions Triggering Scroll CLS (`6.67` Desktop / `3.76` Mobile) & Multiple `ScrollTrigger.refresh()` Passes**
   - **Evidence:** `src/RosetteTurntable.tsx:88-93,103` and `src/ProductSection.tsx:339-355` wrap `.turn-pin` and `.product-pin` in dynamic `.pin-spacer` nodes using `position: fixed` pinning, causing huge `layout-shift` entries (`turn-pin`: `1.0`, `0.993`; `rosette-burst-canvas`: `1.0`, `0.921`) and multiple cascading `ScrollTrigger.refresh()` calls (`src/sable-hero-transition.ts:103`, `src/RosetteTurntable.tsx:88,93,103`).
3. **Un-gated Eternal `requestAnimationFrame` Loops Running Offscreen**
   - **Evidence:** `src/EditorialShowcase.tsx:113-163` (`CircularProductCarousel`) and `src/EditorialShowcase.tsx:249-297` (`HangingContactLine`) run continuous `requestAnimationFrame` loops mutating transforms on 16 cards from initial page load—even when `3,000–5,000 px` offscreen.
4. **Main-Thread Decoding of 36 `1680×560` Turntable Atlases + Synchronous Canvas Redraws + `drop-shadow` Blur Filter**
   - **Evidence:** `src/RosetteTurntable.tsx:27-68` loads 36 WebPs (`1.45 MB`), decodes via `HTMLImageElement` (`drawImage` uploads/decodes synchronously on scroll), redraws synchronously inside GSAP `onUpdate`, and `src/sable-turntable.css:7` applies `filter: drop-shadow(0 26px 22px #0005)` on the live `<canvas>` (re-blurring the alpha mask every frame).
5. **High-Cost Paint Layers: `backdrop-filter`, `mix-blend-mode: soft-light`, and Scroll-Animated `filter: brightness()`**
   - **Evidence:** `src/sable.css:173` puts `position: fixed; mix-blend-mode: soft-light` grain over the entire viewport (`Paint: 490.4 ms`); `src/sable-showcase.css:74` applies `backdrop-filter: blur(6px)` to 6 orbiting `.orbit-card figcaption` elements; `src/sable-hero-transition.ts:64-73` animates `filter: brightness(...)` on scroll.
6. **GSAP / Lenis Missing `lagSmoothing(0)` & Redundant Per-Frame CSS Custom Property Writes**
   - **Evidence:** `src/sable-hero-transition.ts:37-38` lacks `gsap.ticker.lagSmoothing(0)` and explicit `autoRaf: false`; `src/RosetteTurntable.tsx:98` calls `window.scrollTo(..., { behavior: 'smooth' })` against Lenis; `src/ProductSection.tsx:287-300` writes 9 CSS custom properties on every scroll tick even when discrete theme tokens did not change.
7. **Loop Video Codec Selection Preferring Larger WebM (`735 KB`) Over Hardware-Accelerated H.264 MP4 (`414 KB`)**
   - **Evidence:** `src/sable-scroll.ts:78-82` selects `rosette.webm` (`735 KB`) over `rosette.mp4` (`414 KB`) and `leather.webm` (`185 KB`) over `leather.mp4` (`147 KB`).

---

## Step 2: Suspect-by-Suspect Verdict

| Suspect | Verdict | Evidence |
|---|---|---|
| **360° Turntable** | **Guilty** | 36 `1680×560` frames (`1.45 MB`) decoded via `<img>` instead of `createImageBitmap`, drawn synchronously in GSAP `onUpdate`, plus live `filter: drop-shadow` on `<canvas>`. |
| **React Re-renders / StrictMode** | **Partially Guilty** | Scroll loops mostly use refs, **but** `EditorialShowcase` runs two infinite RAF loops offscreen, and `ProductSection` writes 9 CSS vars per scroll tick. Cleanups exist (`mm.revert`, `dispose`, `cancelAnimationFrame`). |
| **GSAP / Lenis** | **Guilty** | Missing `gsap.ticker.lagSmoothing(0)`; GSAP `pin: true` on `turn-pin` & `product-pin` causes `CLS 6.67` and layout work; `RosetteTurntable` uses `window.scrollTo({ behavior: 'smooth' })`; `ScrollTrigger.refresh()` called 5 times. |
| **36-Particle Burst** | **Innocent (minor tune)** | Already Canvas2D (`src/ProductSection.tsx:202-269`), zero DOM/filter overhead, auto-clears and cancels RAF at `1000 ms`. |
| **Paint Cost** | **Guilty** | Full-screen `mix-blend-mode: soft-light` grain (`sable.css:173`), `backdrop-filter: blur(6px)` on 6 moving cards (`sable-showcase.css:74`), `filter: drop-shadow` on turntable canvas, `filter: brightness` on hero scroll. |
| **`will-change` & Layers** | **Minor Guilt** | `instinct-letter` promotes 11 persistent layers (`sable-hero-transition.css:3`); `sable-preloader b` infinite animation persists after `data-ready="true"`. |
| **Media** | **Partially Guilty** | AVIF/WebP + lazy-loading + `width`/`height` + offscreen video pausing are already in place, **but** `sable-scroll.ts` prefers larger `.webm` loops (`735 KB`) over smaller H.264 `.mp4` (`414 KB`). |
| **Carousel & Marquee** | **Guilty** | `CircularProductCarousel` and `HangingContactLine` run RAF loops continuously offscreen; `.rarity-marquee` reads layout even when offscreen. |
| **Fonts** | **Innocent** | Preconnected + async preloaded (`onload="this.rel='stylesheet'"`) with `display=swap` in `index.html`. |
| **Bundle** | **Innocent** | No unused dependencies; route/modal code-splitting already yields `23.5 KB` (`8.6 KB` gzip) initial JS. |

---

## Step 3: Optimization Log (One Fix at a Time)

### Fix 1 — Batch Scroll Reads/Writes & Remove Scrubbed CSS Transitions (`src/sable-scroll.ts`, `src/sable.css`)
- **Change:** Batched all `getBoundingClientRect()` reads before style mutations, skipped offscreen/unchanged writes via memoization, and removed `.18s` CSS transitions from `.story-word` and `.chapter-line`.
- **Before → After:**
  - Desktop `avgFps`: `53.7` → **`55.7` FPS** (`Layout`: `124.3 ms` → **`51.3 ms`**, `LongTasks`: `2 (109 ms)` → **`1 (52 ms)`**)
  - Mobile 4× CPU `Layout`: `468.8 ms` → **`164.5 ms`** (`-65%`), `FunctionCall`: `2,540.2 ms` → **`1,924.9 ms`** (`-24%`), `avgFps`: `35.6` → `35.7` FPS (still blocked by `ScrollTrigger` pinning & offscreen RAF loops).

### Fix 2 — Zero-CLS CSS Sticky Pinning & Discrete CSS Theme Rules (`RosetteTurntable.tsx`, `sable-turntable.css`, `ProductSection.tsx`, `sable-product.css`)
- **Change:** Replaced GSAP `pin: true` (`position: fixed` / `.pin-spacer`) on `.turn-pin` and `.product-pin` with native CSS `position: sticky; top: 0` inside `400svh` / `320svh` scroll containers, routed `RosetteTurntable` colorway jumps through Lenis (`sable:scrollto`), removed cascading `ScrollTrigger.refresh()` calls, and moved discrete `ProductSection` theme tokens to `[data-theme]` CSS rules.
- **Before → After:**
  - Desktop `CLS`: `6.6705` → **`0.0287`** (`-99.6%`), `LongTasks`: `1 (52 ms)` → **`0 (0 ms)`**, `avgFps`: **`55.8` FPS** (`dropped33`: `6` → `4`).
  - Mobile 4× CPU `CLS`: `3.7619` → **`0.0198`** (`-99.5%`), `LongTasks`: `41` → **`35`**, `FunctionCall`: `1,924.9 ms` → **`1,829.5 ms`**, `avgFps`: `34.4` FPS (still throttled by offscreen RAF loops, canvas image decode, and paint filters).

### Fix 3 — Pause Offscreen Carousel/Contact-Line RAF Loops & Cache Layout Dimensions (`EditorialShowcase.tsx`, `sable.css`)
- **Change:** Gated `CircularProductCarousel` and `HangingContactLine` `requestAnimationFrame` loops with `IntersectionObserver` (`rootMargin: 220px`) + `visibilitychange`, moved `clientWidth`/`clientHeight`/`offsetWidth` reads out of RAF into `ResizeObserver`, and stopped `.sable-preloader b` animation once `[data-ready="true"]`.
- **Before → After:**
  - Desktop `UpdateLayoutTree`: `239.2 ms` → **`135.6 ms`**, `FunctionCall`: `544.2 ms` → **`331.9 ms`**, `LongTasks`: `0`.
  - Mobile 4× CPU `avgFps`: `34.4` → **`38.5` FPS**, `CLS`: `0.0198` → **`0.0097`**, `UpdateLayoutTree`: `807.4 ms` → **`430.0 ms`** (`-47%`), `Paint`: `426.6 ms` → **`253.4 ms`** (`-41%`), `FunctionCall`: `1,829.5 ms` → **`1,158.4 ms`** (`-37%`).

### Fix 4 — Turntable 24-Frame `createImageBitmap`, Coalesced RAF Draw & Static Floor Shadow (`RosetteTurntable.tsx`, `sable-turntable.css`)
- **Change:** Reduced turntable frames from 36 to 24 evenly spaced angles (`-33%`), decoded frames off-main-thread with `createImageBitmap`, coalesced canvas draws via `requestAnimationFrame`, capped DPR at `2`, and replaced live `<canvas>` `filter: drop-shadow` with a static radial floor shadow (`.turn-center::after`).
- **Before → After:**
  - Desktop `avgFps`: `54.7` → **`58.5` FPS** (`p95Fps`: `30.0` → **`59.5` FPS**), `Img` transfer: `1,823.5 KB` → **`1,340.0 KB`**.
  - Mobile 4× CPU `avgFps`: `38.5` → **`45.7` FPS**, `LongTasks`: `33 (3,073 ms)` → **`21 (1,542 ms)`** (`-50%`), `dropped50`: `27` → **`10`**.

### Fix 5 — Remove Expensive Paint Filters, Sync `lagSmoothing(0)` & Prefer H.264 Loop Video (`sable.css`, `sable-showcase.css`, `sable-hero-transition.ts`, `sable-hero-transition.css`, `sable-scroll.ts`)
- **Change:** Replaced full-screen `mix-blend-mode: soft-light` on `.sable:after` with normal-blended `opacity: .032`; removed `backdrop-filter: blur(6px)` and heavy shadows from `.orbit-card`; replaced per-frame `filter: brightness()` on hero posters with compositor `opacity` on `.instinct-darken`; added `autoRaf: false` + `gsap.ticker.lagSmoothing(0)`; preferred smaller H.264 `.mp4` loops (`424 KB` vs `735 KB` WebM) in `sable-scroll.ts`.
- **Before → After:**
  - Desktop `avgFps`: `58.5` → **`59.5` FPS** (`p95Fps`: **`59.5` FPS**, `dropped33`: `4` → **`1`**, `dropped50`: **`0`**, `LongTasks`: **`0`**).
  - Mobile 4× CPU `avgFps`: `45.7` → **`46.1` FPS** (`p95Fps`: `20.0` → **`29.9` FPS**, `dropped33`: `25` → **`20`**), `Video` transfer: `1,609.0 KB` → **`1,344.0 KB`**.

---

## Step 4: Final Verification (Before vs After)

| Metric | Baseline (Before) | Final (`perf-fix`) | Target |
|---|---:|---:|---:|
| **Desktop Scroll Avg FPS (`1440×900`)** | 53.7 FPS | **59.5 FPS** | 55–60 FPS |
| **Desktop 95th-pct Low FPS** | 30.0 FPS | **59.5 FPS** | — |
| **Desktop Dropped Frames (>33.4 ms)** | 5 | **1** | Minimize |
| **Desktop Long Tasks** | 2 (`109 ms`) | **0 (`0 ms`)** | 0 |
| **Desktop Scroll CLS** | 6.6696 | **0.0286** | ~0 |
| **Mobile Scroll Avg FPS (`390×844` @ 4× CPU)** | 35.6 FPS | **46.1 FPS** | 45+ FPS |
| **Mobile 95th-pct Low FPS (@ 4× CPU)** | 12.0 FPS | **29.9 FPS** | — |
| **Mobile Dropped Frames (>33.4 ms / >50 ms)** | 44 / 31 | **20 / 11** | Minimize |
| **Mobile Long Tasks (>50 ms @ 4× CPU)** | 37 (`3,090 ms`) | **22 (`1,595 ms`)** | Minimize |
| **Mobile Scroll CLS** | 3.7615 | **0.0130** | ~0 |
| **Mobile Trace `Layout` / `FunctionCall`** | 468.8 / 2,540.2 ms | **143.8 / 1,243.8 ms** | Minimize |
| **Image / Video Transfer (Mobile)** | 1,785.4 / 1,609.0 KB | **1,300.5 / 1,344.0 KB** | Minimize |
| **Lighthouse Mobile (Perf / A11y / BP / SEO)** | 99 / 100 / 100 / 100 | **99 / 100 / 100 / 100** | 85+ Perf |
| **Lighthouse TBT** | 80 ms | **40 ms** | Low |
| **Console / Page Errors** | 0 / 0 | **0 / 0** | 0 |
| **Horizontal Overflow (`1440px` / `390px`)** | `false` / `false` | **`false` / `false`** | `false` |

### Edge Cases Verified
- **`prefers-reduced-motion: reduce`:** Hero opens directly on resting last frame (`data-phase="end"`), `0` `.pin-spacer` elements, `.scroll-motion` and `.instinct-motion` disabled, `0` errors.
- **Fast scroll up/down:** Full scroll pass down and rapid scroll-back completed with `0` console/page errors.
- **Resize during scroll (`1440×900` → `390×844` → `1440×900`):** `0` horizontal overflow at both viewports, `0` errors.
- **Tab switching (`visibilitychange`):** Backgrounding and returning completed cleanly with `0` errors, carousel/contact-line RAF loops pause on `document.hidden`.
