import Module from './manifold.js';
import { finalMesh } from './mesh-quality.mjs';
import { buildModel } from './geometry.mjs';

const move = (mesh,x,y) => {
  const positions=new Float32Array(mesh.positions);
  for(let i=0;i<positions.length;i+=3){positions[i]+=x;positions[i+1]+=y;}
  return {...mesh,positions};
};
export async function buildPuzzle(rasters,settings) {
  if(!Array.isArray(rasters)||rasters.length<1||rasters.length>8)throw new Error('Pilih 1–8 tombol.');
  if(settings.bodyStyle && !['smooth','bubbly'].includes(settings.bodyStyle))throw new Error('Bentuk casing tidak valid.');
  if(settings.bodyStyles && (!Array.isArray(settings.bodyStyles)||settings.bodyStyles.length>8||settings.bodyStyles.some(s=>!['smooth','bubbly'].includes(s))))throw new Error('Bentuk casing per huruf tidak valid.');
  const models=[];
  // The MX switch envelope stays fixed. Only the cap and outer casing scale;
  // 26 mm is the smallest compact body that still protects the switch seat.
  for(const raster of rasters) models.push(await buildModel(raster,{...settings,size:Math.min(36,Math.max(26,settings.size-4)),compactModule:true,shellBorder:3,shape:'square',hang:false}));
  const lib=await Module();lib.setup();
  const solid=mesh=>new lib.Manifold(new lib.Mesh({numProp:3,vertProperties:mesh.positions,triVerts:mesh.indices}));
  const serialize=finalMesh;
  const pitch=Math.max(...models.map(m=>Math.max(m.width,m.depth)))-2;

  const parts=[],caps=[],shells=[],switches=[],modules=[];
  const palette=['#548eea','#ad8ce8','#efa4b8','#6ac5b1','#f1cb76','#548eea','#ad8ce8','#efa4b8'];
  for(let i=0;i<models.length;i++){
    const x=0,y=((models.length-1)/2-i)*pitch;
    const model=models[i],partIds=[];
    for(const part of model.parts.filter(p=>p.group==='cap')){
      const id=`key-${i}-${part.id}`;partIds.push(id);
      parts.push({...move(part,x,y),id,color:part.id==='cap'?palette[i]:'#ffffff'});
    }
    const cap=move(model.cap,x,y);caps.push(solid(cap));shells.push(solid(move(model.housing,x,y)));
    if((settings.bodyStyles?.[i]||settings.bodyStyle)==='bubbly'){
      // Add soft lobes outside the existing wall; never cut into the well or
      // switch pocket. Fuse them into the printable casing, not a viewer overlay.
      const half=model.width/2,span=half-7,height=model.fit.housingHeight;
      const lobe=lib.Manifold.cylinder(height-.8,1.7,1.7,32)
        .add(lib.Manifold.cylinder(.5,1.7,1.2,32).translate([0,0,height-.8]));
      const count=Math.max(3,Math.round(span*2/3.5)+1);
      for(let j=0;j<count;j++){
        const along=-span+j*2*span/(count-1);
        for(const side of [-1,1])shells.push(lobe.translate([x+side*(half-.8),y+along,0]));
        if(i===0)shells.push(lobe.translate([x+along,y+half-.8,0]));
        if(i===models.length-1)shells.push(lobe.translate([x+along,y-half+.8,0]));
      }
    }
    modules.push({cap,partIds});switches.push({x,y,z:0});
  }
  // Adjacent outer walls overlap by 2 mm, forming one continuous lower body.
  const housingSolid=lib.Manifold.union(shells),capSolid=lib.Manifold.union(caps);
  if(housingSolid.status()!=='NoError'||housingSolid.decompose().length!==1)throw new Error('Housing gagal tersambung. Coba ukuran lain.');
  if(capSolid.intersect(housingSolid).volume()>0.01 || Math.abs(capSolid.volume()-caps.reduce((sum,c)=>sum+c.volume(),0))>0.01)throw new Error('Bagian puzzle saling bertabrakan.');
  const housing=serialize(housingSolid),bounds=housingSolid.boundingBox();
  parts.push({...housing,id:'housing',group:'housing',color:'#d4e4df'});
  return {...models[0],parts,cap:serialize(capSolid),housing,modules,switches,
    width:bounds.max[0]-bounds.min[0],depth:bounds.max[1]-bounds.min[1],
    warnings:['Uji cetak diperlukan untuk memeriksa kecocokan switch dan stem.']};
}
