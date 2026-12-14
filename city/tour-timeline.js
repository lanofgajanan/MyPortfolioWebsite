// District markers follow the scroll positions used by the Three.js tour.
// The native vertical range provides pointer, touch and keyboard scrubbing.
export function createTourTimeline(nav,city,copy,seek){
  const range=nav.querySelector('input');
  const markers=city.segments.filter(leg=>leg.welcome || leg.action?.branch).map(leg=>{
    const name=leg.welcome ? 'Welcome' : leg.action.branch;
    const label=copy['district-'+name] ?? name;
    const cursor=leg.welcome ? 0 : leg.start+leg.length/2;
    const button=document.createElement('button');
    button.type='button';
    button.textContent=label;
    button.setAttribute('aria-label','Jump to '+label);
    button.style.setProperty('--marker',cursor/city.length*100+'%');
    button.addEventListener('click',()=>seek(cursor));
    nav.append(button);
    return {button,label,cursor};
  });
  range.max=1000;
  range.addEventListener('input',()=>seek(Number(range.value)/Number(range.max)*city.length));
  let current=null;
  return {
    render(cursor,district){
      const progress=Math.min(1,Math.max(0,cursor/city.length));
      const nearest=markers.reduce((best,marker)=>
        Math.abs(marker.cursor-cursor)<Math.abs(best.cursor-cursor)?marker:best);
      if(nearest!==current){
        current?.button.removeAttribute('aria-current');
        nearest.button.setAttribute('aria-current','location');
        range.setAttribute('aria-valuetext',nearest.label);
        current=nearest;
      }
      nav.classList.toggle('inside-district',district);
      range.value=Math.round(progress*Number(range.max));
      nav.style.setProperty('--tour-progress',progress*100+'%');
    }
  };
}
