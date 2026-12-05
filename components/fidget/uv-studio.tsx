"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ImagePlus, Minus, Plus, RotateCcw } from "lucide-react";
import Image from "next/image";
import { ExtrudeGeometry, Path, Shape } from "three";
import { downloadBlob, maxArtworkBytes, readArtwork } from "@/lib/fidget/artwork";
import { initialSettings, type Part, type ViewSettings } from "@/lib/fidget/types";
import { removeUvWhiteBackground, uvPlacement, uvRegistration } from "@/lib/fidget/uv-registration.mjs";
import { ArtworkAnalysisStatus, useArtworkAnalysis } from "./artwork-analysis";
import { CatalogMappings, CatalogStatus, useCatalog } from "./catalog";
import { ColorPicker } from "./color-picker";
import { FidgetScene, type SceneHandle } from "./scene";
import styles from "./maker.module.css";

type Artwork = { image: string | null; name: string; strip: boolean };
type Props = { category: "CLICKER_2D_UV" | "KEYCHAIN_UV"; artwork: Artwork; setArtwork: (artwork: Artwork) => void; analysis: ReturnType<typeof useArtworkAnalysis>; onBack?: () => void };
type Sheet = { partId: string; x: number; y: number; width: number; height: number; top: number };
type Base = { model: { parts: Part[]; width: number; depth: number }; sheet: Sheet };
const view: ViewSettings={mode:"together",angle:"perspective",separation:0,slice:50,switch:false,grid:false};
const fields=[["offsetXMm","Geser X (mm)",-25,25,.5],["offsetYMm","Geser Y (mm)",-25,25,.5],["scale","Skala",.1,2,.05],["rotationDeg","Putaran (°)",0,360,1]] as const;
const noop=()=>{};

function keychainBase(): Base {
  const width=45,height=50,top=3;
  const x=-width/2,y=-height/2,r=3;
  const shape=new Shape().moveTo(x+r,y).lineTo(-x-r,y).quadraticCurveTo(-x,y,-x,y+r)
    .lineTo(-x,-y-r).quadraticCurveTo(-x,-y,-x-r,-y).lineTo(x+r,-y)
    .quadraticCurveTo(x,-y,x,-y-r).lineTo(x,y+r).quadraticCurveTo(x,y,x+r,y);
  shape.holes.push(new Path().absarc(0,21,2,0,Math.PI*2,true));
  const geometry=new ExtrudeGeometry(shape,{depth:top,bevelEnabled:false,curveSegments:24});
  const positions=new Float32Array(geometry.getAttribute("position").array);
  geometry.dispose();
  return {model:{width,depth:height,parts:[{id:"base",group:"housing",color:"#f4e7ce",positions,indices:Uint32Array.from({length:positions.length/3},(_,i)=>i)}]},sheet:{partId:"base",x:0,y:0,width,height,top}};
}

function clickerSheet(part: Part): Sheet {
  let top=-Infinity,l=Infinity,b=Infinity,r=-Infinity,t=-Infinity;
  const p=part.positions;
  for(let i=2;i<p.length;i+=3)top=Math.max(top,p[i]);
  for(let i=0;i<p.length;i+=3)if(Math.abs(p[i+2]-top)<.001){
    l=Math.min(l,p[i]);r=Math.max(r,p[i]);b=Math.min(b,p[i+1]);t=Math.max(t,p[i+1]);
  }
  return {partId:part.id,x:(l+r)/2,y:(b+t)/2,width:r-l,height:t-b,top};
}

export function UvStudio({category,artwork,setArtwork,analysis,onBack}:Props) {
  const isKeychain=category==="KEYCHAIN_UV";
  const title=isKeychain?"Gantungan Kunci UV":"Clicker 2D (UV)";
  const {status,options,mappings}=useCatalog(category);
  const uploadLimit=Math.min(maxArtworkBytes,options?.clickerRules.maxUploadBytes||maxArtworkBytes);
  const upload=useRef<HTMLInputElement>(null),scene=useRef<SceneHandle>(null),reference=useRef<HTMLCanvasElement>(null);
  const [base,setBase]=useState<Base|null>(null),[decoded,setDecoded]=useState<HTMLImageElement|null>(null);
  const [baseError,setBaseError]=useState(""),[fileError,setFileError]=useState(""),[imageError,setImageError]=useState("");
  const [baseColor,setBaseColor]=useState("#f4e7ce");
  const [transform,setTransform]=useState({offsetXMm:0,offsetYMm:0,scale:1,rotationDeg:0});
  const keychain=useMemo(()=>isKeychain?keychainBase():null,[isKeychain]);
  const studioBase=isKeychain?keychain:base;
  const registration=useMemo(()=>studioBase?{...uvRegistration(
    Number(studioBase.sheet.width.toFixed(2)),Number(studioBase.sheet.height.toFixed(2)),isKeychain?7:3
  ),...transform}:null,[studioBase,isKeychain,transform]);
  const image=decoded?.src===artwork.image?decoded:null;
  const textureState=useMemo(()=>{
    if(!registration||typeof document==="undefined")return null;
    const canvas=document.createElement("canvas"),r=registration;
    canvas.width=Math.round(r.baseWidthMm*r.dpi/25.4);
    canvas.height=Math.round(r.baseHeightMm*r.dpi/25.4);
    const ctx=canvas.getContext("2d");
    if(!ctx)return null;
    ctx.scale(canvas.width/r.baseWidthMm,canvas.height/r.baseHeightMm);
    if(!image){
      ctx.fillStyle=baseColor;ctx.fillRect(0,0,r.baseWidthMm,r.baseHeightMm);
      return {canvas,placement:null};
    }
    const placement=uvPlacement(r,image.naturalWidth,image.naturalHeight);
    const {x,y,width,height,angle}=placement;
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);
    ctx.drawImage(image,-width/2,-height/2,width,height);
    ctx.restore();
    if(artwork.strip){
      const pixels=ctx.getImageData(0,0,canvas.width,canvas.height);
      removeUvWhiteBackground(pixels);
      ctx.putImageData(pixels,0,0);
    }
    ctx.globalCompositeOperation="destination-over";
    ctx.fillStyle=baseColor;ctx.fillRect(0,0,r.baseWidthMm,r.baseHeightMm);
    return {canvas,placement};
  },[registration,image,baseColor,artwork.strip]);
  const surface=useMemo(()=>studioBase&&textureState?{...studioBase.sheet,canvas:textureState.canvas}:undefined,[studioBase,textureState]);
  const colors=useMemo(()=>({base:baseColor,cap:baseColor}),[baseColor]);

  useEffect(()=>{
    if(isKeychain)return;
    const worker=new Worker("/fidget-runtime/worker.mjs",{type:"module"});
    const timeout=setTimeout(()=>{setBaseError("Dasar clicker gagal dibuat tepat waktu.");worker.terminate();},30000);
    worker.onmessage=({data})=>{
      clearTimeout(timeout);worker.terminate();
      if(data.error){setBaseError(data.error);return;}
      setBase({model:data.model,sheet:clickerSheet(data.model.parts.find((part:Part)=>part.id==="cap"))});
    };
    worker.onerror=()=>{clearTimeout(timeout);setBaseError("Mesin 3D gagal dimuat.");worker.terminate();};
    const raster={width:64,height:64,data:new Uint8ClampedArray(64*64*4)};
    for(let y=4;y<60;y++)for(let x=4;x<60;x++)raster.data.set([244,231,206,255],(y*64+x)*4);
    worker.postMessage({raster,settings:{...initialSettings,source:"image",strip:false,shape:"square",size:45}});
    return()=>{clearTimeout(timeout);worker.terminate();};
  },[isKeychain]);

  useEffect(()=>{
    if(!artwork.image)return;
    let active=true;
    const next=new window.Image();
    next.src=artwork.image;
    void next.decode().then(()=>{
      if(!active)return;
      if(next.naturalWidth*next.naturalHeight>40_000_000){setImageError("Resolusi gambar melebihi 40 megapiksel.");return;}
      setDecoded(next);setImageError("");
    },()=>{if(active)setImageError("Gambar tidak bisa dibaca.");});
    return()=>{active=false;};
  },[artwork.image]);

  useEffect(()=>{
    const canvas=reference.current;
    const ctx=canvas?.getContext("2d");
    if(!textureState||!registration||!canvas||!ctx)return;
    const r=registration,w=textureState.canvas.width,h=textureState.canvas.height;
    canvas.width=w;canvas.height=h;
    ctx.drawImage(textureState.canvas,0,0);
    ctx.save();ctx.scale(w/r.baseWidthMm,h/r.baseHeightMm);
    ctx.strokeStyle="#25427480";ctx.lineWidth=.16;ctx.beginPath();
    for(let x=r.baseWidthMm/2%5;x<r.baseWidthMm;x+=5){ctx.moveTo(x,0);ctx.lineTo(x,r.baseHeightMm);}
    for(let y=r.baseHeightMm/2%5;y<r.baseHeightMm;y+=5){ctx.moveTo(0,y);ctx.lineTo(r.baseWidthMm,y);}
    ctx.stroke();
    ctx.strokeStyle="#17356f";ctx.lineWidth=.26;ctx.beginPath();
    ctx.moveTo(r.baseWidthMm/2,0);ctx.lineTo(r.baseWidthMm/2,r.baseHeightMm);
    ctx.moveTo(0,r.baseHeightMm/2);ctx.lineTo(r.baseWidthMm,r.baseHeightMm/2);ctx.stroke();
    ctx.setLineDash([1,.6]);ctx.strokeStyle=textureState.placement?.fits===false?"#a53629":"#17356f";
    ctx.strokeRect((r.baseWidthMm-r.printAreaWidthMm)/2,(r.baseHeightMm-r.printAreaHeightMm)/2,r.printAreaWidthMm,r.printAreaHeightMm);
    ctx.restore();
  },[textureState,registration]);

  async function imageFile(file?:File){
    if(!file)return;
    try {const image=await readArtwork(file,uploadLimit);setArtwork({...artwork,image,name:file.name});setFileError("");setImageError("");}
    catch(error){setFileError(error instanceof Error?error.message:"Gambar gagal dibaca.");}
  }

  return <div className={styles.maker}>
    <section className={styles.workspace} aria-label={`Pratinjau ${title}`}>
      <div className={styles.viewHeader}><span><i/>{title}</span><div className={styles.tools}>
        <button type="button" aria-label="Perkecil" onClick={()=>scene.current?.zoom(1.18)}><Minus size={16}/></button>
        <button type="button" aria-label="Perbesar" onClick={()=>scene.current?.zoom(.85)}><Plus size={16}/></button>
        <button type="button" aria-label="Atur ulang kamera" onClick={()=>scene.current?.reset()}><RotateCcw size={16}/></button>
      </div></div>
      <div className={styles.canvas}>
        <FidgetScene ref={scene} model={studioBase?.model??null} colors={colors} view={view} onPick={noop} surface={surface} closeup/>
        {!studioBase&&<p className={styles.status} role={baseError?"alert":"status"}>{baseError||"Membentuk dasar 3D…"}</p>}
        <div className={styles.canvasFooter}><span>Geser untuk memutar · Gulir untuk memperbesar</span><span>{registration?`${registration.baseWidthMm} × ${registration.baseHeightMm} mm`:"Satuan milimeter"}</span></div>
      </div>
    </section>
    <aside className={styles.panel}>
      <header className={styles.intro}><p>STUDIO CETAK UV</p><h1>{title}</h1><span>Atur posisi gambar pada permukaan dasar.</span></header>
      {onBack&&<button type="button" className={styles.linkButton} onClick={onBack}>Kembali ke Clicker 3D</button>}
      <CatalogStatus status={status}/>
      <div className={styles.uvControls}>
        <button type="button" className={styles.upload} onClick={()=>upload.current?.click()} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();void imageFile(e.dataTransfer.files[0]);}}>
          {artwork.image?<Image src={artwork.image} alt="Motif yang diunggah" width={120} height={90} unoptimized/>:<ImagePlus size={28}/>}
          <strong>{artwork.name||"Pilih atau tarik gambar ke sini"}</strong><span>PNG, JPG, WEBP, SVG</span>
        </button>
        {(fileError||imageError)&&<p className={styles.warning} role="alert">{fileError||imageError}</p>}
        <label className={styles.toggle}><input type="checkbox" checked={artwork.strip} onChange={e=>setArtwork({...artwork,strip:e.target.checked})}/><span>Hapus latar putih</span></label>
        <ArtworkAnalysisStatus analysis={analysis} showRecommendation={!isKeychain}/>
        <ColorPicker label="Warna dasar" palette={options?.filamentColors} value={baseColor} onChange={setBaseColor}/>
        {registration&&<>
          <figure className={styles.uvReference}>
            <figcaption>Acuan koordinat UV</figcaption>
            <canvas ref={reference} role="img" aria-label="Koordinat UV dalam milimeter dengan titik pusat dan batas area cetak"/>
            <p className={styles.hint}>Kisi 5 mm · Pusat (0, 0) · +X ke kanan · +Y ke atas</p>
            <p className={styles.hint}>Area cetak: {registration.printAreaWidthMm.toFixed(2)} × {registration.printAreaHeightMm.toFixed(2)} mm · Target {registration.dpi} DPI</p>
          </figure>
          {fields.map(([key,label,min,max,step])=><label className={styles.range} key={key}><span>{label}<output>{registration[key]}</output></span>
            <input type="range" min={min} max={max} step={step} value={registration[key]} onChange={e=>{const value=e.target.valueAsNumber;setTransform(previous=>({...previous,[key]:value}));}}
              style={{background:"#dbe2eb"}}/>
          </label>)}
          {textureState?.placement&&!textureState.placement.fits&&<p className={styles.warning} role="alert">Gambar melewati batas area cetak. Atur ulang posisi atau skala.</p>}
          {textureState?.placement&&textureState.placement.dpi<registration.dpi&&<p className={styles.warning} role="status">Resolusi gambar pada ukuran ini sekitar {Math.floor(textureState.placement.dpi)} DPI, di bawah target {registration.dpi} DPI.</p>}
          <button className={styles.primary} type="button" disabled={!image} onClick={()=>downloadBlob(JSON.stringify({
            category,baseColorHex:baseColor,uvRegistration:registration,
            ...(analysis.status==="ready"?{uploadToken:analysis.data.uploadToken}:{}),
            image:artwork.image,imageName:artwork.name,removeWhiteBg:artwork.strip,
          },null,2),"giftery-uv.json","application/json")}>Simpan desain UV</button>
        </>}
        {mappings&&<CatalogMappings mappings={mappings}/>}
      </div>
    </aside>
    <input ref={upload} type="file" accept=".png,.jpg,.jpeg,.webp,.svg" hidden onChange={e=>{void imageFile(e.target.files?.[0]);e.target.value="";}}/>
  </div>;
}
