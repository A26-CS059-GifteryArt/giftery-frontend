import { buildPuzzle } from './puzzle.mjs';
import { buildModel } from './geometry.mjs';
import { exportModel } from './export.mjs';
import { validateModel } from './mesh-quality.mjs';
self.onmessage = async ({ data }) => {
  try {
    if (data.export) self.postMessage({ file: exportModel(data.model, data.colors, data.export, data.singleSolid) });
    else {
      const model=data.rasters?await buildPuzzle(data.rasters,data.settings):await buildModel(data.raster,data.settings);
      validateModel(model);
      self.postMessage({model});
    }
  }
  catch (error) { self.postMessage({ error: error.message || 'Model gagal dibuat.' }); }
};
