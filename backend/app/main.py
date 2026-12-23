import logging
import os
import time
import uuid
from typing import List, Optional

from fastapi import FastAPI, Depends, HTTPException, Query, Request, status, File, Form, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy import text
from sqlalchemy.orm import Session, joinedload

from . import models, schemas, auth
from .database import engine, Base
from .dependencies import get_db, get_current_user, get_current_superuser
from .rate_limit import rate_limit
from .storage import get_storage

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("instafeed.api")

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STATIC_DIR = os.path.join(BASE_DIR, "static")
UPLOAD_DIR = os.path.join(STATIC_DIR, "uploads")
ALLOWED_TYPES = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
}
MAX_UPLOAD_BYTES = 10 * 1024 * 1024  # 10 MB
os.makedirs(UPLOAD_DIR, exist_ok=True)
storage = get_storage(BASE_DIR, UPLOAD_DIR)

Base.metadata.create_all(bind=engine)

app = FastAPI(title="InstaFeed API", version="2.1.0")


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    logger.exception("Unhandled error on %s %s", request.method, request.url.path)
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error. Please try again later."},
    )


@app.middleware("http")
async def log_requests_and_security_headers(request: Request, call_next):
    start = time.perf_counter()
    response = await call_next(request)
    elapsed_ms = round((time.perf_counter() - start) * 1000, 1)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
    if request.url.path != "/health":
        logger.info("%s %s -> %s (%.1fms)", request.method, request.url.path, response.status_code, elapsed_ms)
    return response

raw_origins = os.getenv("FRONTEND_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000,http://127.0.0.1:3000")
allowed_origins = [o.strip() for o in raw_origins.split(",") if o.strip()]
for default_origin in ["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:5174", "http://127.0.0.1:5174"]:
    if default_origin not in allowed_origins:
        allowed_origins.append(default_origin)

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")


@app.get("/")
def root():
    return {"status": "ok", "service": "InstaFeed API", "version": "2.1.0"}


@app.get("/health")
def health_check(db: Session = Depends(get_db)):
    try:
        db.execute(text("SELECT 1"))
        db_ok = True
    except Exception:
        db_ok = False
    return {
        "status": "healthy" if db_ok else "degraded",
        "database": "connected" if db_ok else "disconnected",
        "dialect": engine.dialect.name,
        "uploads_dir_exists": os.path.isdir(UPLOAD_DIR),
    }


def _get_or_create_settings(db: Session) -> models.PlatformSettings:
    settings = db.query(models.PlatformSettings).first()
    if not settings:
        settings = models.PlatformSettings()
        db.add(settings)
        db.commit()
        db.refresh(settings)
    return settings


@app.get("/settings/public", response_model=schemas.PlatformSettingsOut)
def get_public_settings(db: Session = Depends(get_db)):
    return _get_or_create_settings(db)


# =========================================================
# AUTH
# =========================================================

@app.post(
    "/auth/register",
    response_model=schemas.UserOut,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(rate_limit("register", max_requests=10, window_seconds=60))],
)
def register(user_in: schemas.UserCreate, db: Session = Depends(get_db)):
    settings = _get_or_create_settings(db)
    if not settings.allow_registration:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="New user registration is currently disabled by administrator.",
        )
    normalized_username = user_in.username.strip()
    normalized_email = user_in.email.strip().lower()
    if db.query(models.User).filter(models.User.username == normalized_username).first():
        raise HTTPException(status_code=400, detail="Username already taken")
    if db.query(models.User).filter(models.User.email == normalized_email).first():
        raise HTTPException(status_code=400, detail="Email already registered")

    user = models.User(
        username=normalized_username,
        email=normalized_email,
        phone=user_in.phone.strip() if user_in.phone else None,
        hashed_password=auth.hash_password(user_in.password),
        is_superuser=False,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@app.post(
    "/auth/login",
    response_model=schemas.Token,
    dependencies=[Depends(rate_limit("login", max_requests=20, window_seconds=60))],
)
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.username == form_data.username).first()
    if not user or not auth.verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token = auth.create_access_token(data={"sub": user.username})
    return schemas.Token(
        access_token=access_token,
        is_superuser=user.is_superuser,
        username=user.username,
        can_upload=bool(user.can_upload or user.is_superuser),
        upload_permission_status=user.upload_permission_status or ("approved" if user.is_superuser else "none"),
    )


@app.get("/auth/me", response_model=schemas.UserOut)
def get_current_user_profile(current_user: models.User = Depends(get_current_user)):
    return current_user


@app.post("/auth/request-upload-permission", response_model=schemas.PermissionResponse)
def request_upload_permission(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    if current_user.is_superuser or current_user.can_upload:
        return schemas.PermissionResponse(
            status="approved",
            message="You already have permission from admin to upload.",
            can_upload=True,
            upload_permission_status="approved",
        )
    current_user.upload_permission_status = "pending"
    db.commit()
    return schemas.PermissionResponse(
        status="pending",
        message="Upload permission request submitted! Please wait for admin approval.",
        can_upload=False,
        upload_permission_status="pending",
    )


@app.get("/auth/users/public")
def public_users(db: Session = Depends(get_db)):
    users = db.query(models.User).order_by(models.User.id.asc()).all()
    return [
        {
            "id": u.id,
            "username": u.username,
            "is_superuser": u.is_superuser,
            "can_upload": bool(u.can_upload or u.is_superuser),
            "upload_permission_status": u.upload_permission_status,
        }
        for u in users
    ]



# =========================================================
# POSTS
# =========================================================

def _with_relations(db: Session):
    return db.query(models.Post).options(
        joinedload(models.Post.owner),
        joinedload(models.Post.comments).joinedload(models.Comment.author),
        joinedload(models.Post.likes),
    )


def _attach_like_info(post: models.Post, current_user_id: int) -> models.Post:
    post.like_count = len(post.likes)
    post.liked_by_me = any(like.user_id == current_user_id for like in post.likes)
    return post


def _serialize_posts(posts, current_user_id: int):
    return [_attach_like_info(p, current_user_id) for p in posts]


def _save_image(image: UploadFile, max_upload_mb: int = 10) -> str:
    ext = ALLOWED_TYPES.get(image.content_type)
    if not ext:
        raise HTTPException(status_code=400, detail="Only JPEG, PNG, or WEBP images are allowed")
    max_bytes = max_upload_mb * 1024 * 1024
    data = image.file.read(max_bytes + 1)
    if not data:
        raise HTTPException(status_code=400, detail="Uploaded image file is empty")
    if len(data) > max_bytes:
        raise HTTPException(status_code=413, detail=f"Image size exceeds the {max_upload_mb} MB limit")
    return storage.save_image(data, ext)


def _delete_upload_file(image_path: str) -> None:
    storage.delete_image(image_path)


@app.post(
    "/posts",
    response_model=schemas.PostOut,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(rate_limit("create_post", max_requests=20, window_seconds=60))],
)
def create_post(
    caption: str = Form("", max_length=2200),
    image: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    if not current_user.is_superuser and not current_user.can_upload:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Permission required from administrator. You must request and receive permission from the admin before you can upload to the platform.",
        )
    settings = _get_or_create_settings(db)
    image_path = _save_image(image, max_upload_mb=settings.max_upload_mb)
    auto_approved = bool(
        current_user.is_superuser
        or not settings.require_moderation
        or (settings.auto_approve_verified and current_user.can_upload)
    )
    post = models.Post(
        caption=caption or None,
        image_path=image_path,
        owner_id=current_user.id,
        is_approved=auto_approved,
    )
    db.add(post)
    db.commit()
    post = _with_relations(db).filter(models.Post.id == post.id).first()
    return _attach_like_info(post, current_user.id)


@app.get("/posts/feed", response_model=List[schemas.PostOut])
def feed_posts(
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """
    Unified Instagram Feed:
    - Approved posts from all creators (visible to everyone).
    - Current creator's own pending posts (so they can track approval status).
    - If superuser, returns all posts so admin can moderate inline.
    """
    if current_user.is_superuser:
        posts = (
            _with_relations(db)
            .order_by(models.Post.created_at.desc())
            .offset(offset)
            .limit(limit)
            .all()
        )
    else:
        posts = (
            _with_relations(db)
            .filter(
                (models.Post.is_approved.is_(True)) | (models.Post.owner_id == current_user.id)
            )
            .order_by(models.Post.created_at.desc())
            .offset(offset)
            .limit(limit)
            .all()
        )
    return _serialize_posts(posts, current_user.id)



@app.get("/posts/mine", response_model=List[schemas.PostOut])
def my_posts(
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    posts = (
        _with_relations(db)
        .filter(models.Post.owner_id == current_user.id)
        .order_by(models.Post.created_at.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )
    return _serialize_posts(posts, current_user.id)


@app.get("/posts/others", response_model=List[schemas.PostOut])
def other_posts(
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """Approved posts from everyone else."""
    posts = (
        _with_relations(db)
        .filter(models.Post.owner_id != current_user.id, models.Post.is_approved.is_(True))
        .order_by(models.Post.created_at.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )
    return _serialize_posts(posts, current_user.id)


def _get_owned_post(db: Session, post_id: int, current_user: models.User) -> models.Post:
    post = db.query(models.Post).filter(models.Post.id == post_id).first()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    if post.owner_id != current_user.id and not current_user.is_superuser:
        raise HTTPException(status_code=403, detail="Not your post")
    return post


@app.put("/posts/{post_id}", response_model=schemas.PostOut)
def update_post(
    post_id: int,
    post_in: schemas.PostUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """Caption-only edit. Image stays as originally uploaded."""
    post = _get_owned_post(db, post_id, current_user)
    if post_in.caption is not None:
        post.caption = post_in.caption
    post.is_approved = False  # edits go back for re-approval
    db.commit()
    post = _with_relations(db).filter(models.Post.id == post.id).first()
    return _attach_like_info(post, current_user.id)


@app.delete("/posts/{post_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_post(
    post_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    post = _get_owned_post(db, post_id, current_user)
    _delete_upload_file(post.image_path)
    db.delete(post)
    db.commit()


@app.get("/admin/settings", response_model=schemas.PlatformSettingsOut)
def get_admin_settings(
    db: Session = Depends(get_db),
    _admin: models.User = Depends(get_current_superuser),
):
    return _get_or_create_settings(db)


@app.put("/admin/settings", response_model=schemas.PlatformSettingsOut)
def update_admin_settings(
    settings_in: schemas.PlatformSettingsUpdate,
    db: Session = Depends(get_db),
    _admin: models.User = Depends(get_current_superuser),
):
    settings = _get_or_create_settings(db)
    for field, value in settings_in.model_dump(exclude_unset=True).items():
        setattr(settings, field, value)
    db.commit()
    db.refresh(settings)
    return settings


def _ensure_post_accessible(post: models.Post, current_user: models.User) -> None:
    if not post.is_approved and post.owner_id != current_user.id and not current_user.is_superuser:
        raise HTTPException(status_code=403, detail="Post is not approved yet")


@app.post("/posts/{post_id}/comments", response_model=schemas.PostOut)
def add_comment(
    post_id: int,
    comment_in: schemas.CommentCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    post = db.query(models.Post).filter(models.Post.id == post_id).first()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    _ensure_post_accessible(post, current_user)
    comment = models.Comment(content=comment_in.content, post_id=post_id, author_id=current_user.id)
    db.add(comment)
    db.commit()
    post = _with_relations(db).filter(models.Post.id == post_id).first()
    return _attach_like_info(post, current_user.id)


@app.delete("/posts/{post_id}/comments/{comment_id}", response_model=schemas.PostOut)
def delete_comment(
    post_id: int,
    comment_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    comment = (
        db.query(models.Comment)
        .filter(models.Comment.id == comment_id, models.Comment.post_id == post_id)
        .first()
    )
    if not comment:
        raise HTTPException(status_code=404, detail="Comment not found")
    post = db.query(models.Post).filter(models.Post.id == post_id).first()
    if (
        comment.author_id != current_user.id
        and (not post or post.owner_id != current_user.id)
        and not current_user.is_superuser
    ):
        raise HTTPException(status_code=403, detail="Not authorized to delete this comment")
    db.delete(comment)
    db.commit()
    post = _with_relations(db).filter(models.Post.id == post_id).first()
    return _attach_like_info(post, current_user.id)


@app.post("/posts/{post_id}/like", response_model=schemas.PostOut)
def toggle_like(
    post_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """Like if not already liked; unlike if already liked — same as tapping the Instagram heart."""
    post = db.query(models.Post).filter(models.Post.id == post_id).first()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    _ensure_post_accessible(post, current_user)

    existing = (
        db.query(models.Like)
        .filter(models.Like.post_id == post_id, models.Like.user_id == current_user.id)
        .first()
    )
    if existing:
        db.delete(existing)
    else:
        db.add(models.Like(post_id=post_id, user_id=current_user.id))
    db.commit()

    post = _with_relations(db).filter(models.Post.id == post_id).first()
    return _attach_like_info(post, current_user.id)


# =========================================================
# ADMIN (superuser only)
# =========================================================

@app.get("/admin/stats", response_model=schemas.AdminStats)
def admin_stats(
    db: Session = Depends(get_db),
    _admin: models.User = Depends(get_current_superuser),
):
    total_users = db.query(models.User).count()
    total_posts = db.query(models.Post).count()
    pending_posts = db.query(models.Post).filter(models.Post.is_approved.is_(False)).count()
    approved_posts = db.query(models.Post).filter(models.Post.is_approved.is_(True)).count()
    total_comments = db.query(models.Comment).count()
    total_likes = db.query(models.Like).count()
    approval_rate = round((approved_posts / total_posts * 100), 1) if total_posts > 0 else 100.0

    return schemas.AdminStats(
        total_users=total_users,
        total_posts=total_posts,
        pending_posts=pending_posts,
        approved_posts=approved_posts,
        total_comments=total_comments,
        total_likes=total_likes,
        approval_rate=approval_rate,
    )


@app.get("/admin/users", response_model=List[schemas.AdminUserOut])
def admin_users(
    db: Session = Depends(get_db),
    _admin: models.User = Depends(get_current_superuser),
):
    users = (
        db.query(models.User)
        .options(joinedload(models.User.posts), joinedload(models.User.comments))
        .order_by(models.User.created_at.desc())
        .all()
    )
    results = []
    for u in users:
        results.append(
            schemas.AdminUserOut(
                id=u.id,
                username=u.username,
                email=u.email,
                phone=u.phone,
                is_superuser=u.is_superuser,
                can_upload=bool(u.can_upload or u.is_superuser),
                upload_permission_status=u.upload_permission_status or ("approved" if u.is_superuser else "none"),
                created_at=u.created_at,
                post_count=len(u.posts) if u.posts else 0,
                comment_count=len(u.comments) if u.comments else 0,
            )
        )
    return results


@app.get("/admin/upload-requests", response_model=List[schemas.AdminUserOut])
def get_upload_permission_requests(
    db: Session = Depends(get_db),
    _admin: models.User = Depends(get_current_superuser),
):
    users = (
        db.query(models.User)
        .options(joinedload(models.User.posts), joinedload(models.User.comments))
        .filter(models.User.upload_permission_status == "pending")
        .order_by(models.User.created_at.desc())
        .all()
    )
    return [
        schemas.AdminUserOut(
            id=u.id,
            username=u.username,
            email=u.email,
            phone=u.phone,
            is_superuser=u.is_superuser,
            can_upload=bool(u.can_upload),
            upload_permission_status=u.upload_permission_status,
            created_at=u.created_at,
            post_count=len(u.posts) if u.posts else 0,
            comment_count=len(u.comments) if u.comments else 0,
        )
        for u in users
    ]


@app.post("/admin/users/{user_id}/grant-upload", response_model=schemas.AdminUserOut)
def grant_upload_permission(
    user_id: int,
    db: Session = Depends(get_db),
    _admin: models.User = Depends(get_current_superuser),
):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user.can_upload = True
    user.upload_permission_status = "approved"
    db.commit()
    db.refresh(user)
    return schemas.AdminUserOut(
        id=user.id,
        username=user.username,
        email=user.email,
        phone=user.phone,
        is_superuser=user.is_superuser,
        can_upload=user.can_upload,
        upload_permission_status=user.upload_permission_status,
        created_at=user.created_at,
        post_count=len(user.posts) if user.posts else 0,
        comment_count=len(user.comments) if user.comments else 0,
    )


@app.post("/admin/users/{user_id}/revoke-upload", response_model=schemas.AdminUserOut)
def revoke_upload_permission(
    user_id: int,
    db: Session = Depends(get_db),
    _admin: models.User = Depends(get_current_superuser),
):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user.can_upload = False
    user.upload_permission_status = "rejected"
    db.commit()
    db.refresh(user)
    return schemas.AdminUserOut(
        id=user.id,
        username=user.username,
        email=user.email,
        phone=user.phone,
        is_superuser=user.is_superuser,
        can_upload=user.can_upload,
        upload_permission_status=user.upload_permission_status,
        created_at=user.created_at,
        post_count=len(user.posts) if user.posts else 0,
        comment_count=len(user.comments) if user.comments else 0,
    )


@app.get("/admin/posts/all", response_model=List[schemas.PostOut])
def admin_all_posts(
    status: Optional[str] = None,
    db: Session = Depends(get_db),
    admin: models.User = Depends(get_current_superuser),
):
    query = _with_relations(db)
    if status == "pending":
        query = query.filter(models.Post.is_approved.is_(False))
    elif status == "approved":
        query = query.filter(models.Post.is_approved.is_(True))
    posts = query.order_by(models.Post.created_at.desc()).all()
    return _serialize_posts(posts, admin.id)


@app.get("/admin/posts", response_model=List[schemas.PostOut])
def pending_posts(
    db: Session = Depends(get_db),
    admin: models.User = Depends(get_current_superuser),
):
    posts = (
        _with_relations(db)
        .filter(models.Post.is_approved.is_(False))
        .order_by(models.Post.created_at.desc())
        .all()
    )
    return _serialize_posts(posts, admin.id)


@app.post("/admin/posts/{post_id}/approve", response_model=schemas.PostOut)
def approve_post(
    post_id: int,
    db: Session = Depends(get_db),
    admin: models.User = Depends(get_current_superuser),
):
    post = db.query(models.Post).filter(models.Post.id == post_id).first()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    post.is_approved = True
    db.commit()
    post = _with_relations(db).filter(models.Post.id == post.id).first()
    return _attach_like_info(post, admin.id)


@app.post("/admin/posts/{post_id}/revoke", response_model=schemas.PostOut)
def revoke_post(
    post_id: int,
    db: Session = Depends(get_db),
    admin: models.User = Depends(get_current_superuser),
):
    post = db.query(models.Post).filter(models.Post.id == post_id).first()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    post.is_approved = False
    db.commit()
    post = _with_relations(db).filter(models.Post.id == post.id).first()
    return _attach_like_info(post, admin.id)


@app.delete("/admin/posts/{post_id}", status_code=status.HTTP_204_NO_CONTENT)
def admin_delete_post(
    post_id: int,
    db: Session = Depends(get_db),
    _admin: models.User = Depends(get_current_superuser),
):
    post = db.query(models.Post).filter(models.Post.id == post_id).first()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    _delete_upload_file(post.image_path)
    db.delete(post)
    db.commit()


@app.get("/admin/settings", response_model=schemas.PlatformSettingsOut)
def get_admin_settings(
    db: Session = Depends(get_db),
    _admin: models.User = Depends(get_current_superuser),
):
    return _get_or_create_settings(db)


@app.put("/admin/settings", response_model=schemas.PlatformSettingsOut)
def update_admin_settings(
    settings_in: schemas.PlatformSettingsUpdate,
    db: Session = Depends(get_db),
    _admin: models.User = Depends(get_current_superuser),
):
    settings = _get_or_create_settings(db)
    for field, value in settings_in.model_dump(exclude_unset=True).items():
        setattr(settings, field, value)
    db.commit()
    db.refresh(settings)
    return settings