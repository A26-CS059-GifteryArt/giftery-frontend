# Rencana Implementasi Frontend — Giftery Art

Dokumen ini memetakan celah antara prototipe `JeremyTjahjana/giftery` dan target MVP pada `PLAN.md`, serta mengurutkan fase implementasi frontend.

---

## 1. Pemetaan Gap: Prototipe vs Target MVP

| Fitur | Kondisi di Prototipe (`giftery-rho`) | Target MVP (`PLAN.md`) |
| :--- | :--- | :--- |
| **Puzzle Keycap** | Ada (3D Manifold WASM + ekspor `.3mf`/`.stl`/`.png` lokal) | Terhubung ke katalog backend, validasi server, & alur **Setujui Desain** |
| **Asisten AI Keycap** | Belum ada | Panel prompt teks → `POST /api/v1/ai/keycap-draft` → tampil draf + klarifikasi → review user + fallback manual |
| **Clicker 3D** | Slider warna gambar 2–8 tanpa batas 4 warna | Batas **≤ 4 warna filamen** ditegakkan (FE + BE `POST /uploads/artwork`) |
| **Clicker 2D (UV)** | Belum ada | Pengalihan otomatis dari Clicker 3D bila > 4 warna + editor posisi UV |
| **Gantungan Kunci UV** | Belum ada | Konfigurator baru (`/generator/keychain-uv`) dengan acuan koordinat base 3D ↔ gambar UV |
| **Persetujuan, Kode & Shopee** | Demo statis (`/desain/gift`, tautan generik) | Persetujuan nyata → `GFT-XXXXXX` + halaman `/desain/[code]` + varian, harga & tautan Shopee terpetakan |
| **Dashboard Admin & Operator** | Belum ada (`/admin` 404) | Rute `/admin/*` terproteksi JWT: lookup kode, tabel komponen, overlay base–UV, unduh berkas cetak, status review, kelola Shopee |
| **Konsistensi Bahasa UI** | Fidget Clicker berbahasa Inggris (`01 Artwork`..`06 Export`) | Seluruh studio diseragamkan dalam **Bahasa Indonesia** |

---

## 2. Fase Implementasi

### Fase 1 — Setup Basis Prototipe & Lapisan API
- Adopsi codebase `JeremyTjahjana/giftery` ke folder `frontend/` dan verifikasi engine `public/fidget-runtime/` + `node --test tests/fidget-geometry.test.mjs` tetap berjalan.
- Bangun `lib/api/` (HTTP client, tipe request/response sesuai `backend/API_CONTRACT.md`, handler auth token admin).
- Ganti data hardcoded `lib/demo.ts` pada konfigurator dengan panggilan `GET /api/v1/catalog/options` dan `GET /api/v1/catalog/shopee-mappings`.

### Fase 2 — Lengkapi 3 Kategori Konfigurator & Guard Produksi
- **Puzzle Keycap (`puzzle-maker.tsx`)**: Pastikan validasi 1–8 karakter, warna huruf/latar per tombol, dan base sinkron dengan skema backend.
- **Clicker 3D & 2D (`fidget-maker.tsx`)**:
  - Hubungkan unggah gambar ke `POST /api/v1/uploads/artwork`.
  - Terapkan batas ≤ 4 warna untuk `CLICKER_3D`; tampilkan banner & tombol/auto-switch ke `CLICKER_2D_UV` saat warna > 4.
  - Tambah **Canvas Acuan Koordinat UV** (`uvRegistration`) yang terhubung ke tekstur permukaan base 3D.
- **Gantungan Kunci UV (`keychain-maker.tsx` + `/generator/keychain-uv`)**:
  - Bangun konfigurator gantungan kunci UV memakai komponen viewport & canvas koordinat `mm` yang sama dengan Clicker 2D UV.
- Seragamkan seluruh label UI studio ke Bahasa Indonesia.

### Fase 3 — Asisten AI Keycap & Alur Persetujuan + Shopee
- Tambahkan komponen **AI Keycap Assistant Drawer** di `/generator/puzzle-keycap`:
  - Input prompt, loading state, tampilan ringkasan draf & daftar pertanyaan klarifikasi, tombol **"Terapkan ke Editor"**, serta banner fallback manual saat `fallbackManual: true`.
- Tambahkan alur **Setujui Desain** bersama di ketiga konfigurator:
  - Panggil `POST /api/v1/designs/validate` dan tampilkan error per field bila ada.
  - Ekspor `.3mf` & `PREVIEW_PNG` dari Web Worker, kirim ke `POST /api/v1/designs/approve`, lalu redirect ke `/desain/[code]`.
- Bangun halaman `/desain/[code]` berbasis data real `GET /api/v1/designs/:code` (kode desain `GFT-XXXXXX`, tombol salin, detail varian, harga, status simulasi/terkonfirmasi, dan tautan Shopee).

### Fase 4 — Dashboard Admin & Operator (`/admin`)
- Halaman `/admin/login` (autentikasi JWT).
- Halaman `/admin` (pencarian Kode Desain + filter kategori & status review).
- Halaman `/admin/designs/[code]` (tabel rincian komponen, mapping slot AMS 1–4, preview `ALIGNMENT_OVERLAY`, tombol unduh `.3mf`/UV PNG, form update review operator, dan penanganan kode tidak dikenal).
- Halaman `/admin/shopee-mappings` (kelola varian, harga, tautan Shopee, dan konfirmasi UMKM).

### Fase 5 — Verifikasi Skenario Uji (`PLAN.md`)
- Uji regresi geometri: `node --test tests/fidget-geometry.test.mjs`.
- Uji seluruh skenario alur pengguna di [USER_FLOWS.md](./USER_FLOWS.md):
  1. Keycap `"ADAM"` (berhasil) vs 9 huruf & field kosong (ditandai error sebelum approve).
  2. Clicker motif ≤ 4 warna (3D) vs > 4 warna (otomatis diarahkan ke 2D UV).
  3. Penyelarasan posisi gambar UV terhadap base 3D pada Clicker 2D & Gantungan Kunci UV.
  4. Persetujuan tiap kategori → kecocokan tautan, varian, dan harga Shopee → lookup dashboard kode valid vs kode tidak dikenal.
  5. AI Keycap: prompt lengkap, prompt ambigu (klarifikasi), dan kondisi layanan AI mati (fallback manual).
