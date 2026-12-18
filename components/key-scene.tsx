"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { FontLoader } from "three/addons/loaders/FontLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { TextGeometry } from "three/addons/geometries/TextGeometry.js";
import { framePhoneKeycap, heroKeycap, heroKeycapTop, heroKeyPress } from "@/lib/hero-keycap.mjs";

const phoneKeycapTilt = 0.19;

export default function KeyScene({
  word = "GIFT",
  color,
  single = false,
  hero = false,
  display = false,
  interactive = false,
}: {
  word?: string;
  color?: string;
  single?: boolean;
  hero?: boolean;
  display?: boolean;
  interactive?: boolean;
}) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let disposed = false,
      frame = 0,
      visible = true;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.set(3.4, 7.4, 10.5);
    camera.lookAt(0, 0, 0);
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      el.dataset.fallback = "true";
      return;
    }
    renderer.setPixelRatio(
      Math.min(
        window.devicePixelRatio,
        hero && el.clientWidth < 700 ? 1.25 : 1.7,
      ),
    );
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    el.appendChild(renderer.domElement);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x9faec5, 2));
    const light = new THREE.DirectionalLight(0xffffff, 3);
    light.position.set(-3, 8, 5);
    light.castShadow = true;
    const shadowSize = hero && el.clientWidth < 700 ? 512 : 1024;
    light.shadow.mapSize.set(shadowSize, shadowSize);
    Object.assign(light.shadow.camera, {
      left: -7,
      right: 7,
      top: 6,
      bottom: -6,
    });
    light.shadow.bias = -0.0005;
    light.shadow.normalBias = 0.025;
    light.shadow.radius = 4;
    scene.add(light);
    const fill = new THREE.DirectionalLight(0xc4d8ff, 1.4);
    fill.position.set(4, 3, -5);
    scene.add(fill);
    const all = new THREE.Group();
    scene.add(all);
    const keys: THREE.Group[] = [];
    const heroKeycaps = hero && !single;
    const letters = (single ? word.slice(0, 1) : word.slice(0, 8)).split("");
    const shades = [
      "#efa4b8",
      "#ad8ce8",
      "#548eea",
      "#6ac5b1",
      "#f1cb76",
      "#efa4b8",
      "#ad8ce8",
    ];
    const meshes: THREE.Mesh[] = [];
    const make = (
      w: number,
      h: number,
      d: number,
      c: string,
      radius = 0.15,
    ) => {
      const mesh = new THREE.Mesh(
        new RoundedBoxGeometry(w, h, d, 4, radius),
        new THREE.MeshStandardMaterial({
          color: c,
          roughness: 0.32,
          metalness: 0.02,
        }),
      );
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      meshes.push(mesh);
      return mesh;
    };
    if (heroKeycaps) {
      const keychain = heroKeycap(letters.length, color);
      keys.push(...keychain.keys);
      meshes.push(...keychain.meshes);
      all.add(keychain.group);
    } else letters.forEach((_, i) => {
      const assembly = new THREE.Group();
      assembly.position.set(
        (i - (letters.length - 1) / 2) * 1.73,
        0,
        i % 2 === 0 ? -0.07 : 0.07,
      );
      all.add(assembly);
      const shade = color || shades[i % shades.length];
      const pastel =
        "#" +
        new THREE.Color(shade)
          .lerp(new THREE.Color("#ffffff"), 0.58)
          .getHexString();
      const base = make(1.79, 0.55, 1.8, pastel, 0.22);
      base.position.y = -0.03;
      assembly.add(base);
      const recess = make(1.42, 0.11, 1.43, "#455267", 0.17);
      recess.position.y = 0.28;
      assembly.add(recess);
      const stem = make(0.53, 0.3, 0.53, "#c9d4df", 0.06);
      stem.position.y = 0.37;
      assembly.add(stem);
      const key = new THREE.Group();
      key.position.y = 0.54;
      assembly.add(key);
      keys.push(key);
      const cap = make(1.38, 0.49, 1.38, shade, 0.19);
      key.add(cap);
      const top = make(
        1.11,
        0.035,
        1.1,
        "#" +
          new THREE.Color(shade)
            .lerp(new THREE.Color("#ffffff"), 0.08)
            .getHexString(),
        0.13,
      );
      top.position.y = 0.248;
      key.add(top);
    });
    new FontLoader().load("/fonts/helvetiker_bold.typeface.json", (font) => {
      if (disposed) return;
      letters.forEach((letter, i) => {
        if (!letter.trim()) return;
        const geometry = new TextGeometry(letter.toUpperCase(), {
          font,
          size: 0.64,
          depth: heroKeycaps ? 0.015 : 0.055,
          curveSegments: 6,
          bevelEnabled: true,
          bevelThickness: heroKeycaps ? 0.003 : 0.009,
          bevelSize: 0.009,
          bevelSegments: 2,
        });
        geometry.computeBoundingBox();
        const box = geometry.boundingBox!;
        geometry.translate(
          -(box.max.x + box.min.x) / 2,
          -(box.max.y + box.min.y) / 2,
          0,
        );
        const text = new THREE.Mesh(
          geometry,
          new THREE.MeshStandardMaterial({ color: heroKeycaps ? "#221c23" : "#fffdf5", roughness: 0.4 }),
        );
        text.rotation.x = -Math.PI / 2;
        text.position.y = heroKeycaps ? heroKeycapTop : 0.28;
        text.castShadow = true;
        keys[i].add(text);
        meshes.push(text);
      });
      renderer.render(scene, camera);
    });
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(30, 30),
      interactive
        ? new THREE.MeshStandardMaterial({ color: "#f3eee5", roughness: 1 })
        : new THREE.ShadowMaterial({ opacity: 0.105 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.39;
    floor.receiveShadow = true;
    scene.add(floor);
    let grid: THREE.GridHelper | undefined;
    let controls: OrbitControls | undefined;
    if (interactive) {
      scene.background = new THREE.Color("#f3eee5");
      grid = new THREE.GridHelper(30, 60, "#cfbdae", "#e1d7c9");
      grid.position.y = -0.38;
      scene.add(grid);
      controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.minDistance = 3;
      controls.maxDistance = Math.max(16, letters.length * 5);
      controls.maxPolarAngle = Math.PI / 2 - 0.03;
      controls.screenSpacePanning = true;
      controls.target.set(0, 0, 0);
    }
    let framed = false;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let pointerX = 0;
    const move = (e: PointerEvent) => {
      pointerX =
        (e.clientX - el.getBoundingClientRect().left) / el.clientWidth - 0.5;
    };
    const leave = () => {
      pointerX = 0;
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    const heroAction = heroKeycaps ? el.closest("section")?.querySelector('a[href="/generator"]') : null;
    const heroControls = heroKeycaps ? el.parentElement?.querySelector(".hero-model-controls") : null;
    const resize = () => {
      const w = el.clientWidth,
        h = el.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      const fit =
        Math.max(1, letters.length / 4) *
        (single ? 0.55 : 1) *
        (display ? 0.78 : 1);
      if (heroKeycaps && w < 700) {
        const canvasTop = el.getBoundingClientRect().top;
        all.rotation.z = phoneKeycapTilt;
        all.position.y = 0;
        keys.forEach((key) => { key.position.y = 0; });
        camera.fov = 34;
        framePhoneKeycap(
          camera, all, meshes, w, h,
          heroAction ? heroAction.getBoundingClientRect().bottom - canvasTop : 0,
          heroControls ? heroControls.getBoundingClientRect().top - canvasTop : h,
        );
      } else if (hero) {
        const mobile = w < 700;
        // Frame the object against the full hero, not a content column.
        // Negative view offsets place its center to the right / below the copy.
        const visualWidth = heroKeycaps ? 0.63 : mobile ? 1.4 : w < 1000 ? 1.04 : 0.94;
        camera.fov = heroKeycaps ? 43 : 34;
        camera.zoom = 1;
        const distance =
          (heroKeycaps ? letters.length * 1.52 + 1.65 : 7.2) /
          (2 *
            Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) *
            camera.aspect *
            visualWidth);
        camera.position
          .set(heroKeycaps ? -0.52 : 0.25, heroKeycaps ? 0.50 : 0.56, 0.8)
          .normalize()
          .multiplyScalar(distance);
        camera.lookAt(heroKeycaps ? -0.45 : 0, 0, 0);
        camera.setViewOffset(
          w,
          h,
          -w * (heroKeycaps ? 0.19 : mobile ? 0.06 : 0.23),
          -h * (mobile ? 0.16 : 0.06),
          w,
          h,
        );
      } else if (!interactive || !framed) {
        const responsiveFit = interactive
          ? fit * Math.max(1, 1.35 / camera.aspect)
          : fit;
        camera.position.set(
          3.4 * responsiveFit,
          7.4 * responsiveFit,
          10.5 * responsiveFit,
        );
        if (controls) {
          controls.update();
          controls.saveState();
        }
        framed = true;
      }
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
    };
    const keyboard = (event: KeyboardEvent) => {
      if (!controls) return;
      const offset = camera.position.clone().sub(controls.target);
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        offset.applyAxisAngle(
          new THREE.Vector3(0, 1, 0),
          event.key === "ArrowLeft" ? -0.15 : 0.15,
        );
        camera.position.copy(controls.target).add(offset);
      } else if (["+", "=", "-"].includes(event.key)) {
        offset.setLength(
          THREE.MathUtils.clamp(
            offset.length() * (event.key === "-" ? 1.12 : 0.88),
            3,
            controls.maxDistance,
          ),
        );
        camera.position.copy(controls.target).add(offset);
      } else if (event.key.toLowerCase() === "r") controls.reset();
      else return;
      event.preventDefault();
      controls.update();
    };
    el.addEventListener("keydown", keyboard);
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    if (heroAction) observer.observe(heroAction);
    if (heroControls) observer.observe(heroControls);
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
      if (heroKeycaps) {
        all.rotation.z = el.clientWidth < 700 ? phoneKeycapTilt : 0.29;
        all.position.y = motion.matches ? 0 : Math.sin(t * 0.8) * 0.09;
        keys.forEach((key, i) => { key.position.y = motion.matches ? 0 : -heroKeyPress(t, i); });
      } else if (!interactive) {
        all.rotation.y =
          -0.22 +
          (motion.matches ? 0 : Math.sin(t * 0.4) * 0.08 + pointerX * 0.1);
        all.rotation.z = hero ? (el.clientWidth < 700 ? -0.36 : -0.14) : 0.08;
        all.position.y = motion.matches ? 0 : Math.sin(t * 0.8) * 0.055;
        keys.forEach((key, i) => {
          const phase = (t - i * 0.28 + 10) % 5;
          key.position.y =
            0.54 -
            (!motion.matches && phase < 0.6
              ? Math.sin((phase / 0.6) * Math.PI) * 0.17
              : 0);
        });
      }
      controls?.update();
      renderer.render(scene, camera);
      if (hero) el.dataset.ready = "true";
    };
    animate();
    return () => {
      disposed = true;
      delete el.dataset.ready;
      cancelAnimationFrame(frame);
      controls?.dispose();
      el.removeEventListener("keydown", keyboard);
      if (grid) {
        grid.geometry.dispose();
        const materials = Array.isArray(grid.material)
          ? grid.material
          : [grid.material];
        materials.forEach((material) => material.dispose());
      }
      observer.disconnect();
      intersection.disconnect();
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      meshes.forEach((m) => {
        m.geometry.dispose();
        (m.material as THREE.Material).dispose();
      });
      floor.geometry.dispose();
      (floor.material as THREE.Material).dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [word, color, single, hero, display, interactive]);
  return (
    <div
      ref={host}
      className={`key-scene ${interactive ? "interactive-scene" : ""}`}
      tabIndex={interactive ? 0 : undefined}
      role={interactive ? "region" : "img"}
      aria-label={
        interactive
          ? "Preview 3D. Seret untuk putar, scroll untuk zoom, klik kanan untuk geser. Keyboard: panah kiri kanan, plus minus, R untuk reset."
          : `Model 3D keycap warna-warni bertuliskan ${word}`
      }
    >
      <div className="scene-fallback">
        {(single ? word.slice(0, 1) : word).split("").map((letter, i) => (
          <span key={i}>{letter}</span>
        ))}
      </div>
    </div>
  );
}
