/** @param {number} baseWidthMm @param {number} baseHeightMm @param {number} [topMargin] */
export function uvRegistration(baseWidthMm, baseHeightMm, topMargin = 2) {
  return {
    baseWidthMm, baseHeightMm,
    printAreaWidthMm: baseWidthMm - 4,
    printAreaHeightMm: baseHeightMm - 2 * topMargin,
    offsetXMm: 0, offsetYMm: 0, scale: 1, rotationDeg: 0, dpi: 300,
  };
}

/**
 * @param {ReturnType<typeof uvRegistration>} registration
 * @param {number} imageWidth @param {number} imageHeight
 */
export function uvPlacement(registration, imageWidth, imageHeight) {
  const r = registration;
  const size = Math.min(r.printAreaWidthMm / imageWidth, r.printAreaHeightMm / imageHeight) * r.scale;
  const width = imageWidth * size, height = imageHeight * size;
  const angle = r.rotationDeg * Math.PI / 180;
  const rotatedWidth = Math.abs(width * Math.cos(angle)) + Math.abs(height * Math.sin(angle));
  const rotatedHeight = Math.abs(width * Math.sin(angle)) + Math.abs(height * Math.cos(angle));
  return {
    x: r.baseWidthMm / 2 + r.offsetXMm, y: r.baseHeightMm / 2 - r.offsetYMm, width, height, angle,
    fits: rotatedWidth + 2 * Math.abs(r.offsetXMm) <= r.printAreaWidthMm + 1e-6 &&
      rotatedHeight + 2 * Math.abs(r.offsetYMm) <= r.printAreaHeightMm + 1e-6,
    dpi: 25.4 / size,
  };
}

/** @param {ImageData} image */
export function removeUvWhiteBackground({data,width,height}) {
  const visited=new Uint8Array(width*height);
  const queue=new Uint32Array(visited.length);
  let end=0;
  /** @param {number} index */
  function visit(index) {
    if(visited[index])return;
    visited[index]=1;
    const i=index*4;
    if(data[i+3]>128 && Math.min(data[i],data[i+1],data[i+2])<=220)return;
    data[i+3]=0;
    queue[end++]=index;
  }
  for(let x=0;x<width;x++){visit(x);visit((height-1)*width+x);}
  for(let y=0;y<height;y++){visit(y*width);visit(y*width+width-1);}
  for(let start=0;start<end;start++){
    const i=queue[start],x=i%width;
    if(x>0)visit(i-1);
    if(x<width-1)visit(i+1);
    if(i>=width)visit(i-width);
    if(i+width<visited.length)visit(i+width);
  }
}
