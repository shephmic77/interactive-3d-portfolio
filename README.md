# Project Reef

Michael Shepherd's interactive 3D portfolio. Orbit the reef and select an animal to open its project. The camera glides to the animal and its project card opens. The submarine opens About me, which has contact links and a downloadable résumé. The Projects directory also works when WebGL is unavailable.

Built with Three.js (WebGPU renderer with a WebGL2 fallback), TypeScript and Vite.

- **Animals and reef:** low-poly models in `public/models/`.
- **Scene dressing, water, light and motion:** generated in TypeScript under `src/`.

## Run locally

Use Node.js 20.19+ or 22.12+.

```sh
npm ci
npm run dev       # http://127.0.0.1:5173
npm run build     # type-check, then build into dist/
npm run preview
```

## Useful URL options

- `?view=projects` opens the portfolio directory without building the 3D scene.
- `?project=<id>` opens a project card directly.
- `?gl=1` forces the WebGL2 renderer.
- `?fx=off` turns off post-processing.
- `?debug` shows performance metrics.

Each part of the latest visual update can be compared with the previous version by adding one of these flags:

- `?models=classic`: the earlier procedural animals.
- `?anim=classic`: the earlier animal motion.
- `?swim=classic`: the earlier swim paths and motion.
- `?scene=classic`: the earlier reef dressing.
- `?atmo=classic`: the earlier water, fog and colour grade.
- `?ui=classic`: the earlier interface.
- `?p2=classic`: turns off the second polish pass.

## Checks

- `npm run check:content` validates the content on its own (no baseline needed): 22 projects with unique ids;
  each has an animal (species name, outline icon, skin colour), a brief, card details with the required chart,
  a well-formed GitHub link (only the engineering collection has none) and a valid theme or the species-colour
  default; every theme accent reads at 4.5:1 or more on the card glass (#0a2d40) and every button label on its
  fill; every imported asset, model and page asset exists; the résumé is a PDF. Takes about a second.
- `npm run check:visual` is a small screenshot check. It starts a Vite dev server, loads `?gl=1` with reduced
  motion and the swim clock fixed at t = 12 s, captures the home view and the FutWAR, Geospatial Agentic Services
  and Singapore cards at 960×600, and compares them with the baselines in `tests/visual/` (640×400 WebP, about
  45 kB each). A shot fails when more than 0.1 % (home) or 0.3 % (cards) of its pixels change by more than
  24/255 after a light blur; diffs go to `output/review/visual-check/`. After an intended visual change, run
  `npm run check:visual -- --update` and commit the new baselines. `VISUAL_URL=http://127.0.0.1:4173/` tests a
  running server or `vite preview` instead. Needs Chrome at `/usr/bin/google-chrome` (or Playwright's Chromium).
- `npm run measure:load` measures a production build (`npm run build` first): it serves `dist/` like Vercel
  (brotli for text only) and loads `?gl=1` under slow 4G (150 ms, 1.6 Mbps) with a 4× CPU throttle
  (`CPU=1` turns that off). It prints first paint, scene-ready time and transfer size by type.
- `node scripts/validate-creatures.mjs` samples the animation and terrain clearance.
- `node scripts/optimize-reef-models.mjs <in.glb> <out.glb>` re-encodes a Blender export of the reef or the coral
  kit for the web (meshopt, 8-bit normals, positions and colours bit-exact). Run it on a new export before
  copying it to `public/models/`, then run `npm run check:visual`.

The earlier studio portfolio is preserved in Git history, and its changelog is under `docs/changelog/`.

## License

Code is released under the [MIT License](LICENSE).
