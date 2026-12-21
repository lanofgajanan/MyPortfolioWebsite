import assert from "node:assert/strict";
import { PerspectiveCamera, Vector3 } from "../city/three.js";
import { facades, address } from "../city/metro/exhibits.js";
import { flight } from "../city/metro/flight.js";
import { decode, link, stops, projects, rides, floors } from "../city/metro/routes.js";

for (const [i] of stops.entries()) assert.equal(decode(link(i)).index, i);
for (const [id] of rides) assert.equal(decode("#ride/" + id).ride, id);
for (const id of ["shaft", "delivery", "cargo", "rebuild"]) {
  const trip = decode("#ride/" + id + "/records");
  assert.equal(trip.index, decode("#records/credential").index);
  assert.equal(trip.returnTo, "#records/credential");
}
assert.equal(decode("#ride/shaft").returnTo, undefined);
for (const id of projects) assert.equal(decode("#project/" + id).project, id);
assert.equal(decode("#project/unknown").index, 0);
assert.equal(decode(address("github/MyPortfolioWebsite")).repo, "MyPortfolioWebsite");
assert.equal(decode("#repo/invalid%20path").repo, undefined);
assert.equal(decode(address("cyberspace/lab")).research, true);
assert.equal(decode("#project/aegis/lab").research, undefined);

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
    const previous = camera.quaternion.clone();
    const point = camera.position.clone();
    let distance = 0;
    let middle = 0;
    for (let i = 0; i <= 60; i++) {
      tour.step(1 / 60);
      assert.ok(camera.position.toArray().every(Number.isFinite));
      assert.ok(Math.abs(camera.quaternion.length() - 1) < 1e-6);
      // The old look-ahead blend could flip over 100° between Archive and Contact.
      assert.ok(previous.angleTo(camera.quaternion) < 0.15, stop.id + " sudden turn");
      previous.copy(camera.quaternion);
      const delta = point.distanceTo(camera.position);
      distance += delta;
      if (i >= 24 && i < 36) middle += delta;
      point.copy(camera.position);
    }
    if (index) assert.ok(middle < distance * 0.31, stop.id + " mid-flight rush");
    assert.equal(camera.zoom, 1);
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

const camera = new PerspectiveCamera(56, 1.5, 0.15, 160000);
const reduced = { matches: false };
const tour = flight(camera, reduced);
tour.to(0, 0);
tour.visit(1, true);
tour.step(1);
assert.ok(camera.zoom < 1);
const pose = camera.clone();
tour.begin();
assert.equal(camera.zoom, 1);
assert.equal(tour.moving, false);
tour.to(0, 0);
tour.visit(1, true);
for (let i = 0; i < 60; i++) tour.step(1 / 60);
assert.ok(camera.position.distanceTo(pose.position) < 1e-6);
assert.ok(camera.quaternion.angleTo(pose.quaternion) < 1e-6);
tour.visit(4, false);
tour.step(0);
assert.ok(camera.position.distanceTo(pose.position) < 1e-6);
assert.ok(camera.quaternion.angleTo(pose.quaternion) < 1e-6);
assert.ok(Math.abs(camera.zoom - pose.zoom) < 1e-6);
tour.skip();
assert.deepEqual(camera.position.toArray(), stops[4].eye);
assert.equal(camera.zoom, 1);
tour.visit(5, true);
tour.step(2.6);
assert.ok(tour.moving);
reduced.matches = true;
tour.step(1 / 60);
assert.equal(tour.moving, false);
assert.deepEqual(camera.position.toArray(), stops[5].eye);
assert.equal(camera.zoom, 1);
console.log("Verified Megacity links, flight pacing, interruptions, arrivals and satellite framing.");

assert.equal(decode("#ride/passenger/exhibition").returnTo, "#exhibition");
assert.equal(decode("#ride/passenger").returnTo, undefined);
