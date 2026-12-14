import {renderLetterField} from './vendor/react-bits/letter-glitch.js';
import {animate,createTimeline,stagger} from './vendor/anime.esm.min.js';
import {motion} from './animation-config.js';

for(const [name,value] of Object.entries(motion.theme)){
  document.documentElement.style.setProperty('--'+name,value);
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
  if(!document.querySelector('#welcome').hidden)shuffleWelcome();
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
      .add(first,{opacity:[1,0],duration:p.firstMs},0)
      .add(first,{opacity:[0,p.blinkOpacity],duration:p.blinkMs},p.blinkAt)
      .add(first,{opacity:[p.blinkOpacity,0],duration:p.relightMs},p.relightAt)
      .add(second,{opacity:[1,0],duration:p.secondMs},p.secondAt)
      .add(others,{opacity:[1,0],duration:p.fadeMs,
        delay:(_,i)=>p.waveMs*Math.sqrt(i/Math.max(1,others.length-1))},p.waveAt);
  };
  setTimeout(reveal,motion.loadingMs);
}
export function bootFailed(){finish();}

// React Bits Shuffle's clipped character strips. CSS owns the repeating
// motion so hiding the welcome stop also stops its animations.
export function shuffleWelcome(){
  const heading=document.querySelector('#greeting');
  if(!heading || !finished || heading.dataset.label)return;
  const label=heading.textContent;
  heading.dataset.label=label;
  heading.setAttribute('aria-label',label);
  const cfg=motion.welcomeShuffle;
  let index=0;
  heading.replaceChildren(...label.trim().split(/\s+/u).map(word=>{
    const group=document.createElement('span');
    group.className='shuffle-word';
    group.setAttribute('aria-hidden','true');
    for(const char of word){
      const cell=document.createElement('span'),strip=document.createElement('span');
      cell.className='shuffle-cell';
      cell.textContent=char;
      strip.className='shuffle-strip';
      strip.style.setProperty('--shuffle-delay',(index*cfg.stagger)+'ms');
      strip.style.setProperty('--shuffle-duration',cfg.duration+'ms');
      for(const glyph of [char,cfg.glyphs[index%cfg.glyphs.length],char]){
        const frame=document.createElement('i');frame.textContent=glyph;strip.append(frame);
      }
      cell.append(strip);group.append(cell);
      index++;
    }
    return group;
  }));
}

let titleReveal;
// React Bits Split Text treatment with masked words and staggered Anime.js glyphs.
export function showDistrict(button){
  titleReveal?.revert();
  if(button.hidden || !button.getAttribute('aria-label'))return;
  const label=button.getAttribute('aria-label');
  button.textContent=label;
  if(!finished || reduced.matches)return;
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
