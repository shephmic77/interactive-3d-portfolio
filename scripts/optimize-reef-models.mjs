// Re-encodes a reef GLB exported from Blender (reef_scene_no_sub.glb, coral_kit.glb) for the web, without changing
// how it renders (round 5 #41: reef 4.02 MB → 2.74 MB, coral kit 374 kB → 194 kB, pixel-checked with check:visual).
//   node scripts/optimize-reef-models.mjs <in.glb> <out.glb> [mode]
// mode "nf" (default): normals stored as 8-bit octahedral (meshopt filter, error < 1.2°); positions, colours and
// indices are kept bit-exact. Mode "x": everything bit-exact, meshopt re-encode only.
// Positions are never quantized: reef-rock.ts and reef-dressing.ts read and edit them in model units.
import { NodeIO, VertexLayout } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { quantize } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { writeFile, readFile } from 'node:fs/promises';
const [,, input, output, mode = 'nf'] = process.argv;
if (!input || !output) { console.error('usage: node scripts/optimize-reef-models.mjs <in.glb> <out.glb> [nf|x]'); process.exit(1); }
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
// INDICES mode keeps every triangle's vertex order exactly (TRIANGLES mode rotates some triangles).
const encoder = Object.create(MeshoptEncoder);
encoder.encodeGltfBuffer = (src, count, size, m, filter) => MeshoptEncoder.encodeGltfBuffer(src, count, size, m === 'TRIANGLES' ? 'INDICES' : m, filter);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': encoder });
io.setVertexLayout(VertexLayout.SEPARATE);
const doc = await io.read(input);
if (mode.includes('n')) await doc.transform(quantize({ pattern: /^NORMAL$/, quantizeNormal: 8 }));
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: mode.includes('f') ? EXTMeshoptCompression.EncoderMethod.FILTER : EXTMeshoptCompression.EncoderMethod.QUANTIZE });
const glb = await io.writeBinary(doc);
const view = new DataView(glb.buffer, glb.byteOffset), jsonLength = view.getUint32(12, true);
const json = JSON.parse(new TextDecoder().decode(glb.subarray(20, 20 + jsonLength)));
// Keep the source file's accessor min/max: three.js builds bounding boxes from them, and Blender wrote them
// from the unfiltered values, so recomputed bounds would differ in the last digits and nudge placement code.
const src = await readFile(input), srcJson = JSON.parse(new TextDecoder().decode(src.subarray(20, 20 + new DataView(src.buffer, src.byteOffset).getUint32(12, true))));
const bounds = new Map();
srcJson.meshes.forEach(m => m.primitives.forEach((p, i) => Object.entries(p.attributes).forEach(([k, a]) => bounds.set(`${m.name}/${i}/${k}`, srcJson.accessors[a]))));
json.meshes.forEach(m => m.primitives.forEach((p, i) => Object.entries(p.attributes).forEach(([k, a]) => {
  const before = bounds.get(`${m.name}/${i}/${k}`), acc = json.accessors[a];
  if (before?.min && acc.min && !acc.normalized && acc.componentType === before.componentType) { acc.min = before.min; acc.max = before.max; }
})));
for (const bv of json.bufferViews) { const ext = bv.extensions?.EXT_meshopt_compression; if (ext?.mode === 'TRIANGLES') ext.mode = 'INDICES'; }
let text = new TextEncoder().encode(JSON.stringify(json)); const padded = new Uint8Array(Math.ceil(text.length / 4) * 4).fill(0x20); padded.set(text);
const rest = glb.subarray(20 + jsonLength), out = new Uint8Array(20 + padded.length + rest.length), ov = new DataView(out.buffer);
ov.setUint32(0, 0x46546C67, true); ov.setUint32(4, 2, true); ov.setUint32(8, out.length, true); ov.setUint32(12, padded.length, true); ov.setUint32(16, 0x4E4F534A, true);
out.set(padded, 20); out.set(rest, 20 + padded.length);
await writeFile(output, out);
console.log(`${input} → ${output}: ${(src.length / 1024).toFixed(0)} kB → ${(out.length / 1024).toFixed(0)} kB`);
