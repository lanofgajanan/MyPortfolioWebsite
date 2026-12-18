import assert from "node:assert/strict";
import { PerspectiveCamera, Vector3 } from "../city/three.js";
import { facades, address } from "../city/metro/exhibits.js";
import { flight } from "../city/metro/flight.js";
import { decode, link, stops, projects, rides, floors } from "../city/metro/routes.js";

for (const [i] of stops.entries()) assert.equal(decode(link(i)).index, i);
for (const [id] of rides) assert.equal(decode("#ride/" + id).ride, id);
for (const id of projects) assert.equal(decode("#project/" + id).project, id);
assert.equal(decode("#project/unknown").index, 0);

for (const id of Object.keys(facades)) {
  for (let i = 0; i < floors(id); i++) {
    const entry = decode(address(i ? id + "/" + (i + 1) : id));
    assert.equal(entry.page || entry.project, id);
    assert.equal(entry.floor, i);
  }
}
assert.equal(decode("#about-me/homelab/999").floor, 0);
assert.equal(decode("#district/about-me/homelab/3").floor, 2);
assert.equal(decode("#exhibition").exhibition, true);
for (const [w, h] of [
  [320, 920],
  [390, 844],
  [844, 390],
  [1080, 720],
  [1920, 1080],
]) {
  const camera = new PerspectiveCamera(56, w / h, 0.15, 160000);
  const reduced = { matches: false };
  const tour = flight(camera, reduced);
  tour.to(0, 0);
  for (const [index, stop] of stops.entries()) {
    tour.to(index, 1);
    for (let i = 0; i <= 60; i++) {
      tour.step(1 / 60);
      assert.ok(camera.position.toArray().every(Number.isFinite));
      assert.ok(Math.abs(camera.quaternion.length() - 1) < 1e-6);
    }
    if (index || w >= h) assert.deepEqual(camera.position.toArray(), stop.eye);
    assert.equal(tour.moving, false);
  }
  const eye = new Vector3(-3890, 454, -102);
  const target = new Vector3(-3911, 454, -256);
  tour.approach(eye, target, 1.5, false, false);
  tour.step(0.3);
  assert.ok(tour.moving);
  tour.skip();
  assert.ok(!tour.moving);
  assert.deepEqual(camera.position.toArray(), eye.toArray());
  eye.y += 110;
  target.y += 110;
  tour.approach(eye, target, 0.8, false, true);
  tour.step(0.4);
  assert.ok(camera.position.z > -102);
  tour.step(0.4);
  assert.deepEqual(camera.position.toArray(), eye.toArray());
  reduced.matches = true;
  tour.to(0, 1, true);
  assert.equal(tour.moving, false);
  camera.updateMatrixWorld();
  for (const stop of stops) {
    const p = new Vector3(...stop.eye).project(camera);
    assert.ok(
      Math.abs(p.x) < 0.94 && Math.abs(p.y) < 0.94 && Math.abs(p.z) < 1,
      stop.title + " off the map at " + w + "x" + h,
    );
  }
  tour.to(2);
  assert.deepEqual(camera.position.toArray(), stops[2].eye);
}
console.log("Verified all Megacity links, flight endpoints and satellite markers at five viewport ratios.");
