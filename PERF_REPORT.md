# Nocturne / lab results

Tested on 22 December 2026 with a production build of the new storefront based on `d4fe9db`. These are local lab samples. There is no production field dataset or user telemetry.

## Instinct / ten-second campaign

The production build passed with Vite 7.3.8. FFprobe measured 240 frames in each H.264 encode, 10.000 seconds at 24 fps, with AAC audio. Full HD is 1920 × 1080, 8,166,180 bytes. The compact encode is 1280 × 720, 3,041,426 bytes. Neither is a native 4K capture. The original action and leather clips were both 854 × 480. The two older Nocturne MP4s were 97-frame upscales.

[Ten samples from the decoded film](docs/instinct.jpg) show the composition once per second. The opening is based on the 1344 × 752 cover shot. The walking footage is still softer than the photographic shots. The new detail sequence places two 880 × 1168 photographs alongside each other instead of enlarging the low-resolution leather clip. No new product features were synthesized.

The tests below used a local loopback server, software rendering and WebKitGTK. They do not establish physical device performance, field vitals or an uninterrupted 24 fps. The first cold intro probe triggered the startup fallback. The campaign reported 1920 × 1080, reached 10 seconds, fired ended and displayed the product end card. The software decoder stalled during playback. Speaker output was not tested.

The intro at 390 × 844 loaded the compact file and reported 1280 × 720. Screenshots showed the panther close-up and walking shot. During a slow run the last sampled position was 7 seconds before the guard released the storefront. A separate campaign repeat timed out waiting for the end card. These are functional checks, not a guarantee of smooth playback. The updated Chromium test includes assertions for both resolutions and a natural end. Chromium was unavailable in this workspace.

## Historical opening film tests (superseded 4-second cut)

The measurements below predate the opening film. No field p75 or updated Chromium vitals were obtained for this revision. The current lab script clears the intro marker per navigation and waits for the storefront to unlock before shopping. LCP alone cannot tell you when the modal has released focus.

The production build passed with existing Vite 7.3.8 and React 19.3.1. Both MP4s decoded fully with FFmpeg. They contain 97 frames over 4.042 seconds and their AAC streams match the source by SHA-256. The HD file adds 1.14 MB on a typical eligible first visit. UHD adds 2.97 MB in place of HD when selected automatically. Skipping can cancel an unfinished transfer.

Local WebKitGTK testing used a software display, a loopback server and framed viewports. At 390 × 844 the player reported 1920 pixels wide, reached 4.042 seconds and fired ended. At 1024 × 700 the last observed media time was 3.968 seconds before the store appeared. At both sizes the test chose Bone, selected EU 42 from the size guide, checked a $940 bag and completed demo checkout. At 1440 × 900 a slow decoder triggered the startup fallback and checkout still completed. Startup proved variable. The final desktop adjustment removed the full-frame mask on wide screens and allows an extra 600 ms if metadata is already present. Only the 1024 × 700 shopping run was repeated after this adjustment.

Separate checks covered Skip intro, a repeat visit and a direct product hash. An initial replay probe timed out before it could select UHD. In a dedicated replay run the 4K control requested the UHD file and the video reported 3840 pixels wide. No physical handset, speaker output or sustained 4K frame rate was tested. Nine simulated selection checks covered device width, decoder capability, reduced motion, network preferences and deep links. The full Chromium regression harness could not run in the resumed workspace because the browser binary was unavailable.

## Five shopping visits per viewport before the opening film

| Viewport | LCP p75 / worst | Event Timing proxy p75 / worst | CLS p75 / worst |
| --- | --- | --- | --- |
| 1440 × 900, 1× CPU | 136 / 1,216 ms | 64 / 64 ms | 0 / 0 |
| 390 × 844, 4× CPU slowdown | 360 / 1,724 ms | 128 / 152 ms | 0 / 0 |

Each row uses the fourth of five sorted observations for p75. Each visit chose Bone, jumped to the shop, selected EU 42, added to bag, dismissed the drawer and rotated the studio view. Browser HTTP cache was disabled and cleared for each navigation. Vite served files over loopback without network throttling. Each set used a single browser session. The browser process and GPU could warm up between visits.

| Viewport | Observed LCP (ms) | Slowest interaction per visit (ms) | Long tasks per visit |
| --- | --- | --- | --- |
| Desktop | 1216, 132, 108, 112, 136 | 64, 56, 32, 64, 64 | 2, 0, 0, 1, 0 |
| Mobile | 1724, 272, 360, 288, 284 | 152, 104, 120, 128, 96 | 4, 3, 6, 4, 4 |

The first combined run stopped responding after the desktop series and three mobile visits. Those partial mobile LCP readings were 612, 272 and 252 ms, with interaction maxima of 96, 104 and 112 ms. The reported mobile row uses a fresh complete set. Other local browser checks overlapped parts of that repeat. The QA harness now times out unresponsive commands.

LCP came from buffered largest-contentful-paint entries. The final candidate was an image on each measured visit. CLS takes the largest session window with gaps under 1 second and duration under 5 seconds, excluding recent input. The interaction column uses the maximum duration grouped by interaction ID from Event Timing with a 16 ms reporting threshold. Five or six groups were reported per visit. This short scripted proxy does not establish INP for real visitors.

The [Core Web Vitals targets](https://web.dev/articles/vitals) are 2.5 s LCP, 200 ms INP and 0.1 CLS at the 75th percentile for each device class. Local numbers are below those thresholds. Real devices, network latency, server caching, touch input, Safari, Firefox and field p75 remain unverified.

## Scroll sample

A separate single pass per viewport used requestAnimationFrame to scroll the full document in approximately 4.2 seconds. This measures callback spacing under automation. It cannot prove display or GPU presentation rate.

| Viewport | Average callbacks/s | p95 gap | Largest gap | Gaps above 50 ms |
| --- | ---: | ---: | ---: | ---: |
| Desktop | 59.0 | 16.9 ms | 83.5 ms | 1 of 248 |
| Mobile | 59.3 | 16.8 ms | 50.1 ms | 1 of 250 |

Occasional stutters are still possible. There is no matched baseline run for the previous revision.

## Rendering budget

- Full mesh has 9,517 vertices, 14,248 triangles and 313,896 bytes of vertex and index data. The lighter mesh has 6,229 vertices, 7,912 triangles and 196,968 bytes. Both use one indexed draw per rendered view.
- The renderer loads on demand. One 480 × 637 or 880 × 1168 profile texture with mipmaps supplies each active model. The studio caps the drawing buffer at roughly 490,000 or 1,420,000 pixels and can lower resolution after slow updates. The orbit viewers cap each dimension at 850 pixels. Their canvases are removed on exit. Buffers, programs and textures are explicitly released on disposal. No total VRAM reading was available.
- The WebGL chunk measured 3.56 kB gzip. The main application measured 11.05 kB, React 68.96 kB and main CSS 6.65 kB gzip. The opening uses a 24,179-byte AVIF when supported. No film downloads until requested. The six photo angles load by view. Original archive media stays in the repo.
- [WebGL implementation guidance](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices) informed the buffer limits, batching and cleanup.

## Environment and regression checks

Windows, Node 24.21, headless Edge 159 at DPR 1 with software WebGL enabled. A direct Git clone could not resolve GitHub, so source files and the assets used by the store were transferred through GitHub and checked against their blob IDs. Existing Vite 7.3.8 and React / React DOM 19.3.1 were resolved from installed packages using a temporary config with automatic JSX, ES2020 and the same React vendor split. The React development plugin was unavailable. The normal clean install / build path was not executed. No packages were installed.

The browser checks covered both shopping sizes, the size guide, missing-size focus, quantity, persistence, removal, invalid fields, demo details, the $45 courier charge, confirmation, lightbox, Escape and focus restoration. Additional checks covered hero and carousel drag, studio rotation, forced context loss, disabling WebGL with reduced motion, six-angle fallback, keyboard rotation and zoom. Width and CTA checks ran at 320 × 568, 390 × 844, 768 × 1024, 844 × 390, 1024 × 650 and 1366 × 768. The film was observed advancing from the campaign to the leather clip. No real payment was made.

Use the [README](README.md) to repeat the checks. Run performance tests on an otherwise idle machine and compare multiple runs before drawing conclusions.
