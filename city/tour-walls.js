import {motion} from './config/animation-config.js';
import {animate,createTimeline,stagger} from './vendor/anime.esm.min.js';
import {scroll,view,wallStyle} from './config/tour-config.js';
import * as T from 'three';
import {pageFrame} from './page-framing.js';

function mountPage(host, content) {
  const root=host.shadowRoot ?? host.attachShadow({mode:'open'});
  const stylesheet=document.createElement('link');
  stylesheet.rel='stylesheet';
  const href=new URL('./content/page.css',import.meta.url);
  href.search=new URL(import.meta.url).search;
  stylesheet.href=href.href;
  root.replaceChildren(stylesheet,content.fragment.cloneNode(true));
}

export function installWalls(scene, camera, canvas, mesh, map, stops, cards, pause, resume) {
  const layer=document.querySelector('#wall-pages');
  const defaults={
    background:wallStyle.background,border:wallStyle.border,'border-width':wallStyle.borderPixels+'px',
    text:wallStyle.text,title:wallStyle.title,font:wallStyle.font,leading:wallStyle.lineSpacing,
    padding:wallStyle.margin*100+'cqmin',heading:wallStyle.titleSize*100+'cqmin',type:wallStyle.lineSize*100+'cqmin'
  };
  for(const [name,value] of Object.entries(defaults))layer.style.setProperty('--wall-'+name,value);
  const cfg=motion.reader;
  const panel=document.querySelector('#panel-content');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  panel.style.setProperty('--reader-perspective',cfg.perspective+'px');
  panel.style.setProperty('--reader-tilt-time',cfg.tiltMs+'ms');
  function resetTilt(){
    panel.style.removeProperty('--reader-tilt-x');
    panel.style.removeProperty('--reader-tilt-y');
  }
  panel.addEventListener('pointermove',event=>{
    if(reduced.matches || event.pointerType==='touch')return;
    const rect=panel.getBoundingClientRect();
    if(!rect.width || !rect.height)return;
    const x=T.MathUtils.clamp((event.clientX-rect.left)/rect.width,0,1);
    const y=T.MathUtils.clamp((event.clientY-rect.top)/rect.height,0,1);
    panel.style.setProperty('--reader-tilt-x',(.5-y)*2*cfg.tiltDegrees+'deg');
    panel.style.setProperty('--reader-tilt-y',(x-.5)*2*cfg.tiltDegrees+'deg');
  });
  panel.addEventListener('pointerleave',resetTilt);
  reduced.addEventListener('change',resetTilt);
  const panels = new Map(), layouts=[];
  for(const [id,stop] of Object.entries(stops)){
    const wall=map.walls.get(stop.wall);
    if(!wall)throw Error('Unresolved tour wall '+stop.wall);
    const host=document.createElement('div');
    host.className='wall-page';
    layer.append(host);
    mountPage(host,cards[id]);
    // A depth-tested transparent cutout reveals the HTML behind the WebGL canvas.
    const material=new T.MeshBasicMaterial({color:0x000000,fog:false,transparent:true,opacity:0,blending:T.NoBlending});
    const sign=new T.Mesh(new T.PlaneGeometry(1,1),material);
    sign.lookAt(new T.Vector3(...wall.normal));sign.userData.card=id;
    scene.add(sign);panels.set(id,sign);
    layouts.push({id,stop,wall,sign,host,pixelsToWorld:new T.Matrix4()});
  }

  const viewport=new T.Matrix4(), projection=new T.Matrix4(), transform=new T.Matrix4();
  const toCamera=new T.Vector3();
  function resize(){
    const frames=new Map();
    const width=canvas.clientWidth, height=canvas.clientHeight;
    const w=width*view.pageWidth, h=height*view.pageHeight;
    viewport.set(width/2,0,0,width/2, 0,-height/2,0,height/2, 0,0,1,0, 0,0,0,1);
    for(const {id,stop,wall,sign,host,pixelsToWorld} of layouts){
      const frame=pageFrame(wall,stop,camera.aspect,camera.fov);
      frames.set(id,frame);
      sign.position.fromArray(frame.center);
      sign.scale.set(frame.width,frame.height,1);
      sign.updateMatrixWorld();
      host.style.width=w+'px';host.style.height=h+'px';
      // Map top-left HTML coordinates onto the centered, Y-up unit plane.
      pixelsToWorld.set(1/w,0,0,-.5, 0,-1/h,0,.5, 0,0,1,0, 0,0,0,1);
      pixelsToWorld.premultiply(sign.matrixWorld);
    }
    return frames;
  }

  function project(){
    projection.copy(viewport).multiply(camera.projectionMatrix).multiply(camera.matrixWorldInverse);
    for(const {sign,wall,host,pixelsToWorld} of layouts){
      toCamera.subVectors(camera.position,sign.position);
      const n=wall.normal;
      const inverse=camera.matrixWorldInverse.elements;
      const {x,y,z}=sign.position;
      const depth=-(inverse[2]*x+inverse[6]*y+inverse[10]*z+inverse[14]);
      host.hidden=!sign.visible || depth<=0 || depth>camera.far ||
        toCamera.x*n[0]+toCamera.y*n[1]+toCamera.z*n[2]<=0;
      if(host.hidden)continue;
      transform.multiplyMatrices(projection,pixelsToWorld);
      host.style.transform='matrix3d('+transform.elements.join(',')+')';
      host.style.zIndex=Math.round(100000/(1+depth));
    }
  }

  const dialog=document.querySelector('dialog');
  let lifted=null,flight=null,closing=false,origin;
  function open(id) {
    if(dialog.open)return;
    if(pause(id)===false)return;
    const content=cards[id],sign=panels.get(id);
    mountPage(document.querySelector('#panel-content'),content);
    dialog.setAttribute('aria-label',content.title);
    lifted=sign;sign.visible=false;dialog.showModal();
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
      const wallRect=layouts.find(layout=>layout.id===id).host.getBoundingClientRect();
      const readerRect=dialog.getBoundingClientRect();
      origin={
        x:wallRect.left+wallRect.width/2-readerRect.left-readerRect.width/2,
        y:wallRect.top+wallRect.height/2-readerRect.top-readerRect.height/2,
        scaleX:wallRect.width/readerRect.width || cfg.openingScale,
        scaleY:wallRect.height/readerRect.height || cfg.openingScale
      };
      flight=createTimeline().add(dialog,{x:[origin.x,0],y:[origin.y,0],
        scaleX:[origin.scaleX,1],scaleY:[origin.scaleY,1],
        opacity:[cfg.openingOpacity,1],duration:cfg.openMs,ease:cfg.openEase})
        .add(panel.shadowRoot.querySelectorAll('h1,h2,h3,p,li,nav'),{opacity:[0,1],y:[cfg.textY,0],
          duration:cfg.textMs,delay:stagger(cfg.staggerMs),ease:cfg.openEase},cfg.openMs+cfg.textDelayMs);

    }
  }
  let edgeScroll=0, lastWheel=0, swipe=null;
  const atEdge=direction=>direction<0 ? dialog.scrollTop<=1 :
    dialog.scrollTop+dialog.clientHeight>=dialog.scrollHeight-1;
  function closeReader(direction=0){
    if(closing || !dialog.open)return;
    closing=true;
    flight?.pause();
    const finish=()=>{
      dialog.close();
      resetReader();
      if(direction)resume(direction);
    };
    if(matchMedia('(prefers-reduced-motion: reduce)').matches || !origin){finish();return;}
    const liftProgress=Math.min(1,(flight?.currentTime ?? cfg.openMs)/cfg.openMs);
    flight?.cancel();
    flight=animate(dialog,{...origin,opacity:0,duration:Math.max(1,cfg.closeMs*liftProgress),
      ease:cfg.closeEase,onComplete:finish});
  }
  dialog.addEventListener('wheel',event=>{
    if(event.ctrlKey)return;
    const unit=event.deltaMode===1 ? 16 : event.deltaMode===2 ? dialog.clientHeight : 1;
    const delta=event.deltaY*unit;
    if(!delta)return;
    const direction=Math.sign(delta);
    const now=performance.now();
    if(!atEdge(direction)){edgeScroll=0;return;}
    if(now-lastWheel>250 || Math.sign(edgeScroll)!==direction)edgeScroll=0;
    lastWheel=now;
    edgeScroll+=delta;
    if(Math.abs(edgeScroll)<scroll.readerExitPixels)return;
    if(event.cancelable)event.preventDefault();
    closeReader(direction);
  },{passive:false});
  dialog.addEventListener('touchstart',event=>{
    swipe=event.touches.length===1
      ? {y:event.touches[0].clientY,top:atEdge(-1),bottom:atEdge(1)} : null;
  },{passive:true});
  dialog.addEventListener('touchcancel',()=>{swipe=null;});
  dialog.addEventListener('touchend',event=>{
    if(!swipe)return;
    const delta=swipe.y-event.changedTouches[0].clientY;
    const startedAtEdge=delta<0 ? swipe.top : swipe.bottom;
    swipe=null;
    if(startedAtEdge && Math.abs(delta)>=scroll.readerExitPixels && atEdge(Math.sign(delta))){
      closeReader(Math.sign(delta));
    }
  },{passive:true});
  function resetReader(){
    resetTilt();flight?.revert();
    flight=null;closing=false;origin=null;
    for(const prop of ['transform','opacity','translate','scale'])dialog.style.removeProperty(prop);
    document.querySelector('#panel-content').style.removeProperty('opacity');
    if(lifted)lifted.visible=true;
    lifted=null;
    edgeScroll=0;
    swipe=null;
  }
  dialog.addEventListener('close',()=>{if(!dialog.open && lifted)resetReader();});
  dialog.addEventListener('cancel',event=>{event.preventDefault();closeReader();});
  document.querySelector('#close').onclick=()=>closeReader();
  dialog.onclick=e=>{
    if(e.target!==dialog)return;
    const r=dialog.getBoundingClientRect();
    if(e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom)closeReader();
  };
  const ray=new T.Raycaster(),forward=new T.Vector3();
  canvas.addEventListener('click',e=>{
    ray.setFromCamera({x:e.clientX/canvas.clientWidth*2-1,y:1-e.clientY/canvas.clientHeight*2},camera);
    ray.near=camera.near/ray.ray.direction.dot(camera.getWorldDirection(forward));
    const hit=ray.intersectObjects([...panels.values()],false)[0];
    if(!hit)return;
    const blocker=ray.intersectObject(mesh)[0];
    if(!blocker || hit.distance<blocker.distance)open(hit.object.userData.card);
  });
  return {dialog,open,close:closeReader,resize,project};
}
