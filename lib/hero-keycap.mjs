import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export const heroKeycapTop = 1.13;

/** @param {number} seconds @param {number} index */
export function heroKeyPress(seconds, index) {
  const phase = (seconds + 5 - 0.7 - index * 0.17) % 5;
  return phase < 0.38 ? Math.sin(phase / 0.38 * Math.PI) * 0.16 : 0;
}

/** @param {THREE.PerspectiveCamera} camera @param {THREE.Group} model @param {THREE.Mesh[]} meshes @param {number} width @param {number} height @param {number} top @param {number} bottom */
export function framePhoneKeycap(camera, model, meshes, width, height, top, bottom) {
  camera.zoom = 1;
  camera.aspect = width / height;
  camera.position.set(-0.45, 1.04, 0.65).normalize().multiplyScalar(17);
  camera.lookAt(0, 0, 0);
  camera.clearViewOffset();
  camera.updateMatrixWorld();
  model.updateMatrixWorld(true);

  const bounds = new THREE.Box2();
  const point = new THREE.Vector3();
  const projected = new THREE.Vector2();
  for (const mesh of meshes) {
    const vertices = mesh.geometry.attributes.position;
    for (let i = 0; i < vertices.count; i++) {
      point.fromBufferAttribute(vertices, i).applyMatrix4(mesh.matrixWorld).project(camera);
      bounds.expandByPoint(projected.set(point.x, point.y));
    }
  }
  const size = bounds.getSize(new THREE.Vector2());
  const center = bounds.getCenter(new THREE.Vector2());
  const zoom = Math.min(
    (width - 24) / (width * size.x / 2),
    Math.max(1, bottom - top - 32) / (height * size.y / 2),
  );
  camera.zoom = zoom;
  camera.setViewOffset(
    width, height,
    center.x * zoom * width / 2,
    (height - top - bottom - center.y * zoom * height) / 2,
    width, height,
  );
}

/** @param {THREE.Path} path @param {number} x @param {number} w @param {number} d @param {number} r */
function roundedRect(path, x, w, d, r) {
  const l = x - w / 2, b = -d / 2, right = x + w / 2, t = d / 2;
  path.moveTo(l + r, b);
  path.lineTo(right - r, b); path.quadraticCurveTo(right, b, right, b + r);
  path.lineTo(right, t - r); path.quadraticCurveTo(right, t, right - r, t);
  path.lineTo(l + r, t); path.quadraticCurveTo(l, t, l, t - r);
  path.lineTo(l, b + r); path.quadraticCurveTo(l, b, l + r, b);
}

/** @param {number} count @param {string} [color] */
export function heroKeycap(count, color = "#8a61b6") {
  const group = new THREE.Group();
  const keys = [];
  /** @type {THREE.Mesh[]} */
  const meshes = [];
  /** @param {THREE.BufferGeometry} geometry @param {THREE.MeshStandardMaterialParameters} material */
  function make(geometry, material) {
    const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial(material));
    mesh.castShadow = mesh.receiveShadow = true;
    meshes.push(mesh);
    return mesh;
  }

  const pitch = 1.52, width = count * pitch + 0.28, depth = 1.85;
  const frameMaterial = { color, roughness: 0.36 };
  const base = make(new RoundedBoxGeometry(width, 0.74, depth, 5, 0.25), frameMaterial);
  base.position.y = -0.01;
  group.add(base);
  const rim = new THREE.Shape();
  roundedRect(rim, 0, width - 0.08, depth - 0.08, 0.19);
  for (let i = 0; i < count; i++) {
    const x = (i - (count - 1) / 2) * pitch;
    const hole = new THREE.Path();
    roundedRect(hole, x, 1.43, 1.43, 0.15);
    rim.holes.push(hole);
    const key = new THREE.Group();
    key.position.x = x;
    const capHeight = 0.95;
    const cap = make(new RoundedBoxGeometry(1.36, capHeight, 1.36, 6, 0.30), { color: "#f4e4c8", roughness: 0.32 });
    cap.position.y = heroKeycapTop - capHeight / 2;
    key.add(cap);
    keys.push(key);
    group.add(key);
  }
  const surround = make(new THREE.ExtrudeGeometry(rim, {
    depth: 0.25, bevelThickness: 0.06, bevelSize: 0.04, bevelSegments: 3,
  }), frameMaterial);
  surround.rotation.x = -Math.PI / 2;
  surround.position.y = 0.30;
  group.add(surround);

  const steel = { color: "#b8bdc7", roughness: 0.26, metalness: 0.58 };
  const eyelet = make(new THREE.TorusGeometry(0.14, 0.05, 10, 32), steel);
  eyelet.rotation.x = Math.PI / 2;
  eyelet.position.set(-width / 2 - 0.04, 0.08, 0);
  group.add(eyelet);
  const link = make(new THREE.TorusGeometry(0.16, 0.046, 10, 32), steel);
  link.position.set(-width / 2 - 0.22, 0.09, 0);
  group.add(link);
  const ring = make(new THREE.TorusGeometry(0.49, 0.055, 12, 48), steel);
  ring.scale.x = 1.15;
  ring.rotation.x = Math.PI / 2.3;
  ring.position.set(-width / 2 - 0.76, 0.01, 0);
  group.add(ring);

  return { group, keys, meshes };
}
