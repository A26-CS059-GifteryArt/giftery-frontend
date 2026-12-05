const gap = 4;
const edge = 256 - gap;

/** @param {{positions: Float32Array}[]} meshes */
export function layoutOnA1(meshes) {
  const bounds = meshes.map(({positions}) => {
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < positions.length; i++) {
      const axis = i % 3;
      min[axis] = Math.min(min[axis], positions[i]);
      max[axis] = Math.max(max[axis], positions[i]);
    }
    return {min, size:[max[0] - min[0], max[1] - min[1]]};
  });
  for (const axis of [0, 1]) {
    let along = gap, across = gap, shelf = 0;
    const offsets = [];
    for (const {min, size} of bounds) {
      if (along + size[axis] > edge) {
        along = gap;
        across += shelf + gap;
        shelf = 0;
      }
      if (along + size[axis] > edge || across + size[1 - axis] > edge) break;
      const xy = axis === 0 ? [along, across] : [across, along];
      offsets.push([xy[0] - min[0], xy[1] - min[1], -min[2]]);
      along += size[axis] + gap;
      shelf = Math.max(shelf, size[1 - axis]);
    }
    if (offsets.length === meshes.length) return offsets;
  }
  return null;
}
