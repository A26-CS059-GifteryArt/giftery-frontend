"use client";

import { useState, type CSSProperties, type KeyboardEvent } from "react";
import { KeyArt } from "./ui";
import styles from "./template-gallery.module.css";

// Placeholder content only; selecting a tile previews it, not a studio preset.
const templates = [
  { title: "Inisial manis", word: "G", color: "pink" },
  { title: "Warna pastel", word: "YOU", color: "lavender" },
  { title: "Sapaan kecil", word: "HI", color: "blue" },
  { title: "Nama favorit", word: "NANA", color: "mint" },
  { title: "Pesan sayang", word: "LOVE", color: "peach" },
  { title: "Versi kamu", word: "ME", color: "yellow" },
];

// Adapted from the Dynamic Grid Gallery reference supplied by Farrel
// (Originkit / useLayouts): expand the active tile's row and column.
function tracks(count: number, active: number | null) {
  return Array.from({ length: count }, (_, index) =>
    active === null ? "1fr" : index === active ? "1.95fr" : "0.9fr",
  ).join(" ");
}

export default function TemplateGallery() {
  const [active, setActive] = useState<number | null>(null);
  const gridStyle = {
    "--columns": tracks(3, active === null ? null : active % 3),
    "--rows": tracks(2, active === null ? null : Math.floor(active / 3)),
    "--phone-columns": tracks(2, active === null ? null : active % 2),
    "--phone-rows": tracks(3, active === null ? null : Math.floor(active / 2)),
  } as CSSProperties;

  function move(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const columns = window.matchMedia("(max-width: 700px)").matches ? 2 : 3;
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: columns, ArrowUp: -columns }[event.key];
    if (event.key === "Escape") {
      setActive(null);
      return;
    }
    if (step === undefined) return;
    const next = index + step;
    if (next < 0 || next >= templates.length) return;
    event.preventDefault();
    const buttons = event.currentTarget.parentElement?.querySelectorAll("button");
    buttons?.[next]?.focus();
  }

  return (
    <div>
      <p className={styles.hint} id="template-help">Sorot, fokuskan, atau ketuk untuk memperbesar contoh.</p>
      <div
        className={styles.grid}
        style={gridStyle}
        role="group"
        aria-label="Contoh template desain"
        aria-describedby="template-help"
        onPointerLeave={(event) => {
          if (event.pointerType === "mouse" && !event.currentTarget.contains(document.activeElement)) setActive(null);
        }}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setActive(null);
        }}
      >
        {templates.map((template, index) => (
          <button
            key={template.title}
            type="button"
            className={`${styles.tile} ${styles[template.color]}`}
            data-active={active === index}
            aria-pressed={active === index}
            aria-label={`Contoh template ${template.title}`}
            onPointerEnter={(event) => {
              if (event.pointerType === "mouse") setActive(index);
            }}
            onFocus={(event) => {
              if (event.currentTarget.matches(":focus-visible")) setActive(index);
            }}
            onClick={() => setActive(active === index ? null : index)}
            onKeyDown={(event) => move(event, index)}
          >
            <div className={styles.artwork} aria-hidden="true"><KeyArt word={template.word} /></div>
            <span className={styles.label}>{template.title}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
