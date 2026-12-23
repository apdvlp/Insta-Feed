# app/database.py
import os
from urllib.parse import quote_plus
from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

load_dotenv()

DB_USER = os.getenv("DB_USER", "root")
DB_PASSWORD = os.getenv("DB_PASSWORD", "")
DB_HOST = os.getenv("DB_HOST", "localhost")
DB_PORT = os.getenv("DB_PORT", "3306")
DB_NAME = os.getenv("DB_NAME", "instafeed")

custom_url = os.getenv("DATABASE_URL")
engine = None

if custom_url:
    try:
        test_engine = create_engine(custom_url)
        with test_engine.connect():
            pass
        engine = test_engine
        print("[Database] Successfully connected using DATABASE_URL.")
    except Exception as e:
        print(f"[Database] Could not connect using DATABASE_URL: {e}")

if engine is None and os.getenv("USE_SQLITE", "").lower() in {"1", "true", "yes"}:
    sqlite_file = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "instafeed.db")
    print(f"[Database] Using SQLite database ({sqlite_file}).")
    engine = create_engine(
        f"sqlite:///{sqlite_file}",
        connect_args={"check_same_thread": False}
    )

if engine is None:
    mysql_url = (
        f"mysql+pymysql://{DB_USER}:{quote_plus(DB_PASSWORD)}@{DB_HOST}:{DB_PORT}/{DB_NAME}"
    )
    try:
        test_engine = create_engine(mysql_url)
        with test_engine.connect():
            pass
        engine = test_engine
        print("[Database] Successfully connected to MySQL database.")
    except Exception as e:
        print(f"[Database] Could not connect to MySQL ({e}).")
        sqlite_file = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "instafeed.db")
        print(f"[Database] Falling back to SQLite database ({sqlite_file})...")
        engine = create_engine(
            f"sqlite:///{sqlite_file}",
            connect_args={"check_same_thread": False}
        )

SessionLocal = sessionmaker(bind=engine)
Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()