import {scroll,view,wallStyle} from './tour-config.js';
import * as T from 'three';
import {pageFrame} from './page-framing.js';

function mountPage(host, content) {
  const root=host.shadowRoot ?? host.attachShadow({mode:'open'});
  const stylesheet=document.createElement('link');
  stylesheet.rel='stylesheet';
  stylesheet.href=new URL('./content/page.css',import.meta.url).href;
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
  let lifted=null;
  function open(id) {
    if(dialog.open)return;
    if(pause(id)===false)return;
    const content=cards[id],sign=panels.get(id);
    mountPage(document.querySelector('#panel-content'),content);
    dialog.setAttribute('aria-label',content.title);
    lifted=sign;sign.visible=false;dialog.showModal();
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
      const center=sign.position.clone().project(camera);
      const offsetX=center.x*canvas.clientWidth/2, offsetY=-center.y*canvas.clientHeight/2;
      dialog.animate([{transform:'translate('+offsetX+'px,'+offsetY+'px) scale('+wallStyle.openingScale+')',opacity:wallStyle.openingOpacity},
                      {transform:'none',opacity:1}],{duration:view.openCardMs,easing:wallStyle.openingEasing});
    }
  }
  let edgeScroll=0, lastWheel=0, swipe=null;
  const atEdge=direction=>direction<0 ? dialog.scrollTop<=1 :
    dialog.scrollTop+dialog.clientHeight>=dialog.scrollHeight-1;
  function resumeFromEdge(direction){
    dialog.close();
    resume(direction);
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
    resumeFromEdge(direction);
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
      resumeFromEdge(Math.sign(delta));
    }
  },{passive:true});
  dialog.addEventListener('close',()=>{
    if(lifted)lifted.visible=true;
    lifted=null;
    edgeScroll=0;
    swipe=null;
  });
  document.querySelector('#close').onclick=()=>dialog.close();
  dialog.onclick=e=>{
    if(e.target!==dialog)return;
    const r=dialog.getBoundingClientRect();
    if(e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom)dialog.close();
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
  return {dialog,open,resize,project};
}
