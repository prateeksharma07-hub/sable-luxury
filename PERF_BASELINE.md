# Production performance measurements

Headless Chromium 158. Vite production output served on loopback with an uncompressed static HTTP server. Each viewport used a fresh context, 4× CPU slowdown, 150 ms latency, 1.6 Mbps down and 750 kbps up. Five continuous 5-second top–bottom–top passes per viewport. FPS measures animation callback cadence. Heap sampled after explicit garbage collection. Lighthouse ran separately with its standard mobile and desktop simulated presets. One navigation per Lighthouse profile.

| Metric | Mobile 390 × 844 | Desktop 1440 × 900 |
|---|---:|---:|
| Lighthouse performance | 95 | 99 |
| Lighthouse accessibility | 100 | 100 |
| Lighthouse best-practices | 96 | 96 |
| Lighthouse seo | 100 | 100 |
| Lighthouse largest-contentful-paint | 2.4 s | 0.9 s |
| Lighthouse cumulative-layout-shift | 0 | 0 |
| Lighthouse total-blocking-time | 40 ms | 0 ms |
| Throttled navigation LCP (ms) | 3748 | 2912 |
| Longest observed interaction (ms) | 40 | 64 |
| Scroll FPS (median of loops) | 44.0 | 40.1 |
| Frame gaps >100 ms across loops | 14 | 16 |
| Long tasks across visit | 52 | 40 |
| Longest task (ms) | 182 | 300 |
| Post-GC heap by loop (MiB) | 3.91 / 4.11 / 4.19 / 4.22 / 4.28 | 3.86 / 4.04 / 4.15 / 4.18 / 4.23 |
| Horizontal overflow | False | False |
| Console and page errors | 1 | 1 |
| Transferred Document (bytes) | 3420 | 3420 |
| Transferred Fetch (bytes) | 991354 | 991354 |
| Transferred Image (bytes) | 514791 | 694868 |
| Transferred Media (bytes) | 1375711 | 1375711 |
| Transferred Script (bytes) | 419374 | 419374 |
| Transferred Stylesheet (bytes) | 43123 | 43123 |
| Transferred TextTrack (bytes) | 305 | 305 |

Interaction samples describe this short scripted visit. Field p75 INP and Core Web Vitals require real visits. JS heap excludes decoded native surfaces. The single console error on the original build was the external Google Fonts CSS request; Lighthouse logged ERR_EMPTY_RESPONSE. Lighthouse CLS is its measured session-window value.

Initial HTML-referenced JavaScript totals 77239 bytes gzipped. The additional scripts in the transfer table include dynamic imports. A separate production inspection observed 3 active ScrollTriggers after mount. Per-loop trigger sampling was unavailable in this baseline run.

- first.avif 7869 bytes

- first.webp 9400 bytes

- film.mp4 740756 bytes

- film.webm 665489 bytes

- rosette360 1480916 bytes
