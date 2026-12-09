import io
import json
import os
from typing import Optional
from minio import Minio


class MinioMediaService:
    """
    Manages persistence of AI-generated concept images and cake media
    in local MinIO S3 Object Storage (bucket: customcakeai-media).
    """

    def __init__(
        self,
        endpoint: Optional[str] = None,
        access_key: Optional[str] = None,
        secret_key: Optional[str] = None,
        bucket_name: Optional[str] = None,
        secure: bool = False
    ):
        self.endpoint = endpoint or os.getenv("MINIO_ENDPOINT", "127.0.0.1:9000")
        self.public_url = (os.getenv("MINIO_PUBLIC_URL") or f"http://{self.endpoint}").rstrip("/")
        self.bucket_name = bucket_name or os.getenv("MINIO_BUCKET", "customcakeai-media")
        self.client = Minio(
            endpoint=self.endpoint,
            access_key=access_key or os.getenv("MINIO_ACCESS_KEY", "minioadmin"),
            secret_key=secret_key or os.getenv("MINIO_SECRET_KEY", "minioadmin"),
            secure=secure
        )
        self._ensure_bucket()

    def _ensure_bucket(self):
        try:
            if not self.client.bucket_exists(self.bucket_name):
                self.client.make_bucket(self.bucket_name)
            policy = {
                "Version": "2012-10-17",
                "Statement": [
                    {
                        "Effect": "Allow",
                        "Principal": {"AWS": ["*"]},
                        "Action": ["s3:GetObject"],
                        "Resource": [f"arn:aws:s3:::{self.bucket_name}/*"],
                    }
                ],
            }
            self.client.set_bucket_policy(self.bucket_name, json.dumps(policy))
        except Exception as e:
            print(f"[MINIO WARNING] Could not ensure bucket: {e}")

    def upload_concept_bytes(
        self,
        image_data: bytes,
        filename: str,
        content_type: str = "image/png"
    ) -> str:
        """
        Uploads image bytes into MinIO bucket and returns public URL.
        """
        stream = io.BytesIO(image_data)
        object_name = f"concepts/{filename}"
        self.client.put_object(
            bucket_name=self.bucket_name,
            object_name=object_name,
            data=stream,
            length=len(image_data),
            content_type=content_type
        )
        return f"{self.public_url}/{self.bucket_name}/{object_name}"
