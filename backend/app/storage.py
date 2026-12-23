import os
import uuid
from abc import ABC, abstractmethod


class StorageBackend(ABC):
    @abstractmethod
    def save_image(self, data: bytes, ext: str) -> str:
        """Persist image bytes and return its public URL or path."""

    @abstractmethod
    def delete_image(self, image_path: str) -> None:
        """Delete an image given its stored path/URL."""


class LocalDiskStorage(StorageBackend):
    def __init__(self, base_dir: str, upload_dir: str) -> None:
        self.base_dir = os.path.normpath(base_dir)
        self.upload_dir = os.path.normpath(upload_dir)
        os.makedirs(self.upload_dir, exist_ok=True)

    def save_image(self, data: bytes, ext: str) -> str:
        filename = f"{uuid.uuid4().hex}{ext}"
        filepath = os.path.join(self.upload_dir, filename)
        with open(filepath, "wb") as f:
            f.write(data)
        return f"/static/uploads/{filename}"

    def delete_image(self, image_path: str) -> None:
        if not image_path or image_path.startswith("http"):
            return
        rel_path = image_path.lstrip("/")
        filepath = os.path.normpath(os.path.join(self.base_dir, rel_path))
        if filepath.startswith(self.upload_dir) and os.path.exists(filepath):
            os.remove(filepath)


class S3ObjectStorage(StorageBackend):
    """Production S3 / Cloudflare R2 / MinIO storage backend (enabled via S3_BUCKET)."""

    def __init__(self, bucket: str, region: str, endpoint_url: str | None = None, public_base_url: str | None = None) -> None:
        import boto3  # type: ignore

        self.bucket = bucket
        self.public_base_url = public_base_url.rstrip("/") if public_base_url else f"https://{bucket}.s3.{region}.amazonaws.com"
        self.client = boto3.client("s3", region_name=region, endpoint_url=endpoint_url)

    def save_image(self, data: bytes, ext: str) -> str:
        key = f"uploads/{uuid.uuid4().hex}{ext}"
        content_type = {
            ".jpg": "image/jpeg",
            ".png": "image/png",
            ".webp": "image/webp",
        }.get(ext, "application/octet-stream")
        self.client.put_object(Bucket=self.bucket, Key=key, Body=data, ContentType=content_type)
        return f"{self.public_base_url}/{key}"

    def delete_image(self, image_path: str) -> None:
        if not image_path or "/uploads/" not in image_path:
            return
        key = "uploads/" + image_path.split("/uploads/", 1)[1]
        self.client.delete_object(Bucket=self.bucket, Key=key)


def get_storage(base_dir: str, upload_dir: str) -> StorageBackend:
    s3_bucket = os.getenv("S3_BUCKET", "").strip()
    if s3_bucket:
        return S3ObjectStorage(
            bucket=s3_bucket,
            region=os.getenv("S3_REGION", "us-east-1"),
            endpoint_url=os.getenv("S3_ENDPOINT_URL") or None,
            public_base_url=os.getenv("S3_PUBLIC_BASE_URL") or None,
        )
    return LocalDiskStorage(base_dir=base_dir, upload_dir=upload_dir)
