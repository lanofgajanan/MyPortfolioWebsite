import assert from "node:assert/strict";
import * as T from "../city/three.js";
import { companion } from "../city/metro/companion.js";
import { flight } from "../city/metro/flight.js";
import { stops } from "../city/metro/routes.js";

for (const aspect of [1.5, 390 / 844]) {
  const camera = new T.PerspectiveCamera(56, aspect, 0.15, 160000);
  const scene = new T.Scene();
  const scout = companion(scene, camera, new EventTarget(), () => {});
  const shell = scene.getObjectByName("Scout");
  const tour = flight(camera, { matches: false });
  let time = 0, previous, lastWing;
  function sample(index, dt, mode = "tour", reduced = false) {
    time += dt;
    tour.step(dt);
    scout.step(time, dt, index, mode, null, tour.moving, reduced);
    camera.updateMatrixWorld();
    if (!shell.visible) {
      previous = undefined;
      return;
    }
    const point = shell.position.clone().project(camera);
    const wing = shell.children[1].children[0].rotation.x;
    const size = shell.scale.x * camera.projectionMatrix.elements[5] /
      -shell.position.clone().applyMatrix4(camera.matrixWorldInverse).z;
    assert.ok(Math.abs(size - 0.085 * (aspect < 1 ? 0.79 : 1)) < 1e-9);
    assert.ok(Math.abs(point.x) < 0.8 && Math.abs(point.y) < 0.65 && Math.abs(point.z) < 1);
    if (previous && !reduced) {
      const delta = Math.hypot(point.x - previous.x, point.y - previous.y);
      assert.ok(delta < Math.min(dt * 1.4, 0.115) + 1e-8, "Scout jumped at " + stops[index].id + " by " + delta);
      assert.ok(Math.abs(wing - lastWing) < dt * 4.2 + 1e-8, "Fin snapped");
    }
    previous = point;
    lastWing = wing;
  }
  tour.to(0, 0);
  sample(0, 0);
  for (let i = 1; i <= stops.length; i++) {
    const index = i % stops.length;
    const dt = 1 / [30, 60, 120][i % 3];
    tour.visit(index, true);
    sample(index, 0);
    while (tour.moving) sample(index, dt);
    assert.equal(scout.state, "Return");
    for (let frame = 0; frame < 80; frame++) sample(index, dt);
    assert.equal(scout.settling, false);
    assert.ok(previous.x > 0.5);
  }
  tour.visit(1, true);
  sample(1, 0.35);
  sample(1, 0.35);
  tour.visit(4, false);
  sample(4, 0.02);
  tour.skip();
  sample(4, 0);
  sample(4, 0.05);
  sample(4, 0, "wall");
  tour.to(6, 0);
  sample(6, 0);
  sample(6, 0, "tour", true);
  assert.ok(Math.abs(previous.x - (aspect < 1 ? 0.57 : 0.55)) < 1e-9);
  assert.equal(scout.settling, false);
}
console.log("Verified projected Scout position, size and fins across starts, arrivals, interruptions and reduced motion.");

const cabin = new T.Scene();
const lens = new T.PerspectiveCamera(56, 1, 0.15, 160000);
const guide = companion(cabin, lens, new EventTarget(), () => {});
for (const [ride, distance] of [["shaft", 1.25], ["arcade", 1.25], ["rebuild", 3.5], ["road", 2.5]]) {
  guide.step(0, 0, 0, "ride", ride, false, true);
  assert.equal(-cabin.getObjectByName("Scout").position.z, distance);
}
