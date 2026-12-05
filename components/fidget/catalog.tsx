"use client";

import { useEffect, useState } from "react";
import { createApiClient } from "@/lib/api/client.mjs";
import type { CatalogOptions, Category, ShopeeMapping } from "@/lib/api/types";
import { rupiah } from "@/lib/demo";
import styles from "./maker.module.css";

const api = createApiClient();
type Catalog = {
  status: "offline" | "loading" | "ready" | "error";
  options?: CatalogOptions;
  mappings?: ShopeeMapping[];
};

export function useCatalog(category: Category): Catalog {
  const [catalog, setCatalog] = useState<Catalog>({ status: api.configured ? "loading" : "offline" });
  useEffect(() => {
    if (!api.configured) return;
    const controller = new AbortController();
    let active = true;
    const timeout = setTimeout(() => controller.abort(), 5000);
    void Promise.allSettled([
      api.catalogOptions(controller.signal),
      api.shopeeMappings(category, controller.signal),
    ]).then(([options, mappings]) => {
      clearTimeout(timeout);
      if (!active) return;
      setCatalog({
        status: options.status === "fulfilled" && mappings.status === "fulfilled" ? "ready" : "error",
        options: options.status === "fulfilled" ? options.value : undefined,
        mappings: mappings.status === "fulfilled" ? mappings.value : undefined,
      });
    });
    return () => {
      active = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [category]);
  return catalog;
}

export function CatalogStatus({ status }: { status: Catalog["status"] }) {
  if (status === "ready") return null;
  if (status === "error") return <p className={styles.warning} role="status">Data katalog tidak lengkap. Menggunakan data demo jika tersedia.</p>;
  return <p className={styles.hint} role="status">{status === "loading" ? "Memuat katalog…" : "Katalog belum terhubung. Menggunakan data demo."}</p>;
}

export function CatalogMappings({ mappings }: { mappings: ShopeeMapping[] }) {
  if (!mappings.length) return <p className={styles.hint}>Belum ada varian Shopee untuk pilihan ini.</p>;
  return mappings.map(mapping => {
    let href: string | undefined;
    try {
      const url = new URL(mapping.shopeeUrl);
      if (url.protocol === "https:" && !url.username && !url.password) href = url.href;
    } catch {}
    return <div key={mapping.id} className={styles.catalogMapping}>
      <p className={styles.label}>{mapping.variantLabel} <span>{rupiah(mapping.priceIdr)}</span></p>
      {mapping.isSimulated && <p className={styles.hint}>Harga dan varian simulasi.</p>}
      {href && <a className={styles.linkButton} href={href} target="_blank" rel="noreferrer">Lihat di Shopee</a>}
    </div>;
  });
}
