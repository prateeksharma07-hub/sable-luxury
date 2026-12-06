# Production checks

Use Node 22.13+ or Node 24, then run npm ci. Install Chromium with npx playwright-core install chromium, or set CHROME_PATH to a compatible Chrome executable. Lighthouse needs Chrome or Chromium on its search path. For the Playwright-provided browser, set CHROME_PATH to the path printed by node --input-type=module -e "import {chromium} from 'playwright-core'; console.log(chromium.executablePath())".

- npm run test:e2e builds the app, starts a loopback preview, exercises the existing home/store flow, then stops the server.
- npm run perf builds the app, records five full scroll loops at both sizes, then runs Lighthouse. Read perf-results/scroll-390.json, scroll-1440.json, lighthouse-mobile.json and lighthouse-desktop.json. The test uses a trusted local build. Run it without other benchmarks.
- Transfer counts are CDP encodedDataLength totals for completed requests in the page session. Images fetched by JavaScript for bitmap decoding appear under Fetch. Post-GC JS heap excludes native image surfaces. Interaction timings are lab observations. Field INP requires real visits.
- Perf measurements report observations and do not assert that every performance budget passes. The repository's historical PERF_REPORT.md used a different workload.
