import assert from "node:assert/strict";
import * as T from "../city/three.js";
import { megacityCity } from "../city/metro/engine/index.js";
import { surveyDeck } from "../city/metro/research.js";
import { flight } from "../city/metro/flight.js";

// Exercise the actual instrument and generated data without WebGL or fonts.
const { network, corridor } = megacityCity.generate();
const root = new T.Group(),
  steel = [],
  targets = [];
let builds = 0;
const deck = surveyDeck(
  root,
  {
    framework: () => ({
      box(x, y, z, w, h, d) {
        steel.push(new T.Box3().setFromCenterAndSize(new T.Vector3(x, y, z), new T.Vector3(w, h, d)));
      },
      finish() {},
    }),
    plane(root, texture, w, h, x, y, z) {
      const face = new T.Object3D();
      face.position.set(x, y, z);
      root.add(face);
      return face;
    },
    sign() {},
    surface() {},
  },
  targets,
  () => {
    builds++;
    return { network, growth: corridor.growth, line: corridor.line };
  },
);
assert.equal(builds, 0);
deck.prepare();
deck.prepare();
assert.equal(builds, 1);
const model = root.children.at(-1);
const blocks = model.children.find((m) => m.isInstancedMesh);
assert.ok(blocks.count > 0 && blocks.count <= 5200);
for (let stage = 0; stage < 6; stage++) {
  deck.update(stage, true, 32);
  assert.equal(model.children.filter((o) => o.visible).length, stage < 4 ? stage + 1 : 6);
  assert.equal(blocks.material.uniforms.wire.value, stage === 5 ? 0.32 : 0);
  const bounds = new T.Box3().setFromObject(model);
  assert.ok(bounds.min.x >= -68 && bounds.max.x <= 68 && bounds.min.z >= 59 && bounds.max.z <= 153);
}
deck.update(5, false, 80);
for (const [width, height] of [
  [320, 700],
  [390, 844],
  [844, 390],
  [1360, 850],
]) {
  globalThis.innerWidth = width;
  globalThis.innerHeight = height;
  const camera = new T.PerspectiveCamera(56, width / height, 0.15, 160000);
  const travel = flight(camera, { matches: false });
  const wall = new T.Vector3(5, 1, width < height ? 108 : 135);
  camera.position.copy(wall);
  function move({ eye, look }) {
    travel.approach(eye, look, 1, false, true);
    for (let i = 0; i <= 90; i++) {
      travel.step(1 / 90);
      assert.ok(steel.every((b) => b.distanceToPoint(camera.position) > 1));
      assert.ok(camera.position.y > -48 && camera.position.z > 30);
    }
    assert.ok(camera.position.distanceTo(eye) < 1e-5);
  }
  move(deck.view(camera));
  deck.zoom();
  move(deck.view(camera));
  deck.zoom();
  move(deck.view(camera));
  deck.fold();
  move({ eye: wall, look: new T.Vector3() });
}
console.log(
  "Verified one bounded model with " + blocks.count + " blocks, six layers and deck clearance at four sizes.",
);
