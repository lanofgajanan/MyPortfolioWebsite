import {animate,stagger} from './vendor/anime.esm.min.js';
import {motion} from './config/animation-config.js';

// Cylinder and tile geometry adapted from React Bits Circular Carousel.
// The slide faces are rendered from the portfolio's editable HTML.
export async function projectGallery(select){
  const dialog=document.querySelector('#project-gallery');
  const strip=dialog.querySelector('.gallery-strip');
  const camera=document.createElement('div');
  const ring=document.createElement('div');
  camera.className='gallery-camera';
  ring.className='gallery-ring';
  strip.append(camera);
  camera.append(ring);
  const response=await fetch(new URL('./project-carousel/cards.html',import.meta.url),{cache:'no-cache'});
  if(!response.ok)throw Error('Could not load project gallery');
  ring.innerHTML=await response.text();
  const cards=[...ring.querySelectorAll('[data-project]')];
  const cfg=motion.carousel, reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const step=360/cards.length;
  let reveal,lit,fade;
  strip.style.setProperty('--spotlight-radius',cfg.spotlightRadius+'rem');
  strip.style.setProperty('--spotlight-strength',cfg.spotlightStrength);
  const rotation={angle:0};
  let radius, index=0, target=0, turn, drag=null, suppressClick=false;
  let wheel=0, lastTurn=-Infinity;
  const wrap=value=>((value%cards.length)+cards.length)%cards.length;
  const nearest=(angle)=>Math.round(angle/step)*step;
  strip.style.perspective=cfg.perspective+'px';
  strip.style.setProperty('--card-corner',cfg.cornerRadius+'px');

  const faces=cards.map(card=>{
    card.setAttribute('aria-label',card.querySelector('strong').textContent);
    const original=[...card.childNodes];
    card.replaceChildren();
    return Array.from({length:cfg.tiles},()=>{
      const tile=document.createElement('span');
      tile.className='gallery-tile';
      tile.setAttribute('aria-hidden','true');
      const face=document.createElement('span');
      face.className='gallery-face';
      face.append(...original.map(node=>node.cloneNode(true)));
      const back=document.createElement('span');
      back.className='gallery-tile gallery-tile-back';
      back.setAttribute('aria-hidden','true');
      tile.append(face);
      card.append(tile,back);
      return {tile,face,back};
    });
  });

  function render(){
    ring.style.transform='rotateY('+rotation.angle+'deg)';
    cards.forEach((card,i)=>{
      const facing=Math.cos((i*step+rotation.angle)*Math.PI/180);
      card.style.setProperty('--card-shade',cfg.depthFade*(1-facing)/2);
    });
    const next=wrap(-Math.round(rotation.angle/step));
    if(next!==index || !dialog.querySelector('output').value){
      index=next;
      cards.forEach((card,i)=>card.tabIndex=i===index?0:-1);
      dialog.querySelector('output').value=(index+1)+' / '+cards.length;
    }
  }

  function measure(){
    if(!dialog.open)return;
    const count=Math.max(3,cards.length);
    const width=Math.min(cfg.cardWidth,strip.clientWidth*cfg.widthFraction,strip.clientHeight*cfg.aspect*cfg.heightFraction);
    const height=width/cfg.aspect, pitch=width+cfg.gap;
    const chord=pitch/(2*Math.sin(Math.PI/count)), arc=count*pitch/(2*Math.PI);
    radius=(chord+(arc-chord)*cfg.curve)*cfg.radiusScale;
    const bend=cfg.curve?radius/cfg.curve:0;
    const tileWidth=width/cfg.tiles;
    // Tilting the ring moves the front card by radius * sin(tilt).
    // Reserve a little vertical margin for perspective and the focus outline.
    const room=Math.max(0,(strip.clientHeight-height)*.4);
    const limit=Math.asin(Math.min(1,room/radius))*180/Math.PI;
    const tilt=Math.max(-limit,Math.min(limit,cfg.tilt));
    camera.style.transform='translateZ('+(-radius)+'px) rotateX('+tilt+'deg)';
    cards.forEach((card,i)=>{
      Object.assign(card.style,{width:width+'px',height:height+'px',
        transform:'translate(-50%,-50%) rotateY('+i*step+'deg) translateZ('+radius+'px)'});
      faces[i].forEach(({tile,face,back},j)=>{
        const start=j*tileWidth-(j?cfg.overlap/2:0);
        const end=(j+1)*tileWidth+(j<cfg.tiles-1?cfg.overlap/2:0);
        const middle=(start+end)/2-width/2;
        const alpha=bend?middle/bend:0;
        const x=bend?bend*Math.sin(alpha):middle;
        const depth=bend?bend*(Math.cos(alpha)-1):0;
        const transform='translate3d('+x+'px,0,'+depth+'px) rotateY('+alpha+'rad)';
        const left=j===0?'var(--card-corner)':'0',right=j===cfg.tiles-1?'var(--card-corner)':'0';
        for(const side of [tile,back])Object.assign(side.style,{width:(end-start)+'px',height:height+'px',
          borderRadius:[left,right,right,left].join(' '),
          transform:'translate(-50%,-50%) '+transform+(side===back?' rotateY(180deg)':'')});
        Object.assign(face.style,{width:width+'px',height:height+'px',left:-start+'px'});
      });
    });
    render();
  }

  function snap(angle){
    turn?.cancel();
    target=nearest(angle);
    if(reduced.matches){rotation.angle=target;render();return;}
    turn=animate(rotation,{angle:target,duration:cfg.turnMs,ease:cfg.turnEase,onUpdate:render,onComplete:render});
  }
  dialog.querySelector('[data-prev]').onclick=()=>snap(target+step);
  dialog.querySelector('[data-next]').onclick=()=>snap(target-step);
  dialog.querySelector('[data-back]').onclick=()=>dialog.close();
  dialog.addEventListener('keydown',event=>{
    if(event.altKey || event.ctrlKey || event.metaKey || event.isComposing)return;
    const key=event.key.toLowerCase();
    if(['s','arrowdown','backspace','browserback'].includes(key)){
      event.preventDefault();
      if(!event.repeat)dialog.close();
      return;
    }
    if(key==='w' || key==='arrowup'){
      event.preventDefault();
      if(!event.repeat)choose(cards[wrap(-Math.round(target/step))],true);
      return;
    }
    if(!['arrowleft','arrowright','a','d'].includes(key))return;
    event.preventDefault();
    snap(target+(key==='arrowleft' || key==='a' ? step : -step));
    cards[wrap(-Math.round(target/step))].focus({preventScroll:true});
  });
  // React Bits Spotlight Card treatment on the ring's tiled faces.
  function clearSpotlight(){
    lit?.classList.remove('gallery-lit');
    lit=null;
  }
  strip.addEventListener('pointermove',event=>{
    if(drag || event.pointerType==='touch' || reduced.matches){clearSpotlight();return;}
    const card=event.target.closest('[data-project]');
    if(card!==lit)clearSpotlight();
    if(!card)return;
    const rect=card.getBoundingClientRect();
    if(!rect.width || !rect.height)return;
    card.style.setProperty('--spotlight-x',(event.clientX-rect.left)/rect.width*100+'%');
    card.style.setProperty('--spotlight-y',(event.clientY-rect.top)/rect.height*100+'%');
    card.classList.add('gallery-lit');
    lit=card;
  });
  strip.addEventListener('pointerleave',clearSpotlight);
  strip.addEventListener('pointerdown',event=>{
    if(event.button!==0 || !event.isPrimary)return;
    suppressClick=false;
    drag={x:event.clientX,last:event.clientX,time:event.timeStamp,velocity:0,pointer:event.pointerId};
  });
  strip.addEventListener('pointermove',event=>{
    if(event.pointerId!==drag?.pointer)return;
    if(!suppressClick && Math.abs(event.clientX-drag.x)<cfg.swipePixels)return;
    if(!suppressClick){
      suppressClick=true;turn?.cancel();strip.setPointerCapture(event.pointerId);
    }
    const delta=event.clientX-drag.last;
    const degrees=delta*180/(Math.PI*radius);
    drag.velocity=degrees/Math.max(1,event.timeStamp-drag.time);
    drag.time=event.timeStamp;drag.last=event.clientX;
    rotation.angle+=degrees;render();
  });
  function endDrag(event){
    if(event.pointerId!==drag?.pointer)return;
    if(suppressClick){
      const momentum=event.type==='pointerup' && !reduced.matches && event.timeStamp-drag.time<cfg.flickWindowMs
        ? Math.max(-step,Math.min(step,drag.velocity*cfg.momentumMs)):0;
      snap(rotation.angle+momentum);
    }
    drag=null;
  }
  strip.addEventListener('pointerup',endDrag);
  strip.addEventListener('pointercancel',endDrag);
  strip.addEventListener('lostpointercapture',endDrag);
  strip.addEventListener('wheel',event=>{
    event.preventDefault();
    if(performance.now()-lastTurn<cfg.wheelDelayMs)return;
    wheel+=Math.abs(event.deltaX)>Math.abs(event.deltaY)?event.deltaX:event.deltaY;
    if(Math.abs(wheel)>=cfg.wheelPixels){snap(target-Math.sign(wheel)*step);wheel=0;lastTurn=performance.now();}
  },{passive:false});
  function choose(card,keyboard=false){
    const angle=-cards.indexOf(card)*step;
    target=angle+Math.round((rotation.angle-angle)/360)*360;
    dialog.close();
    select(card.dataset.project,keyboard);
    if(!reduced.matches){
      dialog.inert=true;
      dialog.show();
      fade=animate(dialog,{opacity:0,duration:cfg.exitMs,onComplete:()=>dialog.close()});
    }
  }
  strip.addEventListener('click',event=>{
    if(suppressClick && event.detail){suppressClick=false;return;}
    const card=event.target.closest('[data-project]');
    if(card)choose(card);
  });
  dialog.addEventListener('close',()=>{
    if(dialog.open)return;
    fade?.revert();dialog.inert=false;
    turn?.cancel();reveal?.revert();clearSpotlight();
    rotation.angle=target;drag=null;suppressClick=false;wheel=0;
  });
  new ResizeObserver(measure).observe(strip);
  return {
    dialog,
    open(){
      if(dialog.open)dialog.close();
      fade?.revert();dialog.inert=false;
      dialog.showModal();
      measure();
      cards[index].focus({preventScroll:true});
      // An Animated Content-style reveal for the gallery's three layers.
      if(!reduced.matches)reveal=animate(dialog.querySelectorAll('h2,.gallery-strip,.gallery-controls'),{
        y:[cfg.revealY,0],opacity:[0,1],duration:cfg.revealMs,delay:stagger(cfg.revealStaggerMs,{start:cfg.settleDelayMs}),ease:cfg.turnEase,
        onComplete:self=>self.revert()
      });
    }
  };
}
