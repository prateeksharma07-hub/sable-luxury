# Full-scroll frame gap analysis

Base revision acef319. Fresh Chromium contexts, 4× CPU, 1.6 Mbps down, 150 ms network latency. Each traced pass covered the full document down and up in 3.6 seconds after load. Cold-load benchmarks run separately without the trace profiler.

## Every rAF interval over 100 ms

| Width | Start from first frame (ms) | Gap (ms) | Largest observed contributors (ms) | Concurrent image decode (worker-ms) |
|---:|---:|---:|---|---:|
| 390 | 1299.9 | 133.3 | Unresolved / native scheduling 53.0<br>UpdateLayoutTree 25.0<br>Commit 9.3<br>Paint 6.8<br>src/ProductSection.tsx:261 5.3 | 3.9 |
| 390 | 2783.3 | 166.6 | Unresolved / native scheduling 69.0<br>UpdateLayoutTree 49.8<br>Layout 8.0<br>Commit 7.3<br>Layerize 6.8 | 0.0 |
| 390 | 2949.9 | 166.6 | Unresolved / native scheduling 43.5<br>UpdateLayoutTree 43.5<br>Paint 12.5<br>Layout 11.5<br>Commit 10.8 | 0.0 |
| 1440 | 0.0 | 166.7 | Unresolved / native scheduling 166.7 | 0.0 |
| 1440 | 1166.7 | 116.6 | UpdateLayoutTree 22.8<br>Unresolved / native scheduling 20.8<br>Commit 18.6<br>src/ProductSection.tsx:261 16.0<br>Paint 5.5 | 0.0 |
| 1440 | 1283.3 | 266.7 | Commit 128.8<br>Unresolved / native scheduling 44.2<br>UpdateLayoutTree 41.3<br>src/ProductSection.tsx:213 22.8<br>src/RosetteTurntable.tsx:158 5.3 | 0.0 |
| 1440 | 1550.0 | 200.0 | Unresolved / native scheduling 96.3<br>UpdateLayoutTree 36.5<br>Commit 28.0<br>Layout 7.3<br>PrePaint 3.5 | 0.3 |
| 1440 | 2683.2 | 150.1 | Unresolved / native scheduling 58.3<br>UpdateLayoutTree 35.3<br>Commit 13.8<br>Layerize 7.8<br>Paint 5.0 | 0.0 |
| 1440 | 2833.3 | 116.6 | Unresolved / native scheduling 41.4<br>UpdateLayoutTree 33.0<br>Commit 9.0<br>Paint 7.5<br>Layout 6.5 | 0.0 |

## Ranked main-thread attribution across these intervals

| Location or native operation | Overlap (ms) |
|---|---:|
| Unresolved / native scheduling | 593.1 |
| UpdateLayoutTree | 287.0 |
| Commit | 225.6 |
| Layout | 51.0 |
| Paint | 50.3 |
| Layerize | 39.0 |
| PrePaint | 36.3 |
| src/ProductSection.tsx:213 | 28.0 |
| src/ProductSection.tsx:261 | 23.0 |
| src/RosetteTurntable.tsx:158 | 11.3 |
| src/sable-scroll.ts:30 | 7.3 |
| node_modules/react-dom/cjs/react-dom-client.production.js:10201 | 7.3 |
| node_modules/react-dom/cjs/react-dom-client.production.js:13931 | 7.0 |
| src/ProductSection.tsx:189 | 6.8 |
| src/ProductSection.tsx:159 | 4.5 |
| src/RosetteTurntable.tsx:166 | 4.3 |
| node_modules/lenis/dist/lenis.mjs:1146 | 3.8 |
| src/EditorialShowcase.tsx:139 | 3.8 |
| src/sable-scroll.ts:133 | 3.3 |
| node_modules/react-dom/cjs/react-dom-client.production.js:15035 | 3.0 |
| src/EditorialShowcase.tsx:127 | 3.0 |
| node_modules/react-dom/cjs/react-dom-client.production.js:14406 | 2.8 |
| src/sable-scroll.ts:42 | 2.8 |
| node_modules/react-dom/cjs/react-dom-client.production.js:5345 | 2.5 |
| node_modules/react-dom/cjs/react-dom-client.production.js:8359 | 2.3 |
| src/sable-scroll.ts:111 | 2.3 |
| src/ProductSection.tsx:293 | 2.0 |
| node_modules/react-dom/cjs/react-dom-client.production.js:10497 | 2.0 |
| src/sable-scroll.ts:7 | 2.0 |
| node_modules/react-dom/cjs/react-dom-client.production.js:9011 | 2.0 |
| node_modules/react-dom/cjs/react-dom-client.production.js:1663 | 1.8 |
| node_modules/gsap/gsap-core.js:2797 | 1.8 |
| src/sable-scroll.ts:20 | 1.8 |
| node_modules/react-dom/cjs/react-dom-client.production.js:1125 | 1.8 |
| node_modules/gsap/Observer.js:120 | 1.8 |
| node_modules/react-dom/cjs/react-dom-client.production.js:7622 | 1.8 |
| node_modules/react-dom/cjs/react-dom-client.production.js:3606 | 1.5 |
| node_modules/react/cjs/react-jsx-runtime.production.js:14 | 1.5 |
| src/ProductSection.tsx:127 | 1.5 |
| node_modules/react-dom/cjs/react-dom-client.production.js:1588 | 1.5 |
| node_modules/react-dom/cjs/react-dom-client.production.js:12522 | 1.3 |
| node_modules/react-dom/cjs/react-dom-client.production.js:9197 | 1.3 |
| node_modules/react-dom/cjs/react-dom-client.production.js:7768 | 1.3 |
| node_modules/react-dom/cjs/react-dom-client.production.js:39 | 1.3 |
| node_modules/scheduler/cjs/scheduler.production.js:26 | 1.3 |
| src/RosetteTurntable.tsx:165 | 1.3 |
| src/ProductSection.tsx:453 | 1.0 |
| node_modules/react-dom/cjs/react-dom-client.production.js:3633 | 1.0 |
| node_modules/react-dom/cjs/react-dom-client.production.js:9314 | 1.0 |
| node_modules/gsap/gsap-core.js:3336 | 1.0 |
| src/EditorialShowcase.tsx:420 | 1.0 |
| node_modules/gsap/gsap-core.js:1284 | 1.0 |
| node_modules/gsap/gsap-core.js:2727 | 1.0 |
| src/sable-scroll.ts:53 | 1.0 |
| node_modules/react-dom/cjs/react-dom-client.production.js:11830 | 1.0 |
| node_modules/react-dom/cjs/react-dom-client.production.js:2175 | 1.0 |
| node_modules/react-dom/cjs/react-dom-client.production.js:4078 | 1.0 |
| node_modules/react-dom/cjs/react-dom-client.production.js:9218 | 1.0 |
| src/ProductSection.tsx:113 | 1.0 |
| node_modules/scheduler/cjs/scheduler.production.js:201 | 1.0 |
| node_modules/react-dom/cjs/react-dom-client.production.js:11117 | 1.0 |
| node_modules/react-dom/cjs/react-dom-client.production.js:1784 | 0.8 |
| node_modules/react-dom/cjs/react-dom-client.production.js:1686 | 0.8 |
| node_modules/gsap/gsap-core.js:889 | 0.8 |
| node_modules/react-dom/cjs/react-dom-client.production.js:12424 | 0.8 |
| node_modules/gsap/ScrollTrigger.js:581 | 0.8 |
| node_modules/react-dom/cjs/react-dom-client.production.js:2737 | 0.8 |
| node_modules/gsap/ScrollTrigger.js:2269 | 0.8 |
| node_modules/react-dom/cjs/react-dom-client.production.js:4627 | 0.8 |
| node_modules/react-dom/cjs/react-dom-client.production.js:3786 | 0.8 |
| node_modules/react-dom/cjs/react-dom-client.production.js:4657 | 0.8 |
| node_modules/react-dom/cjs/react-dom-client.production.js:9183 | 0.8 |
| node_modules/react-dom/cjs/react-dom-client.production.js:1420 | 0.8 |
| node_modules/lenis/dist/lenis.mjs:682 | 0.8 |
| node_modules/gsap/gsap-core.js:1181 | 0.8 |
| node_modules/react-dom/cjs/react-dom-client.production.js:995 | 0.8 |
| src/RosetteTurntable.tsx:99 | 0.8 |
| node_modules/gsap/gsap-core.js:329 | 0.8 |
| node_modules/gsap/ScrollTrigger.js:61 | 0.8 |
| node_modules/lenis/dist/lenis.mjs:685 | 0.8 |
| node_modules/gsap/gsap-core.js:3944 | 0.8 |
| node_modules/react-dom/cjs/react-dom-client.production.js:13555 | 0.5 |
| node_modules/react-dom/cjs/react-dom-client.production.js:3834 | 0.5 |
| node_modules/react-dom/cjs/react-dom-client.production.js:13884 | 0.5 |
| node_modules/react-dom/cjs/react-dom-client.production.js:17907 | 0.5 |
| node_modules/react-dom/cjs/react-dom-client.production.js:391 | 0.5 |
| node_modules/gsap/gsap-core.js:3508 | 0.5 |
| node_modules/react-dom/cjs/react-dom-client.production.js:3905 | 0.5 |
| node_modules/react-dom/cjs/react-dom-client.production.js:12706 | 0.5 |
| node_modules/lenis/dist/lenis.mjs:709 | 0.5 |
| src/EditorialShowcase.tsx:210 | 0.5 |
| src/sable-scroll.ts:155 | 0.5 |
| src/EditorialShowcase.tsx:471 | 0.3 |
| node_modules/react-dom/cjs/react-dom-client.production.js:5360 | 0.3 |
| node_modules/gsap/gsap-core.js:1249 | 0.3 |
| node_modules/react-dom/cjs/react-dom-client.production.js:2303 | 0.3 |
| node_modules/gsap/gsap-core.js:1194 | 0.3 |
| node_modules/react-dom/cjs/react-dom-client.production.js:14803 | 0.3 |
| node_modules/react-dom/cjs/react-dom-client.production.js:1439 | 0.3 |
| node_modules/react-dom/cjs/react-dom-client.production.js:6414 | 0.3 |
| node_modules/lenis/dist/lenis.mjs:124 | 0.3 |
| node_modules/react-dom/cjs/react-dom-client.production.js:2598 | 0.3 |
| node_modules/react-dom/cjs/react-dom-client.production.js:4848 | 0.3 |
| node_modules/react-dom/cjs/react-dom-client.production.js:5373 | 0.3 |
| node_modules/react-dom/cjs/react-dom-client.production.js:9141 | 0.3 |
| node_modules/gsap/gsap-core.js:2640 | 0.3 |
| src/sable-hero.ts:146 | 0.3 |
| node_modules/react-dom/cjs/react-dom-client.production.js:13215 | 0.3 |
| node_modules/react-dom/cjs/react-dom-client.production.js:10909 | 0.3 |
| node_modules/react-dom/cjs/react-dom-client.production.js:13456 | 0.3 |
| node_modules/react-dom/cjs/react-dom-client.production.js:12986 | 0.3 |
| node_modules/react-dom/cjs/react-dom-client.production.js:11912 | 0.3 |

Attribution uses original source maps and samples from the renderer main thread. Native layout, style, paint and GC slices take precedence over JS samples. Samples are integrated at 0.25 ms resolution and expire after 2 ms. Worker decode overlaps the main thread and is reported separately. Residual time includes browser work without an attributable author stack and scheduling delays. Temporal overlap does not establish a single cause for a missed frame.

## First change

Start with item 5. The burst setup in ProductSection.tsx:213 and animation frame at :261 together account for 51 ms of sampled self time. drawRosette at :159 adds 4.5 ms. refreshNodes at sable-scroll.ts:30 contributes 7.3 ms. Browser style recalculation and compositor commits dominate the attributable native work. The trace does not establish that the particle effect causes every native slice. The 166.7 ms desktop interval at scroll startup has no attributable application stack; it occurs at the profiler boundary. Counts in the uninstrumented five-load gate determine retention.

To reproduce, build with npm run build -- --sourcemap hidden, set CHROME_PATH, run node scripts/scroll-gate.mjs trace --trace, then node scripts/analyze-gaps.mjs. Open perf-results/trace/trace-390.json.gz and trace-1440.json.gz in the Chrome Performance panel. Each gate invocation without --trace alternates viewport order and measures five fresh, cache-disabled contexts per width, each with five uninterrupted full-page loops. Profiling and GC are outside the timed benchmark loops.
