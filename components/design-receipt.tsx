import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { CopyCode } from "@/components/previews";
import { Eyebrow, PageIntro } from "@/components/ui";
import ProductVisual from "@/components/product-visual";
import { ApiError, createApiClient } from "@/lib/api/client.mjs";
import { rupiah } from "@/lib/demo";
import type { Category, PublicDesign } from "@/lib/api/types";
import styles from "./design-receipt.module.css";

const categories:Record<Category,string>={
  PUZZLE_KEYCAP:"Puzzle Keycap",CLICKER_3D:"Clicker 3D",CLICKER_2D_UV:"Clicker 2D (UV)",KEYCHAIN_UV:"Gantungan Kunci UV",
};

function shopeeListing(value:unknown) {
  if(typeof value!=="string")return null;
  try {
    const url=new URL(value);
    if(url.protocol==="https:"&&!url.username&&!url.password&&
      (url.hostname==="shopee.co.id"||url.hostname.endsWith(".shopee.co.id")))return url.href;
  }catch { return null; }
  return null;
}

export async function DesignReceipt({code}:{code:string}) {
  let design:PublicDesign;
  try {
    design=await createApiClient().getDesign(code,AbortSignal.timeout(10000));
  }catch(error) {
    if(error instanceof ApiError&&error.status===404&&error.code==="DESIGN_NOT_FOUND")notFound();
    return <>
      <PageIntro tag="DETAIL DESAIN" title="Desain belum dapat dimuat." text="Layanan desain tidak dapat diakses saat ini. Muat ulang halaman untuk mencoba lagi."/>
      <div className="center-action"><Link className="button" href="/generator">Kembali ke studio <ArrowUpRight size={16}/></Link></div>
    </>;
  }

  const {shopee,summary}=design;
  const listing=shopeeListing(shopee?.url);
  const info=[
    ["Varian Shopee",typeof shopee?.variantLabel==="string"?shopee.variantLabel:null],
    ["Harga",typeof shopee?.priceIdr==="number"&&Number.isFinite(shopee.priceIdr)?rupiah(shopee.priceIdr):null],
    ["Status Shopee",typeof shopee?.isSimulated==="boolean"?(shopee.isSimulated?"Simulasi uji":"Terkonfirmasi"):null],
    ["Status desain",design.status==="APPROVED_FINAL"?"Disetujui":null],
  ].filter(([,value])=>value!==null);
  return <>
    <div className="breadcrumb"><Link href="/generator"><ArrowLeft size={13}/> Studio</Link><span>/ Detail desain</span></div>
    <div className={styles.layout}>
    <div className={`detail-info ${styles.receipt}`}>
      <Eyebrow>{design.category&&categories[design.category]||"DETAIL DESAIN"}</Eyebrow>
      <h1>{design.designCode}</h1>
      {typeof summary?.title==="string"&&<p>{summary.title}</p>}
      {info.length>0&&<dl>{info.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>}
      {typeof shopee?.checkoutInstruction==="string"&&<p>{shopee.checkoutInstruction}</p>}
      <div className="detail-actions">
        <CopyCode code={design.designCode} demo={false}/>
        {listing&&<a className="button" href={listing} target="_blank" rel="noopener noreferrer">Buka Listing Shopee <ArrowUpRight size={16}/></a>}
      </div>
    </div>
    {design.category&&categories[design.category]&&<figure className={styles.preview}>
      <div className={styles.model}>
        <ProductVisual
          single={design.category==="CLICKER_3D"}
          variant={design.category==="KEYCHAIN_UV"?"keychain-uv":design.category==="CLICKER_2D_UV"?"clicker-uv":"keycap"}
        />
      </div>
      <figcaption>
        <h2>Preview 3D · contoh</h2>
        <p>Model contoh {categories[design.category]}, bukan desain yang kamu simpan. Preview desain asli belum tersedia.</p>
      </figcaption>
    </figure>}
    </div>
  </>;
}
