"use client";

import { useEffect, useRef, useState } from "react";
import { Sparkles } from "lucide-react";
import { ApiError, createApiClient } from "@/lib/api/client.mjs";
import { aiKeycapTemplates } from "@/lib/design-templates.mjs";
import type { KeycapDraft, KeycapDraftResult } from "@/lib/api/types";
import styles from "./maker.module.css";

const api=createApiClient();
const manualMessage="Asisten AI sedang tidak tersedia. Silakan lengkapi konfigurasi keycap secara manual.";

export function KeycapAssistant({currentDraft,onApply}:{currentDraft?:KeycapDraft|null;onApply:(draft:KeycapDraft,logId:string)=>void}) {
  const dialog=useRef<HTMLDialogElement>(null);
  const pending=useRef<AbortController|null>(null);
  const previous=useRef<KeycapDraft|null>(null);
  const [prompt,setPrompt]=useState("");
  const [busy,setBusy]=useState(false);
  const [result,setResult]=useState<KeycapDraftResult|null>(null);
  const [error,setError]=useState("");
  const [fallback,setFallback]=useState("");
  useEffect(()=>()=>pending.current?.abort(),[]);

  const summaryHeading=result?.intent==="OUT_OF_SCOPE"
    ?"Informasi Asisten"
    :result?.intent==="ASK_RECOMMENDATION"
      ?"Rekomendasi Desain"
      :"Ringkasan draf";

  async function draft() {
    if(!prompt.trim()||pending.current)return;
    const controller=new AbortController();
    pending.current=controller;
    const deadline=setTimeout(()=>controller.abort(new Error(manualMessage)),20000);
    setBusy(true);setResult(null);setError("");setFallback("");
    try {
      const next=await api.keycapDraft(prompt.trim(),previous.current,controller.signal,aiKeycapTemplates());
      if(next.fallbackManual)setFallback(next.message||manualMessage);
      else {
        if(next.draft)previous.current=next.draft;
        setResult(next);
      }
    }catch(problem) {
      if(controller.signal.aborted) {
        if(controller.signal.reason?.name!=="AbortError")setFallback(manualMessage);
      }else if(problem instanceof ApiError&&(problem.status===404||problem.code==="AI_SERVICE_UNAVAILABLE"||problem.code==="API_UNREACHABLE"||problem.code==="API_UNCONFIGURED")) {
        setFallback(manualMessage);
      }else setError(problem instanceof Error?problem.message:"Draf gagal dibuat. Coba lagi.");
    }finally {
      clearTimeout(deadline);
      if(pending.current===controller){pending.current=null;setBusy(false);}
    }
  }

  return <>
    <button type="button" className={`${styles.primary} ${styles.assistantTrigger}`} onClick={()=>{
      previous.current=currentDraft??null;setResult(null);setError("");setFallback("");
      dialog.current?.showModal();
    }}><Sparkles size={17} aria-hidden/><span>Buat draf dengan AI</span></button>
    <dialog ref={dialog} className={styles.assistantDrawer} aria-labelledby="keycap-ai-title" onClose={()=>{
      pending.current?.abort();pending.current=null;setBusy(false);
    }}>
      <div className={styles.assistantHeader}>
        <h2 id="keycap-ai-title">Asisten AI Keycap</h2>
        <button type="button" className={styles.linkButton} onClick={()=>dialog.current?.close()} aria-label="Tutup asisten AI">Tutup ×</button>
      </div>
      <form onSubmit={event=>{event.preventDefault();void draft();}}>
        <label className={styles.textLabel}>Ceritakan keycap yang kamu inginkan
          <textarea value={prompt} onChange={event=>setPrompt(event.target.value)} rows={3} placeholder="Buatkan keycap nama ADAM warna biru putih."/>
        </label>
        <button className={styles.primary} disabled={!prompt.trim()||busy}>{busy?"Membuat draf…":"Buat draf"}</button>
      </form>
      {busy&&<p className={styles.hint} role="status">Asisten sedang menyusun draf.</p>}
      {error&&<p className={styles.warning} role="alert">{error}</p>}
      {fallback&&<div className={styles.warning} role="status">
        <p>{fallback}</p><button type="button" className={styles.linkButton} onClick={()=>dialog.current?.close()}>Lanjutkan secara manual</button>
      </div>}
      {result&&<div className={styles.assistantResult} aria-live="polite">
        {result.summary&&<><h3>{summaryHeading}</h3><p>{result.summary}</p></>}
        {!!result.clarifications?.length&&<><h3>Perlu diklarifikasi</h3><ul>{result.clarifications.map(({field,question},i)=>
          <li key={`${field}-${i}`}>{question}</li>)}</ul></>}
        {result.draft&&<button type="button" className={styles.primary} onClick={()=>{
          if(result.draft)onApply(result.draft,result.aiDraftLogId);
          dialog.current?.close();
        }}>Terapkan ke Editor</button>}
      </div>}
    </dialog>
  </>;
}
