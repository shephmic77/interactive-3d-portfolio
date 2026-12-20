import * as THREE from 'three';

/** Narrow phase after the generous interaction envelope. Shader equations are shared
 * with rendering, so a moving tail can be picked without selecting empty box space. */
export function creatureDistance(raycaster:THREE.Raycaster,root:THREE.Object3D){
  const inverse=new THREE.Matrix4(),ray=new THREE.Ray(),point=new THREE.Vector3();
  const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();
  let nearest=Infinity;
  root.traverse(node=>{
    if(!(node instanceof THREE.Mesh)||!node.visible||!node.userData.creature)return;
    const geometry=node.geometry,positions=geometry.getAttribute('position');
    inverse.copy(node.matrixWorld).invert();ray.copy(raycaster.ray).applyMatrix4(inverse);
    if(geometry.boundingBox&&!ray.intersectsBox(geometry.boundingBox))return;
    const motion=node.userData.motion;
    const vertex=(index:number,target:THREE.Vector3)=>{
      target.fromBufferAttribute(positions,index);
      if(motion)target.copy(motion.sample(target,motion.uniforms.reefTime.value,index));
    };
    const indices=geometry.index,count=indices?.count??positions.count;
    for(let i=0;i<count;i+=3){
      vertex(indices?indices.getX(i):i,a);vertex(indices?indices.getX(i+1):i+1,b);vertex(indices?indices.getX(i+2):i+2,c);
      if(!ray.intersectTriangle(a,b,c,false,point))continue;
      point.applyMatrix4(node.matrixWorld);
      const distance=point.distanceTo(raycaster.ray.origin);
      if(distance>=raycaster.near&&distance<=raycaster.far)nearest=Math.min(nearest,distance);
    }
  });
  return nearest;
}
