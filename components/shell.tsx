"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Gift,
  Menu,
  X,
  ChevronDown,
  ArrowUpRight,
  UserRound,
} from "lucide-react";
export function Header() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [products, setProducts] = useState(false);
  return (
    <header className={path === "/" ? "site-header home-header" : "site-header"}>
      <div className="nav-wrap">
        <Link className="brand" href="/" onClick={() => setOpen(false)}>
          <span className="brand-icon">
            <Gift size={23} strokeWidth={1.8} />
          </span>
          Giftery<span>Art</span>
        </Link>
        <nav
          aria-label="Navigasi utama"
          className={open ? "nav-links open" : "nav-links"}
        >
          <Link
            className={path === "/" ? "active" : ""}
            href="/"
            onClick={() => setOpen(false)}
          >
            Beranda
          </Link>
          <div className="nav-dropdown">
            <button
              className={path.startsWith("/generator") ? "active" : ""}
              aria-expanded={products}
              onClick={() => setProducts(!products)}
            >
              Generator <ChevronDown size={14} />
            </button>
            {products && (
              <div className="dropdown-panel">
                <Link
                  href="/generator"
                  onClick={() => {
                    setProducts(false);
                    setOpen(false);
                  }}
                >
                  Semua kreasi <ArrowUpRight size={15} />
                </Link>
                <Link
                  href="/generator/fidget-clicker"
                  onClick={() => {
                    setProducts(false);
                    setOpen(false);
                  }}
                >
                  Fidget Clicker 3D
                </Link>
                <Link
                  href="/generator/clicker-2d"
                  onClick={() => {
                    setProducts(false);
                    setOpen(false);
                  }}
                >
                  Fidget Clicker 2D (UV)
                </Link>
                <Link
                  href="/generator/puzzle-keycap"
                  onClick={() => {
                    setProducts(false);
                    setOpen(false);
                  }}
                >
                  Puzzle Keycap
                </Link>
                <Link
                  href="/generator/keychain-uv"
                  onClick={() => {
                    setProducts(false);
                    setOpen(false);
                  }}
                >
                  Gantungan Kunci UV
                </Link>
              </div>
            )}
          </div>
          <Link
            className={path === "/tentang" ? "active" : ""}
            href="/tentang"
            onClick={() => setOpen(false)}
          >
            Tentang
          </Link>
          <Link
            className={path === "/bantuan" ? "active" : ""}
            href="/bantuan"
            onClick={() => setOpen(false)}
          >
            Bantuan
          </Link>
          <Link
            className="mobile-dashboard"
            href="/dashboard"
            onClick={() => setOpen(false)}
          >
            Dashboard demo
          </Link>
        </nav>
        <div className="nav-actions">
          <Link
            href="/dashboard"
            className="account-link"
            aria-label="Dashboard demo"
          >
            <UserRound size={17} />
            <span>Dashboard</span>
          </Link>
          <Link className="button small" href="/generator">
            Coba desain <ArrowUpRight size={16} />
          </Link>
          <button
            className="menu-toggle"
            aria-label={open ? "Tutup menu" : "Buka menu"}
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  );
}
export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-main">
        <div className="footer-brand">
          <Link className="brand" href="/">
            <span className="brand-icon">
              <Gift size={23} />
            </span>
            Giftery<span>Art</span>
          </Link>
          <p>
            Hadiah personal, untuk cerita
            <br />
            yang nggak pernah sama.
          </p>
          <a
            className="shop-link"
            href="https://shopee.co.id/gifteryart"
            target="_blank"
            rel="noreferrer"
          >
            Temukan kami di Shopee <ArrowUpRight size={15} />
          </a>
        </div>
        <div>
          <h4>JELAJAHI</h4>
          <Link href="/generator/fidget-clicker">Fidget Clicker 3D</Link>
          <Link href="/generator/clicker-2d">Fidget Clicker 2D (UV)</Link>
          <Link href="/generator/puzzle-keycap">Puzzle Keycap</Link>
          <Link href="/generator/keychain-uv">Gantungan Kunci UV</Link>
          <Link href="/tentang">Tentang GifteryArt</Link>
        </div>
        <div>
          <h4>BISA KAMI BANTU?</h4>
          <Link href="/cara-pesan">Cara pesan</Link>
          <Link href="/bantuan">Pertanyaan umum</Link>
          <Link href="/dashboard">Desain & pesananmu</Link>
        </div>
      </div>
      <div className="container footer-bottom">
        <span>
          © {new Date().getFullYear()} GifteryArt. Made with a little joy.
        </span>
        <div>
          <Link href="/privasi">Privasi</Link>
          <Link href="/ketentuan">Ketentuan</Link>
          <span className="country-dot">
            <span>Indonesia</span>
          </span>
        </div>
      </div>
    </footer>
  );
}
