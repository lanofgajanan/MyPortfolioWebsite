import {welcomeFlight} from './welcome-flight.js';
import {cityRenderer} from './city-renderer.js';
import {projectGallery} from './project-carousel.js';
import {cityReady,bootFailed,revealWelcome,showDistrict,departDistrict} from './tour-motion.js';
import {scroll, welcome, view, routePlan, sceneSettings, theme} from './config/tour-config.js';
import * as T from 'three';
import {generateCity} from './engine/city-generator.js';
import {resetSeed} from './engine/rng.js';
import {generateGlitchCubes} from './engine/glitch-cubes.js';
import {buildScene} from './engine/scene-builder.js';
import {createCameraReplay} from './engine/camera-replay.js';
import {indexCity} from './engine/city-map.js';
import {tourPaths} from './tour-paths.js';
import {sampleFlight} from './tour-curve.js';
import {createFlight} from './tour-flight.js';
import {createTourTimeline} from './tour-timeline.js';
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
  const pacing=new Map(routePlan.districts.map(d=>[d.name,d.pacing]));
  const canvas=document.querySelector('body > canvas'), scene=new T.Scene();
  const camera=new T.PerspectiveCamera(view.fovDegrees,1,sceneSettings.near,sceneSettings.far);
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:false});
  const graphics=cityRenderer(renderer,view);
  resetSeed(sceneSettings.seed);
  const data=generateCity();
  const tracks=tourPaths(routes,data.buildingBoxes);
  const closingDistrict=tracks.City.segments.at(-2);
  const aboutGate=tracks.City.segments[1];
  const flyWelcome=welcomeFlight(data);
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
  let gallery;
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  const touchInput=matchMedia('(pointer: coarse)');
  const assistEnabled=()=>scroll.assist || (touchInput.matches && scroll.assistOnTouch);
  let jump=null;
  let lastScroll=0, idle=0, glide=null, gesture=null, keyboardTarget=null;
  function cancelGlide(){
    glide?.cancel();
    glide=null;
    keyboardTarget=null;
    gesture=null;
    clearTimeout(idle);
  }
  window.addEventListener('pointerdown',event=>{
    if(event.target.closest('#tour-timeline'))cancelGlide();
  },{passive:true});
  window.addEventListener('keydown',event=>{
    if((event.key==='Home' || event.key==='End') && !event.target.closest('#tour-timeline'))cancelGlide();
  });
  reducedMotion.addEventListener('change',()=>{if(reducedMotion.matches)cancelGlide();});
  window.addEventListener('scroll',()=>{
    const y=scrollY, delta=y-lastScroll;
    lastScroll=y;
    if(!delta || current==='City' || !assistEnabled() || jump || glide || walls.dialog.open || gallery?.dialog.open || reducedMotion.matches)return;
    clearTimeout(idle);
    const track=tracks[current], extent=scrollExtent(), cursor=y/extent*track.length;
    const index=track.segments.findIndex(s=>cursor<s.start+s.length);
    const leg=track.segments[index], direction=Math.sign(delta);
    const page=track.segments[index+direction];
    if(!leg || leg.from===leg.to || !page?.action?.card){gesture=null;return;}
    const boundary=direction>0 ? page.start : page.start+page.length;
    const gap=Math.abs(boundary-cursor);
    const touchAssist=touchInput.matches && scroll.assistOnTouch;
    const arrivalFraction=touchAssist ? scroll.touchAssistArrivalFraction : scroll.assistArrivalFraction;
    const arrivalDistance=touchAssist ? scroll.touchAssistArrivalDistance : scroll.assistArrivalDistance;
    if(gap>Math.min(leg.length*arrivalFraction,arrivalDistance)){
      gesture=null;
      return;
    }
    if(gesture?.leg!==leg || gesture.direction!==direction)gesture={leg,direction,pixels:0};
    gesture.pixels+=Math.abs(delta);
    if(gesture.pixels<(touchAssist ? scroll.touchAssistThresholdPixels : scroll.assistThresholdPixels))return;
    idle=setTimeout(()=>{
      const inset=Math.min(scroll.readerResumeDistance,page.length/2);
      glide=createFlight({from:scrollY,to:(boundary+direction*inset)/track.length*extent,
        duration:scroll.assistMinimumMs,now:performance.now(),easing:scroll.glideEase});
      gesture=null;
    },scroll.assistDelayMs);
  },{passive:true});
  // A new manual gesture always owns the cursor, including during a page snap.
  for(const type of ['wheel','touchstart']){
    window.addEventListener(type,()=>{if(glide)cancelGlide();else clearTimeout(idle);},{passive:true});
  }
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
  let sampledLeg=null, curve=null;
  function resize(){
    sampledLeg=null;
    height=innerHeight;camera.aspect=canvas.clientWidth/height;
    camera.fov=T.MathUtils.radToDeg(2*Math.atan(Math.tan(T.MathUtils.degToRad(view.fovDegrees/2))/Math.min(1,camera.aspect)));
    camera.updateProjectionMatrix();
    graphics.resize(canvas.clientWidth,height);
    const frames=walls.resize();
    for(const key of usedRoutes){
      fitted[key]=frameRoute(routes[key],pages,frames);
      players[key].importJSON(JSON.stringify(fitted[key]));
    }
    // Mobile browser controls can resize the viewport during a forward swipe.
    const flight=glide;
    const destination=keyboardTarget;
    const previousExtent=extentPx;
    if(flight)glide=null;
    setPosition(current,flight ? scrollY/previousExtent*tracks[current].length : position);
    if(flight){
      flight.resize(extentPx/previousExtent,scrollY);
      glide=flight;
      keyboardTarget=destination;
    }
  }
  history.scrollRestoration='manual';resize();addEventListener('resize',resize);
  const districtTitle=$('district'),hint=$('hint'),read=$('read-page');
  let previousSegment=null, previousHint=null;
  const timeline=createTourTimeline($('tour-timeline'),tracks.City,copy,cursor=>{
    parents.length=0;
    jumpTo('City',cursor===tracks.City.length ? aboutGate.start+aboutGate.length/2 : cursor);
  });
  function leave(reachedEnd,quickJump=false){
    const returnToGallery=reachedEnd && current.startsWith('project/');
    const parent=parents.pop();
    if(!parent)return;
    if(quickJump){
      jumpTo(parent.name,parent.position,true,returnToGallery ? ()=>gallery.open() : undefined);
      return;
    }
    setPosition(parent.name,parent.position);
    update();
    if(returnToGallery)gallery.open();
    else if(document.activeElement===document.body || document.activeElement===$('route'))districtTitle.focus({preventScroll:true});
  }
  gallery=await projectGallery((id,keyboard)=>enterDistrict('project/'+id,keyboard));
  gallery.dialog.addEventListener('close',()=>{
    if(!gallery.dialog.open && current==='City' && active?.branch==='Projects'){
      districtTitle.focus({preventScroll:true});
    }
  });
  function enterDistrict(selection,keyboard=false){
    if(!active?.branch || walls.dialog.open)return;
    if(active.branch==='Projects' && typeof selection!=='string'){
      cancelGlide();
      setScroll(position);
      gallery.open();
      return;
    }
    departDistrict(districtTitle);
    const branch=typeof selection==='string'?selection:active.branch, track=tracks[branch], entry=track.segments[1];
    // Start just inside the district. Scrolling across the lead-in in reverse
    // reaches the same camera pose as the parent overlook.
    const entryStart=entry.start;
    parents.push({name:current,position:previousSegment.start+previousSegment.length/2});
    setPosition(branch,entryStart);
    const first=track.segments.find(s=>s.action?.card);
    $('route').focus({preventScroll:true});
    if(reducedMotion.matches){
      setPosition(branch,first.start+first.length/2);
    }else if(assistEnabled() || keyboard || typeof selection==='string'){
      const settings=pacing.get(typeof selection==='string'?'Projects':branch);
      const inset=entry.referencePace ? Math.min(first.length/2,welcome.scrollDistance*scroll.assistStopFraction)
        : first.length*(settings?.arrivalInset ?? scroll.assistStopFraction);
      const duration=entry.referencePace ? scroll.glideMs : settings?.entryMs ?? scroll.entryGlideMs;
      const cursor=first.start+inset;
      if(keyboard)keyboardTarget=cursor;
      glide=createFlight({entry:true,from:scrollY,to:cursor/track.length*scrollExtent(),
        duration:Math.max(1,Math.min(duration,scroll.districtGlideLimitMs)),
        now:performance.now(),easing:keyboard ? scroll.keyboardEase : scroll.entryEase});
    }
    update();
  }
  districtTitle.onclick=enterDistrict;
  read.onclick=()=>{if(active?.card)walls.open(active.card);};
  function flyTo(cursor){
    cancelGlide();
    if(reducedMotion.matches){
      setPosition(current,cursor);
      update();
      return;
    }
    const duration=current==='City' ? scroll.glideMs : Math.min(scroll.glideMs,scroll.districtGlideLimitMs);
    // Skip stationary reading space when a key explicitly requests travel.
    const here=tracks[current].segments.find(s=>position>=s.start && position<s.start+s.length);
    if(here && !here.welcome && here.from===here.to && (cursor<here.start || cursor>=here.start+here.length)){
      setScroll(cursor>position ? here.start+here.length : here.start);
      lastScroll=scrollY;
    }
    keyboardTarget=cursor;
    glide=createFlight({from:scrollY,to:cursor/tracks[current].length*scrollExtent(),
      now:performance.now(),duration:Math.max(1,duration),easing:scroll.keyboardEase});
  }
  function stepTour(direction){
    const track=tracks[current];
    const cursor=keyboardTarget??position;
    const destination=direction>0
      ? track.segments.find(stop=>stop.action && stop.start>cursor)
      : track.segments.findLast(stop=>(stop.action || stop.welcome) && stop.start+stop.length<=cursor);
    if(!destination && current==='City' && direction>0){flyTo(track.length);return true;}
    if(destination)flyTo(destination.welcome ? 0 : destination.start+destination.length/2);
    else if(parents.length)flyTo(direction>0?track.length:0);
    else return false;
    return true;
  }
  document.addEventListener('keydown',event=>{
    if(event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey)return;
    const target=event.composedPath()[0];
    if((target.matches?.('input, textarea, select') && !(target.matches('input[type=range]') && /^[wasd]$/i.test(event.key))) || target.isContentEditable || gallery.dialog.open)return;
    const key=event.key.toLowerCase();
    if(jump && ['a','d','w','s','arrowleft','arrowright','arrowup','arrowdown','backspace','browserback'].includes(key)){
      event.preventDefault();
      return;
    }
    const back=['s','backspace','browserback'].includes(key);
    if(event.repeat && ['w','a','s','d','arrowleft','arrowright','arrowup','arrowdown','backspace','enter'].includes(key)){
      event.preventDefault();
      return;
    }
    if(walls.dialog.open){
      if(back || key==='arrowdown'){event.preventDefault();walls.close();}
      return;
    }
    if(key==='a' || key==='arrowleft' || key==='d' || key==='arrowright'){
      if(stepTour(key==='a' || key==='arrowleft' ? -1 : 1))event.preventDefault();
      return;
    }
    if(back || key==='arrowdown'){
      if(!parents.length)return;
      event.preventDefault();
      if(current.startsWith('project/')){
        const track=tracks[current];
        const wall=track.segments.find(stop=>stop.action?.card);
        if(position>=wall.start)flyTo(track.length);
        else leave(true,true);
      }else flyTo(0);
      return;
    }
    const open=key==='w' || key==='arrowup' ||
      (key==='enter' && !target.closest?.('a, button'));
    if(!open)return;
    if(active?.branch){event.preventDefault();enterDistrict(undefined,true);}
    else if(active?.card){event.preventDefault();walls.open(active.card);}
  });
  const orbits=new Map(routePlan.districts.map((d,i)=>[d.name,{...d,angle:i===0?welcome.startingAngle:0}]));
  const up=new T.Vector3(0,1,0);
  const orbitRotation=new T.Quaternion();
  const projects=orbits.get('Projects');
  const galleryAltitude=data.buildingBoxes.reduce((roof,box)=>{
    const distance=Math.hypot(box.x-projects.center[0],box.z-projects.center[2]);
    return distance<projects.radius ? Math.max(roof,box.cy+box.h/2) : roof;
  },projects.center[1])+projects.galleryCamera.roofClearance;
  const galleryPose=new T.PerspectiveCamera(), galleryTarget=new T.Vector3();
  let galleryBlend=0;
  function frameGallery(dt){
    const open=gallery.dialog.matches(':modal');
    if(!open && !galleryBlend)return;
    const direction=open?1:-1;
    galleryBlend=reducedMotion.matches ? Number(open) :
      T.MathUtils.clamp(galleryBlend+direction*dt*1000/projects.galleryCamera.transitionMs,0,1);
    const blend=T.MathUtils.smoothstep(galleryBlend,0,1);
    const [x,,z]=projects.center;
    const {angle,radius}=projects;
    galleryPose.position.set(x+Math.sin(angle)*radius,galleryAltitude,z+Math.cos(angle)*radius);
    galleryPose.lookAt(galleryTarget.set(x,galleryAltitude,z));
    camera.position.lerp(galleryPose.position,blend);
    camera.quaternion.slerp(galleryPose.quaternion,blend);
  }
  function applyOrbit(name,weight){
    if(!name || weight<=0)return;
    const {angle,radius}=orbits.get(name);
    camera.position.x+=Math.sin(angle)*radius*weight;
    camera.position.z+=(Math.cos(angle)-1)*radius*weight;
    const yaw=Math.atan2(Math.sin(angle),Math.cos(angle));
    camera.quaternion.premultiply(orbitRotation.setFromAxisAngle(up,yaw*weight));
  }
  // Measure the rendered path after the replay and orbit offsets have been applied.
  const lastPathPosition=new T.Vector3(), displacement=new T.Vector3();
  const heading=new T.Quaternion(), desiredHeading=new T.Quaternion();
  const angles=new T.Euler(0,0,0,'YXZ');
  const districtCenter=new T.Vector3(), districtView=new T.Matrix4();
  function seekFlight(s,fraction){
    const time=T.MathUtils.lerp(s.from,s.to,s.ease ? T.MathUtils.smoothstep(fraction,0,1) : fraction);
    players[s.key].seek(time);
    const t=T.MathUtils.smoothstep(fraction,0,1);
    applyOrbit(s.orbit,1);
    applyOrbit(s.orbitFrom,1-t);
    applyOrbit(s.orbitTo,t);
    return time;
  }
  let headingValid=false;
  function faceTravel(segment,fraction,dt){
    const newLeg=sampledLeg!==segment;
    if(newLeg){
      sampledLeg=segment;
      headingValid=false;
      heading.copy(camera.quaternion);
    }
    if(segment.orbitFrom && segment.orbitTo && curve?.span>=view.travelLook.longDistance){
      // Aim from the actual flight position so the view meets the orbit
      // even when the visitor has let the district rotate before departure.
      districtCenter.fromArray(orbits.get(segment.orbitTo).center);
      districtView.lookAt(camera.position,districtCenter,up);
      const blend=T.MathUtils.smoothstep(fraction,0,view.travelLook.endpointFraction);
      camera.quaternion.slerp(desiredHeading.setFromRotationMatrix(districtView),blend);
    }else if(!newLeg && curve?.lookWeight>0){
      displacement.subVectors(camera.position,lastPathPosition);
      if(displacement.lengthSq()>1e-10){
        const horizontal=Math.hypot(displacement.x,displacement.z);
        if(horizontal>displacement.length()*.02)angles.y=Math.atan2(-displacement.x,-displacement.z);
        else if(!headingValid)angles.setFromQuaternion(camera.quaternion,'YXZ');
        const limit=T.MathUtils.degToRad(view.travelLook.maxPitchDegrees);
        angles.x=T.MathUtils.clamp(Math.atan2(displacement.y,horizontal),-limit,limit);
        angles.z=0;
        desiredHeading.setFromEuler(angles);
        headingValid=true;
      }
      if(headingValid){
        heading.slerp(desiredHeading,reducedMotion.matches?1:1-Math.exp(-dt*view.travelLook.turnRate));
        const approach=T.MathUtils.smoothstep(Math.min(fraction,1-fraction),0,view.travelLook.endpointFraction);
        camera.quaternion.slerp(heading,approach*curve.lookWeight*view.travelLook.strength);
      }
    }
    lastPathPosition.copy(camera.position);
  }
  const stops=new Map([['#welcome',{track:'City',leg:tracks.City.segments[0]}]]);
  for(const gate of tracks.City.segments.filter(s=>s.action?.branch)){
    const name=gate.action.branch;
    const district=name.toLowerCase().replaceAll(' ','-');
    stops.set('#district/'+district,{track:'City',leg:gate});
    for(const id of routePlan.districts.find(d=>d.name===name).pages){
      const track=name==='Projects' ? 'project/'+id : name;
      const leg=tracks[track].segments.find(s=>s.action?.card===id);
      stops.set('#'+(name==='Projects' ? 'project/'+id : district+'/'+id),{track,leg,gate});
    }
  }
  function jumpTo(track,cursor,recordHistory=true,afterArrival){
    const animate=!reducedMotion.matches && scroll.jumpMs>0;
    jump=animate ? {
      position:camera.position.clone(), quaternion:camera.quaternion.clone(),
      zoom:camera.zoom, near:camera.near, start:performance.now(), recordHistory, afterArrival
    } : null;
    setPosition(track,cursor);
    if(!jump){
      update(0,recordHistory);
      afterArrival?.();
      return;
    }
    previousSegment=null;
    $('welcome').hidden=true;
    const restoreFocus=[districtTitle,read].includes(document.activeElement);
    districtTitle.hidden=true;
    read.hidden=true;
    hint.textContent=previousHint=copy.travelHint;
    if(restoreFocus)$('route').focus({preventScroll:true});
  }
  function restoreStop(animate){
    const stop=stops.get(location.hash) ?? {track:'City',leg:tracks.City.segments[0]};
    if(gallery.dialog.open)gallery.dialog.close();
    if(walls.dialog.open)walls.dialog.close();
    parents.length=0;
    if(stop.gate)parents.push({name:'City',position:stop.gate.start+stop.gate.length/2});
    const cursor=stop.leg.welcome ? 0 : stop.leg.start+stop.leg.length/2;
    if(animate)jumpTo(stop.track,cursor,false);
    else{
      setPosition(stop.track,cursor);
      update(0,false);
    }
  }
  window.addEventListener('hashchange',()=>restoreStop(true));
  function update(dt=0,recordHistory=true){
    timeline.render(parents[0]?.position??position,current!=='City');
    const track=tracks[current];
    const s=track.segments.find(s=>position<s.start+s.length) || track.segments.at(-1);
    const fraction=T.MathUtils.clamp((position-s.start)/s.length,0,1);
    if(sampledLeg!==s){
      curve=s.from===s.to ? null : sampleFlight(f=>{
        seekFlight(s,f);
        return camera.position.clone();
      },view.travelLook);
    }
    const time=seekFlight(s,curve?.parameter(fraction) ?? fraction);
    const {zoom,near}=routeLens(fitted[s.key].waypoints,time);
    if(camera.zoom!==zoom || camera.near!==near){
      camera.zoom=zoom;camera.near=near;camera.updateProjectionMatrix();
    }
    faceTravel(s,fraction,dt);
    if(s.welcome)flyWelcome(camera,reducedMotion.matches ? 0 : dt,fraction);
    if(jump)return;
    const segmentChanged=previousSegment!==s;
    active=s.action;
    const firstPage=active?.card && s===track.segments.find(segment=>segment.action?.card);
    const message=active?.branch
      ? (s===closingDistrict ? copy.finalHint : copy.enterHint)
      : active?.card ? copy.readHint+' · '+(current.startsWith('project/') ? copy.projectReturnHint
        : firstPage ? copy.firstPageHint : copy.travelHint)
        : glide?.entry ? copy.entryFlightHint
          : parents.length ? copy.travelHint : copy.scrollHint;
    if(segmentChanged){
      previousSegment=s;
      if((active || s.welcome) && recordHistory && (location.hash || !s.welcome)){
        const match=[...stops].find(([,stop])=>stop.track===current && stop.leg===s);
        if(match && location.hash!==match[0]){
          history.pushState(null,'',match[0]);
        }
      }
      const focusWasOnControl=document.activeElement===districtTitle || document.activeElement===read;
      $('welcome').hidden=!s.welcome;
      if(s.welcome)revealWelcome();
      districtTitle.hidden=!active?.branch;
      districtTitle.dataset.district=active?.branch??'';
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
  function advanceGlide(now){
    const frame=glide.step(now,scrollY,height,scroll.entryMaxSpeed);
    if(!frame){cancelGlide();return false;}
    const direct=keyboardTarget!==null;
    window.scrollTo({top:frame.top,behavior:'instant'});
    lastScroll=scrollY;
    glide.result(scrollY);
    if(frame.done)cancelGlide();
    return direct;
  }
  const sharedArrival=stops.has(location.hash);
  if(sharedArrival)restoreStop();
  else update();
  let firstFrame=true;
  renderer.setAnimationLoop(now=>{
    const elapsed=now-last;
    const dt=Math.min(elapsed/1000,sceneSettings.maxFrameSeconds);last=now;
    if(!jump && !walls.dialog.open && !gallery.dialog.matches(':modal')){
      const direct=glide && advanceGlide(now);
      if(previousSegment?.orbit && !reducedMotion.matches){
        orbits.get(previousSegment.orbit).angle+=dt*(previousSegment.welcome?welcome.orbitSpeed:routePlan.orbitSpeed);
      }
      const length=tracks[current].length;
      const target=T.MathUtils.clamp(scrollY/scrollExtent(),0,1)*length;
      position=(direct || reducedMotion.matches) ? target : T.MathUtils.lerp(position,target,1-Math.exp(-dt*scroll.followRate));
      const reachedEntrance=target===0 && position<.012;
      const reachedEnd=target>=length-.001 && position>=length-.012;
      if(current==='City' && reachedEnd)setPosition('City',aboutGate.start+aboutGate.length/2);
      if(parents.length && (reachedEntrance || reachedEnd))leave(reachedEnd);
    }
    if(!walls.dialog.open){
      const flight=jump;
      const blend=flight && !reducedMotion.matches ?
        T.MathUtils.smoothstep(now-flight.start,0,scroll.jumpMs) : 1;
      if(blend===1)jump=null;
      update(dt,flight?.recordHistory ?? true);
      frameGallery(dt);
      if(flight && blend<1){
        const span=Math.hypot(camera.position.x-flight.position.x,camera.position.z-flight.position.z);
        camera.position.lerp(flight.position,1-blend);
        camera.position.y+=Math.min(scroll.jumpMaxLift,span*.12)*4*blend*(1-blend);
        camera.quaternion.slerp(flight.quaternion,1-blend);
        camera.zoom=T.MathUtils.lerp(flight.zoom,camera.zoom,blend);
        camera.near=T.MathUtils.lerp(flight.near,camera.near,blend);
        camera.updateProjectionMatrix();
      }
      if(blend===1)flight?.afterArrival?.();
    }
    world.update(dt);graphics.draw(scene,camera);walls.project();
    if(firstFrame){firstFrame=false;cityReady(sharedArrival);}
  });
}
start().catch(error=>{
  bootFailed();console.error(error);$('hint').textContent=errorMessage;document.body.style.minHeight='100vh';
});
