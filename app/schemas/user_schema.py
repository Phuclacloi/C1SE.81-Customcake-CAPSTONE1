from typing import Optional
from pydantic import BaseModel, EmailStr, Field
from datetime import datetime
from uuid import UUID


class UserRegisterRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=150)
    email: EmailStr
    password: str = Field(..., min_length=6)
    phone: Optional[str] = None


class UserActivateRequest(BaseModel):
    email: EmailStr
    code: str = Field(..., min_length=6, max_length=6)


class UserLoginRequest(BaseModel):
    email: str = Field(..., min_length=3, description="Registered email address or phone number")
    password: str = Field(..., min_length=1, description="Account password")


class UserForgotPasswordRequest(BaseModel):
    email: EmailStr


class UserResetPasswordRequest(BaseModel):
    """Reset password using the 6-digit OTP code sent to Gmail (email-only, no SMS)."""
    email: EmailStr
    otp_code: str = Field(..., min_length=6, max_length=6, description="6-digit verification code from Gmail")
    new_password: str = Field(..., min_length=6)


class GoogleAuthRequest(BaseModel):
    """
    Google OAuth 2.0 Sign-In / Register request payload.

    Production mode: Provide id_token from Google Identity Services.
    Dev/Test mode (no GOOGLE_CLIENT_ID configured): Provide email + full_name directly.
    """
    id_token: str = Field(
        ...,
        description="Google ID Token from Google Identity Services popup / One Tap. Use 'dev-mode-token' for local testing."
    )
    email: Optional[EmailStr] = Field(
        None,
        description="[DEV MODE ONLY] Gmail address to simulate Google login when GOOGLE_CLIENT_ID is not configured."
    )
    full_name: Optional[str] = Field(
        None,
        description="[DEV MODE ONLY] Display name to use when creating account in dev mode."
    )


class UserResponse(BaseModel):
    user_id: UUID
    full_name: str
    email: str
    phone: Optional[str] = None
    role: str
    auth_provider: str = "LOCAL"
    is_active: bool = True
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class UserTokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse
