import io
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
        endpoint: str = "127.0.0.1:9000",
        access_key: str = "minioadmin",
        secret_key: str = "minioadmin",
        bucket_name: str = "customcakeai-media",
        secure: bool = False
    ):
        self.endpoint = endpoint
        self.bucket_name = bucket_name
        self.client = Minio(
            endpoint=endpoint,
            access_key=access_key,
            secret_key=secret_key,
            secure=secure
        )
        self._ensure_bucket()

    def _ensure_bucket(self):
        try:
            if not self.client.bucket_exists(self.bucket_name):
                self.client.make_bucket(self.bucket_name)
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
        return f"http://{self.endpoint}/{self.bucket_name}/{object_name}"
