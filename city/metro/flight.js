import * as T from "../three.js";
import { stops } from "./routes.js";
const v = (p) => new T.Vector3(...p);

const clamp = T.MathUtils.clamp;
const ease = (u) => u * u * (3 - 2 * u);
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
export function flight(camera, reduced) {
  let leg = null,
    turn = new T.Euler(0, 0, 0, "YXZ");
  const vector = new T.Vector3();
  function destination(index) {
    const stop = stops[index],
      eye = v(stop.eye),
      look = v(stop.look);
    if (index === 0 && camera.aspect < 1) {
      eye.set(430, 980, 2820);
      look.set(-60, 140, 0);
    }
    return { eye, look };
  }
  function to(index, seconds = 1, satellite = false) {
    const { eye, look } = destination(index);
    if (satellite) {
      // Leave room for the eastern archive marker on narrow screens.
      const halfWidth = 15500;
      const height = 1200 + halfWidth / (camera.aspect * Math.tan(T.MathUtils.degToRad(camera.fov / 2)));
      eye.set(0, Math.max(23000, height), 0);
      look.set(0, 0, -1);
    }
    approach(eye, look, seconds, satellite);
  }
  let finish;
  function approach(eye, look, seconds, satellite = false, local) {
    const from = camera.position.clone(),
      q = camera.quaternion.clone();
    if (from.distanceToSquared(eye) < 0.01) seconds = 0;
    finish = { eye: eye.clone(), look: look.clone() };
    camera.position.copy(eye);
    camera.lookAt(look);
    const end = camera.quaternion.clone();
    if (reduced.matches || !seconds) {
      leg = null;
      return;
    }
    leg = { q, end, ...flightCurve(from, eye, satellite), elapsed: 0, duration: seconds };
    if (!local && !satellite && seconds && local !== undefined) {
      const normal = eye.clone().sub(look).normalize();
      leg.curve.v2.copy(eye).addScaledVector(normal, Math.min(900, from.distanceTo(eye) * 0.35));
      leg.curve.v2.y += 240;
    }
    if (local) {
      // Swing out from the reading surface before gliding along the street.
      const out = eye
        .clone()
        .sub(look)
        .normalize()
        .multiplyScalar(Math.min(150, from.distanceTo(eye) * 0.42));
      leg.curve = new T.CubicBezierCurve3(from, from.clone().add(out), eye.clone().add(out), eye);
      leg.high = true;
    }
    camera.position.copy(from);
    camera.quaternion.copy(q);
  }
  function step(dt) {
    if (!leg) return;
    const { q, end, curve, duration, high } = leg;
    leg.elapsed += dt;
    const u = ease(Math.min(1, leg.elapsed / duration));
    curve.getPoint(u, camera.position);
    camera.quaternion.slerpQuaternions(q, end, u);
    if (!high && u > 0 && u < 1) {
      const toward = curve.getPoint(Math.min(1, u + 0.28), vector);
      const orient = camera.quaternion.clone();
      camera.lookAt(toward.x, Math.min(280, toward.y), toward.z);
      camera.quaternion.slerp(orient, 1 - 0.86 * Math.sin(Math.PI * u) ** 2);
      camera.rotateZ(0.051 * Math.sin(2 * Math.PI * u));
    }
    if (u === 1) leg = null;
  }
  function begin() {
    leg = null;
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
    leg = null;
    const center = vector.set(p.x, p.y, p.z);
    camera.position
      .setFromSpherical(new T.Spherical(p.radius ?? 55, p.polar ?? 1.21, p.heading ?? 0.74))
      .add(center);
    camera.lookAt(center);
  }
  return {
    step,
    to,
    approach,
    skip() {
      if (leg) approach(finish.eye, finish.look, 0);
    },
    begin,
    rotate,
    fly,
    follow,
    get moving() {
      return !!leg;
    },
  };
}
