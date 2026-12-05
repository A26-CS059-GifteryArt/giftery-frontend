# Giftery Art — Frontend Web Application (`A26-CS059`)

Aplikasi web antarmuka pelanggan, studio konfigurasi 3D/UV interaktif, dan Dashboard Admin/Operator produksi untuk UMKM **Giftery Art** (Capstone Project Asah 2026 — Tim `A26-CS059`).

---

## Basis Prototipe & Ruang Lingkup

Frontend ini menggunakan prototipe [`JeremyTjahjana/giftery`](https://github.com/JeremyTjahjana/giftery) sebagai baseline, diimpor dari commit [`002bab451cb618d40bc1979f06bb15c09e71638f`](https://github.com/JeremyTjahjana/giftery/commit/002bab451cb618d40bc1979f06bb15c09e71638f):

- **Yang Dipertahankan & Digunakan Ulang**:
  - Identitas visual krem hangat (`#FDFBF2`) & biru royal (`#2458E9`), layout studio 2 kolom, serta halaman informasi publik.
  - Engine CAD 3D client-side pada `public/fidget-runtime/` (**Manifold-3D WASM** di Web Worker, `geometry.mjs`, `puzzle.mjs`, `mesh-quality.mjs`, `export.mjs` untuk STL & `.3mf` multi-warna, `imagetracer.js`, `opentype.js`) beserta regression test `tests/fidget-geometry.test.mjs`.
- **Yang Dibangun Baru untuk MVP**:
  - Validasi batas **4 warna filamen** pada Fidget Clicker 3D + pengalihan otomatis ke mode **Clicker 2D (UV)** bila > 4 warna.
  - Konfigurator kategori ketiga: **Gantungan Kunci UV** (`KEYCHAIN_UV`) dengan acuan koordinat base 3D ↔ gambar UV yang seragam.
  - Panel **Asisten AI Keycap** di studio Puzzle Keycap (prompt teks → draf + daftar klarifikasi → terapkan ke editor, dengan fallback manual otomatis).
  - Alur **Setujui Desain (Approve)** yang terhubung ke Backend Express + R2, menerbitkan **Kode Desain (`GFT-XXXXXX`)**, varian, harga, dan tautan **Shopee**.
  - **Dashboard Admin & Operator (`/admin`)** untuk pencarian berdasarkan Kode Desain, inspeksi rincian komponen, pengecekan overlay keselarasan base–UV, unduhan berkas `.3mf`/UV, dan pengelolaan pemetaan Shopee.

---

## Stack Teknologi

| Bagian | Teknologi |
| :--- | :--- |
| Framework | Next.js 16 (App Router) + React 19 + TypeScript |
| Styling & Ikon | Tailwind CSS v4 + `lucide-react` |
| Render 3D & Viewport | Three.js (`@types/three`) |
| Engine CAD & Ekspor 3MF/STL | `manifold-3d` (WASM di Web Worker), `imagetracerjs`, `opentype.js`, `fflate` (`zip.js`) |
| Pengujian Geometri | Node built-in test runner (`node --test tests/fidget-geometry.test.mjs`) |
| Hosting | Vercel |

---

## Rencana Struktur Direktori

```text
frontend/
├── app/
│   ├── page.tsx                        # Landing page & showcase 3D
│   ├── generator/
│   │   ├── page.tsx                    # Hub pilihan 3 kategori produk
│   │   ├── puzzle-keycap/page.tsx      # Konfigurator Puzzle Keycap + Asisten AI
│   │   ├── fidget-clicker/page.tsx     # Konfigurator Clicker 3D & Clicker 2D (UV)
│   │   └── keychain-uv/page.tsx        # Konfigurator Gantungan Kunci UV
│   ├── desain/[code]/page.tsx          # Halaman hasil persetujuan (Kode Desain + Shopee)
│   ├── admin/
│   │   ├── login/page.tsx              # Login Admin & Operator
│   │   ├── page.tsx                    # Daftar desain & pencarian cepat Kode Desain
│   │   ├── designs/[code]/page.tsx     # Rincian komponen, overlay UV & unduh berkas cetak
│   │   └── shopee-mappings/page.tsx    # Kelola varian, harga & tautan Shopee
│   └── (public-pages)/                 # tentang, bantuan, cara-pesan, privasi, ketentuan
├── components/
│   ├── studio/                         # Komponen bersama studio (sidebar, approval modal, AI drawer)
│   ├── fidget/                         # Viewport 3D Three.js, color picker, canvas alignment UV
│   ├── admin/                          # Tabel komponen, overlay viewer, review form
│   ├── fidget-maker.tsx                # Logika & UI Clicker 3D/2D
│   ├── puzzle-maker.tsx                # Logika & UI Puzzle Keycap
│   └── keychain-maker.tsx              # Logika & UI Gantungan Kunci UV
├── lib/
│   ├── api/                            # Typed HTTP client ke Backend (/api/v1)
│   └── fidget/                         # Types & helper artwork/koordinat UV
├── public/
│   └── fidget-runtime/                 # Web Worker Manifold-3D WASM & font TTF
└── tests/
    └── fidget-geometry.test.mjs        # Uji regresi geometri 3D & ekspor 3MF/STL
```

---

## Menjalankan Baseline

Gunakan Node.js 20.9 atau lebih baru:

```sh
npm ci
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000). Editor berjalan di browser dan tetap bisa dipakai dengan data demo tanpa backend. Integrasi saat ini mencakup katalog; checkout dan penyimpanan belum terhubung.

```sh
npm run lint
npm run build
node --test tests/*.test.mjs
```

---

## Variabel Lingkungan (`.env.local`)

Salin `.env.example` ke `.env.local` bila ingin menghubungkan katalog. Mulai ulang server pengembangan (atau build ulang aplikasi) setelah mengubah URL. Backend perlu mengizinkan origin frontend melalui CORS.

| Variabel | Wajib | Keterangan |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_API_BASE_URL` | Tidak | Base URL backend Express termasuk `/api/v1` (mis. `http://localhost:4000/api/v1`). Jika kosong atau API tidak dapat diakses, studio menggunakan data demo. |
| `NEXT_PUBLIC_APP_URL` | Tidak | Direncanakan untuk URL kanonik saat menyalin tautan `/desain/[code]`. |

Untuk mencoba katalog tanpa backend, jalankan `node tests/fixtures/catalog-api.mjs` dan gunakan `NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:4000/api/v1`.

---

## Dokumen Terkait

- [ARCHITECTURE.md](./ARCHITECTURE.md) — Peta rute, sistem desain visual, arsitektur engine 3D WASM, sistem koordinat UV–Base, dan integrasi API.
- [USER_FLOWS.md](./USER_FLOWS.md) — Spesifikasi langkah demi langkah dan kriteria penerimaan untuk 5 alur pengguna utama.
- [IMPLEMENTATION_PLAN.md](./IMPLEMENTATION_PLAN.md) — Tahapan implementasi berurutan, pemetaan gap prototipe → MVP, dan checklist pengujian.
