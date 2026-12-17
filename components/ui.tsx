import Link from "next/link";
import ProductVisual from "./product-visual";
import { ArrowUpRight, ArrowRight, ChevronDown } from "lucide-react";

export function Eyebrow({ children }: { children: React.ReactNode }) {
  return <div className="eyebrow">{children}</div>;
}
export function PageIntro({
  tag,
  title,
  text,
}: {
  tag: string;
  title: string;
  text: string;
}) {
  return (
    <div className="page-intro">
      <Eyebrow>{tag}</Eyebrow>
      <h1>{title}</h1>
      <p>{text}</p>
    </div>
  );
}
export function DemoNotice({
  children = "Mode preview · Data contoh, belum terhubung ke akun atau pesanan asli.",
}: {
  children?: React.ReactNode;
}) {
  return <div className="demo-notice">{children}</div>;
}
export function KeyArt({
  word = "GIFT",
  variant = "blue",
  palette,
}: {
  word?: string;
  variant?: string;
  palette?: { base: string; caps: string[]; letters: string[] };
}) {
  return (
    <div
      className={`key-art ${variant}`}
      aria-label={`Ilustrasi keycap ${word}`}
    >
      <div className="art-keys">
        {word.split("").map((letter, i) => (
          <div key={i} className={`art-base key-${i % 4}`} style={palette ? {
            background: palette.base, borderColor: palette.base,
            boxShadow: `0 9px 0 color-mix(in srgb, ${palette.base}, #142d46 15%), 0 17px 0 color-mix(in srgb, ${palette.base}, #142d46 22%)`,
          } : undefined}>
            <div className="art-switch" />
            <div className="art-cap" style={palette ? {
              background: palette.caps[i], color: palette.letters[i], borderColor: palette.caps[i],
              boxShadow: `0 6px 0 color-mix(in srgb, ${palette.caps[i]}, #142d46 20%), 0 10px 0 color-mix(in srgb, ${palette.caps[i]}, #142d46 30%)`,
            } : undefined}>{letter}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
export function ProductCards() {
  return (
    <div className="product-grid">
      <Link className="product-card" href="/generator/fidget-clicker">
        <div className="product-image peach">
          <ProductVisual word="G" single />
          <span className="product-arrow">
            <ArrowUpRight size={23} />
          </span>
        </div>
        <div className="product-info">
          <div>
            <h3>Fidget Clicker 3D</h3>
            <p>Satu switch MX dengan cetak 3D warna filamen (maks. 4 warna).</p>
          </div>
          <span className="price">
            Rp 35.000<small>Harga sementara</small>
          </span>
        </div>
      </Link>
      <Link className="product-card" href="/generator/clicker-2d">
        <div className="product-image mint">
          <ProductVisual variant="clicker-uv" />
          <span className="product-arrow">
            <ArrowUpRight size={23} />
          </span>
        </div>
        <div className="product-info">
          <div>
            <h3>Fidget Clicker 2D (UV)</h3>
            <p>Satu switch MX dengan cetak UV full-color untuk gambar lebih dari 4 warna.</p>
          </div>
          <span className="price">
            Rp 38.000<small>Harga sementara</small>
          </span>
        </div>
      </Link>
      <Link className="product-card" href="/generator/puzzle-keycap">
        <div className="product-image lavender">
          <ProductVisual word="YOU" />
          <span className="product-arrow">
            <ArrowUpRight size={23} />
          </span>
        </div>
        <div className="product-info">
          <div>
            <h3>Puzzle Keycap Custom</h3>
            <p>Rangkai huruf jadi nama, lalu pilih warna tiap keycap.</p>
          </div>
          <span className="price">
            Rp 12.000<small>per huruf · sementara</small>
          </span>
        </div>
      </Link>
      <Link className="product-card" href="/generator/keychain-uv">
        <div className="product-image peach">
          <ProductVisual variant="keychain-uv" />
          <span className="product-arrow">
            <ArrowUpRight size={23} />
          </span>
        </div>
        <div className="product-info">
          <div>
            <h3>Gantungan Kunci UV</h3>
            <p>Atur posisi gambar full-color pada base 3D gantungan kunci.</p>
          </div>
          <span className="price">
            Rp 24.000<small>Harga sementara</small>
          </span>
        </div>
      </Link>
    </div>
  );
}
export function ClosingCTA() {
  return (
    <section className="closing container">
      <div>
        <h2>
          Hadiah kecil.
          <br />
          Artinya besar.
        </h2>
        <p>Coba huruf dan warna di studio demo. Tanpa perlu masuk.</p>
      </div>
      <Link className="text-link closing-link" href="/generator">
        Coba desain hadiah <ArrowUpRight size={19} />
      </Link>
    </section>
  );
}
export const faqs = [
  [
    "Gimana cara pesan di GifteryArt?",
    "Pilih produk, buat desain, lalu simpan kode desainmu. Kirim kode dan jumlah yang kamu inginkan ke toko Shopee GifteryArt. Untuk saat ini, generator di website masih berupa preview UI.",
  ],
  [
    "Apa bedanya clicker dan puzzle keycap?",
    "Fidget Clicker terdiri dari satu switch dengan bentuk dan artwork personal. Puzzle Keycap merangkai beberapa huruf, dengan warna yang bisa kamu pilih untuk setiap keycap.",
  ],
  [
    "Bisa pesan untuk hadiah teman atau acara?",
    "Bisa jadi inspirasi hadiah untuk orang tersayang, teman, atau acara kamu. Pilihan dan ketersediaan produk bisa kamu lihat di toko GifteryArt.",
  ],
  [
    "Harga di website sudah termasuk ongkir?",
    "Belum. Harga yang tampil saat ini adalah harga sementara untuk preview website. Harga final, ongkir, dan transaksi dikonfirmasi melalui toko.",
  ],
];
export function FAQ({ full = false }: { full?: boolean }) {
  return (
    <div className="faq-list">
      {faqs.slice(0, full ? 4 : 3).map(([q, a], i) => (
        <details key={q}>
          <summary>
            <span className="faq-index">0{i + 1}</span>
            {q}
            <ChevronDown className="faq-chevron" size={20} aria-hidden="true" />
          </summary>
          <p>{a}</p>
        </details>
      ))}
    </div>
  );
}
export function TextLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <Link href={href} className="text-link">
      {children}
      <ArrowRight size={17} />
    </Link>
  );
}
