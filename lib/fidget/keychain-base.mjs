import { ExtrudeGeometry, Path, Shape } from "three";

export function keychainBase() {
  const width=45,height=50,top=3;
  const x=-width/2,y=-height/2,r=3;
  const shape=new Shape().moveTo(x+r,y).lineTo(-x-r,y).quadraticCurveTo(-x,y,-x,y+r)
    .lineTo(-x,-y-r).quadraticCurveTo(-x,-y,-x-r,-y).lineTo(x+r,-y)
    .quadraticCurveTo(x,-y,x,-y-r).lineTo(x,y+r).quadraticCurveTo(x,y,x+r,y);
  shape.holes.push(new Path().absarc(0,21,2,0,Math.PI*2,true));
  const geometry=new ExtrudeGeometry(shape,{depth:top,bevelEnabled:false,curveSegments:24});
  const positions=new Float32Array(geometry.getAttribute("position").array);
  geometry.dispose();
  const part={id:"base",group:/** @type {const} */("housing"),color:"#f4e7ce",positions,indices:Uint32Array.from({length:positions.length/3},(_,i)=>i)};
  return {model:{width,depth:height,parts:[part]},sheet:{partId:part.id,x:0,y:0,width,height,top}};
}
