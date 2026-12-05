# Arsitektur Frontend — Giftery Art

Dokumen ini menjelaskan struktur halaman, sistem desain visual, mekanisme pratinjau 3D/UV, serta integrasi API Backend untuk aplikasi web **Giftery Art**.

---

## 1. Peta Rute Aplikasi (App Router)

Menggantikan rute catch-all statis prototipe menjadi rute eksplisit agar mudah dirawat dan terhubung penuh dengan API Backend:

| Rute | Akses | Fungsi |
| :--- | :--- | :--- |
| `/` | Publik | Landing page dengan showcase 3D interaktif, ringkasan 4 langkah pemesanan, kartu 3 kategori produk, FAQ, dan CTA menuju `/generator`. |
| `/generator` | Publik | Hub pemilihan kategori: **Puzzle Keycap** (`PUZZLE_KEYCAP`), **Fidget Clicker 3D/2D** (`CLICKER_3D` / `CLICKER_2D_UV`), dan **Gantungan Kunci UV** (`KEYCHAIN_UV`). |
| `/generator/puzzle-keycap` | Publik | Studio Puzzle Keycap (1–8 huruf, font, warna per huruf & latar, warna base, Asisten AI + fallback manual). |
| `/generator/fidget-clicker` | Publik | Studio Fidget Clicker dengan validasi ≤ 4 warna untuk `CLICKER_3D` dan pengalihan otomatis ke `CLICKER_2D_UV` bila > 4 warna. |
| `/generator/keychain-uv` | Publik | Studio Gantungan Kunci UV dengan editor posisi gambar pada acuan koordinat base 3D yang sama. |
| `/desain/[code]` | Publik | Halaman ringkasan desain final terkunci: menampilkan **Kode Desain (`GFT-XXXXXX`)**, tombol salin kode, rincian varian, harga, dan tombol menuju listing **Shopee**. |
| `/cara-pesan`, `/tentang`, `/bantuan`, `/privasi`, `/ketentuan` | Publik | Halaman informasi alur pemesanan dan panduan pengguna. |
| `/admin/login` | Publik | Halaman masuk Admin toko dan Operator produksi. |
| `/admin` | JWT (`ADMIN`/`OPERATOR`) | Pencarian cepat berdasarkan **Kode Desain** dan daftar desain masuk beserta status review operator. |
| `/admin/designs/[code]` | JWT (`ADMIN`/`OPERATOR`) | Rincian spesifikasi per komponen, daftar warna filamen AMS (slot 1–4), viewer keselarasan base 3D–UV, unduhan `.3mf`/UV/overlay, dan form status inspeksi operator. |
| `/admin/shopee-mappings` | JWT (`ADMIN`) | Pengelolaan daftar varian, harga, tautan Shopee, dan status konfirmasi UMKM (`isSimulated`). |

---

## 2. Sistem Desain Visual

Mengikuti identitas visual prototipe agar pengalaman pengguna tetap konsisten dan ramah UMKM:

- **Palet Warna**:
  - Latar utama: Krem hangat (`#FDFBF2`) dengan kartu putih bersih dan aksen pastel per kategori (biru muda, pink lembut, lavender).
  - Aksen utama: Biru royal (`#2458E9`) untuk CTA, step bar, dan kontrol aktif.
  - Teks: Biru dongker gelap (`#112A5C`) untuk judul, abu-abu slate untuk teks isi.
- **Tata Letak Studio (2 Kolom)**:
  - **Kiri (~65%)**: Viewport interaktif (build plate virtual Bambu Lab A1 `256 × 256 mm` dengan indikator dimensi real-time dalam `mm`, mode kamera `Perspektif`/`Atas`/`Bawah`, serta toggle `Dirakit`/`Terpisah`).
  - **Kanan (~35%)**: Panel accordion bernomor (`01`, `02`, ...) dengan seluruh label diseragamkan dalam **Bahasa Indonesia**.

---

## 3. Arsitektur Engine 3D WASM & Pengiriman ke Backend

```mermaid
flowchart LR
    UI["Studio Controls (React State)"] -->|Settings JSON| Worker["Web Worker (public/fidget-runtime/worker.mjs)"]
    Worker -->|Manifold-3D CSG| Three["Three.js Viewport (Preview Real-time)"]
    UI -->|Klik Setujui Desain| Export["export.mjs + Canvas Screenshot"]
    Export -->|.3mf + previewPng + artwork| ApproveAPI["POST /api/v1/designs/approve"]
```

- **Pratinjau & Ekspor Lokal**:
  - `public/fidget-runtime/worker.mjs` menjalankan `manifold.wasm`, `geometry.mjs`, `puzzle.mjs`, `cap-profile.mjs`, dan `mesh-quality.mjs` tanpa membebani server.
  - Perubahan warna filamen, huruf, ukuran, atau hang tab diperbarui secara langsung di viewport Three.js.
- **Pengemasan Saat Persetujuan (Approve)**:
  1. Panggil `POST /api/v1/designs/validate` terlebih dahulu untuk menangkap pelanggaran aturan sebelum membuat berkas final.
  2. Jika valid, frontend meminta Worker mengekspor file `.3mf` multi-warna (`export.mjs`) dan menangkap `PREVIEW_PNG` dari canvas Three.js.
  3. Mengirim `multipart/form-data` ke `POST /api/v1/designs/approve`, lalu mengarahkan pengguna ke `/desain/[code]`.

---

## 4. Sistem Koordinat Bersama Base 3D ↔ Gambar UV

Untuk `CLICKER_2D_UV` dan `KEYCHAIN_UV`, pratinjau 2D alignment canvas dan tekstur 3D memakai acuan posisi yang sama persis dengan processor UV di Backend:

- **Sistem Satuan**: Milimeter (`mm`), titik pusat `(0, 0)` berada di tengah permukaan atas base 3D.
- **Objek `uvRegistration`**:
  - `baseWidthMm`, `baseHeightMm`
  - `printAreaWidthMm`, `printAreaHeightMm` (area aman di dalam bezel/bingkai base)
  - `offsetXMm`, `offsetYMm`
  - `scale`, `rotationDeg`, `dpi` (`≥ 300`)
- **Sinkronisasi**:
  - Ketika pelanggan menggeser/memperbesar/memutar gambar di canvas konfigurator, nilai `(offsetXMm, offsetYMm, scale, rotationDeg)` langsung diperbarui, diproyeksikan ke tekstur permukaan base 3D di Three.js, dan dikirim ke Backend saat `approve`.
  - Backend memakai nilai yang sama untuk merender `UV_IMAGE` dan `ALIGNMENT_OVERLAY` yang dilihat operator di `/admin/designs/[code]`.

---

## 5. Lapisan Klien API & Penanganan State

- **`lib/api/client.ts`**: Wrapper `fetch` dengan base URL `NEXT_PUBLIC_API_BASE_URL`, menyisipkan token JWT untuk rute admin, dan memetakan format error `{ success: false, error: { code, message, details } }` ke tipe TypeScript yang aman.
- **State Khusus yang Wajib Ditangani UI**:
  - `COLOR_LIMIT_EXCEEDED_USE_2D`: Munculkan banner/modal pengalihan yang jelas dari Clicker 3D ke Clicker 2D (UV) tanpa menghapus gambar yang sudah diunggah pelanggan.
  - `fallbackManual: true` pada Asisten AI: Tampilkan pemberitahuan ringan bahwa asisten AI sedang tidak tersedia dan arahkan fokus ke editor manual keycap.
  - `isSimulated: true` pada Shopee Mapping: Tampilkan lencana informatif `"Harga & tautan simulasi uji"` sampai admin menandainya terkonfirmasi oleh UMKM.
