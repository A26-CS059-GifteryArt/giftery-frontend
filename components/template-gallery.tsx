"use client";

import { useState, type KeyboardEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { designTemplates, designTemplateHref, type DesignTemplate } from "@/lib/design-templates.mjs";
import styles from "./template-gallery.module.css";

export default function TemplateGallery({ templates = designTemplates.slice(0, 4), catalog = false }: { templates?: DesignTemplate[]; catalog?: boolean }) {
  const [active, setActive] = useState<number | null>(null);
  const columns = catalog ? 3 : 2;
  function move(event: KeyboardEvent<HTMLAnchorElement>, index: number) {
    const count = window.matchMedia("(max-width: 700px)").matches ? 2 : columns;
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: count, ArrowUp: -count }[event.key];
    if (event.key === "Escape") {
      setActive(null);
      return;
    }
    if (step === undefined) return;
    const next = index + step;
    if (next < 0 || next >= templates.length) return;
    event.preventDefault();
    const links = event.currentTarget.parentElement?.querySelectorAll("a");
    links?.[next]?.focus();
  }

  return (
    <div>
      <div
        className={`${styles.grid} ${catalog ? styles.catalogGrid : ""}`}
        role="group"
        aria-label="Contoh template desain"
        onPointerLeave={(event) => {
          if (event.pointerType === "mouse" && !event.currentTarget.contains(document.activeElement)) setActive(null);
        }}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setActive(null);
        }}
      >
        {templates.map((template, index) => (
          <Link
            key={template.id}
            href={designTemplateHref(template)}
            className={`${styles.tile} ${styles[template.tone]}`}
            data-active={active === index}
            aria-label={`Gunakan template ${template.title} (${template.studio === "puzzle" ? "Puzzle Keycap" : "Fidget Clicker"})`}
            onPointerEnter={(event) => {
              if (event.pointerType === "mouse") setActive(index);
            }}
            onFocus={(event) => {
              if (event.currentTarget.matches(":focus-visible")) setActive(index);
            }}
            onKeyDown={(event) => move(event, index)}
          >
            <div className={styles.artwork} aria-hidden="true">
              <Image
                src={`/images/templates/${template.id}-3d.webp`}
                alt=""
                fill
                sizes={catalog ? "(max-width: 700px) 50vw, 33vw" : "(max-width: 1000px) 50vw, 25vw"}
                className={styles.model}
              />
            </div>
            <span className={styles.useTemplate}>Gunakan template</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
