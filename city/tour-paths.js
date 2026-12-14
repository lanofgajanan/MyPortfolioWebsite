import * as T from './three.js';
import {scroll,routePlan,welcome,layout} from './config/tour-config.js';

function lookAt(position,target) {
  const camera=new T.PerspectiveCamera();
  camera.position.fromArray(position);
  camera.lookAt(...target);
  return {position,quaternion:camera.quaternion.toArray(),duration:1};
}

// Measure the authored flight along its waypoints, including climbs and descents.
function travelUnits(route,segment) {
  let time=0, distance=0;
  const points=route.waypoints;
  for(let i=0;i<points.length-1;i++){
    const point=points[i], next=time+point.duration;
    const overlap=Math.max(0,Math.min(Math.max(segment.from,segment.to),next)-Math.max(Math.min(segment.from,segment.to),time));
    if(overlap>0){
      distance+=Math.hypot(...point.position.map((v,j)=>v-points[i+1].position[j]))*overlap/point.duration;
    }
    time=next;
  }
  return distance;
}

function matchReferenceFlights(segments,routes,referenceLength) {
  // A single flight can span several replay files before the next reading stop.
  let i=0;
  while(i<segments.length){
    if(segments[i].action){i++;continue;}
    const start=i;
    let distance=0, length=0;
    while(i<segments.length && !segments[i].action){
      const s=segments[i++];
      distance+=travelUnits(routes[s.key],s);
      length+=s.length;
    }
    if(distance<layout.streetWidth || distance>layout.cityRadius)continue;
    for(const s of segments.slice(start,i)){
      s.length*=referenceLength/length;
      s.referencePace=true;
    }
  }
}

// Build the skyline and the district paths from the same entrance pose. The
// recorded wall endpoints are also shared so responsive page fitting applies
// to both incoming and outgoing flights.
export function tourPaths(routes,buildingBoxes=[]) {
  const rooftops=buildingBoxes.filter(box=>box.buildingKey);
  const tracks={}, city=[];
  const end=key=>routes[key].waypoints.slice(0,-1).reduce((t,p)=>t+p.duration,0);
  function leg(key,from,to,length,extra={}) {
    return {key,from,to,length,...extra};
  }
  function flight(track,key,points,length,extra={}) {
    const waypoints=points.map((point,i)=>{
      const next=points[i+1];
      const distance=next ? Math.hypot(...point.position.map((v,j)=>v-next.position[j])) : 0;
      return {...point,duration:Math.max(.5,distance/routePlan.flightUnitsPerSecond)};
    });
    routes[key]={version:1,waypoints};
    track.push(leg(key,0,end(key),length*scroll.travelDistance,extra));
  }
  function hold(track,key,action,extra={}) {
    track.push(leg(key,end(key),end(key),extra.orbit ? welcome.scrollDistance : scroll.readingDistance,{action,...extra}));
  }
  function approach(point) {
    const forward=new T.Vector3(0,0,1).applyQuaternion(new T.Quaternion(...point.quaternion));
    const p=new T.Vector3(...point.position).addScaledVector(forward,routePlan.approachDistance);
    p.y+=routePlan.approachHeight;
    return lookAt(p.toArray(),point.position);
  }
  function cruise(from,to,target){
    const start=new T.Vector3(...from.position), endPoint=new T.Vector3(...to.position);
    const dx=endPoint.x-start.x,dz=endPoint.z-start.z;
    const span=Math.hypot(dx,dz);
    if(span<routePlan.approachDistance)return [];
    const clearance=T.MathUtils.smoothstep(span,0,routePlan.cruiseDistance);
    let roof=0;
    for(const box of rooftops){
      const x=box.x-start.x,z=box.z-start.z;
      const along=(x*dx+z*dz)/(span*span);
      if(along<0 || along>1)continue;
      const lateral=Math.abs(x*dz-z*dx)/span;
      if(lateral<=Math.hypot(box.w,box.d)/2+routePlan.corridorWidth){
        roof=Math.max(roof,box.cy+box.h/2+routePlan.roofClearance);
      }
    }
    return [.32,.7].map(fraction=>{
      const point=start.clone().lerp(endPoint,fraction);
      const baseline=T.MathUtils.lerp(point.y,Math.max(point.y,routePlan.cruiseHeight),clearance);
      point.y=Math.max(baseline,roof);
      return lookAt(point.toArray(),target.position);
    });
  }
  let previous;
  for(const district of routePlan.districts){
    const {name,center,radius,height,pages}=district;
    const entrance=lookAt([center[0],height,center[2]+radius],center);
    const gate='sky-'+name;
    if(previous){
      flight(city,gate,[previous.entrance,...cruise(previous.entrance,entrance,{position:center}),entrance],scroll.districtDistances[name],{orbitFrom:previous.name,orbitTo:name});
    }else{
      routes[gate]={version:1,waypoints:[entrance,entrance]};
    }
    if(!previous)city.push(leg(gate,end(gate),end(gate),welcome.scrollDistance,{welcome:true,orbit:name}));
    hold(city,gate,{branch:name},{orbit:name});
    const track=[];
    let source=entrance;
    for(const [index,id] of pages.entries()){
      if(Object.hasOwn(routePlan.aboutTimes,id)){
        const recorded=routes.about.waypoints;
        const time=routePlan.aboutTimes[id];
        const start=index ? routePlan.aboutTimes[pages[index-1]] : 0;
        if(!index)flight(track,'enter-about',[entrance,...cruise(entrance,recorded[0],recorded[0]),recorded[0]],1,{orbitFrom:name});
        track.push(leg('about',start,time,scroll.aboutDistances[index]*scroll.travelDistance));
        track.push(leg('about',time,time,scroll.readingDistance,{action:{card:id}}));
        let elapsed=0;
        source=recorded.find(point=>{
          if(Math.abs(elapsed-time)<1e-6)return true;
          elapsed+=point.duration;
          return false;
        });
        continue;
      }
      const target=routes[id].waypoints.at(-1);
      const points=[source];
      if(index)points.push(approach(source));
      const finalApproach=approach(target);
      points.push(...cruise(points.at(-1),finalApproach,target),finalApproach,target);
      const key=name+'-'+id;
      flight(track,key,points,Math.min(scroll.maxReplayDistance,Math.max(scroll.minReplayDistance,
        Math.hypot(...source.position.map((v,i)=>v-target.position[i]))/100)),index?{}:{orbitFrom:name});
      hold(track,key,{card:id});
      if(name==='Projects'){
        const branch='project/'+id, selected=[];
        const arrival=routes[(id==='cyberspace'?'projects':id)+'-arrival']?.waypoints;
        const guides=arrival?.slice(0,-1) ?? [];
        const approachPoints=cruise(entrance,guides[0]??finalApproach,target);
        const path=[entrance,...approachPoints,...guides,finalApproach,target];
        flight(selected,branch,path,scroll.districtDistances.Projects,{orbitFrom:name});
        hold(selected,branch,{card:id});
        flight(selected,branch+'-return',[...path].reverse(),scroll.projectReturnDistance,{orbitTo:name});
        tracks[branch]=selected;
      }
      source=target;
    }
    if(pages.length===1){
      // Retrace the approach and keep the facade in sight while pulling away.
      const entry=track[0];
      track.push(leg(entry.key,entry.to,entry.from,scroll.travelDistance,{orbitTo:name}));
    }else{
      const departure=approach(source);
      flight(track,'exit-'+name,[source,departure,...cruise(departure,entrance,entrance),entrance],1,{orbitTo:name});
    }
    if(district.pacing){
      for(const s of track)if(s.from!==s.to)s.length*=district.pacing.travelScale;
    }
    tracks[name]=track;
    previous={entrance,name};
  }
  const first=routePlan.districts[0];
  const arrival=routes['sky-'+first.name].waypoints[0];
  flight(city,'sky-return',[previous.entrance,...cruise(previous.entrance,arrival,{position:first.center}),arrival],
    scroll.districtDistances.Contact,{orbitFrom:previous.name,orbitTo:first.name});
  tracks.City=city;
  const referenceLength=city.find(s=>s.orbitFrom && s.orbitTo==='Projects').length;
  for(const [name,segments] of Object.entries(tracks)){
    matchReferenceFlights(segments,routes,referenceLength);
    if(name!=='City'){
      const entry=segments[0];
      segments.unshift(leg(entry.key,entry.from,entry.from,scroll.districtExitDistance,{orbit:entry.orbitFrom??name}));
    }
    let length=0;
    for(const s of segments){s.start=length;length+=s.length;}
    tracks[name]={segments,length};
  }
  return tracks;
}
