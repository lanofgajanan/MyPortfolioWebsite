// Edit these values and refresh the preview. Scroll distances are in viewport heights.
// Use positive distances and rates, and nonnegative durations. Colors are RGB hex.
export const scroll = {
  assistStopFraction:0.5,
  districtExitDistance:0.28, // Scrolling past the district entrance returns to the overlook.
  readerExitPixels:48,     // Wheel or swipe distance beyond the reader’s edge.
  readerResumeDistance:0.06, // Scroll into the next flight after dismissing the reader.
  entryGlideMs: 10500,     // Hands-off flight duration after clicking Enter.
  entryMaxSpeed: 2.5,     // Maximum automatic playback rate while scrolling forward.
  glideMs: 9000,          // Default hands-off travel time between stops.
  travelDistance: 0.9,      // Higher = more manual scrolling for every travel leg.
  readingDistance: 1,     // Scrolling available while a page stays still.
  assist: true,
  assistDelayMs: 100,     // Wait after the last scroll input before assisting.
  followRate: 17,         // Higher = camera follows scroll input more tightly.
  minReplayDistance: 0.65,
  maxReplayDistance: 3,
  aboutDistances: [1.72, 0.8], // Travel to each of the two recorded pages.
  districtDistances: {Projects: 2.4, "Games in Progress": 3, Writing: 4, Records: 2, Contact: 4.5},
};

export const welcome = {
  scrollDistance: 0.65,
  orbitRadius: 425,      // City units.
  orbitHeight: 175,
  lookAtHeight: 27,
  orbitSpeed: 0.13,      // Radians per second.
  startingAngle: 0.65,   // Radians relative to the About Me entrance.
};

export const view = {
  fovDegrees: 55,
  pixelRatioLimit: 2,
  ssaaScale: 2,          // Multiply each render dimension. Use 1 for native density.
  maxRenderPixels: 6_000_000, // Bound GPU work on large and high-density screens.
  pageWidth: 12/16,      // Fractions of the viewport. Keep both between 0 and 1.
  pageHeight: 7/9,
  wallCoverage: 0.94,    // Maximum usable fraction of the facade.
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

// Replay times are in seconds. Each district lists its wall pages in scroll order.
export const routePlan = {
  aboutFile: '/city/about.json',
  districtsFile: '/city/routes/districts.json',
  aboutTimes: {about:11, build:13.5},
  // Orbit centers, camera radius/height and the pages visited after entry.
  cruiseHeight: 110, approachDistance: 32, approachHeight: 18, flightUnitsPerSecond: 45,
  orbitSpeed: 0.095,
  districts: [
    {name:'About Me', center:[0,welcome.lookAtHeight,0], radius:welcome.orbitRadius, height:welcome.orbitHeight, pages:['about','build']},
    {name:'Projects', center:[580,50,-42], radius:235, height:180,
      pacing:{entryMs:15000, travelScale:1.35, minGlideMs:9000, maxGlideMs:11500, msPerReplaySecond:1300, arrivalInset:0.04},
      pages:['cyberspace','evilduck','aegis','wellcheck','ab-kya']},
    {name:'Games in Progress', center:[391,12,-165], radius:95, height:92, pages:['ab-kya']},
    {name:'Writing', center:[73,12,-452], radius:82, height:88, pages:['writing']},
    {name:'Records', center:[14,14,-525], radius:130, height:110, pages:['education','credential']},
    {name:'Contact', center:[-510,16,-5], radius:138, height:114, pages:['email']},
  ],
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
  // Fractions of the shorter page dimension, except lineSpacing (in lines).
  margin:0.085, titleSize:0.085, lineSize:0.048, lineSpacing:1.55,
  wallOffset:0.12, minCameraDistance:1, nearFraction:0.998, clippingTransition:0.12,
  openingScale:0.3, openingOpacity:0.3, openingEasing:'ease-out',
};

// CSS colors and sizes for the on-screen controls and reader.
export const theme = {
  "background": "#050b16",
  "body-font": "Barlow, system-ui, sans-serif",
  "district-title-font": "'Instrument Serif', Georgia, serif",
  "sign-font": "'Barlow Condensed', 'Arial Narrow', sans-serif",
  "hud-font": "'IBM Plex Mono', monospace",
  "interface-shadow": "0 1px 4px #050b16, 0 2px 12px #050b16, 0 0 16px #050b16",
  "text": "#f7f3ea",
  "district-color": "#90ebff",
  "accent": "#8fe9ff",
  "reader-border": "#6395a8",
  "reader-background": "#171d20",
  "backdrop": "#020a14b8",
  "link": "#96ecff",
  "hud-inset": "clamp(18px,4vw,64px)",
  "reader-width": "32rem",
  "reader-height": "88dvh",
  "welcome-animation": ".55s",
  "hud-vertical": "24px"
};

// City geometry in world units. Moving streets or districts can require new recordings.
export const layout = {blockSize:34, streetWidth:10, downtownRotation:0.22, ringRadius:170, cityRadius:330, maxRoads:420};
export const districts = [
  {key:'projects', title:'Projects', angle:Math.PI/2, park:[-68,19,32,24]},
  {key:'records', title:'Records', angle:Math.PI, park:[-75,22,26,27]},
  {key:'contact', title:'Contact', angle:-Math.PI/2, park:[-47,13,29,24]}
];

export const motion = {
  command: 'city.open("legacy")', typingMs: 100, loadingMs: 1000, panelWaveMs: 700,
  welcomeMs: 850, decryptMs: 750, readerCloseMs: 180,
};
