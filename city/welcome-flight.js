import * as T from './three.js';
import {routePlan,welcome} from './config/tour-config.js';

// Each edge either follows a sampled street centerline or crosses the shared
// pavement of two streets at a junction. District links are roads in this graph.
function roadNetwork(roads){
  const nodes=[], cells=new Map(), size=5;
  function connect(a,b){
    a.neighbors.push(b);
    b.neighbors.push(a);
  }
  for(const road of roads){
    let previous;
    for(const [x,z] of road.dense){
      const node={x,z,road,neighbors:[]};
      const col=Math.floor(x/size),row=Math.floor(z/size);
      for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
        for(const other of cells.get([col+dx,row+dz].join(',')) ?? []){
          const radius=Math.min(size,other.road.w/2,road.w/2);
          if(other.road!==road && Math.hypot(other.x-x,other.z-z)<=radius)connect(node,other);
        }
      }
      const key=[col,row].join(',');
      if(!cells.has(key))cells.set(key,[]);
      cells.get(key).push(node);
      if(previous)connect(previous,node);
      previous=node;
      nodes.push(node);
    }
  }
  return nodes;
}

const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

function streetsBetween(start,end,recent){
  const queue=[start], parent=new Map(), cost=new Map([[start,0]]);
  while(queue.length){
    const here=queue.pop();
    if(here===end){
      const path=[];
      for(let p=end;p!==start;p=parent.get(p))path.push(p);
      return path.reverse();
    }
    for(const next of here.neighbors){
      // Prefer a circuit around the block to an immediate U-turn at a landmark.
      const candidate=cost.get(here)+distance(here,next)*(recent.has(next)?8:1);
      if(candidate>=(cost.get(next)??Infinity))continue;
      cost.set(next,candidate);
      parent.set(next,here);
      queue.push(next);
    }
    queue.sort((a,b)=>(cost.get(b)+distance(b,end))-(cost.get(a)+distance(a,end)));
  }
  throw Error('Welcome district is disconnected from the road network');
}

export function welcomeRoadPath(city){
  const nodes=roadNetwork(city.roadList);
  const stops=routePlan.districts.map(({center:[x,,z]})=>
    nodes.reduce((a,b)=>distance(a,{x,z})<distance(b,{x,z})?a:b));
  const itinerary=[stops[0]];
  for(const end of [...stops.slice(1),stops[0]]){
    itinerary.push(...streetsBetween(itinerary.at(-1),end,new Set(itinerary.slice(-24,-1))));
  }
  // Resample by distance before rounding corners so a dense junction gets
  // the same smoothing as a sparsely sampled avenue.
  const points=[],spacing=1;
  let carry=0;
  for(let i=1;i<itinerary.length;i++){
    const a=itinerary[i-1],b=itinerary[i],len=distance(a,b);
    for(;carry<len;carry+=spacing){
      const t=carry/len;
      points.push(new T.Vector3(a.x+(b.x-a.x)*t,0,a.z+(b.z-a.z)*t));
    }
    carry-=len;
  }
  const n=points.length;
  const rounded=points.map((_,i)=>{
    const p=new T.Vector3();
    for(let k=-4;k<=4;k++)p.addScaledVector(points[(i+k+n)%n],(5-Math.abs(k))/25);
    p.y=welcome.drone.height+welcome.drone.heightVariation*Math.sin(i/n*Math.PI*12);
    return p;
  });
  const curve=new T.CatmullRomCurve3(rounded,true);
  curve.arcLengthDivisions=n*2;
  return curve;
}

export function welcomeFlight(city){
  const cfg=welcome.drone,path=welcomeRoadPath(city),length=path.getLength();
  const pose=new T.PerspectiveCamera(),ahead=new T.Vector3();
  let travel=0,yaw,pace=1;
  return (camera,dt,exit)=>{
    travel=(travel+dt*cfg.speed*pace)%length;
    path.getPointAt(travel/length,pose.position);
    path.getPointAt(((travel+cfg.lookAhead)%length)/length,ahead);
    const bearing=Math.atan2(pose.position.x-ahead.x,pose.position.z-ahead.z);
    if(yaw===undefined)yaw=bearing;
    const delta=Math.atan2(Math.sin(bearing-yaw),Math.cos(bearing-yaw));
    yaw+=T.MathUtils.clamp(delta,-cfg.turnRate*dt,cfg.turnRate*dt);
    // Ease off the throttle as the view swings into a tight junction.
    const turnPace=T.MathUtils.lerp(1,cfg.cornerPace,T.MathUtils.smoothstep(Math.abs(delta),.12,1.4));
    pace=T.MathUtils.damp(pace,turnPace,4,dt);
    pose.rotation.set(-.035,yaw,0,'YXZ');
    const weight=1-T.MathUtils.smoothstep(exit,0,1);
    camera.position.lerp(pose.position,weight);
    camera.quaternion.slerp(pose.quaternion,weight);
  };
}
