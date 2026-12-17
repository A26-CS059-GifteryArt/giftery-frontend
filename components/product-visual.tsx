"use client";

import dynamic from "next/dynamic";

const KeyScene = dynamic(() => import("./key-scene"), { ssr: false });
const UvProductScene = dynamic(() => import("./uv-product-scene"), { ssr: false });

/** Keep the live product preview dependable on both desktop and mobile. */
export default function ProductVisual({
  word = "GIFT",
  single = false,
  variant = "keycap",
}: {
  word?: string;
  single?: boolean;
  variant?: "keycap" | "clicker-uv" | "keychain-uv";
}) {
  return (
    <div className="product-model">
      {variant === "keycap" ? (
        <KeyScene word={word} single={single} display />
      ) : (
        <UvProductScene variant={variant} />
      )}
    </div>
  );
}
