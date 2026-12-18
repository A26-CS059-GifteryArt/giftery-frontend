import { buildPuzzle } from './puzzle.mjs';
import { buildModel } from './geometry.mjs';
import { exportModel } from './export.mjs';
import { validateModel } from './mesh-quality.mjs';
self.onmessage = async ({ data }) => {
  try {
    if (data.export) self.postMessage({ file: exportModel(data.model, data.colors, data.export, data.singleSolid) });
    else {
      let artwork;
      const model=data.rasters?await buildPuzzle(data.rasters,data.settings):await buildModel(data.raster,data.settings,
        data.includeArtwork?quantized=>{artwork=quantized;}:undefined);
      validateModel(model);
      self.postMessage({model,artwork},artwork?[artwork.data.buffer]:[]);
    }
  }
  catch (error) { self.postMessage({ error: error.message || 'Model gagal dibuat.' }); }
};
