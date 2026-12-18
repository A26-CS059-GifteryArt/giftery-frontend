"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import {
  Gift,
  Menu,
  X,
  ChevronDown,
  ArrowUpRight,
} from "lucide-react";

const helpLinks = [
  { href: "/bantuan", label: "Pertanyaan umum" },
  { href: "/cara-pesan", label: "Cara pesan" },
];

export function Header() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [dropdown, setDropdown] = useState<"products" | "help" | null>(null);
  const helpButton = useRef<HTMLButtonElement>(null);
  function closeNav() {
    setDropdown(null);
    setOpen(false);
  }
  return (
    <header className={path === "/" ? "site-header home-header" : "site-header"}>
      <div className="nav-wrap">
        <Link className="brand" href="/" onClick={closeNav}>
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
            onClick={closeNav}
          >
            Beranda
          </Link>
          <div className="nav-dropdown">
            <button
              className={path.startsWith("/generator") ? "active" : ""}
              aria-expanded={dropdown === "products"}
              onClick={() => setDropdown(dropdown === "products" ? null : "products")}
            >
              Generator <ChevronDown size={14} />
            </button>
            {dropdown === "products" && (
              <div className="dropdown-panel">
                <Link
                  className="dropdown-featured"
                  href="/generator"
                  onClick={closeNav}
                >
                  Semua kreasi <ArrowUpRight size={15} />
                </Link>
                <Link
                  href="/generator/fidget-clicker"
                  onClick={closeNav}
                >
                  Fidget Clicker 3D
                </Link>
                <Link
                  href="/generator/clicker-2d"
                  onClick={closeNav}
                >
                  Fidget Clicker 2D (UV)
                </Link>
                <Link
                  href="/generator/puzzle-keycap"
                  onClick={closeNav}
                >
                  Puzzle Keycap
                </Link>
                <Link
                  href="/generator/keychain-uv"
                  onClick={closeNav}
                >
                  Gantungan Kunci UV
                </Link>
              </div>
            )}
          </div>
          <Link
            className={path === "/template" ? "active" : ""}
            aria-current={path === "/template" ? "page" : undefined}
            href="/template"
            onClick={closeNav}
          >
            Template
          </Link>
          <Link
            className={path === "/tentang" ? "active" : ""}
            href="/tentang"
            onClick={closeNav}
          >
            Tentang
          </Link>
          <div
            className="nav-dropdown"
            onKeyDown={(event) => {
              if (event.key === "Escape" && dropdown === "help") {
                setDropdown(null);
                helpButton.current?.focus();
              }
            }}
          >
            <button
              ref={helpButton}
              type="button"
              className={path === "/bantuan" || path === "/cara-pesan" ? "active" : ""}
              aria-expanded={dropdown === "help"}
              onClick={() => setDropdown(dropdown === "help" ? null : "help")}
            >
              Bantuan <ChevronDown size={14} />
            </button>
            {dropdown === "help" && (
              <div className="dropdown-panel">
                {helpLinks.map(({ href, label }) => (
                  <Link
                    key={href}
                    href={`${href}#top`}
                    aria-current={path === href ? "page" : undefined}
                    onNavigate={() => {
                      closeNav();
                      if (path === href) window.scrollTo({ top: 0, behavior: "instant" });
                    }}
                  >
                    {label}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </nav>
        <div className="nav-actions">
          <Link className="button small" href="/generator" onClick={closeNav}>
            Coba desain <ArrowUpRight size={16} />
          </Link>
          <button
            className="menu-toggle"
            aria-label={open ? "Tutup menu" : "Buka menu"}
            aria-expanded={open}
            onClick={() => open ? closeNav() : setOpen(true)}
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
