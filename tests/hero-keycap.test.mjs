import assert from "node:assert/strict";
import { test } from "node:test";
import { Box3, PerspectiveCamera, Vector3 } from "three";
import { framePhoneKeycap, heroKeycap, heroKeycapTop, heroKeyPress } from "../lib/hero-keycap.mjs";

test("GIFTERY's seven keys sit level and centered in one frame with a ring outside it", () => {
  const { group, keys, meshes } = heroKeycap("GIFTERY".length, "#608ee3");
  const [base, ...caps] = meshes;
  const surround = meshes[keys.length + 1];
  assert.equal(keys.length, 7);
  assert.equal(surround.geometry.parameters.shapes.holes.length, 7);
  assert.equal(base.material.color.getHexString(), "608ee3");
  assert.equal(surround.material.color.getHexString(), "608ee3");
  const seat = new Box3().setFromObject(surround);
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i], box = new Box3().setFromObject(key);
    assert.equal(key.position.x, -keys.at(-i - 1).position.x || 0);
    assert.equal(key.position.z, 0);
    assert.equal(box.max.y, new Box3().setFromObject(keys[0]).max.y);
    assert.ok(box.min.y < seat.max.y && box.max.y > seat.max.y);
    assert.ok(Math.abs(box.max.y - heroKeycapTop) < 1e-6);
    assert.ok(box.max.y - 0.16 > seat.max.y, "keys still project above the rim when pressed");
    assert.ok(box.min.x > seat.min.x && box.max.x < seat.max.x);
    assert.equal(caps[i].material.color.getHexString(), "f4e4c8");
  }
  assert.ok(new Box3().setFromObject(meshes.at(-1)).max.x < new Box3().setFromObject(base).min.x);
  assert.equal(group.children.filter(child => keys.includes(child)).length, 7);
});

test("the press travels along the row and every key returns to rest", () => {
  for (let i = 0; i < 7; i++) {
    assert.equal(heroKeyPress(0, i), 0);
    assert.ok(Math.abs(heroKeyPress(0.89 + i * 0.17, i) - 0.16) < 1e-6);
    assert.equal(heroKeyPress(2.2, i), 0);
  }
  assert.ok(heroKeyPress(0.85, 0) > 0);
  assert.equal(heroKeyPress(0.85, 1), 0);
});

test("the phone camera fits the whole keychain and centers it between the hero actions", () => {
  const { group, meshes } = heroKeycap(7);
  group.rotation.z = 0.19;
  const camera = new PerspectiveCamera(34);
  const point = new Vector3();
  for (const width of [360, 390, 430]) {
    const height = 772, top = 300, bottom = 690;
    framePhoneKeycap(camera, group, meshes, width, height, top, bottom);
    assert.ok(camera.position.y > Math.hypot(camera.position.x, camera.position.z));

    const box = new Box3();
    for (const mesh of meshes) {
      const vertices = mesh.geometry.attributes.position;
      for (let i = 0; i < vertices.count; i++) {
        point.fromBufferAttribute(vertices, i).applyMatrix4(mesh.matrixWorld).project(camera);
        box.expandByPoint(point.set((point.x + 1) * width / 2, (1 - point.y) * height / 2, 0));
      }
    }
    assert.ok(Math.abs(box.min.x - 12) < 1e-6);
    assert.ok(Math.abs(width - box.max.x - 12) < 1e-6);
    assert.ok(box.min.y > top && box.max.y < bottom);
    assert.ok(Math.abs(box.min.y + box.max.y - top - bottom) < 1e-6);
  }
});
