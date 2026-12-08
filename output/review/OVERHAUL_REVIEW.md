# Project Reef overhaul

This report records the implementation reviewed on `codex/reef-world-overhaul` at checkpoint `1055ed7`. The pre-overhaul checkpoint is `e1d7669`. The user subsequently authorized publication to the existing GitHub repository and Vercel production site.

## Run and review

From `C:\Users\mikey\Documents\ChatGPT\3dportfolio`:

```powershell
npm install
npm run dev -- --port 5174
```

Open `http://127.0.0.1:5174/`. The running production preview is `http://127.0.0.1:4173/`.

For a fresh production preview, run `npm run build`, then `npm run preview -- --port 4173`. The self-contained `Project Reef Preview.html` in the project folder also includes the artwork and Resume. Rebuild it with `npm run build:standalone`.

Useful review addresses:

- `/?view=projects`: every project without constructing a WebGL scene.
- `/?project=game&section=overview`: directly shareable project introduction.
- `/?project=shotmake&section=results`: directly shareable results section.
- `/?debug`: live CPU, frame, GPU-timer and rendering statistics.
- On the development server, `/output/review/creatures-after.html`: isolated, playable creature inventory. Add `?animal=purchase`, `?animal=lineup`, or `?animal=shotmake`. The slider scrubs the actual animation. `&angle=top` and `&angle=front` support additional anatomy views.

## Major changes

- **Geology and ground:** retained the mountain, cleft and recognizable massing; replaced even high-frequency noise with larger tilted structural faces, quieter strata, an asymmetric crown and a selective crown fracture. A five-ring irregular sand bank now grades into sampled seabed heights. Gentle dunes and restrained color variation replace the tall polygonal bank edge.
- **Habitats:** existing branching, plate, sponge, mound and leafy colonies retain their rooted placements. Coral and greenery now use distinct materials. Leaf tips sway from anchored roots in the shader, while hard coral remains static. Rear sea-fan gardens, seagrass pockets, shells and starfish reward rotating the scene.
- **Wreck and props:** retained exposed ribs, missing boards, frayed sails and the tilted vessel. Timber, cloth, marine growth and chest fittings now have distinct material responses. Added an anchor, short chain and fallen timbers, seated to sampled ground. Contact shading follows the sand surface.
- **Creatures:** all 19 project species and the submarine received deliberate anatomy, material or rig refinements. See [the individual inventory](CREATURE_REFINEMENTS.md). Flexible ray/sunfish fins, coordinated turtle/manatee strokes, squid jet/glide timing, stiff tuna propulsion and phased sardine motion replace uniform movement.
- **Rendering:** warm upper light, cool fill, restrained world-space surface caustics, depth attenuation, softer shafts and a unified background/fog transition preserve the faceted style. No bloom/composer was added: the surface effects and contact shading provide depth without full-screen render targets.
- **Interaction:** animated-body triangle picking follows the same equations as the swim shader after a broad bounds check. This fixes the observed sunfish/whale overlap mis-selection. Stationary-pointer checks, anchored species/project labels, subtle skin highlights, touch tolerance and keyboard animal selection replace uniform hover growth.
- **Portfolio:** species silhouettes connect the directory with the scene. Project windows lead with existing artwork or results graphics, retain factual content, expose project/section URLs, support Back/Forward and restore focus. Portrait framing/fog and landscape layouts were checked.
- **Comfort:** live reduced-motion handling, Calm water, remembered quality/audio preferences, keyboard controls and a directory-only mode make exploration optional. Audio is original quiet synthesized ambience and short cues, silent until a gesture; hidden pages suspend it.
- **Performance:** GPU body/arm/fin deformation, shared sardine geometry, BVH terrain queries, staged scene construction, adaptive resolution, paused hidden/modal work and complete idempotent resource disposal.

## Measured comparisons

The browser measurements use the automated Chromium preview at pixel ratio 1. These establish a reproducible local comparison, not performance promises for a physical phone or a particular desktop GPU. Draw counts vary with animal positions and camera visibility.

| Browser metric | Before | Final observed |
|---|---:|---:|
| Desktop scene construction | 1,898.5 ms | 1,254.8 ms |
| CPU update plus render submission | 6.42 ms | 1.28 ms |
| Median / p95 frame interval | 6.9 / 7.0 ms | 6.9 / 7.0 ms |
| Draw calls at observed default pose | 102 | 141 |
| Visible triangles | 234,826 | 227,038 |
| Uploaded geometries / textures | 122 / 4 | 142 / 3 |
| GPU timer | Not recorded | 2.2 ms, extension supported |

At the portrait viewport, the final observation recorded construction 1,305.3 ms, animation 0.10 ms, total CPU 1.21 ms and GPU 2.45 ms. The automated preview ran at approximately 144 submitted frames per second. This is not a physical-phone 144 FPS claim. Original mobile rolling timing samples were taken soon after resizing, so a precise mobile speedup is not asserted.

The repeatable Node CPU-only comparison (`node scripts/profile-scene.mjs`) recorded construction 2,192.1 → 1,631.4 ms, median animation 3.346 → 0.063 ms and p95 animation 4.370 → 0.138 ms. Node uses a stubbed canvas and does not render. Full-scene triangles are 235,006 → 229,854; unique geometry attributes/index storage is 25,370,024 → 25,152,084 bytes. Base-level RGBA texture storage is approximately 196,608 → 135,168 bytes, excluding mipmaps, drivers and BVH memory. The test deliberately imports isolated before/after copies of Three and may print its multiple-instance warning; the application has one Three version.

The extra material separation, articulated parts and habitat details increase draw calls. The measured CPU reduction and small texture footprint offset some of that cost; quality settings reduce resolution and surface effects on weaker devices. Physical-device sustained/thermal tests remain necessary.

## Verification

- `npm run build`: TypeScript and production Vite build passed.
- `npm run check:content`: seven checks passed; all 19 IDs, order, project facts, details, summaries, repository links and original Resume bytes are preserved.
- `node scripts/validate-creatures.mjs`: 181 poses over 180 seconds; 2,447,408 animated surface probes, 5,649 exact triangle comparisons; zero rock/wreck contacts, sand penetrations, invalid vertices, shader-motion or envelope failures. Buffers remain immutable and calm-mode highlight works. This is discrete sampling, not continuous collision proof.
- `node scripts/profile-scene.mjs`: before/after cost inventory and cleanup check passed. Disposal releases 142 geometries, 168 materials including depth variants, and three textures; a second call causes no duplicate geometry disposal. Scene references are cleared.
- Browser: all 19 directory projects opened correctly at desktop and 390 × 844, with no mobile horizontal overflow. Direct section reload, Back/Forward, tab arrow keys, canvas J/Enter and directory-only mode were exercised. Landscape 844 × 390 has no page overflow.
- Actual scene clicks: overlapping sunfish → **Lineup Impact Explorer**; tuna → **NBA Shot Make Probability Model**. The overlap defect was found, corrected and retested in the rendered scene.
- Rendered motion: paired frames show squid tentacles spreading/curling then trailing, opposed sunfish fins, tuna caudal movement and sardine tail movement. The isolated inventory uses the production geometry, materials and shader animations.
- Resume: served URL returns HTTP 200, `application/pdf`, 132,199 bytes. Production and original PDF SHA-256 match: `EDC29054381AA522DF83D115E263B0CEF03762115F54FB75436B842E8DEA5D6F`. The native link is keyboard accessible. The browser download-event observer stalled, so its completed saved-file event is unverified.
- GitHub and LinkedIn are present in About me. Final browser inspection reported no console errors or warnings.

The independent reviewer inspected saved renders and test evidence because its own browser connection was unavailable. Its category scores and the exact 20-point audit checklist are in [QA_REVIEW.md](QA_REVIEW.md). Independent screenshot review and parent-operated live browser testing are distinguished there.

## Asset inventory

| Existing asset family | Treatment |
|---|---|
| Central mountain, crown, opening and recesses | Structural/strata refinement, selective fracture, stone material, BVH acceleration; opening preserved |
| Foot rocks and scree | Retained smaller fractured forms; coordinated stone material and graded sand connection |
| Island sand bank | Rebuilt as five irregular rings with sampled ground contact and gentle dunes |
| Surrounding seabed | Existing polar terrain retained, dune/ripple elevations and sand/depth material refined |
| Branching coral | Existing rooted branching colonies retained; coral shading and controlled palette |
| Tube sponges | Open tube/rim/interior forms retained; material separation and graded light |
| Plate coral | Layered scalloped forms retained; coral material and sheltered attachment |
| Rounded colonies | Existing clustered mound forms retained; coordinated material treatment |
| Leafy marine growth | Rooted GPU tip sway and dedicated leaf material; hard coral remains static |
| Ship hull, ribs, rails, masts, sail scraps and rigging | Retained damaged construction; separate wood/cloth/growth responses and conforming contact shade |
| Treasure chest, lock and bands | Original construction retained; wood/brass material separation and ground contact |
| Distant reefs | Existing 35 distant forms retained, layered atmospheric colors and fog integration |
| Light shafts and 185 motes | Lower shaft opacity, fading texture and sparse current motion; no particle expansion |
| All 19 animal species plus About me submarine | Individual inventory in CREATURE_REFINEMENTS.md; 27 actors including eight sardines |

| Newly introduced detail | Placement / cost approach |
|---|---|
| Rear fan gardens | Up to 12 fans in four surface-sampled colonies, merged coral geometry |
| Seagrass | Five individually phased patches, grounded to sampled sand |
| Shells and starfish | 21 small shells and seven starfish in selected pockets; shared merged shell material |
| Wreck anchor and chain | Grounded corroded-metal forms; 11 chain links merged |
| Fallen timbers | Three restrained debris pieces following the wreck setting |
| Contact shading | Small generated 32 × 32 RGBA texture (4 KiB) on conforming patches |

Detailed per-creature and environment triangle/mesh counts are in `source-performance.json`. No purchased, downloaded stock, photographic texture, HDR or glTF model was introduced.

## Architecture and dependencies

Three.js **0.180.0**, TypeScript and Vite remain. New runtime dependency: **three-mesh-bvh 0.10.0**, compatible with Three ≥ 0.159.0. It accelerates static terrain queries; animated creature picking uses shared CPU equivalents of the vertex shaders. New modules separate environment, picking, audio, species artwork and BVH setup. Project windows and the procedural scene are dynamically imported. Existing project data and artwork remain unchanged.

Relevant installed skills were consulted across the team: geometry, materials, textures, shaders, lighting, animation, interaction, performance, postprocessing, asset pipeline, frontend design, GSAP timeline, editorial portfolio chapters, game audio feedback, web design guidelines and webapp testing. Native interruptible easing was retained rather than adding an animation dependency for one camera transition. No engine/framework migration occurred.

## Comparisons and remaining limits

Paired captures: `before/after-desktop.jpg`, `before/after-side.jpg`, `before/after-rear.jpg`, `before/after-mobile.jpg`, `before/after-directory.jpg`, `before/after-project.jpg`, and `before/after-creatures.jpg`. Isolated motion pairs are `squid-pose-a/b.jpg`, `lineup-pose-a/b.jpg`, `shotmake-pose-a/b.jpg` and `engineering-pose-a/b.jpg`.

The main remaining artistic limitation is the deliberately stylized, partly rounded tower profile and simple small coral branch structures at close range. Real phone touch/thermal behavior, Safari/Firefox, screen-reader output and subjective audio listening were not tested. GPU measurements describe the available automated renderer. Continuous collision and complete pairwise animal collision avoidance are not proven by the terrain/wreck validator. Some project media are diagrams/results rather than application screenshots, matching the existing evidence. The game repository's existing private-access notice is preserved.

The production engine chunk still triggers Vite's advisory 500 kB warning (about 175 kB gzip). Large project artwork is requested when its dialog is opened, and the scene adds about 55 kB gzip. Further engine splitting would chiefly improve caching; it would not remove the engine bytes required to render the reef.
