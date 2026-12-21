import * as T from "../three.js";
import { createTimeline, cubicBezier } from "../vendor/anime.esm.min.js";
import { stops } from "./routes.js";
import { droneShot } from "./drone.js";
const v = (p) => new T.Vector3(...p);

const clamp = T.MathUtils.clamp;
// A slightly longer deceleration leaves time to read the destination as it approaches.
const glide = cubicBezier(0.28, 0, 0.64, 1);

function choreograph(leg, camera, seconds) {
  const { curve, high, end } = leg;
  const duration = seconds * 1000;
  const start = new T.Euler().setFromQuaternion(camera.quaternion, "YXZ");
  const finish = new T.Euler().setFromQuaternion(end, "YXZ");
  // Pick one continuous heading for the entire shot, even across the ±π seam.
  const yaw = T.MathUtils.euclideanModulo(finish.y - start.y + Math.PI, 2 * Math.PI) - Math.PI;
  const course = Math.atan2(curve.v0.x - curve.v3.x, curve.v0.z - curve.v3.z);
  const strength = high ? 0 : T.MathUtils.smoothstep(curve.getLength(), 1200, 5600);
  const pan = strength * 0.62 * Math.sin(course - (start.y + yaw / 2));
  const bank = 0.04 * strength * Math.sin(yaw / 2);
  const motion = { travel: 0, turn: 0, sweep: 0, zoom: camera.zoom };
  // Seek from the renderer's clock so the lens, pose and scene share a frame.
  const timeline = createTimeline({ autoplay: false })
    .add(motion, { travel: 1, duration, ease: glide }, 0)
    .add(motion, { turn: 1, duration: duration * 0.94, ease: "inOutSine" }, 0)
    .add(motion, {
      sweep: [0, 1, 0],
      zoom: [camera.zoom, 1 - strength * 0.055, 1],
      duration: duration * 0.9,
      ease: "inOutSine",
    }, 0);
  return { ...leg, timeline, motion, duration, elapsed: 0, start, finish, yaw, pan, bank, strength };
}

export function flightCurve(from, eye, satellite = false) {
  const height = Math.max(from.y, eye.y, 1470) + Math.min(1500, from.distanceTo(eye) * 0.155);
  const a = from.clone(),
    b = eye.clone();
  a.y = b.y = height;
  const high = satellite || from.y > 11000;
  if (!high) {
    a.x += Math.sign(eye.x - from.x) * 140;
    b.z += Math.sign(from.z - eye.z) * 105;
  }
  return { curve: new T.CubicBezierCurve3(from, a, b, eye), high };
}
export function destination(index, aspect) {
  if (index === 0 && aspect < 1) return { eye: v([430, 980, 2820]), look: v([-60, 140, 0]) };
  // Keep Origins and the three Homelab floors together above the phone caption.
  if (stops[index].id === "about-me" && aspect < 1)
    return { eye: v(stops[index].eye), look: v([-3820, 264, -670]) };
  return { eye: v(stops[index].eye), look: v(stops[index].look) };
}

export function flight(camera, reduced) {
  let leg = null,
    turn = new T.Euler(0, 0, 0, "YXZ");
  const vector = new T.Vector3();
  const alternate = new Set();
  function zoom(value) {
    if (camera.zoom === value) return;
    camera.zoom = value;
    camera.updateProjectionMatrix();
  }
  function cancel() {
    leg?.timeline.cancel();
    leg = null;
    zoom(1);
  }
  function to(index, seconds = 1, satellite = false) {
    const { eye, look } = destination(index, camera.aspect);
    if (satellite) {
      // Leave room for the eastern archive marker on narrow screens.
      const halfWidth = 15500;
      const height = 1200 + halfWidth / (camera.aspect * Math.tan(T.MathUtils.degToRad(camera.fov / 2)));
      eye.set(0, Math.max(23000, height), 0);
      look.set(0, 0, -1);
    }
    approach(eye, look, seconds, satellite);
  }
  function visit(index, adjacent) {
    const { eye, look } = destination(index, camera.aspect);
    const source = stops.findIndex((_, i) => camera.position.equals(destination(i, camera.aspect).eye));
    if (!reduced.matches && !leg && source >= 0 && source !== index) {
      const route = source * stops.length + index;
      const end = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(eye, look, camera.up));
      const shot = droneShot(
        source, index, camera.position, eye,
        new T.Euler().setFromQuaternion(camera.quaternion, "YXZ"),
        new T.Euler().setFromQuaternion(end, "YXZ"),
        alternate.has(route),
      );
      const duration = shot.seconds * 1000;
      const motion = { time: 0, zoom: camera.zoom };
      const timeline = createTimeline({ autoplay: false })
        .add(motion, { time: shot.seconds, duration, ease: "linear" }, 0)
        .add(motion, { zoom: [camera.zoom, 0.89, 1], duration: duration * 0.93, ease: "inOutSine" }, 0);
      leg = { shot, route, eye, end, duration, elapsed: 0, motion, timeline };
      return;
    }
    // Retarget from the live pose when navigation interrupts a shot.
    const distance = camera.position.distanceTo(eye);
    const seconds = adjacent
      ? clamp(1.85 + distance / 8500, 2.1, 3.6)
      : clamp(1.05 + distance / 13000, 1.2, 2.35);
    approach(eye, look, seconds);
  }
  function approach(eye, look, seconds, satellite = false, local, roofHop = false) {
    const from = camera.position.clone(),
      q = camera.quaternion.clone();
    if (from.distanceToSquared(eye) < 0.01) seconds = 0;
    camera.position.copy(eye);
    camera.lookAt(look);
    const end = camera.quaternion.clone();
    if (reduced.matches || !seconds) {
      cancel();
      return;
    }
    leg?.timeline.cancel();
    const path = flightCurve(from, eye, satellite);
    if (!local && !satellite && seconds && local !== undefined) {
      const normal = eye.clone().sub(look).normalize();
      path.curve.v2.copy(eye).addScaledVector(normal, Math.min(900, from.distanceTo(eye) * 0.35));
      path.curve.v2.y += 240;
    }
    if (roofHop) {
      // Rise in the gap between plots before crossing the next roof.
      const y = Math.max(970, from.y + 70, eye.y + 70);
      path.curve = new T.CubicBezierCurve3(
        from,
        new T.Vector3(from.x, y, from.z),
        new T.Vector3(eye.x, y, eye.z),
        eye,
      );
      path.high = true;
    } else if (local) {
      // Swing out from the reading surface before gliding along the street.
      const out = eye
        .clone()
        .sub(look)
        .normalize()
        .multiplyScalar(Math.min(150, from.distanceTo(eye) * 0.42));
      // The hillside overlook already faces the terrace. Descend into the
      // turn directly instead of backing away from the whole district.
      const departure = from.distanceTo(eye) > 900 ? from.clone().lerp(eye, 0.4) : from.clone().add(out);
      path.curve = new T.CubicBezierCurve3(from, departure, eye.clone().add(out), eye);
      path.high = true;
    }
    camera.position.copy(from);
    camera.quaternion.copy(q);
    leg = choreograph({ ...path, end }, camera, seconds);
  }
  function skip() {
    if (!leg) return;
    camera.position.copy(leg.eye ?? leg.curve.v3);
    camera.quaternion.copy(leg.end);
    if (leg.shot && !alternate.delete(leg.route)) alternate.add(leg.route);
    cancel();
  }
  function step(dt) {
    if (!leg) return;
    leg.elapsed += dt * 1000;
    if (reduced.matches || leg.elapsed >= leg.duration - 1e-6) return skip();
    leg.timeline.seek(leg.elapsed);
    if (leg.shot) {
      leg.shot.sample(leg.motion.time, camera.position, camera.rotation);
      zoom(leg.motion.zoom);
      return;
    }
    const { travel, turn, sweep } = leg.motion;
    const { start, finish, yaw, pan, bank, strength } = leg;
    leg.curve.getPointAt(travel, camera.position);
    const pitch = T.MathUtils.lerp(start.x, finish.x, turn);
    camera.rotation.set(
      T.MathUtils.lerp(pitch, -0.56, strength * sweep),
      start.y + yaw * turn + pan * sweep,
      start.z * (1 - turn) + bank * sweep,
      "YXZ",
    );
    zoom(leg.motion.zoom);
  }
  function begin() {
    cancel();
    turn.setFromQuaternion(camera.quaternion, "YXZ");
    turn.z = 0;
  }
  function rotate(dx, dy) {
    turn.y -= dx * 0.0033;
    turn.x = clamp(turn.x - dy * 0.0033, -1.56, 1.56);
    camera.quaternion.setFromEuler(turn);
  }
  function fly(keys, dt) {
    const held = (k) => Number(keys.has(k));
    rotate(
      (held("arrowright") - held("arrowleft")) * 400 * dt,
      (held("arrowdown") - held("arrowup")) * 400 * dt,
    );
    const travel = dt * (held("shift") ? 2950 : clamp(camera.position.y * 0.53, 42, 760));
    camera.translateX(travel * (held("d") - held("a")));
    camera.translateZ(travel * (held("s") - held("w")));
    camera.position.y += travel * (held("e") - held("q"));
    camera.position.clamp(new T.Vector3(-15800, -2200, -15800), new T.Vector3(15800, 32000, 15800));
  }
  function follow(p) {
    cancel();
    const center = vector.set(p.x, p.y, p.z);
    camera.position
      .setFromSpherical(new T.Spherical(p.radius ?? 55, p.polar ?? 1.21, p.heading ?? 0.74))
      .add(center);
    camera.lookAt(center);
  }
  return {
    step,
    to,
    visit,
    approach,
    skip,
    begin,
    rotate,
    fly,
    follow,
    get filming() {
      return !!leg?.shot;
    },
    get moving() {
      return !!leg;
    },
  };
}
