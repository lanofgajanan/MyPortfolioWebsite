import {cityReady,bootFailed,showDistrict,departDistrict} from './tour-motion.js';
import {scroll, welcome, view, routePlan, sceneSettings, theme} from './tour-config.js';
import * as T from 'three';
import {generateCity} from './engine/city-generator.js';
import {resetSeed} from './engine/rng.js';
import {generateGlitchCubes} from './engine/glitch-cubes.js';
import {buildScene} from './engine/scene-builder.js';
import {createCameraReplay} from './engine/camera-replay.js';
import {indexCity} from './engine/city-map.js';
import {tourPaths} from './tour-paths.js';
import {installWalls} from './tour-walls.js';
import {loadTourContent} from './tour-content.js';
import {bindPages,frameRoute,routeLens} from './page-framing.js';

const $=id=>document.getElementById(id);
async function load(path){
  const url=new URL(path,import.meta.url);
  url.search=new URL(import.meta.url).search;
  const response=await fetch(url,{cache:'no-cache'});
  if(!response.ok)throw Error('Cannot load '+path);
  return response.json();
}
let errorMessage='City feed unavailable';
async function start(){
  const [{welcome:welcomeContent,copy,cards},about,bundle]=await Promise.all([
    loadTourContent(routePlan.districts),load(routePlan.aboutFile),load(routePlan.districtsFile)
  ]);
  errorMessage=copy.error;
  for(const [name,value] of Object.entries(theme))document.documentElement.style.setProperty('--'+name,value);
  $('welcome').replaceChildren(welcomeContent);
  document.querySelector('header strong').textContent=copy.name;
  $('close').textContent=copy.close;
  $('reader-hint').textContent=copy.readerHint;
  const routes={about,...bundle.routes};
  const tracks=tourPaths(routes);
  const pacing=new Map(routePlan.districts.map(d=>[d.name,d.pacing]));
  const closingDistrict=tracks.City.segments.at(-1);
  const canvas=document.querySelector('canvas'), scene=new T.Scene();
  const camera=new T.PerspectiveCamera(view.fovDegrees,1,sceneSettings.near,sceneSettings.far);
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:sceneSettings.antialias});
  const gl=renderer.getContext();
  const maxBufferSide=gl.getParameter(gl.MAX_RENDERBUFFER_SIZE);
  resetSeed(sceneSettings.seed);
  const data=generateCity();
  const world=buildScene(scene,data,generateGlitchCubes(data.buildingBoxes));
  const map=indexCity(sceneSettings.layout+'/'+sceneSettings.seed,data.buildingBoxes);
  for(const [id,overrides] of Object.entries(routePlan.wallOverrides))Object.assign(bundle.signs[id],overrides);
  const walls=installWalls(scene,camera,canvas,world.buildingMesh,map,bundle.signs,cards,id=>{
    if(active?.card!==id)return false;
    cancelGlide();
    setScroll(position);
  },direction=>{
    const page=previousSegment;
    const target=direction>0 ? page.start+page.length : page.start;
    setScroll(target+direction*scroll.readerResumeDistance);
  });
  // Keep the editor's interpolation for every leg, including those traversed backwards.
  const players={}, fitted={}, pages=bindPages(routes,tracks);
  const usedRoutes=new Set(Object.values(tracks).flatMap(track=>track.segments.map(s=>s.key)));
  for(const key of usedRoutes){
    // The tour owns the camera at all times, including while resize replaces a replay.
    const player=createCameraReplay({clearReplayPose(){},setReplayPose(pose){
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
    window.addEventListener(event,()=>{
      // During entry, native scroll displacement controls the flight in the render loop.
      if(!glide?.entry)cancelGlide();
    },{passive:true});
  }
  reducedMotion.addEventListener('change',()=>{if(reducedMotion.matches)cancelGlide();});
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
      if(!leg || leg.action || (leg.orbit && direction>0))return;
      const next=direction>0
        ? track.segments.find(s=>s.action && s.start>cursor)
        : track.segments.findLast(s=>s.action && s.start<cursor);
      const settings=leg.referencePace ? undefined : pacing.get(current);
      const inset=settings?.arrivalInset ?? scroll.assistStopFraction;
      const stopInset=leg.referencePace && next ? Math.min(.5, welcome.scrollDistance*scroll.assistStopFraction/next.length) : inset;
      const stopFraction=direction>0 ? stopInset : 1-stopInset;
      const target=next ? next.start+next.length*stopFraction : direction>0?track.length:0;
      let duration=scroll.glideMs;
      if(settings){
        const remaining=Math.min(1,Math.abs(target-cursor)/leg.length);
        duration=T.MathUtils.clamp(Math.abs(leg.to-leg.from)*remaining*settings.msPerReplaySecond,
          settings.minGlideMs,settings.maxGlideMs);
      }
      glide={from:scrollY,to:target/track.length*extent,start:performance.now(),duration};
    },scroll.assistDelayMs);
  },{passive:true});
  let extentPx=1;
  function scrollExtent(){return extentPx;}
  function setScroll(cursor){
    window.scrollTo({top:cursor/tracks[current].length*scrollExtent(),behavior:'instant'});
  }
  function setPosition(name,cursor){
    cancelGlide();current=name;position=cursor;active=null;
    document.body.style.minHeight=Math.ceil((tracks[name].length+1)*height)+'px';
    extentPx=Math.max(1,document.documentElement.scrollHeight-innerHeight);
    setScroll(cursor);
    lastScroll=scrollY;
  }
  function resize(){
    height=innerHeight;camera.aspect=canvas.clientWidth/height;
    camera.fov=T.MathUtils.radToDeg(2*Math.atan(Math.tan(T.MathUtils.degToRad(view.fovDegrees/2))/Math.min(1,camera.aspect)));
    camera.updateProjectionMatrix();
    const width=canvas.clientWidth;
    const ratio=Math.min(
      Math.min(devicePixelRatio,view.pixelRatioLimit)*view.ssaaScale,
      Math.sqrt(view.maxRenderPixels/(width*height)),
      maxBufferSide/Math.max(width,height)
    );
    // The CSS-sized canvas downsamples the larger WebGL drawing buffer.
    renderer.setDrawingBufferSize(width,height,ratio);
    const frames=walls.resize();
    for(const key of usedRoutes){
      fitted[key]=frameRoute(routes[key],pages,frames);
      players[key].importJSON(JSON.stringify(fitted[key]));
    }
    // Mobile browser controls can resize the viewport during a forward swipe.
    const entry=glide?.entry ? glide : null;
    const previousExtent=extentPx;
    setPosition(current,entry ? scrollY/previousExtent*tracks[current].length : position);
    if(entry){
      entry.from*=extentPx/previousExtent;
      entry.to*=extentPx/previousExtent;
      entry.lastY=scrollY;
      entry.updated=performance.now();
      glide=entry;
    }
  }
  history.scrollRestoration='manual';resize();addEventListener('resize',resize);
  const districtTitle=$('district'),hint=$('hint'),read=$('read-page');
  let previousSegment=null, previousHint=null;
  function leave(){
    const parent=parents.pop();
    if(!parent)return;
    setPosition(parent.name,parent.position);
    update();
    if(document.activeElement===document.body || document.activeElement===$('route'))districtTitle.focus({preventScroll:true});
  }
  function enterDistrict(){
    if(!active?.branch || walls.dialog.open)return;
    departDistrict(districtTitle);
    const branch=active.branch, track=tracks[branch], entry=track.segments[1];
    // Start just inside the district. Scrolling across the lead-in in reverse
    // reaches the same camera pose as the parent overlook.
    const entryStart=entry.start;
    parents.push({name:current,position:previousSegment.start+previousSegment.length/2});
    setPosition(branch,entryStart);
    const first=track.segments.find(s=>s.action?.card);
    $('route').focus({preventScroll:true});
    if(scroll.assist && !reducedMotion.matches){
      const settings=pacing.get(branch);
      const inset=entry.referencePace ? Math.min(first.length/2,welcome.scrollDistance*scroll.assistStopFraction)
        : first.length*(settings?.arrivalInset ?? scroll.assistStopFraction);
      glide={entry:true,from:scrollY,to:(first.start+inset)/track.length*scrollExtent(),
        duration:Math.max(1,entry.referencePace ? scroll.glideMs : settings?.entryMs ?? scroll.entryGlideMs),
        phase:0,lastY:scrollY,updated:performance.now()};
    }
    update();
  }
  districtTitle.onclick=enterDistrict;
  read.onclick=()=>{if(active?.card)walls.open(active.card);};
  document.addEventListener('keydown',e=>{
    if(e.key!=='Enter' || e.repeat || walls.dialog.open || e.target.closest('a,button,input,textarea'))return;
    if(active?.branch){e.preventDefault();enterDistrict();}
    else if(active?.card){e.preventDefault();walls.open(active.card);}
  });
  const orbits=new Map(routePlan.districts.map((d,i)=>[d.name,{...d,angle:i===0?welcome.startingAngle:0}]));
  const up=new T.Vector3(0,1,0);
  const orbitRotation=new T.Quaternion();
  function applyOrbit(name,weight){
    if(!name || weight<=0)return;
    const {angle,radius}=orbits.get(name);
    camera.position.x+=Math.sin(angle)*radius*weight;
    camera.position.z+=(Math.cos(angle)-1)*radius*weight;
    const yaw=Math.atan2(Math.sin(angle),Math.cos(angle));
    camera.quaternion.premultiply(orbitRotation.setFromAxisAngle(up,yaw*weight));
  }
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
    const t=T.MathUtils.smoothstep(fraction,0,1);
    applyOrbit(s.orbit,1);
    applyOrbit(s.orbitFrom,1-t);
    applyOrbit(s.orbitTo,t);
    const segmentChanged=previousSegment!==s;
    active=s.action;
    if(active?.card && glide?.entry && pacing.get(current))cancelGlide();
    const firstPage=active?.card && s===track.segments.find(segment=>segment.action?.card);
    const message=active?.branch
      ? (s===closingDistrict ? copy.finalHint : copy.enterHint)
      : active?.card ? copy.readHint+(firstPage ? ' · '+copy.firstPageHint : '')
        : glide?.entry ? copy.entryFlightHint
          : parents.length ? copy.travelHint : copy.scrollHint;
    if(segmentChanged){
      previousSegment=s;
      const focusWasOnControl=document.activeElement===districtTitle || document.activeElement===read;
      $('welcome').hidden=!s.welcome;
      districtTitle.hidden=!active?.branch;
      if(active?.branch)districtTitle.setAttribute('aria-label',copy['district-'+active.branch] ?? active.branch);
      showDistrict(districtTitle);
      read.hidden=!active?.card;
      if(active?.card)read.textContent=copy.read+' '+cards[active.card].title;
      if(focusWasOnControl && document.activeElement.hidden)$('route').focus({preventScroll:true});
    }
    if(previousHint!==message){
      hint.textContent=message;
      previousHint=message;
    }
  }
  function advanceEntry(now){
    const flight=glide;
    const input=scrollY-flight.lastY;
    if(input<0 || (input>0 && scrollY>=flight.to)){
      cancelGlide();
      return;
    }
    if(input>0){
      // Invert smoothstep to resume the easing curve at the user's new position.
      const progress=T.MathUtils.clamp((scrollY-flight.from)/(flight.to-flight.from),0,1);
      flight.phase=Math.max(flight.phase,.5-Math.sin(Math.asin(1-2*progress)/3));
    }
    const elapsed=Math.max(0,now-flight.updated);
    const speed=Math.min(scroll.entryMaxSpeed,1+Math.max(0,input)/height*4);
    flight.phase=Math.min(1,flight.phase+elapsed*speed/flight.duration);
    flight.updated=now;
    window.scrollTo({top:T.MathUtils.lerp(flight.from,flight.to,T.MathUtils.smoothstep(flight.phase,0,1)),behavior:'instant'});
    flight.lastY=lastScroll=scrollY;
    if(flight.phase===1)glide=null;
  }
  update();
  let firstFrame=true;
  renderer.setAnimationLoop(now=>{
    const dt=Math.min((now-last)/1000,sceneSettings.maxFrameSeconds);last=now;
    if(!walls.dialog.open){
      if(glide?.entry)advanceEntry(now);
      else if(glide){
        const t=T.MathUtils.clamp((now-glide.start)/Math.max(1,glide.duration),0,1);
        window.scrollTo({top:T.MathUtils.lerp(glide.from,glide.to,T.MathUtils.smoothstep(t,0,1)),behavior:'instant'});
        lastScroll=scrollY;
        if(t===1)glide=null;
      }
      if(previousSegment?.orbit && !reducedMotion.matches){
        orbits.get(previousSegment.orbit).angle+=dt*(previousSegment.welcome?welcome.orbitSpeed:routePlan.orbitSpeed);
      }
      const length=tracks[current].length;
      const target=T.MathUtils.clamp(scrollY/scrollExtent(),0,1)*length;
      position=reducedMotion.matches ? target : T.MathUtils.lerp(position,target,1-Math.exp(-dt*scroll.followRate));
      const reachedEntrance=target===0 && position<.012;
      const reachedEnd=target>=length-.001 && position>=length-.012;
      if(parents.length && (reachedEntrance || reachedEnd))leave();
      else update();
    }
    world.update(dt);renderer.render(scene,camera);walls.project();
    if(firstFrame){firstFrame=false;cityReady();}
  });
}
start().catch(error=>{
  bootFailed();console.error(error);$('hint').textContent=errorMessage;document.body.style.minHeight='100vh';
});
