import os
import mysql.connector
from mysql.connector import Error
from dotenv import load_dotenv

# Load environment variables from .env file in backend directory
load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))

DB_HOST = os.getenv("DB_HOST", "localhost")
DB_PORT = int(os.getenv("DB_PORT", 3306))
DB_USER = os.getenv("DB_USER", "root")
DB_PASSWORD = os.getenv("DB_PASSWORD", "")
DB_NAME = os.getenv("DB_NAME", "dessert_shop")
EIS_DB_NAME = os.getenv("EIS_DB_NAME", "dessert_shop_eis")

def _connect_db(database_name: str):
    """Helper untuk membuat koneksi ke database MySQL tertentu."""
    try:
        connection = mysql.connector.connect(
            host=DB_HOST,
            port=DB_PORT,
            user=DB_USER,
            password=DB_PASSWORD,
            database=database_name,
            connection_timeout=5
        )
        if connection.is_connected():
            return connection
    except Error as e:
        print(f"[ERROR] Gagal terhubung ke MySQL ({database_name}): {e}")
        raise e

def get_db_connection():
    """Koneksi ke database operasional utama (dessert_shop)."""
    return _connect_db(DB_NAME)

def get_eis_db_connection():
    """Koneksi ke database khusus EIS (dessert_shop_eis)."""
    return _connect_db(EIS_DB_NAME)
