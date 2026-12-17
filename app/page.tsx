import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight, ArrowUpRight, Box, Download, MousePointerClick,
  Palette, Rotate3D, ShoppingBag, Sparkles, Star,
} from "lucide-react";
import HeroScene from "@/components/hero-scene";
import ProductVisual from "@/components/product-visual";
import TemplateGallery from "@/components/template-gallery";
import { FAQ } from "@/components/ui";
import styles from "@/components/homepage.module.css";

export const metadata: Metadata = {
  title: "Customize produk 3D personalmu",
  description: "Buat Fidget Clicker atau Puzzle Keycap personal, preview dalam 3D, simpan desain, lalu pesan melalui Shopee.",
};

const reviews = [
  { name: "Nadia", product: "Puzzle Keycap", text: "Seru banget bisa nyusun nama dan pilih warna satu-satu. Hasilnya terasa benar-benar dibuat khusus.", color: "pink" },
  { name: "Raka", product: "Fidget Clicker", text: "Preview 3D-nya membantu kebayang hasil akhirnya. Clickernya kecil, lucu, dan enak dijadikan hadiah.", color: "blue" },
  { name: "Dinda", product: "Puzzle Keycap", text: "Aku suka bisa mencoba beberapa kombinasi dulu sebelum pilih desain yang paling pas buat temanku.", color: "mint" },
];

export default function Home() {
  return (
    <div className={`${styles.page} home-page`}>
      <section className={styles.hero} aria-labelledby="hero-title">
        <div className={styles.heroScene}><HeroScene /></div>
        <div className={styles.heroGlow} aria-hidden="true" />
        <div className={`container ${styles.heroInner}`}>
          <div className={styles.heroCopy}>
            <h1 id="hero-title">Produk 3D custom.<span>Harga tetap ramah.</span></h1>
            <p>Pilih produk, atur huruf, warna, dan detailnya. Lihat preview 3D sebelum memesan, dengan hasil print rapi dan kualitas yang serius.</p>
            <div className={styles.heroActions}>
              <Link className={styles.primaryAction} href="/generator">Mulai mendesain <ArrowRight aria-hidden="true" /></Link>
              <Link className={styles.secondaryAction} href="#produk">Lihat produknya</Link>
            </div>
          </div>
        </div>
      </section>

      <section className={styles.journey} aria-label="Cara memesan">
        <div className={`container ${styles.journeyInner}`}>
          {[[Palette, "Customize"], [Rotate3D, "Preview 3D"], [Download, "Simpan desain"], [ShoppingBag, "Pesan di Shopee"]].map(([Icon, label], index) => {
            const JourneyIcon = Icon as typeof Palette;
            return <div className={styles.journeyStep} key={label as string}>
              <span><JourneyIcon aria-hidden="true" /></span><strong>{label as string}</strong>
              {index < 3 && <ArrowRight className={styles.stepArrow} aria-hidden="true" />}
            </div>;
          })}
        </div>
      </section>

      <section className={`container ${styles.products}`} id="produk">
        <div className={styles.sectionHeading}>
          <h2>Pilih produk.<br />Buat versimu.</h2>
          <p>Setiap desain dicetak 3D dengan detail rapi, material pilihan, dan harga yang mudah dijangkau.</p>
        </div>
        <div className={styles.productList}>
          <article className={`${styles.productStory} ${styles.clickerStory}`}>
            <div className={styles.productVisual}>
              <ProductVisual word="G" single />
              <span className={styles.visualBubble}>Klik. Klik. Puas.</span>
            </div>
            <div className={styles.productCopy}>
              <span className={styles.productIcon}><MousePointerClick aria-hidden="true" /></span>
              <h3>Fidget Clicker</h3>
              <p>Clicker custom dengan huruf, warna, dan opsi desain yang bisa kamu atur sendiri. Dicetak 3D untuk hasil rapi dan nyaman digunakan.</p>
              <Link href="/generator/fidget-clicker">Customize clicker <ArrowUpRight aria-hidden="true" /></Link>
            </div>
          </article>
          <article className={`${styles.productStory} ${styles.keycapStory}`}>
            <div className={styles.productVisual}>
              <ProductVisual word="YOU" />
              <span className={styles.visualBubble}>Susun sesukamu.</span>
            </div>
            <div className={styles.productCopy}>
              <span className={styles.productIcon}><Box aria-hidden="true" /></span>
              <h3>Puzzle Keycap</h3>
              <p>Rangkai nama, inisial, atau kata favorit. Setiap huruf bisa punya warna sendiri dan menyatu jadi satu objek.</p>
              <Link href="/generator/puzzle-keycap">Customize keycap <ArrowUpRight aria-hidden="true" /></Link>
            </div>
          </article>
        </div>
      </section>

      <section className={`container ${styles.templates}`} id="template" aria-labelledby="templates-title">
        <div className={styles.sectionHeading}>
          <h2 id="templates-title">Inspirasi desain.<br />Segera untukmu.</h2>
          <p>Intip contoh tampilan template. Koleksi ini masih placeholder dan belum bisa dipakai di studio.</p>
        </div>
        <TemplateGallery />
      </section>

      <section className={styles.reviews} aria-labelledby="reviews-title">
        <div className="container">
          <div className={styles.sectionHeading}>
            <h2 id="reviews-title">Kecil barangnya.<br />Besar senyumnya.</h2>
            <p>Ulasan berikut adalah contoh untuk preview tampilan website.</p>
          </div>
          <div className={styles.reviewGrid}>
            {reviews.map((review) => <article className={styles.reviewCard} key={review.name}>
              <div className={styles.stars} aria-label="Contoh rating lima dari lima">
                {Array.from({ length: 5 }, (_, index) => <Star key={index} fill="currentColor" aria-hidden="true" />)}
              </div>
              <blockquote>“{review.text}”</blockquote>
              <div className={styles.reviewer}>
                <span className={styles[review.color]} aria-hidden="true">{review.name.slice(0, 1)}</span>
                <div><strong>{review.name}</strong><p>{review.product} · Ulasan demo</p></div>
              </div>
            </article>)}
          </div>
        </div>
      </section>

      <section className={`container ${styles.faq}`}>
        <div className={styles.faqHeading}><Sparkles aria-hidden="true" /><h2>Masih penasaran?</h2><p>Jawaban singkat sebelum kamu mulai membuat.</p></div>
        <FAQ full />
      </section>

      <section className={`container ${styles.closing}`}>
        <div><h2>Siap membuat<br />desainmu?</h2><p>Atur detailnya, lihat preview 3D, lalu lanjutkan ke pemesanan.</p></div>
        <Link href="/generator">Buka studio desain <ArrowUpRight aria-hidden="true" /></Link>
        <div className={styles.closingOrb} aria-hidden="true">G</div>
      </section>
    </div>
  );
}
