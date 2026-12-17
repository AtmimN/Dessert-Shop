# Data Dummy MySQL - Dessert Shop

File ini berisi query SQL `INSERT` data awal (dummy data) untuk database `dessert_shop`. Query diurutkan sesuai relasi foreign key dari tabel master hingga tabel transaksi, OAS, KMS, MIS, dan DSS.

---

## 📌 Catatan Terkait Gambar Dessert (.jpg)
Pada skema `CREATE TABLE desserts` di `database_information.md`, tabel tersebut **belum memiliki kolom gambar**:
```sql
CREATE TABLE desserts (
    dessert_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    stock INT NOT NULL
);
```

### Apakah Anda perlu menyiapkan file `.jpg`?
1. **Jika ingin menyimpan path gambar di database (Direkomendasikan)**:
   - Jalankan query ALTER TABLE berikut untuk menambahkan kolom `image`:
     ```sql
     ALTER TABLE desserts ADD COLUMN image VARCHAR(255) NULL;
     ```
   - Anda dapat menyiapkan file gambar `.jpg` dan menyimpannya di folder:  
     `dessert-buyer-app/public/images/` (contoh: `chocolate_lava.jpg`, `cheesecake.jpg`).
   - Atau Anda juga bisa langsung menggunakan **URL gambar online (Unsplash)** yang sudah disediakan di query dummy di bawah tanpa perlu menyiapkan file lokal sekarang.

2. **Jika ingin tetap menggunakan skema asli (tanpa kolom gambar)**:
   - Frontend akan menggunakan placeholder / fallback image otomatis berdasarkan `dessert_id` atau `name`.
   - Anda **tidak wajib** menyiapkan file `.jpg` sekarang.

---

## 🚀 Query SQL Data Dummy

Silakan copy dan jalankan seluruh query SQL berikut di MySQL Client Anda (phpMyAdmin, MySQL Workbench, DBeaver, atau MySQL CLI):

```sql
-- Gunakan database dessert_shop
USE dessert_shop;

-- Nonaktifkan pemeriksaan foreign key sementara untuk memastikan proses insert lancar
SET FOREIGN_KEY_CHECKS = 0;

-- Kosongkan data lama jika ada (opsional)
TRUNCATE TABLE transaction_details;
TRUNCATE TABLE transactions;
TRUNCATE TABLE attendances;
TRUNCATE TABLE leave_requests;
TRUNCATE TABLE knowledge_articles;
TRUNCATE TABLE faqs;
TRUNCATE TABLE sales_targets;
TRUNCATE TABLE dss_employee_rankings;
TRUNCATE TABLE dss_employee_evaluations;
TRUNCATE TABLE dss_employee_criteria;
TRUNCATE TABLE desserts;
TRUNCATE TABLE users;

SET FOREIGN_KEY_CHECKS = 1;

-- ==========================================================
-- 1. INSERT DATA USERS (Owner, Manager, Kasir OAS/DSS, Pembeli)
-- ==========================================================
-- Pastikan kolom role mendukung 'manager' dan 'owner' (ALTER TABLE jika belum)
ALTER TABLE users MODIFY COLUMN role ENUM('cashier', 'buyer', 'manager', 'owner') NOT NULL;

INSERT INTO users (user_id, username, password, phone_number, role, transaction_count) VALUES
-- Manager (user_id = 1)
(1, 'manager1', 'password123', '08111222333', 'manager', 0),

-- Kasir untuk TPS, OAS, dan DSS (user_id = 2, 3, 4)
(2, 'Kasir A', 'password123', '081234567801', 'cashier', 0),
(3, 'Kasir B', 'password123', '081234567802', 'cashier', 0),
(4, 'Kasir C', 'password123', '081234567803', 'cashier', 0),

-- Pembeli / Pelanggan (user_id = 5, 6, 7) - Login menggunakan username & password
(5, 'buyer1', 'password123', '081234567890', 'buyer', 5),
(6, 'buyer2', 'password123', '081298765432', 'buyer', 2),
(7, 'buyer3', 'password123', '081311223344', 'buyer', 0),

-- Owner (user_id = 8)
(8, 'owner1', 'password123', '08100000001', 'owner', 0);


-- ==========================================================
-- 2. INSERT DATA DESSERTS (Katalog Produk dengan Gambar Lokal)
-- ==========================================================
-- Pastikan kolom image ada (ALTER TABLE jika belum):
-- ALTER TABLE desserts ADD COLUMN image VARCHAR(255) NULL;

INSERT INTO desserts (dessert_id, name, price, stock, image) VALUES
(1, 'Chocolate Lava Cake', 35000.00, 20, '/images/chocolate_lava.jpg'),
(2, 'Strawberry Cheesecake', 45000.00, 15, '/images/cheesecake.jpg'),
(3, 'Tiramisu Dessert Box', 55000.00, 8, '/images/tiramisu.jpg'),
(4, 'Vanilla Macarons (6 pcs)', 40000.00, 12, '/images/macarons.jpg'),
(5, 'Matcha Mille Crepe', 42000.00, 4, '/images/matcha_crepe.jpg'),   -- Stok menipis (< 5) untuk alert MIS
(6, 'Red Velvet Cupcake', 28000.00, 3, '/images/red_velvet.jpg'),   -- Stok menipis (< 5) untuk alert MIS
(7, 'Banana Pudding', 38000.00, 15, '/images/banana_pudding.jpg'),
(8, 'Oreo Dessert Box', 48000.00, 12, '/images/oreo_dessert_box.jpg'),
(9, 'Pandan Cookies (20 pcs)', 45000.00, 10, '/images/pandan_cookies_20pcs.jpg'),
(10, 'Ube Tart', 42000.00, 14, '/images/ube_tart.jpg');


-- ==========================================================
-- 3. INSERT DATA TRANSACTIONS (TPS - Online & Offline)
-- ==========================================================
INSERT INTO transactions (transaction_id, buyer_id, cashier_id, guest_name, address, transaction_date, payment_method, total_amount, order_type, status) VALUES
-- Transaksi Offline oleh Kasir B (Juara 1 Performa)
(101, NULL, 3, 'Budi Santoso', NULL, '2026-10-20 10:15:00', 'cash', 115000.00, 'offline', 'completed'),
(102, 5, 3, NULL, NULL, '2026-10-20 11:30:00', 'qris', 90000.00, 'offline', 'completed'),
(103, NULL, 3, 'Rina Wijaya', NULL, '2026-10-21 14:00:00', 'debit', 165000.00, 'offline', 'completed'),

-- Transaksi Offline oleh Kasir A
(104, 6, 2, NULL, NULL, '2026-10-22 09:45:00', 'qris', 80000.00, 'offline', 'completed'),
(105, NULL, 2, 'Agus Pratama', NULL, '2026-10-22 13:20:00', 'cash', 70000.00, 'offline', 'completed'),

-- Transaksi Offline oleh Kasir C
(106, NULL, 4, 'Dewi Lestari', NULL, '2026-10-23 15:10:00', 'cash', 55000.00, 'offline', 'completed'),

-- Transaksi Online yang sudah selesai (Completed)
(107, 5, 3, NULL, 'Jl. Sudirman No. 12, Jakarta Pusat', '2026-10-24 16:30:00', 'bank_transfer', 135000.00, 'online', 'completed'),

-- Transaksi Online yang sedang menunggu konfirmasi (Pending - untuk uji coba fitur Kasir)
(108, 6, NULL, NULL, 'Jl. MH Thamrin No. 45, Jakarta Pusat', '2026-10-26 18:20:00', 'ewallet', 97000.00, 'online', 'pending'),
(109, 5, NULL, NULL, 'Jl. Gatot Subroto Kav. 22, Jakarta Selatan', '2026-10-27 08:00:00', 'bank_transfer', 45000.00, 'online', 'pending');


-- ==========================================================
-- 4. INSERT DATA TRANSACTION_DETAILS
-- ==========================================================
INSERT INTO transaction_details (detail_id, transaction_id, dessert_id, quantity, subtotal) VALUES
-- Detail Tx 101 (Rp 115.000)
(1, 101, 1, 2, 70000.00),
(2, 101, 2, 1, 45000.00),

-- Detail Tx 102 (Rp 90.000)
(3, 102, 2, 2, 90000.00),

-- Detail Tx 103 (Rp 165.000)
(4, 103, 3, 3, 165000.00),

-- Detail Tx 104 (Rp 80.000)
(5, 104, 4, 2, 80000.00),

-- Detail Tx 105 (Rp 70.000)
(6, 105, 1, 2, 70000.00),

-- Detail Tx 106 (Rp 55.000)
(7, 106, 3, 1, 55000.00),

-- Detail Tx 107 (Rp 135.000)
(8, 107, 1, 1, 35000.00),
(9, 107, 2, 1, 45000.00),
(10, 107, 3, 1, 55000.00),

-- Detail Tx 108 (Rp 97.000)
(11, 108, 5, 1, 42000.00),
(12, 108, 3, 1, 55000.00),

-- Detail Tx 109 (Rp 45.000)
(13, 109, 2, 1, 45000.00);


-- ==========================================================
-- 5. INSERT DATA OAS (Presensi / Attendances Kasir)
-- ==========================================================
INSERT INTO attendances (attendance_id, user_id, work_date, clock_in_time, clock_out_time, status) VALUES
-- Kasir A
(1, 2, '2026-10-24', '2026-10-24 07:55:00', '2026-10-24 16:05:00', 'on_time'),
(2, 2, '2026-10-25', '2026-10-25 08:12:00', '2026-10-25 16:00:00', 'late'),
(3, 2, '2026-10-26', '2026-10-26 07:50:00', '2026-10-26 16:02:00', 'on_time'),

-- Kasir B
(4, 3, '2026-10-24', '2026-10-24 07:45:00', '2026-10-24 16:10:00', 'on_time'),
(5, 3, '2026-10-25', '2026-10-25 07:52:00', '2026-10-25 16:05:00', 'on_time'),
(6, 3, '2026-10-26', '2026-10-26 07:48:00', '2026-10-26 16:08:00', 'on_time'),

-- Kasir C
(7, 4, '2026-10-24', '2026-10-24 07:58:00', '2026-10-24 16:00:00', 'on_time'),
(8, 4, '2026-10-25', '2026-10-25 07:50:00', '2026-10-25 16:00:00', 'on_time'),
(9, 4, '2026-10-26', '2026-10-26 08:20:00', '2026-10-26 16:15:00', 'late');


-- ==========================================================
-- 6. INSERT DATA OAS (Pengajuan Izin / Leave Requests)
-- ==========================================================
INSERT INTO leave_requests (request_id, user_id, start_date, end_date, reason, status, request_date) VALUES
(1, 2, '2026-10-15', '2026-10-16', 'Pernikahan saudara kandung', 'approved', '2026-10-10 09:00:00'),
(2, 4, '2026-10-18', '2026-10-19', 'Keperluan keluarga mendadak', 'approved', '2026-10-16 11:30:00'),
(3, 2, '2026-10-29', '2026-10-30', 'Pemeriksaan kesehatan rutin', 'pending', '2026-10-26 14:00:00'),
(4, 3, '2026-11-02', '2026-11-03', 'Urusan administrasi kependudukan', 'pending', '2026-10-26 16:45:00');


-- ==========================================================
-- 7. INSERT DATA KMS (Artikel SOP Kasir & FAQ Pembeli)
-- ==========================================================
INSERT INTO knowledge_articles (article_id, author_id, title, content, category, created_at) VALUES
(1, 1, 'SOP Pembukaan & Penutupan Kasir', '1. Hitung modal awal kasir sebesar Rp 500.000.\n2. Nyalakan mesin POS dan pastikan koneksi internet stabil.\n3. Cetak rekap kas harian setiap akhir shift dan cocokkan dengan fisik uang.', 'sop', '2026-10-01 08:00:00'),
(2, 1, 'Standar Penyimpanan & Penyajian Dessert Box', '1. Tiramisu dan Cheesecake wajib disimpan di chiller suhu 2-4 derajat Celcius.\n2. Cek masa kedaluwarsa maksimal 3 hari sejak tanggal produksi.\n3. Kemas dengan ice gel untuk pesanan takeaway dan kurir online.', 'recipe', '2026-10-02 09:30:00'),
(3, 1, 'Troubleshooting Printer Thermal & EDC QRIS', 'Jika printer thermal macet, buka penutup kertas dan pastikan roll thermal menghadap ke atas. Jika QRIS gagal verifikasi, minta bukti struk transfer pembeli dan periksa mutasi di dashboard kasir.', 'troubleshooting', '2026-10-05 10:15:00');

INSERT INTO faqs (faq_id, author_id, question, answer, is_published, created_at) VALUES
(1, 1, 'Berapa lama daya tahan produk dessert di suhu ruang?', 'Dessert box kami tahan 3-4 jam di suhu ruang, dan tahan hingga 4 hari jika langsung disimpan di dalam kulkas/chiller.', TRUE, '2026-10-01 08:00:00'),
(2, 1, 'Apakah menerima pesanan dalam jumlah besar (catering/event)?', 'Ya, kami menerima pemesanan dalam jumlah banyak dengan pemberitahuan minimal H-2 melalui kontak WhatsApp kami.', TRUE, '2026-10-01 08:30:00'),
(3, 1, 'Metode pembayaran apa saja yang tersedia?', 'Kami menerima Tunai, QRIS (GoPay, OVO, Dana, ShopeePay), Transfer Bank (BCA, Mandiri), dan Kartu Debit.', TRUE, '2026-10-02 10:00:00');


-- ==========================================================
-- 8. INSERT DATA MIS (Target Penjualan Eksekutif)
-- ==========================================================
INSERT INTO sales_targets (target_id, target_month, target_year, target_amount, manager_id) VALUES
(1, 10, 2026, 15000000.00, 1),
(2, 11, 2026, 18000000.00, 1),
(3, 12, 2026, 25000000.00, 1);


-- ==========================================================
-- 9. INSERT DATA DSS (Kriteria SAW & Pembobotan)
-- ==========================================================
INSERT INTO dss_employee_criteria (criterion_id, criteria_code, name, weight, attribute_type) VALUES
(1, 'C1', 'Kuantitas Transaksi', 0.40, 'benefit'),
(2, 'C2', 'Rasio Tepat Waktu', 0.25, 'benefit'),
(3, 'C3', 'Sikap & Pelayanan', 0.20, 'benefit'),
(4, 'C4', 'Frekuensi Izin/Cuti', 0.15, 'cost');


-- ==========================================================
-- 10. INSERT DATA DSS (Evaluasi Mentah & Normalisasi Periode 2026-10)
-- ==========================================================
-- Data Kasir A (user_id = 2): C1=120, C2=95, C3=88, C4=2
-- Data Kasir B (user_id = 3): C1=150, C2=90, C3=92, C4=1
-- Data Kasir C (user_id = 4): C1=110, C2=98, C3=85, C4=3
-- Perhitungan Normalisasi:
-- C1 (Max=150): A=0.8000, B=1.0000, C=0.7333
-- C2 (Max=98):  A=0.9694, B=0.9184, C=1.0000
-- C3 (Max=92):  A=0.9565, B=1.0000, C=0.9239
-- C4 (Min=1):   A=0.5000, B=1.0000, C=0.3333
INSERT INTO dss_employee_evaluations (evaluation_id, evaluation_period, employee_id, criterion_id, raw_score, normalized_score, is_auto_generated) VALUES
-- Kasir A
(1, '2026-10', 2, 1, 120.00, 0.8000, TRUE),
(2, '2026-10', 2, 2, 95.00,  0.9694, TRUE),
(3, '2026-10', 2, 3, 88.00,  0.9565, FALSE),
(4, '2026-10', 2, 4, 2.00,   0.5000, TRUE),

-- Kasir B
(5, '2026-10', 3, 1, 150.00, 1.0000, TRUE),
(6, '2026-10', 3, 2, 90.00,  0.9184, TRUE),
(7, '2026-10', 3, 3, 92.00,  1.0000, FALSE),
(8, '2026-10', 3, 4, 1.00,   1.0000, TRUE),

-- Kasir C
(9,  '2026-10', 4, 1, 110.00, 0.7333, TRUE),
(10, '2026-10', 4, 2, 98.00,  1.0000, TRUE),
(11, '2026-10', 4, 3, 85.00,  0.9239, FALSE),
(12, '2026-10', 4, 4, 3.00,   0.3333, TRUE);


-- ==========================================================
-- 11. INSERT DATA DSS (Ranking Akhir Periode 2026-10)
-- ==========================================================
-- Skor Akhir: V_i = ∑(W_j * R_ij)
-- Kasir B = (0.40 * 1.0000) + (0.25 * 0.9184) + (0.20 * 1.0000) + (0.15 * 1.0000) = 0.9796 (Rank 1 - Juara)
-- Kasir A = (0.40 * 0.8000) + (0.25 * 0.9694) + (0.20 * 0.9565) + (0.15 * 0.5000) = 0.8286 (Rank 2)
-- Kasir C = (0.40 * 0.7333) + (0.25 * 1.0000) + (0.20 * 0.9239) + (0.15 * 0.3333) = 0.7781 (Rank 3)
INSERT INTO dss_employee_rankings (ranking_id, evaluation_period, employee_id, final_score, rank_position) VALUES
(1, '2026-10', 3, 0.9796, 1), -- Kasir B (Juara 1 - Approve Bonus)
(2, '2026-10', 2, 0.8286, 2), -- Kasir A
(3, '2026-10', 4, 0.7781, 3); -- Kasir C

-- Selesai!
```


---

## Insert Data Awal — DSS Produksi & Restok (Jalankan di MySQL Workbench)

```sql
USE dessert_shop;

-- ==========================================================
-- 12. INSERT DATA BAHAN BAKU (Ingredients)
-- ==========================================================
INSERT INTO ingredients (ingredient_id, name, unit, current_stock, minimum_stock, cost_per_unit) VALUES
(1, 'Dark Chocolate 70%',  'gram', 800,  200, 150),
(2, 'Cream Cheese',        'gram', 300,  200, 120),
(3, 'Espresso Shot',       'ml',   500,  100,  80),
(4, 'Mascarpone',          'gram', 400,  150, 200),
(5, 'Almond Powder',       'gram', 600,  150, 100),
(6, 'Buttercream Merah',   'gram', 150,  200,  90),   -- stok di bawah batas! → Restock alert
(7, 'Tepung Terigu',       'gram', 2000, 500,  15),
(8, 'Gula Pasir',          'gram', 1500, 500,  10),
(9, 'Telur',               'pcs',  50,   20,  3000),
(10,'Mentega',             'gram', 700,  300,  50),
(11,'Matcha Powder',       'gram', 200,  100, 300),
(12,'Susu Full Cream',     'ml',   1000, 300,  20),
(13,'Ladyfinger Biscuit',  'pcs',  60,   30,  500),
(14,'Pisang Cavendish',    'gram', 1000, 300,  30),
(15,'Biskuit Oreo',        'gram', 800,  250,  60),
(16,'Pasta Pandan',        'ml',   300,  100,  80),
(17,'Ube / Ubi Ungu',      'gram', 900,  300,  40),
(18,'Whipping Cream',      'ml',   1200, 400,  75);

-- ==========================================================
-- 13. INSERT DATA RESEP / BOM (1 Porsi tiap Dessert)
-- ==========================================================
-- Chocolate Lava Cake (dessert_id = 1)
INSERT INTO dessert_recipes (dessert_id, ingredient_id, quantity_required) VALUES
(1, 1,  50),   -- 50 gram Dark Chocolate
(1, 7,  30),   -- 30 gram Tepung
(1, 8,  20),   -- 20 gram Gula
(1, 9,  1),    -- 1 pcs Telur
(1, 10, 25);   -- 25 gram Mentega

-- New York Cheesecake (dessert_id = 2)
INSERT INTO dessert_recipes (dessert_id, ingredient_id, quantity_required) VALUES
(2, 2,  80),   -- 80 gram Cream Cheese
(2, 8,  30),   -- 30 gram Gula
(2, 9,  1),    -- 1 pcs Telur
(2, 7,  20),   -- 20 gram Tepung
(2, 10, 15);   -- 15 gram Mentega

-- Tiramisu (dessert_id = 3)
INSERT INTO dessert_recipes (dessert_id, ingredient_id, quantity_required) VALUES
(3, 4,  60),   -- 60 gram Mascarpone
(3, 3,  30),   -- 30 ml Espresso
(3, 13, 3),    -- 3 pcs Ladyfinger
(3, 8,  20),   -- 20 gram Gula
(3, 12, 40);   -- 40 ml Susu

-- Macarons (dessert_id = 4)
INSERT INTO dessert_recipes (dessert_id, ingredient_id, quantity_required) VALUES
(4, 5,  35),   -- 35 gram Almond Powder
(4, 8,  40),   -- 40 gram Gula
(4, 9,  1),    -- 1 pcs Telur
(4, 10, 20);   -- 20 gram Mentega

-- Matcha Crepe (dessert_id = 5)
INSERT INTO dessert_recipes (dessert_id, ingredient_id, quantity_required) VALUES
(5, 11, 10),   -- 10 gram Matcha Powder
(5, 7,  30),   -- 30 gram Tepung
(5, 9,  1),    -- 1 pcs Telur
(5, 12, 80),   -- 80 ml Susu
(5, 10, 10);   -- 10 gram Mentega

-- Red Velvet Cake (dessert_id = 6)
INSERT INTO dessert_recipes (dessert_id, ingredient_id, quantity_required) VALUES
(6, 6,  40),   -- 40 gram Buttercream Merah
(6, 7,  40),   -- 40 gram Tepung
(6, 8,  30),   -- 30 gram Gula
(6, 9,  1),    -- 1 pcs Telur
(6, 10, 20);   -- 20 gram Mentega

-- Banana Pudding (dessert_id = 7)
INSERT INTO dessert_recipes (dessert_id, ingredient_id, quantity_required) VALUES
(7, 14, 100),  -- 100 gram Pisang Cavendish
(7, 18, 80),   -- 80 ml Whipping Cream
(7, 12, 100),  -- 100 ml Susu Full Cream
(7, 8,  20),   -- 20 gram Gula Pasir
(7, 13, 2);    -- 2 pcs Ladyfinger Biscuit

-- Oreo Dessert Box (dessert_id = 8)
INSERT INTO dessert_recipes (dessert_id, ingredient_id, quantity_required) VALUES
(8, 15, 80),   -- 80 gram Biskuit Oreo
(8, 18, 90),   -- 90 ml Whipping Cream
(8, 1,  30),   -- 30 gram Dark Chocolate 70%
(8, 2,  40),   -- 40 gram Cream Cheese
(8, 12, 50);   -- 50 ml Susu Full Cream

-- Pandan Cookies (20 pcs) (dessert_id = 9)
INSERT INTO dessert_recipes (dessert_id, ingredient_id, quantity_required) VALUES
(9, 16, 15),   -- 15 ml Pasta Pandan
(9, 7,  150),  -- 150 gram Tepung Terigu
(9, 10, 80),   -- 80 gram Mentega
(9, 8,  60),   -- 60 gram Gula Pasir
(9, 9,  1);    -- 1 pcs Telur

-- Ube Tart (dessert_id = 10)
INSERT INTO dessert_recipes (dessert_id, ingredient_id, quantity_required) VALUES
(10, 17, 120), -- 120 gram Ube / Ubi Ungu
(10, 7,  50),  -- 50 gram Tepung Terigu
(10, 10, 40),  -- 40 gram Mentega
(10, 18, 50),  -- 50 ml Whipping Cream
(10, 8,  25);  -- 25 gram Gula Pasir
```


---

## Insert Data Awal — EIS (Database Kedua: `dessert_shop_eis`)

```sql
USE dessert_shop_eis;

-- ==========================================================
-- 14. INSERT DATA EIS — Target KPI Multi-Dimensi
-- ==========================================================
INSERT INTO eis_kpi_targets (period, perspective, kpi_name, target_value, unit) VALUES
-- November 2024
('2024-11', 'financial', 'Omset Bulanan',           15000000, 'IDR'),
('2024-11', 'financial', 'Estimasi Laba Kotor',       4500000, 'IDR'),
('2024-11', 'customer',  'Total Transaksi',               300, 'transaksi'),
('2024-11', 'customer',  'Repeat Buyer Rate',              30, 'persen'),
('2024-11', 'process',   'Approval Rate Pesanan',          95, 'persen'),
('2024-11', 'hr',        'Rata-rata Kehadiran Kasir',      90, 'persen'),
-- Desember 2024
('2024-12', 'financial', 'Omset Bulanan',           18000000, 'IDR'),
('2024-12', 'financial', 'Estimasi Laba Kotor',       5400000, 'IDR'),
('2024-12', 'customer',  'Total Transaksi',               350, 'transaksi'),
('2024-12', 'customer',  'Repeat Buyer Rate',              35, 'persen'),
('2024-12', 'process',   'Approval Rate Pesanan',          95, 'persen'),
('2024-12', 'hr',        'Rata-rata Kehadiran Kasir',      92, 'persen'),
-- Oktober 2026 (sesuai periode transaksi dummy)
('2026-10', 'financial', 'Omset Bulanan',           15000000, 'IDR'),
('2026-10', 'financial', 'Estimasi Laba Kotor',       4500000, 'IDR'),
('2026-10', 'customer',  'Total Transaksi',               300, 'transaksi'),
('2026-10', 'customer',  'Repeat Buyer Rate',              30, 'persen'),
('2026-10', 'process',   'Approval Rate Pesanan',          95, 'persen'),
('2026-10', 'hr',        'Rata-rata Kehadiran Kasir',      90, 'persen'),
-- November 2026
('2026-11', 'financial', 'Omset Bulanan',           18000000, 'IDR'),
('2026-11', 'financial', 'Estimasi Laba Kotor',       5400000, 'IDR'),
('2026-11', 'customer',  'Total Transaksi',               350, 'transaksi'),
('2026-11', 'customer',  'Repeat Buyer Rate',              35, 'persen'),
('2026-11', 'process',   'Approval Rate Pesanan',          95, 'persen'),
('2026-11', 'hr',        'Rata-rata Kehadiran Kasir',      92, 'persen');

-- ==========================================================
-- 15. INSERT DATA EIS — Contoh Exception Logs (History Alert)
-- ==========================================================
INSERT INTO eis_exception_logs (exception_type, severity, description, related_entity, detected_at, is_resolved, resolved_at) VALUES
('low_stock',            'critical', 'Stok Buttercream Merah (150 gram) di bawah minimum (200 gram)',           'Buttercream Merah',   '2026-10-20 08:00:00', TRUE,  '2026-10-21 09:00:00'),
('low_stock',            'critical', 'Stok Matcha Mille Crepe tersisa 4, mendekati habis',                     'Matcha Mille Crepe',  '2026-10-23 08:00:00', FALSE, NULL),
('revenue_below_target', 'warning',  'Omset Oktober 2026 baru mencapai 48% target di pertengahan bulan',       'Omset Bulanan',       '2026-10-15 23:59:00', TRUE,  '2026-10-31 23:59:00'),
('kpi_breach',           'warning',  'Repeat Buyer Rate Oktober 2026 hanya 15%, di bawah target 30%',          'Repeat Buyer Rate',   '2026-10-31 08:00:00', FALSE, NULL);
```
