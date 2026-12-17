"use client";
import Link from "next/link";
import { useState } from "react";
import {
  ArrowUpRight,
  ArrowRight,
  Copy,
  Check,
  Plus,
  Search,
  Box,
} from "lucide-react";

import dynamic from "next/dynamic";
import { DemoNotice, KeyArt, Eyebrow } from "./ui";
import { designs, rupiah } from "@/lib/demo";

const PuzzleMaker = dynamic(() => import("./puzzle-maker").then(module => module.PuzzleMaker));

const FidgetMaker = dynamic(() => import("./fidget-maker").then(module => module.FidgetMaker));

const KeychainMaker = dynamic(() => import("./keychain-maker").then(module => module.KeychainMaker));

export function EditorPreview({ studio }: { studio: "puzzle" | "clicker" | "clicker-uv" | "keychain" }) {
  if (studio === "puzzle") return <PuzzleMaker />;
  if (studio === "keychain") return <KeychainMaker />;
  if (studio === "clicker-uv") return <FidgetMaker initialUv />;
  return <FidgetMaker />;
}

export function Dashboard() {
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState("semua");
  const shown = designs.filter(
    (d) =>
      (tab === "semua" || d.status === "Draft") &&
      `${d.name} ${d.code}`.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <>
      <div className="dashboard-heading">
        <div>
          <Eyebrow>RUANG KECIL KAMU</Eyebrow>
          <h1>Hai, teman Giftery!</h1>
          <p>Ide yang kamu simpan. Hadiah yang punya cerita.</p>
        </div>
        <Link href="/generator" className="button">
          Bikin desain baru <Plus size={17} />
        </Link>
      </div>
      <DemoNotice />
      <div className="dashboard-tabs">
        {[
          ["semua", "Semua desain"],
          ["draft", "Draft"],
        ].map(([id, label]) => (
          <button
            key={id}
            className={tab === id ? "active" : ""}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
        <Link href="/akun">
          Pengaturan akun <ArrowUpRight size={13} />
        </Link>
      </div>
      <div className="dashboard-tools">
        <h2>
          Desain tersimpan <span className="count-badge">{shown.length}</span>
        </h2>
        <label className="search-wrap">
          <Search size={15} />
          <input
            className="text-input search-input"
            aria-label="Cari desain"
            placeholder="Cari nama atau kode desain"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      </div>
      <div className="design-grid">
        {shown.map((d) => (
          <article className="design-card" key={d.id}>
            <Link href={`/desain/${d.id}`}>
              <KeyArt word={d.word} variant={d.variant} />
            </Link>
            <div className="design-card-body">
              <span>{d.type.toUpperCase()}</span>
              <h3>{d.name}</h3>
              <p className="design-code">{d.code}</p>
              <p className="design-price">{rupiah(d.price)}</p>
              <div className="design-card-bottom">
                <span
                  className={`status ${d.status === "Draft" ? "draft" : ""}`}
                >
                  {d.status}
                </span>
                <Link
                  className="icon-button"
                  href={`/desain/${d.id}`}
                  aria-label={`Lihat ${d.name}`}
                >
                  <ArrowUpRight size={16} />
                </Link>
              </div>
            </div>
          </article>
        ))}
        {shown.length === 0 && (
          <div className="empty-state">
            Belum ada desain yang cocok. Coba kata lain atau lihat semua desain.
          </div>
        )}
      </div>
      <section className="orders-section">
        <div className="dashboard-tools">
          <h2>Riwayat pesanan</h2>
          <span className="subtle-note">2 pesanan contoh</span>
        </div>
        <div className="order-list">
          {[
            {
              d: designs[0],
              qty: 2,
              date: "8 September 2026",
              status: "Selesai",
            },
            {
              d: designs[2],
              qty: 1,
              date: "9 September 2026",
              status: "Diproses",
            },
          ].map(({ d, qty, date, status }, i) => (
            <Link className="order-row" key={d.id} href={`/desain/${d.id}`}>
              <div className="order-thumb">
                <Box size={25} />
              </div>
              <div className="order-info">
                <h3>{d.name}</h3>
                <p>
                  DEMO-00{i + 1} · Shopee · {date}
                </p>
                <p>
                  {qty} × {rupiah(d.price)} · {d.code}
                </p>
              </div>
              <div className="order-money">
                <strong>{rupiah(qty * d.price)}</strong>
                <span>Subtotal · belum ongkir</span>
              </div>
              <span className="status">{status}</span>
              <ArrowUpRight size={17} />
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
export function LoginPreview() {
  const [message, setMessage] = useState("");
  return (
    <div className="auth-layout">
      <div className="auth-art">
        <Eyebrow>SELAMAT DATANG DI GIFTERYART</Eyebrow>
        <h2>
          Cerita kecilmu
          <br />
          dimulai di sini.
        </h2>
        <KeyArt word="YOU" variant="lavender" />
      </div>
      <div className="auth-form">
        <h1>Halo, kamu.</h1>
        <p>Satu langkah lebih dekat ke hadiah yang personal.</p>
        <button
          className="google-button"
          onClick={() =>
            setMessage(
              "Login Google akan tersedia saat akun dihubungkan. Untuk sekarang, jelajahi mode demo.",
            )
          }
        >
          <span className="google-g">G</span>Lanjutkan dengan Google
        </button>
        <div className="divider">atau pakai email</div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setMessage(
              "Ini preview formulir. Email tidak dikirim atau disimpan.",
            );
          }}
        >
          <label className="field-label" htmlFor="email">
            Email kamu
          </label>
          <input
            id="email"
            type="email"
            required
            className="text-input"
            placeholder="kamu@email.com"
          />
          <button className="button" type="submit">
            Lanjutkan dengan email <ArrowRight size={16} />
          </button>
        </form>
        {message && (
          <p role="status" className="control-message">
            {message}
          </p>
        )}
        <DemoNotice>Preview login · belum terhubung ke Clerk.</DemoNotice>
        <Link className="text-link auth-bottom" href="/generator">
          Jelajahi studio demo <ArrowUpRight size={14} />
        </Link>
      </div>
    </div>
  );
}
export function CopyCode({ code, demo = true }: { code: string; demo?: boolean }) {
  const [status, setStatus] = useState("");
  return (
    <>
      <button
        className="button outline"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(code);
            setStatus(demo ? "Kode contoh disalin." : "Kode desain disalin.");
          } catch {
            setStatus(`Salin manual: ${code}`);
          }
        }}
      >
        {status ? <Check size={16} /> : <Copy size={16} />}Salin kode
      </button>
      {status && (
        <p role="status" className="toast">
          {status}
        </p>
      )}
    </>
  );
}
