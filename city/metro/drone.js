import * as T from "../three.js";
import { stops } from "./routes.js";

// Arrival by district. Each row is seconds, world x/y/z in metres, then
// heading, pitch and bank in degrees. Heading zero faces north (-Z).
// Alternate takes stay inside the same surveyed gaps.
function sequence(index, alternate) {
  const side = alternate ? -1 : 1;
  switch (stops[index].id) {
    case "about-me":
      // Dive along the south boulevard, pass between the towers, then
      // turn around the west tower and climb over the office ring.
      return {
        seconds: 6.4,
        keys: [
          [0.95, 80 * side, 565, 1620, 5, -24, 5],
          [1.75, 20 * side, 255, 1040, 0, -3, -3],
          [2.48, -18 * side, 246, 535, 9, 6, 3],
          [3.05, -92, 304, 92, 43, 4, 8],
          [3.68, -376, 463, -136, 88, -9, 5],
          [4.32, -915, 578, -165, 101, -17, -4],
          [5.24, -3090, alternate ? 880 : 725, 610, 48, -20, -6],
        ],
      };
    case "projects":
      // Race the trade road, crest the riverbank and arc around the cylinder.
      return {
        seconds: 6.2,
        keys: [
          [0.95, -4285, 358, 1246, -92, -18, -6],
          [1.6, -3845, 241, 1173, -75, -3, 3],
          [2.3, -3437, 222, 1041, -74, -2, -2],
          [2.95, -2890, 264, 870, -99, 1, -6],
          [4.1, -430, 725, 2180, -129, -14, -5],
          [4.95, alternate ? 1360 : 1110, 535, 3210, -121, -9, 5],
          [5.52, 1410, 436, 3880, -57, 2, 8],
        ],
      };
    case "games-in-progress":
      // Peel left of the exhibition, skim the rooftops and descend into Second Street.
      return {
        seconds: 5.9,
        keys: [
          [1.05, 910, 390, 3470, 15, -9, 6],
          [2.1, -1230, alternate ? 600 : 840, 2050, 53, -21, 4],
          [3.25, -3610, 727, 525, 29, -27, -4],
          [4.17, -4410, 581, -555, -44, -36, -8],
          [4.97, -4013, 370, -608, -76, -26, -3],
        ],
      };
    case "writing":
      // Back out of the market, sweep the west bank and hook around Lab Notes.
      return {
        seconds: 5.8,
        keys: [
          [0.82, -4013, 525, -608, -72, -36, 0],
          [1.65, -4460, 650, 130, -118, -22, -6],
          [2.75, -5310, 490, 1800, -178, -10, -4],
          [3.75, -5560, 310, 3780, -139, -3, 4],
          [4.61, -4920, alternate ? 390 : 265, 4980, -68, 7, 6],
        ],
      };
    case "records":
      // Leave the river low, expose the basin, then drop through the fault.
      return {
        seconds: 6.8,
        keys: [
          [1.05, -3530, 288, 5230, -67, -11, -4],
          [2.12, -740, 483, 3380, -76, -8, 3],
          [3.35, 4970, alternate ? 1400 : 1070, 1560, -62, -21, 3],
          [4.54, 9440, 820, -760, -65, -32, -5],
          [5.31, 10596, 534, -1160, -12, -62, 6],
          [6.04, 10550, 64, -1160, 57, -42, 4],
        ],
      };
    case "github":
      // Climb the fracture wall, chase the eastern avenue and circle the grid.
      return {
        seconds: 6.25,
        keys: [
          [0.87, 10580, 144, -1160, 59, -6, 4],
          [1.6, 10414, 554, -1560, 49, -18, -3],
          [2.55, 9250, 426, -2510, 47, -14, -3],
          [3.55, 7870, 315, -4170, 59, -7, 4],
          [4.55, 7050, 569, -5110, 109, 0, 6],
          [5.28, 6900, alternate ? 759 : 667, -4780, 75, -9, -5],
        ],
      };
    case "archive":
      // Descend onto the east crossing and climb out along the mountain ridge.
      return {
        seconds: 5.95,
        keys: [
          [0.9, 7120, 474, -4770, -64, -21, -6],
          [1.67, 7539, 211, -4517, -132, -4, -7],
          [2.35, 7851, 167, -4201, -139, -4, -2],
          [3.12, 8330, 332, -3430, -144, 1, 3],
          [4.28, 10930, alternate ? 1260 : 1040, -330, -147, -19, 4],
          [5.15, 12820, 1420, 2730, -122, -16, 4],
        ],
      };
    case "contact":
      // Pull away from the boundary and approach through the north-east avenue.
      return {
        seconds: 6.5,
        keys: [
          [1.1, 12100, 1570, 3180, -13, -27, 5],
          [2.22, 8090, 910, 630, 62, -11, 6],
          [3.55, 2650, 680, -1090, 95, -11, 4],
          [4.33, 1250, 303, -722, 117, -5, 3],
          [5.08, 642, 258, -371, 120, 9, -4],
          [5.73, 243, 547, alternate ? -30 : -150, 145, 1, 5],
        ],
      };
    case "welcome":
      // Spiral past the east tower before pulling back to the entrance.
      return {
        seconds: 5.25,
        keys: [
          [0.8, 185, 836, -156, 199, -29, 4],
          [1.55, 207, 611, 223, 248, -7, 6],
          [2.3, 348, 566, 505, 332, -6, 8],
          [3.02, 670, 654, 486, 405, -10, 6],
          [3.85, alternate ? 1210 : 1045, 804, 1080, 398, -16, -4],
        ],
      };
  }
}

const { degToRad, radToDeg, euclideanModulo, lerp } = T.MathUtils;
const shortest = (angle) => euclideanModulo(angle + 180, 360) - 180;

// Direct selections take a shorter aerial crossing and join the final reveal.
// Lift vertically first, especially at the market and inside the fracture.
function crossing(from, eye, approach, start, finish, alternate) {
  const seconds = 3.1 + Math.min(1.9, from.distanceTo(eye) / 8500);
  const turn = shortest(finish - start);
  const offset = alternate ? -0.14 : 0.14;
  const [, x, y, z, heading, pitch, bank] = approach.at(-1);
  const [, leadX, , leadZ] = approach.at(-2);
  const course = Math.atan2(from.x - x, from.z - z);
  const midYaw = start + turn * 0.55;
  const pan = 23 * Math.sin(course - degToRad(midYaw));
  // Approach along the last bend so the camera still carries horizontal
  // momentum when the final reveal changes height.
  const entryX = lerp(x, leadX, 0.55);
  const entryZ = lerp(z, leadZ, 0.55);
  return {
    seconds,
    keys: [
      [seconds * 0.21, from.x, 1650, from.z, start + turn * 0.18, -36, bank],
      [
        seconds * 0.48,
        lerp(from.x, entryX, 0.5) + (entryZ - from.z) * offset,
        alternate ? 2060 : 1840,
        lerp(from.z, entryZ, 0.5) - (entryX - from.x) * offset,
        midYaw + pan, -43, -bank,
      ],
      [seconds * 0.72, entryX, Math.max(1340, y + 230), entryZ, finish + shortest(heading - finish) * 0.4, -39, bank],
      [seconds * 0.86, x, y, z, finish + shortest(heading - finish) * 0.3, Math.min(pitch, -18), bank / 2],
    ],
  };
}

// Shape-preserving Hermite velocities. Match speeds across keys, but flatten
// a reversing axis so a fast descent never overshoots the surveyed street.
function velocities(keys) {
  return keys.map((key, i) => key.map((value, axis) => {
    const prev = keys[i - 1], next = keys[i + 1];
    if (!prev || !next) return 0;
    const a = (value - prev[axis]) / (key[0] - prev[0]);
    const b = (next[axis] - value) / (next[0] - key[0]);
    return a * b > 0 ? 2 * a * b / (a + b) : 0;
  }));
}

export function droneShot(source, target, from, eye, start, finish, alternate = false) {
  const count = stops.length;
  const reverse = (target + 1) % count === source;
  const forward = (source + 1) % count === target;
  let { seconds, keys } = sequence(reverse ? source : target, alternate);
  if (reverse) {
    // A pull-out keeps the same subject in view as the foreground closes.
    keys = keys.reverse().map(([t, x, y, z, yaw, pitch, bank]) =>
      [seconds - t, x, y, z, yaw, pitch, -bank]);
  } else if (!forward) {
    ({ seconds, keys } = crossing(from, eye, keys, radToDeg(start.y), radToDeg(finish.y), alternate));
  }

  keys.unshift([0, from.x, from.y, from.z, radToDeg(start.y), radToDeg(start.x), radToDeg(start.z)]);
  keys.push([seconds, eye.x, eye.y, eye.z, radToDeg(finish.y), radToDeg(finish.x), 0]);
  for (let i = 1; i < keys.length; i++) {
    const prev = keys[i - 1][4];
    keys[i][4] = prev + shortest(keys[i][4] - prev);
  }

  return { seconds, sample: interpolate(keys) };
}

// The inspector draws the first take in tour order, including the return home.
export function tourGuide(vertices) {
  return vertices.flatMap((from, source) => {
    const target = (source + 1) % vertices.length;
    const { seconds, keys } = sequence(target, false);
    const positions = keys.map((key) => key.slice(0, 4));
    const sample = interpolate([[0, ...from.toArray()], ...positions, [seconds, ...vertices[target].toArray()]]);
    return Array.from({ length: 121 }, (_, i) => {
      const point = new T.Vector3();
      sample(seconds * i / 120, point);
      return point;
    });
  });
}

function interpolate(keys) {
  const speed = velocities(keys);
  const pose = new Float64Array(7);
  function sample(time, position, rotation) {
    let i = 0;
    while (i < keys.length - 2 && time > keys[i + 1][0]) i++;
    const a = keys[i], b = keys[i + 1];
    const span = b[0] - a[0];
    const u = T.MathUtils.clamp((time - a[0]) / span, 0, 1);
    const blend = u * u * (3 - 2 * u);
    const axes = rotation ? 6 : 3;
    for (let axis = 1; axis <= axes; axis++) {
      pose[axis] = lerp(a[axis], b[axis], blend)
        + span * u * (1 - u) * ((1 - u) * speed[i][axis] - u * speed[i + 1][axis]);
    }
    position.set(pose[1], pose[2], pose[3]);
    rotation?.set(degToRad(pose[5]), degToRad(pose[4]), degToRad(pose[6]), "YXZ");
  }
  return sample;
}
