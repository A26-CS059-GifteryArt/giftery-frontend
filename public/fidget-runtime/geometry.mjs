// Geometry is shared by the module worker and the Node validation script.
import Module from './manifold.js';
import { canopy } from './cap-profile.mjs';
import { finalMesh } from './mesh-quality.mjs';
import './imagetracer.js';

const hex = (c) => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const rgb = (s) => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16));
const distance = (a, b) => a.reduce((sum, v, i) => sum + (v - b[i]) ** 2, 0);

function quantize(raster, settings) {
  const { width, height } = raster;
  const data = new Uint8ClampedArray(raster.data);
  // Remove only light background connected to the image boundary, retaining white logo details.
  if (settings.source === 'image' && settings.strip) {
    const seen = new Uint8Array(width * height), queue = [];
    const add = (i) => {
      if (i < 0 || i >= seen.length || seen[i]) return;
      seen[i] = 1;
      const p = i * 4;
      if (data[p + 3] < 128 || Math.min(data[p], data[p + 1], data[p + 2]) > 220) queue.push(i);
    };
    for (let x = 0; x < width; x++) { add(x); add((height - 1) * width + x); }
    for (let y = 0; y < height; y++) { add(y * width); add(y * width + width - 1); }
    for (let q = 0; q < queue.length; q++) {
      const i = queue[q]; data[i * 4 + 3] = 0;
      if (i % width) add(i - 1);
      if (i % width < width - 1) add(i + 1);
      add(i - width); add(i + width);
    }
  }
  const samples = [];
  for (let p = 0; p < data.length; p += 4) if (data[p + 3] > 128) samples.push([data[p], data[p + 1], data[p + 2]]);
  if (samples.length < 8) throw new Error('Artwork kosong. Coba matikan hapus latar atau pilih gambar lain.');
  let colors = raster.palette?.map(rgb);
  if (!colors) {
    const histogram = new Map();
    for (const color of samples) {
      const key = color.map(c => Math.round(c / 16)).join(',');
      const entry = histogram.get(key) || { color, count: 0 }; entry.count++; histogram.set(key, entry);
    }
    const candidates = [...histogram.values()].sort((a, b) => b.count - a.count);
    colors = [candidates[0].color];
    while (colors.length < settings.colorCount && colors.length < candidates.length) {
      const next = candidates.reduce((best, c) => {
        const score = Math.min(...colors.map(p => distance(c.color, p))) * Math.sqrt(c.count);
        return score > best.score ? { score, color: c.color } : best;
      }, { score: 0, color: colors[0] });
      if (next.score < 1) break;
      colors.push(next.color);
    }
    for (let iteration = 0; iteration < 6; iteration++) {
      const sums = colors.map(() => [0, 0, 0, 0]);
      for (const color of samples) {
        let winner = 0;
        colors.forEach((c, i) => { if (distance(color, c) < distance(color, colors[winner])) winner = i; });
        color.forEach((v, i) => sums[winner][i] += v); sums[winner][3]++;
      }
      colors = colors.map((c, i) => sums[i][3] ? sums[i].slice(0, 3).map(v => Math.round(v / sums[i][3])) : c);
    }
  }
  colors = [...new Map(colors.map(c => [hex(c), c])).values()];
  for (let p = 0; p < data.length; p += 4) {
    if (data[p + 3] <= 128) { data.set([0, 0, 0, 0], p); continue; }
    const color = [data[p], data[p + 1], data[p + 2]];
    let winner = 0;
    colors.forEach((c, i) => { if (distance(color, c) < distance(color, colors[winner])) winner = i; });
    data.set([...colors[winner], 255], p);
  }
  return { data, width, height, colors };
}

function contour(path) {
  const points = [];
  for (const s of path.segments) {
    points.push([s.x1, -s.y1]);
    if (s.type === 'Q') {
      for (let j = 1; j < 5; j++) {
        const t = j / 5, u = 1 - t;
        points.push([u*u*s.x1 + 2*u*t*s.x2 + t*t*s.x3, -(u*u*s.y1 + 2*u*t*s.y2 + t*t*s.y3)]);
      }
    }
  }
  return points;
}

const serialize = finalMesh;

export async function buildModel(raster, s, onQuantized) {
  s = {
    fitClearance: 0.25, shellBorder: 5, wallThickness: 1.8,
    plateThickness: 2.6, skirtThickness: 1.2, skirtDepth: 4.2,
    floorThickness: 1.8, switchTolerance: 0, stemTolerance: 0.08,
    switchStructuralMargin: 3, minimumSwitchFootprint: 26,
    ...s,
  };
  const minimumBezel = s.compactModule ? 3 : 5;
  s.border = Math.max(5, Number(s.border) || 5);
  s.shellBorder = Math.max(minimumBezel, Number(s.shellBorder) || minimumBezel);
  s.wallThickness = Math.max(1.6, Number(s.wallThickness) || 1.8);
  const lib = await Module(); lib.setup();
  const { CrossSection: CS, Manifold: M } = lib;
  const q = quantize(raster, s);
  onQuantized?.({ data: q.data, width: q.width, height: q.height });
  const pal = [{ r: 0, g: 0, b: 0, a: 0 }, ...q.colors.map(([r, g, b]) => ({ r, g, b, a: 255 }))];
  const traced = globalThis.ImageTracer.imagedataToTracedata(q, {
    pal, colorsampling: 0, colorquantcycles: 1, numberofcolors: pal.length,
    pathomit: 3, ltres: 0.7, qtres: 0.7, rightangleenhance: false,
  });
  if (traced.layers.reduce((n,layer)=>n+layer.length,0)>1800) throw new Error('Artwork terlalu rumit. Kurangi jumlah warna atau gunakan gambar dengan detail lebih sederhana.');
  let regions = [];
  for (let c = 1; c < traced.layers.length; c++) {
    const contours = [];
    for (const path of traced.layers[c]) {
      if (path.isholepath || path.segments.length < 3) continue;
      contours.push(contour(path));
      for (const child of path.holechildren) contours.push(contour(traced.layers[c][child]));
    }
    if (contours.length) {
      const shape = new CS(contours, 'EvenOdd').simplify(0.25);
      if (!shape.isEmpty()) regions.push({ shape, color: hex(q.colors[c - 1]), id: 'art-' + (c - 1) });
    }
  }
  if (!regions.length) throw new Error('Tidak ada bentuk yang bisa dibuat dari artwork ini.');
  // Independent tracing can overlap adjacent colors by a fraction of a pixel.
  // Partition those boundaries before extrusion so 3MF material volumes never overlap.
  let occupied = null;
  regions = regions.map(r => {const shape=occupied?r.shape.subtract(occupied):r.shape;occupied=occupied?occupied.add(shape):shape;return {...r,shape};}).filter(r=>!r.shape.isEmpty());
  const artwork = CS.union(regions.map(r => r.shape));
  const b = artwork.bounds(), w = b.max[0] - b.min[0], h = b.max[1] - b.min[1];
  const center = [-(b.max[0] + b.min[0]) / 2, -(b.max[1] + b.min[1]) / 2];
  const initialScale = Math.max(8, s.size - 2 * (s.compactModule ? 2 : s.border)) / Math.max(w, h);
  regions = regions.map(r => ({ ...r, shape: r.shape.translate(center).scale(initialScale) }));
  let silhouette = CS.union(regions.map(r => r.shape));
  // Fill artwork counters only in the backing; the colored lettering retains its holes.
  silhouette = CS.union(silhouette.decompose().map(c => new CS(c.toPolygons()[0], 'EvenOdd')));
  let body;
  const dims = silhouette.bounds(), aw = dims.max[0] - dims.min[0], ah = dims.max[1] - dims.min[1];
  if (s.compactModule) {
    body = CS.square([s.size - 4, s.size - 4], true).offset(2, 'Round', 2, 32);
  } else if (s.shape === 'border') {
    body = silhouette.offset(s.border, 'Round', 2, 32);
    // Join disconnected glyphs by short rounded bridges between their nearest boundary points.
    let pieces = body.decompose();
    if(pieces.length>180) throw new Error('Artwork memiliki terlalu banyak bagian kecil. Pilih bentuk Disk atau sederhanakan gambar.');
    while (pieces.length > 1) {
      let best = { d: Infinity, a: null, b: null, i: 1 };
      const first = pieces[0].toPolygons()[0];
      for (let i = 1; i < pieces.length; i++) for (const a of first) for (const b of pieces[i].toPolygons()[0]) {
        const d = distance(a, b); if (d < best.d) best = { d, a, b, i };
      }
      const bridge = CS.hull([CS.circle(1.05, 16).translate(best.a), CS.circle(1.05, 16).translate(best.b)]);
      body = body.add(bridge);
      const next = body.decompose();
      if (next.length >= pieces.length) throw new Error('Bagian artwork terlalu terpisah. Pilih bentuk Pill atau Disk.');
      pieces = next;
    }
  } else if (s.shape === 'disk') body = CS.circle(Math.hypot(aw, ah) / 2 + s.border, 96);
  else if (s.shape === 'square') body = CS.square([Math.max(aw, ah) + s.border * 2, Math.max(aw, ah) + s.border * 2], true).offset(3).offset(-1);
  else if (s.shape === 'pill') body = CS.square([Math.max(1, aw - ah), 1], true).offset(ah / 2 + s.border, 'Round', 2, 64);
  else if (s.shape === 'hexagon') body = CS.circle(Math.hypot(aw, ah) / 2 + s.border + 2, 6);
  else {
    const pts = [];
    for (let i = 0; i < 96; i++) {
      const t = i * 2 * Math.PI / 96;
      pts.push([16 * Math.sin(t) ** 3, 13 * Math.cos(t) - 5 * Math.cos(2*t) - 2*Math.cos(3*t) - Math.cos(4*t)]);
    }
    body = new CS(pts, 'EvenOdd').scale(Math.max(aw, ah) / 19 + s.border / 10);
  }
  // Fit the complete artwork inside presets, including the heart's notch and pill ends.
  if(s.shape !== 'border' && !s.compactModule) {
    const required = silhouette.offset(s.border);
    for(let i=0;i<60 && required.subtract(body).area()>.01;i++) body=body.scale(1.06);
  }
  // The switch envelope constrains fit; it must never become a visible outline.
  const seat = [0, 0];
  const switchOpening = 14 + 2 * s.switchTolerance;
  const stationOuterSize = s.compactModule ? 16.8 : Math.max(19.4, switchOpening + 4.2);
  const switchSafeSize = s.compactModule ? 20.4 : Math.max(s.minimumSwitchFootprint, stationOuterSize + 2 * s.switchStructuralMargin);
  const centerPad = CS.square([switchSafeSize, switchSafeSize], true).offset(0.8, 'Round', 2, 32);
  const designBounds = body.bounds();
  const designScale = s.size / Math.max(designBounds.max[0]-designBounds.min[0], designBounds.max[1]-designBounds.min[1]);
  body = body.scale(designScale);
  regions = regions.map(r => ({...r, shape:r.shape.scale(designScale)}));
  const cleanedOutline = body.offset(0.65, 'Round', 2, 32).offset(-0.65, 'Round', 2, 32);
  // Scale lettering and its backing together to accommodate the switch.
  // Adding padding alone made the lettering small inside an oversized white rim.
  let plate = cleanedOutline;
  if (centerPad.subtract(plate).area() > 0.001) {
    let low = 1, high = 2;
    while (high < 16 && centerPad.subtract(cleanedOutline.scale(high)).area() > 0.001) high *= 2;
    if (centerPad.subtract(cleanedOutline.scale(high)).area() > 0.001) {
      throw new Error('Outline tidak menyediakan ruang di pusat untuk switch. Gunakan font lebih tebal atau tambah bingkai artwork.');
    }
    for (let i = 0; i < 18; i++) {
      const scale = (low + high) / 2;
      const candidate = cleanedOutline.scale(scale);
      if (centerPad.subtract(candidate).area() > 0.001) low = scale;
      else high = scale;
    }
    const fitScale = high + 0.001;
    plate = cleanedOutline.scale(fitScale);
    regions = regions.map(r => ({...r, shape:r.shape.scale(fitScale)}));
  }
  const plateBounds = plate.bounds();
  const plateLongest = Math.max(plateBounds.max[0]-plateBounds.min[0], plateBounds.max[1]-plateBounds.min[1]);

  // Every mating contour comes from the exact same plate footprint. Clearance is
  // per side; the second offset creates the visible bezel and outer shell.
  const well = plate.offset(s.fitClearance, 'Round', 2, 32);
  const outer = well.offset(s.shellBorder, 'Round', 2, 32);
  const lowerCavity = outer.offset(-s.wallThickness, 'Round', 2, 32);
  if (lowerCavity.isEmpty()) throw new Error('Dinding shell terlalu tebal untuk ukuran desain ini.');

  const warnings = [];
  if (s.size > 75) warnings.push('Cap panjang perlu uji kestabilan saat ditekan di ujung.');
  if (s.fitClearance < 0.2) warnings.push('Celah cap di bawah 0,20 mm per sisi berisiko seret pada cetakan FDM.');
  if (s.floorThickness < 1.6) warnings.push('Lantai di bawah 1,60 mm dapat melengkung atau bocor saat dicetak.');

  // Vertical stack is calculated around a 4 mm MX travel. The cap underside is
  // a continuous plate: it stays above the physical switch even at full travel.
  const switchPlateZ = 8.4;
  const switchTopZ = 13.15;
  const pressTravel = 4;
  const switchTravelClearance = 0.35;
  const capBottom = s.compactModule ? 14.05 : switchTopZ + pressTravel + switchTravelClearance;
  const nestingDepth = Math.min(0.9, Math.max(0.55, s.plateThickness * 0.3));
  const housingHeight = capBottom + nestingDepth;
  const bezelDepth = Math.max(1.4, Math.min(2.4, s.shellBorder));
  const stationShape = CS.square([stationOuterSize, stationOuterSize], true).offset(0.65, 'Round', 2, 28);

  // Switch accommodation belongs entirely to the lower shell. The top plate is
  // fully covered here, with no rectangular recess or switch-housing void.
  const shapedCap = s.compactModule ? canopy(plate, M, s.capProfile) : {solid:plate.extrude(s.plateThickness),top:plate,profile:{topHeight:s.plateThickness,sideTaper:0,topEdgeRadius:0,bottomEdgeRadius:0}};
  const capHeight = shapedCap.profile.topHeight;
  let cap = shapedCap.solid.translate([0, 0, capBottom]);

  // A contour-following skirt guides the complete moving top inside the well.
  // It is inset slightly from the plate edge and overlaps the plate by 0.05 mm
  // before the boolean union, avoiding coplanar or floating geometry.
  const skirtInset = Math.max(0.4, s.fitClearance + 0.15, shapedCap.profile.sideTaper + shapedCap.profile.bottomEdgeRadius + .15);
  const skirtOuter = plate.offset(-skirtInset, 'Round', 2, 32);
  const skirtInner = skirtOuter.offset(-s.skirtThickness, 'Round', 2, 32);
  if (skirtOuter.isEmpty() || skirtInner.isEmpty()) throw new Error('Skirt tidak muat pada footprint. Tambah bingkai atau kurangi tebal skirt.');
  const skirtProfile = skirtOuter.subtract(skirtInner).subtract(stationShape.offset(s.fitClearance + 0.45, 'Round', 2, 24));
  if (!s.compactModule && skirtProfile.isEmpty()) throw new Error('Tidak ada ruang untuk skirt dan switch. Perbesar ukuran atau bingkai desain.');
  const skirt = s.compactModule ? null : skirtProfile.extrude(s.skirtDepth + 0.05)
    .translate([0, 0, capBottom - s.skirtDepth]);

  // MX-compatible female socket. Nominal cross arms are 4.10 × 1.17 mm; the
  // configurable tolerance is applied to each wall of the socket.
  const stemLong = 4.10 + 2 * s.stemTolerance;
  const stemNarrow = 1.17 + 2 * s.stemTolerance;
  const stemEngagement = 2;
  const plungerDepth = capBottom - (switchTopZ - stemEngagement);
  const mountHeight = plungerDepth + 0.15;
  const mount = M.cylinder(mountHeight, 3.15, 3.15, 40).translate([0, 0, capBottom - plungerDepth]);
  const socketDepth = stemEngagement + 0.8;
  const cross = M.union([
    M.cube([stemLong, stemNarrow, socketDepth + 0.2], true),
    M.cube([stemNarrow, stemLong, socketDepth + 0.2], true),
  ]).translate([0, 0, capBottom - plungerDepth + socketDepth / 2]);
  cap = (skirt ? cap.add(skirt) : cap).add(mount).subtract(cross);
  if(s.compactModule){
    // Conventional keycap: broad lower skirt, narrower rounded shoulders,
    // hollow underside and an internal female socket. The compact lower
    // station fits inside the skirt throughout the switch travel.
    const bodyBottom=capBottom-plungerDepth-.10;
    const extension=capBottom-bodyBottom;
    const height=capHeight+extension,wall=1.2,roof=2;
    const profile={...shapedCap.profile,topHeight:height,sideTaper:shapedCap.profile.sideTaper};
    const exterior=canopy(plate,M,profile).solid;
    const interior=canopy(plate.offset(-wall,'Round',2,32),M,profile).solid.translate([0,0,-.05]);
    const cavityLimit=M.cube([1000,1000,height-roof+.05],true).translate([0,0,(height-roof-.05)/2]);
    const body=exterior.subtract(interior.intersect(cavityLimit)).translate([0,0,bodyBottom]);
    const boss=M.cylinder(plungerDepth+capHeight-roof+.1,3.15,3.15,40).translate([0,0,capBottom-plungerDepth]);
    cap=body.add(boss).subtract(cross);
  }


  // The body is hollow below the top bezel, but the full contour well continues
  // to the closed floor so the cap and skirt have an unobstructed travel path.
  let housing = outer.extrude(housingHeight)
    .subtract(well.extrude(housingHeight - s.floorThickness + 0.2).translate([0, 0, s.floorThickness]))
    .subtract(lowerCavity.extrude(housingHeight - bezelDepth - s.floorThickness).translate([0, 0, s.floorThickness]));

  // A centered, compact switch station grows from the continuous floor. The
  // pocket is blind: the 14 mm opening never passes through the base.
  const station = stationShape.extrude(switchPlateZ);
  const braceSpan = stationOuterSize + 4;
  const braces2D = CS.union([
    CS.square([braceSpan, 2.2], true).offset(0.5, 'Round', 2, 20),
    CS.square([2.2, braceSpan], true).offset(0.5, 'Round', 2, 20),
  ]);
  const braces = braces2D.extrude(Math.min(3.4, switchPlateZ));
  const lowerPocketSize = switchOpening + 0.8;
  const pocket = CS.square([lowerPocketSize, lowerPocketSize], true).offset(0.35, 'Round', 2, 24)
    .extrude(switchPlateZ - s.floorThickness - 1.0).translate([0, 0, s.floorThickness]);
  const plateOpening = CS.square([switchOpening, switchOpening], true)
    .extrude(1.6).translate([0, 0, switchPlateZ - 1.3]);
  housing = housing.add(station).add(braces).subtract(M.union([pocket, plateOpening]));
  const restInterference = cap.intersect(housing).volume();
  const pressedInterference = cap.translate([0, 0, -pressTravel]).intersect(housing).volume();
  if (restInterference > 0.01 || pressedInterference > 0.01) {
    throw new Error('Clearance cap, skirt, dan switch saling bertabrakan. Tambah celah atau ukuran desain.');
  }
  if (s.hang) {
    const angle = s.hangAngle * Math.PI / 180, dir = [Math.cos(angle), Math.sin(angle)];
    let rim = [0, 0], max = -Infinity;
    for (const p of outer.toPolygons()[0]) { const dot = p[0]*dir[0]+p[1]*dir[1]; if (dot > max) { max = dot; rim = p; } }
    const at = [rim[0]+dir[0]*(s.hole/2+minimumBezel/2), rim[1]+dir[1]*(s.hole/2+minimumBezel/2)];
    const tab = CS.hull([CS.circle(s.hole/2+minimumBezel, 48).translate(at), CS.circle(minimumBezel, 40).translate(rim)]);
    housing = housing.add(tab.extrude(3.6)).subtract(CS.circle(s.hole/2, 40).translate(at).extrude(5));
  }
  // Color volumes are inlaid into the top plate: all top faces share one height.
  const capColor = s.source === 'image' ? regions.reduce((a,b)=>a.shape.area()>b.shape.area()?a:b).color : '#f4e7ce';
  const parts = [];
  const allCap = [cap];
  const inlayCutters = [];
  const inlayDepth = Math.min(0.8, capHeight / 3);
  const cleanInlayShape = (shape) => {
    if (shape.isEmpty()) return null;
    // Remove sub-nozzle anti-aliasing slivers (< ~0.12 mm) and 2D diagonal
    // corner pinches that extrude into non-manifold 3D shared edges.
    const opened = shape.offset(-0.06, 'Round', 2, 12).offset(0.06, 'Round', 2, 12);
    if (opened.isEmpty()) return null;
    const kept = opened.decompose().filter(piece => piece.area() >= 0.05);
    return kept.length ? CS.union(kept) : null;
  };
  for (const r of regions) {
    // The image's primary material already is the cap. Only contrasting colors
    // need inlays; carving the primary color back out creates redundant seams.
    if (s.source === 'image' && r.color === capColor) continue;
    const clipped = s.source === 'image'
      ? cleanInlayShape(r.shape.intersect(shapedCap.top))
      : r.shape.intersect(shapedCap.top);
    if (!clipped || clipped.isEmpty()) continue;
    const detail = clipped.extrude(inlayDepth).translate([0, 0, capBottom + capHeight - inlayDepth]).intersect(allCap[0]);
    if (detail.isEmpty()) continue;
    // Cut through the top, rather than subtracting a clipped, coplanar detail.
    // Coincident top faces otherwise leave microscopic sealed slivers after
    // CSG/Float32 conversion, particularly on traced image boundaries.
    inlayCutters.push(clipped.extrude(inlayDepth + .1)
      .translate([0, 0, capBottom + capHeight - inlayDepth]));
    parts.push({ ...serialize(detail), id: r.id, color: r.color, group: 'cap' });
  }
  if (inlayCutters.length) cap = cap.subtract(M.union(inlayCutters));
  parts.unshift({ ...serialize(cap), id: 'cap', color: capColor, group: 'cap' });
  parts.push({ ...serialize(housing), id: 'housing', color: '#263147', group: 'housing' });
  const hb = housing.boundingBox();
  return {
    parts, cap: serialize(M.union(allCap)), housing: serialize(housing),
    width: hb.max[0]-hb.min[0], depth: hb.max[1]-hb.min[1], bodyLongest: plateLongest,
    switchX: seat[0], switchY: seat[1], switchZ: 0,
    fit: {
      clearance: s.fitClearance, shellBorder: s.shellBorder,
      wallThickness: s.wallThickness, floorThickness: s.floorThickness,
      plateThickness: capHeight, capProfile: shapedCap.profile, skirtThickness: s.skirtThickness,
      skirtDepth: s.skirtDepth, switchOpening, stemSocket: [stemLong, stemNarrow],
      nestingDepth, pressTravel, housingHeight, capBottom, switchPlateHeight: switchPlateZ,
      minimumBezel, switchStructuralMargin: s.switchStructuralMargin,
      minimumSwitchFootprint: switchSafeSize,
    },
    warnings,
  };
}
