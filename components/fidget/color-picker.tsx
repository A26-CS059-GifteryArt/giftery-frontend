"use client";
import { useState } from "react";
import type { FilamentColor } from "@/lib/api/types";
import styles from "./maker.module.css";
export const filamentColors = [
  ["#ffffff","Putih"],["#20242b","Hitam"],["#2458e9","Biru"],["#e34b4b","Merah"],
  ["#f4c542","Kuning"],["#58ad86","Hijau"],["#efa4b8","Pink"],["#ad8ce8","Ungu"],
];
export function ColorPicker({label,value,onChange,active=false,palette,hint,error}:{label:string;value:string;onChange:(value:string)=>void;active?:boolean;palette?:FilamentColor[];hint?:string;error?:string}){
  const [custom,setCustom]=useState(false);
  const swatches=palette?.filter(({hex})=>/^#[0-9a-f]{6}$/i.test(hex)).map(({hex,name})=>[hex.toLowerCase(),name])??filamentColors;
  return <details className={styles.palettePicker} open={active}><summary><i style={{background:value}}/>{label}<span>{value.toUpperCase()}</span></summary>
    {hint&&<p className={styles.hint}>{hint}</p>}
    {error&&<p className={styles.warning} role="status">{error}</p>}
    <div className={styles.filaments}>{swatches.map(([color,name])=><button key={name} type="button" aria-label={`${label}: ${name}`} aria-pressed={value.toLowerCase()===color} onClick={()=>onChange(color)}><i style={{background:color}}/><span>{name}</span></button>)}</div>
    <button type="button" className={styles.linkButton} aria-expanded={custom} onClick={()=>setCustom(!custom)}>Warna khusus {custom?"−":"+"}</button>
    {custom&&<label className={styles.customColor}><input type="color" aria-label={`${label}: warna khusus`} value={value} onChange={e=>onChange(e.target.value)}/>Pilih warna sendiri</label>}
  </details>;
}
