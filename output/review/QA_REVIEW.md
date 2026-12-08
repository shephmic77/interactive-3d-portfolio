# Independent Reef review

## Review scope

Review conducted against the comprehensive implementation brief and the exact 20 prior audit recommendations. Content regression checks are automated; browser behavior, visible animation, composition, and scores require observation of the final integrated scene.

## Content regression checks

Run `node scripts/qa-checks.mjs` from the project folder. The initial run passed all seven checks, recorded in `content-regression.json`:

- All 19 original projects retain unique IDs and order.
- Project facts, repository links, tools, and statuses remain unchanged.
- Detailed project content remains unchanged.
- Existing summaries and workflows remain unchanged.
- Every project retains animal identification, detailed content, and a graphic.
- Sunfish, tuna, hammerhead, and sardine mappings remain correct.
- The Resume file is a PDF with the same SHA-256 as the original.

## Browser test plan

1. Open default desktop view, wait for loading completion, inspect errors and measured diagnostics.
2. Rotate through front, both sides, and rear. Inspect mountain hierarchy, coral rooting, wreck contact, sand details, and distant horizon.
3. Watch each creature independently, emphasizing sunfish fins, tuna tail, squid jet/glide/tentacle coordination, ray undulation, turtle strokes, manatee paddle, and sardine school spacing.
4. Select tuna and sunfish in the scene; confirm correct projects. Check every directory entry and its repository target.
5. Check pointer hover while an animal moves beneath a stationary pointer, overlapping animals, occluded animals, drag-versus-click, and touch selection tolerance.
6. Use keyboard only: skip link, directory, project selection, tabs with arrow/Home/End keys, Escape close, and restored focus. Exercise canvas J/K/Enter, camera arrows, zoom, and Home reset.
7. Open a direct project-and-section URL, reload, use browser Back/Forward, close the dialog, and verify URL state.
8. At 390×844 and landscape, inspect camera/fog, interface overlap, all dialog sections, overflow, target size, and navigation.
9. Check Calm water and quality settings persistence, reduced-motion behavior, and interruptible reset.
10. Confirm Resume keyboard access and PDF request; GitHub and LinkedIn links.
11. Confirm audio remains silent before gesture, enabling/volume/mute persistence, and hidden-tab suspension.
12. Compare startup, CPU animation/submission, calls, triangles, texture count, and memory counters at matching viewports/pixel ratio. Do not equate automated browser timings with physical phone performance.

## Initial issues sent for correction

- Resume initially lacked `href`, preventing keyboard focus. Experience agent corrected it with a native asset URL.
- Context-loss handler initially omitted `preventDefault`, preventing restoration. Corrected by experience agent.
- Volume label initially did not reflect restored preferences. Corrected by experience agent.
- Hidden-tab sound initially muted the gain but continued processing. Suspension correction requested.

## Final rendered review

The independent review agent cannot open a browser in its current tool context: browser inventory is empty and opening `iab` returns “Browser is not available.” The parent agent operates the available browser and supplies screenshots and browser evidence. The independent agent reviews those rendered images, source, and measurements. Physical-phone and assistive-technology testing remain distinct from viewport simulation and semantic-code inspection.

## Exact 20-point audit checklist

| # | Original recommendation | Implementation/evidence to verify |
|---|---|---|
| 1 | Staged first frame, lazy content and Resume | Loading feedback precedes dynamic scene construction; PDF URL does not download the file until activation. |
| 2 | GPU motion, shared sardines, adaptive quality | Shader deformation, shared immutable school geometry, adaptive resolution, and manual Low/High settings. CPU profile comparison recorded separately. |
| 3 | Picking, stationary pointer, occlusion | Repeated pointer picking, ordered candidate intersections, terrain occlusion, touch tolerance, and drag rejection. |
| 4 | Keyboard selection, live motion control, calm mode | Canvas J/K/Enter, camera keys, Projects directory, live status, persistent Calm water, reduced-motion preference. |
| 5 | Mobile camera and fog | Portrait-specific field of view/framing and fog beyond the interactive reef. Requires viewport images. |
| 6 | Warm key and cool fill | Distinct directional key/fill with cooler ambient lighting. |
| 7 | Contact shading | Small shared soft-shadow texture conformed to sampled sand beneath landmarks. |
| 8 | Material families | Stone, sand, coral, vegetation, aged wood, cloth, metal, shell, and species-specific skins. |
| 9 | Rock hierarchy | Quieter strata, larger structural planes, lower-frequency fractures, preserved cleft. |
| 10 | Coral colonies | Rear fans and deliberate habitat pockets added to existing branching, plate, tube, and rounded growth. |
| 11 | Horizon band | Fog/background unified and distant low shelves replace the abrupt distant wall. |
| 12 | Surface caustics and shafts | Restrained world-space caustics, reduced shafts, sparse particles; Low mode suppresses caustic contribution and reduces render resolution. |
| 13 | Species motion | Distinct propulsion, flexing fins, paddle/flipper strokes, mantle/arm timing, independent school phases. |
| 14 | Whole-body routes | Padded shader-aware bounds; 181 sampled poses across 180 seconds, 2,447,408 surface probes and 5,649 BVH triangle-pair checks. No sampled contacts, penetration, bottom contact, or envelope errors. Continuous collision guarantees are outside this discrete test. |
| 15 | Refined hover without 12% growth | Soft emissive feedback and anchored species/project labels preserve anatomical proportions. Independent interaction-frame time permits highlights while Calm water pauses swimming. |
| 16 | Interruptible eased camera/window | Short reset/framing easing, controls interrupt camera tween, reduced-motion variant, short dialog entry. |
| 17 | Directory silhouettes and species | Hand-authored species silhouettes and labels for every project. |
| 18 | Visual proof lead | Existing screenshots/art galleries or result graphics placed near the start of each project overview. No facts changed. |
| 19 | Project/section URL and Back | Query-state project/section routing, reload restore, browser history, close/focus restoration. |
| 20 | Optional persistent audio | Original synthesized ambience, explicit gesture unlock, volume/mute persistence, hidden-tab suspension. |

## Source-review findings and corrections

- `src/main.ts`: Calm water must request a frame when selection changes. Experience agent implemented render requests and a short feedback window.
- `src/aquarium.ts`: A frozen simulation time also froze hover interpolation. Corrected with independent interaction-frame delta; the calm-selection validator passes.
- `src/main.ts`: Persisted sound must unlock for keyboard-only visitors as well as pointer gestures. Corrected by experience agent.
- `src/main.ts`: Both top-level and scene cleanup handlers originally disposed audio. Corrected with idempotent cleanup.
- `src/aquarium.ts`: Environment-only cleanup did not dispose creature geometry/materials/custom depth materials. Full unique-resource cleanup is now implemented.
- `src/reef-species.ts`: The tuna initially fell back to the generic fish path because its dedicated outline key was missing. The final directory capture shows a dedicated streamlined tuna/crescent-tail silhouette.

## Independent review of rendered captures

Inspected `after-desktop.jpg`, `after-rear.jpg`, `after-mobile.jpg`, and `after-project.jpg` against the baseline captures.

- The abrupt horizon band is absent. Cooler distant forms and warmer sand/stone produce clearer depth with restrained saturation.
- Larger structural faces and quieter strata make the central cleft and rock masses easier to read. The tall tower retains some rounded tiers; this is still the least convincing major geological form.
- Rear vegetation and coral are visible. Colony spacing preserves open stone and sand, though several small branch models remain simple at close range.
- The shipwreck keeps its ragged identity and reads clearly from the rear. From the portrait default, much of the wreck falls outside the left edge; a modest portrait-only pullback would preserve this landmark better.
- The front mountain foot has a pointed projection and abrupt sand transition. A restrained local scree or sand-bank blend would improve its sense of weight.
- The game window presents Gawain art near the top with readable hierarchy and generous content width. Its identity now connects clearly with the hammerhead.
- Portrait lighting/fog readability is substantially better than the original capture. The controls remain legible and separated from the main reef.

## Creature and route validation review

Independently inspected `scripts/validate-creatures.mjs` and `creature-validation.json`. The validator reconstructs shader positions using the live uniforms, applies articulated world matrices, tests exact BVH triangle intersections and solid-interior ray parity, and compares vertices against actual triangulated sand heights. It also verifies immutable vertex buffers, finite geometry, shader culling envelopes, nonzero motion, and selection feedback while simulation time is paused.

The 180-second run at one-second spacing reports zero contacts, penetrations, bottom contacts, motion errors, or bounds errors. This is strong discrete-time route evidence. It does not prove every instant between samples is clear. GPU motion checks cover 54 nodes; perceived flipper/tail/tentacle motion still requires actual rendered observation.

## Browser evidence reviewed

The parent-operated browser reports are stored in `browser-directory-checks.json` and `browser-mobile-checks.json`. The independent reviewer inspected both reports and the matching project captures:

- All 19 directory selections show the expected project title and a matching `project`/`section` URL.
- Every public repository target matches the original catalog. Engineering correctly has no repository link.
- Eighteen project dialogs expose four sections; the Engineering collection exposes two appropriate sections.
- All 19 dialogs were opened at the mobile viewport with no reported horizontal overflow.
- The mobile Lineup window visibly renders its labeled net-rating bars, values, possession counts, explanatory text, and repository link.
- The updated portrait pullback shows substantially more of the shipwreck and seabed while keeping the reef readable. This resolves the most noticeable mobile composition concern from the first pass.

The `visuals` field in the directory JSON counts raster images. A zero value does not imply an absent chart: the other project graphics use semantic HTML/SVG, as the Lineup screenshot demonstrates.

The final `after-directory.jpg` now shows the actual directory dialog with distinct species silhouettes, readable project names and categories, and visible scrolling.

## Final targeted refinement review

The final desktop, rear, mobile, and individual-creature captures were reviewed after the terrain refinements. The graded five-ring sand bank removes the prominent pointed front transition; the mountain now sits more convincingly in the sand. The asymmetric fractured crown breaks the earlier rounded tower cap. These are visible improvements, sufficient to raise the geometry assessment from 7.8 to 8.1. Some tiered roundness remains a stylistic limitation, rather than an unresolved integration defect.

The full `after-creatures.jpg` atlas shows all 19 project species plus the submarine at a consistent three-quarter angle, with the bottom row fully visible. Distinctive forms include the hammerhead cephalofoil, turtle shell sections/flippers, sunfish clavus and tall fins, tuna crescent tail/finlets, wrasse forehead/lips, lionfish spines, triggerfish pattern, and clownfish bands.

Independently compared the actual rendered pose pairs:

- `squid-pose-a/b.jpg`: the arms change from a broad recovery fan to a streamlined trailing bundle; the mantle silhouette also contracts. Tentacle motion is visually apparent.
- `lineup-pose-a/b.jpg`: the tall upper and lower fins visibly sweep while the body remains comparatively steady.
- `shotmake-pose-a/b.jpg`: the caudal peduncle and crescent tail change their lateral pose, with a relatively stiff forward body.
- `engineering-pose-a/b.jpg`: the sardine's posterior body and forked tail visibly bend between frames.

The pose pairs confirm visible deformation in the renderer. They are still images, so continuous timing and perceived smoothness additionally rely on the parent's live browser observations.

The parent reports that a real overlapping sunfish/whale click exposed an old proxy-box selection error. This was corrected with exact animated-triangle picking using the same shader reconstruction as validation. Retesting selected the sunfish's Lineup window and the tuna's Shot Make window. Keyboard J/Enter opened For the Realm; the directory-only mode created no canvas.

The Resume response was verified as HTTP 200, `application/pdf`, 132,199 bytes, with an unchanged original hash. The browser's download observer did not complete, so a saved file landing in the user's Downloads folder is not claimed as verified.

## Quality scores from the available evidence

These are review judgments, not automated pass marks. Scores reflect the final rendered captures, paired motion frames, source inspection, measurements, and parent-operated browser evidence. The independent browser limitation remains described above.

| Category | Score / 10 | Evidence and practical limit |
|---|---:|---|
| Geometry and modeling | 8.1 | Larger structural faces, a fractured asymmetric crown, distinct anatomy, and the graded sand-bank transition are visible improvements. Some tower tiers remain rounded. |
| Environmental composition | 8.2 | Front and rear have readable focal hierarchy; the revised portrait pullback restores the wreck and more sand. |
| Material quality | 8.2 | Controlled stone/sand, wood/cloth/metal, growth, and species skins respond differently without generic gloss. |
| Lighting and atmosphere | 8.3 | Warm foreground/cool depth and removal of the horizon band improve clarity; fog remains restrained. |
| Creature design | 8.0 | All 20 atlas subjects inspected; species-specific silhouettes, fins, facial features, and coloration remain recognizable within the faceted style. |
| Animation quality | 8.2 | Actual squid, sunfish, tuna, and sardine pose pairs show clear coordinated deformation; 54 shader nodes and sampled routes pass validation. Continuous timing relies partly on the parent's live observation. |
| Artistic consistency | 8.4 | Faceted modeling, muted palette, peaceful atmosphere, and sea-themed interface remain cohesive. |
| Environmental storytelling | 8.0 | Ragged wreck, rooted marine growth, anchor/chain, scattered timbers, and smaller seabed discoveries support its age. Close-up prop review remains useful. |
| Interactivity | 8.4 | Exact animated-triangle picking corrected an observed overlap failure; sunfish/tuna selection, keyboard opening, shareable state, and all 19 directory dialogs were retested. |
| Portfolio presentation | 8.4 | Clear introductions, early game artwork/results graphics, readable tabs, matching species identities, and unchanged factual content. |
| Accessibility | 8.2 | Semantic dialogs/tabs, native Resume link, focus handling, keyboard controls, calm mode and directory-only fallback. Physical touch and screen-reader testing remain unverified. |
| Performance | 8.3 | Final browser construction 1.255 s versus 1.899 s baseline; animation 0.10 ms, total CPU 1.28 ms, GPU timer 2.2 ms, p95 frame 7 ms, 141 draw calls and 227,038 triangles. Draw calls increased; these automated-browser measurements do not establish physical mobile performance. |

## Remaining practical limits

- No physical-phone, Safari/iOS, or assistive-screen-reader session was available. Mobile checks simulate viewport size.
- Independent review used actual rendered captures and parent browser evidence because the child browser context has no enabled browser.
- Route checks sample at one-second intervals; they do not prove continuous collision clearance at every intermediate instant.
- The Resume endpoint and PDF integrity pass; completion of the browser-managed save was not observed.
- Some rock tiers and smaller coral branches retain their deliberately simple procedural construction. These are the strongest candidates for a future close-up modeling pass.
- Optional audio behavior is implemented and source-reviewed; subjective listening quality requires a listening session.
