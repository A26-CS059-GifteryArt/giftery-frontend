"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ArrowDownToLine, Check, ChevronDown, ImagePlus, LoaderCircle, Minus, Plus, RotateCcw, Type, Upload } from "lucide-react";
import { downloadBlob, fonts, letterPalette, maxArtworkBytes, rasterize, readArtwork } from "@/lib/fidget/artwork";
import { resolveClickerGeometry } from "@/lib/fidget/catalog-geometry.mjs";
import { applyClickerColor, clickerColorCount } from "@/lib/fidget/clicker-colors.mjs";
import { clickerApprovalSpec } from "@/lib/fidget/approval-spec.mjs";
import { initialSettings, type Model, type Raster, type Settings, type ShapeKind, type ViewSettings } from "@/lib/fidget/types";
import type { DesignTemplate } from "@/lib/design-templates.mjs";
import { layoutOnA1 } from "@/public/fidget-runtime/plate.mjs";
import { FidgetScene, type SceneHandle } from "./fidget/scene";
import { ColorPicker } from "./fidget/color-picker";
import { CatalogMappings, CatalogStatus, useCatalog } from "./fidget/catalog";
import { ArtworkAnalysisStatus, useArtworkAnalysis } from "./fidget/artwork-analysis";
import { UvStudio } from "./fidget/uv-studio";
import { ApproveDesign } from "./fidget/approve-design";
import Image from "next/image";
import styles from "./fidget/maker.module.css";

const shapes: {id:ShapeKind;catalog:string;label:string;symbol:string}[] = [
  {id:"border",catalog:"Outline",label:"Kontur",symbol:"✿"},{id:"disk",catalog:"Disk",label:"Lingkaran",symbol:"●"},{id:"square",catalog:"Round sq.",label:"Persegi membulat",symbol:"▢"},
  {id:"hexagon",catalog:"Six-side",label:"Segi enam",symbol:"⬡"},{id:"heart",catalog:"Heart",label:"Hati",symbol:"♡"},{id:"pill",catalog:"Pill",label:"Kapsul",symbol:"⬭"},
];
const defaultView: ViewSettings={mode:"together",angle:"perspective",separation:18,slice:50,switch:false,grid:true};
const initialDraft={...initialSettings,shape:null,hole:null};
function artworkPng({width,height,data}:Raster) {
  const canvas=document.createElement("canvas");
  canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext("2d");
  if(!ctx)throw new Error("Browser ini tidak mendukung pengolahan gambar.");
  const pixels=ctx.createImageData(width,height);
  pixels.data.set(data);
  ctx.putImageData(pixels,0,0);
  return canvas.toDataURL("image/png");
}
function Step({number,title,children}: {number:string;title:string;children:ReactNode}) {
  return <details className={styles.step}><summary><span>{number}</span><h2>{title}</h2><ChevronDown size={16}/></summary><div className={styles.stepContent}>{children}</div></details>;
}
function Range({label,value,min,max,step=1,unit="",onChange}: {label:string;value:number;min:number;max:number;step?:number;unit?:string;onChange:(n:number)=>void}) {
  return <label className={styles.range}><span>{label}<output>{value.toLocaleString("id-ID",{maximumFractionDigits:step<.1?2:1})}{unit && ` ${unit}`}</output></span><input aria-label={label} type="range" value={value} min={min} max={max} step={step} disabled={min===max} onChange={e=>onChange(Number(e.target.value))} style={{"--progress":`${min===max?100:(value-min)/(max-min)*100}%`} as CSSProperties}/></label>;
}
function Toggle({label,checked,onChange}: {label:string;checked:boolean;onChange:(b:boolean)=>void}) {
  return <label className={styles.toggle}><input role="switch" type="checkbox" checked={checked} onChange={e=>onChange(e.target.checked)}/><span>{label}</span><small>{checked?"Aktif":"Nonaktif"}</small></label>;
}
function loadSettings(value: unknown): Settings {
  if(!value || typeof value!=="object") throw new Error("File desain tidak valid.");
  const s=value as Record<string,unknown>;
  const number=(key:string,min:number,max:number,fallback?:number)=>{const v=s[key];if(v===undefined&&fallback!==undefined)return fallback;if(typeof v!=="number" || !Number.isFinite(v) || v<min || v>max) throw new Error("Pengaturan desain di luar batas.");return v;};
  if(!["text","image"].includes(String(s.source)) || !shapes.some(shape=>shape.id===s.shape) || typeof s.text!=="string" || s.text.length>40 || typeof s.font!=="string" || s.font.length>100) throw new Error("Format desain tidak didukung.");
  if(s.image!==null && (typeof s.image!=="string" || !/^data:image\/(png|jpeg|webp|svg\+xml);base64,/.test(s.image) || s.image.length>7_000_000)) throw new Error("Gambar dalam file desain tidak valid.");
  return {source:s.source as Settings["source"],text:s.text,font:s.font,split:!!s.split,image:s.image as string|null,imageName:String(s.imageName||"").slice(0,200),strip:!!s.strip,colorCount:Math.round(number("colorCount",2,8)),shape:s.shape as ShapeKind,size:number("size",32,120),border:Math.max(5,number("border",0,10)),relief:number("relief",.4,2.4),fitClearance:number("fitClearance",.1,.6,initialSettings.fitClearance),shellBorder:Math.max(5,number("shellBorder",1.4,10,initialSettings.shellBorder)),wallThickness:Math.max(1.6,number("wallThickness",1.2,3.2,initialSettings.wallThickness)),plateThickness:number("plateThickness",1.6,4,initialSettings.plateThickness),skirtThickness:number("skirtThickness",.8,2,initialSettings.skirtThickness),skirtDepth:number("skirtDepth",1.5,5,initialSettings.skirtDepth),floorThickness:number("floorThickness",1.2,3,initialSettings.floorThickness),switchTolerance:number("switchTolerance",-.15,.4,initialSettings.switchTolerance),stemTolerance:number("stemTolerance",-.08,.25,initialSettings.stemTolerance),switchStructuralMargin:number("switchStructuralMargin",2,6,initialSettings.switchStructuralMargin),minimumSwitchFootprint:number("minimumSwitchFootprint",24,40,initialSettings.minimumSwitchFootprint),hang:!!s.hang,hangAngle:number("hangAngle",0,360),hole:number("hole",3,8)};
}

export function FidgetMaker({ initialUv = false, initialTemplate }: { initialUv?: boolean; initialTemplate?: DesignTemplate }) {
  const [uv,setUv]=useState(initialUv);
  const {status,options,mappings}=useCatalog("CLICKER_3D");
  const rules=options?.clickerRules;
  const [draft,setSettings]=useState<Omit<Settings,"shape"|"hole">&{shape:ShapeKind|null;hole:number|null}>(()=>initialTemplate?{...initialSettings,...initialTemplate.settings}:initialDraft);
  const shapeChoices=useMemo(()=>{
    const supported=shapes.filter(shape=>rules?.baseShapes.includes(shape.catalog));
    return supported.length?supported:shapes;
  },[rules]);
  const hang=useMemo(()=>{
    const min=Math.max(3,rules?.hangTabDiameterMm.min??3);
    const max=Math.min(8,rules?.hangTabDiameterMm.max??8);
    return min>max?{min:3,max:8,default:4}:{min,max,default:Math.max(min,Math.min(max,rules?.hangTabDiameterMm.default??4))};
  },[rules]);
  const settings=useMemo(()=>({
    ...draft,
    ...resolveClickerGeometry(draft,shapeChoices[0].id,hang.default),
  }),[draft,shapeChoices,hang]);
  const legacyHole=settings.hole<hang.min||settings.hole>hang.max;
  const uploadLimit=rules&&rules.maxUploadBytes>0?Math.min(maxArtworkBytes,rules.maxUploadBytes):maxArtworkBytes;
  const uploadLimitLabel=(uploadLimit/1024/1024).toLocaleString("id-ID",{maximumFractionDigits:2});
  const [colors,setColors]=useState<Record<string,string>>(()=>({...initialTemplate?.colors}));
  const [result,setResult]=useState<{model:Model;key:string;artwork?:{key:string;png:string}}|null>(null);
  const [issue,setIssue]=useState<{key:string;message:string}|null>(null);
  const [notice,setNotice]=useState("");
  const [colorIssue,setColorIssue]=useState<{key:string;id:string;message:string}|null>(null);
  const [view,setView]=useState<ViewSettings>(defaultView);
  const [selected,setSelected]=useState("art-0");
  const [exporting,setExporting]=useState(false);
  const [uvArtwork,setUvArtwork]=useState({image:null as string|null,name:"",strip:false});
  const [fontAsset,setFontAsset]=useState<{name:string;data:string}|null>(null);
  const scene=useRef<SceneHandle>(null);
  const upload=useRef<HTMLInputElement>(null), fontInput=useRef<HTMLInputElement>(null), designInput=useRef<HTMLInputElement>(null);
  const exportWorker=useRef<Worker|null>(null);
  const colorInputs=useRef<Record<string,HTMLDivElement|null>>({});
  const imageMode=settings.source==="image";
  const perLetter=!imageMode&&settings.split;
  const key=JSON.stringify(settings);
  const model=result?.model||null;
  const error=issue?.key===key?issue.message:"";
  const empty=settings.source==="text"?!settings.text.trim():!settings.image;
  const busy=result?.key!==key && !error && !empty;
  const ready=!!model && result?.key===key && !error && !empty;
  const colorLimit=Math.min(4,Math.max(1,rules?.maxFilamentColors3D??4));
  const artworkKey=imageMode&&settings.image?JSON.stringify([settings.image,settings.strip,settings.colorCount]):"";
  const productionImage=result?.artwork?.key===artworkKey?result.artwork.png:null;
  const analysis=useArtworkAnalysis(uv?uvArtwork.image:productionImage,uv?uvArtwork.name:settings.imageName.replace(/\.[^.]+$|$/,".png"),uv&&uvArtwork.strip);
  const printColors=ready?clickerColorCount(model.parts,colors):0;
  const needsUv=printColors>colorLimit||analysis.status==="ready"&&(!analysis.data.eligibleFor3D||analysis.data.detectedColorCount>colorLimit);
  const canExport=ready&&!needsUv&&(!imageMode||analysis.status==="ready");
  const fitsPlate=useMemo(()=>model!==null&&layoutOnA1([model.cap,model.housing])!==null,[model]);
  const set=<K extends keyof Settings>(field:K,value:Settings[K])=>setSettings(previous=>({...previous,[field]:value}));
  const setPreview=<K extends keyof ViewSettings>(field:K,value:ViewSettings[K])=>setView(previous=>({...previous,[field]:value}));

  useEffect(()=>{
    if(empty||uv) return;
    let cancelled=false,worker:Worker|null=null,deadline:ReturnType<typeof setTimeout>|undefined;
    const timer=setTimeout(async()=>{
      try {
        const raster=await rasterize(settings);
        if(cancelled)return;
        worker=new Worker("/fidget-runtime/worker.mjs",{type:"module"});
        deadline=setTimeout(()=>{worker?.terminate();if(!cancelled)setIssue({key,message:"Motif terlalu rumit. Kurangi warna atau gunakan gambar yang lebih sederhana."});},30000);
        worker.onmessage=({data})=>{
          if(cancelled)return;
          clearTimeout(deadline);
          if(data.error)setIssue({key,message:data.error});
          else {
            const built:Model=data.model;
            if(perLetter) {
              for(const part of built.parts)if(part.id.startsWith("art-"))part.color=letterPalette[0];
            }
            try {
              const artwork=data.artwork?{key:artworkKey,png:artworkPng(data.artwork)}:undefined;
              setResult({key,model:built,artwork});setIssue(null);
            }catch(e){setIssue({key,message:(e as Error).message});}
          }
          worker?.terminate();
        };
        worker.onerror=()=>{clearTimeout(deadline);if(!cancelled)setIssue({key,message:"Mesin 3D gagal dimuat. Muat ulang halaman untuk mencoba lagi."});worker?.terminate();};
        worker.postMessage({raster,settings,includeArtwork:imageMode});
      }catch(e){if(!cancelled)setIssue({key,message:e instanceof Error?e.message:"Model gagal dibuat."});}
    },220);
    return()=>{cancelled=true;clearTimeout(timer);clearTimeout(deadline);worker?.terminate();};
  },[settings,key,empty,uv,perLetter,artworkKey,imageMode]);
  useEffect(()=>()=>exportWorker.current?.terminate(),[]);
  async function imageFile(file?:File) {
    if(!file)return;
    try {const image=await readArtwork(file,uploadLimit);setColors({});setSettings(s=>({...s,source:"image",image,imageName:file.name}));setNotice("");}
    catch(e){setNotice((e as Error).message);}
  }
  async function installFont(name:string,data:string) {
    const face=await new FontFace(name,`url(${data})`,{weight:"900"}).load();document.fonts.add(face);setFontAsset({name,data});
  }
  async function importFont(file?:File) {
    if(!file)return;
    try{
      if(!/\.(ttf|otf|woff2?)$/i.test(file.name) || file.size>2_000_000)throw new Error("Font tidak valid.");
      const data=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=reject;reader.readAsDataURL(file);});
      const name=`Custom ${file.name.replace(/[^a-zA-Z0-9 -]/g,"").slice(0,50)}`;
      await installFont(name,data);set("font",name);setNotice("Font berhasil ditambahkan.");
    }catch{setNotice("Font tidak bisa dibaca. Gunakan file TTF, OTF, WOFF, atau WOFF2 yang valid hingga 2 MB.");}
  }
  function changeColor(id:string,value:string) {
    if(perLetter){
      if(!ready)return;
      const next=applyClickerColor(model.parts,colors,id,value,colorLimit);
      if(next){
        setColors(next);setColorIssue(null);
      }else{
        setColorIssue({key,id,message:id.startsWith("art-")
          ? "Warna lama juga dipakai tutup atau dasar; pilih warna yang sudah dipakai atau kurangi satu warna dulu."
          : `Sudah ${colorLimit} warna; pilih warna yang sudah dipakai atau kurangi satu warna dulu.`});
      }
      return;
    }
    setColors(previous=>{
      const next={...previous,[id]:value};
      if(settings.source==="text"||!id.startsWith("art-"))return next;
      const before=previous[id]||model?.parts.find(p=>p.id===id)?.color;
      for(const p of model?.parts||[])if((p.id.startsWith("art-")||p.id==="cap")&&(previous[p.id]||p.color)===before)next[p.id]=value;
      return next;
    });
  }
  function pickColor(id:string) {setSelected(id);const input=colorInputs.current[id];const details=input?.closest("details");if(details)details.open=true;input?.scrollIntoView({behavior:"smooth",block:"nearest"});}
  async function exportFile(format:"stl"|"3mf") {
    if(!canExport||!model||exporting||(format==="3mf"&&!fitsPlate))return;
    setExporting(true);setNotice("");
    const worker=new Worker("/fidget-runtime/worker.mjs",{type:"module"});exportWorker.current=worker;
    worker.onmessage=({data})=>{if(data.error)setNotice(data.error);else{downloadBlob(data.file,`giftery-clicker.${format==="stl"?"zip":"3mf"}`,format==="stl"?"application/zip":"model/3mf");setNotice("File siap. Unduhan sudah dimulai.");}setExporting(false);worker.terminate();exportWorker.current=null;};
    worker.onerror=()=>{setNotice("Ekspor gagal. Coba unduh kembali.");setExporting(false);worker.terminate();};
    worker.postMessage({export:format,model,colors});
  }
  async function savePNG() {const blob=await scene.current?.png();if(blob)downloadBlob(blob,"giftery-clicker.png","image/png");else setNotice("Preview belum tersedia.");}
  async function importDesign(file?:File) {
    if(!file)return;
    try{
      if(file.size>10_000_000)throw new Error("File desain terlalu besar.");
      const data=JSON.parse(await file.text());if(data.version!==1)throw new Error("Versi file desain tidak didukung.");
      const loaded=loadSettings(data.settings);
      if(data.fontAsset){
        if(typeof data.fontAsset.name!=="string" || data.fontAsset.name!==loaded.font || !/^data:[\w/+.-]*;base64,[A-Za-z0-9+/=]+$/.test(data.fontAsset.data)||data.fontAsset.data.length>3_000_000)throw new Error("Font dalam desain tidak valid.");
        await installFont(data.fontAsset.name,data.fontAsset.data);
      }else if(!fonts.includes(loaded.font))loaded.font=initialSettings.font;
      const validColors:Record<string,string>={};for(const [id,value] of Object.entries(data.colors||{}))if(/^(cap|housing|art-\d+)$/.test(id)&&typeof value==="string"&&/^#[0-9a-f]{6}$/i.test(value))validColors[id]=value;
      setSettings(loaded);setColors(validColors);setNotice("Desain berhasil dimuat.");
    }catch(e){setNotice((e as Error).message||"File desain tidak valid.");}
  }
  const artworkParts=empty?[]:model?.parts.filter(p=>p.id.startsWith("art-"))||[];
  const colorHint=`Saat sudah ${colorLimit} warna, warna baru mengganti warna lama di semua huruf jika tidak dipakai tutup atau dasar.`;
  const colorControl=(id:string,label:string,color:string)=><div key={id} ref={el=>{colorInputs.current[id]=el;}}><ColorPicker label={label} palette={options?.filamentColors} value={colors[id]||color} active={selected===id} onChange={value=>changeColor(id,value)} hint={perLetter&&id.startsWith("art-")?colorHint:undefined} error={perLetter&&colorIssue?.key===key&&colorIssue.id===id?colorIssue.message:undefined}/></div>;
  const bodyColors=<div className={styles.colors}>{colorControl("cap","Tutup tombol",model?.parts.find(p=>p.id==="cap")?.color||"#ffffff")}{colorControl("housing","Dasar","#263147")}</div>;

  function openUv(){
    if(imageMode&&settings.image)setUvArtwork({image:settings.image,name:settings.imageName,strip:settings.strip});
    setUv(true);
  }
  if(uv)return <UvStudio category="CLICKER_2D_UV" artwork={uvArtwork} setArtwork={setUvArtwork} analysis={analysis} onBack={()=>setUv(false)}/>;
  const spec=canExport&&fitsPlate&&model&&(!settings.hang||!legacyHole)?clickerApprovalSpec(
    settings,shapes.find(shape=>shape.id===settings.shape)!.catalog,model,colors,
    analysis.status==="ready"?analysis.data.uploadToken:undefined,
  ):null;

  return <div className={styles.maker}>
    <section className={styles.workspace} aria-label="Pratinjau Clicker 3D">
      <div className={styles.viewHeader}><span><i/> FIDGET CLICKER <span className={styles.small}>/ PRATINJAU 3D</span></span><div className={styles.tools}><button title="Perkecil" aria-label="Perkecil" onClick={()=>scene.current?.zoom(1.18)}><Minus size={16}/></button><button title="Perbesar" aria-label="Perbesar" onClick={()=>scene.current?.zoom(.85)}><Plus size={16}/></button><button title="Atur ulang kamera" aria-label="Atur ulang kamera" onClick={()=>scene.current?.reset()}><RotateCcw size={16}/></button></div></div>
      <div className={styles.canvas}>
        <FidgetScene ref={scene} model={empty?null:model} colors={colors} view={view} onPick={pickColor}/>
        <div className={styles.viewTabs}>{([['together','Dirakit'],['apart','Terpisah'],['slice','Potongan']] as const).map(([id,label])=><button key={id} aria-pressed={view.mode===id} onClick={()=>setPreview("mode",id)}>{label}</button>)}</div>
        {(busy||error||empty)&&<div className={`${styles.status} ${error?styles.error:""}`} role={error?"alert":"status"}>{busy?<><LoaderCircle size={17} className={styles.spin}/>Membentuk clicker…</>:error|| (settings.source==="image"?"Unggah gambar untuk mulai.":"Ketik kata atau nama untuk mulai.")}</div>}
        <div className={styles.canvasFooter}><span>Geser untuk memutar · Gulir untuk memperbesar</span><span>{model&&!empty?`${model.width.toFixed(1)} × ${model.depth.toFixed(1)} mm`:"Satuan milimeter"}</span></div>
      </div>
      <div className={styles.workspaceFoot}><span>{ready?<Check size={14}/>:<span className={styles.dot}/>} {ready?"Pratinjau siap":"Pratinjau diperbarui otomatis"}</span><span>Bambu Lab A1 · 256 × 256 mm</span></div>
    </section>
    <aside className={styles.panel}>
      <header className={styles.intro}><p>STUDIO CLICKER 3D</p><h1>Fidget Clicker</h1><span>Kreasikan kata atau gambar kamu.</span></header>
      <CatalogStatus status={status}/>
      {needsUv&&<div className={styles.warning} role="alert">
        {analysis.status==="ready"&&!analysis.data.eligibleFor3D&&analysis.data.warningMessage?analysis.data.warningMessage:
          `Clicker 3D mendukung maksimal ${colorLimit} warna filamen. Kurangi warna atau gunakan Clicker 2D (UV).`}
      </div>}
      <button className={styles.linkButton} onClick={openUv}>{needsUv?"Beralih ke Clicker 2D (UV)":"Gunakan Clicker 2D (UV)"}</button>
      <Step number="01" title="Motif">
        <div className={styles.tabs}><button aria-pressed={settings.source==="text"} onClick={()=>{set("source","text");setColors({});}}><Type size={16}/>Teks</button><button aria-pressed={settings.source==="image"} onClick={()=>{set("source","image");setColors({});}}><ImagePlus size={16}/>Gambar</button></div>
        {settings.source==="text"?<>
          <label className={styles.textLabel}>Kata atau nama <span>{settings.text.length}/40</span><input aria-label="Kata atau nama" value={settings.text} maxLength={40} onChange={e=>set("text",e.target.value)} placeholder="PRINT"/></label>
          <label className={styles.selectLabel}>Jenis huruf<select aria-label="Jenis huruf" value={settings.font} onChange={e=>set("font",e.target.value)}>{[...fonts,...(fontAsset?[fontAsset.name]:[])].map(font=><option key={font} value={font}>{font}</option>)}</select></label>
          <div className={styles.fontGrid}>{fonts.slice(0,4).map(font=><button key={font} style={{fontFamily:`"${font}"`}} aria-pressed={settings.font===font} onClick={()=>set("font",font)}><strong>Aa</strong><span>{font}</span></button>)}</div>
          <button className={styles.linkButton} onClick={()=>fontInput.current?.click()}><Upload size={14}/>Impor jenis huruf sendiri <span>TTF / OTF / WOFF</span></button>
        </>:<>
          <button className={styles.upload} onClick={()=>upload.current?.click()} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();void imageFile(e.dataTransfer.files[0]);}}>
            {settings.image?<Image src={settings.image} alt="Motif yang diunggah" width={120} height={90} unoptimized/>:<ImagePlus size={28}/>}<strong>{settings.imageName||"Pilih atau tarik gambar ke sini"}</strong><span>PNG, JPG, WEBP, SVG · maks. {uploadLimitLabel} MB</span>
          </button>
          <Toggle label="Hapus latar putih" checked={settings.strip} onChange={v=>set("strip",v)}/>
          <ArtworkAnalysisStatus analysis={analysis}/>
          <p className={styles.hint}>Warna utama gambar mengisi tutup tombol.</p>
        </>}
      </Step>
      <Step number="02" title="Warna">
        {settings.source==="text"&&<Toggle label="Warna per huruf" checked={settings.split} onChange={v=>{set("split",v);setColors({});setColorIssue(null);}}/>}
        {settings.source==="image"?<Range label="Jumlah warna gambar" value={settings.colorCount} min={2} max={Math.max(2,colorLimit)} onChange={v=>{set("colorCount",v);setColors({});}}/>:<p className={styles.label}>Warna desain <span>{printColors} warna</span></p>}
        {perLetter&&bodyColors}
        <div className={styles.colors}>{artworkParts.map((part,i)=>colorControl(part.id,settings.source==="text"&&settings.split?`Huruf ${Number(part.id.split("-")[1])+1} · ${Array.from(settings.text)[Number(part.id.split("-")[1])]}`:`Motif ${i+1}`,part.color))}</div>
        <p className={styles.hint}>Klik bagian model untuk mengganti warna.</p>
        {!perLetter&&bodyColors}
      </Step>
      <Step number="03" title="Bentuk & ukuran">
        <div className={styles.shapes}>{shapes.map(shape=>{
          const available=shapeChoices.includes(shape),selected=settings.shape===shape.id;
          return (available||selected)&&<button key={shape.id} aria-pressed={selected} disabled={!available} onClick={()=>set("shape",shape.id)}><span>{shape.symbol}</span>{shape.label}{!available&&" (di luar katalog)"}</button>;
        })}</div>
        <div className={styles.tabs}>{([[48,"Kecil"],[64,"Sedang"],[81,"Besar"]] as const).map(([size,label])=><button key={size} aria-pressed={settings.size===size} onClick={()=>setSettings(s=>({...s,size,border:5,shellBorder:5,relief:.8}))}>{label}</button>)}</div>
        <p className={styles.hint}>Bingkai min. 5 mm. Ukuran akhir terlihat di pratinjau.</p>
      </Step>
      <Step number="04" title="Gantungan">
        <Toggle label="Tambahkan lubang gantungan" checked={settings.hang} onChange={v=>set("hang",v)}/>
        {settings.hang&&<>
          <Range label="Diameter lubang gantungan" value={settings.hole} min={Math.min(hang.min,settings.hole)} max={Math.max(hang.max,settings.hole)} step={.2} unit="mm" onChange={v=>set("hole",Math.max(hang.min,Math.min(hang.max,v)))}/>
          {legacyHole&&<p className={styles.hint}>Diameter tersimpan di luar katalog. Jika diubah, diameter mengikuti batas katalog ({hang.min}–{hang.max} mm).</p>}
          <Range label="Posisi gantungan" value={settings.hangAngle} min={0} max={360} step={5} unit="°" onChange={v=>set("hangAngle",v)}/>
        </>}

      </Step>
      <Step number="05" title="Pratinjau">
        <div className={styles.tabs}>{([['together','Dirakit'],['apart','Terpisah'],['slice','Potongan']] as const).map(([id,label])=><button key={id} aria-pressed={view.mode===id} onClick={()=>setPreview("mode",id)}>{label}</button>)}</div>
        <div className={styles.tabs}>{([['perspective','Perspektif'],['top','Atas'],['bottom','Bawah']] as const).map(([id,label])=><button key={id} aria-pressed={view.angle===id} onClick={()=>setPreview("angle",id)}>{label}</button>)}</div>

        {view.mode==="slice"&&<Range label="Posisi potongan" value={view.slice} min={0} max={100} unit="%" onChange={v=>setPreview("slice",v)}/>}
        <Toggle label="Tampilkan referensi sakelar MX" checked={view.switch} onChange={v=>setPreview("switch",v)}/>
        {view.switch&&<p className={styles.hint}>Periksa sakelar di tampilan Terpisah atau Potongan.</p>}
        <Toggle label="Tampilkan kisi" checked={view.grid} onChange={v=>setPreview("grid",v)}/>
      </Step>
      <section className={styles.actionCard} aria-label="Simpan, unduh, dan persetujuan desain">
        {mappings && <CatalogMappings mappings={mappings}/>}
        {ready&&!fitsPlate&&<p className={styles.warning} role="alert">Tutup tombol dan dasar tidak muat bersama pada satu pelat A1. Pilih ukuran lebih kecil atau unduh STL untuk beberapa pelat.</p>}
        {model?.warnings.map(w=><p key={w} className={styles.warning}>{w}</p>)}
        {imageMode&&analysis.status==="error"&&<p className={styles.warning}>Ekspor 3D memerlukan hasil analisis gambar dari server.</p>}
        {mappings&&<hr className={styles.actionDivider}/>}
        <ApproveDesign
          embedded
          spec={spec}
          model={model}
          colors={colors}
          scene={scene}
          onRecommendUv={openUv}
          secondaryAction={<button className={styles.secondary} type="button" disabled={!canExport||!fitsPlate||exporting} onClick={()=>void exportFile("3mf")}>{exporting?<LoaderCircle size={17} className={styles.spin}/>:<ArrowDownToLine size={17}/>}Unduh 3MF berwarna</button>}
        />
        <div className={styles.exportRow}><button type="button" disabled={!canExport||exporting} onClick={()=>void exportFile("stl")}><ArrowDownToLine size={15}/>STL (.zip)</button><button type="button" disabled={!ready} onClick={()=>void savePNG()}><ArrowDownToLine size={15}/>Pratinjau PNG</button></div>
        <p className={styles.hint}>3MF berwarna · STL tutup tombol dan dasar terpisah. Sakelar tidak ikut diekspor. Uji cetak untuk memastikan kecocokan sakelar.</p>
        <div className={styles.saveRow}><button type="button" onClick={()=>downloadBlob(JSON.stringify({version:1,settings,colors,fontAsset:fontAsset?.name===settings.font?fontAsset:null},null,2),"giftery-clicker.json","application/json")}>Simpan desain</button><button type="button" onClick={()=>designInput.current?.click()}>Muat desain</button></div>
      </section>
      {notice&&<div className={styles.notice} role="status">{notice}<button aria-label="Tutup pesan" onClick={()=>setNotice("")}>×</button></div>}
      <div className={styles.panelFoot}><span>Diproses di browser kamu.</span><button onClick={()=>{setSettings(initialDraft);setColors({});setView(defaultView);setIssue(null);setNotice("");scene.current?.reset();}}>Reset desain</button></div>
    </aside>
    <input ref={upload} type="file" accept=".png,.jpg,.jpeg,.webp,.svg" hidden onChange={e=>{void imageFile(e.target.files?.[0]);e.target.value="";}}/>
    <input ref={fontInput} type="file" accept=".ttf,.otf,.woff,.woff2" hidden onChange={e=>{void importFont(e.target.files?.[0]);e.target.value="";}}/>
    <input ref={designInput} type="file" accept=".json" hidden onChange={e=>{void importDesign(e.target.files?.[0]);e.target.value="";}}/>
  </div>;
}
