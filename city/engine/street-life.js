import {traffic} from '../config/tour-config.js';
import * as THREE from 'three';

// Cars and walkers share one instanced mesh. Distances along each street keep
// their speed consistent across bends and between closely spaced control points.
export function createStreetLife(routes) {
  const actors=[];
  for(const route of routes){
    const distances=[0];
    for(let i=1;i<route.points.length;i++){
      const [x,z]=route.points[i], [a,b]=route.points[i-1];
      distances.push(distances[i-1]+Math.hypot(x-a,z-b));
    }
    const length=distances.at(-1);
    if(length<1)continue;
    const count=Math.max(traffic.minimumPairs,Math.floor(length/Math.max(1,traffic.spacing)));
    function add(i,kind,speed,offset,y,w,h,d,color){
      actors.push({points:route.points,distances,length,phase:(i+.27)*length*1.618,
        speed,offset,y,w,h,d,color,kind});
    }
    const cars=route.downtown ? traffic.downtownCars : traffic.outerCars;
    for(let i=0;i<count;i++){
      add(i,'car',traffic.carSpeed+i%traffic.carSpeedVariants,route.width*traffic.laneOffset,traffic.carHeight,...traffic.carSize,cars[i%cars.length]);
      add(i+count,'walker',traffic.walkerSpeed+i%traffic.walkerSpeedVariants*traffic.walkerSpeedStep,route.width/2+traffic.sidewalkOffset,traffic.walkerHeight,...traffic.walkerSize,route.downtown ? traffic.downtownWalkers[i%traffic.downtownWalkers.length] : traffic.outerWalker);
    }
    if(route.rail) add(0,'tram',traffic.tramSpeed,0,traffic.tramHeight,...traffic.tramSize,traffic.tramColor);
  }
  const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial(),actors.length);
  const transform=new THREE.Object3D();
  mesh.frustumCulled=false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  actors.forEach((actor,i)=>mesh.setColorAt(i,new THREE.Color(actor.color)));
  let time=0;
  function update(dt){
    time+=dt*traffic.speedScale;
    actors.forEach((a,index)=>{
      const cycle=(a.phase+time*a.speed)%(2*a.length);
      const direction=cycle<a.length?1:-1;
      const travel=direction>0?cycle:2*a.length-cycle;
      let lo=0,hi=a.distances.length-1;
      while(hi-lo>1){const mid=(hi+lo)>>1;if(a.distances[mid]<=travel)lo=mid;else hi=mid;}
      const [x,z]=a.points[lo],[bx,bz]=a.points[hi];
      const dx=bx-x,dz=bz-z,len=a.distances[hi]-a.distances[lo];
      const t=(travel-a.distances[lo])/len;
      transform.position.set(x+t*dx+direction*a.offset*dz/len,a.y,z+t*dz-direction*a.offset*dx/len);
      transform.rotation.y=Math.atan2(dx,dz);
      transform.scale.set(a.w,a.h,a.d);
      transform.updateMatrix();mesh.setMatrixAt(index,transform.matrix);
    });
    mesh.instanceMatrix.needsUpdate=true;
  }
  update(0);
  return {mesh,update};
}
