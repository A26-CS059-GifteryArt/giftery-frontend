"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { KeyArt } from "./ui";

const KeyScene = dynamic(() => import("./key-scene"), {
  ssr: false,
  loading: () => null,
});

export default function HeroScene() {
  const [product, setProduct] = useState<"clicker" | "keycap">("keycap");
  const [color, setColor] = useState<string | undefined>();
  const word = product === "clicker" ? "G" : "GIFTERY";
  return (
    <div className="hero-preview">
      <div className="hero-static-preview" aria-hidden="true">
        <KeyArt word={word} />
      </div>
      <KeyScene hero word={word} color={color} single={product === "clicker"} />
      <div className="hero-model-controls" aria-label="Coba customize model 3D">
        <div className="hero-product-switch" aria-label="Pilih produk">
          <button type="button" className={product === "clicker" ? "selected" : ""} aria-pressed={product === "clicker"} onClick={() => setProduct("clicker")}>Clicker</button>
          <button type="button" className={product === "keycap" ? "selected" : ""} aria-pressed={product === "keycap"} onClick={() => setProduct("keycap")}>Keycap</button>
        </div>
        <div className="hero-colors" aria-label="Pilih warna">
          {[[undefined, "Warna-warni"], ["#608ee3", "Biru"], ["#ec9eb8", "Merah muda"], ["#a780dc", "Ungu"], ["#6dbba4", "Hijau"]].map(([value, label]) =>
            <button key={label} type="button" aria-label={label} aria-pressed={color === value} className={`${color === value ? "selected" : ""} ${value ? "" : "multicolor"}`} style={value ? { backgroundColor: value } : undefined} onClick={() => setColor(value)} />
          )}
        </div>
      </div>
    </div>
  );
}
