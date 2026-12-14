import {renderLetterField} from './vendor/react-bits/letter-glitch.js';
import {animate,createTimeline,stagger} from './vendor/anime.esm.min.js';
import {motion} from './config/animation-config.js';
import {techTextColors} from './config/color-config.js';

for(const [name,value] of Object.entries(motion.theme)){
  document.documentElement.style.setProperty('--'+name,value);
}
for(const [name,color] of Object.entries(techTextColors)){
  document.documentElement.style.setProperty('--tech-'+name,color);
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const boot=document.querySelector('#boot');
const events=new AbortController();
let skipped=reduced.matches, ready=false, sequence;
try { skipped ||= sessionStorage.getItem('city-boot')==='seen'; } catch {}
let finished=false, stopField=()=>{};

function finish(reveal=false){
  if(finished)return;
  finished=true;
  sequence?.cancel();
  stopField();events.abort();
  boot.remove();
  document.body.classList.remove('booting');
  try { sessionStorage.setItem('city-boot','seen'); } catch {}
  if(!document.querySelector('#welcome').hidden)revealWelcome();
  showDistrict(document.querySelector('#district'));
}

function skip(event){
  if(event?.repeat)return;
  skipped=true;
  if(event?.type==='keydown')event.stopImmediatePropagation();
  if(ready)finish();
}
if(!skipped){
  document.body.classList.add('booting');
  boot.hidden=false;
  const gate=document.querySelector('#boot-gate');
  stopField=letterField();
  gate.focus({preventScroll:true});
  function begin(event){
    if(sequence || event.repeat || event.ctrlKey || event.metaKey || event.altKey)return;
    event.preventDefault();event.stopImmediatePropagation();
    stopField();gate.hidden=true;boot.querySelector('pre').hidden=false;
    const command=boot.querySelector('code');
    const letters=[...motion.command].map(char=>{
      const span=document.createElement('span');span.textContent=char;command.append(span);return span;
    });
    const output=boot.querySelector('output');
    const rows=motion.bootLog.map(([source,message])=>{
      const row=document.createElement('span'), label=document.createElement('span');
      label.className='boot-label';label.textContent=`[${source}]`;
      row.append(label,' '+message);output.append(row);return row;
    });
    sequence=createTimeline().add(letters,{opacity:[0,1],duration:1,delay:stagger(motion.typingMs)})
      .add(rows,{opacity:[0,1],duration:motion.logFadeMs,delay:stagger(motion.logIntervalMs)});
    sequence.then(()=>{terminalDone=true;if(ready)revealPanels();});
    for(const type of ['keydown','wheel','touchstart']){
      window.addEventListener(type,skip,{capture:true,passive:true,signal:events.signal});
    }
  }
  window.addEventListener('keydown',begin,{capture:true,signal:events.signal});
  gate.addEventListener('click',begin,{signal:events.signal});
  reduced.addEventListener('change',()=>{if(reduced.matches)skip();},{signal:events.signal});
}
let terminalDone=false;
function letterField(){
  const cfg=motion.glitch, canvas=document.createElement('canvas');
  canvas.setAttribute('aria-hidden','true');boot.prepend(canvas);
  const release=renderLetterField(boot,canvas,{...cfg,characters:cfg.glyphs});
  return ()=>{canvas.remove();release?.();};
}
export function cityReady(sharedArrival=false){
  ready=true;
  if(skipped || sharedArrival){finish();return;}
  if(terminalDone)revealPanels();
}
function revealPanels(){
  const p=motion.panels;
  const reveal=()=>{
    if(finished)return;
    boot.querySelector('pre').hidden=true;
    boot.classList.add('panels');boot.style.gridTemplate='repeat('+p.rows+',1fr) / repeat('+p.columns+',1fr)';
    const tiles=Array.from({length:p.columns*p.rows},()=>boot.appendChild(document.createElement('i')));
    const first=tiles[Math.min(p.first,tiles.length-1)],second=tiles[Math.min(p.second,tiles.length-1)];
    const others=tiles.filter(tile=>tile!==first && tile!==second);
    for(let i=others.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [others[i],others[j]]=[others[j],others[i]];
    }
    sequence=createTimeline({onComplete:()=>finish(true)})
      .add(first,{opacity:[1,0],duration:p.firstMs},0);
    for(let i=0;i<p.firstBlinks;i++){
      const start=p.blinkAt+i*p.blinkSpacingMs;
      sequence
        .add(first,{opacity:[0,p.blinkOpacity],duration:p.blinkMs},start)
        .add(first,{opacity:[p.blinkOpacity,0],duration:p.relightMs},start+p.blinkMs);
    }
    // Faster individual flashes with the same deadline for the last tile.
    const waveMs=p.totalMs-p.waveAt-p.fadeMs-p.blinkMs-p.relightMs;
    sequence
      .add(second,{opacity:[1,0],duration:p.secondMs},p.secondAt)
      .add(others,{
        opacity:[
          {from:1,to:0,duration:p.fadeMs},
          {to:p.waveBlinkOpacity,duration:p.blinkMs},
          {to:0,duration:p.relightMs}
        ],
        delay:(_,i)=>waveMs*Math.sqrt(i/Math.max(1,others.length-1))
      },p.waveAt);
  };
  setTimeout(reveal,motion.loadingMs);
}
export function bootFailed(){finish();}

const glyphMetrics=document.createElement('canvas').getContext('2d');
const tech=motion.techText;

function frameGlyph(frame,svg,glyph,char){
  const font=getComputedStyle(glyph);
  glyphMetrics.font=`${font.fontWeight} ${font.fontSize} ${font.fontFamily}`;
  glyphMetrics.textAlign='center';
  const metrics=glyphMetrics.measureText(char);
  const width=metrics.actualBoundingBoxLeft+metrics.actualBoundingBoxRight;
  const height=metrics.actualBoundingBoxAscent+metrics.actualBoundingBoxDescent;
  const baseline=glyph.y.baseVal.getItem(0).value;
  Object.assign(frame.style,{
    left:(svg.clientWidth/2-metrics.actualBoundingBoxLeft)+'px',
    top:(baseline-metrics.actualBoundingBoxAscent)+'px',
    width:width+'px',height:height+'px'
  });
  frame.dataset.metrics=`${char}  ${Math.round(width)} × ${Math.round(height)}`;
  if(tech.specks){
    // Scatter small marks just outside the measurement frame.
    const marks=Array.from({length:tech.specks},(_,i)=>{
      const along=((i*17)%29)/29;
      const offset=4+(i*7)%16;
      const [x,y]=[[width*along,-offset],[width+offset,height*along],
        [width*along,height+offset],[-offset,height*along]][i%4];
      return `${x}px ${y}px currentColor`;
    });
    frame.style.setProperty('--tech-specks',marks.join(','));
  }
}

// React Bits Tech Text's per-letter dashed outlines and measurement frame.
function mountTechText(title,label){
  const words=label.trim().split(/(\s+)/u);
  const count=Array.from(label.replace(/\s/g,'')).length;
  const properties={
    '--tech-max-size':tech.fontSize+'px',
    '--tech-weight':tech.fontWeight,
    '--tech-tracking':tech.letterSpacing+'em',
    '--tech-dash':tech.dashLength+'px',
    '--tech-gap':tech.dashGap+'px',
    '--tech-stroke':tech.strokeWidth+'px',
    '--tech-hover-width':tech.hoverStrokeWidth+'px',
    '--tech-frame-width':tech.frameWidth+'px',
    '--tech-cycle':1/tech.speed+'s'
  };
  for(const [property,value] of Object.entries(properties))title.style.setProperty(property,value);
  title.toggleAttribute('data-tech-guides',tech.guides);
  const letters=[];
  let index=0, active=null, pointer=null, timer, visible=false, cursor=0;
  function highlight(cell){
    active?.classList.remove('tech-active');
    active=cell;
    if(!cell)return;
    frameGlyph(cell.querySelector('.tech-frame'),cell.querySelector('svg'),cell.querySelector('text'),cell.firstChild.data);
    cell.classList.add('tech-active');
  }
  function cycle(){
    if(cursor===letters.length){
      cursor=0;
      highlight(null);
      timer=setTimeout(cycle,tech.idlePauseMs);
    }else{
      highlight(letters[cursor++]);
      timer=setTimeout(cycle,tech.idleLetterMs);
    }
  }
  function resume(delay=tech.idlePauseMs){
    clearTimeout(timer);
    if(visible && !document.hidden && !pointer && tech.idle && !reduced.matches){
      timer=setTimeout(cycle,delay);
    }
  }
  title.replaceChildren(...words.map(word=>{
    if(!word.trim())return document.createTextNode(word);
    const group=document.createElement('span');
    group.className='tech-word';
    group.setAttribute('aria-hidden','true');
    for(const char of word){
      const cell=document.createElement('span');
      cell.className='tech-glyph';
      cell.textContent=char;
      cell.draggable=false;
      cell.style.setProperty('--tech-intro-delay',index++*tech.introMs/Math.max(1,count-1)+'ms');
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
      const glyph=document.createElementNS(svg.namespaceURI,'text');
      glyph.setAttribute('x','50%');
      glyph.setAttribute('y','.82em');
      glyph.setAttribute('text-anchor','middle');
      glyph.textContent=char;
      const outline=glyph.cloneNode(true);
      outline.classList.add('tech-outline');
      svg.append(glyph,outline);
      const frame=document.createElement('span');
      frame.className='tech-frame';
      frame.toggleAttribute('data-selection',tech.selection);
      frame.toggleAttribute('data-label',tech.labels);
      frame.toggleAttribute('data-sweep',tech.sweep);
      if(tech.specks){
        const specks=document.createElement('span');
        specks.className='tech-specks';
        frame.append(specks);
      }
      cell.append(svg,frame);
      cell.addEventListener('pointerenter',event=>{
        if(event.pointerType==='touch')return;
        clearTimeout(timer);
        pointer=cell;
        highlight(cell);
      });
      cell.addEventListener('pointerleave',()=>{
        if(pointer!==cell)return;
        pointer=null;
        highlight(null);
        resume();
      });
      letters.push(cell);
      group.append(cell);
    }
    return group;
  }));
  function reset(){
    pointer=null;
    cursor=0;
    highlight(null);
    resume(tech.introMs);
  }
  const observer=new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    reset();
  });
  observer.observe(title);
  document.addEventListener('visibilitychange',reset);
  reduced.addEventListener('change',reset);
  return ()=>{
    observer.disconnect();
    document.removeEventListener('visibilitychange',reset);
    reduced.removeEventListener('change',reset);
    clearTimeout(timer);
  };
}

for(const title of document.querySelectorAll('#welcome,#district')){
  title.addEventListener('dragstart',event=>event.preventDefault());
}

export function revealWelcome(){
  const heading=document.querySelector('#greeting');
  if(!heading || !finished || heading.dataset.label)return;
  const label=heading.textContent;
  heading.dataset.label=label;
  heading.setAttribute('aria-label',label);
  mountTechText(heading,label);
}

let titleReveal,stopDistrictTech;
// React Bits Split Text treatment with masked words and staggered Anime.js glyphs.
export function showDistrict(button){
  stopDistrictTech?.();
  stopDistrictTech=null;
  titleReveal?.revert();
  if(button.hidden || !button.getAttribute('aria-label'))return;
  const label=button.getAttribute('aria-label');
  button.textContent=label;
  if(!finished)return;
  if(button.dataset.district==='Projects'){
    stopDistrictTech=mountTechText(button,label);
    return;
  }
  if(reduced.matches)return;
  const cfg=motion.districtTitle;
  const {color,...effect}=cfg.districts[button.dataset.district] ?? cfg.districts['About Me'];
  button.style.setProperty('--district-light',color);
  const words=label.split(/(\s+)/u).map(word=>{
    if(!word.trim())return document.createTextNode(word);
    const mask=document.createElement('span');
    mask.className='district-word';
    mask.setAttribute('aria-hidden','true');
    for(const char of word){
      const glyph=document.createElement('span');
      glyph.textContent=char;
      mask.append(glyph);
    }
    return mask;
  });
  const sweep=document.createElement('span');
  sweep.className='district-sweep';
  sweep.setAttribute('aria-hidden','true');
  button.replaceChildren(...words,sweep);
  titleReveal=createTimeline({onComplete:()=>sweep.remove()})
    .add(button.querySelectorAll('.district-word > span'),{...effect,opacity:[0,1],color:[color,getComputedStyle(button).color],
      duration:cfg.duration,delay:stagger(cfg.letterDelay),ease:effect.ease ?? cfg.ease},0)
    .add(sweep,{scaleX:[.12,1],opacity:[0,.85,0],duration:cfg.sweepMs,ease:cfg.ease},0);
}

export function departDistrict(button){
  if(reduced.matches)return;
  const rect=button.getBoundingClientRect();
  const ghost=document.createElement('span');
  const style=getComputedStyle(button);
  Object.assign(ghost.style,{position:'fixed',top:rect.top+'px',left:rect.left+'px',
    width:rect.width+'px',font:style.font,letterSpacing:style.letterSpacing,padding:style.padding,
    textAlign:'center',color:style.color,textShadow:style.textShadow,pointerEvents:'none'});
  ghost.setAttribute('aria-hidden','true');
  ghost.textContent=button.getAttribute('aria-label');
  document.body.append(ghost);
  animate(ghost,{opacity:[1,0],y:[0,motion.departY],duration:motion.departMs,onComplete:()=>ghost.remove()});
}
