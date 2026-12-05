import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { Header, Footer } from "@/components/shell";
import "./globals.css";
import "./editorial.css";
const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });
export const metadata: Metadata = {
  title: {
    default: "GifteryArt — Hadiah kecil, artinya besar.",
    template: "%s · GifteryArt",
  },
  description:
    "Clicker penuh warna dan puzzle keycap personal. Temukan hadiah untuk orang tersayang bersama GifteryArt.",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" className={geist.variable}>
      <body>
        <a className="skip-link" href="#main">
          Lewati ke konten
        </a>
        <Header />
        <main id="main">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
