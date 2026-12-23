"""
Seed database with initial demo users and posts if empty.
"""
import os
from app.database import SessionLocal, engine, Base
from app import models, auth

def seed():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        user_count = db.query(models.User).count()
        if user_count > 0:
            print("Database already contains users. Skipping seed.")
            return

        print("Seeding initial users and posts...")
        admin = models.User(
            username="admin",
            email="admin@instafeed.com",
            hashed_password=auth.hash_password("admin123"),
            is_superuser=True,
        )
        user1 = models.User(
            username="aman",
            email="aman@instafeed.com",
            phone="1234567890",
            hashed_password=auth.hash_password("aman123"),
            is_superuser=False,
        )
        user2 = models.User(
            username="sofia",
            email="sofia@instafeed.com",
            hashed_password=auth.hash_password("sofia123"),
            is_superuser=False,
        )

        db.add_all([admin, user1, user2])
        db.commit()
        db.refresh(admin)
        db.refresh(user1)
        db.refresh(user2)

        # Check for static uploads images
        uploads_dir = os.path.join(os.path.dirname(__file__), "static", "uploads")
        existing_images = []
        if os.path.isdir(uploads_dir):
            existing_images = [
                f"/static/uploads/{f}" for f in os.listdir(uploads_dir) 
                if f.lower().endswith(('.png', '.jpg', '.jpeg', '.webp'))
            ]

        if existing_images:
            post1 = models.Post(
                caption="Golden sunset views ✨ #vibes #aesthetic",
                image_path=existing_images[0],
                owner_id=user1.id,
                is_approved=True
            )
            post2 = models.Post(
                caption="Exploring new horizons 🚀 #travel #inspiration",
                image_path=existing_images[1 % len(existing_images)],
                owner_id=user2.id,
                is_approved=True
            )
            post3 = models.Post(
                caption="Awaiting admin approval! Fresh photography shot 📸",
                image_path=existing_images[2 % len(existing_images)],
                owner_id=user1.id,
                is_approved=False
            )
            db.add_all([post1, post2, post3])
            db.commit()
            db.refresh(post1)
            db.refresh(post2)

            # Add sample comments and likes
            c1 = models.Comment(content="Stunning picture! 😍", post_id=post1.id, author_id=user2.id)
            c2 = models.Comment(content="Looks amazing! Where is this?", post_id=post1.id, author_id=admin.id)
            c3 = models.Comment(content="Incredible shot 🔥", post_id=post2.id, author_id=user1.id)
            l1 = models.Like(post_id=post1.id, user_id=user2.id)
            l2 = models.Like(post_id=post2.id, user_id=user1.id)
            db.add_all([c1, c2, c3, l1, l2])
            db.commit()

        print("Database seeded successfully!")
        print("Admin user: admin / admin123 (Superuser)")
        print("Demo user: aman / aman123")
        print("Demo user: sofia / sofia123")
    finally:
        db.close()

if __name__ == "__main__":
    seed()
