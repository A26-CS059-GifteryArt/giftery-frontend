// Final manufacturing meshes, independent of Three.js and rendering materials.
const fail=reason=>{throw new Error(`Mesh tidak valid: ${reason}. Ekspor dihentikan.`);};
export function validateMesh(mesh) {
  const p=mesh.positions,ix=mesh.indices;
  if(!p||!ix||p.length%3||ix.length%3||ix.length<12)fail('mesh kosong atau format segitiga');
  if(!Array.from(p).every(Number.isFinite))fail('koordinat non-finite');
  const edges=new Map(),faces=new Set(),adj=new Map(),vertexFaces=new Map();let volume=0;
  // Separate manifold fans may share a position (e.g. image islands touching
  // at one point). Their vertex identities must remain distinct.
  for(let i=0;i<ix.length;i+=3){
    const ids=[ix[i],ix[i+1],ix[i+2]];
    if(ids.some(n=>!Number.isInteger(n)||n<0||n>=p.length/3))fail('indeks vertex');
    const [a,b,c]=ids.map(n=>n*3);
    const u=[p[b]-p[a],p[b+1]-p[a+1],p[b+2]-p[a+2]],v=[p[c]-p[a],p[c+1]-p[a+1],p[c+2]-p[a+2]];
    const normal=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
    if(Math.hypot(...normal)<=1e-12)fail('segitiga tanpa luas');
    const face=ids.map(id=>`${p[id*3]},${p[id*3+1]},${p[id*3+2]}`).sort().join(';');if(faces.has(face))fail('face duplikat');faces.add(face);
    const signed=(p[a]*normal[0]+p[a+1]*normal[1]+p[a+2]*normal[2])/6;volume+=signed;
    adj.set(i/3,{neighbors:[],volume:signed});
    for(const id of ids){const incident=vertexFaces.get(id)||new Set();incident.add(i/3);vertexFaces.set(id,incident);}
    for(let k=0;k<3;k++){
      const a=ids[k],b=ids[(k+1)%3],key=a<b?`${a},${b}`:`${b},${a}`;
      const edge=edges.get(key)||[];edge.push({face:i/3,direction:a<b?1:-1});edges.set(key,edge);
    }
  }
  for(const edge of edges.values()){
    if(edge.length!==2||edge[0].direction+edge[1].direction!==0)fail('permukaan terbuka / non-manifold / winding');
    adj.get(edge[0].face).neighbors.push(edge[1].face);adj.get(edge[1].face).neighbors.push(edge[0].face);
  }
  for(const incident of vertexFaces.values()){
    const seen=new Set(),queue=[incident.values().next().value];
    while(queue.length){const id=queue.pop();if(seen.has(id))continue;seen.add(id);for(const next of adj.get(id).neighbors)if(incident.has(next))queue.push(next);}
    if(seen.size!==incident.size)fail('vertex non-manifold');
  }
  let components=0;const seen=new Set();
  for(const start of adj.keys()){
    if(seen.has(start))continue;components++;let signed=0;const queue=[start];
    while(queue.length){const id=queue.pop();if(seen.has(id))continue;seen.add(id);const f=adj.get(id);signed+=f.volume;queue.push(...f.neighbors);}
    // These products contain open pockets, not sealed interior cavities.
    if(signed<=1e-8)fail('shell terbalik, internal, atau tanpa volume');
  }
  return {volume,components,triangles:ix.length/3};
}
export function sanitizeMesh(mesh){
  const p=mesh.positions,ix=mesh.indices;
  if(!p||p.length%3||!ix||ix.length%3)fail('format mesh');
  const vertices=[],remap=[],lookup=new Map();
  for(let i=0;i<p.length;i+=3){
    const point=[p[i],p[i+1],p[i+2]];if(!point.every(Number.isFinite))fail('koordinat non-finite');
    // Exact positions only: never weld across a printable clearance or color gap.
    const key=point.join(',');let id=lookup.get(key);
    if(id===undefined){id=vertices.length/3;lookup.set(key,id);vertices.push(...point);}remap.push(id);
  }
  const triangles=[],faces=new Set();
  for(let i=0;i<ix.length;i+=3){
    const original=[ix[i],ix[i+1],ix[i+2]];if(original.some(n=>!Number.isInteger(n)||n<0||n>=remap.length))fail('indeks vertex');
    const ids=original.map(n=>remap[n]);if(new Set(ids).size<3)continue;
    const [a,b,c]=ids.map(n=>n*3),u=[0,1,2].map(k=>vertices[b+k]-vertices[a+k]),v=[0,1,2].map(k=>vertices[c+k]-vertices[a+k]);
    if(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])<=1e-12)continue;
    const start=ids.indexOf(Math.min(...ids));const key=[ids[start],ids[(start+1)%3],ids[(start+2)%3]].join(',');
    if(faces.has(key))continue;faces.add(key);triangles.push(...ids);
  }
  const used=new Map(),positions=[],indices=triangles.map(id=>{if(!used.has(id)){used.set(id,positions.length/3);positions.push(...vertices.slice(id*3,id*3+3));}return used.get(id);});
  // Exact welding can join otherwise separate closed surfaces at a single
  // point. Split disconnected face fans again; never move artwork coordinates
  // or close holes. Shared-edge/non-manifold defects still fail validation.
  const incident=new Map(),edges=new Map();
  for(let f=0;f<indices.length;f+=3){
    for(let k=0;k<3;k++){
      const a=indices[f+k],b=indices[f+(k+1)%3];
      if(!incident.has(a))incident.set(a,new Set());incident.get(a).add(f);
      const key=a<b?`${a},${b}`:`${b},${a}`;
      if(!edges.has(key))edges.set(key,[]);edges.get(key).push(f);
    }
  }
  const neighbors=new Map();
  for(const [key,faces] of edges){
    if(faces.length!==2)fail('permukaan terbuka / non-manifold / winding');
    for(const vertex of key.split(',').map(Number)){
      if(!neighbors.has(vertex))neighbors.set(vertex,new Map());
      const links=neighbors.get(vertex);
      for(const [a,b] of [faces,[faces[1],faces[0]]]){
        if(!links.has(a))links.set(a,[]);links.get(a).push(b);
      }
    }
  }
  for(const [vertex,faces] of incident){
    const seen=new Set();let first=true;
    for(const start of faces){
      if(seen.has(start))continue;
      const fan=[],queue=[start];
      while(queue.length){const f=queue.pop();if(seen.has(f))continue;seen.add(f);fan.push(f);queue.push(...neighbors.get(vertex)?.get(f)||[]);}
      if(first){first=false;continue;}
      const replacement=positions.length/3;positions.push(...positions.slice(vertex*3,vertex*3+3));
      for(const f of fan)for(let k=0;k<3;k++)if(indices[f+k]===vertex)indices[f+k]=replacement;
    }
  }
  const result={positions:new Float32Array(positions),indices:new Uint32Array(indices)};
  validateMesh(result);return result;
}
export function finalMesh(solid){
  if(solid.status()!=='NoError'||solid.isEmpty()||solid.volume()<=0)fail('hasil CSG');
  // Geometric error bound starts at 0.00001 mm; fall back up to 0.001 mm
  // (still far below FDM tolerances) so Manifold collapses degenerate Float32
  // slivers internally while preserving watertightness.
  let lastError;
  for(const tolerance of [0.00001,0.0002,0.001]){
    const clean=solid.simplify(tolerance);
    try{
      if(clean.status()!=='NoError'||clean.isEmpty())fail('simplification CSG');
      const mesh=clean.getMesh(),positions=new Float32Array(mesh.numVert*3);
      for(let i=0;i<mesh.numVert;i++)positions.set(mesh.vertProperties.subarray(i*mesh.numProp,i*mesh.numProp+3),i*3);
      return sanitizeMesh({positions,indices:new Uint32Array(mesh.triVerts)});
    }catch(error){
      lastError=error;
    }finally{
      clean.delete();
    }
  }
  throw lastError;
}
export function validateModel(model){
  const cap=validateMesh(model.cap),housing=validateMesh(model.housing),ids=new Set();let capVolume=0,housingVolume=0;
  for(const part of model.parts){
    if(ids.has(part.id))fail('bagian duplikat');ids.add(part.id);
    const report=validateMesh(part);
    if(part.group==='cap')capVolume+=report.volume;else if(part.group==='housing')housingVolume+=report.volume;else fail('grup bagian');
  }
  if(Math.abs(capVolume-cap.volume)>Math.max(.02,cap.volume*1e-6)||Math.abs(housingVolume-housing.volume)>Math.max(.02,housing.volume*1e-6))fail('partisi warna tidak sesuai solid final');
  for(const item of model.modules||[])validateMesh(item.cap);
}
