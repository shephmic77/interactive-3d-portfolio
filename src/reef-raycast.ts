import * as THREE from 'three';
import { acceleratedRaycast, computeBoundsTree, disposeBoundsTree } from 'three-mesh-bvh';

/** Accelerate static terrain queries. Animated creature geometry keeps its existing raycast. */
export function accelerateTerrain(mesh: THREE.Mesh) {
  const geometry = mesh.geometry;
  if (!geometry.boundsTree) {
    geometry.boundsTree = computeBoundsTree.call(geometry, { targetLeafSize: 12 });
    geometry.addEventListener('dispose', () => disposeBoundsTree.call(geometry));
  }
  mesh.raycast = acceleratedRaycast;
  return mesh;
}
