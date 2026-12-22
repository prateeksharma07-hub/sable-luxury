# SABLE / Nocturne

An interactive storefront for the Rosette Boot. Drop 01 is a numbered edition of 300 pairs. The three finishes share one size selection and a persistent bag.

![Opening composition with the embossed boot and luminous orbit](docs/hero.jpg)

## Run locally

Use Node 22.12+ or Node 24 and a checkout with the declared packages present. No model viewer, CDN, API key, global test package or external asset server is required.

```sh
git fetch origin studio/nocturne-3d
git switch studio/nocturne-3d
npm run dev
```

Open the local address printed by Vite. For the production bundle and automated tests, stop the dev server and run the following.

```sh
npm run build
npm run test:store
npm run test:lab
npm run preview
```

The QA harness starts its own loopback preview on port 4179. It uses a temporary browser profile and test data. The default executable is Microsoft Edge on Windows. Set `BROWSER_BIN` to the full path of an installed Chromium-family browser on other systems. The scripts exit on a failed assertion. To save local screenshots, set `SABLE_SHOTS` to an existing private directory. Nothing in the scripts publishes a site or sends a transaction.

## Opening film

![Opening film with the SABLE wordmark and playback controls](docs/entry.jpg)

Open the home page in a fresh tab session without a URL fragment. The 4.04-second campaign plays muted and dissolves into the interactive product. Use Sound for audio and captions. Skip intro or Escape goes straight to the store. Replay the film with **Watch film** and use **4K** to restart the first scene at full resolution.

The entry uses the original 854 × 480 campaign. The 97 frames were graded for emerald shadows and golden highlights, sharpened and resized to 1920 × 1080 (1,136,862 bytes) and 3840 × 2160 (2,969,713 bytes). These are H.264 upscales with the original AAC audio, not native UHD footage. Portrait framing opens up as the boot enters. The film is prerecorded. Product rotation remains independent and interactive.

The opening defaults to HD. Large screens (at least 1200 CSS pixels and 2560 device pixels wide) get UHD when the browser reports smooth decoding. 3G uses the smaller original film. Save-Data, 2G, reduced motion, deep links and repeat visits within a tab bypass the intro. Blocked playback and errors exit automatically. A startup timer allows 1.8 seconds from the media load event and an extra 600 ms if metadata has arrived. The overall limit is 6.5 seconds. To retest, use a new private session or remove the `sable-entry-v1` key from session storage.

## Explore

- Drag the hero boot or focus it and use arrow keys. Home restores the viewing angle. The first interaction replaces the clipped product still with a WebGL mesh.
- **Watch film** opens the panther film, followed by a leather study and a product end frame. Use native controls or Escape. The campaign and lookbook photographs open into larger views.
- Choose a swatch or use the collection arrows. On the runway, the middle boot rotates in 3D. The recessed boots are photographic panels. Changing finishes coordinates the light, background, description, price and shopping controls.
- In **3D Studio**, try Profile, Rosettes, Heel and Sole. Drag to turn, use the arrow keys to turn and tilt, use + and − for zoom, and Home to reset. Vertical touch scrolling remains native. View photos offers six still angles of each finish. The detailed editorial plates show Black Lambskin.
- Select EU 36–46 directly or via the EU / US / UK / cm chart. Bag lines combine by finish and size, capped at ten. The old `sable-bag` format is accepted. Prices are taken from the product data.

![3D studio and checkout options](docs/studio.jpg)

| Mobile opening | Collection |
| --- | --- |
| ![Mobile hero](docs/mobile.jpg) | ![Mobile runway](docs/carousel.jpg) |

## What is rendered

`src/boot.ts` generates an indexed mesh from a lofted upper, collar, pull, welt, outsole and separate lugs. A WebGL 2 shader uses the profile image, a mirrored grain sample, geometry normals and finish-specific color and stitching. The model is an artistic reconstruction. The reverse, sole, grain repetition and tone can differ from the physical product. Use supplier CAD or a calibrated scan before relying on it for dimensional or color proofing.

`src/Entry.tsx` controls the opening film. `src/Orbit.tsx` handles the hero and runway. `src/Studio.tsx` owns the inspection camera and fallback. `src/Nocturne.tsx` composes the graphic and film sequences. The orbital light, particles and perspective use SVG and CSS. The stills, video and textures come from the repository’s existing campaign assets. There is no downloaded third-party model or copied reference artwork. The opening profile is traced with an SVG clipping path.

`src/sable-data.ts` holds the three finishes. `src/App.tsx` coordinates the storefront. `src/StoreOverlay.tsx` implements the size guide, bag, checkout and image viewer. Checkout is a local simulation. **Use Fill demo details and never enter a real card.** No charge, fulfillment, email, inventory reservation or subscription is created. The Drop 02 form stores an email on this device only.

See [measurement notes and limitations](PERF_REPORT.md).
