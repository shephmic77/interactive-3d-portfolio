# Project Reef

Michael Shepherd's interactive 3D portfolio. Orbit the reef and select an animal to open its project. The Projects directory also works when WebGL is unavailable. About me includes contact links and a downloadable Resume.

The reef, animals, and shipwreck are generated in TypeScript with Three.js. Vite builds the site into `dist/`.

## Run locally

Use Node.js 20.19+ or 22.12+.

```sh
npm ci
npm run dev
npm run build
npm run preview
```

The earlier studio portfolio is preserved in Git history and its changelog is under `docs/changelog/`.

## License

Code is released under the [MIT License](LICENSE).

## World overhaul and review

The current reef includes refined terrain and materials, species-specific shader animation, accurate animated-body picking, optional sound, keyboard/calm controls, a directory-only mode, and shareable project/section URLs.

- [Changes, asset inventory, measurements and review instructions](output/review/OVERHAUL_REVIEW.md)
- [Independent review and all 20 audit items](output/review/QA_REVIEW.md)
- [Individual creature refinements](output/review/CREATURE_REFINEMENTS.md)

Run `npm run check:content` for content regression checks and `node scripts/validate-creatures.mjs` for sampled animation/terrain clearance checks. `npm run build:standalone` refreshes `Project Reef Preview.html`. `?view=projects` opens the portfolio without constructing the 3D scene.
