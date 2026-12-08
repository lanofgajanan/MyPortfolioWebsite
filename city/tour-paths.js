import {scroll, welcome} from './tour-config.js';
// Times refer to the original v1 replay. Lengths are scroll distances in viewport heights.
export function tourPaths(routes) {
  const tracks = {};
  const end = key => routes[key].waypoints.slice(0,-1).reduce((n,w)=>n+w.duration,0);
  const segment = (key,from,to,length,action=null) => ({key,from,to,length,action});
  const advance = (key,from,to) => segment(key,from,to,Math.max(scroll.minReplayDistance,Math.min(scroll.maxReplayDistance,(to-from)*scroll.replayDistancePerSecond)));
  const hold = (key,t,action) => segment(key,t,t,scroll.readingDistance,action);
  function district(name,legs,returnLegs=legs) {
    // Return along the same checked curves, including the incoming camera orientation.
    const outward = returnLegs.filter(s=>s.from!==s.to);
    const home = outward.reverse().map(s=>segment(s.key,s.to,s.from,s.length*scroll.returnDistanceScale));
    tracks[name]=[...legs,...home];
  }
  function itinerary(name,legs) {
    district(name,legs.flatMap(key=>[advance(key,0,end(key)),hold(key,end(key),{card:key})]));
  }
  const about=[
    segment('about',0,10.8,scroll.aboutDistances[0]),segment('about',10.8,11,scroll.aboutDistances[1]),hold('about',11,{card:'about'}),
    segment('about',11,12,scroll.aboutDistances[2]),segment('about',12,13.5,scroll.aboutDistances[3]),hold('about',13.5,{card:'build'})
  ];
  // Pin branch entrances exactly at recorded poses, with room to read or scroll past.
  function through(key,stops) {
    let previous=0;
    const sequence=[];
    for(const [index,label,preview] of stops) {
      const t=routes[key].waypoints.slice(0,index).reduce((n,w)=>n+w.duration,0);
      const arrival=preview+'-arrival';
      const approach=advance(arrival,0,end(arrival));
      sequence.push(advance(key,previous,t),approach,hold(arrival,approach.to,{branch:label,preview}),
        segment(arrival,approach.to,0,approach.length));
      previous=t;
    }
    if(previous<end(key))sequence.push(advance(key,previous,end(key)));
    return sequence;
  }
  const skylineEnd=routes.overhead.waypoints.slice(0,4).reduce((t,w)=>t+w.duration,0);
  tracks.City=[{...segment('about',0,0,welcome.scrollDistance),welcome:true},...about,advance('overhead',0,skylineEnd)];
  for(const [key,branch,preview] of [
    ['projects-arrival','Projects','evilduck'],
    ['to-records','Records','education'],
    ['to-contact','Contact','email']
  ]){
    const flight=segment(key,0,end(key),scroll.districtDistances[branch]);
    flight.ease=true;
    tracks.City.push(flight,hold(key,end(key),{branch,preview}));
  }
  const projects=through('projects',[[4,'Cyberspace','cyberspace'],
    [5,'EvilDuck','evilduck'],[6,'Aegis','aegis']]);
  district('Projects',projects,projects.filter(s=>s.key==='projects'));
  itinerary('Cyberspace',['cyberspace','city-map']);
  itinerary('EvilDuck',['evilduck']);
  itinerary('Aegis',['aegis']);
  itinerary('Records',['education','wellcheck']);
  itinerary('Contact',['email','github']);
  for(const [name,segments] of Object.entries(tracks)){
    let length=0;
    for(const s of segments){
      if(s.from!==s.to)s.length*=scroll.travelDistance;
      s.start=length;length+=s.length;
    }
    tracks[name]={segments,length};
  }
  return tracks;
}
