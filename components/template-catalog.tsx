"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { designCategories, designTemplates } from "@/lib/design-templates.mjs";
import TemplateGallery from "./template-gallery";
import styles from "./template-catalog.module.css";

export default function TemplateCatalog() {
  const [category, setCategory] = useState("all");
  const selected = designCategories.find(item => item.id === category);
  const templates = category === "all" ? designTemplates : designTemplates.filter(template => template.studio === category);
  return <>
    <div className={styles.filters} role="group" aria-label="Kategori template">
      {[{ id: "all", title: "Semua" }, ...designCategories].map(item => <button key={item.id} type="button" aria-pressed={category === item.id} aria-controls="template-results" onClick={() => setCategory(item.id)}>{item.title}</button>)}
    </div>
    <p className={styles.count} role="status">{templates.length} template{selected ? ` · ${selected.title}` : ""}</p>
    <section id="template-results" aria-label={selected ? `Template ${selected.title}` : "Semua template"}>
      {templates.length ? <TemplateGallery key={category} templates={templates} catalog /> : <div className={styles.empty}>
        <h2>Belum ada template untuk kategori ini.</h2>
        <Link className="text-link" href={selected?.href ?? "/generator"}>Mulai desain sendiri <ArrowUpRight size={18} aria-hidden="true" /></Link>
      </div>}
    </section>
  </>;
}
