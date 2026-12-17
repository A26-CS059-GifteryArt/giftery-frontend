"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

type UvVariant = "clicker-uv" | "keychain-uv";

function roundedRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, outer: number, inner: number, color: string) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function createUvArtworkTexture(variant: UvVariant) {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    roundedRectPath(ctx, 10, 10, size - 20, size - 20, 68);
    ctx.clip();

    if (variant === "clicker-uv") {
      const bg = ctx.createLinearGradient(0, 0, size, size);
      bg.addColorStop(0, "#e4f2ff");
      bg.addColorStop(0.55, "#fff8eb");
      bg.addColorStop(1, "#fde8ef");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, size, size);

      // Sun
      ctx.beginPath();
      ctx.arc(384, 134, 48, 0, Math.PI * 2);
      ctx.fillStyle = "#f9c851";
      ctx.fill();

      // Multi-color rainbow arcs (> 4 colors for clear UV print visual)
      const bands: [number, string][] = [
        [168, "#ee6c7d"],
        [136, "#f7a440"],
        [104, "#67c3a8"],
        [72, "#548eea"],
        [40, "#ad8ce8"],
      ];
      for (const [radius, color] of bands) {
        ctx.beginPath();
        ctx.arc(256, 360, radius, Math.PI, 0, false);
        ctx.lineWidth = 28;
        ctx.lineCap = "round";
        ctx.strokeStyle = color;
        ctx.stroke();
      }

      // Soft clouds
      ctx.fillStyle = "#ffffff";
      for (const [cx, cy, s] of [[120, 360, 1], [388, 360, 0.92]]) {
        ctx.beginPath();
        ctx.arc(cx - 28 * s, cy + 8 * s, 30 * s, 0, Math.PI * 2);
        ctx.arc(cx, cy - 10 * s, 38 * s, 0, Math.PI * 2);
        ctx.arc(cx + 30 * s, cy + 8 * s, 28 * s, 0, Math.PI * 2);
        ctx.fill();
      }

      drawStar(ctx, 128, 122, 22, 9, "#548eea");
      drawStar(ctx, 178, 170, 13, 5.5, "#ee6c7d");
      drawStar(ctx, 398, 232, 14, 6, "#67c3a8");
    } else {
      const bg = ctx.createLinearGradient(0, 0, 0, size);
      bg.addColorStop(0, "#fff2e6");
      bg.addColorStop(0.55, "#f7e7f4");
      bg.addColorStop(1, "#e1ecff");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, size, size);

      // Decorative pastel waves at bottom
      ctx.beginPath();
      ctx.moveTo(0, 355);
      ctx.bezierCurveTo(150, 305, 320, 410, 512, 340);
      ctx.lineTo(512, 512);
      ctx.lineTo(0, 512);
      ctx.closePath();
      ctx.fillStyle = "#b7ccf9";
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(0, 405);
      ctx.bezierCurveTo(180, 445, 330, 365, 512, 410);
      ctx.lineTo(512, 512);
      ctx.lineTo(0, 512);
      ctx.closePath();
      ctx.fillStyle = "#628ff0";
      ctx.fill();

      // Floral / badge centerpiece
      const cx = 256;
      const cy = 228;
      const petalColors = ["#f0718d", "#f5a65b", "#6ec7b0", "#7c9df2", "#b38ce8", "#f4ca64"];
      for (let i = 0; i < 6; i++) {
        const angle = (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(angle) * 66, cy + Math.sin(angle) * 66, 48, 0, Math.PI * 2);
        ctx.fillStyle = petalColors[i];
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(cx, cy, 46, 0, Math.PI * 2);
      ctx.fillStyle = "#fffdf6";
      ctx.fill();
      drawStar(ctx, cx, cy, 24, 10, "#f5a65b");
      drawStar(ctx, 118, 126, 18, 7.5, "#6ec7b0");
      drawStar(ctx, 396, 134, 16, 7, "#f0718d");
    }

    // Subtle crisp inner frame
    roundedRectPath(ctx, 18, 18, size - 36, size - 36, 58);
    ctx.lineWidth = 6;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.72)";
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

export default function UvProductScene({ variant }: { variant: UvVariant }) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let disposed = false;
    let frame = 0;
    let visible = true;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.set(1.5, 4.9, 5.4);
    camera.lookAt(0, 0.1, 0);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      el.dataset.fallback = "true";
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.7));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    el.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xffffff, 0x9faec5, 2.1));
    const light = new THREE.DirectionalLight(0xffffff, 2.9);
    light.position.set(-3, 8, 5);
    light.castShadow = true;
    light.shadow.mapSize.set(1024, 1024);
    Object.assign(light.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 });
    light.shadow.bias = -0.0005;
    light.shadow.normalBias = 0.025;
    light.shadow.radius = 4;
    scene.add(light);

    const fill = new THREE.DirectionalLight(0xc4d8ff, 1.4);
    fill.position.set(4, 3, -5);
    scene.add(fill);

    const disposables: { dispose: () => void }[] = [];
    const track = <T extends { dispose: () => void }>(item: T) => {
      disposables.push(item);
      return item;
    };

    const all = new THREE.Group();
    scene.add(all);

    const texture = track(createUvArtworkTexture(variant));
    let pressableKey: THREE.Group | null = null;
    const baseKeyY = 0.56;

    if (variant === "clicker-uv") {
      const makeBox = (w: number, h: number, d: number, color: string, radius = 0.15) => {
        const geometry = track(new RoundedBoxGeometry(w, h, d, 4, radius));
        const material = track(new THREE.MeshStandardMaterial({ color, roughness: 0.32, metalness: 0.02 }));
        const mesh = new THREE.Mesh(geometry, material);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        return mesh;
      };

      const base = makeBox(2.05, 0.56, 2.05, "#cde8dc", 0.24);
      base.position.y = -0.02;
      all.add(base);

      for (let n = 0; n < 11; n++) {
        const rib = makeBox(0.075, 0.49, 2.04, "#cde8dc", 0.032);
        rib.position.set(-0.78 + n * 0.156, -0.03, 0);
        all.add(rib);
      }

      const recess = makeBox(1.56, 0.11, 1.56, "#455267", 0.17);
      recess.position.y = 0.28;
      all.add(recess);

      const stem = makeBox(0.56, 0.3, 0.56, "#c9d4df", 0.06);
      stem.position.y = 0.37;
      all.add(stem);

      const key = new THREE.Group();
      key.position.y = baseKeyY;
      all.add(key);
      pressableKey = key;

      const cap = makeBox(1.56, 0.42, 1.56, "#fffdf8", 0.19);
      key.add(cap);

      const printGeometry = track(new THREE.PlaneGeometry(1.36, 1.36));
      const printMaterial = track(new THREE.MeshStandardMaterial({
        map: texture,
        transparent: true,
        roughness: 0.22,
        metalness: 0.02,
      }));
      const printPlate = new THREE.Mesh(printGeometry, printMaterial);
      printPlate.rotation.x = -Math.PI / 2;
      printPlate.position.y = 0.214;
      key.add(printPlate);
    } else {
      const slabGroup = new THREE.Group();
      slabGroup.rotation.x = -Math.PI / 2;
      slabGroup.position.set(0, 0.04, 0.12);
      all.add(slabGroup);

      const width = 1.95;
      const height = 2.3;
      const radius = 0.24;
      const x = -width / 2;
      const y = -height / 2;
      const shape = new THREE.Shape()
        .moveTo(x + radius, y)
        .lineTo(-x - radius, y)
        .quadraticCurveTo(-x, y, -x, y + radius)
        .lineTo(-x, -y - radius)
        .quadraticCurveTo(-x, -y, -x - radius, -y)
        .lineTo(x + radius, -y)
        .quadraticCurveTo(x, -y, x, -y - radius)
        .lineTo(x, y + radius)
        .quadraticCurveTo(x, y, x + radius, y);
      shape.holes.push(new THREE.Path().absarc(0, 0.87, 0.13, 0, Math.PI * 2, true));

      const slabGeometry = track(new THREE.ExtrudeGeometry(shape, {
        depth: 0.2,
        bevelEnabled: true,
        bevelThickness: 0.025,
        bevelSize: 0.025,
        bevelSegments: 3,
        curveSegments: 24,
      }));
      const slabMaterial = track(new THREE.MeshStandardMaterial({ color: "#fffaf2", roughness: 0.34, metalness: 0.02 }));
      const slab = new THREE.Mesh(slabGeometry, slabMaterial);
      slab.castShadow = true;
      slab.receiveShadow = true;
      slabGroup.add(slab);

      const printGeometry = track(new THREE.PlaneGeometry(1.62, 1.62));
      const printMaterial = track(new THREE.MeshStandardMaterial({
        map: texture,
        transparent: true,
        roughness: 0.22,
        metalness: 0.02,
      }));
      const printPlate = new THREE.Mesh(printGeometry, printMaterial);
      printPlate.position.set(0, -0.18, 0.232);
      slabGroup.add(printPlate);

      const metalMaterial = track(new THREE.MeshStandardMaterial({
        color: "#dde4ed",
        metalness: 0.82,
        roughness: 0.22,
      }));
      const jumpRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.19, 0.032, 12, 32)), metalMaterial);
      jumpRing.rotation.y = Math.PI / 2;
      jumpRing.position.set(0, 1.05, 0.11);
      jumpRing.castShadow = true;
      slabGroup.add(jumpRing);

      const splitRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.46, 0.044, 14, 48)), metalMaterial);
      splitRing.position.set(0, 1.54, 0.11);
      splitRing.castShadow = true;
      slabGroup.add(splitRing);
    }

    const floor = new THREE.Mesh(
      track(new THREE.PlaneGeometry(16, 16)),
      track(new THREE.ShadowMaterial({ opacity: 0.105 })),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.39;
    floor.receiveShadow = true;
    scene.add(floor);

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let pointerX = 0;
    const move = (e: PointerEvent) => {
      pointerX = (e.clientX - el.getBoundingClientRect().left) / el.clientWidth - 0.5;
    };
    const leave = () => {
      pointerX = 0;
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);

    const resize = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      const aspectScale = Math.max(1, 1.15 / camera.aspect);
      const baseDist = variant === "keychain-uv" ? 1.14 : 0.98;
      camera.position.set(
        1.45 * baseDist * aspectScale,
        4.75 * baseDist * aspectScale,
        5.15 * baseDist * aspectScale,
      );
      camera.lookAt(0, variant === "keychain-uv" ? 0.05 : 0.14, 0);
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
    };

    const observer = new ResizeObserver(resize);
    observer.observe(el);
    resize();

    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    intersection.observe(el);

    const start = performance.now();
    const animate = () => {
      if (disposed) return;
      frame = requestAnimationFrame(animate);
      if (!visible || document.hidden) return;
      const t = (performance.now() - start) / 1000;
      all.rotation.y = -0.22 + (motion.matches ? 0 : Math.sin(t * 0.4) * 0.08 + pointerX * 0.1);
      all.rotation.z = 0.08;
      all.position.y = motion.matches ? 0 : Math.sin(t * 0.8) * 0.05;
      if (pressableKey) {
        const phase = (t + 10) % 5;
        pressableKey.position.y = baseKeyY - (!motion.matches && phase < 0.6 ? Math.sin((phase / 0.6) * Math.PI) * 0.16 : 0);
      }
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      intersection.disconnect();
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      for (const item of disposables) item.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [variant]);

  return (
    <div
      ref={host}
      className="key-scene"
      role="img"
      aria-label={
        variant === "clicker-uv"
          ? "Model 3D Fidget Clicker 2D dengan cetak UV penuh warna"
          : "Model 3D Gantungan Kunci dengan cetak UV penuh warna"
      }
    >
      <div className="scene-fallback">
        <span>UV</span>
      </div>
    </div>
  );
}
