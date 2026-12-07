import * as T from 'three';
import {generateCity} from './engine/city-generator.js';
import {resetSeed} from './engine/rng.js';
import {generateGlitchCubes} from './engine/glitch-cubes.js';
import {buildScene} from './engine/scene-builder.js';
import {createCameraReplay} from './engine/camera-replay.js';

const hint = document.querySelector('#hint');
const intro = document.querySelector('main');
const back = document.querySelector('button');
const scene = new T.Scene();
const camera = new T.PerspectiveCamera(55, 1, .5, 4200);

function addWall(buildings, waypoint, lines) {
  camera.position.fromArray(waypoint.position);
  camera.quaternion.fromArray(waypoint.quaternion);
  camera.updateMatrixWorld();
  const ray = new T.Raycaster();
  // Prefer the facade closest to the middle of the recorded frame.
  for (const y of [0, -.08, -.16, -.3]) {
    for (const x of [0, -.1, .1, -.22, .22]) {
      ray.setFromCamera({x,y}, camera);
      const hit = ray.intersectObject(buildings)[0];
      if (!hit || Math.abs(hit.face.normal.y) > .1) continue;
      const transform = new T.Matrix4();
      buildings.getMatrixAt(hit.instanceId, transform);
      const size = new T.Vector3().setFromMatrixScale(transform);
      const normal = hit.face.normal.clone();
      const width = Math.min((normal.x ? size.z : size.x) * .94, size.y * 2.8);
      const center = normal.clone().multiplyScalar(.5).applyMatrix4(transform);
      center.y = T.MathUtils.clamp(hit.point.y, center.y-size.y/2+width/6, center.y+size.y/2-width/6);
      normal.transformDirection(transform);
      const surface = document.createElement('canvas');
      surface.width = 1200; surface.height = 400;
      const ink = surface.getContext('2d');
      ink.fillStyle = '#06121b'; ink.fillRect(0,0,1200,400);
      ink.fillStyle = '#8fe9ff'; ink.font = 'bold 98px sans-serif';
      ink.fillText(lines[0],32,132,1136);
      ink.fillStyle = '#e3f9ff'; ink.font = '64px sans-serif';
      lines.slice(1).forEach((line,i)=>ink.fillText(line,32,245+i*80,1136));
      const texture = new T.CanvasTexture(surface);
      texture.colorSpace = T.SRGBColorSpace;
      const sign = new T.Mesh(new T.PlaneGeometry(width,width/3),new T.MeshBasicMaterial({map:texture}));
      sign.position.copy(center).addScaledVector(normal,.12);
      sign.lookAt(sign.position.clone().add(normal));
      scene.add(sign);
      return;
    }
  }
  throw new Error('No visible facade at the recorded waypoint');
}

async function start() {
  const response = await fetch('/city/about.json');
  const route = await response.json();
  const renderer = new T.WebGLRenderer({canvas:document.querySelector('canvas'),antialias:true});
  function resize() {
    renderer.setPixelRatio(Math.min(devicePixelRatio,2));
    renderer.setSize(innerWidth,innerHeight,false);
    camera.aspect = innerWidth/innerHeight;
    // Keep the wall copy in frame on portrait displays.
    camera.fov = T.MathUtils.radToDeg(2 * Math.atan(Math.tan(T.MathUtils.degToRad(55 / 2)) / Math.min(1, camera.aspect)));
    camera.updateProjectionMatrix();
  }
  resize();
  addEventListener('resize',resize);
  resetSeed(1337);
  const data = generateCity();
  const world = buildScene(scene,data,generateGlitchCubes(data.buildingBoxes));
  // Choose the same facade on all displays, using a landscape reference frame.
  camera.aspect = 16/9; camera.fov = 55; camera.updateProjectionMatrix();
  addWall(world.buildingMesh,route.waypoints[6],['Gajanan Lohar','Computer science at Scaler','Focused on cybersecurity']);
  addWall(world.buildingMesh,route.waypoints[8],['What I build','Narrative games in Unity','Systems I host myself']);
  resize();
  const replay = createCameraReplay({setReplayPose(pose) {
    camera.position.copy(pose.position); camera.quaternion.copy(pose.quaternion);
  }});
  replay.importJSON(JSON.stringify(route));
  const pacing = [[0,0],[.33,10.8],[.46,11],[.56,11.1],[.65,12],[.72,13.35],[.81,13.5]];
  const entrance = new T.Vector3().fromArray(route.waypoints[0].position);
  const facing = new T.Quaternion().fromArray(route.waypoints[0].quaternion);
  back.onclick = ()=>window.scrollTo({top:document.documentElement.scrollHeight,behavior:'smooth'});
  let progress = 0, last = performance.now();
  renderer.setAnimationLoop(now=>{
    const dt = Math.min((now-last)/1000,.12); last=now;
    const target = scrollY/(document.documentElement.scrollHeight-innerHeight);
    progress = T.MathUtils.lerp(progress,T.MathUtils.clamp(target,0,1),1-Math.exp(-dt*9));
    const i = pacing.findIndex(([p])=>p>=progress);
    if (i>0) {
      const [a,t] = pacing[i-1], [b,u] = pacing[i];
      replay.seek(T.MathUtils.lerp(t,u,(progress-a)/(b-a)));
    } else if (i===0) replay.seek(0);
    else {
      replay.seek(13.5);
      const u=T.MathUtils.smoothstep(progress,.84,1);
      camera.position.lerp(entrance,u);
      camera.position.y+=95*Math.sin(Math.PI*u);
      camera.quaternion.slerp(facing,u);
    }
    intro.hidden=progress>.075;
    back.hidden=progress<.12 || progress>.985;
    document.querySelector('#district').textContent=progress>.985?'Districts':'About Me';
    hint.textContent=progress>.985?'District entrance · Scroll up to revisit':'Scroll to explore ↓';
    world.update(dt);
    renderer.render(scene,camera);
  });
}
start().catch(error=>{console.error(error);hint.textContent='City view unavailable';document.body.style.minHeight='100vh';});
