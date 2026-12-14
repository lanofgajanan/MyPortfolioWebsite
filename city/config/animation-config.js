// UI animation settings. Timings are in milliseconds unless the value includes a CSS unit.
// Camera and scroll motion live in tour-config.js.
export const motion = {
  // Per-letter vector effect on the welcome heading and Projects title.
  techText: {
    introMs: 1000,             // Time between showing the first and last glyph.
    speed: .9,                 // Dashed-outline animation cycles per second.
    fontSize: 150,             // Maximum responsive glyph size in CSS pixels.
    fontWeight: 600,           // Weight of the font used for the glyphs.
    letterSpacing: -.05,       // Tracking in em. Negative values bring letters closer.
    dashLength: 4,             // Length of each outline dash in CSS pixels.
    dashGap: 2,                // Gap between outline dashes in CSS pixels.
    strokeWidth: 1,            // Resting glyph outline width in CSS pixels.
    hoverStrokeWidth: 2.5,     // Highlighted glyph outline width in CSS pixels.
    frameWidth: 2,             // Measurement frame border width in CSS pixels.
    specks: 15,                // Number of marks around the frame. Zero hides them.
    idle: true,                // Cycle the highlight when no glyph is hovered.
    idleLetterMs: 420,         // How long each glyph stays highlighted during idle cycling.
    idlePauseMs: 900,          // Pause between passes and after the pointer leaves.
    selection: true,           // Show a border and handles around the highlighted glyph.
    labels: true,              // Show the character and its measured width and height.
    guides: true,              // Show the title's alignment guides.
    sweep: true,               // Animate a sweep across the highlighted glyph's frame.
  },

  // CSS custom properties for the startup overlay.
  theme: {
    'welcome-animation': '1s', // Initial CSS duration for the welcome animation. The tour theme overwrites it at startup.
    'boot-background': '#050b10', // Background behind the log and on the reveal tiles.
    'boot-command': '#a7f4fc', // Color of the typed command.
    'boot-prompt': '#63afbc',  // Color of the command prompt and log labels.
    'boot-status': '#b7cbd0',  // Color of the terminal messages.
    'boot-seam': '#10212a',    // Border color between reveal tiles.
  },
  command: 'city.open("legacy")', // Command displayed after the continue prompt.
  typingMs: 58,               // Delay between typed characters.
  loadingMs: 850,             // Hold the completed log this long once the city is ready.
  logIntervalMs: 210,         // Time between the start of successive log lines.
  logFadeMs: 140,             // Time for one log line to fade in.
  // Terminal output in display order. Each pair is [bracket label, message].
  bootLog: [
    ['boot','Starting Legacy City shell…'],
    ['disk','Mounting portfolio archive'],
    ['grid','Indexing city districts'],
    ['path','Plotting flythrough route'],
    ['lens','Calibrating street camera'],
    ['feed','Opening live city feed…']
  ],

  // Animated character field behind the continue prompt.
  glitch: {
    glyphs: '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ/<>+=', // Characters selected for the grid.
    colors: ['#214653','#427583','#71c4c4'], // Palette for flashes, up to eight colors.
    fontSize: 19,             // Glyph size in CSS pixels.
    fontFamily: 'monospace',  // CSS font family used to draw the glyphs.
    spacing: .6,              // Extra cell spacing as a fraction of the glyph size.
    density: .8,              // Fraction of cells populated at rest (0–1).
    baseOpacity: .19,         // Resting glyph opacity (0–1).
    baseColor: '#93c4cb',     // Resting glyph color.
    glitchAmount: .45,        // Frequency of random flashes. Zero disables them.
    speed: .55,               // Rate multiplier for glyph changes and movement.
    smooth: true,             // Fade and brighten cells gradually.
    interactive: true,        // Reveal more glyphs around the pointer.
    cursorRadius: 115,        // Radius of the pointer effect in CSS pixels.
    clickEffect: 'tear',      // 'burst' sends out rays. 'tear' uses the tear effect.
    flow: .35,                // Strength of the drifting brightness pattern (0–1).
    edgeFade: .12,            // Edge fade width as a fraction of the shorter canvas side.
    centerFade: .35,          // How much to dim the area behind the continue prompt (0–1).
    intro: true,              // Animate the grid's entrance when the prompt first appears.
    dpr: 1,                   // Canvas render pixel ratio, capped at 2.
  },

  // Tiles covering the city after the terminal log.
  panels: {
    columns: 12,              // Number of tiles across the screen.
    rows: 4,                  // Number of tiles down the screen.
    first: 17,                // First featured tile, using zero-based row-major order.
    second: 33,               // Second featured tile, using the same indexing.
    blinkOpacity: .9,         // Peak opacity when the first tile flashes back on (0–1).
    waveBlinkOpacity: .45,    // Peak flash opacity for the tiles in the wave (0–1).
    firstMs: 90,              // Initial fade-out duration of the first tile.
    blinkAt: 210,             // Start of the first blink, measured from panel reveal.
    blinkMs: 65,              // Time for a tile to flash back on.
    blinkSpacingMs: 350,      // Time between successive blinks of the first tile.
    firstBlinks: 2,           // Number of flashes for the first tile after it initially fades out.
    relightMs: 100,           // Time for a tile to fade out again after a flash.
    secondAt: 850,            // Start time of the second featured tile from panel reveal.
    secondMs: 120,            // Fade-out duration of the second featured tile.
    waveAt: 1120,             // Start time of the remaining tile wave from panel reveal.
    fadeMs: 95,               // Initial fade-out duration of each tile in the wave.
    totalMs: 2980,            // Target end time of the wave. Keep above waveAt + fadeMs + blinkMs + relightMs.
  },

  // Per-letter title animation for districts that use the split-text reveal.
  districtTitle: {
    duration: 760,            // Duration of one letter's entrance.
    letterDelay: 34,          // Delay between consecutive letters.
    ease: 'outCubic',         // Default Anime.js easing for each letter.
    sweepMs: 880,             // Duration of the light sweep across the title.
    // Each district can set a flash color and override the letter transforms.
    districts: {
      'About Me': {
        color: '#9deeff',     // Letter flash and sweep color.
        y: ['.9em',0],        // Rise from below the word mask to the baseline.
        rotateX: [-55,0],     // Unfold around the horizontal axis, in degrees.
      },
      'Games in Progress': {
        color: '#ff9ed6',     // Letter flash and sweep color.
        clipPath: ['inset(0% 100% 0% 0%)','inset(0% 0% 0% 0%)'], // Reveal each glyph from left to right.
        ease: 'steps(4)',     // Reveal in four discrete steps.
      },
      Writing: {
        color: '#ffe5a4',     // Letter flash and sweep color.
        x: ['-.55em',0],      // Slide in horizontally from the left.
        skewX: [24,0],        // Straighten the horizontal slant, in degrees.
      },
      Records: {
        color: '#a9e5a1',     // Letter flash and sweep color.
        clipPath: ['inset(49% 0 49% 0)','inset(0% 0 0% 0)'], // Reveal outward from each glyph's middle.
      },
      Contact: {
        color: '#bbadff',     // Letter flash and sweep color.
        y: ['-.66em',0],      // Drop from above the word mask to the baseline.
        rotateY: [68,0],      // Rotate from a side angle to face forward, in degrees.
      },
    },
  },
  departMs: 380,             // Time for a district title to fade out as the camera leaves.
  departY: -5,               // Vertical travel of the departing title in CSS pixels. Negative moves up.

  // Reader opening, content reveal, pointer tilt, and return to the wall.
  reader: {
    openingOpacity: .3,      // Starting opacity when the reader opens (0–1).
    openingScale: .3,        // Fallback starting size when the wall dimensions are unavailable.
    openMs: 550,             // Time to expand from the wall into the reader.
    closeMs: 360,            // Time to return a fully open reader to the wall.
    openEase: 'outCubic',    // Anime.js easing for opening and revealing content.
    closeEase: 'inQuad',    // Anime.js easing for closing.
    textDelayMs: 0,         // Extra wait after opening before content starts to appear.
    textMs: 720,            // Fade-and-slide duration per content element.
    staggerMs: 95,          // Delay between reveals of successive content elements.
    textY: 8,               // Starting vertical offset in CSS pixels. Positive starts below.
    perspective: 900,       // CSS perspective distance in pixels for pointer tilt.
    tiltDegrees: 10,        // Maximum pointer-driven tilt on either axis.
    tiltMs: 160,            // Time for the tilt to respond or reset.
  },

  // Projects carousel geometry, transitions, and input.
  carousel: {
    radiusScale: 2.5,       // Multiplier for the computed carousel ring radius.
    exitMs: 320,            // Gallery fade-out duration when a project is selected.
    settleDelayMs: 230,     // Initial delay before cards start appearing.
    revealMs: 640,          // Entrance animation duration per card.
    revealStaggerMs: 90,    // Delay between entrances of successive cards.
    revealY: 18,            // Starting offset below the resting card, in CSS pixels.
    spotlightRadius: 9,     // Radius of the pointer spotlight in rem.
    spotlightStrength: .38, // Spotlight peak opacity (0–1).
    turnEase: 'outCubic',   // Anime.js easing for turn and reveal animations.
    turnMs: 780,            // Time for the ring to snap to the selected card.
    cardWidth: 260,         // Maximum card width in CSS pixels.
    aspect: 1.12,           // Card width divided by height.
    widthFraction: .48,     // Maximum card width as a fraction of carousel width.
    heightFraction: .73,    // Maximum card height as a fraction of carousel height.
    perspective: 1800,      // CSS perspective distance in pixels for the ring.
    tilt: -9,               // Ring camera tilt around the horizontal axis, in degrees.
    gap: 17,                // Space between cards in CSS pixels.
    curve: 1,               // Card curvature. Zero gives flat cards.
    tiles: 8,               // Number of vertical strips used to approximate each curved card.
    overlap: 2,             // Overlap of neighboring strips in CSS pixels to hide seams.
    depthFade: .62,         // Strength of shading as cards turn away from the camera.
    cornerRadius: 12,       // Card corner radius in CSS pixels.
    swipePixels: 6,         // Horizontal drag distance needed to start turning the ring.
    momentumMs: 160,        // How far a recent flick coasts, expressed as time at its release speed.
    flickWindowMs: 85,      // Maximum time since the last drag movement for release momentum.
    wheelPixels: 48,        // Accumulated wheel distance needed to move one card.
    wheelDelayMs: 270,      // Cooldown between wheel-driven turns.
  },
};
