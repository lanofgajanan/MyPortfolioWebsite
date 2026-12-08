import {view,wallStyle} from './tour-config.js';
import * as T from 'three';
import {cards} from './tour-content.js';
import {pageFrame} from './page-framing.js';

function paintPage(plate,content,photo) {
  const w=plate.width, h=plate.height, ink=plate.getContext('2d');
  const unit=Math.min(w,h), margin=unit*wallStyle.margin;
  ink.fillStyle=wallStyle.background;ink.fillRect(0,0,w,h);
  ink.strokeStyle=wallStyle.border;ink.lineWidth=wallStyle.borderPixels;ink.strokeRect(1,1,w-2,h-2);
  const stacked=w<h, hasImage=photo?.naturalWidth>0;
  const textWidth=hasImage && !stacked ? w*.50-margin : w-2*margin;
  const titleSize=unit*wallStyle.titleSize, lineSize=unit*wallStyle.lineSize;
  const textHeight=titleSize+lineSize*(1+wallStyle.lineSpacing*content.lines.length);
  const top=(hasImage && stacked ? h*.44 : h*.5)-textHeight/2;
  ink.textBaseline='top';
  ink.fillStyle=wallStyle.title;ink.font='bold '+titleSize+'px '+wallStyle.font;
  ink.fillText(content.title,margin,top,textWidth);
  ink.fillStyle=wallStyle.text;ink.font=lineSize+'px '+wallStyle.font;
  content.lines.forEach((line,i)=>ink.fillText(line,margin,top+titleSize+lineSize*(.8+wallStyle.lineSpacing*i),textWidth));
  if(hasImage){
    const x=stacked?margin:w*.56, y=stacked?h*.56:h*.22;
    const maxWidth=w-x-margin, maxHeight=h*(stacked?.22:.56);
    const scale=Math.min(maxWidth/photo.naturalWidth,maxHeight/photo.naturalHeight);
    ink.drawImage(photo,x,y+(maxHeight-photo.naturalHeight*scale)/2,photo.naturalWidth*scale,photo.naturalHeight*scale);
  }
}

export function installWalls(scene, camera, canvas, mesh, map, stops, pause) {
  const panels = new Map(), layouts=[];
  for(const [id,stop] of Object.entries(stops)){
    const wall=map.walls.get(stop.wall);
    if(!wall)throw Error('Unresolved tour wall '+stop.wall);
    const content=cards[id],plate=document.createElement('canvas');
    const texture=new T.CanvasTexture(plate);texture.colorSpace=T.SRGBColorSpace;
    const sign=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:texture}));
    sign.lookAt(new T.Vector3(...wall.normal));sign.userData.card=id;
    scene.add(sign);panels.set(id,sign);
    const photo=content.image ? new Image() : null;
    function paint(){paintPage(plate,content,photo);texture.needsUpdate=true;}
    if(photo){photo.onload=paint;photo.src=content.image;}
    layouts.push({id,stop,wall,sign,plate,paint});
  }

  function resize(){
    const frames=new Map();
    const scale=Math.min(devicePixelRatio,view.texturePixelRatio,view.textureMaxPixels/Math.max(canvas.clientWidth,canvas.clientHeight));
    for(const {id,stop,wall,sign,plate,paint} of layouts){
      const frame=pageFrame(wall,stop,camera.aspect,camera.fov);
      frames.set(id,frame);
      sign.position.fromArray(frame.center);
      sign.scale.set(frame.width,frame.height,1);
      plate.width=Math.max(1,Math.round(canvas.clientWidth*scale*view.pageWidth));
      plate.height=Math.max(1,Math.round(canvas.clientHeight*scale*view.pageHeight));
      paint();
    }
    return frames;
  }

  const dialog=document.querySelector('dialog');
  let lifted=null;
  function open(id) {
    if(dialog.open)return;
    const content=cards[id],sign=panels.get(id);
    document.querySelector('#panel-title').textContent=content.title;
    document.querySelector('#panel-body').textContent=content.body;
    const image=document.querySelector('#panel-image');
    image.hidden=!content.image;
    if(content.image){image.src=content.image;image.alt=content.imageAlt??content.title;}
    const link=document.querySelector('#panel-link');link.hidden=!content.link;
    if(content.link){link.textContent=content.link[0];link.href=content.link[1];}
    pause();
    lifted=sign;sign.visible=false;dialog.showModal();
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
      const center=sign.position.clone().project(camera);
      const offsetX=center.x*canvas.clientWidth/2, offsetY=-center.y*canvas.clientHeight/2;
      dialog.animate([{transform:'translate('+offsetX+'px,'+offsetY+'px) scale('+wallStyle.openingScale+')',opacity:wallStyle.openingOpacity},
                      {transform:'none',opacity:1}],{duration:view.openCardMs,easing:wallStyle.openingEasing});
    }
  }
  dialog.addEventListener('close',()=>{if(lifted)lifted.visible=true;lifted=null;});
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
  return {dialog,open,resize};
}
