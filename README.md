# Giftery Art — Frontend Web Application (`A26-CS059`)

Aplikasi web antarmuka pelanggan dan studio konfigurasi 3D/UV interaktif untuk UMKM **Giftery Art** (Capstone Project Asah 2026 — Tim `A26-CS059`). Untuk Dashboard Admin/Operator produksi berada pada aplikasi terpisah di [giftery-dashboard](../giftery-dashboard/README.md).

---

## Daftar Isi

- [Stack Teknologi](#stack-teknologi)
- [Struktur Direktori](#struktur-direktori)
- [Menjalankan di Lokal](#menjalankan-di-lokal)
- [Variabel Lingkungan (`.env.local`)](#variabel-lingkungan-envlocal)
- [CI/CD (GitHub Actions)](#cicd-github-actions)
- [Dokumen Terkait](#dokumen-terkait)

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

## Struktur Direktori

```text
frontend/
├── app/
│   ├── page.tsx                        # Landing page & showcase 3D
│   └── [...slug]/page.tsx              # Rute publik: /generator, /generator/puzzle-keycap,
│                                       # /generator/fidget-clicker, /generator/clicker-2d,
│                                       # /generator/keychain-uv, /desain/[code], & halaman info
├── components/
│   ├── fidget/                         # Komponen studio bersama: scene.tsx, uv-studio.tsx,
│   │                                   # approve-design.tsx, color-picker.tsx, catalog.tsx,
│   │                                   # artwork-analysis.tsx, keycap-assistant.tsx, maker.module.css
│   ├── product-visual.tsx              # Showcase & thumbnail 3D kartu kategori (/generator)
│   ├── uv-product-scene.tsx            # Scene 3D Three.js thumbnail Clicker 2D UV & Keychain UV
│   ├── design-receipt.tsx              # Halaman ringkasan desain terkunci (/desain/[code])
│   ├── fidget-maker.tsx                # Logika & UI Fidget Clicker 3D serta Clicker 2D (UV)
│   ├── puzzle-maker.tsx                # Logika & UI Puzzle Keycap
│   └── keychain-maker.tsx              # Logika & UI Gantungan Kunci UV
├── lib/
│   ├── api/                            # Typed HTTP client ke Backend (/api/v1)
│   └── fidget/                         # Types & helper artwork/koordinat UV
├── public/
│   └── fidget-runtime/                 # Web Worker Manifold-3D WASM, pembersihan inlay gambar
│                                       # (geometry.mjs), simplifikasi mesh watertight
│                                       # (mesh-quality.mjs), & font TTF
└── tests/
    └── *.test.mjs                      # Uji regresi geometri 3D, ekspor 3MF/STL, UV, & katalog
```

> Dashboard Admin/Operator (`/admin/*`) dikelola pada direktori terpisah [`giftery-dashboard/`](../giftery-dashboard/README.md).

---

## Menjalankan di Lokal

### Prasyarat

- **Node.js** `>= 20.9`

### 1. Instal dependensi

```bash
npm ci
```

### 2. Konfigurasi variabel lingkungan (opsional)

```bash
cp .env.example .env.local
```

Atur `NEXT_PUBLIC_API_BASE_URL=http://localhost:4000/api/v1` di `.env.local` untuk terhubung ke backend lokal (pastikan backend mengizinkan `http://localhost:3000` pada `CORS_ORIGIN`). Mulai ulang server development atau build ulang aplikasi setelah mengubah variabel lingkungan.

- Jika `NEXT_PUBLIC_API_BASE_URL` dikosongkan atau backend tidak terjangkau, studio tetap berjalan secara mandiri di browser menggunakan data demo.
- Untuk menguji integrasi katalog tanpa menjalankan backend penuh, jalankan server fixture tiruan lalu arahkan `.env.local` ke alamat tersebut:

```bash
node tests/fixtures/catalog-api.mjs
```

Lalu atur `NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:4000/api/v1`.

### 3. Jalankan server development

```bash
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000) di browser Anda.

### 4. Skrip yang tersedia

```bash
npm run lint                   # Jalankan ESLint
npm run build                  # Build untuk produksi
npm start                      # Jalankan server produksi
node --test tests/*.test.mjs   # Jalankan uji regresi geometri & katalog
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

## CI/CD (GitHub Actions)

Alur integrasi berkelanjutan dan deployment didefinisikan pada [.github/workflows/ci.yml](./.github/workflows/ci.yml) menggunakan **Node.js 22**:

- **Trigger**: berjalan otomatis pada setiap **Pull Request** ke `main`, **push** ke `main`, atau manual melalui `workflow_dispatch`.
- **Job `check`**: menjalankan `npm ci`, `npm run lint`, `npx next typegen && npx tsc --noEmit`, `node --test tests/*.test.mjs`, dan `npm run build`.
- **Job `deploy`**: hanya berjalan setelah `check` lolos saat push/merge ke `main` (atau `workflow_dispatch`) untuk men-deploy Production ke Vercel (`vercel deploy --prod`).
- **GitHub Repository Secrets**: atur `VERCEL_TOKEN`, `VERCEL_ORG_ID`, dan `VERCEL_PROJECT_ID` pada **Settings → Secrets and variables → Actions** di repository GitHub (atau gunakan Organization Secrets untuk `VERCEL_TOKEN` & `VERCEL_ORG_ID`).
- **Konfigurasi Vercel (`vercel.json`)**: `git.deploymentEnabled.main` disetel `false` agar Vercel tidak otomatis men-deploy branch `main` sebelum job `check` lolos.

---

## Dokumen Terkait

- [ARCHITECTURE.md](./ARCHITECTURE.md) — Peta rute, sistem desain visual, arsitektur engine 3D WASM, sistem koordinat UV–Base, dan integrasi API.
- [USER_FLOWS.md](./USER_FLOWS.md) — Spesifikasi langkah demi langkah dan kriteria penerimaan untuk 5 alur pengguna utama.
- [IMPLEMENTATION_PLAN.md](./IMPLEMENTATION_PLAN.md) — Tahapan implementasi berurutan, pemetaan gap prototipe → MVP, dan checklist pengujian.
- Referensi backend: [API_CONTRACT.md](https://github.com/A26-CS059-GifteryArt/giftery-backend/blob/main/API_CONTRACT.md) dan [DATABASE.md](https://github.com/A26-CS059-GifteryArt/giftery-backend/blob/main/DATABASE.md).
