import {animate,createTimeline,stagger} from './vendor/anime.esm.min.js';
import {motion} from './tour-config.js';

const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const boot=document.querySelector('#boot');
const events=new AbortController();
let skipped=reduced.matches, ready=false, sequence;
try { skipped ||= sessionStorage.getItem('city-boot')==='seen'; } catch {}
let finished=false;

function finish(reveal=false){
  if(finished)return;
  finished=true;
  sequence?.cancel();
  events.abort();
  boot.remove();
  document.body.classList.remove('booting');
  try { sessionStorage.setItem('city-boot','seen'); } catch {}
  if(reveal && !reduced.matches && !document.querySelector('#welcome').hidden)strokeWelcome();
  showDistrict(document.querySelector('#district'));
}

function skip(event){
  skipped=true;
  if(event?.type==='keydown')event.stopImmediatePropagation();
  if(ready)finish();
}
if(!skipped){
  document.body.classList.add('booting');
  boot.hidden=false;
  const command=boot.querySelector('code');
  const letters=[...motion.command].map(char=>{
    const span=document.createElement('span');
    span.textContent=char;
    command.append(span);
    return span;
  });
  sequence=createTimeline().add(letters,{opacity:[0,1],duration:1,delay:stagger(motion.typingMs)})
    .add(boot.querySelector('output'),{opacity:[0,1],duration:100});
  for(const event of ['wheel','touchstart','keydown']){
    window.addEventListener(event,skip,{passive:true,capture:true,signal:events.signal});
  }
  reduced.addEventListener('change',()=>{if(reduced.matches)skip();},{signal:events.signal});
}
export function cityReady(){
  ready=true;
  if(skipped){finish();return;}
  const reveal=()=>{
    if(finished)return;
    boot.querySelector('pre').hidden=true;
    boot.classList.add('panels');
    const tiles=Array.from({length:48},()=>boot.appendChild(document.createElement('i')));
    const first=tiles[17],second=tiles[33];
    const others=tiles.filter(tile=>tile!==first && tile!==second);
    for(let i=others.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [others[i],others[j]]=[others[j],others[i]];
    }
    sequence=createTimeline({onComplete:()=>finish(true)})
      .add(first,{opacity:[1,0],duration:80},0)
      .add(first,{opacity:[0,.9],duration:80},180)
      .add(first,{opacity:[.9,0],duration:110},300)
      .add(second,{opacity:[1,0],duration:140},430)
      .add(others,{opacity:[1,0],duration:180,
        delay:(_,i)=>motion.panelWaveMs*Math.sqrt(i/(others.length-1))},560);
  };
  sequence.then(()=>{if(!finished)setTimeout(reveal,motion.loadingMs);});
}
export function bootFailed(){finish();}

// React Bits StrokeText's SVG outline and fill treatment, adapted to wrapping HTML words.
function strokeWelcome(){
  const heading=document.querySelector('#greeting');
  if(!heading || heading.children.length)return;
  const original=heading.textContent;
  heading.setAttribute('aria-label',original);
  const ns='http://www.w3.org/2000/svg';
  const words=original.split(/(\s+)/).map(word=>{
    if(!word.trim())return document.createTextNode(word);
    const span=document.createElement('span');
    span.className='stroke-word';span.textContent=word;
    const svg=document.createElementNS(ns,'svg');
    svg.setAttribute('aria-hidden','true');
    const text=document.createElementNS(ns,'text');
    text.setAttribute('x','50%');text.setAttribute('y','50%');
    text.setAttribute('text-anchor','middle');text.setAttribute('dominant-baseline','central');
    text.textContent=word;svg.append(text);span.append(svg);
    return span;
  });
  heading.replaceChildren(...words);
  const outlines=heading.querySelectorAll('text');
  animate(outlines,{strokeDashoffset:[180,0],fillOpacity:[0,1],duration:motion.welcomeMs,
    delay:stagger(45),onComplete:()=>{heading.textContent=original;heading.removeAttribute('aria-label');}});
  animate(document.querySelector('#tagline'),{opacity:[0,1],delay:motion.welcomeMs*.55,duration:250});
}

let decrypt;
export function showDistrict(button){
  decrypt?.cancel();
  if(button.hidden || !button.getAttribute('aria-label'))return;
  const label=button.getAttribute('aria-label');
  button.textContent=label;
  if(!finished || reduced.matches)return;
  const progress={value:0};
  const glyphs='0123456789ABCDEF';
  let last=-1;
  decrypt=animate(progress,{value:label.length,duration:motion.decryptMs,ease:'linear',onUpdate:()=>{
    const count=Math.floor(progress.value);
    if(count===last)return;
    last=count;
    button.textContent=label.slice(0,count)+label.slice(count).replace(/\S/g,()=>glyphs[Math.floor(Math.random()*16)]);
  },onComplete:()=>{button.textContent=label;}});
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
  animate(ghost,{opacity:[1,0],y:[0,-5],duration:180,onComplete:()=>ghost.remove()});
}
