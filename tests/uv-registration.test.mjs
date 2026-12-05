import assert from "node:assert/strict";
import { test } from "node:test";
import { removeUvWhiteBackground, uvPlacement, uvRegistration } from "../lib/fidget/uv-registration.mjs";

test("UV registration contains the physical dimensions and print density", () => {
  assert.deepEqual(uvRegistration(45, 50, 7), {
    baseWidthMm:45, baseHeightMm:50, printAreaWidthMm:41, printAreaHeightMm:36,
    offsetXMm:0, offsetYMm:0, scale:1, rotationDeg:0, dpi:300,
  });
});

test("UV placement uses the center origin, positive Y up, and clockwise rotation", () => {
  const model=uvRegistration(44,44);
  const placement=uvPlacement({...model,offsetXMm:3,offsetYMm:4,scale:.5,rotationDeg:90},400,200);
  assert.deepEqual(placement,{x:25,y:18,width:20,height:10,angle:Math.PI/2,fits:true,dpi:25.4/.05});
  assert.equal(uvPlacement({...model,rotationDeg:45},400,400).fits,false);
  assert.equal(uvPlacement({...model,offsetXMm:1},400,400).fits,false);
});

test("UV background removal preserves white details enclosed by a colored border", () => {
  const data=new Uint8ClampedArray(5*5*4);
  for(let y=0;y<5;y++)for(let x=0;x<5;x++){
    const edge=x===0||x===4||y===0||y===4;
    const white=edge||x===2&&y===2;
    data.set(white?[255,255,255,255]:[20,60,100,255],(y*5+x)*4);
  }
  removeUvWhiteBackground({data,width:5,height:5});
  assert.equal(data[3],0);
  assert.equal(data[(1*5+1)*4+3],255);
  assert.equal(data[(2*5+2)*4+3],255);
});
