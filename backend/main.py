from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
from decimal import Decimal
from datetime import datetime, date
import json
from database import get_db_connection, get_eis_db_connection
import uvicorn

app = FastAPI(
    title="Dessert Shop API",
    description="Backend API untuk Sistem TPS, OAS, KMS, MIS, dan DSS Dessert Shop",
    version="1.0.0"
)

# Konfigurasi CORS agar frontend React (Vite: localhost:5173) bisa mengakses API
origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:3000",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def convert_decimals(obj):
    """Helper untuk mengonversi Decimal, date, datetime ke format JSON-serializable"""
    if isinstance(obj, list):
        return [convert_decimals(item) for item in obj]
    elif isinstance(obj, dict):
        return {k: convert_decimals(v) for k, v in obj.items()}
    elif isinstance(obj, Decimal):
        return float(obj)
    elif isinstance(obj, (datetime, date)):
        return obj.isoformat()
    return obj

# ==========================================================
# 1. MODELS (Pydantic Schemas)
# ==========================================================
class LoginRequest(BaseModel):
    username: str
    credential: str
    is_worker: bool = False

class RegisterRequest(BaseModel):
    username: str
    password: str
    phone_number: str

class ProfileUpdateRequest(BaseModel):
    username: str
    phone_number: str
    password: Optional[str] = None

class DessertCreate(BaseModel):
    name: str
    price: float
    stock: int
    image: Optional[str] = "/images/chocolate_lava.jpg"

class DessertUpdate(BaseModel):
    name: str
    price: float
    stock: int
    image: Optional[str] = None

class CartItem(BaseModel):
    dessert_id: int
    name: Optional[str] = None
    price: float
    quantity: int

class CheckoutRequest(BaseModel):
    buyer_id: Optional[int] = None
    cashier_id: Optional[int] = None
    guest_name: Optional[str] = None
    address: Optional[str] = None
    payment_method: str
    total_amount: float
    order_type: str = "online"
    items: List[CartItem]

class ApproveRequest(BaseModel):
    cashier_id: int

# OAS Models
class ClockInRequest(BaseModel):
    user_id: int

class ClockOutRequest(BaseModel):
    user_id: int

class LeaveRequestCreate(BaseModel):
    user_id: int
    start_date: str
    end_date: str
    reason: str

class LeaveStatusUpdate(BaseModel):
    status: str  # 'approved' | 'rejected'

# KMS Models
class ArticleCreate(BaseModel):
    title: str
    content: str
    category: str  # 'recipe' | 'sop' | 'troubleshooting'
    author_id: int = 1

class ArticleUpdate(BaseModel):
    title: str
    content: str
    category: str

class FaqCreate(BaseModel):
    question: str
    answer: str
    is_published: bool = True
    author_id: int = 1

class FaqUpdate(BaseModel):
    question: str
    answer: str
    is_published: bool = True

# MIS Models
class SalesTargetSave(BaseModel):
    target_month: int
    target_year: int
    target_amount: float
    manager_id: int = 1

# DSS Employee Models
class DSSScoreUpdate(BaseModel):
    evaluation_period: str
    employee_id: int
    criterion_id: int
    raw_score: float

class DSSBonusApprove(BaseModel):
    employee_id: int
    period: str = "2026-10"

class DSSCriteriaWeightItem(BaseModel):
    criterion_id: int
    weight: float

class DSSCriteriaWeightsUpdate(BaseModel):
    items: List[DSSCriteriaWeightItem]

# DSS Production Models
class IngredientCreate(BaseModel):
    name: str
    unit: str
    current_stock: float
    minimum_stock: float
    cost_per_unit: float

class IngredientUpdate(BaseModel):
    name: str
    unit: str
    current_stock: float
    minimum_stock: float
    cost_per_unit: float

class RecipeItem(BaseModel):
    ingredient_id: int
    quantity_required: float

class DessertRecipeUpdate(BaseModel):
    """Mengganti semua item resep sebuah dessert sekaligus"""
    items: List[RecipeItem]

class ApproveProductionRec(BaseModel):
    recommendation_id: int
    new_status: str  # 'approved' | 'in_baking' | 'done'

# Expert System Models
class MenuConsultationRequest(BaseModel):
    user_id: Optional[int] = None
    answers: Dict[str, str]  # cth: {"nut_free": "true", "flavor": "chocolate", "serving": "warm_molten"}

class MenuRuleCreate(BaseModel):
    rule_name: str
    dessert_id: int
    required_facts: Dict[str, str]
    reasoning: str
    confidence_score: float = 0.95

class MenuRuleUpdate(BaseModel):
    rule_name: str
    dessert_id: int
    required_facts: Dict[str, str]
    reasoning: str
    confidence_score: float = 0.95

class MenuOptionCreate(BaseModel):
    question_id: int
    option_label: str
    fact_key: str
    fact_value: str

# EIS Models
class KPITargetCreate(BaseModel):
    period: str
    perspective: str
    kpi_name: str
    target_value: float
    unit: Optional[str] = "IDR"

class AlertCreate(BaseModel):
    exception_type: str
    severity: str
    description: str
    related_entity: Optional[str] = None


# ==========================================================
# 2. ROOT & USERS API
# ==========================================================
@app.get("/")
def read_root():
    return {
        "status": "online",
        "message": "Dessert Shop Backend API is running successfully!",
        "docs_url": "http://127.0.0.1:8000/docs"
    }

@app.get("/api/users")
def get_users():
    """Mengambil seluruh data akun users dari tabel MySQL"""
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT user_id, username, phone_number, role, transaction_count FROM users")
        users = cursor.fetchall()
        return {"success": True, "total": len(users), "data": convert_decimals(users)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()


# ==========================================================
# 3. AUTHENTICATION (LOGIN) API
# ==========================================================
@app.post("/api/login")
def login(req: LoginRequest):
    """
    Login autentikasi akun asli dari MySQL:
    - Worker (Cashier / Manager / Owner): memeriksa username dan password
    - Buyer (Pelanggan): memeriksa username dan password
    """
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        if req.is_worker:
            query = """
                SELECT user_id, username, phone_number, role, transaction_count 
                FROM users 
                WHERE username = %s AND password = %s AND role IN ('cashier', 'manager', 'owner')
            """
            cursor.execute(query, (req.username.strip(), req.credential.strip()))
        else:
            query = """
                SELECT user_id, username, phone_number, role, transaction_count 
                FROM users 
                WHERE username = %s AND password = %s AND role = 'buyer'
            """
            cursor.execute(query, (req.username.strip(), req.credential.strip()))

        user = cursor.fetchone()
        if not user:
            raise HTTPException(
                status_code=401, 
                detail="Kredensial login salah. Silakan periksa username dan password Anda."
            )

        return {
            "success": True,
            "message": "Login berhasil",
            "user": convert_decimals(user)
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()


@app.post("/api/register")
def register_buyer(req: RegisterRequest):
    """Registrasi akun pembeli (role = 'buyer') baru ke MySQL"""
    username = req.username.strip()
    password = req.password.strip()
    phone_number = req.phone_number.strip()

    if not username or not password or not phone_number:
        raise HTTPException(status_code=400, detail="Username, password, dan nomor HP wajib diisi.")

    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        cursor.execute(
            "SELECT user_id, username, phone_number FROM users WHERE username = %s OR phone_number = %s LIMIT 1",
            (username, phone_number)
        )
        existing = cursor.fetchone()
        if existing:
            if existing["username"] == username:
                raise HTTPException(status_code=400, detail="Username sudah digunakan. Silakan pilih username lain.")
            raise HTTPException(status_code=400, detail="Nomor HP sudah terdaftar. Gunakan nomor HP lain.")

        cursor.execute(
            """
            INSERT INTO users (username, password, phone_number, role, transaction_count)
            VALUES (%s, %s, %s, 'buyer', 0)
            """,
            (username, password, phone_number)
        )
        conn.commit()
        new_user_id = cursor.lastrowid

        cursor.execute(
            "SELECT user_id, username, phone_number, role, transaction_count FROM users WHERE user_id = %s",
            (new_user_id,)
        )
        new_user = cursor.fetchone()

        return {
            "success": True,
            "message": "Registrasi berhasil! Silakan login dengan username dan password Anda.",
            "user": convert_decimals(new_user)
        }
    except HTTPException:
        raise
    except Exception as e:
        if conn: conn.rollback()
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()


@app.put("/api/users/{user_id}/profile")
def update_user_profile(user_id: int, req: ProfileUpdateRequest):
    """Memperbarui profil pembeli (username, phone_number, dan password opsional)"""
    username = req.username.strip()
    phone_number = req.phone_number.strip()
    password = req.password.strip() if req.password else ""

    if not username or not phone_number:
        raise HTTPException(status_code=400, detail="Nama/username dan nomor HP tidak boleh kosong.")

    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        cursor.execute("SELECT user_id FROM users WHERE user_id = %s", (user_id,))
        if not cursor.fetchone():
            raise HTTPException(status_code=404, detail="Pengguna tidak ditemukan.")

        cursor.execute(
            "SELECT user_id, username, phone_number FROM users WHERE (username = %s OR phone_number = %s) AND user_id != %s LIMIT 1",
            (username, phone_number, user_id)
        )
        duplicate = cursor.fetchone()
        if duplicate:
            if duplicate["username"] == username:
                raise HTTPException(status_code=400, detail="Username sudah dipakai akun lain.")
            raise HTTPException(status_code=400, detail="Nomor HP sudah dipakai akun lain.")

        if password:
            cursor.execute(
                "UPDATE users SET username = %s, phone_number = %s, password = %s WHERE user_id = %s",
                (username, phone_number, password, user_id)
            )
        else:
            cursor.execute(
                "UPDATE users SET username = %s, phone_number = %s WHERE user_id = %s",
                (username, phone_number, user_id)
            )
        conn.commit()

        cursor.execute(
            "SELECT user_id, username, phone_number, role, transaction_count FROM users WHERE user_id = %s",
            (user_id,)
        )
        updated_user = cursor.fetchone()

        return {
            "success": True,
            "message": "Profil berhasil diperbarui.",
            "user": convert_decimals(updated_user)
        }
    except HTTPException:
        raise
    except Exception as e:
        if conn: conn.rollback()
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()


# ==========================================================
# 4. DESSERTS CATALOG API (GET, POST, PUT, DELETE)
# ==========================================================
@app.get("/api/desserts")
def get_desserts():
    """Mengambil seluruh katalog dessert asli dari database MySQL beserta gambar lokal"""
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT dessert_id, name, price, stock, image FROM desserts ORDER BY dessert_id ASC")
        desserts = cursor.fetchall()

        for d in desserts:
            if not d.get("image"):
                d["image"] = "/images/chocolate_lava.jpg"

        return {"success": True, "total": len(desserts), "data": convert_decimals(desserts)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()

@app.post("/api/desserts")
def create_dessert(dessert: DessertCreate):
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        query = "INSERT INTO desserts (name, price, stock, image) VALUES (%s, %s, %s, %s)"
        cursor.execute(query, (dessert.name, dessert.price, dessert.stock, dessert.image))
        conn.commit()
        new_id = cursor.lastrowid
        return {
            "success": True,
            "message": "Dessert berhasil ditambahkan",
            "data": {
                "dessert_id": new_id,
                "name": dessert.name,
                "price": dessert.price,
                "stock": dessert.stock,
                "image": dessert.image
            }
        }
    except Exception as e:
        if conn: conn.rollback()
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()

@app.put("/api/desserts/{dessert_id}")
def update_dessert(dessert_id: int, dessert: DessertUpdate):
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        query = "UPDATE desserts SET name = %s, price = %s, stock = %s"
        params = [dessert.name, dessert.price, dessert.stock]
        if dessert.image:
            query += ", image = %s"
            params.append(dessert.image)
        query += " WHERE dessert_id = %s"
        params.append(dessert_id)
        
        cursor.execute(query, tuple(params))
        conn.commit()
        return {"success": True, "message": f"Dessert {dessert_id} berhasil diperbarui"}
    except Exception as e:
        if conn: conn.rollback()
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()

@app.delete("/api/desserts/{dessert_id}")
def delete_dessert(dessert_id: int):
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("DELETE FROM desserts WHERE dessert_id = %s", (dessert_id,))
        conn.commit()
        return {"success": True, "message": f"Dessert {dessert_id} berhasil dihapus"}
    except Exception as e:
        if conn: conn.rollback()
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()


# ==========================================================
# 5. TPS TRANSACTIONS API (CHECKOUT & APPROVAL)
# ==========================================================
@app.get("/api/transactions")
def get_transactions():
    """Mengambil semua data transaksi beserta detail itemnya dari MySQL"""
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        tx_query = """
            SELECT 
                t.transaction_id, t.buyer_id, t.cashier_id, t.guest_name, t.address,
                t.transaction_date, t.payment_method, t.total_amount, t.order_type, t.status,
                u.username AS buyer_username,
                c.username AS cashier_username
            FROM transactions t
            LEFT JOIN users u ON t.buyer_id = u.user_id
            LEFT JOIN users c ON t.cashier_id = c.user_id
            ORDER BY t.transaction_date DESC
        """
        cursor.execute(tx_query)
        transactions = cursor.fetchall()

        if not transactions:
            return {"success": True, "total": 0, "data": []}

        details_query = """
            SELECT 
                td.detail_id, td.transaction_id, td.dessert_id, td.quantity, td.subtotal,
                d.name, d.price, d.image
            FROM transaction_details td
            JOIN desserts d ON td.dessert_id = d.dessert_id
        """
        cursor.execute(details_query)
        all_details = cursor.fetchall()

        details_map = {}
        for d in all_details:
            tx_id = d["transaction_id"]
            if tx_id not in details_map:
                details_map[tx_id] = []
            details_map[tx_id].append({
                "dessert_id": d["dessert_id"],
                "name": d["name"],
                "price": float(d["price"]),
                "quantity": d["quantity"],
                "subtotal": float(d["subtotal"]),
                "image": d["image"]
            })

        for t in transactions:
            t["details"] = details_map.get(t["transaction_id"], [])

        return {"success": True, "total": len(transactions), "data": convert_decimals(transactions)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()

@app.post("/api/checkout")
def checkout(order: CheckoutRequest):
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor()

        status = "pending" if order.order_type == "online" else "completed"

        insert_tx = """
            INSERT INTO transactions (
                buyer_id, cashier_id, guest_name, address, payment_method, 
                total_amount, order_type, status
            ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
        """
        cursor.execute(insert_tx, (
            order.buyer_id,
            order.cashier_id,
            order.guest_name,
            order.address,
            order.payment_method,
            order.total_amount,
            order.order_type,
            status
        ))
        new_tx_id = cursor.lastrowid

        insert_detail = """
            INSERT INTO transaction_details (transaction_id, dessert_id, quantity, subtotal)
            VALUES (%s, %s, %s, %s)
        """
        update_stock = "UPDATE desserts SET stock = GREATEST(0, stock - %s) WHERE dessert_id = %s"

        for item in order.items:
            subtotal = item.price * item.quantity
            cursor.execute(insert_detail, (new_tx_id, item.dessert_id, item.quantity, subtotal))
            cursor.execute(update_stock, (item.quantity, item.dessert_id))

        if order.buyer_id and status == "completed":
            cursor.execute(
                "UPDATE users SET transaction_count = transaction_count + 1 WHERE user_id = %s",
                (order.buyer_id,)
            )

        conn.commit()

        return {
            "success": True,
            "message": "Transaksi berhasil disimpan ke database",
            "transaction_id": new_tx_id,
            "status": status
        }
    except Exception as e:
        if conn: conn.rollback()
        raise HTTPException(status_code=500, detail=f"Database error saat checkout: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()

@app.put("/api/transactions/{transaction_id}/approve")
def approve_transaction(transaction_id: int, req: ApproveRequest):
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor()

        query = "UPDATE transactions SET status = 'approved', cashier_id = %s WHERE transaction_id = %s"
        cursor.execute(query, (req.cashier_id, transaction_id))
        
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Transaksi tidak ditemukan")

        conn.commit()
        return {
            "success": True,
            "message": f"Transaksi #{transaction_id} berhasil diapprove oleh Kasir #{req.cashier_id}"
        }
    except HTTPException:
        raise
    except Exception as e:
        if conn: conn.rollback()
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()


# ==========================================================
# 6. OAS API (PRESENSI & CUTI KASIR)
# ==========================================================
@app.get("/api/attendances")
def get_attendances():
    """Mengambil riwayat absensi kasir"""
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        query = """
            SELECT a.attendance_id, a.user_id, a.work_date, a.clock_in_time, a.clock_out_time, a.status,
                   u.username
            FROM attendances a
            JOIN users u ON a.user_id = u.user_id
            ORDER BY a.work_date DESC, a.attendance_id DESC
        """
        cursor.execute(query)
        rows = cursor.fetchall()
        return {"success": True, "total": len(rows), "data": convert_decimals(rows)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()

@app.post("/api/attendances/clock-in")
def clock_in(req: ClockInRequest):
    """Mencatat presensi masuk kasir hari ini"""
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        today = date.today().isoformat()
        now_time = datetime.now()

        # Cek apakah sudah pernah clock in hari ini
        cursor.execute("SELECT attendance_id FROM attendances WHERE user_id = %s AND work_date = %s", (req.user_id, today))
        existing = cursor.fetchone()
        if existing:
            raise HTTPException(status_code=400, detail="Anda sudah melakukan clock in hari ini.")

        # Logic status: Jika clock-in di atas jam 08:00, maka status 'late'
        status = "late" if (now_time.hour > 8 or (now_time.hour == 8 and now_time.minute > 5)) else "on_time"

        insert_query = """
            INSERT INTO attendances (user_id, work_date, clock_in_time, status)
            VALUES (%s, %s, %s, %s)
        """
        cursor.execute(insert_query, (req.user_id, today, now_time.strftime("%Y-%m-%d %H:%M:%S"), status))
        conn.commit()
        new_id = cursor.lastrowid
        return {
            "success": True,
            "message": "Clock in berhasil dicatat",
            "data": {
                "attendance_id": new_id,
                "user_id": req.user_id,
                "work_date": today,
                "clock_in_time": now_time.isoformat(),
                "clock_out_time": None,
                "status": status
            }
        }
    except HTTPException:
        raise
    except Exception as e:
        if conn: conn.rollback()
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()

@app.post("/api/attendances/clock-out")
def clock_out(req: ClockOutRequest):
    """Mencatat presensi pulang kasir hari ini"""
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        today = date.today().isoformat()
        now_time = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

        query = """
            UPDATE attendances 
            SET clock_out_time = %s 
            WHERE user_id = %s AND work_date = %s
        """
        cursor.execute(query, (now_time, req.user_id, today))
        if cursor.rowcount == 0:
            raise HTTPException(status_code=400, detail="Belum ada data clock in untuk hari ini.")

        conn.commit()
        return {"success": True, "message": "Clock out berhasil dicatat"}
    except HTTPException:
        raise
    except Exception as e:
        if conn: conn.rollback()
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()

@app.get("/api/leave-requests")
def get_leave_requests():
    """Mengambil daftar pengajuan izin/cuti karyawan"""
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        query = """
            SELECT l.request_id, l.user_id, l.start_date, l.end_date, l.reason, l.status, l.request_date,
                   u.username
            FROM leave_requests l
            JOIN users u ON l.user_id = u.user_id
            ORDER BY l.request_date DESC
        """
        cursor.execute(query)
        rows = cursor.fetchall()
        return {"success": True, "total": len(rows), "data": convert_decimals(rows)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()

@app.post("/api/leave-requests")
def create_leave_request(req: LeaveRequestCreate):
    """Kasir mengajukan izin/cuti baru"""
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        query = """
            INSERT INTO leave_requests (user_id, start_date, end_date, reason, status)
            VALUES (%s, %s, %s, %s, 'pending')
        """
        cursor.execute(query, (req.user_id, req.start_date, req.end_date, req.reason))
        conn.commit()
        return {"success": True, "message": "Pengajuan cuti berhasil dikirim", "request_id": cursor.lastrowid}
    except Exception as e:
        if conn: conn.rollback()
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()

@app.put("/api/leave-requests/{request_id}/status")
def update_leave_status(request_id: int, req: LeaveStatusUpdate):
    """Manager menyetujui (approve) atau menolak (reject) pengajuan cuti"""
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        query = "UPDATE leave_requests SET status = %s WHERE request_id = %s"
        cursor.execute(query, (req.status, request_id))
        conn.commit()
        return {"success": True, "message": f"Pengajuan cuti #{request_id} di-{req.status}"}
    except Exception as e:
        if conn: conn.rollback()
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()


# ==========================================================
# 7. KMS API (ARTIKEL SOP & FAQ)
# ==========================================================
@app.get("/api/articles")
def get_articles():
    """Mengambil artikel SOP, Resep, dan Troubleshooting untuk Kasir"""
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT article_id, author_id, title, content, category, created_at, updated_at FROM knowledge_articles ORDER BY article_id DESC")
        articles = cursor.fetchall()
        return {"success": True, "total": len(articles), "data": convert_decimals(articles)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()

@app.post("/api/articles")
def create_article(req: ArticleCreate):
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        query = "INSERT INTO knowledge_articles (author_id, title, content, category) VALUES (%s, %s, %s, %s)"
        cursor.execute(query, (req.author_id, req.title, req.content, req.category))
        conn.commit()
        return {"success": True, "message": "Artikel berhasil ditambahkan", "article_id": cursor.lastrowid}
    except Exception as e:
        if conn: conn.rollback()
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()

@app.put("/api/articles/{article_id}")
def update_article(article_id: int, req: ArticleUpdate):
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        query = "UPDATE knowledge_articles SET title = %s, content = %s, category = %s WHERE article_id = %s"
        cursor.execute(query, (req.title, req.content, req.category, article_id))
        conn.commit()
        return {"success": True, "message": "Artikel berhasil diperbarui"}
    except Exception as e:
        if conn: conn.rollback()
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()

@app.delete("/api/articles/{article_id}")
def delete_article(article_id: int):
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("DELETE FROM knowledge_articles WHERE article_id = %s", (article_id,))
        conn.commit()
        return {"success": True, "message": "Artikel berhasil dihapus"}
    except Exception as e:
        if conn: conn.rollback()
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()

@app.get("/api/faqs")
def get_faqs():
    """Mengambil daftar FAQ untuk Pembeli"""
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT faq_id, author_id, question, answer, is_published, created_at FROM faqs ORDER BY faq_id ASC")
        faqs = cursor.fetchall()
        return {"success": True, "total": len(faqs), "data": convert_decimals(faqs)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()

@app.post("/api/faqs")
def create_faq(req: FaqCreate):
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        query = "INSERT INTO faqs (author_id, question, answer, is_published) VALUES (%s, %s, %s, %s)"
        cursor.execute(query, (req.author_id, req.question, req.answer, req.is_published))
        conn.commit()
        return {"success": True, "message": "FAQ berhasil ditambahkan", "faq_id": cursor.lastrowid}
    except Exception as e:
        if conn: conn.rollback()
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()

@app.put("/api/faqs/{faq_id}")
def update_faq(faq_id: int, req: FaqUpdate):
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        query = "UPDATE faqs SET question = %s, answer = %s, is_published = %s WHERE faq_id = %s"
        cursor.execute(query, (req.question, req.answer, req.is_published, faq_id))
        conn.commit()
        return {"success": True, "message": "FAQ berhasil diperbarui"}
    except Exception as e:
        if conn: conn.rollback()
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()

@app.delete("/api/faqs/{faq_id}")
def delete_faq(faq_id: int):
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("DELETE FROM faqs WHERE faq_id = %s", (faq_id,))
        conn.commit()
        return {"success": True, "message": "FAQ berhasil dihapus"}
    except Exception as e:
        if conn: conn.rollback()
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()


# ==========================================================
# 8. MIS API (TARGET PENJUALAN & VIEW ANALITIK)
# ==========================================================
@app.get("/api/sales-targets")
def get_sales_targets():
    """Mengambil seluruh target penjualan eksekutif"""
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT target_id, target_month, target_year, target_amount, manager_id FROM sales_targets ORDER BY target_year DESC, target_month DESC")
        targets = cursor.fetchall()
        return {"success": True, "total": len(targets), "data": convert_decimals(targets)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()

@app.post("/api/sales-targets")
def save_sales_target(req: SalesTargetSave):
    """Menyimpan atau memperbarui target penjualan bulan/tahun tertentu"""
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        cursor.execute(
            "SELECT target_id FROM sales_targets WHERE target_month = %s AND target_year = %s",
            (req.target_month, req.target_year)
        )
        existing = cursor.fetchone()

        if existing:
            query = "UPDATE sales_targets SET target_amount = %s, manager_id = %s WHERE target_id = %s"
            cursor.execute(query, (req.target_amount, req.manager_id, existing["target_id"]))
            msg = "Target penjualan berhasil diperbarui"
        else:
            query = "INSERT INTO sales_targets (target_month, target_year, target_amount, manager_id) VALUES (%s, %s, %s, %s)"
            cursor.execute(query, (req.target_month, req.target_year, req.target_amount, req.manager_id))
            msg = "Target penjualan baru berhasil disimpan"

        conn.commit()
        return {"success": True, "message": msg}
    except Exception as e:
        if conn: conn.rollback()
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()

@app.get("/api/analytics/best-sellers")
def get_best_sellers():
    """Mengambil data produk terlaris langsung dari MySQL VIEW view_best_selling_desserts"""
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT dessert_id, name, total_sold, total_revenue FROM view_best_selling_desserts")
        best_sellers = cursor.fetchall()
        return {"success": True, "total": len(best_sellers), "data": convert_decimals(best_sellers)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()

@app.get("/api/analytics/cashier-performance")
def get_cashier_performance():
    """Mengambil laporan kinerja kasir langsung dari MySQL VIEW view_cashier_performance"""
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT cashier_id, cashier_name, total_transactions_handled, total_revenue_generated FROM view_cashier_performance")
        performance = cursor.fetchall()
        return {"success": True, "total": len(performance), "data": convert_decimals(performance)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()


# ==========================================================
# 9. DSS API (METODE SAW EMPLOYEE OF THE MONTH)
# ==========================================================
@app.get("/api/dss/criteria")
def get_dss_criteria():
    """Mengambil 4 kriteria baku dan bobot SAW dari MySQL"""
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT criterion_id, criteria_code, name, weight, attribute_type FROM dss_employee_criteria ORDER BY criterion_id ASC")
        criteria = cursor.fetchall()
        return {"success": True, "total": len(criteria), "data": convert_decimals(criteria)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()


@app.put("/api/dss/criteria/weights")
def update_dss_criteria_weights(req: DSSCriteriaWeightsUpdate):
    """Memperbarui bobot kriteria SAW oleh Owner (total bobot harus = 1.00) dan menghitung ulang ranking"""
    if not req.items:
        raise HTTPException(status_code=400, detail="Daftar kriteria tidak boleh kosong.")

    total_weight = sum(float(item.weight) for item in req.items)
    if any(float(item.weight) <= 0 for item in req.items):
        raise HTTPException(status_code=400, detail="Setiap bobot kriteria harus lebih besar dari 0.")
    if abs(total_weight - 1.0) > 0.001:
        raise HTTPException(
            status_code=400,
            detail=f"Total bobot kriteria harus sama dengan 1.00 (100%). Total saat ini: {total_weight:.2f}"
        )

    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        for item in req.items:
            cursor.execute(
                "UPDATE dss_employee_criteria SET weight = %s WHERE criterion_id = %s",
                (round(float(item.weight), 2), item.criterion_id)
            )

        # Hitung ulang ranking untuk setiap periode yang sudah memiliki data evaluasi
        cursor.execute("SELECT DISTINCT evaluation_period FROM dss_employee_evaluations")
        periods = [r["evaluation_period"] for r in cursor.fetchall()]

        for p in periods:
            cursor.execute("""
                SELECT e.employee_id, c.criteria_code, e.raw_score, e.is_auto_generated
                FROM dss_employee_evaluations e
                JOIN dss_employee_criteria c ON e.criterion_id = c.criterion_id
                WHERE e.evaluation_period = %s
            """, (p,))
            eval_rows = cursor.fetchall()
            raw_scores_dict = {}
            for er in eval_rows:
                eid = er["employee_id"]
                if eid not in raw_scores_dict:
                    raw_scores_dict[eid] = {}
                raw_scores_dict[eid][er["criteria_code"]] = {
                    "score": float(er["raw_score"]),
                    "auto": bool(er["is_auto_generated"])
                }
            if raw_scores_dict:
                calculate_saw_and_persist(conn, cursor, p, raw_scores_dict)

        conn.commit()
        cursor.execute("SELECT criterion_id, criteria_code, name, weight, attribute_type FROM dss_employee_criteria ORDER BY criterion_id ASC")
        updated = cursor.fetchall()

        return {
            "success": True,
            "message": "Bobot kriteria DSS berhasil diperbarui dan peringkat SAW telah dihitung ulang.",
            "data": convert_decimals(updated)
        }
    except HTTPException:
        raise
    except Exception as e:
        if conn: conn.rollback()
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()

@app.get("/api/dss/evaluations/{period}")
def get_dss_evaluations(period: str = "2026-10"):
    """
    Mengambil data evaluasi kasir untuk periode tertentu beserta perhitungan SAW dinamis
    """
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        # 1. Kriteria
        cursor.execute("SELECT criterion_id, criteria_code, name, weight, attribute_type FROM dss_employee_criteria")
        criteria = cursor.fetchall()

        # 2. Kasir
        cursor.execute("SELECT user_id, username FROM users WHERE role = 'cashier'")
        cashiers = cursor.fetchall()

        # 3. Nilai evaluasi
        cursor.execute("""
            SELECT e.employee_id, e.criterion_id, e.raw_score, e.normalized_score,
                   c.criteria_code, c.weight, c.attribute_type
            FROM dss_employee_evaluations e
            JOIN dss_employee_criteria c ON e.criterion_id = c.criterion_id
            WHERE e.evaluation_period = %s
        """, (period,))
        evaluations = cursor.fetchall()

        return {
            "success": True,
            "period": period,
            "criteria": convert_decimals(criteria),
            "cashiers": convert_decimals(cashiers),
            "evaluations": convert_decimals(evaluations)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()

@app.get("/api/dss/rankings/{period}")
def get_dss_rankings(period: str = "2026-10"):
    """Mengambil ranking hasil perhitungan SAW dari tabel dss_employee_rankings"""
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        query = """
            SELECT r.ranking_id, r.evaluation_period, r.employee_id, r.final_score, r.rank_position,
                   u.username AS employee_name
            FROM dss_employee_rankings r
            JOIN users u ON r.employee_id = u.user_id
            WHERE r.evaluation_period = %s
            ORDER BY r.rank_position ASC
        """
        cursor.execute(query, (period,))
        rankings = cursor.fetchall()
        return {"success": True, "total": len(rankings), "data": convert_decimals(rankings)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()

@app.post("/api/dss/approve-bonus")
def approve_dss_bonus(req: DSSBonusApprove):
    """Menyetujui bonus untuk kasir juara 1 oleh Owner"""
    return {
        "success": True,
        "message": f"Bonus Employee of the Month periode {req.period} untuk Kasir ID #{req.employee_id} berhasil disetujui & dicairkan oleh Owner."
    }

def calculate_saw_and_persist(conn, cursor, period: str, raw_scores_dict: dict):
    """
    Helper untuk menghitung normalisasi SAW dan peringkat, kemudian menyimpan ke MySQL.
    raw_scores_dict: { employee_id: { criteria_code: {'score': float, 'auto': bool} } }
    """
    cursor.execute("SELECT criterion_id, criteria_code, name, weight, attribute_type FROM dss_employee_criteria")
    criteria = cursor.fetchall()
    
    # 1. Cari Max untuk benefit dan Min untuk cost
    max_min_map = {}
    for c in criteria:
        code = c["criteria_code"]
        c_type = c["attribute_type"]
        vals = [
            float(raw_scores_dict[emp_id][code]["score"]) 
            for emp_id in raw_scores_dict 
            if code in raw_scores_dict[emp_id]
        ]
        if c_type == "benefit":
            max_min_map[code] = max(vals) if vals else 1.0
        else:
            pos_vals = [v for v in vals if v > 0]
            max_min_map[code] = min(pos_vals) if pos_vals else 1.0

    # 2. Normalisasi & Perhitungan Nilai Preferensi V_i
    cashier_final_scores = []
    for emp_id, crit_scores in raw_scores_dict.items():
        v_i = 0.0
        for c in criteria:
            code = c["criteria_code"]
            c_type = c["attribute_type"]
            c_id = c["criterion_id"]
            weight = float(c["weight"])
            raw = float(crit_scores.get(code, {}).get("score", 0.0))
            is_auto = crit_scores.get(code, {}).get("auto", False)

            if c_type == "benefit":
                denom = max_min_map[code]
                norm = (raw / denom) if denom > 0 else 0.0
            else:
                denom = raw
                norm = (max_min_map[code] / denom) if denom > 0 else 0.0

            v_i += norm * weight

            cursor.execute("""
                INSERT INTO dss_employee_evaluations 
                  (evaluation_period, employee_id, criterion_id, raw_score, normalized_score, is_auto_generated)
                VALUES (%s, %s, %s, %s, %s, %s)
                ON DUPLICATE KEY UPDATE 
                  raw_score = VALUES(raw_score),
                  normalized_score = VALUES(normalized_score),
                  is_auto_generated = VALUES(is_auto_generated)
            """, (period, emp_id, c_id, raw, round(norm, 4), is_auto))

        cashier_final_scores.append({
            "employee_id": emp_id,
            "final_score": round(v_i, 4)
        })

    # 3. Urutkan berdasarkan final_score tertinggi (Ranking)
    cashier_final_scores.sort(key=lambda x: x["final_score"], reverse=True)
    for rank_idx, item in enumerate(cashier_final_scores, start=1):
        item["rank_position"] = rank_idx
        cursor.execute("""
            INSERT INTO dss_employee_rankings
              (evaluation_period, employee_id, final_score, rank_position)
            VALUES (%s, %s, %s, %s)
            ON DUPLICATE KEY UPDATE
              final_score = VALUES(final_score),
              rank_position = VALUES(rank_position)
        """, (period, item["employee_id"], item["final_score"], item["rank_position"]))

    conn.commit()
    return cashier_final_scores

@app.post("/api/dss/sync/{period}")
def sync_dss_from_tps_oas(period: str = "2026-10"):
    """
    Menarik data transaksi aktual (TPS) dan data presensi & cuti (OAS) 
    secara otomatis ke dalam matriks keputusan DSS SAW.
    - C1: Kuantitas Transaksi Kasir dari tabel transactions (status completed)
    - C2: Rasio Tepat Waktu dari tabel attendances (status on_time vs total)
    - C3: Sikap & Pelayanan (mempertahankan evaluasi supervisor terakhir)
    - C4: Frekuensi Izin/Cuti dari tabel leave_requests (status approved)
    """
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        cursor.execute("SELECT user_id, username FROM users WHERE role = 'cashier' ORDER BY user_id ASC")
        cashiers = cursor.fetchall()
        if not cashiers:
            raise HTTPException(status_code=404, detail="Tidak ada data kasir yang ditemukan.")

        cursor.execute("SELECT criterion_id, criteria_code FROM dss_employee_criteria")
        crit_rows = cursor.fetchall()
        crit_map = {row["criteria_code"]: row["criterion_id"] for row in crit_rows}

        raw_scores_dict = {}

        for cash in cashiers:
            u_id = cash["user_id"]
            raw_scores_dict[u_id] = {}

            # C1: Kuantitas Transaksi dari TPS (completed)
            cursor.execute("""
                SELECT COUNT(*) AS total_tx 
                FROM transactions 
                WHERE cashier_id = %s 
                  AND status = 'completed'
                  AND DATE_FORMAT(transaction_date, '%%Y-%%m') = %s
            """, (u_id, period))
            tx_res = cursor.fetchone()
            c1_score = tx_res["total_tx"] if tx_res and tx_res["total_tx"] > 0 else 0
            if c1_score == 0:
                cursor.execute("SELECT COUNT(*) AS total_tx FROM transactions WHERE cashier_id = %s AND status = 'completed'", (u_id,))
                overall_tx = cursor.fetchone()
                if overall_tx and overall_tx["total_tx"] > 0:
                    c1_score = overall_tx["total_tx"]
            raw_scores_dict[u_id]["C1"] = {"score": float(c1_score), "auto": True}

            # C2: Rasio Kehadiran Tepat Waktu dari OAS (attendances)
            cursor.execute("""
                SELECT 
                  COUNT(*) AS total_att,
                  SUM(CASE WHEN status = 'on_time' THEN 1 ELSE 0 END) AS on_time_att
                FROM attendances 
                WHERE user_id = %s AND DATE_FORMAT(work_date, '%%Y-%%m') = %s
            """, (u_id, period))
            att_res = cursor.fetchone()
            if att_res and att_res["total_att"] and att_res["total_att"] > 0:
                c2_score = round((float(att_res["on_time_att"]) / float(att_res["total_att"])) * 100.0, 2)
            else:
                c2_score = 90.0
            raw_scores_dict[u_id]["C2"] = {"score": float(c2_score), "auto": True}

            # C3: Sikap & Pelayanan (Manager Rating / Subjektif)
            c3_score = 88.0
            if "C3" in crit_map:
                cursor.execute("""
                    SELECT raw_score 
                    FROM dss_employee_evaluations 
                    WHERE evaluation_period = %s AND employee_id = %s AND criterion_id = %s
                """, (period, u_id, crit_map["C3"]))
                existing_c3 = cursor.fetchone()
                if existing_c3:
                    c3_score = float(existing_c3["raw_score"])
            raw_scores_dict[u_id]["C3"] = {"score": float(c3_score), "auto": False}

            # C4: Frekuensi Izin / Cuti dari OAS (leave_requests approved)
            cursor.execute("""
                SELECT COUNT(*) AS leave_count 
                FROM leave_requests 
                WHERE user_id = %s 
                  AND status = 'approved'
                  AND (DATE_FORMAT(start_date, '%%Y-%%m') = %s OR DATE_FORMAT(request_date, '%%Y-%%m') = %s)
            """, (u_id, period, period))
            leave_res = cursor.fetchone()
            leave_count = leave_res["leave_count"] if leave_res else 0
            c4_score = max(1, leave_count)
            raw_scores_dict[u_id]["C4"] = {"score": float(c4_score), "auto": True}

        # Hitung SAW dan simpan
        calculate_saw_and_persist(conn, cursor, period, raw_scores_dict)

        # Ambil ulang data fresh
        cursor.execute("""
            SELECT e.employee_id, u.username as employee_name, e.criterion_id, c.criteria_code,
                   e.raw_score, e.normalized_score, e.is_auto_generated
            FROM dss_employee_evaluations e
            JOIN users u ON e.employee_id = u.user_id
            JOIN dss_employee_criteria c ON e.criterion_id = c.criterion_id
            WHERE e.evaluation_period = %s
            ORDER BY e.employee_id, c.criterion_id
        """, (period,))
        eval_rows = cursor.fetchall()

        cursor.execute("""
            SELECT r.ranking_id, r.evaluation_period, r.employee_id, r.final_score, r.rank_position,
                   u.username AS employee_name
            FROM dss_employee_rankings r
            JOIN users u ON r.employee_id = u.user_id
            WHERE r.evaluation_period = %s
            ORDER BY r.rank_position ASC
        """, (period,))
        fresh_rankings = cursor.fetchall()

        return {
            "success": True,
            "message": f"Berhasil menarik dan menghitung otomatis data dari TPS (Transaksi) dan OAS (Presensi & Cuti) untuk periode {period}.",
            "period": period,
            "evaluations": convert_decimals(eval_rows),
            "rankings": convert_decimals(fresh_rankings)
        }
    except HTTPException:
        raise
    except Exception as e:
        if conn: conn.rollback()
        raise HTTPException(status_code=500, detail=f"Database error saat auto-sync: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()

@app.post("/api/dss/evaluations/update")
def update_dss_score(req: DSSScoreUpdate):
    """
    Memperbarui skor mentah satu kriteria kasir secara spesifik,
    kemudian menghitung ulang matriks normalisasi dan ranking SAW secara live.
    """
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        # Ambil semua evaluasi kasir periode ini untuk dihitung ulang
        cursor.execute("""
            SELECT e.employee_id, c.criteria_code, e.raw_score, e.is_auto_generated
            FROM dss_employee_evaluations e
            JOIN dss_employee_criteria c ON e.criterion_id = c.criterion_id
            WHERE e.evaluation_period = %s
        """, (req.evaluation_period,))
        existing_rows = cursor.fetchall()

        cursor.execute("SELECT criteria_code FROM dss_employee_criteria WHERE criterion_id = %s", (req.criterion_id,))
        target_crit = cursor.fetchone()
        target_code = target_crit["criteria_code"] if target_crit else None

        raw_scores_dict = {}
        for row in existing_rows:
            emp = row["employee_id"]
            code = row["criteria_code"]
            if emp not in raw_scores_dict:
                raw_scores_dict[emp] = {}
            raw_scores_dict[emp][code] = {
                "score": float(row["raw_score"]),
                "auto": bool(row["is_auto_generated"])
            }

        # Override dengan nilai baru yang diinput
        if req.employee_id not in raw_scores_dict:
            raw_scores_dict[req.employee_id] = {}
        if target_code:
            raw_scores_dict[req.employee_id][target_code] = {
                "score": float(req.raw_score),
                "auto": False
            }

        calculate_saw_and_persist(conn, cursor, req.evaluation_period, raw_scores_dict)

        return {
            "success": True,
            "message": "Skor kriteria berhasil diupdate dan ranking SAW berhasil dihitung ulang."
        }
    except Exception as e:
        if conn: conn.rollback()
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()

if __name__ == "__main__":
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)


# ==========================================================
# 10. DSS PRODUKSI — INGREDIENTS (Bahan Baku)
# ==========================================================

@app.get("/api/production/ingredients")
def get_ingredients():
    """Mengambil seluruh data bahan baku termasuk status restock."""
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("""
            SELECT ingredient_id, name, unit,
                   current_stock, minimum_stock, cost_per_unit,
                   (current_stock <= minimum_stock) AS needs_restock
            FROM ingredients
            ORDER BY ingredient_id ASC
        """)
        rows = cursor.fetchall()
        return {"success": True, "total": len(rows), "data": convert_decimals(rows)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"DB error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()


@app.post("/api/production/ingredients")
def create_ingredient(body: IngredientCreate):
    """Menambah bahan baku baru."""
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("""
            INSERT INTO ingredients (name, unit, current_stock, minimum_stock, cost_per_unit)
            VALUES (%s, %s, %s, %s, %s)
        """, (body.name, body.unit, body.current_stock, body.minimum_stock, body.cost_per_unit))
        conn.commit()
        new_id = cursor.lastrowid
        return {"success": True, "message": "Bahan baku berhasil ditambahkan.", "ingredient_id": new_id}
    except Exception as e:
        if conn: conn.rollback()
        raise HTTPException(status_code=500, detail=f"DB error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()


@app.put("/api/production/ingredients/{ingredient_id}")
def update_ingredient(ingredient_id: int, body: IngredientUpdate):
    """Memperbarui data bahan baku (termasuk update stok manual)."""
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("""
            UPDATE ingredients
            SET name=%s, unit=%s, current_stock=%s, minimum_stock=%s, cost_per_unit=%s
            WHERE ingredient_id=%s
        """, (body.name, body.unit, body.current_stock, body.minimum_stock,
              body.cost_per_unit, ingredient_id))
        conn.commit()
        return {"success": True, "message": "Bahan baku berhasil diperbarui."}
    except Exception as e:
        if conn: conn.rollback()
        raise HTTPException(status_code=500, detail=f"DB error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()


@app.delete("/api/production/ingredients/{ingredient_id}")
def delete_ingredient(ingredient_id: int):
    """Menghapus bahan baku."""
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("DELETE FROM ingredients WHERE ingredient_id=%s", (ingredient_id,))
        conn.commit()
        return {"success": True, "message": "Bahan baku berhasil dihapus."}
    except Exception as e:
        if conn: conn.rollback()
        raise HTTPException(status_code=500, detail=f"DB error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()


# ==========================================================
# 11. DSS PRODUKSI — RECIPES (BOM per Dessert)
# ==========================================================

@app.get("/api/production/recipes")
def get_all_recipes():
    """Mengambil semua resep (BOM) dengan info bahan baku yang dibutuhkan."""
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("""
            SELECT r.recipe_id, r.dessert_id, d.name AS dessert_name,
                   r.ingredient_id, i.name AS ingredient_name,
                   i.unit, r.quantity_required, i.current_stock,
                   (r.quantity_required <= i.current_stock) AS is_stock_sufficient
            FROM dessert_recipes r
            JOIN desserts d ON r.dessert_id = d.dessert_id
            JOIN ingredients i ON r.ingredient_id = i.ingredient_id
            ORDER BY r.dessert_id, r.ingredient_id
        """)
        rows = cursor.fetchall()
        return {"success": True, "total": len(rows), "data": convert_decimals(rows)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"DB error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()


@app.put("/api/production/recipes/{dessert_id}")
def upsert_recipe(dessert_id: int, body: DessertRecipeUpdate):
    """Mengganti seluruh resep sebuah dessert (hapus lama, insert baru)."""
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("DELETE FROM dessert_recipes WHERE dessert_id=%s", (dessert_id,))
        for item in body.items:
            cursor.execute("""
                INSERT INTO dessert_recipes (dessert_id, ingredient_id, quantity_required)
                VALUES (%s, %s, %s)
            """, (dessert_id, item.ingredient_id, item.quantity_required))
        conn.commit()
        return {"success": True, "message": f"Resep dessert #{dessert_id} berhasil diperbarui."}
    except Exception as e:
        if conn: conn.rollback()
        raise HTTPException(status_code=500, detail=f"DB error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()


# ==========================================================
# 12. DSS PRODUKSI — RECOMMENDATION (Hitung DSS & Kelola Rekomendasi)
# ==========================================================

def _compute_production_dss(cursor) -> list:
    """
    Menghitung prioritas produksi dessert menggunakan metode SAW.
    Kriteria:
      C1 (35%) Kecepatan Jual  — Benefit  — rata-rata qty/hari dari TPS (14 hari terakhir)
      C2 (25%) Margin Profit   — Benefit  — (Harga - HPP_per_unit) / Harga × 100
      C3 (25%) Defisit Stok    — Cost     — stok saat ini di tabel desserts
      C4 (15%) Ketahanan Produk — Cost    — shelf_life_days dari desserts (fallback 3 hari)
    Mengembalikan list dict yang sudah diurutkan (rank 1 = prioritas tertinggi).
    """
    weights = {"C1": 0.35, "C2": 0.25, "C3": 0.25, "C4": 0.15}

    # --- Semua dessert ---
    cursor.execute("SELECT dessert_id, name, price, stock FROM desserts ORDER BY dessert_id")
    desserts = cursor.fetchall()
    if not desserts:
        return []

    # --- C1: Kecepatan Jual (rata-rata qty per hari, 14 hari terakhir dari TPS) ---
    cursor.execute("""
        SELECT td.dessert_id,
               SUM(td.quantity) / GREATEST(DATEDIFF(NOW(), MIN(t.transaction_date)), 1) AS avg_qty_per_day
        FROM transaction_details td
        JOIN transactions t ON td.transaction_id = t.transaction_id
        WHERE t.status = 'completed'
          AND t.transaction_date >= DATE_SUB(NOW(), INTERVAL 14 DAY)
        GROUP BY td.dessert_id
    """)
    velocity_map = {r["dessert_id"]: float(r["avg_qty_per_day"]) for r in cursor.fetchall()}

    # --- C2: HPP per unit berdasarkan resep + cost bahan baku ---
    cursor.execute("""
        SELECT r.dessert_id,
               SUM(r.quantity_required * i.cost_per_unit) AS total_hpp
        FROM dessert_recipes r
        JOIN ingredients i ON r.ingredient_id = i.ingredient_id
        GROUP BY r.dessert_id
    """)
    hpp_map = {r["dessert_id"]: float(r["total_hpp"]) for r in cursor.fetchall()}

    # --- Hitung raw score setiap dessert ---
    items = []
    for d in desserts:
        did = d["dessert_id"]
        price = float(d["price"])
        stock = float(d["stock"])
        hpp = hpp_map.get(did, 0.0)
        vel = velocity_map.get(did, 0.0)
        margin = ((price - hpp) / price * 100.0) if price > 0 else 0.0
        shelf = 3.0  # default shelf life (hari)

        items.append({
            "dessert_id": did,
            "dessert_name": d["name"],
            "price": price,
            "stock": stock,
            "avg_qty_per_day": round(vel, 2),
            "hpp_per_unit": round(hpp, 2),
            "profit_margin_pct": round(margin, 2),
            "shelf_life_days": shelf,
            "raw": {"C1": vel, "C2": margin, "C3": stock, "C4": shelf}
        })

    if not items:
        return []

    # --- Normalisasi SAW ---
    max_c1 = max(i["raw"]["C1"] for i in items) or 1.0
    max_c2 = max(i["raw"]["C2"] for i in items) or 1.0
    min_c3_pos = min((i["raw"]["C3"] for i in items if i["raw"]["C3"] > 0), default=1.0)
    min_c4_pos = min((i["raw"]["C4"] for i in items if i["raw"]["C4"] > 0), default=1.0)

    for it in items:
        r = it["raw"]
        r_c1 = r["C1"] / max_c1
        r_c2 = r["C2"] / max_c2
        r_c3 = (min_c3_pos / r["C3"]) if r["C3"] > 0 else 1.0  # low stock = high priority
        r_c4 = (min_c4_pos / r["C4"]) if r["C4"] > 0 else 1.0  # short shelf life = more careful
        it["norm"] = {"C1": round(r_c1, 4), "C2": round(r_c2, 4), "C3": round(r_c3, 4), "C4": round(r_c4, 4)}
        it["priority_score"] = round(
            r_c1 * weights["C1"] + r_c2 * weights["C2"] +
            r_c3 * weights["C3"] + r_c4 * weights["C4"], 4
        )

    items.sort(key=lambda x: x["priority_score"], reverse=True)
    for idx, it in enumerate(items, start=1):
        it["rank"] = idx
        # Rekomendasi batch = 1 hari produksi (kecepatan jual × 2, minimal 5)
        it["recommended_batch"] = max(5, round(it["avg_qty_per_day"] * 2))

    return items


@app.get("/api/production/dss")
def get_production_dss():
    """
    Menghitung dan mengembalikan rekomendasi prioritas produksi dessert
    berbasis metode SAW dengan 4 kriteria bisnis.
    """
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        result = _compute_production_dss(cursor)
        return {
            "success": True,
            "total": len(result),
            "weights": {"C1_sales_velocity": 0.35, "C2_profit_margin": 0.25,
                        "C3_stock_deficit": 0.25, "C4_shelf_life": 0.15},
            "data": convert_decimals(result)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"DB error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()


@app.post("/api/production/dss/save")
def save_production_recommendations():
    """
    Menghitung ulang DSS dan menyimpan hasilnya ke tabel
    dss_production_recommendations (upsert berdasarkan dessert + tanggal hari ini).
    """
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        items = _compute_production_dss(cursor)

        today = date.today().isoformat()
        for it in items:
            # Cek stok bahan baku mencukupi
            cursor.execute("""
                SELECT COUNT(*) AS insufficient
                FROM dessert_recipes r
                JOIN ingredients i ON r.ingredient_id = i.ingredient_id
                WHERE r.dessert_id = %s
                  AND i.current_stock < r.quantity_required * %s
            """, (it["dessert_id"], it["recommended_batch"]))
            row = cursor.fetchone()
            suff = (row["insufficient"] == 0)

            cursor.execute("""
                INSERT INTO dss_production_recommendations
                  (recommendation_date, dessert_id, priority_score, recommended_batch,
                   is_ingredients_sufficient, status)
                VALUES (%s, %s, %s, %s, %s, 'suggested')
                ON DUPLICATE KEY UPDATE
                  priority_score = VALUES(priority_score),
                  recommended_batch = VALUES(recommended_batch),
                  is_ingredients_sufficient = VALUES(is_ingredients_sufficient),
                  status = 'suggested'
            """, (today, it["dessert_id"], it["priority_score"],
                  it["recommended_batch"], suff))

        conn.commit()
        return {"success": True,
                "message": f"Rekomendasi produksi {today} berhasil disimpan.",
                "total_saved": len(items)}
    except Exception as e:
        if conn: conn.rollback()
        raise HTTPException(status_code=500, detail=f"DB error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()


@app.get("/api/production/recommendations")
def get_saved_recommendations():
    """Mengambil daftar rekomendasi produksi yang sudah tersimpan."""
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("""
            SELECT r.recommendation_id, r.recommendation_date,
                   r.dessert_id, d.name AS dessert_name,
                   r.priority_score, r.recommended_batch,
                   r.is_ingredients_sufficient, r.status
            FROM dss_production_recommendations r
            JOIN desserts d ON r.dessert_id = d.dessert_id
            ORDER BY r.recommendation_date DESC, r.priority_score DESC
        """)
        rows = cursor.fetchall()
        return {"success": True, "total": len(rows), "data": convert_decimals(rows)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"DB error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()


@app.put("/api/production/recommendations/{rec_id}/status")
def update_recommendation_status(rec_id: int, body: ApproveProductionRec):
    """Memperbarui status rekomendasi produksi (approved/in_baking/done)."""
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        valid_statuses = ("suggested", "approved", "in_baking", "done")
        if body.new_status not in valid_statuses:
            raise HTTPException(status_code=400, detail=f"Status tidak valid. Gunakan: {valid_statuses}")

        cursor.execute("""
            UPDATE dss_production_recommendations
            SET status = %s
            WHERE recommendation_id = %s
        """, (body.new_status, rec_id))
        conn.commit()

        # Jika status = 'done', potong stok bahan baku sesuai resep × batch
        if body.new_status == "done":
            cursor.execute("""
                SELECT dessert_id, recommended_batch
                FROM dss_production_recommendations
                WHERE recommendation_id = %s
            """, (rec_id,))
            rec = cursor.fetchone()
            if rec:
                cursor.execute("""
                    SELECT ingredient_id, quantity_required
                    FROM dessert_recipes
                    WHERE dessert_id = %s
                """, (rec["dessert_id"],))
                recipe_items = cursor.fetchall()
                for ri in recipe_items:
                    cursor.execute("""
                        UPDATE ingredients
                        SET current_stock = GREATEST(0, current_stock - %s)
                        WHERE ingredient_id = %s
                    """, (float(ri["quantity_required"]) * int(rec["recommended_batch"]),
                          ri["ingredient_id"]))
                # Tambah stok dessert juga
                cursor.execute("""
                    UPDATE desserts
                    SET stock = stock + %s
                    WHERE dessert_id = %s
                """, (int(rec["recommended_batch"]), rec["dessert_id"]))
                conn.commit()

        return {"success": True, "message": f"Status rekomendasi #{rec_id} diperbarui ke '{body.new_status}'."}
    except HTTPException:
        raise
    except Exception as e:
        if conn: conn.rollback()
        raise HTTPException(status_code=500, detail=f"DB error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()

# ==========================================================
# 13. EXPERT SYSTEM: KONSULTAN MENU (Forward Chaining)
# ==========================================================

@app.get("/api/expert-system/menu/questions")
def get_menu_consultant_questions():
    """
    Mengambil urutan pertanyaan konsultasi menu sommelier beserta opsi jawaban dan pemetaan faktanya.
    """
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        cursor.execute("""
            SELECT question_id, step_order, question_code, question_text, helper_text
            FROM es_menu_questions
            ORDER BY step_order ASC
        """)
        questions = cursor.fetchall()

        cursor.execute("""
            SELECT option_id, question_id, option_label, fact_key, fact_value
            FROM es_menu_options
            ORDER BY option_id ASC
        """)
        options = cursor.fetchall()

        # Kelompokkan options ke tiap question
        opt_map = {}
        for opt in options:
            qid = opt["question_id"]
            if qid not in opt_map:
                opt_map[qid] = []
            opt_map[qid].append(opt)

        for q in questions:
            q["options"] = opt_map.get(q["question_id"], [])

        return {"success": True, "data": convert_decimals(questions)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"DB error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()


@app.post("/api/expert-system/menu/recommend")
def consult_menu(req: MenuConsultationRequest):
    """
    Mesin inferensi Forward Chaining untuk Konsultan Menu:
    Mengevaluasi fakta jawaban pengguna terhadap aturan IF-THEN di tabel es_menu_rules,
    menghitung kecocokan, dan mengembalikan rekomendasi dessert teratas yang aman.
    """
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        user_facts = req.answers or {}

        # Ambil semua aturan pakar dan detail dessertnya
        cursor.execute("""
            SELECT r.rule_id, r.rule_name, r.dessert_id, r.required_facts,
                   r.reasoning, r.confidence_score,
                   d.name AS dessert_name, d.price, d.stock, d.image
            FROM es_menu_rules r
            JOIN desserts d ON r.dessert_id = d.dessert_id
        """)
        rules = cursor.fetchall()

        evaluated_matches = []

        for r in rules:
            raw_req = r["required_facts"]
            req_facts = json.loads(raw_req) if isinstance(raw_req, str) else raw_req
            if not isinstance(req_facts, dict):
                continue

            # Forward chaining match
            total_req = len(req_facts)
            matched_count = 0
            violated = False

            for k, v in req_facts.items():
                if k in user_facts:
                    if str(user_facts[k]).strip().lower() == str(v).strip().lower():
                        matched_count += 1
                    else:
                        violated = True
                        break

            # Khusus nut allergy constraint: jika user nut_free='true' tapi rule nut_free='false'
            if user_facts.get("nut_free") == "true" and req_facts.get("nut_free") == "false":
                violated = True

            if not violated and matched_count > 0:
                match_ratio = matched_count / total_req
                final_score = round(match_ratio * float(r["confidence_score"] or 0.9), 4)
                evaluated_matches.append({
                    "rule_id": r["rule_id"],
                    "rule_name": r["rule_name"],
                    "dessert_id": r["dessert_id"],
                    "dessert_name": r["dessert_name"],
                    "price": float(r["price"]),
                    "stock": int(r["stock"]),
                    "image": r["image"] or "/images/chocolate_lava.jpg",
                    "reasoning": r["reasoning"],
                    "confidence_score": final_score,
                    "matched_facts": matched_count,
                    "total_required": total_req
                })

        # Urutkan berdasarkan confidence score dan ketersediaan stok
        evaluated_matches.sort(key=lambda x: (x["confidence_score"], x["stock"] > 0), reverse=True)

        top_recommendation = evaluated_matches[0] if evaluated_matches else None

        # Catat ke log konsultasi
        try:
            cursor.execute("""
                INSERT INTO es_consultation_logs (consultation_type, user_id, input_data, result_data)
                VALUES ('menu_recommendation', %s, %s, %s)
            """, (
                req.user_id,
                json.dumps(user_facts),
                json.dumps({
                    "top_recommendation": top_recommendation,
                    "total_matches": len(evaluated_matches)
                })
            ))
            conn.commit()
        except Exception:
            pass

        return {
            "success": True,
            "user_facts": user_facts,
            "top_recommendation": convert_decimals(top_recommendation),
            "all_matches": convert_decimals(evaluated_matches)
        }
    except Exception as e:
        if conn: conn.rollback()
        raise HTTPException(status_code=500, detail=f"DB error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()


# ==========================================================
# 14. EXPERT SYSTEM: PENGELOLA RULES MENU PEMBELI (Forward Chaining CRUD)
# ==========================================================

@app.get("/api/expert-system/menu/rules")
def get_menu_rules():
    """Mengambil seluruh rule Forward Chaining beserta informasi dessert terkait."""
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("""
            SELECT r.rule_id, r.rule_name, r.dessert_id, r.required_facts, r.reasoning, r.confidence_score,
                   d.name AS dessert_name, d.price AS dessert_price, d.stock AS dessert_stock, d.image AS dessert_image
            FROM es_menu_rules r
            JOIN desserts d ON r.dessert_id = d.dessert_id
            ORDER BY r.rule_id DESC
        """)
        rows = cursor.fetchall()
        for r in rows:
            if isinstance(r["required_facts"], str):
                try:
                    r["required_facts"] = json.loads(r["required_facts"])
                except Exception:
                    r["required_facts"] = {}
        return {"success": True, "total": len(rows), "data": convert_decimals(rows)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"DB error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()


@app.post("/api/expert-system/menu/rules")
def create_menu_rule(req: MenuRuleCreate):
    """Menambahkan rule rekomendasi menu Forward Chaining baru."""
    rule_name = req.rule_name.strip()
    reasoning = req.reasoning.strip()
    if not rule_name or not reasoning:
        raise HTTPException(status_code=400, detail="Nama rule dan alasan pakar wajib diisi.")
    if not req.required_facts:
        raise HTTPException(status_code=400, detail="Minimal satu syarat fakta harus dipilih.")
    if req.confidence_score <= 0 or req.confidence_score > 1.0:
        raise HTTPException(status_code=400, detail="Confidence score harus antara 0.01 dan 1.00.")

    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT dessert_id FROM desserts WHERE dessert_id = %s", (req.dessert_id,))
        if not cursor.fetchone():
            raise HTTPException(status_code=404, detail="Dessert tidak ditemukan.")

        cursor.execute("""
            INSERT INTO es_menu_rules (rule_name, dessert_id, required_facts, reasoning, confidence_score)
            VALUES (%s, %s, %s, %s, %s)
        """, (rule_name, req.dessert_id, json.dumps(req.required_facts), reasoning, round(req.confidence_score, 2)))
        conn.commit()
        return {"success": True, "message": f"Rule '{rule_name}' berhasil ditambahkan.", "rule_id": cursor.lastrowid}
    except HTTPException:
        raise
    except Exception as e:
        if conn: conn.rollback()
        raise HTTPException(status_code=500, detail=f"DB error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()


@app.put("/api/expert-system/menu/rules/{rule_id}")
def update_menu_rule(rule_id: int, req: MenuRuleUpdate):
    """Memperbarui rule rekomendasi menu Forward Chaining."""
    rule_name = req.rule_name.strip()
    reasoning = req.reasoning.strip()
    if not rule_name or not reasoning:
        raise HTTPException(status_code=400, detail="Nama rule dan alasan pakar wajib diisi.")
    if not req.required_facts:
        raise HTTPException(status_code=400, detail="Minimal satu syarat fakta harus dipilih.")
    if req.confidence_score <= 0 or req.confidence_score > 1.0:
        raise HTTPException(status_code=400, detail="Confidence score harus antara 0.01 dan 1.00.")

    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("""
            UPDATE es_menu_rules
            SET rule_name = %s, dessert_id = %s, required_facts = %s, reasoning = %s, confidence_score = %s
            WHERE rule_id = %s
        """, (rule_name, req.dessert_id, json.dumps(req.required_facts), reasoning, round(req.confidence_score, 2), rule_id))
        conn.commit()
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Rule tidak ditemukan.")
        return {"success": True, "message": f"Rule '{rule_name}' berhasil diperbarui."}
    except HTTPException:
        raise
    except Exception as e:
        if conn: conn.rollback()
        raise HTTPException(status_code=500, detail=f"DB error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()


@app.delete("/api/expert-system/menu/rules/{rule_id}")
def delete_menu_rule(rule_id: int):
    """Menghapus rule rekomendasi menu Forward Chaining."""
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("DELETE FROM es_menu_rules WHERE rule_id = %s", (rule_id,))
        conn.commit()
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Rule tidak ditemukan.")
        return {"success": True, "message": f"Rule #{rule_id} berhasil dihapus."}
    except HTTPException:
        raise
    except Exception as e:
        if conn: conn.rollback()
        raise HTTPException(status_code=500, detail=f"DB error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()


@app.post("/api/expert-system/menu/options")
def create_menu_option(req: MenuOptionCreate):
    """Menambahkan pilihan jawaban baru pada pertanyaan Sommelier."""
    label = req.option_label.strip()
    fact_key = req.fact_key.strip()
    fact_value = req.fact_value.strip()
    if not label or not fact_key or not fact_value:
        raise HTTPException(status_code=400, detail="Label opsi, fact_key, dan fact_value wajib diisi.")

    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT question_id FROM es_menu_questions WHERE question_id = %s", (req.question_id,))
        if not cursor.fetchone():
            raise HTTPException(status_code=404, detail="Pertanyaan tidak ditemukan.")

        cursor.execute("""
            INSERT INTO es_menu_options (question_id, option_label, fact_key, fact_value)
            VALUES (%s, %s, %s, %s)
        """, (req.question_id, label, fact_key, fact_value))
        conn.commit()
        return {"success": True, "message": "Opsi pertanyaan baru berhasil ditambahkan.", "option_id": cursor.lastrowid}
    except HTTPException:
        raise
    except Exception as e:
        if conn: conn.rollback()
        raise HTTPException(status_code=500, detail=f"DB error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()


@app.get("/api/expert-system/logs")
def get_expert_system_logs():
    """Mengambil riwayat log konsultasi menu dan diagnosis produksi."""
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("""
            SELECT log_id, consultation_type, user_id, input_data, result_data, created_at
            FROM es_consultation_logs
            ORDER BY created_at DESC
            LIMIT 50
        """)
        rows = cursor.fetchall()
        for r in rows:
            if isinstance(r["input_data"], str):
                try: r["input_data"] = json.loads(r["input_data"])
                except Exception: pass
            if isinstance(r["result_data"], str):
                try: r["result_data"] = json.loads(r["result_data"])
                except Exception: pass
        return {"success": True, "total": len(rows), "data": convert_decimals(rows)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"DB error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()


# ==========================================================
# 11. EIS (EXECUTIVE INFORMATION SYSTEM) API
# ==========================================================

@app.get("/api/eis/dashboard")
def get_eis_dashboard(period: Optional[str] = None):
    """Cockpit view KPI tingkat eksekutif (menggabungkan DB operasional & DB EIS)."""
    conn = None
    cursor = None
    eis_conn = None
    eis_cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        eis_conn = get_eis_db_connection()
        eis_cursor = eis_conn.cursor(dictionary=True)

        # 1. Tentukan periode aktif (default: periode terbaru dengan data transaksi atau bulan ini)
        if not period:
            cursor.execute("SELECT DATE_FORMAT(MAX(transaction_date), '%Y-%m') as max_period FROM transactions")
            p_row = cursor.fetchone()
            period = p_row["max_period"] if (p_row and p_row.get("max_period")) else datetime.now().strftime("%Y-%m")

        # 2. Pendapatan Hari Ini & Transaksi Hari Ini
        cursor.execute("""
            SELECT 
                COALESCE(SUM(total_amount), 0) AS today_revenue,
                COUNT(*) AS today_transactions
            FROM transactions
            WHERE DATE(transaction_date) = CURDATE() AND status = 'completed'
        """)
        today_data = cursor.fetchone() or {"today_revenue": 0, "today_transactions": 0}

        cursor.execute("""
            SELECT 
                DATE(transaction_date) AS last_active_date,
                COALESCE(SUM(total_amount), 0) AS last_active_revenue,
                COUNT(*) AS last_active_transactions
            FROM transactions
            WHERE status = 'completed'
            GROUP BY DATE(transaction_date)
            ORDER BY last_active_date DESC
            LIMIT 1
        """)
        last_active = cursor.fetchone()

        # 3. Pendapatan & Transaksi Bulan Terpilih
        cursor.execute("""
            SELECT 
                COALESCE(SUM(total_amount), 0) AS month_revenue,
                COUNT(*) AS month_transactions
            FROM transactions
            WHERE DATE_FORMAT(transaction_date, '%%Y-%%m') = %s AND status = 'completed'
        """, (period,))
        month_data = cursor.fetchone() or {"month_revenue": 0, "month_transactions": 0}

        # 4. Target Omset Bulan Terpilih (Cek di dessert_shop_eis.eis_kpi_targets dulu, fallback sales_targets)
        eis_cursor.execute("""
            SELECT target_value 
            FROM eis_kpi_targets 
            WHERE period = %s AND perspective = 'financial' AND kpi_name LIKE '%%Omset%%'
            LIMIT 1
        """, (period,))
        kpi_row = eis_cursor.fetchone()
        
        target_revenue = 0.0
        if kpi_row and kpi_row.get("target_value") is not None:
            target_revenue = float(kpi_row["target_value"])
        else:
            try:
                p_parts = period.split('-')
                p_year = int(p_parts[0])
                p_month = int(p_parts[1])
                cursor.execute("""
                    SELECT target_amount FROM sales_targets 
                    WHERE target_year = %s AND target_month = %s
                    LIMIT 1
                """, (p_year, p_month))
                st_row = cursor.fetchone()
                if st_row:
                    target_revenue = float(st_row["target_amount"])
            except Exception:
                target_revenue = 15000000.0

        if target_revenue <= 0:
            target_revenue = 15000000.0

        month_revenue = float(month_data["month_revenue"])
        achievement_pct = round((month_revenue / target_revenue) * 100, 1) if target_revenue > 0 else 0.0

        # 5. Breakdown Status Transaksi Periode Ini
        cursor.execute("""
            SELECT status, COUNT(*) AS count
            FROM transactions
            WHERE DATE_FORMAT(transaction_date, '%%Y-%%m') = %s
            GROUP BY status
        """, (period,))
        status_rows = cursor.fetchall()
        tx_status = {"completed": 0, "pending": 0, "approved": 0, "total": 0}
        for s in status_rows:
            tx_status[s["status"]] = s["count"]
            tx_status["total"] += s["count"]

        # 6. Produk Terlaris Bulan Ini
        cursor.execute("""
            SELECT 
                d.dessert_id,
                d.name,
                d.image,
                SUM(td.quantity) AS total_sold,
                SUM(td.subtotal) AS total_revenue
            FROM desserts d
            JOIN transaction_details td ON d.dessert_id = td.dessert_id
            JOIN transactions t ON td.transaction_id = t.transaction_id
            WHERE t.status = 'completed' AND DATE_FORMAT(t.transaction_date, '%%Y-%%m') = %s
            GROUP BY d.dessert_id, d.name, d.image
            ORDER BY total_sold DESC
            LIMIT 1
        """, (period,))
        top_product = cursor.fetchone()

        # 7. Estimasi Laba Kotor Bulan Ini (Berdasarkan HPP resep)
        cursor.execute("""
            SELECT 
                dr.dessert_id,
                COALESCE(SUM(dr.quantity_required * i.cost_per_unit), 0) AS hpp
            FROM dessert_recipes dr
            JOIN ingredients i ON dr.ingredient_id = i.ingredient_id
            GROUP BY dr.dessert_id
        """)
        hpp_map = {r["dessert_id"]: float(r["hpp"]) for r in cursor.fetchall()}

        cursor.execute("""
            SELECT 
                td.dessert_id,
                d.price,
                SUM(td.quantity) as qty
            FROM transaction_details td
            JOIN desserts d ON td.dessert_id = d.dessert_id
            JOIN transactions t ON td.transaction_id = t.transaction_id
            WHERE t.status = 'completed' AND DATE_FORMAT(t.transaction_date, '%%Y-%%m') = %s
            GROUP BY td.dessert_id, d.price
        """, (period,))
        sold_items = cursor.fetchall()

        total_gross_profit = 0.0
        total_cogs = 0.0
        for item in sold_items:
            did = item["dessert_id"]
            price = float(item["price"])
            qty = int(item["qty"])
            hpp = hpp_map.get(did, price * 0.45)
            gross_profit_per_unit = max(price - hpp, 0)
            total_gross_profit += gross_profit_per_unit * qty
            total_cogs += hpp * qty

        gross_margin_pct = round((total_gross_profit / month_revenue * 100), 1) if month_revenue > 0 else 0.0

        # 8. Alert Aktif (dari DB EIS)
        eis_cursor.execute("""
            SELECT 
                COUNT(*) AS total_unresolved,
                SUM(CASE WHEN severity = 'critical' THEN 1 ELSE 0 END) AS critical_count,
                SUM(CASE WHEN severity = 'warning' THEN 1 ELSE 0 END) AS warning_count
            FROM eis_exception_logs
            WHERE is_resolved = FALSE
        """)
        alert_stats = eis_cursor.fetchone() or {"total_unresolved": 0, "critical_count": 0, "warning_count": 0}

        # 9. Kehadiran Hari Ini / Terakhir
        cursor.execute("""
            SELECT COUNT(DISTINCT user_id) AS staff_present
            FROM attendances
            WHERE work_date = CURDATE() OR work_date = (SELECT MAX(work_date) FROM attendances)
        """)
        attendance_stat = cursor.fetchone() or {"staff_present": 0}

        # 10. Daftar Semua Periode yang Tersedia (gabungan DB operasional & DB EIS)
        cursor.execute("SELECT DISTINCT DATE_FORMAT(transaction_date, '%Y-%m') as period FROM transactions WHERE transaction_date IS NOT NULL")
        tx_periods = {r["period"] for r in cursor.fetchall() if r.get("period")}
        eis_cursor.execute("SELECT DISTINCT period FROM eis_kpi_targets WHERE period IS NOT NULL")
        eis_periods = {r["period"] for r in eis_cursor.fetchall() if r.get("period")}
        available_periods = sorted(tx_periods | eis_periods, reverse=True)
        if period not in available_periods:
            available_periods.insert(0, period)

        return {
            "success": True,
            "period": period,
            "available_periods": available_periods,
            "today": {
                "revenue": float(today_data["today_revenue"]),
                "transactions": int(today_data["today_transactions"]),
                "last_active": convert_decimals(last_active)
            },
            "month": {
                "revenue": month_revenue,
                "transactions": int(month_data["month_transactions"]),
                "target_revenue": target_revenue,
                "achievement_percentage": achievement_pct,
                "status_breakdown": tx_status
            },
            "profit": {
                "estimated_gross_profit": round(total_gross_profit, 2),
                "total_cogs": round(total_cogs, 2),
                "gross_margin_percentage": gross_margin_pct
            },
            "top_product": convert_decimals(top_product),
            "alerts": {
                "total_unresolved": int(alert_stats["total_unresolved"] or 0),
                "critical": int(alert_stats["critical_count"] or 0),
                "warning": int(alert_stats["warning_count"] or 0)
            },
            "hr": {
                "staff_present": int(attendance_stat["staff_present"] or 0)
            }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"DB error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()
        if eis_cursor: eis_cursor.close()
        if eis_conn and eis_conn.is_connected(): eis_conn.close()


@app.get("/api/eis/revenue-trend")
def get_eis_revenue_trend():
    """Mengambil riwayat pendapatan bulanan dan tren proyeksi."""
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        cursor.execute("""
            SELECT 
                DATE_FORMAT(transaction_date, '%Y-%m') AS period,
                COUNT(*) AS total_transactions,
                COALESCE(SUM(total_amount), 0) AS total_revenue
            FROM transactions
            WHERE status = 'completed'
            GROUP BY DATE_FORMAT(transaction_date, '%Y-%m')
            ORDER BY period ASC
        """)
        rows = cursor.fetchall()

        trend = []
        prev_rev = None
        for r in rows:
            rev = float(r["total_revenue"])
            tx_count = int(r["total_transactions"])
            growth = None
            if prev_rev is not None and prev_rev > 0:
                growth = round(((rev - prev_rev) / prev_rev) * 100, 1)
            prev_rev = rev

            parts = r["period"].split("-")
            month_num = int(parts[1])
            year_num = parts[0]
            month_names = ["", "Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"]
            month_label = f"{month_names[month_num]} {year_num}"

            trend.append({
                "period": r["period"],
                "label": month_label,
                "total_revenue": rev,
                "total_transactions": tx_count,
                "growth_percentage": growth
            })

        projected = None
        if rows:
            latest = rows[-1]
            latest_period = latest["period"]
            cursor.execute("""
                SELECT 
                    COUNT(DISTINCT DATE(transaction_date)) AS active_days,
                    COALESCE(SUM(total_amount), 0) as current_rev
                FROM transactions
                WHERE status = 'completed' AND DATE_FORMAT(transaction_date, '%%Y-%%m') = %s
            """, (latest_period,))
            p_calc = cursor.fetchone()
            if p_calc and p_calc["active_days"] and p_calc["active_days"] > 0:
                active_days = int(p_calc["active_days"])
                days_in_month = 30
                current_rev = float(p_calc["current_rev"])
                daily_avg = current_rev / active_days
                projected_end_month = daily_avg * days_in_month
                projected = {
                    "period": latest_period,
                    "active_days_sampled": active_days,
                    "daily_average": round(daily_avg, 2),
                    "projected_month_end": round(projected_end_month, 2)
                }

        return {
            "success": True,
            "data": trend,
            "projection": projected
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"DB error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()


@app.get("/api/eis/alerts")
def get_eis_alerts(include_resolved: bool = True):
    """Pusat Exception & Alert EIS: mendeteksi anomali real-time dari DB operasional dan menyimpan log ke DB EIS."""
    conn = None
    cursor = None
    eis_conn = None
    eis_cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        eis_conn = get_eis_db_connection()
        eis_cursor = eis_conn.cursor(dictionary=True)

        # 1. AUTO-DETECTION: Cek stok bahan baku kritis (< minimum_stock)
        cursor.execute("""
            SELECT name, current_stock, minimum_stock, unit 
            FROM ingredients 
            WHERE current_stock < minimum_stock
        """)
        low_ingredients = cursor.fetchall()
        for ing in low_ingredients:
            eis_cursor.execute("""
                SELECT id FROM eis_exception_logs 
                WHERE exception_type = 'low_stock' 
                  AND related_entity = %s 
                  AND is_resolved = FALSE
                LIMIT 1
            """, (ing["name"],))
            if not eis_cursor.fetchone():
                eis_cursor.execute("""
                    INSERT INTO eis_exception_logs (exception_type, severity, description, related_entity)
                    VALUES ('low_stock', 'critical', %s, %s)
                """, (f"Stok {ing['name']} ({float(ing['current_stock'])} {ing['unit']}) berada di bawah batas aman minimum ({float(ing['minimum_stock'])} {ing['unit']})", ing["name"]))

        # 2. AUTO-DETECTION: Cek stok dessert menipis (< 5)
        cursor.execute("SELECT name, stock FROM desserts WHERE stock < 5")
        low_desserts = cursor.fetchall()
        for des in low_desserts:
            eis_cursor.execute("""
                SELECT id FROM eis_exception_logs 
                WHERE exception_type = 'low_stock' 
                  AND related_entity = %s 
                  AND is_resolved = FALSE
                LIMIT 1
            """, (des["name"],))
            if not eis_cursor.fetchone():
                eis_cursor.execute("""
                    INSERT INTO eis_exception_logs (exception_type, severity, description, related_entity)
                    VALUES ('low_stock', 'critical', %s, %s)
                """, (f"Stok dessert {des['name']} kritis tersisa {des['stock']} porsi", des["name"]))

        eis_conn.commit()

        # 3. Query semua logs dari DB EIS
        query = """
            SELECT id, exception_type, severity, description, related_entity, detected_at, is_resolved, resolved_at
            FROM eis_exception_logs
        """
        if not include_resolved:
            query += " WHERE is_resolved = FALSE"
        query += " ORDER BY is_resolved ASC, detected_at DESC LIMIT 100"

        eis_cursor.execute(query)
        rows = eis_cursor.fetchall()

        summary = {
            "total": len(rows),
            "unresolved": sum(1 for r in rows if not r["is_resolved"]),
            "critical": sum(1 for r in rows if r["severity"] == "critical" and not r["is_resolved"]),
            "warning": sum(1 for r in rows if r["severity"] == "warning" and not r["is_resolved"]),
            "info": sum(1 for r in rows if r["severity"] == "info" and not r["is_resolved"])
        }

        return {
            "success": True,
            "summary": summary,
            "data": convert_decimals(rows)
        }
    except Exception as e:
        if eis_conn: eis_conn.rollback()
        raise HTTPException(status_code=500, detail=f"DB error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()
        if eis_cursor: eis_cursor.close()
        if eis_conn and eis_conn.is_connected(): eis_conn.close()


@app.put("/api/eis/alerts/{alert_id}/resolve")
def resolve_eis_alert(alert_id: int):
    """Menandai alert exception telah diselesaikan oleh eksekutif/manajer."""
    conn = None
    cursor = None
    try:
        conn = get_eis_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("""
            UPDATE eis_exception_logs 
            SET is_resolved = TRUE, resolved_at = NOW() 
            WHERE id = %s
        """, (alert_id,))
        conn.commit()
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Alert tidak ditemukan")
        return {"success": True, "message": f"Alert #{alert_id} berhasil ditandai selesai."}
    except HTTPException:
        raise
    except Exception as e:
        if conn: conn.rollback()
        raise HTTPException(status_code=500, detail=f"DB error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()


@app.post("/api/eis/alerts")
def create_manual_alert(alert: AlertCreate):
    """Membuat catatan alert / anomali eksekutif secara manual."""
    conn = None
    cursor = None
    try:
        conn = get_eis_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("""
            INSERT INTO eis_exception_logs (exception_type, severity, description, related_entity)
            VALUES (%s, %s, %s, %s)
        """, (alert.exception_type, alert.severity, alert.description, alert.related_entity))
        conn.commit()
        return {"success": True, "message": "Alert anomali berhasil dicatat."}
    except Exception as e:
        if conn: conn.rollback()
        raise HTTPException(status_code=500, detail=f"DB error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()


@app.get("/api/eis/scorecard")
def get_eis_scorecard(period: Optional[str] = None):
    """Operational Scorecard: 4 Perspektif Balanced Scorecard (Target dari DB EIS vs Aktual dari DB Operasional)."""
    conn = None
    cursor = None
    eis_conn = None
    eis_cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        eis_conn = get_eis_db_connection()
        eis_cursor = eis_conn.cursor(dictionary=True)

        if not period:
            cursor.execute("SELECT DATE_FORMAT(MAX(transaction_date), '%Y-%m') as max_period FROM transactions")
            p_row = cursor.fetchone()
            period = p_row["max_period"] if (p_row and p_row.get("max_period")) else datetime.now().strftime("%Y-%m")

        eis_cursor.execute("""
            SELECT id, period, perspective, kpi_name, target_value, unit
            FROM eis_kpi_targets
            WHERE period = %s
            ORDER BY FIELD(perspective, 'financial', 'customer', 'process', 'hr'), id ASC
        """, (period,))
        target_rows = eis_cursor.fetchall()

        if not target_rows:
            eis_cursor.execute("SELECT DISTINCT period FROM eis_kpi_targets ORDER BY period DESC LIMIT 1")
            prev_p = eis_cursor.fetchone()
            if prev_p:
                eis_cursor.execute("""
                    INSERT INTO eis_kpi_targets (period, perspective, kpi_name, target_value, unit)
                    SELECT %s, perspective, kpi_name, target_value, unit
                    FROM eis_kpi_targets WHERE period = %s
                """, (period, prev_p["period"]))
                eis_conn.commit()
                eis_cursor.execute("""
                    SELECT id, period, perspective, kpi_name, target_value, unit
                    FROM eis_kpi_targets WHERE period = %s
                    ORDER BY FIELD(perspective, 'financial', 'customer', 'process', 'hr'), id ASC
                """, (period,))
                target_rows = eis_cursor.fetchall()

        cursor.execute("""
            SELECT COALESCE(SUM(total_amount), 0) AS omset, COUNT(*) AS total_tx
            FROM transactions
            WHERE status = 'completed' AND DATE_FORMAT(transaction_date, '%%Y-%%m') = %s
        """, (period,))
        tx_fin = cursor.fetchone() or {"omset": 0, "total_tx": 0}
        actual_omset = float(tx_fin["omset"])
        actual_tx = int(tx_fin["total_tx"])

        cursor.execute("""
            SELECT 
                dr.dessert_id,
                COALESCE(SUM(dr.quantity_required * i.cost_per_unit), 0) AS hpp
            FROM dessert_recipes dr
            JOIN ingredients i ON dr.ingredient_id = i.ingredient_id
            GROUP BY dr.dessert_id
        """)
        hpp_map = {r["dessert_id"]: float(r["hpp"]) for r in cursor.fetchall()}

        cursor.execute("""
            SELECT td.dessert_id, d.price, SUM(td.quantity) as qty
            FROM transaction_details td
            JOIN desserts d ON td.dessert_id = d.dessert_id
            JOIN transactions t ON td.transaction_id = t.transaction_id
            WHERE t.status = 'completed' AND DATE_FORMAT(t.transaction_date, '%%Y-%%m') = %s
            GROUP BY td.dessert_id, d.price
        """, (period,))
        actual_gross_profit = 0.0
        for item in cursor.fetchall():
            price = float(item["price"])
            qty = int(item["qty"])
            hpp = hpp_map.get(item["dessert_id"], price * 0.45)
            actual_gross_profit += max(price - hpp, 0) * qty

        cursor.execute("""
            SELECT 
                COUNT(*) AS total_buyers,
                SUM(CASE WHEN transaction_count > 1 THEN 1 ELSE 0 END) AS repeat_buyers
            FROM users
            WHERE role = 'buyer'
        """)
        buyer_stat = cursor.fetchone() or {"total_buyers": 0, "repeat_buyers": 0}
        total_buyers = int(buyer_stat["total_buyers"] or 0)
        repeat_buyers = int(buyer_stat["repeat_buyers"] or 0)
        actual_repeat_rate = round((repeat_buyers / total_buyers * 100), 1) if total_buyers > 0 else 0.0

        cursor.execute("""
            SELECT 
                COUNT(*) as all_tx,
                SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as approved_tx
            FROM transactions
            WHERE DATE_FORMAT(transaction_date, '%%Y-%%m') = %s
        """, (period,))
        proc_stat = cursor.fetchone() or {"all_tx": 0, "approved_tx": 0}
        all_tx_cnt = int(proc_stat["all_tx"] or 0)
        approved_tx_cnt = int(proc_stat["approved_tx"] or 0)
        actual_approval_rate = round((approved_tx_cnt / all_tx_cnt * 100), 1) if all_tx_cnt > 0 else 100.0

        cursor.execute("""
            SELECT 
                COUNT(*) as total_att,
                SUM(CASE WHEN status = 'on_time' THEN 1 ELSE 0 END) as on_time_att
            FROM attendances
            WHERE DATE_FORMAT(work_date, '%Y-%m') = %s
        """, (period,))
        att_stat = cursor.fetchone() or {"total_att": 0, "on_time_att": 0}
        total_att = int(att_stat["total_att"] or 0)
        on_time_att = int(att_stat["on_time_att"] or 0)
        actual_attendance_rate = round((on_time_att / total_att * 100), 1) if total_att > 0 else 90.0

        scorecard = []
        for t in target_rows:
            target_val = float(t["target_value"])
            name_lower = t["kpi_name"].lower()
            persp = t["perspective"]

            actual_val = 0.0
            if "omset" in name_lower or (persp == "financial" and "laba" not in name_lower):
                actual_val = actual_omset
            elif "laba" in name_lower or "profit" in name_lower:
                actual_val = actual_gross_profit
            elif "total transaksi" in name_lower or (persp == "customer" and "repeat" not in name_lower):
                actual_val = float(actual_tx)
            elif "repeat" in name_lower or "pelanggan" in name_lower:
                actual_val = actual_repeat_rate
            elif "approval" in name_lower or persp == "process":
                actual_val = actual_approval_rate
            elif "kehadiran" in name_lower or "kasir" in name_lower or persp == "hr":
                actual_val = actual_attendance_rate
            else:
                actual_val = target_val * 0.85

            achievement_pct = round((actual_val / target_val * 100), 1) if target_val > 0 else 0.0
            
            if achievement_pct >= 90.0:
                status_code = "achieved"
                status_badge = "✅ Tercapai"
                status_color = "text-green-700 bg-green-50 border-green-200"
            elif achievement_pct >= 70.0:
                status_code = "warning"
                status_badge = "⚠️ Perhatian"
                status_color = "text-amber-700 bg-amber-50 border-amber-200"
            else:
                status_code = "danger"
                status_badge = "❌ Kritis"
                status_color = "text-red-700 bg-red-50 border-red-200"

            scorecard.append({
                "id": t["id"],
                "period": t["period"],
                "perspective": t["perspective"],
                "kpi_name": t["kpi_name"],
                "target_value": target_val,
                "actual_value": round(actual_val, 2),
                "unit": t["unit"],
                "achievement_percentage": achievement_pct,
                "status_code": status_code,
                "status_badge": status_badge,
                "status_color": status_color
            })

        return {
            "success": True,
            "period": period,
            "scorecard": scorecard
        }
    except Exception as e:
        if eis_conn: eis_conn.rollback()
        raise HTTPException(status_code=500, detail=f"DB error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()
        if eis_cursor: eis_cursor.close()
        if eis_conn and eis_conn.is_connected(): eis_conn.close()


@app.post("/api/eis/kpi-targets")
def save_eis_kpi_target(kpi: KPITargetCreate):
    """Menambah atau memperbarui target KPI pada tabel eis_kpi_targets (DB EIS)."""
    conn = None
    cursor = None
    try:
        conn = get_eis_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("""
            SELECT id FROM eis_kpi_targets 
            WHERE period = %s AND perspective = %s AND kpi_name = %s
            LIMIT 1
        """, (kpi.period, kpi.perspective, kpi.kpi_name))
        existing = cursor.fetchone()
        if existing:
            cursor.execute("""
                UPDATE eis_kpi_targets 
                SET target_value = %s, unit = %s
                WHERE id = %s
            """, (kpi.target_value, kpi.unit, existing["id"]))
        else:
            cursor.execute("""
                INSERT INTO eis_kpi_targets (period, perspective, kpi_name, target_value, unit)
                VALUES (%s, %s, %s, %s, %s)
            """, (kpi.period, kpi.perspective, kpi.kpi_name, kpi.target_value, kpi.unit))
        conn.commit()
        return {"success": True, "message": "Target KPI berhasil disimpan."}
    except Exception as e:
        if conn: conn.rollback()
        raise HTTPException(status_code=500, detail=f"DB error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()


@app.get("/api/eis/profit-estimator")
def get_eis_profit_estimator(period: Optional[str] = None):
    """Profit Estimator: Evaluasi HPP berdasarkan BOM (Bill of Materials) dan keuntungan per produk dessert."""
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        if not period:
            cursor.execute("SELECT DATE_FORMAT(MAX(transaction_date), '%Y-%m') as max_period FROM transactions")
            p_row = cursor.fetchone()
            period = p_row["max_period"] if (p_row and p_row.get("max_period")) else datetime.now().strftime("%Y-%m")

        cursor.execute("""
            SELECT 
                d.dessert_id,
                d.name AS dessert_name,
                d.price,
                d.stock,
                COALESCE(SUM(dr.quantity_required * i.cost_per_unit), 0) AS hpp
            FROM desserts d
            LEFT JOIN dessert_recipes dr ON d.dessert_id = dr.dessert_id
            LEFT JOIN ingredients i ON dr.ingredient_id = i.ingredient_id
            GROUP BY d.dessert_id, d.name, d.price, d.stock
            ORDER BY d.dessert_id ASC
        """)
        dessert_costs = cursor.fetchall()

        cursor.execute("""
            SELECT 
                td.dessert_id,
                COALESCE(SUM(td.quantity), 0) AS units_sold,
                COALESCE(SUM(td.subtotal), 0) AS revenue_sold
            FROM transaction_details td
            JOIN transactions t ON td.transaction_id = t.transaction_id
            WHERE t.status = 'completed' AND DATE_FORMAT(t.transaction_date, '%%Y-%%m') = %s
            GROUP BY td.dessert_id
        """, (period,))
        sales_map = {r["dessert_id"]: r for r in cursor.fetchall()}

        products = []
        summary_total_revenue = 0.0
        summary_total_cogs = 0.0
        summary_total_profit = 0.0
        summary_total_units = 0

        for d in dessert_costs:
            did = d["dessert_id"]
            price = float(d["price"])
            raw_hpp = float(d["hpp"])
            hpp = raw_hpp if raw_hpp > 0 else round(price * 0.45, 2)
            margin_unit = max(price - hpp, 0.0)
            margin_pct = round((margin_unit / price * 100), 1) if price > 0 else 0.0

            sales_info = sales_map.get(did, {"units_sold": 0, "revenue_sold": 0.0})
            units_sold = int(sales_info["units_sold"])
            revenue_sold = float(sales_info["revenue_sold"])
            if revenue_sold == 0 and units_sold > 0:
                revenue_sold = units_sold * price

            cogs_total = units_sold * hpp
            profit_total = units_sold * margin_unit

            summary_total_revenue += revenue_sold
            summary_total_cogs += cogs_total
            summary_total_profit += profit_total
            summary_total_units += units_sold

            is_high_margin = margin_pct >= 50.0
            is_high_volume = units_sold >= 2
            if is_high_margin and is_high_volume:
                bcg_category = "Star ⭐"
                bcg_class = "text-amber-800 bg-amber-100 border-amber-300"
            elif not is_high_margin and is_high_volume:
                bcg_category = "Cash Cow 🐄"
                bcg_class = "text-blue-800 bg-blue-100 border-blue-300"
            elif is_high_margin and not is_high_volume:
                bcg_category = "Opportunity 💡"
                bcg_class = "text-purple-800 bg-purple-100 border-purple-300"
            else:
                bcg_category = "Underperformer ⚠️"
                bcg_class = "text-gray-700 bg-gray-100 border-gray-300"

            products.append({
                "dessert_id": did,
                "name": d["dessert_name"],
                "price": price,
                "hpp": round(hpp, 2),
                "margin_unit": round(margin_unit, 2),
                "margin_percentage": margin_pct,
                "stock": d["stock"],
                "units_sold": units_sold,
                "revenue_sold": round(revenue_sold, 2),
                "cogs_total": round(cogs_total, 2),
                "profit_total": round(profit_total, 2),
                "bcg_category": bcg_category,
                "bcg_class": bcg_class
            })

        overall_margin_pct = round((summary_total_profit / summary_total_revenue * 100), 1) if summary_total_revenue > 0 else 0.0

        return {
            "success": True,
            "period": period,
            "summary": {
                "total_units_sold": summary_total_units,
                "total_revenue": round(summary_total_revenue, 2),
                "total_cogs": round(summary_total_cogs, 2),
                "total_gross_profit": round(summary_total_profit, 2),
                "overall_margin_percentage": overall_margin_pct
            },
            "products": products
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"DB error: {str(e)}")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()


if __name__ == '__main__':
    uvicorn.run('main:app', host='127.0.0.1', port=8000, reload=True)
