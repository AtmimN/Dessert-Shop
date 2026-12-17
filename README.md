# 🍰 Sugarion — Sistem Informasi Terintegrasi Toko Dessert (MSI)

Aplikasi web full-stack untuk manajemen bisnis toko dessert yang mengimplementasikan konsep **Sistem Informasi Manajemen (MSI)** secara menyeluruh, mulai dari level operasional hingga eksekutif (**TPS, OAS, KMS, MIS, DSS, Expert System, dan EIS**).

---

## 🏗️ Arsitektur & Modul Sistem

Berdasarkan hierarki manajemen (*Anthony's Triangle of Management*), aplikasi ini membagi fitur ke dalam 4 peran pengguna:

1. **Buyer / Guest (Pembeli)**
   - **Autentikasi & Profil:** Registrasi akun pembeli baru (*Register*), Login menggunakan *username* & *password*, serta fitur **Edit Profil** (nama/username, nomor HP, password).
   - **TPS (Transaction Processing System):** Katalog dessert, keranjang belanja (*cart*), checkout online/offline, dan struk digital.
   - **KMS (Knowledge Management System):** Halaman FAQ produk untuk pelanggan.
   - **Expert System (Forward Chaining):** Fitur *"Tanya Sommelier"* (`MenuConsultantModal`) untuk merekomendasikan menu dessert berdasarkan preferensi rasa, alergi kacang, dan suhu penyajian.

2. **Cashier (Kasir — Level Operasional)**
   - **TPS:** Memproses pesanan offline/walk-in dan menyetujui (*approve*) pesanan online yang masuk.
   - **OAS (Office Automation System):** Presensi masuk/pulang (*Clock-In / Clock-Out*) dan pengajuan izin/cuti.
   - **KMS:** Membaca artikel SOP kasir, resep penyimpanan, dan troubleshooting alat.

3. **Manager (Manajer Operasional — Level Menengah)**
   - **OAS:** Menyetujui atau menolak pengajuan izin/cuti kasir serta memantau absensi.
   - **Product Catalog:** CRUD menu dessert dan stok etalase.
   - **KMS:** CRUD artikel SOP internal dan FAQ pelanggan.
   - **MIS (Management Information System):** Analitik produk terlaris, leaderboard kinerja kasir, peringatan stok menipis, serta pemantauan realisasi terhadap target penjualan.
   - **DSS Karyawan (SAW):** Evaluasi kinerja kasir dengan metode *Simple Additive Weighting* (SAW), dilengkapi **Auto-Sync** data transaksi (TPS) dan absensi/cuti (OAS), lalu mengusulkan kandidat bonus ke Owner.
   - **DSS Produksi & Restok (SAW + BOM):** Manajemen stok bahan baku (*ingredients*), resep (*Bill of Materials*), rekomendasi prioritas produksi, dan peringatan restok bahan.
   - **Expert System (Forward Chaining):** Fitur *"Kelola Rules ES"* untuk mengelola aturan (*rules* IF-THEN), opsi pertanyaan, serta memantau log konsultasi *"Tanya Sommelier"* pembeli.

4. **Owner (Pemilik Toko — Level Eksekutif Puncak)**
   - **EIS (Executive Information System):**
     - **Cockpit View:** Ringkasan KPI omset vs target, estimasi laba kotor, status transaksi, produk bintang, dan alert aktif.
     - **Revenue Trend & Forecasting:** Grafik tren pendapatan bulanan beserta proyeksi omset akhir bulan.
     - **Exception & Alert Center:** Deteksi otomatis anomali kritis (stok bahan/dessert di bawah batas aman) dengan fitur *resolve* dan catatan manual.
     - **Operational Scorecard (Balanced Scorecard):** Evaluasi 4 perspektif (Keuangan, Pelanggan, Proses Internal, SDM) terhadap target KPI.
     - **Profit Estimator & BCG Matrix:** Perhitungan HPP dari BOM, margin per porsi, serta klasifikasi menu (*Star, Cash Cow, Opportunity, Underperformer*).
   - **Otorisasi Strategis:**
     - **Set Target Penjualan:** Menetapkan dan memperbarui target omset bulanan.
     - **Approval Bonus Finansial:** Menyetujui pencairan bonus *Employee of the Month* hasil usulan DSS Manager.

---

## 🛠️ Teknologi yang Digunakan

- **Frontend:** React, Vite, Tailwind CSS (`dessert-buyer-app/`)
- **Backend:** Python, FastAPI, Uvicorn, `mysql-connector-python`, `python-dotenv` (`backend/`)
- **Database:** MySQL (2 Database: `dessert_shop` untuk operasional & `dessert_shop_eis` khusus EIS)

---

## 📁 Struktur Direktori

```text
├── backend/
│   ├── main.py               # FastAPI server & seluruh endpoint API
│   ├── database.py           # Konfigurasi koneksi MySQL
│   ├── requirements.txt      # Dependensi Python
│   └── .env                  # Variabel lingkungan database (diabaikan git)
├── dessert-buyer-app/
│   ├── public/images/        # Aset gambar produk dessert
│   └── src/
│       ├── components/       # Komponen UI (Login, EditProfileModal, Catalog, Cashier, Manager, Owner, EIS, DSS, ES)
│       └── services/api.js   # Klien HTTP untuk komunikasi dengan FastAPI
├── database_information.md   # Skema DDL tabel & view MySQL
└── datadummy.md              # Query INSERT data dummy awal
```

---

## ⚙️ Cara Instalasi & Menjalankan Aplikasi

### 1. Setup Database MySQL
Pastikan MySQL Server sudah berjalan (misalnya melalui MySQL Workbench atau layanan Windows MySQL pada port `3306`), lalu jalankan query SQL secara berurutan:
1. Buat kedua skema database (`dessert_shop` dan `dessert_shop_eis`), tabel, serta view dari [`database_information.md`](database_information.md).
2. Isi data dummy awal dari [`datadummy.md`](datadummy.md).

### 2. Setup & Jalankan Backend (FastAPI)
Masuk ke folder `backend/`, buat virtual environment, pasang dependensi, lalu jalankan server:

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Buat file `backend/.env` dengan isi:
```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=dessert_shop
EIS_DB_NAME=dessert_shop_eis
```

Jalankan server backend (port `8000`):
```powershell
.\venv\Scripts\uvicorn main:app --reload --port 8000
```

### 3. Setup & Jalankan Frontend (React + Vite)
Buka terminal baru, masuk ke folder `dessert-buyer-app/`:

```powershell
cd dessert-buyer-app
npm install
npm run dev
```

Aplikasi dapat diakses melalui browser di **`http://localhost:5173`**.

---

## 🔐 Akun Demo & Cara Penggunaan

### Portal Pembeli (*Buyer Portal*)
- **Login:** Masukkan **Username** dan **Password** (misal: `buyer1` / `password123` atau `buyer2` / `password123`).
- **Register:** Klik **"Belum punya akun? Daftar sekarang (Register)"** untuk mendaftarkan akun pembeli baru.
- **Edit Profil:** Setelah login sebagai pembeli, klik tombol **"Edit Profil"** di navbar atas untuk mengubah nama/username, nomor HP, atau password.
- **Guest Mode:** Klik **"Continue as Guest"** untuk simulasi pembelian langsung tanpa login.

### Portal Pekerja (*Worker Portal*)
Klik **"Continue as Worker"**, lalu login dengan **Username** dan **Password** (`password123` untuk semua akun dummy):
- **Owner (EIS, Target, Bonus Approval):** `owner1` / `password123`
- **Manager (MIS, OAS, KMS, DSS, ES):** `manager1` / `password123`
- **Cashier (TPS & OAS):** `Kasir A` / `password123` (atau `Kasir B`, `Kasir C`)
