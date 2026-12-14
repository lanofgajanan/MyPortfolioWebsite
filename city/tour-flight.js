import {animate,eases} from './vendor/anime.esm.min.js';

// Native scroll and programmatic travel share one cursor. The render loop
// seeks this paused tween so it samples the pose and draws it in the same frame.
export function createFlight({from,to,duration,entry=false,now,easing}){
  const ease=eases[easing] ?? eases.inOutSine;
  const direction=Math.sign(to-from);
  const value={progress:0};
  const tween=animate(value,{progress:[0,1],duration,autoplay:false,ease});
  let elapsed=0,lastTime=now,lastScroll=from;
  return {
    entry,
    resize(scale,y){
      from*=scale;
      to*=scale;
      lastScroll=y;
    },
    cancel(){tween.cancel();},
    step(time,y,height,maxSpeed){
      const input=(y-lastScroll)*direction;
      if(input<0 || (input>0 && (y-to)*direction>=0))return null;
      if(input>0){
        // Find the clock position for the visitor's native scroll position.
        const progress=(y-from)/(to-from);
        let low=0,high=1;
        for(let i=0;i<16;i++){
          const mid=(low+high)/2;
          if(ease(mid)<progress)low=mid;
          else high=mid;
        }
        elapsed=Math.max(elapsed,high*duration);
      }
      const speed=Math.min(maxSpeed,1+Math.max(0,input)/height*4);
      elapsed=Math.min(duration,elapsed+Math.max(0,time-lastTime)*speed);
      lastTime=time;
      tween.seek(elapsed);
      return {top:from+(to-from)*value.progress,done:elapsed===duration};
    },
    result(y){lastScroll=y;}
  };
}
