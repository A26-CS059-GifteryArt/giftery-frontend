import { validateMesh, validateModel } from './mesh-quality.mjs';
import { zipSync, strToU8 } from './zip.js';

export function stl(mesh) {
  validateMesh(mesh);
  const { positions: p, indices: ix } = mesh;
  const out = new ArrayBuffer(84 + ix.length / 3 * 50), d = new DataView(out);
  new Uint8Array(out).set(new TextEncoder().encode('GifteryArt Fidget Clicker - millimeters'));
  d.setUint32(80, ix.length / 3, true);
  for (let i = 0; i < ix.length; i += 3) {
    const a = Array.from(p.slice(ix[i]*3, ix[i]*3+3));
    const b = Array.from(p.slice(ix[i+1]*3, ix[i+1]*3+3));
    const c = Array.from(p.slice(ix[i+2]*3, ix[i+2]*3+3));
    const u = b.map((v,k)=>v-a[k]), v = c.map((n,k)=>n-a[k]);
    const n = [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]];
    const len = Math.hypot(...n) || 1;
    [...n.map(v=>v/len), ...a, ...b, ...c].forEach((v,k)=>d.setFloat32(84+i/3*50+k*4,v,true));
  }
  return new Uint8Array(out);
}
const xml = (s) => String(s).replace(/[<>&"']/g, c => ({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[c]));
const minZ = (mesh) => { let min = Infinity; for(let i=2;i<mesh.positions.length;i+=3) min=Math.min(min,mesh.positions[i]); return min; };
export function exportModel(model, colors, format) {
  validateModel(model);
  if (format === 'stl' && model.modules) return zipSync({
    ...Object.fromEntries(model.modules.map((m,i)=>[`cap-${i+1}.stl`,stl(m.cap)])),
    'housing.stl':stl(model.housing),
    'README.txt':strToU8('GifteryArt Puzzle | Satuan mm. Cap terpisah dan satu casing bersama. Referensi switch dan plate tidak diekspor. Periksa orientasi, support, dan toleransi di slicer sebelum mencetak.'),
  });
  if (format === 'stl') return zipSync({
    'cap.stl': stl(model.cap), 'housing.stl': stl(model.housing),
    'README.txt': strToU8('GifteryArt | Satuan mm. Cap dan housing adalah dua bagian terpisah. Gunakan switch MX. Impor keduanya ke slicer, orientasikan dan atur support sesuai kebutuhan. STL tidak menyimpan warna; gunakan 3MF untuk bagian artwork berwarna. Lakukan uji cetak untuk toleransi switch dan stem.\n'),
  });
  const materials = model.parts.map(p => `<base name="${xml(p.id)}" displaycolor="${xml(colors[p.id] || p.color)}FF"/>`).join('');
  const objects = model.parts.map((p, index) => {
    const vertices = []; for(let i=0;i<p.positions.length;i+=3) vertices.push(`<vertex x="${p.positions[i]}" y="${p.positions[i+1]}" z="${p.positions[i+2]}"/>`);
    const triangles = []; for(let i=0;i<p.indices.length;i+=3) triangles.push(`<triangle v1="${p.indices[i]}" v2="${p.indices[i+1]}" v3="${p.indices[i+2]}"/>`);
    return `<object id="${index+2}" type="model" name="${xml(p.id)}" pid="1" pindex="${index}"><mesh><vertices>${vertices.join('')}</vertices><triangles>${triangles.join('')}</triangles></mesh></object>`;
  }).join('');
  const groups=model.modules || [{cap:model.cap,partIds:model.parts.filter(p=>p.group==='cap').map(p=>p.id)}];
  const capID=model.parts.length+2;
  const caps=groups.map((group,index)=>`<object id="${capID+index}" type="model" name="Cap ${index+1}"><components>${model.parts.map((p,i)=>group.partIds.includes(p.id)?`<component objectid="${i+2}"/>`:'').join('')}</components></object>`).join('');
  const housingID=model.parts.findIndex(p=>p.group==='housing')+2;
  let build;
  if(model.modules){
    let x=4,y=4,rowHeight=0;
    build=[{id:housingID,mesh:model.housing},...groups.map((g,i)=>({id:capID+i,mesh:g.cap}))].map(({id,mesh})=>{
      const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
      for(let i=0;i<mesh.positions.length;i++) {const axis=i%3;min[axis]=Math.min(min[axis],mesh.positions[i]);max[axis]=Math.max(max[axis],mesh.positions[i]);}
      const w=max[0]-min[0],h=max[1]-min[1];
      if(x+w>252){x=4;y+=rowHeight+4;rowHeight=0;}
      if(y+h>252||w>248)throw new Error('Bagian cetak melebihi satu plate A1. Gunakan ukuran lebih kecil atau unduh STL untuk beberapa plate.');
      const item=`<item objectid="${id}" transform="1 0 0 0 1 0 0 0 1 ${x-min[0]} ${y-min[1]} ${-min[2]}"/>`;
      x+=w+4;rowHeight=Math.max(rowHeight,h);return item;
    }).join('');
  }else build=`<item objectid="${capID}" transform="1 0 0 0 1 0 0 0 1 0 0 ${-minZ(model.cap)}"/><item objectid="${housingID}" transform="1 0 0 0 1 0 0 0 1 ${model.width+8} 0 ${-minZ(model.housing)}"/>`;
  const content = `<?xml version="1.0" encoding="UTF-8"?><model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><metadata name="Title">GifteryArt ${model.modules?'Puzzle Keycap':'Fidget Clicker'}</metadata><resources><basematerials id="1">${materials}</basematerials>${objects}${caps}</resources><build>${build}</build></model>`;
  return zipSync({
    '[Content_Types].xml': strToU8('<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>'),
    '_rels/.rels': strToU8('<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>'),
    '3D/3dmodel.model': strToU8(content),
  });
}
