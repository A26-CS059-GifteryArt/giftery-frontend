# Spesifikasi Alur Pengguna (User Flows) — Giftery Art

Dokumen ini merinci perilaku antarmuka, validasi, dan kriteria penerimaan untuk 5 alur utama aplikasi frontend.

---

## 1. Alur Puzzle Keycap (Manual & Asisten AI)

**Rute**: `/generator/puzzle-keycap`

### Langkah Pelanggan
1. **Mulai dari Asisten AI (Opsional)**:
   - Pelanggan membuka panel **"Buat draf dengan AI"** dan menuliskan permintaan teks (mis. *"Buatkan keycap nama ADAM warna biru putih"* atau prompt ambigu seperti *"Buatkan keycap buat kado pacar"*).
   - Frontend mengirim prompt ke `POST /api/v1/ai/keycap-draft`.
   - Panel menampilkan **ringkasan draf** yang dikenali AI serta **daftar rincian yang perlu diklarifikasi** (`clarifications[]`, misalnya jika nama belum disebut atau warna base belum pasti).
   - Pelanggan menekan **"Terapkan Draf ke Editor"** lalu meninjau/melengkapi setiap huruf dan warna secara manual. Draf AI **tidak pernah** langsung menjadi desain final tanpa persetujuan pelanggan.
   - **Fallback Manual**: Jika backend mengembalikan `fallbackManual: true`, tampilkan pesan informatif dan buka form manual tanpa memblokir pengguna.
2. **Konfigurasi Manual**:
   - **01 Nama & Font**: Input teks `1–8` karakter (tampilkan penghitung `N/8`; jika > 8 karakter atau kosong, tampilkan error validasi jelas sebelum persetujuan) dan pilihan font (`Sans`, `Serif`, `Mono`, `Rounded`).
   - **02 Ukuran & Casing**: Pilih ukuran (`Kecil`, `Sedang`, `Besar`) dan warna/gaya base (`Smooth` / `Bubbly`).
   - **03 Warna per Huruf**: Tab per posisi huruf (`Tombol 1..N`) untuk memilih warna huruf (`textColorHex`) dan warna latar keycap (`bodyColorHex`) dari palet filamen aktif backend.
   - **04 Pratinjau & Validasi**: Viewport 3D memperbarui model dan menampilkan jumlah tombol & switch MX yang dibutuhkan.
3. **Persetujuan**: Klik **Setujui Desain** → validasi ke `/designs/validate` → ekspor `.3mf` & `PREVIEW_PNG` → kirim ke `/designs/approve`.

### Kriteria Penerimaan
- Desain `"ADAM"` dengan kustomisasi font, warna huruf, latar per huruf, dan warna base berhasil disetujui.
- Nama 9 huruf (`"ABCDEFGHI"`) atau field wajib yang kosong ditandai jelas di UI dan tidak dapat dikirim sebagai desain final.

---

## 2. Alur Clicker 3D & Pengalihan Otomatis ke Clicker 2D (UV)

**Rute**: `/generator/fidget-clicker` & `/generator/clicker-2d`

### Langkah Pelanggan
1. Pelanggan memilih mode awal di `/generator/fidget-clicker` (**Teks** atau **Gambar**), atau langsung membuka studio Clicker 2D (UV) melalui rute `/generator/clicker-2d`.
2. **Mode Gambar**:
   - Pelanggan mengunggah file (`PNG`, `JPG`, `WEBP`, `SVG`, maks. `5 MB`).
   - Frontend mengunggah gambar ke `POST /api/v1/uploads/artwork`.
   - **Aturan 4 Warna Filamen AMS**:
     - Jika `detectedColorCount <= 4`: Pelanggan dapat melanjutkan sebagai **Clicker 3D** (`CLICKER_3D`) dan memetakan warna ke hingga 4 slot filamen Bambu Lab A1.
     - Jika `detectedColorCount > 4`: Sistem menampilkan peringatan produksi (*"Motif memiliki N warna, melebihi batas 4 warna filamen cetak 3D"*) dan **otomatis mengarahkan konfigurasi ke mode Clicker 2D (UV)** (`CLICKER_2D_UV`).
3. **Mode Clicker 2D (UV)**:
   - Pelanggan memilih bentuk & warna base 3D (`Outline`, `Disk`, `Round sq.`, `Six-side`, `Heart`, `Pill`), opsional hang tab (`3–8 mm`, `0°–360°`).
   - Pelanggan mengatur posisi, skala, dan rotasi gambar pada **Canvas Acuan Base ↔ UV** (dengan batas area aman cetak UV terlihat jelas).
4. Klik **Setujui Desain** → hasil `.3mf` base + `artworkFile` + `uvRegistration` dikirim ke `POST /api/v1/designs/approve`.

### Kriteria Penerimaan
- Motif ≤ 4 warna dapat diproses sebagai `CLICKER_3D`.
- Motif > 4 warna ditolak untuk varian 3D dan dialihkan ke `CLICKER_2D_UV` dengan gambar yang sama tetap terpasang.

---

## 3. Alur Gantungan Kunci UV

**Rute**: `/generator/keychain-uv`

### Langkah Pelanggan
1. Memilih bentuk base gantungan kunci, ukuran, posisi lubang ring (`hangTab`), dan warna filamen base 3D.
2. Mengunggah gambar (`PNG`, `JPG`, `WEBP`, `SVG`, maks. `5 MB`).
3. Mengatur posisi (`offsetXMm`, `offsetYMm`), skala (`scale`), dan rotasi (`rotationDeg`) di dalam bingkai area aman cetak yang mengacu pada titik pusat `(0, 0)` base 3D.
4. Meninjau pratinjau terpadu base 3D + tekstur gambar UV di viewport.
5. Menekan **Setujui Desain** → menyimpan `.3mf` base + `UV_IMAGE` + `ALIGNMENT_OVERLAY` di backend.

### Kriteria Penerimaan
- Posisi dan ukuran gambar pada pratinjau pelanggan memakai koordinat milimeter yang sama dengan `ALIGNMENT_OVERLAY` di dashboard operator.

---

## 4. Alur Persetujuan Desain, Kode Desain & Tautan Shopee

**Rute**: Kartu aksi terpadu di bagian bawah panel studio → `/desain/[code]`

### Langkah Pelanggan
1. Di kartu aksi **Simpan, unduh, & persetujuan** pada bagian bawah panel studio (satu kartu bersama dengan tombol `Unduh 3MF berwarna` / `Simpan desain UV`), pelanggan melihat ringkasan spesifikasi komponen, estimasi varian & harga, serta peringatan bahwa desain final bersifat tetap setelah disetujui.
2. Setelah `POST /api/v1/designs/approve` mengembalikan `201 Created`, pelanggan diarahkan ke `/desain/GFT-XXXXXX`.
3. Halaman menampilkan:
   - **Kode Desain (`GFT-XXXXXX`)** besar dengan tombol **Salin Kode**.
   - **Varian & Harga** sesuai pemetaan `ShopeeMapping` (dengan penanda jelas bila masih berstatus *simulasi uji*).
   - **Tombol Buka Listing Shopee** menuju URL varian terkait.
   - **Instruksi Pesan**: *"Tempelkan kode desain ini di kolom Catatan Pesanan Shopee saat checkout."*

### Kriteria Penerimaan
- Persetujuan menyimpan tepat 1 versi final; memuat ulang `/desain/GFT-XXXXXX` menampilkan spesifikasi, varian, harga, dan tautan Shopee yang sama.

---

## 5. Alur Dashboard Admin & Operator Produksi

**Rute** (pada aplikasi terpisah `giftery-dashboard`): `/admin/login`, `/admin`, `/admin/designs/[code]`, `/admin/shopee-mappings`

### Langkah Admin / Operator
1. **Login**: Masuk melalui `/admin/login` menggunakan email & password; token JWT disimpan di state/storage aman sesi.
2. **Pencarian Kode Desain & Pratinjau Cepat (`/admin`)**:
   - Admin memasukkan kode dari catatan pesanan Shopee (mis. `GFT-A8K92M`) pada kolom pencarian di `/admin` atau membuka `/admin/designs/GFT-A8K92M`.
   - Setiap baris pada tabel desain memiliki **dropdown pratinjau cepat** yang menampilkan pratinjau tampak atas model `.3mf` beserta daftar warna filamen AMS unik desain tersebut.
   - Jika kode **tidak dikenal**, sistem tidak menampilkan data desain apa pun dan menampilkan pesan *"Kode desain tidak ditemukan. Pastikan kode dari catatan pesanan Shopee benar."*
3. **Halaman Rincian Produksi (`/admin/designs/[code]`)**:
   - **Pratinjau 3D Interaktif**: Memuat model `.3mf` di browser (putar, zoom, reset kamera, pilih tampilan **Disatukan / Terpisah**, sudut **Perspektif / Atas / Bawah**, dengan fallback `PREVIEW_PNG`).
   - **Info Ringkas**: Kode desain, kategori, tanggal disetujui, status review operator, dan info varian Shopee.
   - **Daftar Filamen AMS (Slot 1–4)**: Menampilkan warna hex & nama filamen untuk persiapan Bambu Studio.
   - **Tabel Spesifikasi Per Komponen**: Urutan huruf keycap (karakter, font, warna huruf, warna body, base) atau komponen base/hang tab/UV.
   - **Panel Penyelarasan UV** (hanya ditampilkan apabila desain memiliki `ALIGNMENT_OVERLAY` atau `uvRegistration`): Menampilkan gambar `ALIGNMENT_OVERLAY` serta parameter koordinat `mm` (`offsetXMm`, `offsetYMm`, `scale`, `rotationDeg`, `dpi`). Untuk desain tanpa data penyelarasan UV, kartu ini disembunyikan dan panel **Review operator** naik ke bagian atas kolom kanan.
   - **Unduh Berkas Produksi**: Tombol unduh `.3mf`, `.stl` (jika ada), `UV_IMAGE`, `ALIGNMENT_OVERLAY`, dan `PREVIEW_PNG` melalui endpoint download terproteksi.
   - **Panel Pemeriksaan Operator**: Memperbarui `reviewStatus` (`VERIFIED_DIGITAL`, `VERIFIED_PHYSICAL`, `NEEDS_CLARIFICATION`, `PRINTED`), `digitalCheckPassed`, `physicalTestStatus`, dan `notes`.
4. **Manajemen Pemetaan Shopee (`/admin/shopee-mappings`)**:
   - Admin (role `ADMIN`) dapat melihat dan memperbarui `variantLabel`, `priceIdr`, `shopeeUrl`, serta menandai pemetaan sudah terkonfirmasi UMKM (`isSimulated: false`).
