import {view} from './tour-config.js';
// Fit the wall page inside a centered 12-by-7 window on a 16-by-9 viewport grid.
export function pageFrame(wall, stop, aspect, verticalFov) {
  const [nx,,nz] = wall.normal;
  const reference = stop.cameraPosition;
  const [wx,wy,wz] = wall.center;
  const y = reference ? reference[1] : stop.y;
  const lateral = reference ? (reference[0]-wx)*nz - (reference[2]-wz)*nx : 0;
  const availableHeight = wall.height - 2*Math.abs(y-wy);
  const availableWidth = wall.width - 2*Math.abs(lateral);
  const pageAspect=aspect*view.pageWidth/view.pageHeight;
  const width = Math.min(availableWidth*view.wallCoverage, stop.width??Infinity, availableHeight*view.wallCoverage*pageAspect);
  const height = width/pageAspect;
  const center = [wx + lateral*nz + .12*nx, y, wz - lateral*nx + .12*nz];
  const fitDistance = height/(2*Math.tan(verticalFov*Math.PI/360));
  const distance = reference
    ? (reference[0]-center[0])*nx + (reference[2]-center[2])*nz
    : Math.max(1,fitDistance);
  const yaw = Math.atan2(nx,nz);
  return {width,height,center,position:reference??[center[0]+distance*nx,y,center[2]+distance*nz],
    quaternion:[0,Math.sin(yaw/2),0,Math.cos(yaw/2)],zoom:view.pageHeight*distance/fitDistance,near:distance*.998};
}

const poseKey = p => p.position.join(',')+';'+p.quaternion.join(',');

// Branch files share endpoints. Bind their copies by the authored pose so
// entering, skipping and returning all use exactly the same fitted camera.
export function bindPages(routes, tracks) {
  const pages = new Map();
  for(const {segments} of Object.values(tracks)){
    for(const s of segments){
      if(!s.action)continue;
      const id = s.action.preview??s.action.card;
      let elapsed=0;
      const point=routes[s.key].waypoints.find(p=>{
        if(Math.abs(elapsed-s.from)<1e-6)return true;
        elapsed+=p.duration;
        return false;
      });
      if(!point)throw Error('Missing page waypoint for '+id);
      pages.set(poseKey(point),id);
    }
  }
  return pages;
}

export function frameRoute(route, pages, frames) {
  return {...route,waypoints:route.waypoints.map(p=>{
    const frame=frames.get(pages.get(poseKey(p)));
    return frame ? {...p,position:frame.position,quaternion:frame.quaternion,zoom:frame.zoom,near:frame.near}
                 : {...p,zoom:1,near:.5};
  })};
}

export function routeLens(waypoints,time) {
  for(let i=0;i<waypoints.length-1;i++){
    const start=waypoints[i];
    if(time<=start.duration){
      const t=time/start.duration, blend=t*t*(3-2*t);
      const end=waypoints[i+1];
      const zoom=start.zoom*(end.zoom/start.zoom)**blend;
      // Clear foreground street furniture only on the final approach. A
      // stationary leg between two views of the same page stays clear.
      if(start.position===end.position)return {zoom,near:start.near};
      const edge=Math.max(0,1-Math.min(t,1-t)/.12);
      const near=.5+((t<.5?start:end).near-.5)*edge*edge;
      return {zoom,near};
    }
    time-=start.duration;
  }
  return waypoints.at(-1);
}
