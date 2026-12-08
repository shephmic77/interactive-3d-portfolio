import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Reef palette shared by the environment pass. All effects retain the existing faceted geometry. */
export const reefPalette = {
  water: '#1d6479', stone: '#bd9d79', sand: '#e5d5a6', wood: '#626450',
  coral: '#b57b79', fan: '#9b7d99', leaf: '#658c6c', metal: '#59696a',
};

type Surface = 'stone' | 'sand' | 'wood' | 'cloth' | 'coral' | 'leaf' | 'metal' | 'shell';
type Geometry = THREE.BufferGeometry;
type Point = [number, number, number];
const hash = (n: number) => THREE.MathUtils.euclideanModulo(Math.sin(n * 127.1 + 311.7) * 43758.5453, 1);
const currentTime = { value: 0 };
const causticStrength = { value: 1 };
const up = new THREE.Vector3(0, 1, 0);

/** Create once per scene and reuse. No photographic maps, render targets or external assets. */
export function createReefMaterials() {
  const settings: Record<Surface, { roughness: number; metalness: number; caustics: number }> = {
    stone: { roughness: .97, metalness: 0, caustics: .048 },
    sand: { roughness: 1, metalness: 0, caustics: .065 },
    wood: { roughness: .91, metalness: 0, caustics: .028 },
    cloth: { roughness: 1, metalness: 0, caustics: .018 },
    coral: { roughness: .77, metalness: 0, caustics: .035 },
    leaf: { roughness: .66, metalness: 0, caustics: .024 },
    metal: { roughness: .70, metalness: .36, caustics: .025 },
    shell: { roughness: .61, metalness: 0, caustics: .038 },
  };
  const materials = {} as Record<Surface, THREE.MeshStandardMaterial>;
  for (const [kind, values] of Object.entries(settings) as [Surface, typeof settings[Surface]][]) {
    const material = new THREE.MeshStandardMaterial({
      vertexColors: true, flatShading: true, roughness: values.roughness,
      metalness: values.metalness, side: THREE.DoubleSide,
    });
    material.name = 'reef-' + kind;
    material.onBeforeCompile = shader => {
      shader.uniforms.reefTime = currentTime;
      shader.uniforms.reefCaustics = causticStrength;
      shader.vertexShader = 'varying vec3 reefWorldPosition;\n' + shader.vertexShader;
      if(kind==='leaf'){
        shader.vertexShader='attribute float reefFlex; uniform float reefTime;\n'+shader.vertexShader;
        shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
          float currentPhase=reefTime*.73+position.x*.9+position.z*.7;
          transformed.x += reefFlex*.038*sin(currentPhase);
          transformed.z += reefFlex*.019*cos(currentPhase*.79+.6);
        `);
      }
      shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', `
        #include <project_vertex>
        reefWorldPosition = (modelMatrix * vec4(transformed, 1.0)).xyz;
      `);
      shader.fragmentShader = `
        varying vec3 reefWorldPosition;
        uniform float reefTime;
        uniform float reefCaustics;
      ` + shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
        vec2 reefP = reefWorldPosition.xz * .43;
        float reefT = reefTime * .19;
        float reefWave = sin(reefP.x + sin(reefP.y * 1.37 + reefT) * 1.1 - reefT)
          + sin(reefP.y * 1.23 + sin(reefP.x * .81 - reefT) * 1.05 + reefT * .74);
        float reefLight = pow(max(0.0, 1.0 - abs(reefWave) * 1.8), 4.0);
        float reefUpward = abs(normalize(cross(dFdx(reefWorldPosition), dFdy(reefWorldPosition))).y);
        float reefDepth = 1.0 - smoothstep(0.0, 42.0, reefWorldPosition.y);
        outgoingLight += diffuseColor.rgb * reefLight * reefUpward * reefDepth
          * ${values.caustics.toFixed(3)} * reefCaustics;
        float reefAbsorption = (1.0 - smoothstep(-5.0, 9.0, reefWorldPosition.y)) * .055;
        outgoingLight = mix(outgoingLight, outgoingLight * vec3(.78, .95, 1.02), reefAbsorption);
        #include <opaque_fragment>
      `);
    };
    material.customProgramCacheKey = () => 'reef-surface-v1-' + kind;
    materials[kind] = material;
  }
  return materials;
}

/** Low-frequency, layered stone colors replace per-triangle noise without smoothing the facets. */
export function reefStoneColor(x: number, y: number, z: number, face: number) {
  const strata = .5 + .18 * Math.sin(y * 2.2 + x * .33 - z * .17);
  const warm = new THREE.Color('#ddba8d');
  const cool = new THREE.Color('#937f69');
  const stone = cool.lerp(warm, strata);
  const seam = Math.pow(Math.max(0, Math.cos(y * 3.8 + x * .25 - z * .17)), 12) * .11;
  const sheltered = (1 - THREE.MathUtils.smoothstep(Math.abs(x + .4), .35, 1.6)) * .08;
  const growth = Math.max(0, Math.sin(x * .8 + z * 1.1) * Math.sin(y * .7 - z * .3)) * .12;
  return stone.lerp(new THREE.Color('#71826a'), growth)
    .multiplyScalar(1 - seam - sheltered + (hash(face * .39) - .5) * .045);
}

/** Soft dunes and ripples remain underneath the substrate's larger faceted forms. */
export function refineSandGeometry(geometry: Geometry, islandPad = false) {
  const positions = geometry.getAttribute('position');
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i), y = positions.getY(i), z = positions.getZ(i);
    if (islandPad && y < .3) continue;
    const scale = islandPad ? 3.4 : 1;
    const px = x * scale, pz = z * scale;
    const distance = Math.hypot(px, pz);
    const taper = 1 - THREE.MathUtils.smoothstep(distance, 44, 90);
    const dunes = .24 * Math.sin(px * .17 + pz * .08) * Math.cos(pz * .13)
      + .06 * Math.sin(px * .78 + pz * .16 + .3 * Math.sin(pz * .34));
    positions.setY(i, y + dunes * taper / (islandPad ? 4.2 : 1));
  }
  positions.needsUpdate = true;
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
}

function painted(geometry: Geometry, hex: string, amount = .04) {
  const output = geometry.index ? geometry.toNonIndexed() : geometry;
  if (output !== geometry) geometry.dispose();
  const positions = output.getAttribute('position');
  const colors = new Float32Array(positions.count * 3);
  const base = new THREE.Color(hex);
  for (let i = 0; i < positions.count; i += 3) {
    const shade = 1 + (hash(i * .71) - .5) * amount;
    for (let j = 0; j < 3; j++) {
      colors[(i + j) * 3] = base.r * shade;
      colors[(i + j) * 3 + 1] = base.g * shade;
      colors[(i + j) * 3 + 2] = base.b * shade;
    }
  }
  output.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  output.deleteAttribute('uv');
  output.computeVertexNormals();
  return output;
}

function tube(from: Point, to: Point, radius: number, tip: number, color: string) {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
  const vector = b.clone().sub(a);
  const geometry = new THREE.CylinderGeometry(tip, radius, vector.length(), 6, 1);
  geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, vector.normalize()));
  geometry.translate(...a.add(b).multiplyScalar(.5).toArray() as Point);
  return painted(geometry, color);
}

function combine(parts: Geometry[], material: THREE.Material, name: string) {
  if(material.name==='reef-leaf')for(const part of parts)part.setAttribute('reefFlex',
    new THREE.Float32BufferAttribute(new Float32Array(part.getAttribute('position').count),1));
  const geometry = mergeGeometries(parts, false)!;
  for (const part of parts) part.dispose();
  geometry.computeBoundingSphere();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  return mesh;
}

/** Quiet, branching sea fans use a shared planar growth structure with natural fork taper. */
function seaFan(seed: number, color: string) {
  const parts: Geometry[] = [tube([0, -.08, 0], [0, .47, 0], .068, .048, color)];
  for (let branch = -2; branch <= 2; branch++) {
    const elbow: Point = [branch * .17, .66 + .10 * hash(seed + branch), .02];
    parts.push(tube([0, .28, 0], elbow, .044, .026, color));
    for (let twig = -1; twig <= 1; twig++) {
      const tip: Point = [elbow[0] + twig * .20 + branch * .08,
        elbow[1] + .28 + hash(seed * 2 + twig) * .24, .015 * twig];
      parts.push(tube(elbow, tip, .025, .010, color));
    }
  }
  return parts;
}

function starfish(radius: number, color: string) {
  const ring: THREE.Vector3[] = [];
  for (let i = 0; i < 10; i++) {
    const angle = i * Math.PI / 5;
    const r = i % 2 ? radius * .37 : radius;
    ring.push(new THREE.Vector3(Math.cos(angle) * r, .015, Math.sin(angle) * r));
  }
  const vertices: THREE.Vector3[] = [];
  const crown = new THREE.Vector3(0, .10, 0);
  for (let i = 0; i < ring.length; i++) vertices.push(crown, ring[(i + 1) % 10], ring[i]);
  return painted(new THREE.BufferGeometry().setFromPoints(vertices), color);
}

function shell(radius: number) {
  const points: THREE.Vector3[] = [];
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * Math.PI, b = (i + 1) / 10 * Math.PI;
    const middle = new THREE.Vector3(0, .055, 0);
    points.push(middle, new THREE.Vector3(Math.cos(b) * radius, .035, Math.sin(b) * radius),
      new THREE.Vector3(Math.cos(a) * radius, .035, Math.sin(a) * radius));
  }
  return painted(new THREE.BufferGeometry().setFromPoints(points), '#d4c0a6', .08);
}

function contactTexture() {
  const size = 32, bytes = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const distance = Math.hypot((x + .5) / size * 2 - 1, (y + .5) / size * 2 - 1);
    const i = (x + size * y) * 4;
    bytes[i] = 16; bytes[i + 1] = 35; bytes[i + 2] = 36;
    bytes[i + 3] = Math.round(Math.max(0, 1 - distance) ** 1.9 * 120);
  }
  const texture = new THREE.DataTexture(bytes, size, size, THREE.RGBAFormat);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/** Sort merged growth faces into two contiguous material ranges, preserving just two draw calls. */
function separateGrowthMaterials(mesh: THREE.Mesh, coral: THREE.Material, leaf: THREE.Material) {
  const source = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry;
  const colors = source.getAttribute('color');
  if (!colors) return;
  const ranges: number[][] = [[], []];
  for (let i = 0; i < colors.count; i += 3) {
    const green = colors.getY(i) > colors.getX(i) * 1.05 && colors.getY(i) > colors.getZ(i) * .96;
    ranges[green ? 1 : 0].push(i, i + 1, i + 2);
  }
  const order = [...ranges[0], ...ranges[1]];
  const geometry = new THREE.BufferGeometry();
  for (const [name, attribute] of Object.entries(source.attributes)) {
    const values = new Float32Array(attribute.count * attribute.itemSize);
    for (let i = 0; i < order.length; i++) for (let component = 0; component < attribute.itemSize; component++) {
      values[i * attribute.itemSize + component] = attribute.array[order[i] * attribute.itemSize + component];
    }
    geometry.setAttribute(name, new THREE.BufferAttribute(values, attribute.itemSize));
  }
  geometry.addGroup(0, ranges[0].length, 0);
  geometry.addGroup(ranges[0].length, ranges[1].length, 1);
  geometry.computeBoundingSphere();
  mesh.geometry.dispose();
  if (source !== mesh.geometry) source.dispose();
  mesh.geometry = geometry;
  mesh.material = [coral, leaf];
}

/** Keep the original vertex-painted damage, with distinct cloth, timber, growth and fittings. */
function separatePropMaterials(mesh: THREE.Mesh, materials: THREE.Material[], chest = false) {
  const original = mesh.geometry;
  const source = original.index ? original.toNonIndexed() : original;
  const colors = source.getAttribute('color'), positions = source.getAttribute('position');
  if (!colors) return;
  const ranges: number[][] = materials.map(() => []);
  for (let i = 0; i < positions.count; i += 3) {
    const r=colors.getX(i),g=colors.getY(i),b=colors.getZ(i);
    const y=(positions.getY(i)+positions.getY(i+1)+positions.getY(i+2))/3;
    const index=chest ? (g>b*2.8&&r<g*2.1?1:0)
      : y>2.3&&g>r*.94 ? 1 : g>r*1.12&&g>b*1.04 ? 2 : 0;
    ranges[index].push(i,i+1,i+2);
  }
  const geometry=new THREE.BufferGeometry(),order=ranges.flat();
  for(const [name,attribute] of Object.entries(source.attributes)){
    const values=new Float32Array(order.length*attribute.itemSize);
    for(let i=0;i<order.length;i++)for(let c=0;c<attribute.itemSize;c++)
      values[i*attribute.itemSize+c]=attribute.array[order[i]*attribute.itemSize+c];
    geometry.setAttribute(name,new THREE.BufferAttribute(values,attribute.itemSize));
  }
  let offset=0;
  ranges.forEach((range,index)=>{if(range.length)geometry.addGroup(offset,range.length,index);offset+=range.length;});
  geometry.computeBoundingBox();geometry.computeBoundingSphere();
  if(materials.some(material=>material.name==='reef-leaf'))geometry.setAttribute('reefFlex',
    new THREE.Float32BufferAttribute(new Float32Array(positions.count),1));
  original.dispose();if(source!==original)source.dispose();
  mesh.geometry=geometry;mesh.material=materials;
}

export type ReefEnvironmentTargets = {
  seabed: THREE.Mesh;
  island: THREE.Group;
  sand: THREE.Mesh;
  mountain: THREE.Mesh;
  growth?: THREE.Mesh;
  rubble?: THREE.Mesh;
  wreck: THREE.Group;
  wreckMesh: THREE.Mesh;
  chest: THREE.Mesh;
  distantReefs?: THREE.Mesh;
  shafts?: THREE.Group;
};

/** Enhances existing landmarks and adds a few purposeful discoveries around the rear and wreck. */
export function polishReefEnvironment(scene: THREE.Scene, targets: ReefEnvironmentTargets) {
  const materials = createReefMaterials();
  targets.seabed.name = 'seabed'; targets.seabed.material = materials.sand;
  targets.island.name = 'island'; targets.sand.name = 'sand-bank'; targets.sand.material = materials.sand;
  targets.mountain.name = 'mountain'; targets.mountain.material = materials.stone;
  targets.wreck.name = 'shipwreck'; targets.wreckMesh.name = 'wreck-hull';
  separatePropMaterials(targets.wreckMesh,[materials.wood,materials.cloth,materials.leaf]);
  targets.chest.name = 'treasure-chest';
  separatePropMaterials(targets.chest,[materials.wood,materials.metal],true);
  if (targets.growth) {
    targets.growth.name = 'established-coral';
    separateGrowthMaterials(targets.growth, materials.coral, materials.leaf);
  }
  if (targets.rubble) { targets.rubble.name = 'foot-scree'; targets.rubble.material = materials.stone; }
  if (targets.distantReefs) { targets.distantReefs.name = 'distant-reefs'; targets.distantReefs.material = materials.stone; }

  // Fog starts beyond the interactive island even at the more distant portrait home camera.
  scene.fog = new THREE.Fog('#1b6075', 128, 255);
  const oldBackground = scene.background;
  scene.background = new THREE.Color('#1b6075');
  if (oldBackground && 'isTexture' in oldBackground) (oldBackground as THREE.Texture).dispose();
  const lights: THREE.Light[] = [];
  scene.traverse(object => { if ((object as THREE.Light).isLight) lights.push(object as THREE.Light); });
  for (const light of lights) {
    if (light instanceof THREE.HemisphereLight) {
      light.color.set('#c0e4e6'); light.groundColor.set('#315668'); light.intensity = 1.15;
    } else if (light instanceof THREE.DirectionalLight) {
      if (light.intensity > 1) {
        light.color.set('#fff0d2'); light.intensity = 2.35; light.position.set(-34, 65, 24);
      } else {
        light.color.set('#80b6ca'); light.intensity = .68; light.position.set(23, 16, -32);
      }
    }
  }
  targets.shafts?.children.forEach((child, index) => {
    const material = (child as THREE.Mesh).material as THREE.MeshBasicMaterial;
    material.opacity = .026 + hash(index) * .025;
    material.color.set('#b7e2d6');
  });

  scene.updateMatrixWorld(true);
  const additions = new THREE.Group(); additions.name = 'reef-discoveries'; scene.add(additions);
  const ray = new THREE.Raycaster();
  const groundObjects = [targets.seabed, targets.sand];
  const floorAt = (x: number, z: number) => {
    ray.set(new THREE.Vector3(x, 60, z), new THREE.Vector3(0, -1, 0));
    return ray.intersectObjects(groundObjects, false)[0]?.point.y;
  };
  const shadowMap = contactTexture();
  const contactMaterial = new THREE.MeshBasicMaterial({ map: shadowMap, transparent: true,
    depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 });
  const addContact = (x: number, z: number, width: number, depth: number) => {
    const y = floorAt(x, z);
    if (y === undefined) return;
    // A conforming patch cannot hover over the lower seafloor at the edge of the sand bank.
    const geometry = new THREE.PlaneGeometry(width, depth, width > 10 ? 8 : 2, depth > 10 ? 6 : 2);
    geometry.rotateX(-Math.PI / 2);
    const vertices = geometry.getAttribute('position');
    for (let i = 0; i < vertices.count; i++) {
      vertices.setY(i, (floorAt(x + vertices.getX(i), z + vertices.getZ(i)) ?? y) - y + .035);
    }
    geometry.computeBoundingSphere();
    const shadow = new THREE.Mesh(geometry, contactMaterial);
    shadow.position.set(x, y, z);
    shadow.name = 'contact-shadow'; additions.add(shadow);
  };
  addContact(0, 0, 40, 31);
  addContact(5, 28, 23, 11);
  addContact(14, 31, 3.4, 2.7);

  // The back has a muted lavender fan habitat; the opposite shoulder gets ochre shells and grass.
  const fans: Geometry[] = [];
  for (const [x, z, seed] of [[-3.6, -2.9, 31], [-1.7, -3.6, 39], [1.9, -3.4, 47], [3.5, -1.9, 57]]) {
    const origin = targets.island.localToWorld(new THREE.Vector3(x, 12, z));
    ray.set(origin, new THREE.Vector3(0, -1, 0));
    const hit = ray.intersectObject(targets.mountain, false)[0];
    if (!hit?.face) continue;
    const normal = hit.face.normal.clone().transformDirection(targets.mountain.matrixWorld);
    if (normal.y < .3) continue;
    const color = seed % 2 ? '#9b7d99' : '#bb8c76';
    for (let i = 0; i < 3; i++) {
      const yaw = .25 * i + seed;
      const scale = .9 + i * .14;
      const matrix = new THREE.Matrix4().compose(hit.point.clone().addScaledVector(normal, -.10),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0)), new THREE.Vector3(scale, scale, scale));
      for (const part of seaFan(seed + i, color)) fans.push(part.applyMatrix4(matrix));
    }
    addContact(hit.point.x, hit.point.z, 2.5, 2.1);
  }
  if (fans.length) additions.add(combine(fans, materials.coral, 'rear-sea-fan-gardens'));

  const sandLife: Geometry[] = [];
  for (const [x, z, seed] of [[-21, -18, 2], [-15, -25, 4], [15, -23, 7], [23, -12, 9],
    [-24, 8, 12], [19, 29, 15], [-3, 33, 18]]) {
    const y = floorAt(x, z);
    if (y === undefined) continue;
    sandLife.push(starfish(.48 + .11 * hash(seed), seed % 2 ? '#bd9075' : '#b38a87').translate(x, y + .02, z));
    for (let i = 0; i < 3; i++) sandLife.push(shell(.16 + hash(seed + i) * .10)
      .rotateY(seed + i).translate(x + .7 + i * .24, y + .04, z + .2 * Math.sin(i)));
  }
  additions.add(combine(sandLife, materials.shell, 'shell-and-starfish-pockets'));

  const swaying: { group: THREE.Group; phase: number }[] = [];
  for (const [x, z, seed] of [[-18, -22, 1], [-23, -14, 2], [18, -20, 3], [25, -6, 4], [10, 31, 5]]) {
    const y = floorAt(x, z);
    if (y === undefined) continue;
    const blades: Geometry[] = [];
    for (let i = 0; i < 9; i++) {
      const angle = i * 2.4;
      const rootX = Math.cos(angle) * .38, rootZ = Math.sin(angle) * .38;
      const height = .85 + hash(seed * 7 + i) * .85;
      blades.push(painted(new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(rootX - .055, 0, rootZ), new THREE.Vector3(rootX + .055, 0, rootZ),
        new THREE.Vector3(rootX + .18, height * .58, rootZ + .08),
        new THREE.Vector3(rootX - .055, 0, rootZ), new THREE.Vector3(rootX + .18, height * .58, rootZ + .08),
        new THREE.Vector3(rootX + .12, height, rootZ + .14),
      ]), i % 3 ? '#678b6b' : '#859c72'));
    }
    const group = new THREE.Group(); group.position.set(x, y - .035, z);
    group.add(combine(blades, materials.leaf, 'seagrass')); additions.add(group);
    swaying.push({ group, phase: seed * 1.7 });
  }

  // An anchor and a few fallen timbers follow the wreck's existing heading and damaged construction.
  const anchor: Geometry[] = [];
  anchor.push(tube([0, 0, 0], [0, .12, 1.7], .10, .07, '#586462'));
  anchor.push(tube([-.7, .03, 1.25], [.7, .03, 1.25], .075, .075, '#68716b'));
  anchor.push(tube([0, .05, .10], [-.67, .11, -.26], .09, .045, '#586462'));
  anchor.push(tube([0, .05, .10], [.67, .11, -.26], .09, .045, '#586462'));
  const anchorMesh = combine(anchor, materials.metal, 'wreck-anchor');
  anchorMesh.position.set(11.8, (floorAt(11.8, 22.6) ?? 0) + .01, 22.6);
  anchorMesh.rotation.y = -.4; additions.add(anchorMesh);
  const chain: Geometry[] = [];
  for (let i = 0; i < 11; i++) {
    const x = 11.8 - i * .23, z = 23.6 + i * .24, y = floorAt(x, z);
    if (y === undefined) continue;
    chain.push(painted(new THREE.TorusGeometry(.13, .036, 4, 7)
      .rotateX(Math.PI / 2 - (i % 2) * .36).translate(x, y + .07, z), '#66706a'));
  }
  additions.add(combine(chain, materials.metal, 'wreck-anchor-chain'));
  const debris: Geometry[] = [];
  for (const [x, z, yaw] of [[-3, 30, -.6], [13, 29, .6], [11.6, 32.2, 1.8]]) {
    const y = floorAt(x, z); if (y === undefined) continue;
    debris.push(painted(new THREE.BoxGeometry(2.2, .14, .28).rotateY(yaw).translate(x, y + .02, z), '#696b54'));
    addContact(x, z, 2.6, .7);
  }
  additions.add(combine(debris, materials.wood, 'fallen-wreck-timbers'));

  return {
    materials,
    update(time: number, quality: 'low' | 'medium' | 'high' = 'high') {
      currentTime.value = time;
      causticStrength.value = quality === 'low' ? 0 : 1;
      for (const { group, phase } of swaying) {
        group.rotation.z = .035 * Math.sin(time * .53 + phase) + .012 * Math.sin(time * .97 + phase);
        group.rotation.x = .025 * Math.cos(time * .41 + phase);
      }
    },
    dispose() {
      additions.traverse(object => { if ((object as THREE.Mesh).isMesh) (object as THREE.Mesh).geometry.dispose(); });
      scene.remove(additions);
      shadowMap.dispose(); contactMaterial.dispose();
      Object.values(materials).forEach(material => material.dispose());
    },
  };
}
