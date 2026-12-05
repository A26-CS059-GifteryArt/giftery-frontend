// One shared profile for all cap outlines; values are millimeters.
export const defaultCapProfile=Object.freeze({topHeight:4,sideTaper:.85,topEdgeRadius:.7,bottomEdgeRadius:.25});
export function canopy(plate,M,options={}){
  const p={...defaultCapProfile,...options};
  for(const [key,value] of Object.entries(p))if(!Number.isFinite(value)||value<0)throw new Error(`Profil cap tidak valid: ${key}`);
  if(p.topHeight<2.6||p.topHeight>16||p.sideTaper>9||p.topEdgeRadius>1||p.bottomEdgeRadius>.6||p.topEdgeRadius+p.bottomEdgeRadius>=p.topHeight)throw new Error('Profil cap di luar batas.');
  const bounds=plate.bounds(),w=bounds.max[0]-bounds.min[0],h=bounds.max[1]-bounds.min[1];
  const scale=inset=>[1-2*inset/w,1-2*inset/h];
  const rings=[];
  const add=(z,inset)=>{if(!rings.length||z>rings.at(-1).z+1e-8)rings.push({z,scale:scale(inset)});};
  if(p.bottomEdgeRadius>0)for(let i=0;i<=6;i++){const t=i*Math.PI/12;add(p.bottomEdgeRadius*(1-Math.cos(t)),p.bottomEdgeRadius*(1-Math.sin(t)));}
  else add(0,0);
  add(p.topHeight-p.topEdgeRadius,p.sideTaper);
  if(p.topEdgeRadius>0)for(let i=1;i<=6;i++){const t=i*Math.PI/12;add(p.topHeight-p.topEdgeRadius+p.topEdgeRadius*Math.sin(t),p.sideTaper+p.topEdgeRadius*(1-Math.cos(t)));}
  const bands=[];
  for(let i=1;i<rings.length;i++){
    const a=rings[i-1],b=rings[i];
    bands.push(plate.scale(a.scale).extrude(b.z-a.z,0,0,b.scale.map((v,k)=>v/a.scale[k])).translate([0,0,a.z]));
  }
  // Concave valleys must never expand outside the original nesting footprint.
  return {solid:M.union(bands).intersect(plate.extrude(p.topHeight)),top:plate.scale(rings.at(-1).scale).intersect(plate),profile:p};
}
