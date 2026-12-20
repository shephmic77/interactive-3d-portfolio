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

- `npm run check:content` runs the content regression checks.
- `node scripts/validate-creatures.mjs` samples the animation and terrain clearance.

The earlier studio portfolio is preserved in Git history, and its changelog is under `docs/changelog/`.

## License

Code is released under the [MIT License](LICENSE).
