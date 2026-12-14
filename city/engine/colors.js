import {sceneSettings} from '../config/tour-config.js';
export const BG_COLOR = sceneSettings.background;
export const EDGE_COLOR = sceneSettings.edges;
export const WINDOW_COLOR = sceneSettings.windows;
export const ACCENT_COLOR = sceneSettings.accents;
export const GROUND_COLOR = sceneSettings.ground;

export const SOVIET_PALETTE = {
  edge: 0xd4dcde,
  window: 0x82949e,
  accent: 0xff2828,
  ground: 0x24333c,
  centerline: 0x1c2830,
};

export function hexToRgb(hex) {
  return [
    ((hex >> 16) & 255) / 255,
    ((hex >> 8) & 255) / 255,
    (hex & 255) / 255,
  ];
}

// Standard alpha compositing (result = alpha*foreground + (1-alpha)*background),
// applied once per color at build time instead of every frame on the GPU.
// Lets many "translucent" line layers merge into one opaque draw call —
// see city-generator.js / scene-builder.js for where this gets used.
export function blendedColor(hex, alpha) {
  const fg = hexToRgb(hex);
  const bg = hexToRgb(BG_COLOR);
  return [
    fg[0] * alpha + bg[0] * (1 - alpha),
    fg[1] * alpha + bg[1] * (1 - alpha),
    fg[2] * alpha + bg[2] * (1 - alpha),
  ];
}
