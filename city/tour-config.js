// Edit these values and refresh the preview. Scroll distances are in viewport heights.
// Use positive distances and rates, and nonnegative durations. Colors are RGB hex.
export const scroll = {
  landingInset:0.015, assistStopFraction:0.5, introDistance:0.36, skipButtonDistance:0.6,
  glideMs: 3200,          // Higher = slower assisted travel between info pages.
  travelDistance: 1.5,      // Higher = more manual scrolling for every travel leg.
  readingDistance: 1,     // Scrolling available while a page stays still.
  assist: true,
  assistDelayMs: 220,     // Wait after the last scroll input before assisting.
  followRate: 12,         // Higher = camera follows scroll input more tightly.
  returnDistanceScale: 0.55,
  replayDistancePerSecond: 0.38,
  minReplayDistance: 0.65,
  maxReplayDistance: 3,
  aboutDistances: [1.72, 0.68, 0.5, 0.8], // Four travel legs in recorded order.
  districtDistances: {Projects: 2.4, Records: 5, Contact: 4.5},
};

export const welcome = {
  glideMs: 1000,          // First scroll into About Me.
  scrollDistance: 0.65,
  orbitRadius: 425,      // City units.
  orbitHeight: 175,
  lookAtHeight: 27,
  orbitSpeed: 0.13,      // Radians per second.
  startingAngle: 0.65,   // Radians relative to the About Me entrance.
  titleCutoff: 0.18,     // Fraction of the welcome flight.
};

export const view = {
  fovDegrees: 55,
  pixelRatioLimit: 2,
  pageWidth: 12/16,      // Fractions of the viewport. Keep both between 0 and 1.
  pageHeight: 7/9,
  wallCoverage: 0.94,    // Maximum usable fraction of the facade.
  texturePixelRatio: 1.5,
  textureMaxPixels: 1440,
  openCardMs: 250,
};

export const traffic = {
  carSize:[1.45,1.25,3.1], walkerSize:[0.45,1.55,0.43], tramSize:[3,3,13], // width, height, length
  carHeight:0.7, walkerHeight:0.78, tramHeight:10.6, laneOffset:0.24, sidewalkOffset:0.75,
  minimumPairs:2, carSpeedVariants:4, walkerSpeedVariants:3, walkerSpeedStep:0.18,
  speedScale: 1,
  spacing: 38,           // City units per car and pedestrian pair.
  carSpeed: 5,           // Base speeds in city units per second.
  walkerSpeed: 0.9,
  tramSpeed: 9,
  tramColor: 0xffae65,
  outerCars: [0xffbd76, 0x72b5c9, 0x72b5c9],
  outerWalker: 0xeab897,
  downtownCars: [0x45fff0, 0xff5089, 0xffdb42],
  downtownWalkers: [0xff94fd, 0xbaff57],
};

// Tour copy and navigation labels
export const copy = {
  name: 'Gajanan Lohar', welcome: 'Welcome to my website', city: 'Legacy City',
  about: 'About Me', introTitle: 'About me',
  introBody: 'I study computer science at Scaler School of Technology, with a focus on cybersecurity. I build games and run my own systems.',
  districts: 'Districts', enter: 'Enter', read: 'Read', back: 'Back to',
  close: 'Back to tour', skip: 'Skip to districts', parentCity: 'districts',
  enterHint: 'Scroll to continue', readHint: 'Select the wall or keep scrolling ↓',
  returnHint: 'Returning · scroll ↓', endHint: 'End of tour · scroll up to revisit',
  scrollHint: 'Scroll to explore ↓', error: 'City view unavailable',
};

// Replay times are seconds. Project entrance indices are zero-based waypoints.
// Branch names must match the distance and itinerary keys above/below.
export const routePlan = {
  aboutFile: '/city/about.json', overheadFile: '/city/routes/overhead.json',
  districtsFile: '/city/routes/districts.json',
  aboutTimes: [0,10.8,11,12,13.5], skylineExitIndex: 4,
  districtEntries: [
    ['projects-arrival','Projects','evilduck'],
    ['to-records','Records','education'],
    ['to-contact','Contact','email'],
  ],
  projectEntries: [[4,'Cyberspace','cyberspace'],[5,'EvilDuck','evilduck'],[6,'Aegis','aegis']],
  itineraries: {Cyberspace:['cyberspace','city-map'], EvilDuck:['evilduck'], Aegis:['aegis'],
    Records:['education','wellcheck'], Contact:['email','github']},
  // Optional per-card placement overrides for the imported district file.
  // Example: education: {width: 14, y: 4.5}
  wallOverrides: {},
};

export const sceneSettings = {
  // A different layout or seed requires matching wall IDs and replay files.
  layout: 'legacy', seed: 1337, antialias: true, near: 0.5, far: 4200,
  fogStart: 260, fogEnd: 3600, maxFrameSeconds: 0.12,
  background: 0x050b16, edges: 0x8fe9ff, windows: 0x2c7a94, accents: 0xd6faff, ground: 0x1c4a5c,
  glitch: {speedScale:1, extrudeScale:1, sizeScale:1, densityScale:0.65, jitterScale:1},
};

export const wallStyle = {
  background:'#06121b', border:'#416572', title:'#8fe9ff', text:'#e3f9ff',
  font:'sans-serif', borderPixels:2,
  // Fractions of the shorter texture dimension, except lineSpacing (in lines).
  margin:0.085, titleSize:0.085, lineSize:0.048, lineSpacing:1.55,
  wallOffset:0.12, minCameraDistance:1, nearFraction:0.998, clippingTransition:0.12,
  openingScale:0.3, openingOpacity:0.3, openingEasing:'ease-out',
};

// CSS colors and sizes for the on-screen controls and reader.
export const theme = {
  "background": "#050b16",
  "body-font": "Barlow, system-ui, sans-serif",
  "sign-font": "'Barlow Condensed', 'Arial Narrow', sans-serif",
  "sign-background": "#171c20f5",
  "action-background": "#f5f0e6",
  "text": "#f7f3ea",
  "district-color": "#90ebff",
  "button-background": "#1a2023",
  "button-border": "#638e9e",
  "accent": "#8fe9ff",
  "intro-background": "#050b16eb",
  "action-text": "#14191b",
  "reader-border": "#6395a8",
  "reader-background": "#171d20",
  "backdrop": "#020a14b8",
  "link": "#96ecff",
  "hud-inset": "clamp(18px,4vw,64px)",
  "reader-width": "32rem",
  "reader-height": "88dvh",
  "welcome-top": "58%",
  "welcome-size": "clamp(2rem,6vw,5rem)",
  "welcome-animation": ".55s",
  "hud-vertical": "24px"
};

export const cards = {
  about: {title:'Gajanan Lohar', lines:['Computer science at Scaler','Focused on cybersecurity'], body:'I study computer science at Scaler School of Technology, with a focus on cybersecurity.'},
  build: {title:'What I build', lines:['Narrative games in Unity','Systems I host myself'], body:'I build narrative games, run my own infrastructure, and experiment with interactive worlds.'},
  cyberspace: {title:'Cyberspace', lines:['A procedural city in Three.js','Explore the project'], body:'This portfolio runs inside Legacy City. A seeded generator lays out its streets and buildings, while recorded camera paths connect the districts.', image:'/city/projects.webp',imageAlt:'The Projects skyline in Legacy City', link:['Source on GitHub','https://github.com/lanofgajanan/Cyberspace']},
  'city-map': {title:'City map',lines:['Buildings, walls and routes','Open the editor'],body:'Each building and wall has an address. The map editor uses those addresses to frame a facade, place a stop, and generate a camera route between stops.',link:['Explore Cyberspace','https://github.com/lanofgajanan/Cyberspace']},
  evilduck: {title:'EvilDuck',lines:['Cybersecurity project','View repository'],body:'Visit the public EvilDuck repository.',link:['EvilDuck on GitHub','https://github.com/lanofgajanan/EvilDuck']},
  aegis: {title:'Aegis',lines:['Self-hosted infrastructure','Explore the device'],body:'Aegis brings private DNS, personal cloud storage, and remote access together on a mini PC.',link:['Visit the Aegis project page','/aegis/']},
  education: {title:'Education',lines:['Scaler School of Technology','Computer science'],body:'I study computer science at Scaler School of Technology, with a particular interest in cybersecurity.'},
  wellcheck: {title:'WellCheck',lines:['A 12-hour hackathon build','React Native + Firebase'],body:'Built during a 12-hour hackathon, WellCheck connects elderly users and volunteers through SOS alerts, medicine reminders, and check-ins.',link:['WellCheck on GitHub','https://github.com/lanofgajanan/WellCheck']},
  email: {title:'Email',lines:['Get in touch','Open contact details'],body:'You can reach me at lanofgajanan@gmail.com.',link:['Send an email','mailto:lanofgajanan@gmail.com']},
  github: {title:'GitHub',lines:['Gajanan Lohar','Browse repositories'],body:'Find my projects and development updates on GitHub.',link:['Visit my GitHub profile','https://github.com/lanofgajanan']}
};

// City geometry in world units. Moving streets or districts can require new recordings.
export const layout = {blockSize:34, streetWidth:10, downtownRotation:0.22, ringRadius:170, cityRadius:330, maxRoads:420};
export const districts = [
  {key:'projects', title:'Projects', angle:Math.PI/2, park:[-68,19,32,24]},
  {key:'records', title:'Records', angle:Math.PI, park:[-75,22,26,27]},
  {key:'contact', title:'Contact', angle:-Math.PI/2, park:[-47,13,29,24]}
];
