import { Matrix4 } from "three";
import { rasterize } from "./artwork";
import { puzzlePreviewSpec } from "./puzzle-spec.mjs";
import { initialSettings, type Model } from "./types";
import type { Parsed3mfModel } from "@/lib/three-mf";

export async function loadPuzzlePreview(spec: unknown, signal: AbortSignal): Promise<Parsed3mfModel> {
  const input = puzzlePreviewSpec(spec);
  if (!input) throw new Error("Spesifikasi Puzzle Keycap tidak tersedia.");
  const settings = { ...initialSettings, font: input.font, size: input.size, bodyStyles: input.bodyStyles, shape: "square" as const };
  // Use exactly the same font rasterizer and geometry worker as PuzzleMaker.
  const rasters = await Promise.all(input.letters.map(letter => rasterize({ ...settings, ...letter })));
  signal.throwIfAborted();
  const model = await new Promise<Model>((resolve, reject) => {
    const worker = new Worker("/fidget-runtime/worker.mjs", { type: "module" });
    const cleanup = () => { worker.terminate(); signal.removeEventListener("abort", abort); };
    const abort = () => { cleanup(); reject(signal.reason); };
    signal.addEventListener("abort", abort, { once: true });
    worker.onmessage = ({ data }: MessageEvent<{ model: Model; error?: string }>) => {
      cleanup();
      if (data.error) reject(new Error(data.error));
      else resolve(data.model);
    };
    worker.onerror = () => { cleanup(); reject(new Error("Model Puzzle Keycap tidak dapat dibuat.")); };
    worker.postMessage({ rasters, settings });
  });
  signal.throwIfAborted();
  return {
    itemCount: model.parts.length,
    parts: model.parts.map(part => ({
      name: part.id,
      color: input.colors[part.id] ?? part.color,
      positions: part.positions,
      indices: part.indices,
      assembledMatrix: new Matrix4(),
      plateMatrix: new Matrix4(),
    })),
  };
}
