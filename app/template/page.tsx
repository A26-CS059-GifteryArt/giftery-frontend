import type { Metadata } from "next";
import Link from "next/link";
import TemplateCatalog from "@/components/template-catalog";
import styles from "@/components/template-catalog.module.css";

export const metadata: Metadata = {
  title: "Template desain",
  description: "Pilih template GifteryArt berdasarkan kategori produk, lalu sesuaikan desainnya di studio.",
};

export default function TemplatesPage() {
  return <div className={`container ${styles.page}`}>
    <div className="breadcrumb"><Link href="/">Beranda</Link><span>/</span>Template</div>
    <h1>Template desain.</h1>
    <TemplateCatalog />
  </div>;
}
