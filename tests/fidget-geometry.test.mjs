import { test } from 'node:test';
import assert from 'node:assert/strict';
import Tracer from 'imagetracerjs';
import { unzipSync, strFromU8 } from '../public/fidget-runtime/zip.js';
import { buildModel } from '../public/fidget-runtime/geometry.mjs';
import { exportModel } from '../public/fidget-runtime/export.mjs';
import { keychainBase } from '../lib/fidget/keychain-base.mjs';
globalThis.ImageTracer = Tracer;

test('UV keychain exports its actual single-solid base as a printable 3MF', () => {
  const {model}=keychainBase();
  const archive=unzipSync(exportModel(model,{base:'#2458E9'},'3mf',true));
  const xml=strFromU8(archive['3D/3dmodel.model']);
  assert.equal((xml.match(/<object /g)||[]).length,1);
  assert.equal((xml.match(/<item /g)||[]).length,1);
  assert.match(xml,/<object id="2"[^>]+name="base"/);
  assert.match(xml,/<item objectid="2" transform="1 0 0 0 1 0 0 0 1 26.5 29 0"/);
  assert.match(xml,/displaycolor="#2458E9FF"/);
  assert.ok((xml.match(/<vertex /g)||[]).length < model.parts[0].positions.length/3);
});

const settings = { source:'image',strip:true,colorCount:2,shape:'border',size:81,border:4.8,relief:.8,hang:false,hangAngle:90,hole:4 };
function raster(pixel, width=120,height=70) {
  const data=new Uint8ClampedArray(width*height*4);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++)data.set(pixel(x,y),4*(y*width+x));
  return {data,width,height};
}
const word = raster((x,y)=>x>6 && x<114 && (x%24<17) && y>18 && y<49 ? [40,80,210,255]:[0,0,0,0]);
const logo = raster((x,y)=>Math.hypot(x-60,y-35)<29 ? (Math.hypot(x-60,y-35)<21 && (Math.abs(x-60)<5||Math.abs(y-35)<5)?[255,255,255,255]:[20,40,180,255]):[255,255,255,255]);
function volume(mesh) {
  const p=mesh.positions,ix=mesh.indices;let v=0;
  for(let i=0;i<ix.length;i+=3){const a=ix[i]*3,b=ix[i+1]*3,c=ix[i+2]*3;
    v+=(p[a]*(p[b+1]*p[c+2]-p[b+2]*p[c+1])+p[a+1]*(p[b+2]*p[c]-p[b]*p[c+2])+p[a+2]*(p[b]*p[c+1]-p[b+1]*p[c]))/6;}
  return v;
}
function solid(mesh, name) {
  assert(mesh.positions.every(Number.isFinite),`${name}: finite vertices`);
  assert(volume(mesh)>0,`${name}: positive volume`);
  const edges=new Map(),adj=new Map();
  const link=(a,b)=>{const k=a<b?`${a},${b}`:`${b},${a}`;edges.set(k,(edges.get(k)||0)+1);if(!adj.has(a))adj.set(a,[]);adj.get(a).push(b);};
  for(let i=0;i<mesh.indices.length;i+=3){const [a,b,c]=mesh.indices.slice(i,i+3);link(a,b);link(b,c);link(c,a);}
  assert([...edges.values()].every(n=>n===2),`${name}: every edge has two faces`);
  const seen=new Set(),queue=[mesh.indices[0]];while(queue.length){const n=queue.pop();if(seen.has(n))continue;seen.add(n);queue.push(...adj.get(n)||[]);}
  assert.equal(seen.size,adj.size,`${name}: one connected printable solid`);
}
function intersections(mesh,x,y) {
  const p=mesh.positions,ix=mesh.indices,z=[];
  for(let i=0;i<ix.length;i+=3){const a=ix[i]*3,b=ix[i+1]*3,c=ix[i+2]*3;const det=(p[b+1]-p[c+1])*(p[a]-p[c])+(p[c]-p[b])*(p[a+1]-p[c+1]);if(Math.abs(det)<1e-8)continue;
    const u=((p[b+1]-p[c+1])*(x-p[c])+(p[c]-p[b])*(y-p[c+1]))/det,v=((p[c+1]-p[a+1])*(x-p[c])+(p[a]-p[c])*(y-p[c+1]))/det;
    if(u>=-1e-7&&v>=-1e-7&&u+v<=1+1e-7)z.push(u*p[a+2]+v*p[b+2]+(1-u-v)*p[c+2]);}
  return z;
}
function bounds(mesh) {
  const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
  for(let i=0;i<mesh.positions.length;i+=3)for(let j=0;j<3;j++){min[j]=Math.min(min[j],mesh.positions[i+j]);max[j]=Math.max(max[j],mesh.positions[i+j]);}
  return {min,max};
}
function assertPlateLayout(file,meshes) {
  const xml=strFromU8(unzipSync(file)['3D/3dmodel.model']);
  const items=[...xml.matchAll(/<item .*?transform="([^"]+)"/g)];
  assert.equal(items.length,meshes.length);
  const footprints=items.map((item,i)=>{
    const offset=item[1].split(' ').slice(-3).map(Number), b=bounds(meshes[i]);
    const min=b.min.map((v,axis)=>v+offset[axis]),max=b.max.map((v,axis)=>v+offset[axis]);
    assert(min[0]>=4&&min[1]>=4&&max[0]<=252&&max[1]<=252,'each part fits on the A1');
    assert(Math.abs(min[2])<1e-6,'each part sits on the build surface');
    return {min,max};
  });
  footprints.forEach((a,i)=>footprints.slice(i+1).forEach(b=>{
    assert([0,1].some(axis=>a.max[axis]<=b.min[axis]||b.max[axis]<=a.min[axis]),'print footprints do not overlap');
  }));
  return footprints;
}
const glyphs={
  P:['11110','10001','11110','10000','10000','10000','10000'],R:['11110','10001','11110','10100','10010','10001','10001'],
  I:['11111','00100','00100','00100','00100','00100','11111'],N:['10001','11001','10101','10011','10001','10001','10001'],
  T:['11111','00100','00100','00100','00100','00100','00100'],J:['00111','00010','00010','00010','10010','10010','01100'],
  E:['11111','10000','11110','10000','10000','10000','11111'],M:['10001','11011','10101','10101','10001','10001','10001'],
  Y:['10001','01010','00100','00100','00100','00100','00100'],H:['10001','10001','11111','10001','10001','10001','10001'],
  L:['10000','10000','10000','10000','10000','10000','11111'],O:['01110','10001','10001','10001','10001','10001','01110'],
  V:['10001','10001','10001','10001','10001','01010','00100'],
};
function wordRaster(text) {
  const scale=4,pad=5,width=(text.length*6-1)*scale+pad*2,height=7*scale+pad*2;
  return raster((x,y)=>{const gx=Math.floor((x-pad)/scale),gy=Math.floor((y-pad)/scale),letter=Math.floor(gx/6),col=gx%6;return letter>=0&&letter<text.length&&gy>=0&&gy<7&&col>=0&&col<5&&glyphs[text[letter]][gy][col]==='1'?[40,80,210,255]:[0,0,0,0];},width,height);
}
function concaveRaster() {
  const points=[];for(let i=0;i<16;i++){const a=-Math.PI/2+i*Math.PI/8,r=i%2?14:31;points.push([40+Math.cos(a)*r,40+Math.sin(a)*r]);}
  const inside=(x,y)=>{let hit=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const [xi,yi]=points[i],[xj,yj]=points[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)hit=!hit;}return hit;};
  return raster((x,y)=>inside(x,y)?[35,90,210,255]:[0,0,0,0],80,80);
}
const expectedHousingLongest=(size,clearance=.25,bezel=5)=>size+2*(clearance+Math.max(5,bezel));
test('switch accommodation enlarges the lettering with its outline instead of adding white padding',async()=>{
  const small=await buildModel(wordRaster('JEREMY'),{...settings,source:'text',minimumSwitchFootprint:26});
  const large=await buildModel(wordRaster('JEREMY'),{...settings,source:'text',minimumSwitchFootprint:40});
  const artworkVolume=m=>m.parts.filter(p=>p.id.startsWith('art-')).reduce((total,p)=>total+volume(p),0);
  const ratio=large.bodyLongest/small.bodyLongest;
  assert(ratio>1.05,'larger switch envelope expands the design');
  assert(Math.abs(artworkVolume(large)/artworkVolume(small)-ratio*ratio)<.01,'letter area grows proportionally with the plate');
});

test('disconnected letters form one cap and housing; switch clearance may enlarge but never shrink the outline',async()=>{
  for(const size of [32,56,120]){const m=await buildModel(word,{...settings,size});assert(m.bodyLongest>=size-.015);assert(Math.abs(Math.max(m.width,m.depth)-expectedHousingLongest(m.bodyLongest))<.03);solid(m.cap,`cap ${size}`);solid(m.housing,`housing ${size}`);}
});
test('border changes geometry while retaining the selected longest side',async()=>{
  const a=await buildModel(word,{...settings,border:5}),b=await buildModel(word,{...settings,border:10});
  assert(Math.abs(a.width-b.width)<.015);assert(Math.abs(volume(a.cap)-volume(b.cap))>10);
});
test('artwork border below 5 mm is clamped in generated geometry',async()=>{
  const minimum=await buildModel(word,{...settings,border:5});
  for(const border of [0,4.8]){
    const clamped=await buildModel(word,{...settings,border});
    assert.deepEqual(clamped.cap,minimum.cap);
    assert.deepEqual(clamped.housing,minimum.housing);
  }
});
test('casing bezel has a hard 5 mm minimum and larger values never shrink the top plate',async()=>{
  const clamped=await buildModel(word,{...settings,shellBorder:1.4}),minimum=await buildModel(word,{...settings,shellBorder:5}),wide=await buildModel(word,{...settings,shellBorder:8});
  assert.equal(clamped.fit.shellBorder,5);assert.equal(clamped.fit.minimumBezel,5);
  assert(Math.abs(clamped.width-minimum.width)<.015);assert(Math.abs(volume(minimum.cap)-volume(wide.cap))<.01);
  assert(Math.abs(Math.max(wide.width,wide.depth)-Math.max(minimum.width,minimum.depth)-6)<.03);
});
test('reducing artwork colors produces an updated raster for approval',async()=>{
  const palette=[[155,32,32,255],[32,155,32,255],[32,32,155,255],[155,155,32,255],[155,32,155,255],[32,155,155,255]];
  const image=raster((x,y)=>x>=10&&x<110&&y>=15&&y<55?palette[Math.floor((x-10)*6/100)]:[0,0,0,0]);
  for(const count of [4,3]){
    let artwork;
    const model=await buildModel(image,{...settings,shape:'disk',colorCount:count},value=>{artwork=value;});
    const pixels=new Set();
    for(let i=0;i<artwork.data.length;i+=4){
      if(artwork.data[i+3])pixels.add(artwork.data.subarray(i,i+3).join(','));
    }
    assert.equal(pixels.size,count);
    assert.equal(artwork.data[3],0);
    assert.equal(new Set(model.parts.map(part=>part.color)).size,count+1);
  }
});
test('image retains enclosed white artwork as flush inlays with a matching primary-color cap',async()=>{
  const m=await buildModel(logo,settings),art=m.parts.filter(p=>p.id.startsWith('art-'));
  assert.equal(art.length,1);assert.equal(new Set(m.parts.filter(p=>p.group==='cap').map(p=>p.color)).size,2);assert(art.some(p=>p.color==='#ffffff'));assert(art.every(p=>volume(p)>1));
  assert(volume(m.cap)>volume(m.parts.find(p=>p.id==='cap'))+1);solid(m.cap,'logo cap');solid(m.housing,'logo housing');
  assert.deepEqual([m.switchX,m.switchY],[0,0],'switch and keycap stem stay centered');
  const housingCenter=intersections(m.housing,0,0),insideCutout=intersections(m.housing,6.99,0),outsideCutout=intersections(m.housing,7.01,0),capZ=intersections(m.cap,.1,.2);
  assert(Math.abs(Math.max(...housingCenter)-m.fit.floorThickness)<.01,'blind pocket has a flat closed floor');
  assert(Math.abs(Math.max(...insideCutout)-m.fit.floorThickness)<.01,'14 mm opening ends at the closed pocket floor');
  assert(Math.max(...outsideCutout)>m.fit.switchPlateHeight-.1,'switch support ring begins immediately outside the 14 mm opening');
  const capBounds=bounds(m.cap);assert(capBounds.min[2]<m.fit.housingHeight,'skirt and plunger nest inside the housing');
  assert(m.fit.capBottom<m.fit.housingHeight&&Math.abs(m.fit.housingHeight-m.fit.capBottom-m.fit.nestingDepth)<.001,'top plate sits partly inside the bezel');
  assert.equal(m.fit.switchOpening,14,'default switch opening stays nominally 14 mm');
  const underside=intersections(m.cap,5.5,0);
  assert(Math.abs(Math.min(...underside)-m.fit.capBottom)<.01,'top underside is solid across the former switch-cavity area');
  assert(capZ.length>=2,'centered plunger is present beneath the cap');
});
test('fit parameters control the mating geometry without moving the centered switch',async()=>{
  const m=await buildModel(word,{...settings,fitClearance:.35,shellBorder:3,wallThickness:2.2,floorThickness:2.2,switchTolerance:.2,stemTolerance:.15});
  assert.deepEqual([m.switchX,m.switchY],[0,0]);assert.equal(m.fit.clearance,.35);assert.equal(m.fit.shellBorder,5);assert.equal(m.fit.minimumBezel,5);assert.equal(m.fit.wallThickness,2.2);
  assert.equal(m.fit.floorThickness,2.2);assert.equal(m.fit.switchOpening,14.4);assert.deepEqual(m.fit.stemSocket,[4.3999999999999995,1.47]);
  assert(Math.abs(Math.max(m.width,m.depth)-expectedHousingLongest(81,.35,3))<.015,'requests below 5 mm are clamped without shrinking the plate');
  assert(Math.abs(Math.max(...intersections(m.housing,0,0))-2.2)<.01);solid(m.cap,'toleranced cap');solid(m.housing,'toleranced housing');
});
test('representative words and difficult concave artwork remain printable',async()=>{
  for(const name of ['PRINT','JEREMY','HI','LOVE']){const m=await buildModel(wordRaster(name),settings);solid(m.cap,name+' cap');solid(m.housing,name+' housing');assert(m.bodyLongest>=81-.015,name);assert(Math.abs(Math.max(m.width,m.depth)-expectedHousingLongest(m.bodyLongest))<.03,name);assert(m.fit.minimumSwitchFootprint>=26,name+' switch zone');}
  const concave=await buildModel(concaveRaster(),settings);solid(concave.cap,'concave cap');solid(concave.housing,'concave housing');
});
test('all six outlines yield valid bodies of the requested size',async()=>{
  for(const shape of ['border','disk','square','hexagon','heart','pill']){const m=await buildModel(logo,{...settings,shape});assert(Math.abs(Math.max(m.width,m.depth)-expectedHousingLongest(81))<.03,shape);solid(m.cap,shape+' cap');solid(m.housing,shape+' housing');}
});
test('hang tab changes housing only and maintains a connected solid',async()=>{
  const a=await buildModel(logo,settings),b=await buildModel(logo,{...settings,hang:true}),c=await buildModel(logo,{...settings,hang:true,hole:7});
  assert(b.depth>a.depth);assert(Math.abs(volume(a.cap)-volume(b.cap))<.01);assert.notEqual(volume(b.housing),volume(c.housing));solid(b.housing,'tab housing');solid(c.housing,'large tab housing');
});
test('STL ZIP contains unioned printable parts; 3MF stores artwork geometry, colors and two build items',async()=>{
  const m=await buildModel(logo,settings),stls=unzipSync(exportModel(m,{},'stl'));
  assert.equal(Object.keys(stls).filter(n=>n.endsWith('.stl')).length,2);
  for(const name of ['cap','housing']){const bytes=stls[name+'.stl'],d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);assert.equal(d.getUint32(80,true),m[name].indices.length/3);assert.equal(bytes.length,84+m[name].indices.length/3*50);}
  const inlay=m.parts.find(part=>part.id.startsWith('art-'));
  assert(inlay,'the contrasting image color is exported as an inlay');
  const files=unzipSync(exportModel(m,{[inlay.id]:'#ff5500'},'3mf')),xml=strFromU8(files['3D/3dmodel.model']);
  assert(xml.includes('displaycolor="#ff5500FF"'));assert.equal((xml.match(/<item /g)||[]).length,2);assert.equal((xml.match(/<mesh>/g)||[]).length,m.parts.length);assert(xml.includes('<components>'));assert(files['_rels/.rels']);
});
test('empty artwork is rejected',async()=>assert.rejects(()=>buildModel(raster(()=>[0,0,0,0]),settings),/Artwork kosong/));

test('clicker exports front-to-back when the parts are too wide side by side',async()=>{
  const m=await buildModel(word,{...settings,source:'text',size:120});
  const [cap,housing]=assertPlateLayout(exportModel(m,{},'3mf'),[m.cap,m.housing]);
  assert(cap.max[1]<housing.min[1]);
});

test('clicker rejects a two-part 3MF that cannot fit but can still export individual STLs',async()=>{
  const m=await buildModel(wordRaster('H'),{...settings,source:'text',shape:'square',size:120});
  assert(m.width<=256&&m.depth<=256,'assembled size alone does not detect this');
  assert.throws(()=>exportModel(m,{},'3mf'),/melebihi satu plate A1/);
  assert.equal(Object.keys(unzipSync(exportModel(m,{},'stl'))).filter(name=>name.endsWith('.stl')).length,2);
});

test('all eight Small puzzle caps fit beside the shared casing in 3MF',async()=>{
  const {buildPuzzle}=await import('../public/fidget-runtime/puzzle.mjs');
  const m=await buildPuzzle(Array.from({length:8},()=>wordRaster('H')),{...settings,source:'text',size:30});
  assertPlateLayout(exportModel(m,{},'3mf'),[m.housing,...m.modules.map(module=>module.cap)]);
});

test('puzzle presets keep 1–8 separate caps aligned to switches and reject an oversized 3MF',async()=>{
  const {buildPuzzle}=await import('../public/fidget-runtime/puzzle.mjs');
  for(const [count,size] of [[1,30],[4,35],[8,40]]){
    const m=await buildPuzzle(Array.from({length:count},()=>wordRaster('H')),{...settings,size});
    assert.equal(m.modules.length,count);assert.equal(m.switches.length,count);solid(m.housing,'puzzle base');
    m.modules.forEach((module,i)=>{
      solid(module.cap,`cap ${i}`);const b=bounds(module.cap),at=m.switches[i];
      assert(Math.abs((b.min[0]+b.max[0])/2-at.x)<.02);assert(Math.abs((b.min[1]+b.max[1])/2-at.y)<.02);
      assert(Math.abs(Math.max(...intersections(m.housing,at.x,at.y))-m.fit.floorThickness)<.02,'pocket retains a closed floor');
    });
    const stls=unzipSync(exportModel(m,{},'stl'));assert.equal(Object.keys(stls).filter(n=>n.endsWith('.stl')).length,count+1);
    if(count===8){
      assert(m.depth>256,'eight Large caps require a casing longer than the A1 plate');
      assert.throws(()=>exportModel(m,{},'3mf'),/melebihi satu plate A1/);
      continue;
    }
    assert(m.width<=256&&m.depth<=256);
    const xml=strFromU8(unzipSync(exportModel(m,{'key-0-cap':'#ff5500'},'3mf'))['3D/3dmodel.model']);
    assert.equal((xml.match(/<item /g)||[]).length,count+1);assert(xml.includes('#ff5500FF'));
    assert(!xml.includes('switch'));assert(!xml.includes('plate'));
  }
});

 test('artwork is flush with the cap for text, images and compact puzzle sizes',async()=>{
  for(const source of ['text','image']){
    const m=await buildModel(source==='text'?wordRaster('HI'):logo,{...settings,source,size:48});
    const top=m.fit.capBottom+m.fit.plateThickness;
    for(const part of m.parts.filter(p=>p.group==='cap'))assert(Math.abs(bounds(part).max[2]-top)<.001,part.id+' stays flush');
    assert(Math.abs(volume(m.cap)-m.parts.filter(p=>p.group==='cap').reduce((sum,p)=>sum+volume(p),0))<.02,'inlays partition the cap without overlapping volumes');
    if(source==='image')assert.equal(m.parts.find(p=>p.id==='cap').color,'#1428b4');
    else assert.equal(m.parts.find(p=>p.id==='cap').color,'#ffffff');
  }
  const {buildPuzzle}=await import('../public/fidget-runtime/puzzle.mjs');
  for(const size of [26,30,34]){
    const m=await buildPuzzle([wordRaster('H')],{...settings,source:'text',size,switchStructuralMargin:2,minimumSwitchFootprint:24});
    solid(m.housing,'compact housing');solid(m.cap,'compact cap');
    assert.equal(m.fit.switchOpening,14);assert(m.width<45);
    for(const part of m.parts.filter(p=>p.group==='cap'))assert(Math.abs(bounds(part).max[2]-(m.fit.capBottom+m.fit.plateThickness))<.001);
  }
});

test('JEREMY forms one straight compact row with every cap inside the shared casing',async()=>{
  const {buildPuzzle}=await import('../public/fidget-runtime/puzzle.mjs');
  const m=await buildPuzzle(Array.from('JEREMY',c=>wordRaster(c)),{...settings,source:'text',size:30});
  const width=26+2*(3+.25);
  assert.equal(m.switches.length,6);
  assert(Math.abs(m.width-width)<.02&&Math.abs(m.depth-(6*width-5*2))<.02);
  const shell=bounds(m.housing);
  m.modules.forEach((module,i)=>{
    const b=bounds(module.cap);assert.equal(m.switches[i].x,0);
    for(let axis=0;axis<2;axis++){assert(b.min[axis]>shell.min[axis]);assert(b.max[axis]<shell.max[axis]);}
    if(i)assert(b.max[1]<bounds(m.modules[i-1].cap).min[1],'caps do not overlap adjacent keys');
  });
  solid(m.housing,'single connected row');
});

test('sanitizer welds exact vertices and removes duplicate/degenerate faces; rejects invalid topology',async()=>{
  const {sanitizeMesh,validateMesh}=await import('../public/fidget-runtime/mesh-quality.mjs');
  const m=await buildModel(logo,settings),mesh=m.housing;
  const p=new Float32Array(mesh.positions.length+3);p.set(mesh.positions);p.set(mesh.positions.slice(0,3),mesh.positions.length);
  const ix=new Uint32Array(mesh.indices.length+6);ix.set(mesh.indices);ix.set(mesh.indices.slice(0,3),mesh.indices.length);ix.set([0,0,1],mesh.indices.length+3);
  for(let i=0;i<mesh.indices.length;i++)if(ix[i]===0){ix[i]=mesh.positions.length/3;break;}
  const cleaned=sanitizeMesh({positions:p,indices:ix});assert.equal(cleaned.indices.length,mesh.indices.length);assert(Math.abs(validateMesh(cleaned).volume-volume(mesh))<.001);
  assert.throws(()=>validateMesh({positions:mesh.positions,indices:mesh.indices.slice(3)}),/Mesh tidak valid/);
  const bad={positions:new Float32Array(mesh.positions),indices:mesh.indices};bad.positions[0]=NaN;
  assert.throws(()=>exportModel({...m,housing:bad},{},'stl'),/Mesh tidak valid/);
  assert.throws(()=>exportModel({...m,parts:[...m.parts,m.parts[0]]},{},'3mf'),/duplikat/);
  const reversed={positions:mesh.positions,indices:new Uint32Array(mesh.indices)};for(let i=0;i<reversed.indices.length;i+=3)[reversed.indices[i],reversed.indices[i+1]]=[reversed.indices[i+1],reversed.indices[i]];
  assert.throws(()=>validateMesh(reversed),/terbalik/);
});

test('exported STL and 3MF round-trip through the final mesh validator',async()=>{
  const {sanitizeMesh,validateMesh}=await import('../public/fidget-runtime/mesh-quality.mjs');
  const m=await buildModel(logo,settings);
  const stls=unzipSync(exportModel(m,{},'stl'));
  for(const name of ['cap','housing']){
    const file=stls[`${name}.stl`],d=new DataView(file.buffer,file.byteOffset,file.byteLength),n=d.getUint32(80,true),positions=[],indices=[];
    for(let i=0;i<n;i++){
      const offset=84+i*50,normal=[0,1,2].map(k=>d.getFloat32(offset+k*4,true));assert(Math.abs(Math.hypot(...normal)-1)<1e-5);
      for(let j=0;j<9;j++)positions.push(d.getFloat32(offset+12+j*4,true));indices.push(i*3,i*3+1,i*3+2);
    }
    const clean=sanitizeMesh({positions:new Float32Array(positions),indices:new Uint32Array(indices)});
    assert(Math.abs(validateMesh(clean).volume-volume(m[name]))<.001);
  }
  const xml=strFromU8(unzipSync(exportModel(m,{},'3mf'))['3D/3dmodel.model']);let count=0;
  for(const match of xml.matchAll(/<mesh>(.*?)<\/mesh>/gs)){
    const positions=Array.from(match[1].matchAll(/<vertex x="([^"]+)" y="([^"]+)" z="([^"]+)"/g)).flatMap(m=>m.slice(1).map(Number));
    const indices=Array.from(match[1].matchAll(/<triangle v1="(\d+)" v2="(\d+)" v3="(\d+)"/g)).flatMap(m=>m.slice(1).map(Number));
    validateMesh({positions:new Float32Array(positions),indices:new Uint32Array(indices)});count++;
  }
  assert.equal(count,m.parts.length);
});

test('bubbly puzzle fuses exterior lobes without changing caps, switch pockets or alignment',async()=>{
  const {buildPuzzle}=await import('../public/fidget-runtime/puzzle.mjs');
  const rasters=[wordRaster('H'),wordRaster('I')],options={...settings,source:'text',size:26};
  const smooth=await buildPuzzle(rasters,{...options,bodyStyle:'smooth'}),bubbly=await buildPuzzle(rasters,{...options,bodyStyle:'bubbly'});
  assert.deepEqual(bubbly.cap,smooth.cap);assert.deepEqual(bubbly.switches,smooth.switches);
  assert(volume(bubbly.housing)>volume(smooth.housing));assert(bubbly.width>smooth.width);
  solid(bubbly.housing,'bubbly connected housing');
  for(const at of bubbly.switches)assert.deepEqual(intersections(bubbly.housing,at.x,at.y).sort((a,b)=>a-b),intersections(smooth.housing,at.x,at.y).sort((a,b)=>a-b));
  for(const format of ['stl','3mf'])assert(exportModel(bubbly,{},format).length>0);
});

test('puzzle casing style applies per letter and thinner bezel retains the switch and one connected base',async()=>{
  const {buildPuzzle}=await import('../public/fidget-runtime/puzzle.mjs');
  const rasters=[wordRaster('H'),wordRaster('I')],options={...settings,source:'text',size:30};
  const smooth=await buildPuzzle(rasters,{...options,bodyStyles:['smooth','smooth']});
  const mixed=await buildPuzzle(rasters,{...options,bodyStyles:['bubbly','smooth']});
  assert.equal(mixed.fit.shellBorder,3);assert.equal(mixed.fit.wallThickness,1.8);
  assert(Math.abs(smooth.width-(26+2*(3+.25)))<.02);assert.deepEqual(mixed.cap,smooth.cap);assert.deepEqual(mixed.switches,smooth.switches);
  solid(mixed.housing,'mixed casing');
  const a=mixed.switches[0],b=mixed.switches[1];
  assert(intersections(mixed.housing,smooth.width/2+.3,a.y+(smooth.width/2-7)).length>0);
  assert.equal(intersections(mixed.housing,smooth.width/2+.3,b.y+(smooth.width/2-7)).length,0,'smooth module has no bubbles');
  for(const format of ['stl','3mf'])assert(exportModel(mixed,{},format).length>0);
});

test('keyboard profile has a narrower top and configurable shoulders without changing shell or stem',async()=>{
  const options={...settings,source:'text',shape:'square',size:26,compactModule:true,shellBorder:3};
  const a=await buildModel(wordRaster('H'),options),b=await buildModel(wordRaster('H'),{...options,capProfile:{topHeight:4.8,sideTaper:1.1,topEdgeRadius:.5,bottomEdgeRadius:.3}});
  assert.deepEqual(a.housing,b.housing);assert.deepEqual(a.fit.stemSocket,b.fit.stemSocket);assert.equal(a.fit.capBottom,b.fit.capBottom);
  const widths=(m,z)=>{const p=m.cap.positions,x=[];for(let i=0;i<p.length;i+=3)if(Math.abs(p[i+2]-z)<.005)x.push(p[i]);return Math.max(...x)-Math.min(...x);};
  const topZ=a.fit.capBottom+a.fit.plateThickness;
  assert(widths(a,topZ)<widths(a,bounds(a.cap).min[2])-.8,'lower skirt is broader than the top face');
  assert.equal(b.fit.plateThickness,4.8);solid(a.cap,'canopy');solid(b.cap,'custom canopy');
  assert(Math.abs(bounds(a.cap).max[2]-topZ)<.001);
  for(const format of ['stl','3mf'])assert(exportModel(b,{},format).length>0);
});

test('keyboard cap has a hollow body enclosing the female socket rather than an exposed post',async()=>{
  const {buildPuzzle}=await import('../public/fidget-runtime/puzzle.mjs');
  const m=await buildPuzzle([wordRaster('H')],{...settings,source:'text',size:26});
  const b=bounds(m.cap),socketEntrance=13.15-2;
  assert(b.max[2]-b.min[2]>6,'recognizable full-height keycap body');
  assert(b.min[2]<socketEntrance,'socket entrance is inside the body envelope');
  const hollow=intersections(m.cap,3.5,0);
  assert(Math.min(...hollow)>b.max[2]-2.1,'underside is hollow outside socket boss');
  assert(Math.min(...intersections(m.cap,0,0))>socketEntrance+2.5,'female cross is open from below');
  assert.equal(m.switches[0].x,0);assert.equal(m.switches[0].y,0);
  solid(m.cap,'hollow keycap');
  for(const format of ['stl','3mf'])assert(exportModel(m,{},format).length>0);
});


test('keycap skirt clears the reference switch housing and lower socket throughout travel',async()=>{
  const Module=(await import('../public/fidget-runtime/manifold.js')).default;
  const lib=await Module();lib.setup();const M=lib.Manifold;
  for(const size of [18,22,26]){
    const m=await buildModel(wordRaster('R'),{...settings,source:'text',compactModule:true,size,shellBorder:3});
    const mesh=x=>new M(new lib.Mesh({numProp:3,vertProperties:x.positions,triVerts:x.indices}));
    const cap=mesh(m.cap),shell=mesh(m.housing);
    // Isolate skirt from the central female mount: this check targets clearance
    // around the switch body/flange, not the actuator's internal mechanism.
    const skirt=cap.subtract(M.cylinder(40,3.5,3.5,48));
    const physical=M.union([
      M.cube([13.8,13.8,5.4],true).translate([0,0,5.8]),
      M.cube([15.6,15.6,1.1],true).translate([0,0,8.5]),
      M.cube([10,10,1.7],true).translate([0,0,9.4]),
    ]);
    for(let travel=0;travel<=4;travel+=.5){
      assert(cap.translate([0,0,-travel]).intersect(shell).volume()<.01,'cap clears socket and shell');
      assert(skirt.translate([0,0,-travel]).intersect(physical).volume()<.01,'skirt clears physical switch housing');
    }
  }
});

test('point-touching artwork surfaces retain manifold vertex fans through sanitation and export',async()=>{
  const {finalMesh,sanitizeMesh,validateMesh}=await import('../public/fidget-runtime/mesh-quality.mjs');
  const Module=(await import('../public/fidget-runtime/manifold.js')).default;
  const lib=await Module();lib.setup();const M=lib.Manifold;
  // Reproduces the upload failure: the kernel has a valid solid, but global
  // position welding used to pinch two closed vertex fans into one vertex.
  const shape=M.cube([1,1,1]).add(M.cube([1,1,1]).translate([1,1,1]));
  assert.equal(shape.status(),'NoError');
  const cap=finalMesh(shape),report=validateMesh(cap);
  assert.equal(report.components,2);assert(Math.abs(report.volume-2)<1e-7);
  assert.deepEqual(sanitizeMesh(cap),cap,'repair remains stable after another export sanitation');
  assert.equal(new Set(Array.from({length:cap.positions.length/3},(_,i)=>Array.from(cap.positions.slice(i*3,i*3+3)).join(','))).size,cap.positions.length/3-1,'shared position keeps separate vertex identities');
  const housing=finalMesh(M.cube([2,2,1]).translate([0,0,-2]));
  const model={cap,housing,parts:[{...cap,id:'cap',group:'cap',color:'#3366ff'},{...housing,id:'housing',group:'housing',color:'#ffffff'}]};
  for(const format of ['stl','3mf'])assert(exportModel(model,{},format).length>0);
  const stl=unzipSync(exportModel(model,{},'stl'))['cap.stl'];
  const view=new DataView(stl.buffer,stl.byteOffset,stl.byteLength),vertices=[],triangles=[];
  for(let i=0;i<view.getUint32(80,true);i++){
    for(let j=0;j<9;j++)vertices.push(view.getFloat32(84+i*50+12+j*4,true));
    triangles.push(i*3,i*3+1,i*3+2);
  }
  const roundtrip=sanitizeMesh({positions:new Float32Array(vertices),indices:new Uint32Array(triangles)});
  assert.equal(validateMesh(roundtrip).components,2,'STL triangle soup restores separate manifold fans');
  assert.throws(()=>validateMesh({...cap,indices:cap.indices.slice(3)}),/Mesh tidak valid/,'open surfaces are still rejected');
  assert.throws(()=>finalMesh(M.cube([1,1,1]).add(M.cube([1,1,1]).translate([1,1,0]))),/Mesh tidak valid/,'ambiguous shared edges are not silently repaired');
});

test('anti-aliased multi-color image with extra colorCount exports watertight 3MF', async () => {
  const { validateModel } = await import('../public/fidget-runtime/mesh-quality.mjs');
  const antiAliased = raster((x, y) => {
    if (x < 6 || x >= 114 || y < 6 || y >= 64) return [0, 0, 0, 0];
    const dx = x - 60, dy = y - 35, dist = Math.hypot(dx, dy);
    if (Math.abs(dist - 20) < 1.1) return [210, 120, 120, 255];
    if (dist < 20) {
      const diag = Math.abs((x - 60) - (y - 35));
      if (diag < 1.2) return [120, 90, 90, 255];
      return (x < 60) === (y < 35) ? [30, 30, 30, 255] : [250, 250, 250, 255];
    }
    return [180, 30, 30, 255];
  });
  const m = await buildModel(antiAliased, {
    ...settings,
    source: 'image',
    strip: true,
    colorCount: 4,
    shape: 'square',
    size: 62,
  });
  validateModel(m);
  solid(m.cap, 'antialiased cap');
  solid(m.housing, 'antialiased housing');
  assert(exportModel(m, {}, '3mf').length > 0);
});
