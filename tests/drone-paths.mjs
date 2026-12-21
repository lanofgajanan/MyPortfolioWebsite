import assert from "node:assert/strict";
import * as T from "../city/three.js";
import { megacityCity } from "../city/metro/engine/index.js";
import { facades, crossing, wallView } from "../city/metro/exhibits.js";
import { destination, flight } from "../city/metro/flight.js";
import { stops, floors } from "../city/metro/routes.js";
import { tourGuide } from "../city/metro/drone.js";

// The engine's collision boxes cover generated neighborhoods. The portfolio
// towers and the Garden landmarks are authored separately.
const { buildingBoxes } = megacityCity.generate();
const bins = new Map();
const cell = (x, z) => Math.floor(x / 100) * 1000 + Math.floor(z / 100);
for (const box of buildingBoxes) {
  const id = cell(box.x, box.z);
  if (!bins.has(id)) bins.set(id, []);
  bins.get(id).push(box);
}
const towers = Object.entries(facades).map(([id, [, , x, y, z]]) => ({
  id, x, z, roof: y + 110 * (floors(id) - 1) + 55, radius: 108,
}));
towers.push(
  { id: "Cylinder", x: 1750, z: 3620, roof: 560, radius: 182 },
  { id: "West", x: -450, z: 260, roof: 1054, radius: 130 },
  { id: "East", x: 450, z: 260, roof: 1040, radius: 130 },
);
function clearance({ x, y, z }, route) {
  if (y > 1250) return;
  const here = [x, y, z].map(Math.round);
  if (Math.hypot(x, z) < 1500) assert.ok(y > 240, route + " street deck " + here);
  if (Math.abs(x) < 100 && Math.abs(z + 520) < 80) assert.ok(y > 1245, route + " north tower " + here);
  for (const tower of towers) {
    if (y <= tower.roof) {
      assert.ok(Math.hypot(x - tower.x, z - tower.z) > tower.radius, route + " " + tower.id + " " + here);
    }
  }
  const center = cell(x, z);
  for (const offset of [-1001, -1000, -999, -1, 0, 1, 999, 1000, 1001]) {
    for (const box of bins.get(center + offset) ?? []) {
      const dx = x - box.x, dz = z - box.z;
      if (Math.abs(y - box.cy) > box.h / 2 + 3) continue;
      const outside = Math.abs(dx * box.c - dz * box.s) > box.w / 2 + 3 ||
        Math.abs(dx * box.s + dz * box.c) > box.d / 2 + 3;
      assert.ok(outside, route + " building " + here);
    }
  }
}

for (const aspect of [1.5, 390 / 844]) {
  const camera = new T.PerspectiveCamera(56, aspect, 0.15, 160000);
  const tour = flight(camera, { matches: false });
  const guide = tourGuide(stops.map((_, i) => destination(i, aspect).eye));
  for (const [from, start] of stops.entries()) {
    for (const [to, end] of stops.entries()) {
      if (from === to) continue;
      const route = start.id + " to " + end.id;
      const first = [];
      for (let take = 0; take < 2; take++) {
        tour.to(from, 0);
        tour.visit(to, Math.abs(from - to) === 1);
        assert.ok(tour.filming, route);
        const previous = camera.quaternion.clone();
        let difference = 0, frames = 0;
        while (tour.moving && frames < 960) {
          tour.step(1 / 120);
          clearance(camera.position, route);
          assert.ok(previous.angleTo(camera.quaternion) < 0.025, route + " sudden turn");
          previous.copy(camera.quaternion);
          if (!take) first.push(camera.position.clone());
          else difference = Math.max(difference, first[frames].distanceTo(camera.position));
          frames++;
        }
        assert.ok(!tour.moving && camera.zoom === 1, route);
        const { eye, look } = destination(to, aspect);
        assert.ok(camera.position.equals(eye), route);
        assert.ok(camera.getWorldDirection(new T.Vector3()).angleTo(look.sub(eye)) < 1e-6, route);
        if (take) assert.ok(difference > 50, route + " identical takes");
        if (!take && to === (from + 1) % stops.length) {
          for (let i = 1; i <= 120; i++) {
            const point = first[Math.round(i * frames / 120) - 1];
            assert.ok(point.distanceTo(guide[from * 121 + i]) < 32, route + " inspector mismatch");
          }
        }
      }
    }
  }
}
console.log("Verified both drone takes for every directed district pair at desktop and phone ratios.");

function wallRoot(key) {
  const [id, floor] = key.split("/");
  const [, , x, y, z, yaw] = facades[id];
  const root = new T.Group();
  root.position.set(x, y + ((floor ?? 1) - 1) * 110, z);
  root.rotation.y = yaw;
  return root;
}
const pages = stops.find((s) => s.id === "about-me").pages;
for (const [i, id] of pages.slice(0, -1).entries()) {
  const { start, end } = crossing(id);
  const next = pages[i + 1];
  const landing = wallRoot(next).worldToLocal(wallRoot(id).localToWorld(end.clone()));
  assert.ok(landing.distanceTo(new T.Vector3(next === "homelab" ? -119 : -81, -40, 29)) < 1e-6);
  assert.ok(Math.abs(end.y - start.y) < Math.hypot(end.x - start.x, end.z - start.z));
}
for (const [w, h] of [[390, 844], [844, 390], [1180, 740], [1920, 1080]]) {
  const camera = new T.PerspectiveCamera(56, w / h, 0.15, 160000);
  const tour = flight(camera, { matches: false });
  tour.to(1, 0);
  const path = ["about", "homelab", "homelab/2", "homelab/3", "education", "build"];
  for (const id of path.concat(path.slice(0, -1).reverse())) {
    const { eye, look } = wallView(wallRoot(id), id, camera, h);
    tour.approach(eye, look, 1.45, false, true);
    for (let i = 0; tour.moving && i < 180; i++) {
      tour.step(1 / 90);
      clearance(camera.position, id);
    }
    assert.ok(camera.position.equals(eye));
  }
}
console.log("Verified hillside landings and camera clearance in both directions at four sizes.");
