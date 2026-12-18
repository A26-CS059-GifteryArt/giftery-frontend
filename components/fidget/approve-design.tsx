"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { useRouter } from "next/navigation";
import { ApiError, createApiClient } from "@/lib/api/client.mjs";
import type { DesignSpec, ErrorDetail } from "@/lib/api/types";
import type { Part } from "@/lib/fidget/types";
import type { SceneHandle } from "./scene";
import styles from "./maker.module.css";

const api=createApiClient();

function export3mf(model: object, colors: Record<string,string>, singleSolid: boolean, signal: AbortSignal) {
  return new Promise<Blob>((resolve,reject)=>{
    const worker=new Worker("/fidget-runtime/worker.mjs",{type:"module"});
    const abort=()=>finish(signal.reason);
    const timeout=setTimeout(()=>finish(new Error("Ekspor 3MF melebihi batas waktu.")),30000);
    function finish(error?: Error, file?: Uint8Array<ArrayBuffer>) {
      clearTimeout(timeout);
      signal.removeEventListener("abort",abort);
      worker.terminate();
      if(file)resolve(new Blob([file],{type:"model/3mf"}));
      else reject(error);
    }
    signal.addEventListener("abort",abort,{once:true});
    worker.onerror=()=>finish(new Error("Ekspor 3MF gagal."));
    worker.onmessage=({data})=>data.file?finish(undefined,data.file):finish(new Error(data.error||"Ekspor 3MF gagal."));
    try { worker.postMessage({export:"3mf",model,colors,singleSolid}); }
    catch(error) { finish(error instanceof Error?error:new Error("Ekspor 3MF gagal.")); }
  });
}

type Props={
  spec: DesignSpec | null;
  model: {parts: Part[]} | null;
  colors: Record<string,string>;
  scene: RefObject<SceneHandle|null>;
  singleSolid?: boolean;
  onRecommendUv?: () => void;
  embedded?: boolean;
  secondaryAction?: ReactNode;
};

export function ApproveDesign({spec,model,colors,scene,singleSolid=false,onRecommendUv,embedded=false,secondaryAction}:Props) {
  const router=useRouter();
  const current=useRef<AbortController|null>(null);
  const revision=JSON.stringify(spec);
  const latest=useRef({revision,model});
  const [phase,setPhase]=useState("");
  const [failure,setFailure]=useState<{revision:string;message:string;details?:ErrorDetail[];recommendUv?:boolean}|null>(null);
  useLayoutEffect(()=>{latest.current={revision,model};},[revision,model]);
  useEffect(()=>()=>current.current?.abort(),[]);
  const error=failure?.revision===revision?failure:null;

  async function approve() {
    if(!spec||!model||current.current)return;
    const controller=new AbortController();
    current.current=controller;
    const {signal}=controller;
    setFailure(null);
    setPhase("Memvalidasi desain…");
    let navigating=false;
    const deadline=setTimeout(()=>controller.abort(new Error("Waktu tunggu habis. Coba lagi.")),90000);
    try {
      const validation=await api.validateDesign(spec,signal);
      if(!validation.valid||validation.resolvedCategory!==spec.category) {
        throw new ApiError("VALIDATION_ERROR","Desain belum lolos validasi.",422,
          validation.resolvedCategory==="CLICKER_2D_UV"?[{field:"category",recommendedCategory:"CLICKER_2D_UV"}]:undefined);
      }
      if(latest.current.revision!==revision||latest.current.model!==model) {
        throw new Error("Desain telah berubah. Tinjau dan setujui ulang.");
      }
      setPhase("Menyiapkan berkas produksi…");
      signal.throwIfAborted();
      const previewPng=await scene.current?.png();
      if(!previewPng)throw new Error("Pratinjau belum tersedia. Coba lagi.");
      signal.throwIfAborted();
      const model3mf=await export3mf(model,colors,singleSolid,signal);
      if(latest.current.revision!==revision||latest.current.model!==model) {
        throw new Error("Desain telah berubah. Tinjau dan setujui ulang.");
      }
      setPhase("Menyimpan desain final…");
      const final=await api.approveDesign(spec,{model3mf,previewPng},signal);
      router.push(`/desain/${final.designCode}`);
      navigating=true;
    }catch(problem) {
      if(signal.aborted&&signal.reason?.name==="AbortError")return;
      const details=problem instanceof ApiError?problem.details:undefined;
      setFailure({
        revision:problem instanceof ApiError?revision:latest.current.revision,message:problem instanceof Error?problem.message:"Desain gagal disetujui.",
        details,recommendUv:problem instanceof ApiError&&(problem.code==="COLOR_LIMIT_EXCEEDED_USE_2D"||
          details?.some(detail=>detail.recommendedCategory==="CLICKER_2D_UV")),
      });
    }finally {
      clearTimeout(deadline);
      if(!navigating)current.current=null;
      if(!navigating&&!(signal.aborted&&signal.reason?.name==="AbortError"))setPhase("");
    }
  }

  return <section className={embedded?styles.approveEmbedded:styles.stepContent} aria-label="Persetujuan desain">
    <p className={styles.hint}>Tinjau spesifikasi, varian, dan harga sebelum menyetujui. Desain yang sudah disetujui tidak dapat diubah.</p>
    <div className={styles.actionGroup}>
      <button className={styles.primary} type="button" disabled={!spec||!model||!!phase} onClick={()=>void approve()}>Setujui Desain</button>
      {secondaryAction}
    </div>
    {phase&&<p className={styles.hint} role="status">{phase}</p>}
    {error&&<div className={`${styles.warning} ${styles.approvalError}`} role="alert">
      <p>{error.message}</p>
      {error.details?.some(detail=>detail.message)&&<ul>{error.details.filter(detail=>detail.message).map((detail,i)=>
        <li key={i}><strong>{detail.field}</strong>: {detail.message}</li>)}</ul>}
      {error.recommendUv&&onRecommendUv&&<button type="button" className={styles.linkButton} onClick={onRecommendUv}>Lanjut ke Clicker 2D (UV)</button>}
    </div>}
  </section>;
}
