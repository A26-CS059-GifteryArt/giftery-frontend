"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ArrowDownToLine, ChevronDown, Minus, Plus, RotateCcw, LoaderCircle } from "lucide-react";
import { FidgetScene, type SceneHandle } from "./fidget/scene";
import { downloadBlob, fonts, rasterize } from "@/lib/fidget/artwork";
import { resolvePuzzleCasings } from "@/lib/fidget/catalog-geometry.mjs";
import { canChangeFilamentColor } from "@/lib/fidget/clicker-colors.mjs";
import { isPuzzleText, puzzleSpec } from "@/lib/fidget/puzzle-spec.mjs";
import { initialSettings, type Model, type ViewSettings } from "@/lib/fidget/types";
import { rupiah } from "@/lib/demo";
import { ColorPicker } from "./fidget/color-picker";
import { CatalogMappings, CatalogStatus, useCatalog } from "./fidget/catalog";
import { KeycapAssistant } from "./fidget/keycap-assistant";
import { ApproveDesign } from "./fidget/approve-design";
import type { KeycapDraft } from "@/lib/api/types";
import type { DesignTemplate } from "@/lib/design-templates.mjs";
import styles from "./fidget/maker.module.css";

function Section({number,title,children}:{number:string;title:string;children:ReactNode}) {
  return <details className={styles.step}><summary><span>{number}</span><h2>{title}</h2><ChevronDown size={16}/></summary><div className={styles.stepContent}>{children}</div></details>;
}
const defaultView:ViewSettings={mode:"together",angle:"perspective",separation:18,slice:50,switch:false,grid:true};
const puzzleSizes = [[30,"Kecil"],[35,"Sedang"],[40,"Besar"]] as const;
const casingStyles = [["smooth","Smooth"],["bubbly","Bubbly"]] as const;
const casingLabels = {smooth:"Halus",bubbly:"Membulat"};
export function PuzzleMaker({initialTemplate}:{initialTemplate?:DesignTemplate} = {}){
  const {status,options,mappings}=useCatalog("PUZZLE_KEYCAP");
  const rules=options?.keycapRules;
  const [name,setWord]=useState(initialTemplate?.settings.text??"GIFT"),[chosenFont,setFont]=useState(initialTemplate?.settings.font??fonts[0]),[chosenSize,setSize]=useState(initialTemplate?.settings.size??30);
  const [chosenStyles,setBodyStyles]=useState<("smooth"|"bubbly"|undefined)[]>(()=>initialTemplate?.bodyStyles.slice()??[]);
  const [aiDraftLogId,setAiDraftLogId]=useState<string>();
  const maxLength=Math.min(8,Math.max(1,rules?.maxLength??8));
  const word=isPuzzleText(name,maxLength)?name:"";
  const supportedFonts=fonts.filter(font=>rules?.supportedFonts.includes(font.replace("Giftery ","")));
  const fontChoices=supportedFonts.length?supportedFonts:fonts;
  const supportedSizes=puzzleSizes.filter(([,label])=>rules?.sizes.includes(label));
  const sizeChoices=supportedSizes.length?supportedSizes:puzzleSizes;
  const styleChoices=useMemo(()=>{
    const supported=casingStyles.filter(([,label])=>rules?.casingStyles.includes(label));
    return supported.length?supported:casingStyles;
  },[rules]);
  const font=fontChoices.includes(chosenFont)?chosenFont:fontChoices[0];
  const size=sizeChoices.some(([value])=>value===chosenSize)?chosenSize:sizeChoices[0][0];
  const bodyStyles=useMemo(()=>resolvePuzzleCasings(chosenStyles,styleChoices[0][0]),[chosenStyles,styleChoices]);
  const availableMappings=mappings?.filter(mapping=>mapping.variantKey===`KEYCAP_${word.length}`);
  const [colorTarget,setColorTarget]=useState("key-0-cap");
  const [colors,setColors]=useState<Record<string,string>>(()=>({...initialTemplate?.colors})),[selectedIndex,setSelected]=useState(0);
  const selected=Math.min(selectedIndex,Math.max(0,word.length-1));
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
        worker.onerror=()=>{if(!cancelled)setError({key,message:"Pratinjau gagal dimuat. Coba lagi."});worker?.terminate();};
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
    if(!file||status==="loading")return;
    try{
      if(file.size>100000)throw new Error();
      const d=JSON.parse(await file.text());
      if(d.version!==1||d.type!=="puzzle"||!isPuzzleText(d.word,maxLength)||!fontChoices.includes(d.font)||!sizeChoices.some(([value])=>value===d.size))throw new Error();
      if(d.bodyStyle!==undefined&&!["smooth","bubbly"].includes(d.bodyStyle))throw new Error();
      const palette:Record<string,string>={};
      for(const [id,color] of Object.entries(d.colors||{}))if(/^(housing|key-[0-7]-(cap|art-0))$/.test(id)&&typeof color==="string"&&/^#[a-f0-9]{6}$/i.test(color))palette[id]=color;
      if(d.bodyStyles!==undefined&&(!Array.isArray(d.bodyStyles)||d.bodyStyles.length>8||d.bodyStyles.some((v:unknown)=>v!=="smooth"&&v!=="bubbly")))throw new Error();
      setBodyStyles(Array.from({length:8},(_,i)=>d.bodyStyles?.[i]||d.bodyStyle||"smooth"));setWord(d.word);setFont(d.font);setSize(d.size);setColors(palette);setSelected(0);setAiDraftLogId(undefined);setNotice("Desain berhasil dimuat.");
    }catch{setNotice("File desain puzzle tidak valid.");}
  }
  const colorFor=(id:string)=>colors[id]||model?.parts.find(p=>p.id===id)?.color||"#ffffff";
  function changeColor(id:string,value:string){
    const letters=Array.from(word,(_,i)=>({id:`key-${i}-art-0`,color:"#ffffff"}));
    if(id.endsWith("-art-0")&&!canChangeFilamentColor(letters,colors,id,value,4))return;
    setColors(previous=>({...previous,[id]:value}));
  }
  const colorInput=(id:string,label:string)=><ColorPicker label={label} palette={options?.filamentColors} active={id===colorTarget} value={colorFor(id)} onChange={value=>changeColor(id,value)}/>;
  const spec=ready?puzzleSpec({text:word,fontName:font,size:puzzleSizes.find(([value])=>value===size)![1],casingStyles:bodyStyles,colorFor}):null;
  const currentDraft:KeycapDraft|null=useMemo(()=>{
    if(!word)return null;
    const parts=ready?model?.parts:undefined;
    const hex=(value:string|undefined):string|undefined=>typeof value==="string"&&/^#[0-9a-f]{6}$/i.test(value)?value.toUpperCase():undefined;
    const sizeLabel=puzzleSizes.find(([value])=>value===size)?.[1];
    const fontName=font.replace(/^Giftery\s+/,"") as KeycapDraft["fontName"];
    return {
      text:word,
      fontName,
      size:sizeLabel,
      baseColorHex:hex(colors.housing??parts?.find(p=>p.id==="housing")?.color),
      letters:Array.from(word,(character,i)=>({
        character,
        textColorHex:hex(colors[`key-${i}-art-0`]??parts?.find(p=>p.id===`key-${i}-art-0`)?.color),
        bodyColorHex:hex(colors[`key-${i}-cap`]??parts?.find(p=>p.id===`key-${i}-cap`)?.color),
        casingStyle:bodyStyles[i]==="bubbly"?"Bubbly":"Smooth",
      })),
    };
  },[word,font,size,bodyStyles,colors,model,ready]);
  function applyDraft(draft:KeycapDraft,logId:string){
    const nextWord=isPuzzleText(draft.text,maxLength)?draft.text!:word;
    const nextFont=fontChoices.find(value=>value===`Giftery ${draft.fontName}`);
    const nextSize=sizeChoices.find(([,label])=>label===draft.size);
    const nextLetters=Array.isArray(draft.letters)?draft.letters:[];
    const validColor=(color:unknown):color is string=>typeof color==="string"&&/^#[0-9a-f]{6}$/i.test(color);
    const palette:Record<string,string>={};
    if(validColor(draft.baseColorHex))palette.housing=draft.baseColorHex;
    const styles=Array.from(nextWord,(character,i)=>{
      const letter=nextLetters[i];
      if(letter?.character!==character)return undefined;
      if(validColor(letter.textColorHex))palette[`key-${i}-art-0`]=letter.textColorHex;
      if(validColor(letter.bodyColorHex))palette[`key-${i}-cap`]=letter.bodyColorHex;
      return styleChoices.find(([,label])=>label===letter.casingStyle)?.[0];
    });
    if(isPuzzleText(draft.text,maxLength))setWord(nextWord);
    if(nextFont)setFont(nextFont);
    if(nextSize)setSize(nextSize[0]);
    setBodyStyles(previous=>Array.from({length:8},(_,i)=>styles[i]??previous[i]));
    setColors(previous=>({...previous,...palette}));setSelected(0);setColorTarget("key-0-cap");
    setAiDraftLogId(logId);setNotice("Draf diterapkan. Tinjau desain sebelum menyetujui.");
  }
  function saveDesign(){
    if(!spec)return;
    downloadBlob(JSON.stringify({version:1,type:"puzzle",word,font,size,bodyStyles,colors,spec},null,2),"giftery-puzzle.json","application/json");
  }
  return <div className={styles.maker}>
    <section className={styles.workspace} aria-label="Pratinjau Puzzle Keycap">
      <div className={styles.viewHeader}><span><i/>PUZZLE KEYCAP <span className={styles.small}>/ PRATINJAU 3D</span></span><div className={styles.tools}><button aria-label="Perkecil" onClick={()=>scene.current?.zoom(1.18)}><Minus size={16}/></button><button aria-label="Perbesar" onClick={()=>scene.current?.zoom(.85)}><Plus size={16}/></button><button aria-label="Atur ulang kamera" onClick={()=>scene.current?.reset()}><RotateCcw size={16}/></button></div></div>
      <div className={styles.canvas}>
        <FidgetScene ref={scene} model={word?model:null} colors={colors} view={view} onPick={pick}/>
        <div className={styles.viewTabs}>{([['together','Dirakit'],['apart','Terpisah']] as const).map(([mode,label])=><button key={mode} aria-pressed={view.mode===mode} onClick={()=>setView(v=>({...v,mode}))}>{label}</button>)}</div>
        {(!ready||issue)&&<div className={styles.status} role={issue?"alert":"status"}>{issue||(!word?"Ketik nama untuk mulai.":<><LoaderCircle size={16} className={styles.spin}/>Membentuk tombol…</>)}</div>}
        <div className={styles.canvasFooter}><span>Geser untuk memutar · Gulir untuk memperbesar</span><span>{ready&&model?`Rakitan ${model.width.toFixed(1)} × ${model.depth.toFixed(1)} × ${(model.fit.capBottom+model.fit.plateThickness).toFixed(1)} mm`:"Satuan milimeter"}</span></div>
      </div>
      <div className={styles.workspaceFoot}><span>{word.length} tombol · {word.length} sakelar MX</span><span>Bambu Lab A1 · 256 × 256 mm</span></div>
    </section>
    <aside className={styles.panel}>
      <header className={styles.intro}><p>STUDIO PUZZLE KEYCAP</p><h1>Puzzle Keycap</h1><span>Rangkai namamu, pilih warna favoritmu.</span></header>
      <CatalogStatus status={status}/>
      <KeycapAssistant currentDraft={currentDraft} onApply={applyDraft}/>
      <Section number="01" title="Nama & jenis huruf">
        <label className={styles.textLabel}>Nama atau inisial <span>{name.length}/{maxLength}</span><input aria-label="Nama puzzle" aria-invalid={!word} aria-describedby="puzzle-text-hint" value={name} placeholder="GIFT" onChange={e=>{setWord(e.target.value.toUpperCase());setSelected(0);}}/></label>
        <p id="puzzle-text-hint" className={word?styles.hint:styles.warning}>Masukkan 1–{maxLength} huruf A–Z atau angka 0–9, satu tombol per karakter.</p>
        <div className={styles.fontGrid}>{fontChoices.map(f=><button key={f} aria-pressed={font===f} onClick={()=>setFont(f)} style={{fontFamily:`"${f}"`}}><strong>Aa</strong><span>{f.replace("Giftery ","")}</span></button>)}</div>
      </Section>
      <Section number="02" title="Ukuran & bentuk tombol">
        <div className={styles.tabs}>{sizeChoices.map(([value,label])=><button key={value} aria-pressed={size===value} onClick={()=>setSize(value)}>{label}</button>)}</div>
        <div className={styles.tabs}>{Array.from(word).map((letter,i)=><button key={i} aria-label={`Bentuk tombol ${i+1}: ${letter}`} aria-pressed={selected===i} onClick={()=>setSelected(i)}>{letter}<small> {i+1}</small></button>)}</div>
        <div className={styles.tabs}>{casingStyles.map(choice=>{
          const [value]=choice,available=styleChoices.includes(choice),active=bodyStyle===value;
          return (available||active)&&<button key={value} aria-pressed={active} disabled={!available} onClick={()=>setBodyStyles(previous=>Array.from({length:8},(_,i)=>i===selected?value:previous[i]))}>{casingLabels[value]}{!available&&" (di luar katalog)"}</button>;
        })}</div>
      </Section>
      <Section number="03" title="Warna tombol">
        <div ref={colorSection} className={styles.shapes}>{Array.from(word).map((letter,i)=><button key={i} aria-pressed={selected===i} onClick={()=>{setSelected(i);setColorTarget(`key-${i}-cap`);}}><span>{letter}</span>Tombol {i+1}</button>)}</div>
        {word&&<div className={styles.colors}>{colorInput(`key-${selected}-cap`,`Latar tombol ${selected+1}`)}{colorInput(`key-${selected}-art-0`,`Huruf tombol ${selected+1}`)}{colorInput("housing","Dasar bersama")}</div>}
        <p className={styles.hint}>Maksimal 4 warna untuk huruf.</p>
        <button className={styles.linkButton} onClick={()=>setColors({})}>Kembalikan warna pastel</button>
      </Section>
      <Section number="04" title="Pratinjau">
        <div className={styles.tabs}>{([['perspective','Perspektif'],['top','Atas'],['bottom','Bawah']] as const).map(([angle,label])=><button key={angle} aria-pressed={view.angle===angle} onClick={()=>setView(v=>({...v,angle}))}>{label}</button>)}</div>
        <label className={styles.toggle}><input role="switch" type="checkbox" checked={view.switch} onChange={e=>setView(v=>({...v,switch:e.target.checked}))}/><span>Tampilkan referensi sakelar MX</span><small>{view.switch?"Aktif":"Nonaktif"}</small></label>
        <p className={styles.hint}>Pilih Terpisah untuk memeriksa sakelar.</p>
        <label className={styles.toggle}><input role="switch" type="checkbox" checked={view.grid} onChange={e=>setView(v=>({...v,grid:e.target.checked}))}/><span>Tampilkan kisi</span><small>{view.grid?"Aktif":"Nonaktif"}</small></label>
      </Section>
      <section className={styles.actionCard} aria-label="Simpan, unduh, dan persetujuan desain">
        {availableMappings ? <CatalogMappings mappings={availableMappings}/> : <p className={styles.label}>Harga demo <span>{rupiah(word.length*12000)}</span></p>}
        {ready&&!fits&&<p role="alert" className={styles.warning}>Rangkaian melebihi pelat A1. Pilih ukuran lebih kecil atau kurangi huruf.</p>}
        <hr className={styles.actionDivider}/>
        <ApproveDesign
          embedded
          spec={spec&&fits?{...spec,aiDraftLogId}:null}
          model={model}
          colors={colors}
          scene={scene}
          secondaryAction={<button className={styles.secondary} type="button" disabled={!ready||!fits||exporting} onClick={()=>void exportFile("3mf")}>{exporting?<LoaderCircle size={17} className={styles.spin}/>:<ArrowDownToLine size={17}/>}{exporting?"Menyiapkan…":"Unduh 3MF berwarna"}</button>}
        />
        <div className={styles.exportRow}><button type="button" disabled={!ready||!fits||exporting} onClick={()=>void exportFile("stl")}><ArrowDownToLine size={15}/>STL (.zip)</button><button type="button" disabled={!ready} onClick={async()=>{const blob=await scene.current?.png();if(blob)downloadBlob(blob,"giftery-puzzle.png","image/png");}}><ArrowDownToLine size={15}/>Pratinjau PNG</button></div>
        <p className={styles.hint}>Tutup tombol terpisah, satu dasar bersama. Uji cetak untuk memastikan kecocokan sakelar.</p>
        <div className={styles.saveRow}><button type="button" disabled={!ready} onClick={saveDesign}>Simpan desain (.json)</button><button type="button" disabled={status==="loading"} onClick={()=>designInput.current?.click()}>Muat desain (.json)</button></div>
      </section>
      {notice&&<p role="status" className={styles.warning}>{notice}</p>}
      <div className={styles.panelFoot}><span>Diproses di browser kamu.</span><button onClick={()=>{setBodyStyles([]);setWord("GIFT");setFont(fonts[0]);setSize(30);setColors({});setSelected(0);setView(defaultView);setAiDraftLogId(undefined);setNotice("");}}>Reset desain</button></div>
    </aside>
    <input ref={designInput} type="file" accept=".json" hidden onChange={e=>{void loadDesign(e.target.files?.[0]);e.target.value="";}}/>
  </div>;
}
