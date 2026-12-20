# Giftery Art — Frontend Web Application (`A26-CS059`)

Aplikasi web antarmuka pelanggan dan studio konfigurasi 3D/UV interaktif untuk UMKM **Giftery Art** (Capstone Project Asah 2026 — Tim `A26-CS059`). Untuk Dashboard Admin/Operator produksi berada pada aplikasi terpisah di [giftery-dashboard](../giftery-dashboard/README.md).

---

## Daftar Isi

- [Panduan Penggunaan](#panduan-penggunaan)
- [Stack Teknologi](#stack-teknologi)
- [Struktur Direktori](#struktur-direktori)
- [Menjalankan di Lokal](#menjalankan-di-lokal)
- [Variabel Lingkungan (`.env.local`)](#variabel-lingkungan-envlocal)
- [CI/CD (GitHub Actions)](#cicd-github-actions)
- [Dokumen Terkait](#dokumen-terkait)

---

## Panduan Penggunaan

Panduan ini menjelaskan langkah penggunaan fitur utama **Giftery Art** mulai dari membuka aplikasi pelanggan hingga memperoleh kode desain `GFT-XXXXXX` untuk checkout di Shopee, dilanjutkan alur admin dan operator produksi pada [giftery-dashboard](https://github.com/A26-CS059-GifteryArt/giftery-dashboard).

> **Video Demo Produk:** <!-- TODO: Ganti placeholder di bawah dengan tautan video demo -->
> `[Placeholder: Tautan Video Demo Penggunaan Produk]`

### Tautan Aplikasi

| Aplikasi | URL | Pengguna |
| :--- | :--- | :--- |
| Frontend Pelanggan & Studio 3D/UV | [https://giftery-frontend.vercel.app/](https://giftery-frontend.vercel.app/) | Pelanggan |
| Dashboard Admin & Operator | [https://giftery-dashboard.vercel.app/](https://giftery-dashboard.vercel.app/) | Admin UMKM & Operator Produksi |

---

### A. Alur Pelanggan (Membuka Aplikasi hingga Kode Desain `GFT-XXXXXX`)

#### 1. Buka Aplikasi dan Pilih Studio Produk

1. Buka [https://giftery-frontend.vercel.app/](https://giftery-frontend.vercel.app/).
2. Klik **Mulai mendesain** atau **Coba desain** pada bilah navigasi untuk membuka halaman pilihan studio (`/generator`).

![Halaman utama Giftery Art](./docs/images/01-landing.png)

3. Pilih salah satu dari empat studio produk sesuai kebutuhan:
   - **Puzzle Keycap** (`/generator/puzzle-keycap`) — rangkaian tombol mekanikal custom bertuliskan nama (`1–8` karakter).
   - **Fidget Clicker 3D** (`/generator/fidget-clicker`) — satu switch MX dengan cetak 3D warna filamen (maks. `4` warna).
   - **Fidget Clicker 2D (UV)** (`/generator/clicker-2d`) — satu switch MX dengan cetak UV full-color untuk gambar lebih dari `4` warna.
   - **Gantungan Kunci UV** (`/generator/keychain-uv`) — gantungan kunci dengan permukaan cetak UV full-color.

![Pilihan katalog studio produk di halaman Generator](./docs/images/02-studio-catalog.png)

#### 2. Konfigurasi Desain pada Studio

- **Puzzle Keycap (`/generator/puzzle-keycap`)**:
  1. *(Opsional)* Klik **Buat draf dengan AI**, tulis permintaan teks (mis. nama dan kombinasi warna), tinjau ringkasan draf serta daftar klarifikasi dari AI, lalu terapkan ke editor. Draf AI selalu dapat disunting dan tidak langsung menjadi desain final.
  2. Atur konfigurasi secara manual melalui panel langkah di sisi kanan:
     - **01 Nama & jenis huruf**: masukkan teks `1–8` karakter dan pilih jenis huruf.
     - **02 Ukuran & bentuk tombol**: pilih ukuran dan gaya casing/base.
     - **03 Warna tombol**: pilih warna huruf dan warna body untuk tiap posisi tombol dari palet filamen.
     - **04 Pratinjau**: putar dan perbesar model 3D pada pelat cetak Bambu Lab A1 (`256 × 256 mm`), serta ganti tampilan **Dirakit** atau **Terpisah**.

![Studio interaktif Puzzle Keycap dengan pratinjau 3D](./docs/images/03-puzzle-keycap.png)

- **Fidget Clicker 3D & Pengalihan ke Clicker 2D (UV) (`/generator/fidget-clicker`)**:
  1. Pada **01 Motif**, pilih mode **Teks** atau unggah **Gambar** (`PNG`, `JPG`, `WEBP`, atau `SVG`, maks. `5 MB`).
  2. Atur **02 Warna** (maks. `4` warna filamen AMS, termasuk tutup tombol dan dasar), **03 Bentuk & ukuran**, **04 Gantungan** (opsional), dan tinjau pada **05 Pratinjau** (**Dirakit / Terpisah / Potongan**).
  3. Jika gambar yang diunggah memiliki lebih dari `4` warna filamen, sistem menampilkan peringatan batas warna dan menyediakan tombol **Lanjut ke Clicker 2D (UV)** agar motif full-color tetap dapat diproduksi dengan cetak UV.

![Studio interaktif Fidget Clicker 3D](./docs/images/04-fidget-clicker.png)

- **Gantungan Kunci UV (`/generator/keychain-uv`)**:
  1. Unggah gambar (`PNG`, `JPG`, `WEBP`, atau `SVG`, maks. `5 MB`) dan aktifkan **Hapus latar putih** bila diperlukan.
  2. Pilih **Warna dasar** filamen 3D serta bentuk/lubang gantungan.
  3. Atur posisi, skala, dan rotasi gambar pada **Acuan koordinat UV** hingga berada di dalam garis batas area aman cetak, lalu tinjau hasilnya pada viewport 3D.

![Studio Gantungan Kunci UV dengan acuan koordinat cetak](./docs/images/05-keychain-uv.png)

#### 3. Setujui Desain, Salin Kode `GFT-XXXXXX`, dan Checkout di Shopee

1. Pada kartu ringkasan di kanan bawah studio, periksa **varian Shopee** dan **estimasi harga**.
2. Klik **Setujui Desain**. Sistem memproses tiga tahap secara berurutan: *Memvalidasi desain…* → *Menyiapkan berkas produksi…* → *Menyimpan desain final…*.
3. Setelah tersimpan, browser otomatis diarahkan ke halaman detail desain `/desain/GFT-XXXXXX`.

![Halaman detail desain final dengan kode GFT-SE34RH dan tombol Shopee](./docs/images/06-design-receipt.png)

4. Klik **Salin kode** untuk menyalin kode unik (`GFT-XXXXXX`).
5. Klik **Buka Listing Shopee**, pilih varian yang sesuai dengan halaman detail desain, lalu **tempelkan kode `GFT-XXXXXX` pada kolom Catatan Pesanan Shopee** saat checkout agar tim produksi dapat mencocokkan pesanan dengan berkas desain Anda.

---

### B. Alur Admin & Operator Produksi (`giftery-dashboard`)

#### 1. Masuk ke Dashboard (`/admin/login`)

1. Buka [https://giftery-dashboard.vercel.app/admin/login](https://giftery-dashboard.vercel.app/admin/login).
2. Masukkan **Email** dan **Kata sandi** akun Admin atau Operator, lalu klik **Masuk**.
   - Peran **Admin** dapat mengakses menu **Desain produksi** dan **Pemetaan Shopee**.
   - Peran **Operator** hanya mengakses menu **Desain produksi**.

![Halaman login Dashboard Admin dan Operator Giftery Art](./docs/images/07-admin-login.png)

#### 2. Cari Kode Desain dari Pesanan Shopee (`/admin`)

1. Masukkan kode desain dari kolom Catatan Pesanan Shopee (mis. `GFT-SE34RH`) atau judul desain pada kolom **Kode desain atau judul**.
2. Gunakan filter **Kategori** dan **Status review** bila diperlukan, lalu klik **Terapkan** (atau **Reset** untuk menghapus filter).
3. Buka dropdown pada baris desain untuk melihat **pratinjau cepat** tampak atas model `.3mf` dan daftar warna filamen unik, atau klik judul desain untuk membuka halaman rincian produksi.

#### 3. Inspeksi Rincian, Unduh Berkas Produksi, dan Catat Review (`/admin/designs/[code]`)

1. **Pratinjau 3D desain**: putar, zoom, reset kamera, ganti sudut (**Perspektif / Atas / Bawah**), serta pilih tampilan **Disatukan / Terpisah**.
2. **Komponen & Filamen AMS**: periksa rincian komponen produksi dan daftar **Filamen AMS (Slot 1–4)** beserta kode warna hex untuk persiapan di Bambu Studio. Untuk desain UV, panel **Penyelarasan UV** otomatis tampil bersama overlay dan parameter koordinat `mm`.
3. **Berkas produksi**: klik **Unduh** untuk mengambil berkas `.3mf`, `.stl` (jika tersedia), atau gambar UV `.png` siap produksi.
4. **Review operator**: pilih **Status review**, tentukan **Hasil uji fisik** (`Belum diuji`, `Lulus`, atau `Tidak lulus`), centang **Pemeriksaan dimensi dan orientasi digital lulus** bila sesuai, isi **Catatan inspeksi**, lalu klik **Simpan review**.

#### 4. Kelola Pemetaan Varian Shopee — Khusus Admin (`/admin/shopee-mappings`)

1. Buka menu **Pemetaan Shopee** untuk melihat daftar varian, harga, tautan listing, dan status konfirmasi UMKM.
2. Klik **Tambah varian** (untuk pemetaan baru) atau **Ubah** (pada baris yang ada), lalu isi **Nama varian**, **Harga (Rp)**, dan **Tautan listing**.
3. Centang **Pemetaan sudah dikonfirmasi oleh UMKM** untuk mengubah status dari *Simulasi* menjadi *Terkonfirmasi*, lalu klik **Simpan pemetaan**.

---

### C. Arti Pesan dan Status Penting

| Pesan / Status | Lokasi | Arti dan Tindakan yang Perlu Dilakukan |
| :--- | :--- | :--- |
| **Kode desain `GFT-XXXXXX`** | `/desain/[code]` | Identitas unik desain final. Salin dan tempelkan pada kolom **Catatan Pesanan Shopee** saat checkout. |
| **Status desain: Disetujui** | `/desain/[code]` | Desain telah terkunci permanen dan berkas produksinya tersimpan; tidak dapat diubah lagi. Buat desain baru jika ingin mengganti konfigurasi. |
| **Status Shopee: Simulasi uji / Terkonfirmasi** | Studio & `/desain/[code]` | *Simulasi uji* berarti harga/tautan varian masih menggunakan data uji sebelum dikonfirmasi UMKM; *Terkonfirmasi* berarti sudah diverifikasi Admin di `/admin/shopee-mappings`. |
| **Peringatan batas 4 warna filamen** (`Lanjut ke Clicker 2D (UV)`) | Studio Fidget Clicker 3D | Motif melebihi batas 4 slot filamen cetak 3D AMS. Klik **Lanjut ke Clicker 2D (UV)** untuk melanjutkan dengan cetak UV full-color. |
| **Pesan validasi / batas karakter (`1–8` huruf)** | Studio Puzzle Keycap | Teks kosong atau melebihi 8 karakter tidak dapat disetujui. Perbaiki input hingga jumlah huruf sesuai batas. |
| **Pesan fallback Asisten AI** | Studio Puzzle Keycap | Layanan draf AI sedang tidak tersedia; lanjutkan penyusunan desain secara manual pada form studio. |
| **Status review operator** (`Menunggu review`, `Terverifikasi digital`, `Terverifikasi fisik`, `Perlu klarifikasi`, `Sudah dicetak`) | Dashboard (`/admin`) | Menunjukkan progres verifikasi digital, uji cetak fisik, permintaan klarifikasi ke pelanggan, hingga pesanan selesai dicetak. |
| **Kode desain tidak dikenal** / **Tidak ada desain** | Dashboard (`/admin`) | Kode dari catatan pesanan Shopee tidak cocok dengan desain tersimpan; periksa kembali ejaan kode `GFT-XXXXXX` bersama pembeli. |
| **Akses dibatasi** | Dashboard (`/admin/shopee-mappings`) | Halaman pemetaan Shopee khusus untuk peran **Admin**; akun **Operator** tidak dapat mengakses atau mengubah pemetaan. |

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
