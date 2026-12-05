import Link from "next/link";
import { KeyArt, PageIntro } from "@/components/ui";
export default function NotFound() {
  return (
    <div className="container page-content">
      <PageIntro
        tag="404 / SALAH BELOK SEDIKIT"
        title="Halaman ini belum ketemu."
        text="Nggak apa-apa. Masih banyak ide hadiah yang bisa kamu temukan."
      />
      <div className="not-found-art">
        <KeyArt word="404" />
      </div>
      <div className="center-action">
        <Link className="button" href="/">
          Kembali ke beranda ↗
        </Link>
      </div>
    </div>
  );
}
