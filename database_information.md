-- Membuat database dan menggunakannya
CREATE DATABASE IF NOT EXISTS dessert_shop;
USE dessert_shop;

-- 1. Membuat Tabel users (Digabung untuk Kasir, Pembeli, Manager, dan Owner)
-- Semua role (termasuk buyer) login menggunakan username & password.
-- Pembeli dapat melakukan registrasi mandiri dan edit profil (username, password, phone_number).
CREATE TABLE users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    phone_number VARCHAR(15) UNIQUE NULL, -- Wajib diisi saat pembeli register/edit profil
    role ENUM('cashier', 'buyer', 'manager', 'owner') NOT NULL,
    transaction_count INT DEFAULT 0 -- Untuk menghitung syarat mendapat voucher (khusus buyer)
);

-- 2. Membuat Tabel desserts
CREATE TABLE desserts (
    dessert_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    stock INT NOT NULL,
    image VARCHAR(255) NULL
);

-- 3. Membuat Tabel transactions
CREATE TABLE transactions (
    transaction_id INT AUTO_INCREMENT PRIMARY KEY,
    buyer_id INT NULL,     -- NULL jika pembeli offline adalah guest (tidak punya akun)
    cashier_id INT NULL,   -- NULL jika pesanan online baru masuk dan belum diproses kasir
    guest_name VARCHAR(100) NULL, -- Diisi nama jika pembeli offline tidak punya akun
    address TEXT NULL,     -- Diisi alamat tujuan pengiriman hanya untuk pesanan online
    transaction_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    payment_method VARCHAR(50) NOT NULL,
    total_amount DECIMAL(12, 2) NOT NULL,
    order_type ENUM('offline', 'online') NOT NULL,
    status ENUM('pending', 'approved', 'completed') DEFAULT 'pending',
    FOREIGN KEY (buyer_id) REFERENCES users(user_id),
    FOREIGN KEY (cashier_id) REFERENCES users(user_id)
);

-- 4. Membuat Tabel transaction_details
CREATE TABLE transaction_details (
    detail_id INT AUTO_INCREMENT PRIMARY KEY,
    transaction_id INT NOT NULL,
    dessert_id INT NOT NULL,
    quantity INT NOT NULL,
    subtotal DECIMAL(12, 2) NOT NULL,
    FOREIGN KEY (transaction_id) REFERENCES transactions(transaction_id),
    FOREIGN KEY (dessert_id) REFERENCES desserts(dessert_id)
);

-- PENAMBAHAN TABEL BARU untuk fitur Office Automation System
-- 1. Tabel Presensi (Attendance)
CREATE TABLE attendances (
    attendance_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL, -- Merujuk ke pekerja (Kasir)
    work_date DATE NOT NULL,
    clock_in_time DATETIME NULL,
    clock_out_time DATETIME NULL,
    status ENUM('on_time', 'late') DEFAULT 'on_time',
    FOREIGN KEY (user_id) REFERENCES users(user_id)
);

-- 2. Tabel Pengajuan Izin/Cuti (Leave Requests)
CREATE TABLE leave_requests (
    request_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL, -- Merujuk ke pekerja (Kasir)
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    reason TEXT NOT NULL,
    status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
    request_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id)
);

ALTER TABLE users MODIFY COLUMN role ENUM('cashier', 'buyer', 'manager') NOT NULL;

-- PENAMBAHAN TABEL BARU untuk fitur Knowledge Management System
-- 1. Tabel Repositori SOP (Internal untuk Kasir)
CREATE TABLE knowledge_articles (
    article_id INT AUTO_INCREMENT PRIMARY KEY,
    author_id INT NOT NULL, -- Merujuk ke Manager yang menulis
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    category ENUM('recipe', 'sop', 'troubleshooting') NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (author_id) REFERENCES users(user_id)
);

-- 2. Tabel FAQ (Eksternal untuk Pembeli)
CREATE TABLE faqs (
    faq_id INT AUTO_INCREMENT PRIMARY KEY,
    author_id INT NOT NULL, -- Merujuk ke Manager yang membuat FAQ
    question VARCHAR(255) NOT NULL,
    answer TEXT NOT NULL,
    is_published BOOLEAN DEFAULT TRUE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (author_id) REFERENCES users(user_id)
);

-- PENAMBAHAN TABEL BARU untuk fitur Management System Information
-- 1. Membuat Tabel Target Penjualan (Untuk diisi oleh Manajer)
CREATE TABLE sales_targets (
    target_id INT AUTO_INCREMENT PRIMARY KEY,
    target_month INT NOT NULL, -- Format bulan (1-12)
    target_year INT NOT NULL,  -- Format tahun (misal: 2026)
    target_amount DECIMAL(15, 2) NOT NULL,
    manager_id INT NOT NULL,
    FOREIGN KEY (manager_id) REFERENCES users(user_id)
);

-- 2. Membuat VIEW untuk Analitik Produk Terlaris (Best Sellers)
CREATE VIEW view_best_selling_desserts AS
SELECT 
    d.dessert_id,
    d.name,
    SUM(td.quantity) AS total_sold,
    SUM(td.subtotal) AS total_revenue
FROM desserts d
JOIN transaction_details td ON d.dessert_id = td.dessert_id
JOIN transactions t ON td.transaction_id = t.transaction_id
WHERE t.status = 'completed'
GROUP BY d.dessert_id, d.name
ORDER BY total_sold DESC;

-- 3. Membuat VIEW untuk Laporan Kinerja Kasir
CREATE VIEW view_cashier_performance AS
SELECT 
    u.user_id AS cashier_id,
    u.username AS cashier_name,
    COUNT(t.transaction_id) AS total_transactions_handled,
    COALESCE(SUM(t.total_amount), 0) AS total_revenue_generated
FROM users u
LEFT JOIN transactions t ON u.user_id = t.cashier_id AND t.status = 'completed'
WHERE u.role = 'cashier'
GROUP BY u.user_id, u.username;

-- 1. Tabel Kriteria (Ditambah kode kriteria)
CREATE TABLE dss_employee_criteria (
    criterion_id INT AUTO_INCREMENT PRIMARY KEY,
    criteria_code VARCHAR(10) NOT NULL UNIQUE, -- Wajib ada untuk akademik (Contoh: 'C1', 'C2')
    name VARCHAR(100) NOT NULL, 
    weight DECIMAL(5, 2) NOT NULL, 
    attribute_type ENUM('benefit', 'cost') NOT NULL
);

-- 2. Tabel Evaluasi Mentah & Normalisasi (Ditambah UNIQUE Key)
CREATE TABLE dss_employee_evaluations (
    evaluation_id INT AUTO_INCREMENT PRIMARY KEY,
    evaluation_period VARCHAR(7) NOT NULL, -- Format: '2026-10'
    employee_id INT NOT NULL,
    criterion_id INT NOT NULL,
    raw_score DECIMAL(10, 2) NOT NULL,
    normalized_score DECIMAL(10, 4) NULL, -- Python akan mengisi ini setelah menghitung 
    is_auto_generated BOOLEAN DEFAULT FALSE, -- True jika data ditarik otomatis dari TPS/OAS
    FOREIGN KEY (employee_id) REFERENCES users(user_id),
    FOREIGN KEY (criterion_id) REFERENCES dss_employee_criteria(criterion_id),
    -- Constraint ini mencegah Kasir memiliki 2 nilai untuk 1 kriteria di bulan yang sama
    UNIQUE KEY unique_evaluation (evaluation_period, employee_id, criterion_id)
);

-- 3. Tabel Hasil Akhir (Ditambah UNIQUE Key)
CREATE TABLE dss_employee_rankings (
    ranking_id INT AUTO_INCREMENT PRIMARY KEY,
    evaluation_period VARCHAR(7) NOT NULL,
    employee_id INT NOT NULL,
    final_score DECIMAL(10, 4) NOT NULL, 
    rank_position INT NOT NULL, 
    FOREIGN KEY (employee_id) REFERENCES users(user_id),
    -- Constraint ini mencegah 1 Kasir memiliki 2 ranking di bulan yang sama
    UNIQUE KEY unique_ranking (evaluation_period, employee_id)
);

-- 1. Master Bahan Baku (Ingredients)
CREATE TABLE ingredients (
    ingredient_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,            -- Cth: Dark Chocolate 70%, Cream Cheese, Matcha Powder, Telur
    unit VARCHAR(20) NOT NULL,             -- Cth: gram, ml, pcs, kg
    current_stock DECIMAL(10, 2) NOT NULL, -- Sisa stok di gudang
    minimum_stock DECIMAL(10, 2) NOT NULL, -- Batas aman (Safety Stock / Reorder Point)
    cost_per_unit DECIMAL(10, 2) NOT NULL  -- Biaya per satuan (untuk hitung HPP)
);

-- 2. Resep / Bill of Materials (BOM) per 1 Porsi Dessert
CREATE TABLE dessert_recipes (
    recipe_id INT AUTO_INCREMENT PRIMARY KEY,
    dessert_id INT NOT NULL,
    ingredient_id INT NOT NULL,
    quantity_required DECIMAL(10, 2) NOT NULL, -- Jumlah bahan yang dipakai per 1 dessert
    FOREIGN KEY (dessert_id) REFERENCES desserts(dessert_id) ON DELETE CASCADE,
    FOREIGN KEY (ingredient_id) REFERENCES ingredients(ingredient_id) ON DELETE CASCADE
);

-- 3. Rekomendasi Hasil Keputusan DSS Produksi
CREATE TABLE dss_production_recommendations (
    recommendation_id INT AUTO_INCREMENT PRIMARY KEY,
    recommendation_date DATE NOT NULL,
    dessert_id INT NOT NULL,
    priority_score DECIMAL(10, 4) NOT NULL,   -- Nilai preferensi Vi hasil SAW
    recommended_batch INT NOT NULL,           -- Rekomendasi porsi yang harus dimasak
    is_ingredients_sufficient BOOLEAN DEFAULT TRUE, -- Apakah bahan di gudang mencukupi?
    status ENUM('suggested', 'approved', 'in_baking', 'done') DEFAULT 'suggested',
    FOREIGN KEY (dessert_id) REFERENCES desserts(dessert_id)
);

-- =====================================================================
-- DATABASE KEDUA: KHUSUS EXECUTIVE INFORMATION SYSTEM (dessert_shop_eis)
-- =====================================================================
CREATE DATABASE IF NOT EXISTS dessert_shop_eis;
USE dessert_shop_eis;

-- 1. Target KPI Multi-Dimensi (4 Perspektif Balanced Scorecard)
--    Berbeda dari sales_targets yang hanya menyimpan target omset bulanan,
--    tabel ini menyimpan target KPI dari 4 perspektif bisnis sekaligus.
CREATE TABLE eis_kpi_targets (
    id INT AUTO_INCREMENT PRIMARY KEY,
    period VARCHAR(7) NOT NULL,             -- Format: 'YYYY-MM' (contoh: '2026-11')
    perspective ENUM('financial', 'customer', 'process', 'hr') NOT NULL,
    kpi_name VARCHAR(100) NOT NULL,         -- Contoh: 'Omset Bulanan', 'Total Transaksi'
    target_value DECIMAL(15, 2) NOT NULL,
    unit VARCHAR(30),                       -- Contoh: 'IDR', 'transaksi', 'persen'
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Riwayat Alert & Anomali Bisnis (Audit Trail Exception)
--    Menyimpan history setiap anomali yang terdeteksi otomatis oleh sistem EIS.
--    Eksekutif dapat melihat riwayat dan menandai alert sebagai 'resolved'.
CREATE TABLE eis_exception_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    exception_type ENUM('low_stock', 'revenue_below_target', 'no_transaction', 'kpi_breach') NOT NULL,
    severity ENUM('info', 'warning', 'critical') NOT NULL,
    description TEXT NOT NULL,
    related_entity VARCHAR(100),            -- Nama produk, KPI, atau kasir yang terkait
    detected_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_resolved BOOLEAN DEFAULT FALSE,
    resolved_at TIMESTAMP NULL
);