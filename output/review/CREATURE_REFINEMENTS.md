# Creature refinement and verification

All 19 project mappings remain intact. The scene has 27 actors including the eight-member sardine school and About me submarine. Existing faceted vertex colors and relative animal scales are retained.

| Animal | Individual anatomy or material refinement | Movement |
|---|---|---|
| Whale shark | Closed blunt forehead, wide frontal mouth, attached caudal keels; existing sampled gills and spots retained | Stable head, slower posterior wave with recovery envelope |
| Hammerhead | Wider swept cephalofoil, relocated attached lateral eyes, five curved gill slits on each side | Posterior propulsion, tangent-based turning, restrained banking |
| Sea turtle | Separate scuted carapace material and short hooked beak with jaw seam | Coordinated front-flipper power and recovery, quiet rear steering |
| Manatee | Reference-shaped barrel, whiskered split muzzle and paddle tail retained; named tail/flipper rig | Slow dorsoventral paddle beats and reduced flipper effort during glides |
| Manta ray | Thicker central disc, five ventral gills on each side; cephalic lobes retained | Flexible wings with a delayed tip wave, small root strokes, trailing tail |
| Jellyfish | Smoother color variation, four inner mantle lobes, translucent bell | Bell contractions and tapered trailing arms |
| Sailfish | Curved shoulder operculum crease; bill, sail ribs and pelvic appendages retained | Quieter head, increasing caudal wave |
| Ocean sunfish | Upper/lower lips around the mouth; scalloped clavus retained | Opposed dorsal/anal sculling with flexible tips and a stable disc |
| Bluefin tuna | Added narrow peduncle keels; crescent tail, curved gill cover and finlets retained | Fast stiff-bodied caudal strokes |
| Squid | Two distal tentacle clubs, denser tapered arm sections, flexible mantle fins | Mantle squeeze synchronized to jet acceleration; delayed trailing tentacles and relaxed glide finning |
| Mahi-mahi | Fitted curved operculum behind the eye; blunt forehead and long dorsal retained | Lower body amplitude with caudal thrust |
| Dumbo octopus | Scalloped web joins the eight arm roots | Ear-fin strokes, curling arms and subtle mantle buoyancy |
| Lionfish | Existing individually scalloped fans and dorsal rays retained; fan roots explicitly articulated | Slow paired fan sculling and gentle tail movement |
| Longnose butterflyfish | Curved opercular crease and independently rooted pectorals; long narrow snout retained | Stiff body, active pectoral flutter and light tail strokes |
| Longhorn cowfish | Shoulder crease and independently rooted steering fins; horns retained | Armored body stays stable while tail and pectorals move |
| Napoleon wrasse | Broad fitted opercular crease beneath the hump; thick lips retained | Rounded-tail wave and coordinated pectoral rowing |
| Clown triggerfish | Curved gill cover and independently attached pectorals; existing white spots and purple margins retained | Stiffer trunk and active steering-fin strokes |
| Clownfish | Curved opercular crease and separate pectorals; black-edged fins and three bands retained | Small rapid strokes with a quiet head |
| Sardine school | Narrower caudal peduncle and paired shoulder creases; one immutable geometry shared by all eight members | Phase-offset fast tail strokes, fixed school-frame formation |
| Yellow submarine | Separate reflective porthole glass and named propeller | Slow propeller rotation and restrained current drift |

Body, fin and arm displacement runs in vertex shaders. Flat normals follow displaced view-space positions through Three's flat-shading pipeline. Matching depth displacement and expanded culling bounds are provided. Selection changes a small emissive skin response without enlarging the animal.

`getCreaturePosition(key, target?)`, `getCreatureBounds(key, target?)`, and `getCreatureDiagnostics()` expose review/focus data. `engineering` resolves to the first sardine. `animate(elapsed, frameDelta?)` accepts a separate real frame delta for hover response when motion is frozen.

Run `node scripts/validate-creatures.mjs`. The saved JSON records geometry finiteness, immutable buffers, independently moving shader nodes, calm selection feedback, full articulated proxy coverage, and route checks. Each candidate surface is reconstructed with the same deformation equations as the shader. Exact BVH triangle intersection catches fins crossing an obstacle even when their vertices lie on either side; solid-interior parity also checks geometric vertices. Bottom vertices are compared to actual triangulated sand heights.

The 180-second test samples poses every second. The checked version recorded 2,447,408 animated surface probes and 5,649 exact triangle comparisons, with no rock/wreck intersections, sand penetrations, or envelope errors. This is a discrete trajectory test, not a continuous collision proof. Actual rendered silhouette and perceived swimming quality require the browser review separately. Production TypeScript/Vite build passes.
