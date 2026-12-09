import {view} from '../city/tour-config.js';
import assert from 'node:assert/strict';
import * as T from '../city/three.js';
import {bindPages,frameRoute,pageFrame,routeLens} from '../city/page-framing.js';
import {readFileSync} from 'node:fs';
import {tourPaths} from '../city/tour-paths.js';
import {indexCity} from '../city/engine/city-map.js';
import {generateCity} from '../city/engine/city-generator.js';
import {resetSeed} from '../city/engine/rng.js';

const read = file => JSON.parse(readFileSync(new URL('../city/'+file,import.meta.url),'utf8'));
const {routes:branches,signs} = read('routes/districts.json');
const routes = {about:read('about.json'), overhead:read('routes/overhead.json'), ...branches};
const tracks = tourPaths(routes);
const branchOrder = name => tracks[name].segments.flatMap(s => s.action?.branch ? [s.action.branch] : []);
assert.deepEqual(branchOrder('City'), ['About Me','Projects','Games in Progress','Writing','Records','Contact']);
assert.ok(tracks.City.segments.every(s=>!s.action || (s.orbit && s.action.branch)));
assert.deepEqual(tracks.Projects.segments.flatMap(s=>s.action?.card??[]),
  ['cyberspace','evilduck','aegis','wellcheck','ab-kya']);
// Match the reference on both an entrance and a transfer, even when the
// Projects district has its own travel multiplier. The long exit is excluded.
const reference=tracks.City.segments.find(s=>s.orbitTo==='Projects');
for(const key of ['Projects-cyberspace','Projects-evilduck']){
  const flight=tracks.Projects.segments.find(s=>s.key===key && s.from!==s.to);
  assert.equal(flight.referencePace,true);
  assert.ok(Math.abs(flight.length-reference.length)<1e-8);
}
assert.ok(!tracks.Projects.segments.at(-1).referencePace);
for(const name of branchOrder('City')){
  const [overlook,firstFlight]=tracks[name].segments;
  assert.equal(overlook.orbit,name);
  assert.equal(overlook.from,overlook.to);
  assert.ok(firstFlight.start>0,'Reserve scroll space to return to the overlook');
}
resetSeed(1337);
const map = indexCity('legacy/1337',generateCity().buildingBoxes);

function recordedPose(key,time) {
  let elapsed = 0;
  for (const pose of routes[key].waypoints) {
    if (Math.abs(elapsed-time)<1e-6) return [pose.position,pose.quaternion];
    elapsed += pose.duration;
  }
  assert.fail('Route handoff outside a recorded waypoint in '+key+' at '+time);
}

// A one-frame jump is easy to miss visually. Every transition across files,
// including the last frame on the way back out, must agree on the full pose.
function samePose(key,time,otherKey,otherTime) {
  if (key===otherKey && time===otherTime) return;
  assert.deepEqual(recordedPose(key,time),recordedPose(otherKey,otherTime));
}
for (const track of Object.values(tracks)) {
  for (const [i,s] of track.segments.entries()) {
    const previous = track.segments[i-1];
    if (previous) samePose(previous.key,previous.to,s.key,s.from);
    if (s.action?.branch) {
      const child = tracks[s.action.branch];
      const first = child.segments[0], last = child.segments.at(-1);
      assert.equal(s.from,s.to,'Entry prompt requires a stationary parent pose');
      samePose(s.key,s.from,first.key,first.from);
      samePose(s.key,s.to,last.key,last.to);
    }
    if (s.action?.card) {
      const key = s.action.card;
      assert.ok(/<h[123]\b[^>]*>[^<]+/.test(readFileSync(new URL('../city/content/'+key+'.html',import.meta.url),'utf8')),'Missing content for '+key);
      assert.ok(map.walls.has(signs[key]?.wall),'Missing facade for '+key);
    }
  }
}
// Project the corners with the same fitted replay and lens used by the viewer.
const bindings=bindPages(routes,tracks);
for(const aspect of [390/844,1,1105/970,16/9,32/9]){
  const fov=2*Math.atan(Math.tan(55*Math.PI/360)/Math.min(1,aspect))*180/Math.PI;
  const frames=new Map(Object.entries(signs).map(([id,s])=>[id,pageFrame(map.walls.get(s.wall),s,aspect,fov)]));
  const fitted=Object.fromEntries(Object.entries(routes).map(([k,r])=>[k,frameRoute(r,bindings,frames)]));
  for(const {segments} of Object.values(tracks)){
    for(const s of segments.filter(s=>s.action?.card)){
      const id=s.action.preview??s.action.card, frame=frames.get(id);
      const points=fitted[s.key].waypoints;
      const source=recordedPose(s.key,s.from)[0];
      const pose=points[routes[s.key].waypoints.findIndex(p=>p.position===source)];
      const camera=new T.PerspectiveCamera(fov,aspect,.5,4200);
      const lens=routeLens(points,s.from);camera.zoom=lens.zoom;camera.near=lens.near;
      camera.position.fromArray(pose.position);camera.quaternion.fromArray(pose.quaternion);
      camera.updateProjectionMatrix();camera.updateMatrixWorld();
      const normal=new T.Vector3(...map.walls.get(signs[id].wall).normal);
      assert.ok(camera.getWorldDirection(new T.Vector3()).dot(normal)<-1+1e-12);
      if(id==='evilduck')assert.deepEqual(camera.position.toArray(),[601.0987886595956,6.111676665824734,-11.501588207909677]);
      for(const x of [-1,1])for(const y of [-1,1]){
        const corner=new T.Vector3(...frame.center);
        corner.x+=x*frame.width/2*normal.z;
        corner.z-=x*frame.width/2*normal.x;
        corner.y+=y*frame.height/2;
        corner.project(camera);
        assert.ok(Math.abs(corner.x-x*view.pageWidth)<1e-6 && Math.abs(corner.y-y*view.pageHeight)<1e-6 && Math.abs(corner.z)<1,
          id+' corner outside the viewport at aspect '+aspect);
      }
    }
  }
}
console.log('Verified tour handoffs, the recorded EvilDuck position and all four page corners at five viewport ratios.');
