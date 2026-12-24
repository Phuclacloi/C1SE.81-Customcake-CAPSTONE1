import os
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import Optional

BASE_DIR = Path(__file__).resolve().parent.parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(BASE_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore"
    )

    # App
    APP_NAME: str = "CustomCakeAI-Backend"
    APP_ENV: str = "local"
    APP_DEBUG: bool = True
    APP_URL: str = "http://localhost:8000"
    APP_PORT: int = 8000
    FRONTEND_URL: str = "http://localhost:3000"

    # PostgreSQL Database
    DB_HOST: str = "127.0.0.1"
    DB_PORT: int = 5432
    DB_DATABASE: str = "customcakeai_db"
    DB_USERNAME: str = "postgres"
    DB_PASSWORD: str = "postgres"

    # MinIO S3 Object Storage
    AWS_ACCESS_KEY_ID: str = "minioadmin"
    AWS_SECRET_ACCESS_KEY: str = "minioadmin"
    AWS_BUCKET: str = "customcakeai-media"
    AWS_ENDPOINT: str = "http://127.0.0.1:9000"
    AWS_URL: str = "http://127.0.0.1:9000/customcakeai-media"

    # Dedicated AI Microservice
    AI_SERVICE_URL: str = "http://127.0.0.1:8001"
    AI_TIMEOUT_SECONDS: int = 60

    # Auth & JWT (7-day stable session lifetime)
    JWT_SECRET: str = "CHANGE_ME_SUPER_SECRET_JWT_KEY_AT_LEAST_32_CHARS"
    JWT_ALGORITHM: str = "HS256"
    JWT_TTL_MINUTES: int = 10080

    # SePay Webhook
    SEPAY_API_TOKEN: str = "CHANGE_ME_SEPAY_API_TOKEN"
    SEPAY_ACCOUNT_NUMBER: str = "YOUR_BANK_ACCOUNT_NUMBER"
    SEPAY_BANK_NAME: str = "VPBank"

    # Google OAuth
    GOOGLE_CLIENT_ID: Optional[str] = None
    GOOGLE_CLIENT_SECRET: Optional[str] = None
    GOOGLE_REDIRECT_URI: Optional[str] = None

    # Master SMTP Mail (For Trang Thach's Email Verification)
    MAIL_MAILER: str = "smtp"
    MAIL_HOST: str = "smtp.gmail.com"
    MAIL_PORT: int = 587
    MAIL_USERNAME: str = "customcakeai.atelier@gmail.com"
    MAIL_PASSWORD: str = "your_gmail_app_password_here"
    MAIL_ENCRYPTION: str = "tls"
    MAIL_FROM_ADDRESS: str = "customcakeai.atelier@gmail.com"
    MAIL_FROM_NAME: str = "CustomCakeAI Atelier"


settings = Settings()
