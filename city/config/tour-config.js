// Tune the camera, city, and tour controls here, then refresh.
// World distances use city units. Scroll distances use viewport heights unless marked as pixels.

// Camera pacing and scroll behavior.
export const scroll = {
  assistStopFraction: 0.5,        // Default fraction into the first stop to land after assisted entry.
  projectReturnDistance: 1.8,     // Scroll distance for the flight back to the Projects gallery.
  districtExitDistance: 0.28,     // Backward scroll past a district entrance that returns to its overlook.
  readerExitPixels: 48,           // Wheel or swipe distance past the reader's edge needed to close it.
  readerResumeDistance: 0.06,     // How far the tour advances when closing the reader by scrolling.
  entryGlideMs: 7500,             // Default hands-off duration after entering a district, before the district cap.
  entryEase: 'inOutSine',         // Monotonic Anime.js easing for pointer-activated district entry.
  glideEase: 'inOutSine',         // Monotonic Anime.js easing for short scroll-assist arrivals.
  keyboardEase: 'outSine',        // Monotonic Anime.js easing for keyboard-initiated flights.
  entryMaxSpeed: 2.5,             // Maximum playback-speed multiplier when scrolling along with a flight.
  glideMs: 6000,                  // Default duration of automatic travel between stops, in milliseconds.
  districtGlideLimitMs: 4000,     // Maximum duration of automatic entry and stop-to-stop flights inside a district.
  travelDistance: 0.6,           // Base scroll budget for a travel leg. Higher values require more scrolling.
  readingDistance: 1,            // Scroll distance that holds the camera still on a page.
  assist: true,                  // Enable the short automatic approach to a nearby page for all input types.
  assistOnTouch: true,           // Enable assist on touch devices and use the touch-specific thresholds.
  touchAssistArrivalFraction: 0.32, // Maximum fraction of a leg remaining for touch assist to engage.
  touchAssistArrivalDistance: 0.42, // Maximum scroll distance remaining for touch assist to engage.
  touchAssistThresholdPixels: 12, // Minimum touch gesture travel before assist can engage.
  jumpMs: 1000,                  // Duration of a camera jump to a stop. Zero makes jumps instant.
  jumpMaxLift: 75,               // Maximum height added to the camera jump arc, in city units.
  assistArrivalFraction: 0.18,   // Maximum fraction of a leg remaining for regular scroll assist to engage.
  assistArrivalDistance: 0.22,   // Maximum scroll distance remaining for regular scroll assist to engage.
  assistDelayMs: 320,            // How long scroll activity must settle before assist starts.
  assistThresholdPixels: 24,     // Minimum regular scroll gesture travel before assist can engage.
  assistMinimumMs: 650,          // Duration of the short assisted approach onto a page.
  followRate: 17,                // How quickly the camera catches up to native scroll, in inverse seconds.
  minReplayDistance: 0.65,       // Minimum scroll budget assigned to a recorded travel leg before pacing multipliers.
  maxReplayDistance: 3,          // Maximum scroll budget assigned to a recorded travel leg before pacing multipliers.
  aboutDistances: [1.72, 0.8],  // Scroll-budget multipliers for the first and second About Me replay legs.
  // Incoming travel budget for each named district. Contact also supplies the return-to-welcome budget.
  districtDistances: {
    Projects: 2.4,               // Also supplies the outbound flight budget for individual Projects cards.
    "Games in Progress": 3,     // Projects to Games in Progress.
    Writing: 4,                  // Games in Progress to Writing.
    Records: 2,                  // Writing to Records.
    Contact: 4.5,                // Records to Contact, and Contact back to the welcome overlook.
  },
};

// Welcome camera and the first overlook.
export const welcome = {
  drone: {
    speed: 17,                   // Street flythrough speed in city units per second before corner slowdown.
    height: 6.5,                 // Base street flythrough height in city units.
    heightVariation: .65,       // Amplitude of the drone's vertical drift in city units.
    lookAhead: 10,               // Distance ahead on the street path used to calculate the heading.
    turnRate: 1.1,               // Maximum yaw change in radians per second.
    cornerPace: .28,            // Speed multiplier at sharp turns (0–1).
  },
  scrollDistance: 0.65,          // Scroll budget of the initial welcome segment.
  orbitRadius: 425,              // Distance from the About Me overlook's orbit center, in city units.
  orbitHeight: 175,              // Camera height of the About Me orbit, in city units.
  lookAtHeight: 27,              // Height of the About Me orbit's aim point, in city units.
  orbitSpeed: 0.13,              // Welcome orbit speed in radians per second.
  startingAngle: 0.65,          // Initial orbit angle in radians relative to the About Me entrance.
};

// Camera optics, travel framing, and render quality.
export const view = {
  fovDegrees: 55,                // Base vertical field of view in degrees. Narrow screens widen it.
  travelLook: {
    samples: 48,                 // Samples per flight used to estimate distance and bends.
    strength: .94,              // Maximum blend weight of the dynamic heading (0–1).
    turnRate: 6,                 // Heading response rate in inverse seconds.
    endpointFraction: .18,      // Fraction of the flight used to blend the heading near endpoints.
    maxPitchDegrees: 65,         // Maximum upward or downward dynamic pitch.
    shortDistance: 110,          // Flight span where dynamic travel heading begins to blend in.
    longDistance: 240,           // Flight span where distance weighting reaches full strength.
    gentleTurnDegrees: 15,       // Bend angle above which dynamic heading starts to fade.
    sharpTurnDegrees: 50,       // Bend angle at which dynamic heading is fully suppressed.
  },
  msaaSamples: 2,                // Coverage samples per render pixel, capped by GPU support.
  sharpen: 0.2,                  // Local contrast after downsampling. Zero disables sharpening.
  pixelRatioLimit: 2,            // Maximum device pixel ratio used to size the main canvas.
  ssaaScale: 2,                  // Supersampling multiplier per render dimension. Use 1 for native density.
  maxRenderPixels: 9_000_000,    // Total pixel budget for the supersampled render target.
  pageWidth: 12/16,              // Target page width as a fraction of the viewport.
  pageHeight: 7/9,               // Target page height as a fraction of the viewport.
  wallCoverage: 0.94,            // Maximum usable fraction of the facade when placing a page.
};

// Street animation. Sizes use [width, height, length] in city units.
export const traffic = {
  carSize: [1.45,1.25,3.1],      // Car dimensions.
  walkerSize: [0.45,1.55,0.43],  // Pedestrian dimensions.
  tramSize: [3,3,13],            // Tram dimensions.
  carHeight: 0.7,                // Car center's height above street level.
  walkerHeight: 0.78,            // Pedestrian center's height above street level.
  tramHeight: 10.6,              // Tram center's height above ground.
  laneOffset: 0.24,              // Car offset from the road centerline as a fraction of road width.
  sidewalkOffset: 0.75,         // Pedestrian offset beyond the road edge, in city units.
  minimumPairs: 2,               // Minimum number of car-and-pedestrian pairs per usable road.
  carSpeedVariants: 4,           // Number of car speed tiers, one city unit per second apart.
  walkerSpeedVariants: 3,        // Number of walking speed tiers.
  walkerSpeedStep: 0.18,         // Difference between walking speed tiers in city units per second.
  speedScale: 1,                 // Global speed multiplier for all street movement.
  spacing: 38,                   // Road length per car-and-pedestrian pair, in city units.
  carSpeed: 5,                   // Base driving speed in city units per second.
  walkerSpeed: 0.9,              // Base walking speed in city units per second.
  tramSpeed: 9,                  // Tram speed in city units per second.
  tramColor: 0xffae65,           // RGB color of trams.
  outerCars: [0xffbd76, 0x72b5c9, 0x72b5c9], // Rotating car palette outside downtown.
  outerWalker: 0xeab897,         // RGB color of pedestrians outside downtown.
  downtownCars: [0x45fff0, 0xff5089, 0xffdb42], // Rotating downtown car palette.
  downtownWalkers: [0xff94fd, 0xbaff57], // Rotating downtown pedestrian palette.
};

// Replay sources, flight clearance, and the order of districts.
export const routePlan = {
  aboutFile: '/city/about.json',               // Recorded camera replay for the About Me pages.
  districtsFile: '/city/routes/districts.json', // Recorded district camera routes and wall placements.
  aboutTimes: {
    about: 11,                   // About Me stop time in the replay, in seconds.
    build: 13.5,                 // Build stop time in the replay, in seconds.
  },
  cruiseHeight: 110,             // Baseline altitude used by long generated flights.
  cruiseDistance: 180,           // Horizontal span at which generated flights use full cruise clearance.
  roofClearance: 20,             // Vertical clearance added over roofs along a generated flight.
  corridorWidth: 12,             // Extra lateral distance used when checking for roofs near the flight.
  approachDistance: 32,          // Distance used by terminal approaches and to skip cruise on very short legs.
  approachHeight: 18,            // Height added to the approach waypoint.
  flightUnitsPerSecond: 45,      // Speed used to assign replay durations to generated legs.
  orbitSpeed: 0.095,             // District overlook orbit speed in radians per second.
  // Each entry has a display name, orbit center [x,y,z], radius, camera height,
  // and page IDs in scroll order. Radius and height use city units.
  districts: [
    { name:'About Me', center:[0,welcome.lookAtHeight,0], radius:welcome.orbitRadius, height:welcome.orbitHeight, pages:['about','build'] },
    {
      name: 'Projects',
      center: [580,50,-42],
      radius: 235,
      height: 180,
      galleryCamera: {
        roofClearance: 14,       // Extra altitude over the highest nearby roof behind the gallery.
        transitionMs: 850,       // Time for the camera to blend into or out of the gallery view.
      },
      pacing: {
        entryMs: 15000,         // Projects entry duration before the district-wide duration cap.
        travelScale: 1.35,      // Multiplier for manual scrolling on Projects travel legs.
        minGlideMs: 9000,       // Unused by the current flight scheduler.
        maxGlideMs: 11500,      // Unused by the current flight scheduler.
        msPerReplaySecond: 1300, // Unused by the current flight scheduler.
        arrivalInset: 0.04,    // Fraction into the first stop at which assisted entry lands.
      },
      pages: ['cyberspace','evilduck','aegis','wellcheck','ab-kya'],
    },
    { name:'Games in Progress', center:[391,12,-165], radius:95, height:92, pages:['ab-kya'] },
    { name:'Writing', center:[73,12,-452], radius:82, height:88, pages:['writing'] },
    { name:'Records', center:[14,14,-525], radius:130, height:110, pages:['education','credential'] },
    { name:'Contact', center:[-510,16,-5], radius:138, height:114, pages:['email'] },
  ],
  // Optional fields to replace on an imported wall, keyed by page ID.
  // For example: education: {width: 14, y: 4.5}
  wallOverrides: {},
};

// 3D scene and rendering. Colors here are numeric RGB hex values.
export const sceneSettings = {
  layout: 'legacy',              // Layout ID used with the seed to identify saved city geometry.
  seed: 1337,                    // Reproducible city generation seed. Changes can invalidate recorded wall placements.
  near: 0.5,                     // Default near clipping distance in city units.
  far: 4200,                     // Far clipping distance in city units.
  fogStart: 260,                 // Distance at which fog begins.
  fogEnd: 3600,                  // Distance at which fog becomes fully opaque.
  maxFrameSeconds: 0.12,        // Maximum simulated time per frame after a stall.
  background: 0x050b16,          // Default scene and fog color.
  edges: 0x8fe9ff,               // Default building outline color.
  windows: 0x2c7a94,             // Default window color.
  accents: 0xd6faff,             // Default color of highlighted details.
  ground: 0x1c4a5c,              // Default color of ground linework.
  glitch: {
    speedScale: 1,               // Speed multiplier of the building glitch cycle.
    extrudeScale: 1,             // Multiplier for how far glitch cubes push out from facades.
    sizeScale: 1,                // Base size multiplier for glitch cubes.
    densityScale: 0.26,          // Fraction of available glitch cubes included in the scene.
    jitterScale: 1,              // Multiplier for glitch cube jitter.
  },
};

// Wall page styling and close-up camera framing.
export const wallStyle = {
  background: '#06121b',         // Wall page background.
  border: '#416572',             // Wall page border color.
  title: '#8fe9ff',              // Wall page heading color.
  text: '#e3f9ff',               // Wall page body text color.
  font: 'sans-serif',            // CSS font family for wall pages.
  borderPixels: 2,               // Wall page border width in CSS pixels.
  margin: 0.085,                 // Page padding as a fraction of its shorter dimension.
  titleSize: 0.085,              // Heading size as a fraction of the shorter page dimension.
  lineSize: 0.048,               // Body text size as a fraction of the shorter page dimension.
  lineSpacing: 1.55,             // Unitless line height for wall page text.
  wallOffset: 0.12,              // Gap between the wall page and facade in city units.
  minCameraDistance: 1,          // Minimum computed wall camera distance in city units.
  nearFraction: 0.998,           // Wall camera's near plane as a fraction of camera-to-page distance.
  clippingTransition: 0.12,      // Fraction of a flight at each end used to blend the near clipping plane.
};

// CSS custom properties for the site, tour controls, and reader.
export const theme = {
  "background": "#050b16",        // Page background and welcome overlay tint.
  "body-font": "Barlow, system-ui, sans-serif", // Main interface font stack.
  "district-title-font": "'Instrument Serif', Georgia, serif", // District and gallery title font stack.
  "sign-font": "'Barlow Condensed', 'Arial Narrow', sans-serif", // Welcome and gallery card heading font stack.
  "hud-font": "'IBM Plex Mono', monospace", // Prompts, boot terminal, and glyph readouts.
  "interface-shadow": "0 1px 4px #050b16, 0 2px 12px #050b16, 0 0 16px #050b16", // Text shadow over the city.
  "text": "#f7f3ea",              // Default interface text color.
  "district-color": "#90ebff",    // Unused by the current styles.
  "accent": "#8fe9ff",            // Highlight color for hover and focus states.
  "reader-border": "#6395a8",     // Reader border and divider color.
  "reader-background": "#171d20", // Reader dialog background.
  "backdrop": "#020a14b8",        // Overlay behind dialogs. The last hex pair sets opacity.
  "link": "#96ecff",              // Default color for links and subtitles in page content.
  "hud-inset": "clamp(18px,4vw,64px)", // Responsive horizontal inset for the interface controls.
  "reader-width": "32rem",        // Maximum preferred reader width, further limited by viewport width.
  "reader-height": "88dvh",       // Maximum reader height relative to the visible viewport.
  "welcome-animation": ".100s",   // Welcome CSS entrance duration after the tour applies its theme.
  "hud-vertical": "24px",         // Distance from the top of the viewport to the site name.
};

// Road geometry in city units. Geometry changes may require updated camera recordings.
export const layout = {
  blockSize: 34,                 // Width of a downtown block footprint.
  streetWidth: 10,               // Width of roads separating downtown blocks.
  downtownRotation: 0.22,        // Angle of the downtown grid in radians.
  ringRadius: 170,               // Base radius of the ring road around downtown.
  cityRadius: 330,               // Outer radius for organic street growth.
  maxRoads: 420,                 // Road count limit used while growing organic streets.
};

// Outer district geometry. key selects the generator plan, title labels the map,
// angle rotates the district in radians, and park is [local x, local z, x radius, z radius].
export const districts = [
  { key:'projects', title:'Projects', angle:Math.PI/2, park:[-68,19,32,24] },
  { key:'records', title:'Records', angle:Math.PI, park:[-75,22,26,27] },
  { key:'contact', title:'Contact', angle:-Math.PI/2, park:[-47,13,29,24] },
];
