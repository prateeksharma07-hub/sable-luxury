# Franchise audit

Source revision 234d991. Main already includes the perf-fix merge. The storefront has a film controller, scroll choreography, canvas turntable, material selector, look carousel, hanging contact line, newsletter, bag and demo checkout. Preserve keyboard controls, reduced-motion paths, poster fallbacks and legacy bag normalization during the expansion.

## Ranked findings

1. **Repeated discovery during scroll.** The root MutationObserver in sable-scroll.ts re-queries every word, loop and reveal target on every child-list mutation. Turntable and rarity counters update textContent while scrolling. Filter text-only mutations and profile.
2. **Decoded frame retention.** RosetteTurntable loads 24 of 36 three-color atlases and keeps them until unmount. At 1680 × 560 × 4 bytes, 24 decoded atlases represent about 86 MiB before GPU copies. Its timer starts more requests regardless of outstanding decodes. Bound concurrency and add an LRU.
3. **Colorway blending redraws.** The draw key includes fractional weights. A fixed angle can repaint during material transitions. Keep source-frame changes separate from blending and avoid decoding three complete colorways.
4. **Independent frame callbacks.** The Lenis instance already uses GSAP's ticker with autoRaf disabled. The editorial, hero, turntable and burst controllers also schedule their own callbacks. Inspect offscreen and hidden-tab lifecycles before consolidating them.
5. **Below-fold loading.** React.lazy splits bundles, but placing lazy components directly in the initial tree starts their imports at mount. Static media URLs and external font styles also compete for network time.
6. **No adaptive quality controller.** Existing reduced-motion checks help, but the same atlas sampling runs across screen sizes. Particle bursts allocate a viewport-sized canvas at up to 2× DPR.
7. **Campaign continuity.** ffprobe measured the existing H.264 at 4.041667 seconds. New motion, independent material turntables and bomber photography require approval. Keep the original media available.
8. **Commerce architecture.** Home holds the bag and checkout state. Page-addressable commerce, editorial pages, route focus and restoration need a shared shell. The newsletter stores an email locally and confirms on device.
9. **Hosting and SEO.** index.html describes a single product. vercel.json configures a Vite build. Deployment instructions alone do not establish the live provider, compression or cache headers. Inspect deployed headers separately.
10. **Verification gaps.** package.json has no automated test or performance commands. The historical PERF_REPORT.md uses a different workload. Its scores cannot serve as the baseline for this branch.

## Phase 0 report

- Pulled main and started franchise-v1 from 234d991.
- Inspected scroll, hero, turntable, editorial, commerce and bootstrap code.
- Built the production bundle with Vite.
- Recorded the new lab workload in PERF_BASELINE.md.
- No application source or media edits in the audit.

Render's service record identifies sable-luxury as a Static Site tracking main. The production root at https://sable-luxury.onrender.com/ returned HTTP 200, Brotli compression and Cache-Control public, max-age=0, s-maxage=300.
