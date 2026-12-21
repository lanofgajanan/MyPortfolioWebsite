import assert from "node:assert/strict";
import { PerspectiveCamera, Vector3 } from "../city/three.js";
import { flight, destination } from "../city/metro/flight.js";
import { rides } from "../city/metro/routes.js";
import { shots, showcase } from "../city/metro/showcase.js";

assert.deepEqual(shots.slice(2).map(([id]) => id).sort(), rides.map(([id]) => id).sort());
assert.ok(shots.every(([, seconds]) => seconds >= 13));
const length = shots.reduce((total, [, seconds, travel]) => total + seconds + travel, 0);

function setup(aspect) {
  const camera = new PerspectiveCamera(56, aspect, 0.15, 160000);
  const path = flight(camera, { matches: false });
  const reel = showcase(camera, path);
  let current = null;
  const world = {
    follow(options) {
      assert.equal(current, null);
      current = options;
      return () => ({ x: 0, y: 200, z: 0, heading: 0.4, radius: 15, polar: 1.18 });
    },
    endTrace() {
      assert.ok(current);
      current = null;
    },
  };
  function step(dt) {
    reel.advance(world, dt);
    reel.compose();
    camera.updateMatrixWorld();
  }
  return { camera, path, reel, world, step, get current() { return current; } };
}

for (const aspect of [390 / 844, 844 / 390, 16 / 9, 4 / 3, 1, 1.15]) {
  const a = setup(aspect), b = setup(aspect);
  a.step(0);
  const start = destination(0, aspect);
  assert.ok(a.camera.position.distanceTo(start.eye) < 1e-8);
  if (aspect < 1 || aspect >= 1.26)
    assert.ok(a.camera.getWorldDirection(new Vector3()).distanceTo(start.look.sub(start.eye).normalize()) < 1e-8);
  // Same elapsed time with uneven frames and a steady clock.
  for (let i = 0; i < length * 20; i++) {
    const eye = a.camera.position.clone(), orientation = a.camera.quaternion.clone();
    a.step(0.05);
    assert.ok(eye.distanceTo(a.camera.position) < 300, "Position jump at " + i / 20);
    assert.ok(orientation.angleTo(a.camera.quaternion) < 0.13, "Rotation jump at " + i / 20);
    b.step(0.0125);
    b.step(0.0375);
    assert.ok(a.camera.position.distanceTo(b.camera.position) < 1e-6);
    assert.ok(a.camera.quaternion.angleTo(b.camera.quaternion) < 1e-6);
    if (i < 19 * 20) {
      for (const [x, y, z] of [[0, 200, 0], [0, 1240, -520], [-450, 1054, 260], [450, 1040, 260]]) {
        const point = new Vector3(x, y, z).project(a.camera);
        assert.ok(Math.abs(point.x) < 1 && Math.abs(point.y) < 0.87 && point.z < 1, JSON.stringify({aspect,i,point}));
      }
    }
  }
  a.step(0.1);
  assert.equal(a.current, null);
  a.step(51);
  assert.equal(a.current.follow, "cargo");
  const before = a.current.previewTime();
  a.step(0);
  assert.equal(a.current.previewTime(), before);
  a.reel.stop(a.world);
  assert.equal(a.current, null);
  a.step(0);
  assert.ok(a.camera.position.distanceTo(start.eye) < 1e-8);
}
console.log("Home loop passed at six sizes, including plaza framing, timing, pause and release.");

// Opt in to loading the full generated city. The lightweight checks above
// use one stationary target and cannot catch jumps in a vehicle's own pose.
if (process.argv.includes("--city")) {
  const { Scene } = await import("../city/three.js");
  const { buildMegacityScene, megacityCity } = await import("../city/metro/engine/index.js");
  const { camera, path, reel } = setup(16 / 9);
  const world = buildMegacityScene(new Scene(), megacityCity.generate(), {
    getCamera: () => camera,
    isFlying: () => false,
    getRadius: () => 0,
    isFollowing: (fn) => reel.track === fn,
    lockFollowPose() {}, // Home composes the shot after the world advances.
  });
  const dt = 1 / 20;
  for (const aspect of [16 / 9, 390 / 844]) {
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    path.to(0, 0);
    const start = camera.position.clone(), heading = camera.quaternion.clone();
    const eye = start.clone(), turn = heading.clone();
    for (let i = 1; i <= length / dt; i++) {
      eye.copy(camera.position);
      turn.copy(camera.quaternion);
      reel.advance(world, dt);
      world.update(dt);
      reel.compose();
      const at = " at " + i * dt + " s, aspect " + aspect;
      assert.ok(eye.distanceTo(camera.position) < 6000 * dt, "Position jump" + at);
      assert.ok(turn.angleTo(camera.quaternion) < 2 * dt, "Rotation jump" + at);
    }
    assert.ok(start.distanceTo(camera.position) < 1e-6);
    assert.ok(heading.angleTo(camera.quaternion) < 1e-6);
    assert.equal(world.guidedPlayback, false);
    reel.stop(world);
  }
  world.dispose();
  console.log("Full Home loop passed with live Ride targets in landscape and portrait.");
}
