"use client";

import dynamic from "next/dynamic";

const KeyScene = dynamic(() => import("./key-scene"), { ssr: false });

/** Keep the live product preview dependable on both desktop and mobile. */
export default function ProductVisual({
  word,
  single = false,
}: {
  word: string;
  single?: boolean;
}) {
  return (
    <div className="product-model">
      <KeyScene word={word} single={single} display />
    </div>
  );
}
