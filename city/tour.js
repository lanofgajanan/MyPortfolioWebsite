import {scroll, welcome, view, copy, routePlan, sceneSettings, theme} from './tour-config.js';
import * as T from 'three';
import {generateCity} from './engine/city-generator.js';
import {resetSeed} from './engine/rng.js';
import {generateGlitchCubes} from './engine/glitch-cubes.js';
import {buildScene} from './engine/scene-builder.js';
import {createCameraReplay} from './engine/camera-replay.js';
import {indexCity} from './engine/city-map.js';
import {tourPaths} from './tour-paths.js';
import {installWalls} from './tour-walls.js';
import {cards} from './tour-content.js';
import {bindPages,frameRoute,routeLens} from './page-framing.js';

const $=id=>document.getElementById(id);
async function load(path){
  const url=new URL(path,import.meta.url);
  url.search=new URL(import.meta.url).search;
  const response=await fetch(url,{cache:'no-cache'});
  if(!response.ok)throw Error('Cannot load '+path);
  return response.json();
}
async function start(){
  for(const [name,value] of Object.entries(theme))document.documentElement.style.setProperty('--'+name,value);
  $('welcome').textContent=copy.welcome;
  document.querySelector('header strong').textContent=copy.name;
  document.querySelector('main h1').textContent=copy.introTitle;
  document.querySelector('main p').textContent=copy.introBody;
  $('close').textContent=copy.close;
  const [about,overhead,bundle]=await Promise.all([
    load(routePlan.aboutFile),load(routePlan.overheadFile),load(routePlan.districtsFile)
  ]);
  const routes={about,overhead,...bundle.routes};
  const tracks=tourPaths(routes);
  const canvas=document.querySelector('canvas'), scene=new T.Scene();
  const camera=new T.PerspectiveCamera(view.fovDegrees,1,sceneSettings.near,sceneSettings.far);
  const renderer=new T.WebGLRenderer({canvas,antialias:sceneSettings.antialias});
  renderer.setPixelRatio(Math.min(devicePixelRatio,view.pixelRatioLimit));
  resetSeed(sceneSettings.seed);
  const data=generateCity();
  const world=buildScene(scene,data,generateGlitchCubes(data.buildingBoxes));
  const map=indexCity(sceneSettings.layout+'/'+sceneSettings.seed,data.buildingBoxes);
  for(const [id,overrides] of Object.entries(routePlan.wallOverrides))Object.assign(bundle.signs[id],overrides);
  const walls=installWalls(scene,camera,canvas,world.buildingMesh,map,bundle.signs,()=>{
    // Finish any pending wheel movement at the currently displayed camera pose.
    cancelGlide();window.scrollTo({top:position/tracks[current].length*scrollExtent(),behavior:'instant'});
  });
  // Keep the editor's interpolation for every leg, including those traversed backwards.
  const players={}, fitted={}, pages=bindPages(routes,tracks);
  for(const key of Object.keys(routes)){
    const player=createCameraReplay({setReplayPose(pose){
      camera.position.copy(pose.position);camera.quaternion.copy(pose.quaternion);
    }});
    players[key]=player;
  }

  let current='City', position=0, active=null, last=performance.now(),height=innerHeight;
  const parents=[];
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  let lastScroll=0, direction=0, idle=0, glide=null;
  function cancelGlide(){glide=null;clearTimeout(idle);}
  for(const event of ['wheel','touchstart','pointerdown','keydown']){
    window.addEventListener(event,cancelGlide,{passive:true});
  }
  // After a short scroll through a travel leg, carry the camera to the next
  // reading stop. Inside a page's hold, the browser keeps its native scroll.
  window.addEventListener('scroll',()=>{
    const y=scrollY, delta=y-lastScroll;lastScroll=y;
    if(!scroll.assist || !delta || glide || walls.dialog.open || reducedMotion.matches)return;
    direction=Math.sign(delta);clearTimeout(idle);
    idle=setTimeout(()=>{
      if(walls.dialog.open)return;
      const track=tracks[current], extent=scrollExtent(), cursor=scrollY/extent*track.length;
      const leg=track.segments.find(s=>cursor<s.start+s.length);
      if(!leg || leg.action)return;
      const next=direction>0
        ? track.segments.find(s=>s.action && s.start>cursor)
        : track.segments.findLast(s=>s.action && s.start<cursor);
      const target=leg.welcome ? (direction>0?leg.length+scroll.landingInset:0)
        : next ? next.start+next.length*scroll.assistStopFraction : direction>0?track.length:0;
      glide={from:scrollY,to:target/track.length*extent,start:performance.now(),duration:leg.welcome?welcome.glideMs:scroll.glideMs};
    },scroll.assistDelayMs);
  },{passive:true});
  function scrollExtent(){return Math.max(1,document.documentElement.scrollHeight-innerHeight);}
  function setPosition(name,cursor){
    cancelGlide();current=name;position=cursor;active=null;
    document.body.style.minHeight=Math.ceil((tracks[name].length+1)*height)+'px';
    window.scrollTo({top:cursor/tracks[name].length*scrollExtent(),behavior:'instant'});
    lastScroll=scrollY;
  }
  function resize(){
    height=innerHeight;camera.aspect=canvas.clientWidth/height;
    camera.fov=T.MathUtils.radToDeg(2*Math.atan(Math.tan(T.MathUtils.degToRad(view.fovDegrees/2))/Math.min(1,camera.aspect)));
    camera.updateProjectionMatrix();renderer.setSize(canvas.clientWidth,height,false);
    const frames=walls.resize();
    for(const [key,route] of Object.entries(routes)){
      fitted[key]=frameRoute(route,pages,frames);
      players[key].importJSON(JSON.stringify(fitted[key]));
    }
    setPosition(current,position);
  }
  history.scrollRestoration='manual';resize();addEventListener('resize',resize);
  const root=tracks.City;
  const overheadStart=root.segments.find(s=>s.key==='overhead').start;
  const intro=document.querySelector('main'),action=$('action'),back=$('back');
  let previousSegment=null, previousIntro=false, previousBack=false, previousEnd=false;
  function leave(){
    const parent=parents.pop();
    if(parent)setPosition(parent.name,parent.position);
    else setPosition('City',overheadStart);
    update();
  }
  function activate(){
    if(!active || walls.dialog.open)return;
    if(active.card){walls.open(active.card);return;}
    parents.push({name:current,position});
    setPosition(active.branch,0);update();
  }
  action.onclick=activate;back.onclick=leave;
  document.addEventListener('keydown',e=>{
    if(e.key==='Enter' && active?.branch && !e.repeat && !walls.dialog.open &&
       !e.target.closest('a,button,dialog,input')){
      e.preventDefault();activate();
    }
  });
  const landing=new T.Vector3(...about.waypoints[0].position);
  const landingAngle=Math.atan2(landing.x,landing.z);
  let orbitAngle=landingAngle+welcome.startingAngle;
  function update(){
    const track=tracks[current];
    const s=track.segments.find(s=>position<s.start+s.length) || track.segments.at(-1);
    const fraction=T.MathUtils.clamp((position-s.start)/s.length,0,1);
    const time=T.MathUtils.lerp(s.from,s.to,s.ease ? T.MathUtils.smoothstep(fraction,0,1) : fraction);
    players[s.key].seek(time);
    const {zoom,near}=routeLens(fitted[s.key].waypoints,time);
    if(camera.zoom!==zoom || camera.near!==near){
      camera.zoom=zoom;camera.near=near;camera.updateProjectionMatrix();
    }
    if(s.welcome){
      const t=T.MathUtils.smoothstep(fraction,0,1);
      const arc=Math.atan2(Math.sin(landingAngle-orbitAngle),Math.cos(landingAngle-orbitAngle));
      const angle=orbitAngle+arc*t, radius=T.MathUtils.lerp(welcome.orbitRadius,Math.hypot(landing.x,landing.z),t);
      const rotation=camera.quaternion.clone();
      camera.position.set(Math.sin(angle)*radius,T.MathUtils.lerp(welcome.orbitHeight,landing.y,t),Math.cos(angle)*radius);
      camera.lookAt(0,welcome.lookAtHeight,0);camera.quaternion.slerp(rotation,t);
    }
    $('welcome').hidden=!s.welcome || fraction>welcome.titleCutoff;
    active=s.action;
    const isAbout=s.key==='about' && !s.welcome;
    const hideIntro=!isAbout || position>root.segments[0].length+scroll.introDistance;
    const hideBack=!parents.length && (!isAbout || position<root.segments[0].length+scroll.skipButtonDistance);
    const atEnd=position>=track.length-.01;
    if(previousSegment===s && previousIntro===hideIntro && previousBack===hideBack && previousEnd===atEnd)return;
    previousSegment=s;previousIntro=hideIntro;previousBack=hideBack;previousEnd=atEnd;
    intro.hidden=hideIntro;
    $('district').textContent=parents.length ? [...parents.slice(1).map(p=>p.name),current].join(' / ') :
      s.welcome?copy.city:isAbout?copy.about:active?.branch || copy.districts;
    action.hidden=!active;
    if(active)action.textContent=active.branch?copy.enter+' '+active.branch:copy.read+' '+cards[active.card].title;
    back.hidden=hideBack;
    back.textContent=parents.length?copy.back+' '+(parents.at(-1).name==='City'?copy.parentCity:parents.at(-1).name):copy.skip;
    $('hint').textContent=active?.branch?copy.enterHint:active?.card?copy.readHint:
      s.to<s.from?copy.returnHint:atEnd?copy.endHint:copy.scrollHint;
  }
  update();
  renderer.setAnimationLoop(now=>{
    const dt=Math.min((now-last)/1000,sceneSettings.maxFrameSeconds);last=now;
    if(!walls.dialog.open){
      if(glide){
        const t=T.MathUtils.clamp((now-glide.start)/Math.max(1,glide.duration),0,1);
        window.scrollTo({top:T.MathUtils.lerp(glide.from,glide.to,T.MathUtils.smoothstep(t,0,1)),behavior:'instant'});
        lastScroll=scrollY;
        if(t===1)glide=null;
      }
      if(current==='City' && scrollY===0 && position<.001 && !reducedMotion.matches)orbitAngle+=dt*welcome.orbitSpeed;
      const length=tracks[current].length;
      const target=T.MathUtils.clamp(scrollY/scrollExtent(),0,1)*length;
      position=T.MathUtils.lerp(position,target,1-Math.exp(-dt*scroll.followRate));
      if(parents.length && target>=length-.001 && position>=length-.012)leave();
      else update();
    }
    world.update(dt);renderer.render(scene,camera);
  });
}
start().catch(error=>{
  console.error(error);$('hint').textContent=copy.error;document.body.style.minHeight='100vh';
});
