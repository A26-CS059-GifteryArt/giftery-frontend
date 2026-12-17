"use client";
import Link from "next/link";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { getDesignTemplate } from "@/lib/design-templates.mjs";
import {
  ArrowUpRight,
  ArrowRight,
  Copy,
  Check,
} from "lucide-react";

import dynamic from "next/dynamic";
import { DemoNotice, KeyArt, Eyebrow } from "./ui";

const PuzzleMaker = dynamic(() => import("./puzzle-maker").then(module => module.PuzzleMaker));

const FidgetMaker = dynamic(() => import("./fidget-maker").then(module => module.FidgetMaker));

const KeychainMaker = dynamic(() => import("./keychain-maker").then(module => module.KeychainMaker));

export function EditorPreview({ studio }: { studio: "puzzle" | "clicker" | "clicker-uv" | "keychain" }) {
  return <Suspense fallback={<p role="status">Memuat studio…</p>}><TemplateEditor studio={studio} /></Suspense>;
}

function TemplateEditor({ studio }: { studio: "puzzle" | "clicker" | "clicker-uv" | "keychain" }) {
  const searchParams = useSearchParams();
  const template = getDesignTemplate(searchParams.get("template"), studio);
  const editorKey = `${studio}:${template?.id ?? "default"}`;
  if (studio === "puzzle") return <PuzzleMaker key={editorKey} initialTemplate={template} />;
  if (studio === "keychain") return <KeychainMaker />;
  if (studio === "clicker-uv") return <FidgetMaker initialUv />;
  return <FidgetMaker key={editorKey} initialTemplate={template} />;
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
