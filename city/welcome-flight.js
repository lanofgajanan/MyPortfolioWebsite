import * as T from 'three';
import {routePlan,welcome} from './tour-config.js';

// Visit the nearest street to each district landmark, joining street passes
// with elevated crossings. Work in world coordinates so rotated districts fit.
export function welcomeFlight(city){
  const cfg=welcome.drone, knots=[], used=new Set();
  for(const district of routePlan.districts){
    const [cx,,cz]=district.center;
    let best,nearest=Infinity;
    for(const road of city.roadList){
      if(used.has(road) || road.dense.length<4)continue;
      for(const [x,z] of road.dense){
        const d=(x-cx)**2+(z-cz)**2;
        if(d<nearest){nearest=d;best=road;}
      }
    }
    used.add(best);
    const street=best.dense.map(([x,z])=>new T.Vector3(x,0,z));
    const last=knots.at(-1);
    if(last && last.distanceTo(street.at(-1))<last.distanceTo(street[0]))street.reverse();
    const pass=new T.CatmullRomCurve3(street);
    knots.push(...pass.getSpacedPoints(Math.max(3,Math.ceil(pass.getLength()/18))));
  }
  const ground=new T.CatmullRomCurve3(knots,true);
  ground.arcLengthDivisions=knots.length*12;
  const count=Math.ceil(ground.getLength()/4);
  const points=ground.getSpacedPoints(count).slice(0,-1);
  for(const point of points){
    point.y=cfg.height;
    for(const b of city.buildingBoxes){
      const dx=point.x-b.x,dz=point.z-b.z;
      const c=Math.cos(b.ry),s=Math.sin(b.ry);
      if(Math.abs(c*dx-s*dz)<b.w/2+4 && Math.abs(s*dx+c*dz)<b.d/2+4)
        point.y=Math.max(point.y,b.cy+b.h/2+cfg.clearance);
    }
  }
  // Limit the climb gradient before and after every rooftop, including the seam.
  for(const step of [1,-1]){
    for(let j=0;j<count*2;j++){
      const i=step===1 ? j%count : count-1-j%count;
      points[i].y=Math.max(points[i].y,points[(i-step+count)%count].y-1.6);
    }
  }
  const path=new T.CatmullRomCurve3(points,true);
  path.arcLengthDivisions=count*3;
  const length=path.getLength(),pose=new T.PerspectiveCamera(),ahead=new T.Vector3();
  let distance=0;
  return (camera,dt,exit)=>{
    distance=(distance+dt*cfg.speed)%length;
    path.getPointAt(distance/length,pose.position);
    path.getPointAt(((distance+cfg.lookAhead)%length)/length,ahead);
    pose.lookAt(ahead);
    const weight=1-T.MathUtils.smoothstep(exit,0,1);
    camera.position.lerp(pose.position,weight);
    camera.quaternion.slerp(pose.quaternion,weight);
  };
}
