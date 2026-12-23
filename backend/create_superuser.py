"""
Run this from the backend/ folder (with your venv active):
    python create_superuser.py

Promotes an existing user to superuser, or creates a brand new
superuser account if the username doesn't exist yet.
"""
import getpass

from app.database import SessionLocal
from app.models import User
from app.auth import hash_password


def main():
    db = SessionLocal()
    try:
        username = input("Username: ").strip()
        user = db.query(User).filter(User.username == username).first()

        if user:
            if user.is_superuser:
                print(f"'{username}' is already a superuser.")
                return
            confirm = input(f"'{username}' exists. Promote to superuser? [y/N]: ").strip().lower()
            if confirm != "y":
                print("Cancelled.")
                return
            user.is_superuser = True
            db.commit()
            print(f"'{username}' is now a superuser.")
        else:
            email = input("Email: ").strip()
            password = getpass.getpass("Password: ")
            new_user = User(
                username=username,
                email=email,
                hashed_password=hash_password(password),
                is_superuser=True,
            )
            db.add(new_user)
            db.commit()
            print(f"Superuser '{username}' created.")
    finally:
        db.close()


if __name__ == "__main__":
    main()