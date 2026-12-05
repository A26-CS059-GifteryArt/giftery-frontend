"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronDown, Minus, Plus, RotateCcw, LoaderCircle } from "lucide-react";
import { FidgetScene, type SceneHandle } from "./fidget/scene";
import { downloadBlob, fonts, rasterize } from "@/lib/fidget/artwork";
import { initialSettings, type Model, type ViewSettings } from "@/lib/fidget/types";
import { rupiah } from "@/lib/demo";
import { ColorPicker } from "./fidget/color-picker";
import styles from "./fidget/maker.module.css";

function Section({number,title,children}:{number:string;title:string;children:ReactNode}) {
  return <details className={styles.step}><summary><span>{number}</span><h2>{title}</h2><ChevronDown size={16}/></summary><div className={styles.stepContent}>{children}</div></details>;
}
const defaultView:ViewSettings={mode:"together",angle:"perspective",separation:18,slice:50,switch:false,grid:true};
const puzzleSizes = [[30,"Kecil"],[35,"Sedang"],[40,"Besar"]] as const;
export function PuzzleMaker(){
  const [word,setWord]=useState("GIFT"),[font,setFont]=useState(fonts[0]),[size,setSize]=useState(30);
  const [bodyStyles,setBodyStyles]=useState<("smooth"|"bubbly")[]>(Array(8).fill("smooth"));
  const [colorTarget,setColorTarget]=useState("key-0-cap");
  const [colors,setColors]=useState<Record<string,string>>({}),[selected,setSelected]=useState(0);
  const bodyStyle=bodyStyles[selected]||"smooth";
  const [view,setView]=useState(defaultView),[result,setResult]=useState<{key:string;model:Model}|null>(null);
  const [error,setError]=useState<{key:string;message:string}|null>(null),[notice,setNotice]=useState("");
  const [exporting,setExporting]=useState(false);
  const designInput=useRef<HTMLInputElement>(null);
  const scene=useRef<SceneHandle>(null),colorSection=useRef<HTMLDivElement>(null),exportWorker=useRef<Worker|null>(null);
  const key=JSON.stringify({word,font,size,bodyStyles}),model=result?.model||null;
  const ready=!!word&&result?.key===key,issue=error?.key===key?error.message:"";
  const fits=!!model&&model.width<=256&&model.depth<=256;
  useEffect(()=>{
    if(!word)return;
    let cancelled=false,worker:Worker|null=null;
    const timer=setTimeout(async()=>{
      try{
        const settings={...initialSettings,font,size,bodyStyles,shape:"square" as const};
        const rasters=[];for(const text of word)rasters.push(await rasterize({...settings,text}));
        if(cancelled)return;
        worker=new Worker("/fidget-runtime/worker.mjs",{type:"module"});
        worker.onmessage=({data})=>{if(cancelled)return;if(data.error)setError({key,message:data.error});else{setResult({key,model:data.model});setError(null);}worker?.terminate();};
        worker.onerror=()=>{if(!cancelled)setError({key,message:"Preview gagal dimuat. Coba kembali."});worker?.terminate();};
        worker.postMessage({rasters,settings});
      }catch(e){if(!cancelled)setError({key,message:(e as Error).message});}
    },220);
    return()=>{cancelled=true;clearTimeout(timer);worker?.terminate();};
  },[word,font,size,bodyStyles,key]);
  useEffect(()=>()=>exportWorker.current?.terminate(),[]);
  function pick(id:string){
    setColorTarget(id);
    const match=id.match(/^key-(\d+)-/);if(match)setSelected(Number(match[1]));
    const section=colorSection.current?.closest("details");if(section)section.open=true;
    colorSection.current?.scrollIntoView({behavior:"smooth",block:"nearest"});
  }
  async function exportFile(format:"stl"|"3mf"){
    if(!ready||!model||!fits||exporting)return;
    setExporting(true);setNotice("");const worker=new Worker("/fidget-runtime/worker.mjs",{type:"module"});exportWorker.current=worker;
    worker.onmessage=({data})=>{if(data.error)setNotice(data.error);else downloadBlob(data.file,`giftery-puzzle.${format==="stl"?"zip":"3mf"}`,format==="stl"?"application/zip":"model/3mf");setExporting(false);worker.terminate();};
    worker.onerror=()=>{setNotice("Ekspor gagal. Coba lagi.");setExporting(false);worker.terminate();};worker.postMessage({export:format,model,colors});
  }
  async function loadDesign(file?:File){
    if(!file)return;
    try{
      if(file.size>100000)throw new Error();
      const d=JSON.parse(await file.text());
      if(d.version!==1||d.type!=="puzzle"||typeof d.word!=="string"||!/^[A-Z0-9]{1,8}$/.test(d.word)||!fonts.includes(d.font)||!puzzleSizes.some(([value])=>value===d.size))throw new Error();
      if(d.bodyStyle!==undefined&&!["smooth","bubbly"].includes(d.bodyStyle))throw new Error();
      const palette:Record<string,string>={};
      for(const [id,color] of Object.entries(d.colors||{}))if(/^(housing|key-[0-7]-(cap|art-0))$/.test(id)&&typeof color==="string"&&/^#[a-f0-9]{6}$/i.test(color))palette[id]=color;
      if(d.bodyStyles!==undefined&&(!Array.isArray(d.bodyStyles)||d.bodyStyles.length>8||d.bodyStyles.some((v:unknown)=>v!=="smooth"&&v!=="bubbly")))throw new Error();
      setBodyStyles(Array.from({length:8},(_,i)=>d.bodyStyles?.[i]||d.bodyStyle||"smooth"));setWord(d.word);setFont(d.font);setSize(d.size);setColors(palette);setSelected(0);setNotice("Desain berhasil dimuat.");
    }catch{setNotice("File desain puzzle tidak valid.");}
  }
  const colorInput=(id:string,label:string)=><ColorPicker label={label} active={id===colorTarget} value={colors[id]||model?.parts.find(p=>p.id===id)?.color||"#ffffff"} onChange={value=>setColors(c=>({...c,[id]:value}))}/>;
  return <div className={styles.maker}>
    <section className={styles.workspace} aria-label="Preview Puzzle Keycap">
      <div className={styles.viewHeader}><span><i/>PUZZLE KEYCAP <span className={styles.small}>/ LIVE 3D</span></span><div className={styles.tools}><button aria-label="Perkecil" onClick={()=>scene.current?.zoom(1.18)}><Minus size={16}/></button><button aria-label="Perbesar" onClick={()=>scene.current?.zoom(.85)}><Plus size={16}/></button><button aria-label="Reset kamera" onClick={()=>scene.current?.reset()}><RotateCcw size={16}/></button></div></div>
      <div className={styles.canvas}>
        <FidgetScene ref={scene} model={word?model:null} colors={colors} view={view} onPick={pick}/>
        <div className={styles.viewTabs}>{([['together','Dirakit'],['apart','Terpisah']] as const).map(([mode,label])=><button key={mode} aria-pressed={view.mode===mode} onClick={()=>setView(v=>({...v,mode}))}>{label}</button>)}</div>
        {(!ready||issue)&&<div className={styles.status} role={issue?"alert":"status"}>{issue||(!word?"Ketik nama untuk mulai.":<><LoaderCircle size={16} className={styles.spin}/>Membentuk tombol…</>)}</div>}
        <div className={styles.canvasFooter}><span>Geser untuk memutar · Scroll untuk zoom</span><span>{ready&&model?`Rakitan ${model.width.toFixed(1)} × ${model.depth.toFixed(1)} × ${(model.fit.capBottom+model.fit.plateThickness).toFixed(1)} mm`:"Satuan milimeter"}</span></div>
      </div>
      <div className={styles.workspaceFoot}><span>{word.length} tombol · {word.length} switch MX</span><span>Bambu Lab A1 · 256 × 256 mm</span></div>
    </section>
    <aside className={styles.panel}>
      <header className={styles.intro}><p>PUZZLE MAKER</p><h1>Puzzle Keycap</h1><span>Rangkai namamu, pilih warna favoritmu.</span></header>
      <Section number="01" title="Nama & font">
        <label className={styles.textLabel}>Nama atau inisial <span>{word.length}/8</span><input aria-label="Nama puzzle" maxLength={8} value={word} placeholder="GIFT" onChange={e=>{setWord(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,8));setSelected(0);}}/></label>
        <p className={styles.hint}>1–8 huruf atau angka, satu tombol per karakter.</p>
        <div className={styles.fontGrid}>{fonts.map(f=><button key={f} aria-pressed={font===f} onClick={()=>setFont(f)} style={{fontFamily:`"${f}"`}}><strong>Aa</strong><span>{f.replace("Giftery ","")}</span></button>)}</div>
      </Section>
      <Section number="02" title="Ukuran & casing">
        <div className={styles.tabs}>{puzzleSizes.map(([value,label])=><button key={value} aria-pressed={size===value} onClick={()=>setSize(value)}>{label}</button>)}</div>
        <div className={styles.tabs}>{Array.from(word).map((letter,i)=><button key={i} aria-label={`Casing tombol ${i+1}: ${letter}`} aria-pressed={selected===i} onClick={()=>setSelected(i)}>{letter}<small> {i+1}</small></button>)}</div>
        <div className={styles.tabs}>{([['smooth','Smooth'],['bubbly','Bubbly']] as const).map(([value,label])=><button key={value} aria-pressed={bodyStyle===value} onClick={()=>setBodyStyles(previous=>previous.map((style,i)=>i===selected?value:style))}>{label}</button>)}</div>
      </Section>
      <Section number="03" title="Warna tombol">
        <div ref={colorSection} className={styles.shapes}>{Array.from(word).map((letter,i)=><button key={i} aria-pressed={selected===i} onClick={()=>{setSelected(i);setColorTarget(`key-${i}-cap`);}}><span>{letter}</span>Tombol {i+1}</button>)}</div>
        {word&&<div className={styles.colors}>{colorInput(`key-${selected}-cap`,`Tombol ${selected+1}`)}{colorInput(`key-${selected}-art-0`,"Huruf")}{colorInput("housing","Casing")}</div>}
        <button className={styles.linkButton} onClick={()=>setColors({})}>Kembalikan warna pastel</button>
      </Section>
      <Section number="04" title="Preview">
        <div className={styles.tabs}>{([['perspective','Perspektif'],['top','Atas'],['bottom','Bawah']] as const).map(([angle,label])=><button key={angle} aria-pressed={view.angle===angle} onClick={()=>setView(v=>({...v,angle}))}>{label}</button>)}</div>
        <label className={styles.toggle}><input role="switch" type="checkbox" checked={view.switch} onChange={e=>setView(v=>({...v,switch:e.target.checked}))}/><span>Tampilkan referensi switch MX</span><small>{view.switch?"Aktif":"Nonaktif"}</small></label>
        <p className={styles.hint}>Pilih Terpisah untuk memeriksa switch.</p>
        <label className={styles.toggle}><input role="switch" type="checkbox" checked={view.grid} onChange={e=>setView(v=>({...v,grid:e.target.checked}))}/><span>Tampilkan grid</span><small>{view.grid?"Aktif":"Nonaktif"}</small></label>
      </Section>
      <Section number="05" title="Simpan & unduh">
        <p className={styles.label}>Harga demo <span>{rupiah(word.length*12000)}</span></p>
        {model&&!fits&&<p role="alert" className={styles.warning}>Rangkaian melebihi plate A1. Pilih ukuran lebih kecil atau kurangi huruf.</p>}
        <button className={styles.primary} disabled={!ready||!fits||exporting} onClick={()=>void exportFile("3mf")}>{exporting?"Menyiapkan…":"Unduh 3MF berwarna"}</button>
        <div className={styles.exportRow}><button disabled={!ready||!fits||exporting} onClick={()=>void exportFile("stl")}>STL (.zip)</button><button disabled={!ready} onClick={async()=>{const blob=await scene.current?.png();if(blob)downloadBlob(blob,"giftery-puzzle.png","image/png");}}>Preview PNG</button></div>
        <button className={styles.linkButton} disabled={!ready} onClick={()=>downloadBlob(JSON.stringify({version:1,type:"puzzle",word,font,size,bodyStyles,colors},null,2),"giftery-puzzle.json","application/json")}>Simpan desain (.json)</button>
        <button className={styles.linkButton} onClick={()=>designInput.current?.click()}>Muat desain (.json)</button>
        <p className={styles.hint}>Cap terpisah, satu casing bersama. Uji cetak untuk memastikan kecocokan switch.</p>
      </Section>
      {notice&&<p role="status" className={styles.warning}>{notice}</p>}
      <div className={styles.panelFoot}><span>Diproses di browser kamu.</span><button onClick={()=>{setBodyStyles(Array(8).fill("smooth"));setWord("GIFT");setFont(fonts[0]);setSize(30);setColors({});setSelected(0);setView(defaultView);setNotice("");}}>Reset desain</button></div>
    </aside>
    <input ref={designInput} type="file" accept=".json" hidden onChange={e=>{void loadDesign(e.target.files?.[0]);e.target.value="";}}/>
  </div>;
}
