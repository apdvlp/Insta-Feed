import sqlite3
import os

db_path = os.path.join(os.path.dirname(__file__), "instafeed.db")
if os.path.exists(db_path):
    conn = sqlite3.connect(db_path)
    cur = conn.cursor()
    cols = [col[1] for col in cur.execute("PRAGMA table_info(users)").fetchall()]
    print("Initial cols:", cols)
    
    if "can_upload" not in cols:
        cur.execute("ALTER TABLE users ADD COLUMN can_upload BOOLEAN DEFAULT 0")
        print("Added can_upload column")
        
    if "upload_permission_status" not in cols:
        cur.execute("ALTER TABLE users ADD COLUMN upload_permission_status VARCHAR(20) DEFAULT 'none'")
        print("Added upload_permission_status column")
        
    cur.execute("UPDATE users SET can_upload = 1, upload_permission_status = 'approved' WHERE is_superuser = 1")
    conn.commit()
    
    updated_cols = [col[1] for col in cur.execute("PRAGMA table_info(users)").fetchall()]
    print("Updated cols:", updated_cols)
    conn.close()
    print("Migration finished successfully.")
