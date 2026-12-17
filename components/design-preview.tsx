"use client";

import { useEffect, useRef, useState } from "react";
import { Minus, Plus, RotateCcw, RotateCw } from "lucide-react";
import type { PuzzleSpec } from "@/lib/api/types";
import styles from "./design-receipt.module.css";

type Runtime = { zoom: (factor: number) => void; rotate: (angle: number) => void; reset: () => void };

export function DesignPreview({ designCode, modelUrl, previewUrl, spec }: {
  designCode: string;
  modelUrl: string | null;
  previewUrl: string | null;
  spec?: PuzzleSpec | null;
}) {
  const host = useRef<HTMLDivElement>(null);
  const live = useRef<Runtime | null>(null);
  const [status, setStatus] = useState(modelUrl || spec?.category === "PUZZLE_KEYCAP" ? "loading" : "fallback");
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    const element = host.current;
    if (!element || (!modelUrl && spec?.category !== "PUZZLE_KEYCAP")) return;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    let disposed = false;
    let cleanup = () => {};

    void (async () => {
      try {
        const [THREE, { OrbitControls }, { parse3mf, buildThreeMfGroup, disposeThreeGroup }] = await Promise.all([
          import("three"),
          import("three/examples/jsm/controls/OrbitControls.js"),
          import("@/lib/three-mf"),
        ]);
        const parsed = await (async () => {
          if (!modelUrl) {
            const { loadPuzzlePreview } = await import("@/lib/fidget/puzzle-preview");
            return loadPuzzlePreview(spec, controller.signal);
          }
          const response = await fetch(modelUrl, { credentials: "omit", signal: controller.signal });
          if (!response.ok) throw new Error("Model tidak dapat dimuat.");
          return parse3mf(await response.arrayBuffer());
        })();
        if (disposed) return;

        // Camera, lighting and orbit behavior follow the dashboard's design viewer.
        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(36, 1, 1, 3000);
        const controls = new OrbitControls(camera, renderer.domElement);
        const observer = new ResizeObserver(() => resize());
        cleanup = () => {
          observer.disconnect();
          controls.dispose();
          disposeThreeGroup(scene);
          renderer.dispose();
          renderer.domElement.remove();
          live.current = null;
        };
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.setClearColor(getComputedStyle(element).backgroundColor);
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.domElement.setAttribute("aria-label", `Model 3D ${designCode}. Geser atau gunakan tombol panah untuk memutar, + dan − untuk zoom.`);
        renderer.domElement.tabIndex = 0;
        element.appendChild(renderer.domElement);
        controls.minDistance = 20;
        controls.maxDistance = 1200;
        controls.maxPolarAngle = Math.PI * 0.95;
        controls.enableDamping = false;
        scene.add(new THREE.HemisphereLight(0xffffff, 0xa6a4b4, 2.8));
        for (const [color, intensity, x, y, z] of [
          [0xffffff, 3, -60, 100, 60],
          [0xcad9ff, 1.3, 70, 30, -50],
          [0xffffff, 1.4, -20, -80, 30],
        ]) {
          const light = new THREE.DirectionalLight(color, intensity);
          light.position.set(x, y, z);
          scene.add(light);
        }
        const { group, center, size } = buildThreeMfGroup(parsed);
        scene.add(group);
        const render = () => renderer.render(scene, camera);
        const reset = () => {
          const distance = Math.max(size.x / Math.max(0.4, camera.aspect), size.z, size.y * 1.5) * 2.1;
          controls.target.copy(center);
          camera.position.copy(center).add(new THREE.Vector3(0.28, 0.68, 0.85).normalize().multiplyScalar(distance));
          controls.update();
          render();
        };
        const zoom = (factor: number) => {
          camera.position.sub(controls.target).multiplyScalar(factor).add(controls.target);
          controls.update();
          render();
        };
        const rotate = (angle: number) => {
          camera.position.sub(controls.target).applyAxisAngle(new THREE.Vector3(0, 1, 0), angle).add(controls.target);
          controls.update();
          render();
        };
        live.current = { zoom, rotate, reset };
        controls.addEventListener("change", render);
        renderer.domElement.onkeydown = event => {
          if (["ArrowLeft", "ArrowRight", "+", "=", "-", "Home"].includes(event.key)) {
            event.preventDefault();
            if (event.key === "Home") reset();
            else if (event.key === "ArrowLeft" || event.key === "ArrowRight") rotate(event.key === "ArrowLeft" ? -Math.PI / 8 : Math.PI / 8);
            else zoom(event.key === "-" ? 1.18 : 0.85);
          }
        };
        const resize = () => {
          const { width, height } = element.getBoundingClientRect();
          if (!width || !height) return;
          renderer.setSize(width, height);
          camera.aspect = width / height;
          camera.updateProjectionMatrix();
          reset();
        };
        observer.observe(element);
        resize();
        setStatus("ready");
      } catch {
        if (disposed) return;
        cleanup();
        setStatus("fallback");
      } finally {
        clearTimeout(timeout);
      }
    })();

    return () => {
      disposed = true;
      clearTimeout(timeout);
      controller.abort();
      cleanup();
    };
  }, [designCode, modelUrl, spec]);

  const imageAvailable = previewUrl && !imageFailed;
  return <figure className={styles.preview} data-preview-state={status}>
    <div className={styles.model} ref={host}>
      {status === "loading" && <p role="status">Memuat model 3D…</p>}
      {status === "fallback" && (imageAvailable
        // Backend PNGs are served directly, without the Next.js image proxy.
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={previewUrl} alt={`Pratinjau desain ${designCode}`} onError={() => setImageFailed(true)} />
        : <p role="status">Preview desain belum tersedia.</p>)}
    </div>
    {status === "ready" && <div className={styles.tools} role="group" aria-label="Kontrol model 3D">
      <button type="button" aria-label="Putar model" title="Putar model" onClick={() => live.current?.rotate(Math.PI / 8)}><RotateCw size={18}/></button>
      <button type="button" aria-label="Perkecil" title="Perkecil" onClick={() => live.current?.zoom(1.18)}><Minus size={18}/></button>
      <button type="button" aria-label="Perbesar" title="Perbesar" onClick={() => live.current?.zoom(0.85)}><Plus size={18}/></button>
      <button type="button" aria-label="Atur ulang kamera" title="Atur ulang kamera" onClick={() => live.current?.reset()}><RotateCcw size={18}/></button>
    </div>}
    <figcaption>
      <h2>Preview desain</h2>
      <p>{status === "ready" ? "Geser untuk memutar · Gulir atau gunakan tombol untuk zoom."
        : status === "fallback" && imageAvailable ? "Gambar desain tersimpan. Preview 3D tidak tersedia."
        : status === "loading" ? "Menyiapkan model desain tersimpan." : "Desain tetap tersimpan. Preview belum dapat ditampilkan."}</p>
    </figcaption>
  </figure>;
}
