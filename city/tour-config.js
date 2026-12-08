// Edit these values and refresh the preview. Scroll distances are in viewport heights.
// Use positive distances and rates, and nonnegative durations. Colors are RGB hex.
export const scroll = {
  glideMs: 2400,          // Higher = slower assisted travel between info pages.
  travelDistance: 1,      // Higher = more manual scrolling for every travel leg.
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
  glideMs: 850,          // First scroll into About Me.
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
