"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Model, ViewSettings } from "@/lib/fidget/types";

export type SceneHandle = { reset: () => void; zoom: (amount: number) => void; png: () => Promise<Blob | null> };
type SceneModel = Pick<Model, "parts" | "width" | "depth" | "modules"> & Partial<Pick<Model, "switches" | "switchX" | "switchY" | "switchZ">>;
type Surface = { canvas: HTMLCanvasElement; partId: string; x: number; y: number; width: number; height: number; top: number };
type Props = { model: SceneModel | null; colors: Record<string, string>; view: ViewSettings; onPick: (id: string) => void; surface?: Surface; closeup?: boolean };
type Runtime = { renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera; controls: OrbitControls; product: THREE.Group; grid: THREE.Mesh; plateBody: THREE.Mesh; reference: THREE.Group; switchTemplate: THREE.Group; render: () => void; reset: () => void; size: number; framed: boolean; angle: ViewSettings["angle"]; closeup: boolean };

function dispose(group: THREE.Object3D) {
  group.traverse(o => { if ((o instanceof THREE.Mesh || o instanceof THREE.LineSegments)) { o.geometry.dispose(); const materials = Array.isArray(o.material) ? o.material : [o.material]; materials.forEach(m => m.dispose()); } });
}

export const FidgetScene = forwardRef<SceneHandle, Props>(function FidgetScene({ model, colors, view, onPick, surface, closeup=false }, ref) {
  const host = useRef<HTMLDivElement>(null);
  const live = useRef<Runtime | null>(null);
  const pick = useRef(onPick);
  const [error, setError] = useState("");
  useEffect(() => { pick.current = onPick; }, [onPick]);
  useImperativeHandle(ref, () => ({
    reset: () => live.current?.reset(),
    zoom: (amount) => { const r = live.current; if (!r) return; r.camera.position.sub(r.controls.target).multiplyScalar(amount).add(r.controls.target); r.controls.update(); r.render(); },
    png: async () => { const r = live.current; if (!r) return null; r.render(); return new Promise(resolve => r.renderer.domElement.toBlob(resolve, "image/png")); },
  }), []);

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true }); }
    catch { setError("Pratinjau 3D membutuhkan WebGL. Aktifkan akselerasi grafis di peramban."); return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor("#f4f1ea");
    renderer.localClippingEnabled = true;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    element.appendChild(renderer.domElement);
    renderer.domElement.setAttribute("aria-label", "Model 3D. Geser untuk memutar, gulir untuk memperbesar.");
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 1, 3000);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.minDistance = 25; controls.maxDistance = 1400;
    controls.maxPolarAngle = Math.PI * .95;
    controls.enableDamping = false;
    scene.add(new THREE.HemisphereLight(0xffffff, 0xa6a4b4, 2.8));
    const key = new THREE.DirectionalLight(0xffffff, 3); key.position.set(-60, 100, 60); scene.add(key);
    const fill = new THREE.DirectionalLight(0xcad9ff, 1.3); fill.position.set(70, 30, -50); scene.add(fill);
    const underside = new THREE.DirectionalLight(0xffffff, 1.4); underside.position.set(-20, -80, 30); scene.add(underside);
    const product = new THREE.Group(); product.rotation.x = -Math.PI / 2; scene.add(product);
    const reference = new THREE.Group(); reference.rotation.x = -Math.PI/2; scene.add(reference);
    const switchTemplate = new THREE.Group();
    const addSwitchPart = (size: number[], at: number[], color: string, opacity: number, radius=.35) => {
      const geometry=radius>0?new RoundedBoxGeometry(size[0],size[1],size[2],3,Math.min(radius,...size.map(v=>v/3))):new THREE.BoxGeometry(...size as [number,number,number]);
      const m = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({color,roughness:.4,transparent:opacity<1,opacity,depthWrite:opacity>.8}));
      m.position.set(...at as [number,number,number]); switchTemplate.add(m);
    };
    addSwitchPart([13.8,13.8,5.4],[0,0,5.8],"#546779",.45,.7);
    addSwitchPart([15.6,15.6,1.1],[0,0,8.5],"#b6d7e0",.5,.28);
    addSwitchPart([10,10,1.7],[0,0,9.4],"#d5e9eb",.4,.45);
    // Preview-only latch details and a saturated actuator distinguish the switch
    // from the printable cap. Keep the existing housing and stem envelope.
    for (const side of [-1,1]) {
      addSwitchPart([1,4,2.2],[side*6.3,0,7.2],"#354757",.5,.18);
    }
    addSwitchPart([4.8,4.8,.8],[0,0,9.8],"#e5a915",1,.22);
    addSwitchPart([4.1,1.2,3.7],[0,0,11.3],"#ffc83d",1,.12);
    addSwitchPart([1.2,4.1,3.7],[0,0,11.3],"#ffc83d",1,.12);
    // The plate uses the same millimeter coordinates as the generated parts.
    const grid = new THREE.Mesh(new THREE.PlaneGeometry(256,256), new THREE.ShaderMaterial({
      uniforms: { showGrid: {value:1} },
      vertexShader: `varying vec3 world; void main(){vec4 p=modelMatrix*vec4(position,1.);world=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
      fragmentShader: `varying vec3 world; uniform float showGrid;
        float line(float scale){vec2 p=world.xz/scale;vec2 g=abs(fract(p-.5)-.5)/max(fwidth(p),vec2(.0001));return 1.-min(min(g.x,g.y),1.);}
        void main(){float g=max(line(5.)*.3,line(25.)*.5)*showGrid;gl_FragColor=vec4(mix(vec3(.40,.43,.46),vec3(.22,.25,.29),g),1.);}`,
      side: THREE.FrontSide,
    }));
    grid.rotation.x=-Math.PI/2; grid.position.y=-.05; scene.add(grid);
    // The visible sheet extends beyond the exact 256 mm printable grid.
    // Keep its top well below the grid to avoid depth-buffer interference.
    const plateOutline=new THREE.Shape();
    plateOutline.moveTo(-128,-134);plateOutline.lineTo(128,-134);plateOutline.quadraticCurveTo(134,-134,134,-128);
    plateOutline.lineTo(134,128);plateOutline.quadraticCurveTo(134,134,128,134);
    plateOutline.lineTo(25,134);plateOutline.lineTo(22,142);plateOutline.lineTo(-22,142);plateOutline.lineTo(-25,134);
    plateOutline.lineTo(-128,134);plateOutline.quadraticCurveTo(-134,134,-134,128);
    plateOutline.lineTo(-134,-128);plateOutline.quadraticCurveTo(-134,-134,-128,-134);
    const plateBody=new THREE.Mesh(new THREE.ExtrudeGeometry(plateOutline,{depth:2,bevelEnabled:false,curveSegments:12}),new THREE.MeshStandardMaterial({color:"#687078",roughness:.9}));
    plateBody.rotation.x=-Math.PI/2;plateBody.position.y=-2.4;scene.add(plateBody);
    const render = () => renderer.render(scene, camera);
    const runtime: Runtime = { renderer, scene, camera, controls, product, grid, plateBody, reference, switchTemplate, render, size:56, framed:false, angle:"perspective", closeup:false, reset: () => {
      product.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(product);
      if(runtime.angle!=="bottom"&&!runtime.closeup) {box.expandByPoint(new THREE.Vector3(-138,-3,-146));box.expandByPoint(new THREE.Vector3(138,0,138));}
      const center = box.isEmpty()?new THREE.Vector3(0,8,0):box.getCenter(new THREE.Vector3());
      const extent = box.isEmpty()?new THREE.Vector3(56,14,25):box.getSize(new THREE.Vector3());
      const distance = Math.max(extent.x / Math.max(.4,camera.aspect), extent.z, extent.y*1.5)*2.2;
      const direction=runtime.angle==="top"?new THREE.Vector3(0,1,.001):runtime.angle==="bottom"?new THREE.Vector3(0,-1,.001):new THREE.Vector3(.1,.68,.85);
      camera.up.set(0,runtime.angle==="perspective"?1:0,runtime.angle==="bottom"?1:runtime.angle==="top"?-1:0);
      controls.target.copy(center);camera.position.copy(center).add(direction.normalize().multiplyScalar(distance)); controls.update(); render();
    } };
    live.current=runtime;
    const resize = () => { const {width,height}=element.getBoundingClientRect(); if (!width || !height) return; renderer.setSize(width,height); camera.aspect=width/height; camera.updateProjectionMatrix(); runtime.reset(); };
    const observer = new ResizeObserver(resize); observer.observe(element); resize(); runtime.reset();
    controls.addEventListener("change",render);
    let hovered:THREE.Object3D|null=null,selectedPart:THREE.Object3D|null=null;
    const updateHighlight=()=>{
      for(const mesh of product.children){const outline=mesh.userData.outline as THREE.LineSegments|undefined;if(outline)outline.visible=mesh===hovered||mesh===selectedPart;}
      renderer.domElement.style.cursor=hovered?"pointer":"grab";
    };
    const pointerMove=(e:PointerEvent)=>{
      if(e.buttons){hovered=null;updateHighlight();render();return;}
      const box=renderer.domElement.getBoundingClientRect(),ray=new THREE.Raycaster();
      ray.setFromCamera(new THREE.Vector2((e.clientX-box.left)/box.width*2-1,-(e.clientY-box.top)/box.height*2+1),camera);
      const hit=ray.intersectObjects(product.children,false).find(h=>{
        const material=(h.object as THREE.Mesh).material as THREE.MeshStandardMaterial;
        return !material.clippingPlanes?.some(plane=>plane.distanceToPoint(h.point)<0);
      });
      hovered=hit?.object||null;updateHighlight();render();
    };
    const pointerLeave=()=>{hovered=null;updateHighlight();render();};
    let down = [0,0];
    const pointerDown = (e: PointerEvent) => {down=[e.clientX,e.clientY];};
    const pointerUp = (e: PointerEvent) => {
      if(Math.hypot(e.clientX-down[0],e.clientY-down[1])>5) return;
      const box=renderer.domElement.getBoundingClientRect();
      const ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2((e.clientX-box.left)/box.width*2-1,-(e.clientY-box.top)/box.height*2+1),camera);
      const hit = ray.intersectObjects(product.children,false).find(hit => {
        const material=(hit.object as THREE.Mesh).material as THREE.MeshStandardMaterial;
        return !material.clippingPlanes?.some(plane=>plane.distanceToPoint(hit.point)<0);
      });
      if(hit?.object.userData.id) {selectedPart=hit.object;updateHighlight();render();pick.current(hit.object.userData.id);}
    };
    renderer.domElement.addEventListener("pointermove",pointerMove);renderer.domElement.addEventListener("pointerleave",pointerLeave);
    renderer.domElement.addEventListener("pointerdown",pointerDown); renderer.domElement.addEventListener("pointerup",pointerUp);
    return () => {renderer.domElement.removeEventListener("pointermove",pointerMove);renderer.domElement.removeEventListener("pointerleave",pointerLeave);live.current=null; observer.disconnect(); controls.dispose(); dispose(scene); dispose(switchTemplate); renderer.dispose(); renderer.domElement.removeEventListener("pointerdown",pointerDown);renderer.domElement.removeEventListener("pointerup",pointerUp);renderer.domElement.remove();};
  }, []);

  useEffect(() => { if(live.current)live.current.closeup=closeup; },[closeup]);

  useEffect(() => {
    const r=live.current; if(!r) return;
    dispose(r.product); r.product.clear();r.reference.visible=false;
    if(model) {
      for(const part of model.parts) {
        const geometry=new THREE.BufferGeometry(); geometry.setAttribute("position",new THREE.BufferAttribute(part.positions,3)); geometry.setIndex(new THREE.BufferAttribute(part.indices,1));
        const shaded=toCreasedNormals(geometry,Math.PI/6);geometry.dispose();
        const mesh=new THREE.Mesh(shaded,new THREE.MeshStandardMaterial({color:part.color,roughness:.55,metalness:0,flatShading:false,wireframe:false}));
        const outline=new THREE.LineSegments(new THREE.EdgesGeometry(shaded,35),new THREE.LineBasicMaterial({color:"#57c4ec",depthTest:true,polygonOffset:true,polygonOffsetFactor:-1}));
        outline.visible=false;outline.raycast=()=>{};mesh.add(outline);
        mesh.userData={id:part.id,group:part.group,outline};r.product.add(mesh);
      }
      r.reference.clear();
      const switches=model.switches??(model.switchX!==undefined?[{x:model.switchX,y:model.switchY??0,z:model.switchZ??0}]:[]);
      for(const at of switches) {
        const instance=r.switchTemplate.clone(true);instance.position.set(at.x,at.y,at.z);r.reference.add(instance);
      }
      r.size=Math.max(model.width,model.depth);
      if(!r.framed){r.reset();r.framed=true;}
    }
    r.render();
  },[model]);

  useEffect(() => {
    const r=live.current;if(!r || !model) return;
    const clip=new THREE.Plane(new THREE.Vector3(-1,0,0), model.width*(view.slice/100-.5));
    for(const object of r.product.children) {
      const mesh=object as THREE.Mesh<THREE.BufferGeometry,THREE.MeshStandardMaterial>;
      const part=model.parts.find(p=>p.id===mesh.userData.id)!;
      mesh.material.color.set(colors[part.id] || part.color);
      mesh.material.clippingPlanes=view.mode==="slice"?[clip]:[];
      mesh.material.transparent=false;
      mesh.material.opacity=1;
      mesh.material.depthWrite=true;
      const outline=mesh.userData.outline as THREE.LineSegments<THREE.EdgesGeometry,THREE.LineBasicMaterial>;
      outline.material.clippingPlanes=mesh.material.clippingPlanes;
      outline.material.needsUpdate=true;
      mesh.material.needsUpdate=true;
      const inspectSideBySide=view.mode==="apart"&&view.angle!=="perspective"&&!model.modules;
      mesh.position.x=part.group==="cap"&&inspectSideBySide?model.width+view.separation:0;
      mesh.position.z=part.group==="cap"&&view.mode==="apart"&&!inspectSideBySide?view.separation:0;
    }
    r.reference.visible=view.switch;
    r.reference.position.set(0,0,0);
    r.angle=view.angle;
    r.grid.visible=view.angle!=="bottom";r.plateBody.visible=view.angle!=="bottom";
    (r.grid.material as THREE.ShaderMaterial).uniforms.showGrid.value=view.grid?1:0;
    r.render();
  },[model,colors,view]);
  useEffect(()=>{
    const r=live.current;
    if(!r||!surface||!model)return;
    const mesh=r.product.children.find(object=>object.userData.id===surface.partId) as THREE.Mesh<THREE.BufferGeometry,THREE.MeshStandardMaterial>|undefined;
    if(!mesh)return;
    const attribute=mesh.geometry.getAttribute("position");
    const uv=new Float32Array(attribute.count*2);
    for(let i=0;i<attribute.count;i+=3){
      if([i,i+1,i+2].some(vertex=>Math.abs(attribute.getZ(vertex)-surface.top)>=.001))continue;
      for(let v=i;v<i+3;v++){
        uv[2*v]=.5+(attribute.getX(v)-surface.x)/surface.width;
        uv[2*v+1]=.5+(attribute.getY(v)-surface.y)/surface.height;
      }
    }
    mesh.geometry.setAttribute("uv",new THREE.BufferAttribute(uv,2));
    const texture=new THREE.CanvasTexture(surface.canvas);
    texture.colorSpace=THREE.SRGBColorSpace;
    mesh.material.map=texture;
    mesh.material.color.set("#ffffff");
    mesh.material.needsUpdate=true;
    r.render();
    return()=>{mesh.material.map=null;mesh.material.needsUpdate=true;texture.dispose();};
  },[model,surface,colors,view]);
  useEffect(()=>{live.current?.reset();},[view.mode,view.angle]);
  return <div ref={host} style={{position:"absolute",inset:0,overflow:"hidden"}}>{error && <p role="alert" style={{padding:24}}>{error}</p>}</div>;
});
