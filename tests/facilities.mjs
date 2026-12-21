import assert from "node:assert/strict";
import * as T from "../city/three.js";
import { facility, facilities } from "../city/metro/facilities.js";
import { decode, projects } from "../city/metro/routes.js";
import { address } from "../city/metro/exhibits.js";

const helpers = {
  framework: () => ({ box() {}, finish() {} }),
  sign() {},
  plane(root, texture, w, h, x, y, z) {
    const face = new T.Object3D();
    root.add(face);
    face.position.set(x, y, z);
    return face;
  },
};
assert.deepEqual(Object.keys(facilities).sort(), projects.filter((id) => id !== "cyberspace").sort());
assert.equal(decode("#project/cyberspace/visit").facility, undefined);
for (const id of Object.keys(facilities)) {
  const targets = [];
  const gallery = facility(new T.Group(), id, "#ffffff", helpers, targets);
  const key = id + "/visit";
  assert.deepEqual(decode(address(key)), { index: 2, project: id, floor: 0, facility: true });
  for (let i = 1; i <= 5; i++) assert.equal(decode(address(id + "/" + i)).floor, i - 1);
  assert.equal(targets.length, 2);
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [568, 320],
    [844, 390],
    [1360, 850],
  ]) {
    globalThis.innerWidth = width;
    globalThis.innerHeight = height;
    const camera = new T.PerspectiveCamera(56, width / height, 0.15, 160000);
    const { eye, look } = gallery.view(camera);
    camera.position.copy(eye);
    camera.lookAt(look);
    camera.updateMatrixWorld();
    const panel = gallery.face.userData.panel;
    const center = gallery.face.getWorldPosition(new T.Vector3()).project(camera);
    assert.ok(Math.abs(center.x) + panel.width / width < 1, id);
    assert.ok(Math.abs(center.y) + panel.height / height < 1, id);
    for (const step of [0, 1, 2, 0]) {
      gallery.draw(step);
      assert.equal(targets.length, 3);
      assert.ok(targets.every((t) => t.userData.id === key));
      const mesh = targets[2];
      assert.ok(mesh.count > 0 && mesh.count <= mesh.instanceMatrix.count);
      mesh.updateWorldMatrix(true, false);
      for (let i = 0; i < mesh.count; i++) {
        const matrix = new T.Matrix4();
        mesh.getMatrixAt(i, matrix);
        const point = new T.Vector3()
          .setFromMatrixPosition(matrix)
          .applyMatrix4(mesh.matrixWorld)
          .project(camera);
        assert.ok(Math.abs(point.x) < 1 && Math.abs(point.y) < 1, id);
      }
    }
    gallery.fold();
    assert.equal(gallery.face.position.x, 0);
  }
}
console.log("Verified facility links, models, pick targets and framing at five sizes.");
