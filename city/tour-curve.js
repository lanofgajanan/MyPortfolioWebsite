import * as T from './three.js';

// Resample the fitted replay by distance. Keep the original replay parameter
// for the pose and lens, which must land on the exact authored endpoints.
export function sampleFlight(sample,cfg){
  const points=[], distances=[0], count=cfg.samples;
  for(let i=0;i<=count;i++){
    points.push(sample(i/count));
    if(i)distances.push(distances[i-1]+points[i-1].distanceTo(points[i]));
  }
  const length=distances.at(-1);
  const span=points[0].distanceTo(points.at(-1));
  const distanceWeight=T.MathUtils.smoothstep(span,cfg.shortDistance,cfg.longDistance);
  const stride=Math.max(1,Math.round(count/8));
  let maxTurn=0;
  const incoming=new T.Vector3(),outgoing=new T.Vector3();
  if(distanceWeight){
    for(let i=stride;i<=count-stride;i++){
      incoming.subVectors(points[i],points[i-stride]);
      outgoing.subVectors(points[i+stride],points[i]);
      if(incoming.lengthSq()>1e-6 && outgoing.lengthSq()>1e-6){
        maxTurn=Math.max(maxTurn,T.MathUtils.radToDeg(incoming.angleTo(outgoing)));
      }
    }
  }
  return {
    span,
    lookWeight:distanceWeight*(1-T.MathUtils.smoothstep(maxTurn,cfg.gentleTurnDegrees,cfg.sharpTurnDegrees)),
    parameter(fraction){
      if(!length || fraction<=0 || fraction>=1)return fraction;
      const target=fraction*length;
      let low=0,high=count;
      while(low+1<high){
        const mid=(low+high)>>1;
        if(distances[mid]<target)low=mid;
        else high=mid;
      }
      return (low+(target-distances[low])/(distances[high]-distances[low]))/count;
    }
  };
}
