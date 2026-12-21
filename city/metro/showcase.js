import { Euler, Quaternion, Vector3, MathUtils } from "../three.js";
import { destination } from "./flight.js";

// Subject, seconds on screen, flight to the NEXT subject, Ride start and rate,
// then optional starting metres. Travel never eats into the subject's time.
export const shots = [
  ["plaza", 19, 6],
  ["garden", 13, 12],
  ["cargo", 28, 14, 0, 0.8],
  ["freight", 13, 10, 0, 2, 18500],
  ["delivery", 14, 7],
  ["rebuild", 16, 9, 19, 3.5],
  ["courier", 15, 10, 4, 1.35],
  ["atrium", 16, 9, 20, 1.4],
  ["road", 13, 8],
  ["passenger", 15, 8, 0, 1, 3010],
  ["ramp", 13, 9],
  ["patrol", 13, 8],
  // Six seconds of approach put the car at 2340 m before the covered bay.
  ["arcade", 16, 13, 0, 1, 2148],
  ["shaft", 17, 13, 28, 1.6],
  ["coach", 13, 10, 15],
  ["ferry", 16, 10],
];

const ease = (u) => u * u * (3 - 2 * u);
const mix = (a, b, u) => a + (b - a) * u;

function plaza(camera, u) {
  const { eye, look } = destination(0, camera.aspect);
  const portrait = camera.aspect < 1;
  const angle = mix(Math.atan2(eye.x, eye.z), -0.28, u);
  const distance = mix(Math.hypot(eye.x, eye.z), portrait ? 2940 : 1850, u);
  camera.position.set(distance * Math.sin(angle), mix(eye.y, 1350, u), distance * Math.cos(angle));
  camera.lookAt(look.x * (1 - u), mix(look.y, portrait ? 320 : 570, u), look.z * (1 - u));
}

const ramp = (x, a, b) => MathUtils.smootherstep(x, a, b);
const riseSeconds = 2;
const pullUp = (index) => index === 0 ? 0 : riseSeconds;
const unwrap = (a, b) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a));

// Keep the outgoing vehicle and its scenery alive for the pull-up. Only
// release its timeline once we are far enough away to see the wider district.
function lift(camera, t) {
  const u = t / riseSeconds;
  camera.position.y += 100 * u * u;
  camera.rotateX(-0.47 * ease(u));
}

function crossing(camera) {
  const from = new Vector3(), start = new Quaternion();
  const origin = new Euler(0, 0, 0, "YXZ"), target = origin.clone();
  let course, heading, span;
  function depart() {
    from.copy(camera.position);
    start.copy(camera.quaternion);
    origin.setFromQuaternion(start);
    course = undefined;
  }
  function travel(id, u, seconds) {
    const end = camera.position;
    if (id === "garden") {
      // Same plaza, same side of the towers. Glide down into the opening.
      end.lerpVectors(from, end, ease(u));
      camera.quaternion.slerp(start, 1 - ease(u));
      return;
    }
    target.setFromQuaternion(camera.quaternion);
    if (course === undefined) {
      span = Math.hypot(from.x - end.x, from.z - end.z);
      course = unwrap(origin.y, Math.atan2(from.x - end.x, from.z - end.z));
      heading = span < 1700 ? origin.y : course;
    }
    heading = unwrap(heading, target.y);
    // Clear the local roofs before crossing, then descend over the live
    // subject. The first tangent matches the 100 m/s pull-up at departure.
    const local = span < 1700;
    const altitude = local ? Math.max(from.y, end.y) + 310
      : Math.max(1510, from.y + 440, end.y + 440) + Math.min(880, span * 0.05);
    const y = mix(from.y + 100 * seconds * u, altitude, ramp(u, 0, 0.45));
    const landing = mix(y, end.y, ramp(u, 0.5, 1));
    end.lerpVectors(from, end, ramp(u, 0.12, 0.86));
    end.y = landing;

    // Turn through a continuous heading, even when a live subject crosses
    // north. For nearby subjects pan directly instead of doing a U-turn.
    const enter = ease(Math.min(1, u / 0.63));
    const leave = ease(Math.max(0, (u - 0.37) / 0.63));
    const yaw = local ? mix(origin.y, heading, ease(u))
      : mix(mix(origin.y, course, enter), heading, leave);
    const pitch = mix(mix(origin.x, span > 6500 ? -0.62 : -0.89, enter), target.x, leave);
    const bank = 0.065 * Math.sin(2 * Math.PI * u) * Math.sin(Math.PI * u);
    camera.rotation.set(pitch, yaw, mix(origin.z, target.z, ease(u)) + bank, "YXZ");
  }
  return { depart, travel };
}

export function showcase(camera, flight) {
  const bridge = crossing(camera);
  let index = 0, time = 0, transit = 0, active = false, track;
  function release(world) {
    if (track) world.endTrace();
    track = null;
    active = false;
  }
  function stop(world) {
    release(world);
    time = index = transit = 0;
  }
  function begin(world) {
    const [id, seconds, , start = 0, rate = 1, startMetres] = shots[index];
    if (id !== "plaza" && id !== "garden") {
      track = world.follow({
        follow: id, startMetres,
        previewTime: () => start + MathUtils.clamp(time, 0, seconds) * rate,
      });
    }
    active = true;
  }
  function advance(world, dt) {
    if (!active) begin(world);
    time += dt;
    // Negative shot time counts down to arrival. Sample the destination
    // every frame so moving trains and drones meet the lens without a cut.
    while (time >= shots[index][1] + pullUp(index)) {
      const [, seconds, duration] = shots[index];
      compose(seconds + pullUp(index));
      bridge.depart();
      release(world);
      time -= seconds + duration;
      transit = duration - pullUp(index);
      index = (index + 1) % shots.length;
      begin(world);
    }
  }
  function compose(clock = time) {
    const [id, seconds] = shots[index];
    const u = ease(MathUtils.clamp(clock / seconds, 0, 1));
    const portrait = camera.aspect < 1;
    if (id === "plaza") plaza(camera, u);
    else if (id === "garden") {
      // Descend through the opening between the east and west towers.
      flight.follow({ x: 0, y: 205 + 95 * u, z: 0, radius: mix(875, 515, u),
        heading: mix(-0.29, 0.28, u), polar: mix(0.57, 1.39, u) });
    } else {
      const p = track();
      if (id === "atrium") {
        // Ride outside the glass to clear the roof and doors on both passes.
        p.z = -436;
        p.x = 0;
        p.radius = 36 + 52 * u;
        p.heading = mix(-0.52, 0.48, u);
        p.polar = mix(1.72, 1.12, u);
      } else if (id === "passenger" || id === "freight") {
        p.radius = (id === "freight" ? 138 : 65) * (portrait ? 1.35 : 1);
        p.heading = id === "freight" ? 1.1 - u : -0.95 + u;
        p.polar = mix(0.88, 1.32, u);
      } else if (["delivery", "road", "ramp", "arcade"].includes(id)) {
        p.radius = mix(19, 12, u);
        p.polar = mix(1.18, 1.42, u);
        p.heading += 0.21 - 0.38 * u;
      } else if (id === "ferry" || id === "patrol") {
        p.heading += 0.46 * (2 * u - 1);
        p.polar -= 0.29 * Math.sin(Math.PI * u);
      }
      flight.follow(p);
    }
    // Leave the left side for the name, or the lower half on phones.
    const weight = id === "plaza" ? u : 1;
    if (portrait) camera.rotateX(id === "plaza" ? -0.105 * u : -0.205);
    else {
      // On nearly square screens the east tower would leave the right edge.
      const trim = id === "plaza" ? Math.max(0, 1.26 - camera.aspect) * 0.37 : 0;
      camera.rotateY(Math.atan(0.215 * camera.aspect) * weight - trim);
    }
    camera.rotateZ(0.018 * Math.sin(2 * Math.PI * u));
    if (clock > seconds) lift(camera, clock - seconds);
    if (clock < 0) bridge.travel(id, 1 + clock / transit, transit);
  }
  return { advance, compose, stop, get active() { return active; }, get track() { return track; } };
}
