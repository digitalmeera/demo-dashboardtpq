# Panduan Instalasi Lengkap: TPQ Nurul Hikmah (Vercel + Google Apps Script + Google Sheets)

Aplikasi Manajemen & Keuangan **TPQ Nurul Hikmah** berjalan sebagai aplikasi web statis (HTML/JS/CSS) yang dapat di-hosting gratis di **Vercel**, dengan dukungan penyimpanan lokal (`localStorage`) dan sinkronisasi database ke **Google Sheets** melalui **Google Apps Script (GAS)**.

---

## Bagian 1: Menyiapkan Database Google Sheets & Google Apps Script

1. **Buat Google Sheets Baru**
   - Buka [sheets.google.com](https://sheets.google.com) dan login dengan akun Google TPQ Nurul Hikmah.
   - Buat spreadsheet kosong baru, beri nama: `Database TPQ Nurul Hikmah`.

2. **Buka Editor Google Apps Script**
   - Di menu atas Google Sheets, klik **Ekstensi (Extensions)** > **Apps Script**.
   - Hapus seluruh isi bawaan pada file `Code.gs`.
   - Salin seluruh isi file `gas-backend/Code.gs` (atau salin langsung dari menu **Backup & Notifikasi > Integrasi Google Sheets** di dalam aplikasi) lalu tempel ke `Code.gs`.
   - Klik ikon **Simpan (Save)** / tekan `Ctrl+S`, beri nama proyek: `Backend TPQ Nurul Hikmah`.

3. **Deploy sebagai Web App**
   - Klik tombol biru **Deploy** (kanan atas) > **Deployment baru (New deployment)**.
   - Klik ikon roda gigi pada *Pilih jenis (Select type)* > pilih **Aplikasi web (Web app)**.
   - Isi konfigurasi:
     - **Deskripsi**: `API TPQ Nurul Hikmah v1`
     - **Jalankan sebagai (Execute as)**: **Saya (Me)**
     - **Yang memiliki akses (Who has access)**: **Siapa saja (Anyone)** *(wajib agar frontend Vercel dapat mengakses endpoint tanpa blokir login CORS)*.
   - Klik **Deploy**.
   - Jika muncul jendela *Otorisasi akses (Authorize access)*, pilih akun Google Anda > klik **Lanjutan (Advanced)** > **Buka Backend TPQ Nurul Hikmah (tidak aman)** > **Izinkan (Allow)**.
   - **Salin URL Web App** yang berakhiran `/exec` (contoh: `https://script.google.com/macros/s/AKfycb.../exec`).

---

## Bagian 2: Mengatur Mode Produksi (`IS_PREVIEW = false`) & Deploy ke Vercel

Sebelum di-build dan di-upload ke Vercel agar **seluruh data dummy tidak muncul** dan hanya menampilkan data asli dari Google Sheets Anda:

1. Buka file `src/config.ts`.
2. Ubah baris `IS_PREVIEW` menjadi `false`:
   ```ts
   export const IS_PREVIEW = false;
   ```
3. *(Opsional namun disarankan)* Isi `DEFAULT_GAS_WEB_APP_URL` dengan URL Web App Google Apps Script (`/exec`) Anda agar aplikasi langsung memuat data dari Google Sheets saat halaman dibuka atau login:
   ```ts
   export const DEFAULT_GAS_WEB_APP_URL = 'https://script.google.com/macros/s/AKfycb.../exec';
   ```

### Opsi A: Build & Upload Folder `dist/` (Paling Cepat via Vercel CLI / Drag-and-Drop)
1. Pastikan Node.js (v18+) sudah terpasang di komputer Anda.
2. Jalankan perintah berikut di folder proyek:
   ```bash
   npm install
   npm run build
   ```
3. Folder `dist/` akan berisi file `index.html` dan aset statis siap pakai.
4. Upload ke Vercel menggunakan Vercel CLI:
   ```bash
   npx vercel --prod
   ```
   Ikuti petunjuk di terminal (pilih *Set up and deploy*, *Output directory*: `dist`).

### Opsi B: Deploy Otomatis via GitHub + Dashboard Vercel
1. Push seluruh source code proyek ini ke repositori GitHub Anda.
2. Buka [vercel.com](https://vercel.com), login, lalu klik **Add New Project**.
3. Pilih repositori GitHub proyek TPQ Nurul Hikmah.
4. Pastikan pengaturan build:
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
5. Klik **Deploy** dan tunggu hingga proses selesai. Anda akan mendapatkan domain HTTPS (misal: `https://tpq-nurul-hikmah.vercel.app`).

---

## Bagian 3: Menghubungkan Aplikasi Vercel ke Google Sheets & Mengisi Data Contoh

1. Buka aplikasi **TPQ Nurul Hikmah** yang sudah live di Vercel dan masuk di halaman **Login** (akun default awal saat produksi: username `admin`, password `nurulhikmah123` — segera ubah/tambahkan akun di menu **Hak Akses & Profil**).
2. Masuk ke menu **Backup & Notifikasi**.
3. Tempel **URL Web App Google Apps Script** (`/exec`) pada kolom **URL Web App Google Apps Script** (jika belum diisi di `src/config.ts`).
4. Klik **Simpan & Uji Koneksi** untuk memastikan status koneksi aktif.
5. **Cara mengisi data contoh (dummy) ke Google Sheets saat `IS_PREVIEW = false`:**
   - **Cara 1 (Langsung dari Aplikasi Web):** Di Dashboard (saat database masih kosong) atau di menu **Backup & Notifikasi**, klik tombol **Isi Data Contoh ke Spreadsheet**. Seluruh sheet (`Profil`, `Santri`, `Guru`, `Tagihan`, `Kas`, `Pengguna`) akan otomatis dibuat dan terisi data contoh agar Anda mudah melihat format setiap kolomnya.
   - **Cara 2 (Langsung dari Google Sheets):** Buka file Google Sheets Anda lalu refresh tab browser. Akan muncul menu baru **TPQ Nurul Hikmah** di toolbar atas Google Sheets — klik **TPQ Nurul Hikmah > Isi Data Contoh (Dummy) ke Spreadsheet** (atau pilih **Buat Struktur Header Sheet Kosong** jika hanya ingin membuat judul kolomnya saja).
   - **Cara 3 (Dari Editor Apps Script):** Buka **Ekstensi > Apps Script**, pilih fungsi `isiDataContohKeSpreadsheet` di toolbar atas, lalu klik **Jalankan (Run)**.

---

## Struktur Kolom Sheet `Santri`, `Guru` & `Pengguna` di Google Sheets
- **Sheet `Santri`**: `id`, `no`, `tahunMasuk`, `nis`, `namaLengkap`, `kelasJilid`, `nik`, `tempatLahir`, `tanggalLahir`, `jenisKelamin`, `namaAyah`, `namaIbu`, `noWaWali`, `alamatRumah`, `desaKelurahan`, `kecamatan`, `kabupaten`, `nominalSpp`, `status`.
- **Sheet `Guru`**: `id`, `no`, `namaLengkap`, `nik`, `tempatLahir`, `tanggalLahir`, `jenisKelamin`, `namaIbuKandung`, `alamatRumah`, `desaKelurahan`, `kecamatan`, `kabupaten`.
- **Sheet `Pengguna`**: `id`, `nama`, `username`, `password`, `email`, `peran`, `aktif`.

---

## Tips Operasional & Keamanan
- **Kunci Layar**: Gunakan tombol **Kunci Layar** di bawah sidebar saat meninggalkan perangkat di meja administrasi. PIN default adalah `123456` dan dapat diubah di menu **Hak Akses & Profil**.
- **Backup Rutin**: Meski data tersimpan di Google Sheets dan browser, unduh file cadangan `.json` secara berkala melalui menu **Backup & Notifikasi**.
