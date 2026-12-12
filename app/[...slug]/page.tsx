import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, ArrowLeft } from "lucide-react";
import {
  PageIntro,
  ProductCards,
  ClosingCTA,
  FAQ,
  KeyArt,
  DemoNotice,
  Eyebrow,
} from "@/components/ui";
import {
  Dashboard,
  EditorPreview,
  LoginPreview,
  CopyCode,
} from "@/components/previews";
import { designs, rupiah } from "@/lib/demo";
import ProductVisual from "@/components/product-visual";
import { DesignReceipt } from "@/components/design-receipt";
import { isDesignCode } from "@/lib/api/client.mjs";
const studios = {
  "generator/fidget-clicker": { studio: "clicker", title: "Fidget Clicker" },
  "generator/puzzle-keycap": { studio: "puzzle", title: "Puzzle Keycap" },
  "generator/keychain-uv": { studio: "keychain", title: "Gantungan Kunci UV" },
} as const;
const routes = [
  "generator",
  ...Object.keys(studios),
  "dashboard",
  "masuk",
  "akun",
  "tentang",
  "bantuan",
  "cara-pesan",
  "privasi",
  "ketentuan",
  ...designs.map((d) => `desain/${d.id}`),
];
export function generateStaticParams() {
  return routes.map((path) => ({ slug: path.split("/") }));
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}) {
  const { slug } = await params;
  const names: Record<string, string> = {
    generator: "Pilih kreasimu",
    dashboard: "Desain & pesananmu",
    masuk: "Masuk",
    akun: "Akun",
    tentang: "Tentang kami",
    bantuan: "Bantuan",
    "cara-pesan": "Cara pesan",
    privasi: "Privasi",
    ketentuan: "Ketentuan",
  };
  const path=slug.join("/");
  if (slug.length===2&&slug[0]==="desain"&&isDesignCode(slug[1])) return {title:"Detail desain"};
  return { title: studios[path as keyof typeof studios]?.title || names[path] || "Studio personal" };
}
export default async function Page({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}) {
  const { slug } = await params;
  const path = slug.join("/");
  const editor=studios[path as keyof typeof studios];
  if (slug.length===2&&slug[0]==="desain"&&isDesignCode(slug[1])) {
    return <div className="container page-content"><DesignReceipt code={slug[1]}/></div>;
  }
  if (!routes.includes(path)) notFound();
  let content: React.ReactNode;
  if (path === "generator")
    content = (
      <>
        <PageIntro
          tag="STUDIO GIFTERYART"
          title="Mau bikin mereka senyum?"
          text="Pilih kanvas kecilmu. Kita mulai dari sesuatu yang kamu suka."
        />
        <DemoNotice>
          Jelajahi studio demo. Belum ada desain yang disimpan atau pesanan yang
          dibuat.
        </DemoNotice>
        <ProductCards />
        <div className="help-contact">
          <div>
            <h3>Belum tahu mau pilih yang mana?</h3>
            <p>Kenali kreasi kami dan temukan hadiah yang pas.</p>
          </div>
          <Link className="text-link" href="/bantuan">
            Bantu aku pilih <ArrowUpRight size={16} />
          </Link>
        </div>
      </>
    );
  else if (editor)
    content = (
      <>
        <div className="breadcrumb">
          <Link href="/generator">Semua kreasi</Link>
          <span>/</span>
          {editor.title}
        </div>
        <EditorPreview studio={editor.studio} />
      </>
    );
  else if (path === "dashboard") content = <Dashboard />;
  else if (path === "masuk") content = <LoginPreview />;
  else if (path === "tentang")
    content = (
      <>
        <PageIntro
          tag="KENALAN, YUK"
          title="Hal kecil. Perasaan besar."
          text="GifteryArt hadir untuk hadiah yang terasa lebih dekat, lebih personal, lebih kamu."
        />
        <div className="about-grid">
          <div className="about-model" aria-label="Model 3D Puzzle Keycap GifteryArt">
            <ProductVisual word="GIFT" />
          </div>
          <div>
            <Eyebrow>DIBERI DENGAN HATI</Eyebrow>
            <h2>
              Karena hadiah punya <span className="serif-word">cerita.</span>
            </h2>
            <p>
              Untuk sahabat yang selalu ada. Untuk seseorang yang bikin kamu
              senyum. Atau untuk mengingat satu momen bersama.
            </p>
            <p>
              GifteryArt mengajak kamu memberi sentuhan personal lewat clicker
              penuh warna dan rangkaian keycap. Nama, warna, dan detail kecil
              yang membuat hadiah terasa dekat.
            </p>
            <a
              href="https://shopee.co.id/gifteryart"
              className="text-link"
              target="_blank"
              rel="noreferrer"
            >
              Kenali koleksi asli kami <ArrowUpRight size={16} />
            </a>
          </div>
        </div>
      </>
    );
  else if (path === "bantuan")
    content = (
      <>
        <div className="page-intro help-intro">
          <h1>FAQ dan Bantuan</h1>
        </div>
        <div className="help-layout">
          <FAQ full />
          <div className="help-contact">
            <div>
              <h3>Mau ngobrol dengan toko?</h3>
              <p>Lihat produk asli dan hubungi GifteryArt melalui Shopee.</p>
            </div>
            <a
              className="button"
              href="https://shopee.co.id/gifteryart"
              target="_blank"
              rel="noreferrer"
            >
              Ke toko Shopee <ArrowUpRight size={16} />
            </a>
          </div>
          <Link className="text-link palette-reset" href="/cara-pesan">
            Panduan cara pesan <ArrowUpRight size={16} />
          </Link>
        </div>
      </>
    );
  else if (path === "cara-pesan")
    content = (
      <>
        <PageIntro
          tag="DARI IDE KE TANGAN MEREKA"
          title="Hadiah personal, tanpa ribet."
          text="Kenali alur desain dan pemesanan GifteryArt. Transaksi dilakukan melalui toko."
        />
        <DemoNotice>
          Alur berikut adalah rencana fitur. Kamu sedang menjelajahi preview
          website.
        </DemoNotice>
        <div className="how-list">
          {[
            [
              "Masuk & pilih kreasi",
              "Nantinya, masuk dengan Google atau email, lalu pilih Fidget Clicker atau Puzzle Keycap.",
            ],
            [
              "Kasih sentuhan kamu",
              "Pilih huruf dan warna favoritmu. Untuk sekarang, coba tampilan di studio demo.",
            ],
            [
              "Simpan kode desain",
              "Setelah fitur tersedia, desainmu akan memiliki kode unik. Satu kode mewakili satu versi desain.",
            ],
            [
              "Pesan melalui toko",
              "Kirim kode dan jumlah yang kamu mau. Harga final dan pengiriman dikonfirmasi di toko.",
            ],
          ].map(([t, d], i) => (
            <div className="how-item" key={t}>
              <span>0{i + 1}</span>
              <div>
                <h3>{t}</h3>
                <p>{d}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="help-contact">
          <div>
            <h3>Sudah ingin kasih hadiah?</h3>
            <p>Koleksi yang tersedia bisa kamu lihat langsung di Shopee.</p>
          </div>
          <a
            className="button"
            href="https://shopee.co.id/gifteryart"
            target="_blank"
            rel="noreferrer"
          >
            Lihat koleksi toko <ArrowUpRight size={16} />
          </a>
        </div>
      </>
    );
  else if (path === "akun")
    content = (
      <>
        <PageIntro
          tag="RUANG PERSONALMU"
          title="Akun kamu."
          text="Tempat untuk mengelola profil, desain, dan cerita kecilmu."
        />
        <div className="account-card">
          <DemoNotice />
          <div className="account-avatar">G</div>
          <h2>Teman Giftery</h2>
          <p>Profil contoh · belum ada akun yang terhubung</p>
          <hr className="account-divider" />
          <p>
            Pengaturan profil dan metode masuk akan tersedia setelah integrasi
            Clerk.
          </p>
          <Link className="button" href="/dashboard">
            Desain & pesananmu <ArrowUpRight size={16} />
          </Link>
        </div>
      </>
    );
  else if (path.startsWith("desain/")) {
    const d = designs.find((d) => d.id === slug[1])!;
    content = (
      <>
        <div className="breadcrumb">
          <Link href="/dashboard">
            <ArrowLeft size={13} /> Dashboard
          </Link>
          <span>/ Detail desain</span>
        </div>
        <DemoNotice>
          Desain contoh · kode ini tidak dapat digunakan untuk memesan.
        </DemoNotice>
        <div className="detail-layout">
          <KeyArt word={d.word} variant={d.variant} />
          <div className="detail-info">
            <Eyebrow>{d.type.toUpperCase()}</Eyebrow>
            <h1>{d.name}</h1>
            <p>Sebuah ide kecil untuk seseorang yang berarti.</p>
            <dl>
              {[
                ["Kode desain", d.code],
                ["Status desain", d.status],
                ["Huruf / karakter", d.word],
                ["Harga sementara", rupiah(d.price)],
                ["Pengiriman", "Belum termasuk ongkir"],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
            <div className="detail-actions">
              <CopyCode code={d.code} />
              <Link
                className="button"
                href={
                  d.type === "Fidget Clicker"
                    ? "/generator/fidget-clicker"
                    : "/generator/puzzle-keycap"
                }
              >
                Buka studio demo <ArrowUpRight size={16} />
              </Link>
            </div>
          </div>
        </div>
      </>
    );
  } else
    content = (
      <>
        <PageIntro
          tag="INFORMASI WEBSITE"
          title={path === "privasi" ? "Privasi kamu." : "Sebelum kamu mulai."}
          text="Informasi untuk versi preview GifteryArt."
        />
        <div className="prose">
          <DemoNotice>
            Dokumen sementara untuk prototype; kebijakan resmi akan ditambahkan
            sebelum peluncuran.
          </DemoNotice>
          <h2>
            {path === "privasi"
              ? "Preview tanpa akun asli"
              : "Tentang versi ini"}
          </h2>
          <p>
            Website ini menggunakan data contoh. Formulir masuk tidak membuat
            akun dan studio tidak menyimpan desain ke server. Jangan memasukkan
            informasi pribadi yang sensitif.
          </p>
          <h2>
            {path === "privasi"
              ? "Tautan ke layanan lain"
              : "Harga dan pemesanan"}
          </h2>
          <p>
            {path === "privasi"
              ? "Saat membuka Shopee, kamu berpindah ke layanan terpisah yang memiliki kebijakannya sendiri."
              : "Harga bersifat sementara. Kode dan riwayat pesanan di dashboard adalah contoh, bukan bukti transaksi. Pesanan asli dikonfirmasi melalui toko."}
          </p>
          <Link className="text-link" href="/bantuan">
            Kembali ke bantuan <ArrowUpRight size={16} />
          </Link>
        </div>
      </>
    );
  return (
    <>
      <div className={`container page-content${path.startsWith("generator/") ? " studio-page" : ""}`}>{content}</div>
      {["generator", "tentang"].includes(path) && <ClosingCTA />}
    </>
  );
}
