from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, EmailStr, ConfigDict, Field, field_validator


# ---------- User ----------
class UserCreate(BaseModel):
    username: str = Field(..., min_length=3, max_length=30, pattern=r"^[a-zA-Z0-9_.-]+$")
    password: str = Field(..., min_length=6, max_length=72)
    email: EmailStr
    phone: Optional[str] = Field(default=None, max_length=20)

    @field_validator("username")
    @classmethod
    def strip_username(cls, v: str) -> str:
        return v.strip()


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    username: str
    email: EmailStr
    phone: Optional[str] = None
    is_superuser: bool
    can_upload: bool = False
    upload_permission_status: str = "none"


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    is_superuser: bool
    username: str
    can_upload: bool = False
    upload_permission_status: str = "none"


# ---------- Comment ----------
class CommentCreate(BaseModel):
    content: str = Field(..., min_length=1, max_length=1000)

    @field_validator("content")
    @classmethod
    def validate_content(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Comment cannot be empty")
        return cleaned


class CommentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    content: str
    created_at: datetime
    author: UserOut


# ---------- Post ----------
class PostUpdate(BaseModel):
    caption: Optional[str] = Field(default=None, max_length=2200)


class PostOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    caption: Optional[str] = None
    image_url: str
    created_at: datetime
    is_approved: bool
    owner: UserOut
    comments: List[CommentOut] = []
    like_count: int = 0
    liked_by_me: bool = False


# ---------- Admin ----------
class AdminStats(BaseModel):
    total_users: int
    total_posts: int
    pending_posts: int
    approved_posts: int
    total_comments: int
    total_likes: int
    approval_rate: float


class AdminUserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    username: str
    email: EmailStr
    phone: Optional[str] = None
    is_superuser: bool
    can_upload: bool = False
    upload_permission_status: str = "none"
    created_at: Optional[datetime] = None
    post_count: int = 0
    comment_count: int = 0


class PermissionResponse(BaseModel):
    status: str
    message: str
    can_upload: bool
    upload_permission_status: str


class PlatformSettingsOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    platform_name: str
    require_moderation: bool
    auto_approve_verified: bool
    allow_registration: bool
    maintenance_mode: bool
    max_upload_mb: int


class PlatformSettingsUpdate(BaseModel):
    platform_name: Optional[str] = Field(default=None, min_length=2, max_length=100)
    require_moderation: Optional[bool] = None
    auto_approve_verified: Optional[bool] = None
    allow_registration: Optional[bool] = None
    maintenance_mode: Optional[bool] = None
    max_upload_mb: Optional[int] = Field(default=None, ge=1, le=50)