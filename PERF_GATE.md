# Phase 1 performance gate

The first runtime experiment replaced the remote Google Fonts stylesheet with local Latin WOFF2 subsets for Anton, Familjen Grotesk and Azeret Mono. Vite hashed the files and the page preloaded Anton. The three successful font requests transferred 64,262 bytes. The baseline's external font request failed in this browser, so it rendered fallback faces. This comparison captures the cost of this implementation under these conditions; it cannot establish how Google Fonts performs for real customers.

| Metric | Original at 390 px | Local fonts at 390 px | Original at 1440 px | Local fonts at 1440 px |
|---|---:|---:|---:|---:|
| Navigation LCP, ms | 3,748 | 4,268 | 2,912 | 2,988 |
| Median scroll FPS, five loops | 44.0 | 37.0 | 40.1 | 40.0 |
| Gaps >100 ms | 14 | 29 | 16 | 16 |
| Console errors | 1 | 0 | 1 | 0 |
| Lighthouse performance | 95 | 94 | 99 | 99 |
| Lighthouse TBT, ms | 40 | 110 | 0 | 0 |
| Lighthouse accessibility / best practices / SEO | 100 / 96 / 100 | 100 / 100 / 100 | 100 / 96 / 100 | 100 / 100 / 100 |

## Confirmation and decision

A separate cold-load test alternated builds at 390 px on the same server implementation, browser, CPU and network settings. The order was original, local, local, original, original, local. Original LCP values were 3,652 / 3,660 / 3,684 ms. Local LCP values were 4,328 / 4,380 / 4,216 ms. The medians differed by 668 ms. This triggered the handover's rollback rule. The font changes and font dependencies were reverted. The branch contains the audit, measurement tooling and verification reports.

## Five-line report

1. Built the original and candidate bundles and compared both under throttling.
2. Confirmed the mobile LCP regression with three cold loads per build.
3. Restored the original application and removed the candidate font dependencies.
4. Passed the restored storefront E2E suite, including film skip/replay, bag, checkout validation, confirmation and newsletter.
5. Paused phase 1 at the regression gate. The adaptive quality controller, frame engine, route build-out and phases 2–13 remain outstanding.

## Device coverage

Chromium checked horizontal overflow at 360, 390, 768, 1024, 1440 and 1920 px in reduced-motion mode. Chromium exercised commerce at 390 px. The lab run does not certify real-device frame pacing, Safari audio, field p75 Web Vitals, offline reload or full keyboard navigation. When the next review build is ready, verify the sticky turntable and sound/replay on a real iPhone, rapid reverse scrolling on low-end Android, and a cold cellular load. Firefox and WebKit coverage remain pending.

## Production hosting check

The Render service is a Static Site tracking main. The live HTML and its hashed /assets/index-CK8NLCT2.js both returned HTTP 200 with Brotli and Cache-Control public, max-age=0, s-maxage=300. The JavaScript response lacks the requested long-lived immutable directive.

## Restored branch verification

The checked-in npm scripts passed with CHROME_PATH pointing to Chromium 158. This follow-up used Vite preview. Use the matching HTTP-server runs above for the A/B comparison.

| Restored branch metric | 390 px | 1440 px |
|---|---:|---:|
| Median FPS | 47.0 | 42.5 |
| Gaps >100 ms | 13 | 14 |
| Post-GC heap by loop (MiB) | 3.90 / 4.06 / 4.13 / 4.22 / 4.26 | 3.89 / 4.07 / 4.14 / 4.21 / 4.26 |
| ScrollTriggers by loop | 3 / 3 / 3 / 3 / 3 | 3 / 3 / 3 / 3 / 3 |
| Visit long tasks | 47 | 43 |
| Overflow | False | False |
| Console or page errors | 1 | 1 |
| Lighthouse performance / accessibility / best practices / SEO | 100 / 100 / 96 / 100 | 100 / 100 / 96 / 100 |
| Lighthouse largest-contentful-paint | 1.5 s | 0.7 s |
| Lighthouse cumulative-layout-shift | 0 | 0 |
| Lighthouse total-blocking-time | 20 ms | 0 ms |

The performance budget remains open. A stable trigger count does not establish a stable native frame cache or rule out a leak.
