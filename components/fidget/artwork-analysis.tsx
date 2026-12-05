"use client";

import { useEffect, useState } from "react";
import { createApiClient } from "@/lib/api/client.mjs";
import type { ArtworkUpload } from "@/lib/api/types";
import styles from "./maker.module.css";

const api=createApiClient();
type Analysis={status:"ready";data:ArtworkUpload}|{status:"error";message:string};

export function useArtworkAnalysis(image:string|null,name:string,strip:boolean) {
  const [result,setResult]=useState<{key:object;analysis:Analysis}|null>(null);
  const [request,setRequest]=useState({image,name,strip});
  if(request.image!==image||request.name!==name||request.strip!==strip)setRequest({image,name,strip});
  useEffect(()=>{
    if(!request.image||!api.configured)return;
    const controller=new AbortController();
    const deadline=setTimeout(()=>controller.abort(),15000);
    let active=true;
    void (async()=>{
      try {
        const blob=await (await fetch(request.image!,{signal:controller.signal})).blob();
        const extension=({"image/png":"png","image/jpeg":"jpg","image/webp":"webp","image/svg+xml":"svg"} as Record<string,string>)[blob.type];
        const file=new File([blob],request.name||`gambar.${extension||"png"}`,{type:blob.type});
        const data=await api.uploadArtwork(file,request.strip,controller.signal);
        if(active)setResult({key:request,analysis:{status:"ready",data}});
      }catch(error){
        if(active)setResult({key:request,analysis:{status:"error",message:controller.signal.aborted?"Analisis gambar melebihi batas waktu.":error instanceof Error?error.message:"Analisis gambar gagal."}});
      }finally{clearTimeout(deadline);}
    })();
    return()=>{active=false;clearTimeout(deadline);controller.abort();};
  },[request]);
  if(!image)return {status:"empty"} as const;
  if(!api.configured)return {status:"error",message:"Alamat API belum dikonfigurasi."} as const;
  return result?.key===request?result.analysis:{status:"loading"} as const;
}

export function ArtworkAnalysisStatus({analysis,showRecommendation=true}:{analysis:ReturnType<typeof useArtworkAnalysis>;showRecommendation?:boolean}) {
  if(analysis.status==="loading")return <p role="status" className={styles.hint}>Mengunggah dan menganalisis gambar…</p>;
  if(analysis.status==="error")return <p role="status" className={styles.warning}>{analysis.message} Pratinjau lokal tetap tersedia.</p>;
  if(analysis.status==="ready")return <div role="status">
    <p className={styles.hint}>Gambar dianalisis: {analysis.data.detectedColorCount} warna · {analysis.data.widthPx} × {analysis.data.heightPx} piksel.</p>
    {showRecommendation&&<p className={styles.hint}>{analysis.data.eligibleFor3D?"Jumlah warna gambar memenuhi batas 3D.":"Jumlah warna gambar melebihi batas 3D."} Saran: {analysis.data.recommendedCategory==="CLICKER_2D_UV"?"Clicker 2D (UV)":"Clicker 3D"}.</p>}
    <div className={styles.analysisColors} aria-label="Warna dominan">{analysis.data.dominantColors.map((color,i)=><span key={i} title={color} style={{background:color}}/>)}</div>
  </div>;
  return null;
}
