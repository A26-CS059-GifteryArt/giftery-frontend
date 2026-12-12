import { sanitizeMesh, validateMesh, validateModel } from './mesh-quality.mjs';
import { layoutOnA1 } from './plate.mjs';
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
export function exportModel(model, colors, format, singleSolid = false) {
  if (singleSolid) {
    if (format !== '3mf' || model.parts.length !== 1) throw new Error('Ekspor dasar 3MF memerlukan satu bagian.');
    const part = { ...model.parts[0], ...sanitizeMesh(model.parts[0]) };
    validateMesh(part);
    model = { ...model, parts: [part], housing: part };
  } else validateModel(model);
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
  const groups=singleSolid ? [] : model.modules || [{cap:model.cap,partIds:model.parts.filter(p=>p.group==='cap').map(p=>p.id)}];
  const capID=model.parts.length+2;
  const caps=groups.map((group,index)=>`<object id="${capID+index}" type="model" name="Cap ${index+1}"><components>${model.parts.map((p,i)=>group.partIds.includes(p.id)?`<component objectid="${i+2}"/>`:'').join('')}</components></object>`).join('');
  const housingID=model.parts.findIndex(p=>p.group==='housing')+2;
  const items=groups.map((g,i)=>({id:capID+i,mesh:g.cap}));
  const housing={id:housingID,mesh:model.housing};
  if(model.modules)items.unshift(housing);else items.push(housing);
  const offsets=layoutOnA1(items.map(item=>item.mesh));
  if(!offsets)throw new Error('Bagian cetak melebihi satu plate A1. Gunakan ukuran lebih kecil atau unduh STL untuk beberapa plate.');
  const build=items.map(({id},i)=>`<item objectid="${id}" transform="1 0 0 0 1 0 0 0 1 ${offsets[i].join(' ')}"/>`).join('');
  const title=singleSolid?'Gantungan Kunci UV':model.modules?'Puzzle Keycap':'Fidget Clicker';
  const content = `<?xml version="1.0" encoding="UTF-8"?><model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><metadata name="Title">GifteryArt ${title}</metadata><resources><basematerials id="1">${materials}</basematerials>${objects}${caps}</resources><build>${build}</build></model>`;
  return zipSync({
    '[Content_Types].xml': strToU8('<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>'),
    '_rels/.rels': strToU8('<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>'),
    '3D/3dmodel.model': strToU8(content),
  });
}
