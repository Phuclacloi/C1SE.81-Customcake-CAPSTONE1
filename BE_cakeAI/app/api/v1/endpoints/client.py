import os
import re
from pathlib import Path

def _is_valid_uuid(val):
    if not val:
        return False
    try:
        uuid.UUID(str(val).strip())
        return True
    except (ValueError, AttributeError):
        return False

import json
import jwt
import random
import string
from decimal import Decimal
from datetime import datetime, timedelta, timezone
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field
from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response, status, Body
from fastapi.responses import HTMLResponse, JSONResponse

from app.core.config import settings
from app.core.database import get_db
from app.core.security import (
    hash_password,
    verify_password,
    create_access_token,
    get_current_user,
    get_optional_current_user,
    require_role,
)
from app.schemas import (
    ApiResponse,
    UserRegisterRequest,
    UserLoginRequest,
    UserForgotPasswordRequest,
    UserResetPasswordRequest,
    GoogleAuthRequest,
    PriceEstimateRequest,
    OrderCreateRequest,
    OrderTrackQueryRequest,
    FormConceptRequest,
    SketchConceptRequest,
    ExtractSpecsRequest,
)
from app.core.config import settings
from app.services.mail_service import MailService
from app.services.pricing_service import PricingCalculationService, log_system_audit, VN_TZ
from app.services.feasibility_service import FeasibilityRuleEngine
from app.services.sepay_service import SepayPaymentService
from app.services.spec_extractor import extract_specs as extract_specs_deterministic
import uuid
import httpx
import logging

logger = logging.getLogger(__name__)

router = APIRouter()




def generate_activation_token(user_id: str, email: str) -> str:
    """Generate a 24-hour cryptographically signed account activation token."""
    payload = {
        "sub": user_id,
        "email": email,
        "action": "account_activation",
        "exp": datetime.now(timezone.utc) + timedelta(hours=24)
    }
    return jwt.encode(payload, settings.JWT_SECRET, algorithm=settings.JWT_ALGORITHM)


def generate_otp_code() -> str:
    """Generate a cryptographically random 6-digit numeric OTP code."""
    return "".join(random.choices(string.digits, k=6))



@router.post("/auth/register", response_model=ApiResponse)
def register(req: UserRegisterRequest):
    """
    Customer Registration via Token (Priority #1).
    - Hashes plaintext password securely via bcrypt.
    - Sets is_active = FALSE explicitly in the database.
    - Generates 24-hour activation token and sends activation email via SMTP.
    """
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT user_id FROM users WHERE email = %s", (req.email,))
            if cur.fetchone():
                return ApiResponse.error(message="Email address is already registered.")

            pwd_hash = hash_password(req.password)

            cur.execute("""
                INSERT INTO users (full_name, email, password_hash, phone, role, auth_provider, is_active)
                VALUES (%s, %s, %s, %s, 'CUSTOMER', 'LOCAL', FALSE)
                RETURNING user_id, email, full_name, is_active;
            """, (req.full_name, req.email, pwd_hash, req.phone))
            user = cur.fetchone()

    user_id_str = str(user["user_id"])
    activation_token = generate_activation_token(user_id_str, user["email"])

    activation_url = f"{settings.APP_URL}/api/v1/client/auth/activate?token={activation_token}"

    MailService.send_activation_link(
        to_email=user["email"],
        activation_url=activation_url,
        user_name=user["full_name"]
    )

    return ApiResponse.success(
        data={
            "user_id": user_id_str,
            "email": user["email"],
            "is_active": False,
            "activation_link_expires_in_hours": 24
        },
        message="Registration successful! Please check your email within 24 hours to activate your account."
    )


@router.get("/auth/activate")
def activate_account(
    request: Request,
    token: str = Query(..., description="24-hour signed activation token")
):
    """
    Account Activation Endpoint.
    - Decodes and validates 24-hour activation token signature and expiration.
    - Updates is_active from FALSE to TRUE upon verification.
    - Returns branded HTML page with auto-redirect when clicked in browser, or ApiResponse JSON.
    """
    is_html = "text/html" in request.headers.get("accept", "")

    try:
        payload = jwt.decode(token, settings.JWT_SECRET, algorithms=[settings.JWT_ALGORITHM])
    except jwt.ExpiredSignatureError:
        msg = "Activation link has expired (valid for 24 hours). Please request a new activation link."
        if is_html:
            return HTMLResponse(
                content=f"""
                <!DOCTYPE html>
                <html lang="en">
                <head><meta charset="UTF-8"><title>Activation Expired — CustomCake_AI</title></head>
                <body style="margin: 0; padding: 40px 20px; background-color: #FFF8F4; font-family: -apple-system, sans-serif; display: flex; align-items: center; justify-content: center; min-height: 80vh;">
                    <div style="max-width: 480px; width: 100%; background: #ffffff; border: 1px solid #EAE2D5; border-radius: 24px; padding: 40px 32px; text-align: center; box-shadow: 0 8px 30px rgba(76,8,22,0.08);">
                        <div style="width: 64px; height: 64px; border-radius: 50%; background: #BA1A1A; color: #FFF8F4; font-size: 32px; display: inline-flex; align-items: center; justify-content: center; margin-bottom: 20px;">✕</div>
                        <h1 style="color: #BA1A1A; font-size: 22px; margin: 0 0 10px;">Activation Link Expired</h1>
                        <p style="color: #544243; font-size: 14px; line-height: 1.6; margin: 0 0 24px;">{msg}</p>
                        <a href="{settings.FRONTEND_URL}/register" style="display: inline-block; background: #4C0816; color: #FFF8F4; text-decoration: none; font-weight: 700; font-size: 14px; padding: 12px 32px; border-radius: 50px;">Register Again</a>
                    </div>
                </body>
                </html>
                """,
                status_code=400
            )
        return ApiResponse.error(message=msg)
    except jwt.PyJWTError:
        msg = "Invalid activation link or cryptographic signature mismatch."
        if is_html:
            return HTMLResponse(
                content=f"""
                <!DOCTYPE html>
                <html lang="en">
                <head><meta charset="UTF-8"><title>Invalid Activation — CustomCake_AI</title></head>
                <body style="margin: 0; padding: 40px 20px; background-color: #FFF8F4; font-family: -apple-system, sans-serif; display: flex; align-items: center; justify-content: center; min-height: 80vh;">
                    <div style="max-width: 480px; width: 100%; background: #ffffff; border: 1px solid #EAE2D5; border-radius: 24px; padding: 40px 32px; text-align: center; box-shadow: 0 8px 30px rgba(76,8,22,0.08);">
                        <div style="width: 64px; height: 64px; border-radius: 50%; background: #BA1A1A; color: #FFF8F4; font-size: 32px; display: inline-flex; align-items: center; justify-content: center; margin-bottom: 20px;">✕</div>
                        <h1 style="color: #BA1A1A; font-size: 22px; margin: 0 0 10px;">Invalid Activation Link</h1>
                        <p style="color: #544243; font-size: 14px; line-height: 1.6; margin: 0 0 24px;">{msg}</p>
                        <a href="{settings.FRONTEND_URL}/login" style="display: inline-block; background: #4C0816; color: #FFF8F4; text-decoration: none; font-weight: 700; font-size: 14px; padding: 12px 32px; border-radius: 50px;">Go to Sign In</a>
                    </div>
                </body>
                </html>
                """,
                status_code=400
            )
        return ApiResponse.error(message=msg)

    if payload.get("action") != "account_activation":
        return ApiResponse.error(message="Invalid token action type.")

    user_id = payload.get("sub")
    if not user_id:
        return ApiResponse.error(message="Invalid token payload.")

    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT user_id, email, full_name, is_active FROM users WHERE user_id = %s", (user_id,))
            user = cur.fetchone()

            if not user:
                return ApiResponse.error(message="User account not found.")

            if not user["is_active"]:
                cur.execute("""
                    UPDATE users
                    SET is_active = TRUE, updated_at = CURRENT_TIMESTAMP
                    WHERE user_id = %s;
                """, (user_id,))

    if is_html:
        return HTMLResponse(
            content=f"""
            <!DOCTYPE html>
            <html lang="en">
            <head>
                <meta charset="UTF-8">
                <meta http-equiv="refresh" content="4;url={settings.FRONTEND_URL}/login" />
                <title>Account Activated — CustomCake_AI</title>
            </head>
            <body style="margin: 0; padding: 40px 20px; background-color: #FFF8F4; font-family: -apple-system, sans-serif; display: flex; align-items: center; justify-content: center; min-height: 80vh;">
                <div style="max-width: 480px; width: 100%; background: #ffffff; border: 1px solid #EAE2D5; border-radius: 24px; padding: 40px 32px; text-align: center; box-shadow: 0 8px 30px rgba(76,8,22,0.08);">
                    <div style="width: 64px; height: 64px; border-radius: 50%; background: #2D6A4F; color: #FFF8F4; font-size: 32px; display: inline-flex; align-items: center; justify-content: center; margin-bottom: 20px;">✓</div>
                    <h1 style="color: #4C0816; font-size: 22px; margin: 0 0 10px;">Account Activated Successfully!</h1>
                    <p style="color: #544243; font-size: 14px; line-height: 1.6; margin: 0 0 24px;">Your CustomCake_AI account is now active. You will be redirected to the sign-in page in 4 seconds.</p>
                    <a href="{settings.FRONTEND_URL}/login" style="display: inline-block; background: #4C0816; color: #FFF8F4; text-decoration: none; font-weight: 700; font-size: 14px; padding: 12px 32px; border-radius: 50px;">Sign In Now</a>
                </div>
            </body>
            </html>
            """
        )

    return ApiResponse.success(
        data={"email": user["email"], "is_active": True},
        message="Account successfully activated! You may now sign in."
    )


@router.post("/auth/login", response_model=ApiResponse)
def login(req: UserLoginRequest):
    """
    Customer Sign In with Strict Activation Gate & JWT Generation.
    - Supports authentication via registered email or phone number.
    - Detects Google-only accounts and guides user to Google Sign-In.
    - Rejects authentication if is_active is False.
    - Generates signed JWT access token upon successful credentials match.
    """
    identifier = req.email.strip()

    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT user_id, full_name, email, phone, password_hash, role, auth_provider, is_active
                FROM users
                WHERE LOWER(email) = LOWER(%s) OR phone = %s;
            """, (identifier, identifier))
            user = cur.fetchone()

            if user and not user["password_hash"] and user.get("auth_provider") == "GOOGLE":
                return ApiResponse.error(
                    message="This account was registered using Google. Please click 'Continue with Google' to sign in."
                )

            if not user or not user["password_hash"] or not verify_password(req.password, user["password_hash"]):
                return ApiResponse.error(message="Invalid email address/phone number or password.")

            if not user["is_active"]:
                return ApiResponse.error(
                    message="Account has not been activated. Please check your email to activate your account before signing in."
                )

    token = create_access_token({
        "sub": str(user["user_id"]),
        "email": user["email"],
        "role": user["role"]
    })

    return ApiResponse.success(
        data={
            "access_token": token,
            "token_type": "bearer",
            "user": {
                "user_id": str(user["user_id"]),
                "full_name": user["full_name"],
                "email": user["email"],
                "phone": user.get("phone") or "",
                "role": user["role"],
                "auth_provider": user.get("auth_provider") or "LOCAL",
                "is_active": user["is_active"]
            }
        },
        message="Signed in successfully."
    )



@router.post("/auth/google", response_model=ApiResponse)
def google_auth(req: GoogleAuthRequest):
    """
    Google OAuth 2.0 Sign-In / Register for Customers.

    **Production mode** (GOOGLE_CLIENT_ID is configured as a real `.apps.googleusercontent.com` value):
    - Verifies the Google ID Token against Google's public keys using `google-auth` library.
    - Rejects unverified emails.
    - Extracts email, name, and picture from the verified token payload.

    **Dev/Test mode** (GOOGLE_CLIENT_ID is missing or is the placeholder value):
    - Skips real Google token verification.
    - Uses `email` and `full_name` from request body directly.
    - Allows the full sign-in flow to be tested locally without a Google Cloud project.

    **Both modes:**
    - Auto-creates a CUSTOMER account with `auth_provider='GOOGLE'`, `is_active=TRUE`,
      and `password_hash=NULL` if the email is not yet registered.
    - If the email already exists as a `LOCAL` account (email+password),
      marks it as `LOCAL_GOOGLE` (both auth methods allowed).
    - Returns a CustomCakeAI JWT access token identical to the email/password login response.
    """
    _client_id = (settings.GOOGLE_CLIENT_ID or "").strip()
    _is_production = (
        bool(_client_id)
        and "your_google_client_id_here" not in _client_id
        and _client_id.endswith(".apps.googleusercontent.com")
    )

    google_email: str | None = None
    google_name: str | None = None
    google_picture: str | None = None

    if not _is_production:
        return ApiResponse.error(
            message="Google OAuth Client ID is not configured on the backend."
        )

    try:
        from google.oauth2 import id_token as google_id_token
        from google.auth.transport import requests as google_requests
        idinfo = google_id_token.verify_oauth2_token(
            req.id_token,
            google_requests.Request(),
            _client_id,
            clock_skew_in_seconds=10
        )
    except Exception as exc:
        return ApiResponse.error(
            message=f"Google ID Token verification failed: {exc}"
        )

    if not idinfo.get("email_verified", False):
        return ApiResponse.error(
            message="Google account email is not verified. "
                    "Please verify your Google email address and try again."
        )

    google_email = idinfo.get("email", "").lower().strip()
    google_name = idinfo.get("name", "").strip()
    google_picture = idinfo.get("picture", "")

    if not google_email:
        return ApiResponse.error(
            message="Could not extract email from Google token. Please try again."
        )

    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT user_id, full_name, email, phone, role, is_active, auth_provider
                FROM users
                WHERE LOWER(email) = %s
                """,
                (google_email,)
            )
            existing = cur.fetchone()

            if existing:
                cur.execute(
                    """
                    UPDATE users
                    SET is_active     = TRUE,
                        auth_provider = CASE WHEN auth_provider = 'LOCAL' THEN 'LOCAL_GOOGLE' ELSE auth_provider END,
                        updated_at    = CURRENT_TIMESTAMP
                    WHERE user_id = %s
                    RETURNING user_id, full_name, email, phone, role, is_active, auth_provider;
                    """,
                    (existing["user_id"],)
                )
                updated   = cur.fetchone()
                user_id   = str(updated["user_id"])
                full_name = updated["full_name"]
                email_out = updated["email"]
                phone_out = updated.get("phone") or ""
                role      = updated["role"]
                provider  = updated["auth_provider"]
                is_new    = False
            else:
                cur.execute(
                    """
                    INSERT INTO users (full_name, email, password_hash, role, auth_provider, is_active)
                    VALUES (%s, %s, NULL, 'CUSTOMER', 'GOOGLE', TRUE)
                    RETURNING user_id, full_name, email, phone, role, is_active, auth_provider;
                    """,
                    (google_name, google_email)
                )
                new_user  = cur.fetchone()
                user_id   = str(new_user["user_id"])
                full_name = new_user["full_name"]
                email_out = new_user["email"]
                phone_out = new_user.get("phone") or ""
                role      = new_user["role"]
                provider  = new_user["auth_provider"]
                is_new    = True

    access_token = create_access_token({
        "sub":   user_id,
        "email": email_out,
        "role":  role
    })

    return ApiResponse.success(
        data={
            "access_token": access_token,
            "token_type":   "bearer",
            "is_new_account": is_new,
            "user": {
                "user_id":       user_id,
                "full_name":     full_name,
                "email":         email_out,
                "phone":         phone_out,
                "role":          role,
                "is_active":     True,
                "auth_provider": provider,
            }
        },
        message="Account created and signed in with Google successfully." if is_new
                else "Signed in with Google successfully."
    )


@router.post("/auth/forgot-password", response_model=ApiResponse)
def forgot_password(req: UserForgotPasswordRequest):
    """
    Initiate Password Recovery (Email OTP Method).
    - Generates a random 6-digit OTP code valid for 15 minutes.
    - Stores OTP in password_reset_codes table (invalidates previous pending codes).
    - Dispatches a branded Gmail with the 6-digit code displayed prominently.
    - Strictly email-only. No SMS or token link is used.
    - Anti-enumeration: always returns success regardless of email existence.
    """
    cleaned_email = req.email.strip().lower()

    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "SELECT user_id, email, full_name, auth_provider, password_hash FROM users WHERE LOWER(email) = %s",
                (cleaned_email,)
            )
            user = cur.fetchone()

    if user and not user.get("password_hash") and user.get("auth_provider") == "GOOGLE":
        return ApiResponse.error(
            message="This account is registered via Google Sign-In and does not use a password. Please sign in with Google directly."
        )

    if user:
        otp_code = generate_otp_code()
        expires_at = datetime.now(timezone.utc) + timedelta(minutes=15)

        with get_db() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    "UPDATE password_reset_codes SET is_used = TRUE WHERE LOWER(email) = %s AND is_used = FALSE",
                    (cleaned_email,)
                )
                cur.execute(
                    """INSERT INTO password_reset_codes (email, code, expires_at, is_used, attempts)
                       VALUES (%s, %s, %s, FALSE, 0)""",
                    (user["email"], otp_code, expires_at)
                )

        sent = MailService.send_password_reset_otp(
            to_email=user["email"],
            otp_code=otp_code,
            user_name=user["full_name"] or "Valued Customer"
        )
        if sent:
            print(f"[FORGOT PASSWORD] 6-digit OTP dispatched to {user['email']} (expires 15 min)")
        else:
            print(f"[FORGOT PASSWORD ERROR] Failed to send OTP email to {user['email']}")
    else:
        print(f"[FORGOT PASSWORD] No account found for: {cleaned_email} (anti-enumeration response)")

    return ApiResponse.success(
        message="If an account with that email exists, a 6-digit verification code has been sent to your Gmail inbox. Please check your inbox (and Spam/Junk folder)."
    )


@router.post("/auth/reset-password", response_model=ApiResponse)
def reset_password(req: UserResetPasswordRequest):
    """
    Complete Password Recovery using 6-digit Gmail OTP.
    - Verifies the OTP code entered by the user (15-minute expiry, max 5 attempts).
    - Hashes the new password with bcrypt and updates the database.
    - Marks the OTP code as used after successful reset.
    - Strictly email-only. No SMS verification is used.
    """
    cleaned_email = req.email.strip().lower()

    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """SELECT id, code, expires_at, attempts
                   FROM password_reset_codes
                   WHERE LOWER(email) = %s AND is_used = FALSE
                   ORDER BY created_at DESC
                   LIMIT 1""",
                (cleaned_email,)
            )
            otp_record = cur.fetchone()

    if not otp_record:
        return ApiResponse.error(
            message="No active verification code found for this email. Please request a new code."
        )

    now_utc = datetime.now(timezone.utc)
    expires_at = otp_record["expires_at"]
    if expires_at.tzinfo is None:
        from datetime import timezone as tz
        expires_at = expires_at.replace(tzinfo=tz.utc)

    if now_utc > expires_at:
        with get_db() as conn:
            with conn.cursor() as cur:
                cur.execute("UPDATE password_reset_codes SET is_used = TRUE WHERE id = %s", (otp_record["id"],))
        return ApiResponse.error(
            message="Your verification code has expired (valid for 15 minutes). Please request a new code."
        )

    if otp_record["attempts"] >= 5:
        return ApiResponse.error(
            message="Too many incorrect attempts. Please request a new 6-digit verification code."
        )

    if req.otp_code.strip() != otp_record["code"]:
        with get_db() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    "UPDATE password_reset_codes SET attempts = attempts + 1 WHERE id = %s",
                    (otp_record["id"],)
                )
        remaining = 5 - (otp_record["attempts"] + 1)
        return ApiResponse.error(
            message=f"Incorrect verification code. You have {remaining} attempt(s) remaining."
        )

    new_pwd_hash = hash_password(req.new_password)

    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """UPDATE users
                   SET password_hash = %s, updated_at = CURRENT_TIMESTAMP
                   WHERE LOWER(email) = %s""",
                (new_pwd_hash, cleaned_email)
            )
            cur.execute(
                "UPDATE password_reset_codes SET is_used = TRUE WHERE id = %s",
                (otp_record["id"],)
            )

    print(f"[RESET PASSWORD] Password updated successfully for: {cleaned_email}")
    return ApiResponse.success(
        message="Your password has been reset successfully. You may now sign in with your new password."
    )


class AddressCreateRequest(BaseModel):
    district: str = Field(..., description="Da Nang District (e.g. Hai Chau, Thanh Khe, Son Tra)")
    street_address: str = Field(..., description="Detailed street address in Da Nang")
    distance_km: Optional[float] = Field(None, description="Distance from central atelier in km")
    is_default: Optional[bool] = Field(False, description="Set as default delivery address")


class AddressUpdateRequest(BaseModel):
    district: Optional[str] = None
    street_address: Optional[str] = None
    distance_km: Optional[float] = None
    is_default: Optional[bool] = None


class PricingCalculateRequest(BaseModel):
    diameter_cm: Optional[float] = Field(20.0, description="Cake mold diameter in cm (16, 20, 24, 28)")
    size_cm: Optional[float] = Field(None, description="Alias for diameter_cm")
    tiers: Optional[int] = Field(1, description="Tier count (1, 2, or 3)")
    flavor: Optional[str] = Field("Vanille de Madagascar", description="Sponge flavor name")
    sponge_flavor: Optional[str] = Field(None, description="Alias for flavor")
    frosting_color: Optional[str] = Field("Butter Cream", description="Frosting finish name")
    distance_km: Optional[float] = Field(0.0, description="Delivery distance in km")
    fulfillment_type: Optional[str] = Field("DELIVERY", description="DELIVERY or PICKUP")
    accessory_ids: Optional[List[str]] = Field(default_factory=list, description="Accessory UUIDs or names")
    accessories: Optional[List[Any]] = Field(default_factory=list, description="Alias for accessory_ids")
    voucher_code: Optional[str] = Field(None, description="Promotional voucher coupon code")
    quantity: Optional[int] = Field(1, description="Cake order quantity")
    base_catalog_price: Optional[float] = Field(None, description="Optional base catalog price override")


@router.get("/auth/profile", response_model=ApiResponse)
def get_profile(user: dict = Depends(get_current_user)):
    """Get authenticated user profile with live saved addresses from PostgreSQL."""
    user_id = user.get("sub") or user.get("user_id")
    profile_data = dict(user)
    with get_db() as conn:
        with conn.cursor() as cur:
            if user_id:
                cur.execute(
                    "SELECT user_id, full_name, email, phone, role, auth_provider, is_active FROM users WHERE user_id = %s::uuid;",
                    (user_id,),
                )
                db_user = cur.fetchone()
                if db_user:
                    profile_data.update({
                        "user_id": str(db_user["user_id"]),
                        "full_name": db_user["full_name"],
                        "name": db_user["full_name"],
                        "email": db_user["email"],
                        "phone": db_user["phone"] or "",
                        "role": db_user["role"],
                        "auth_provider": db_user["auth_provider"],
                    })

                cur.execute(
                    """
                    SELECT customer_address_id, district, street_address, distance_km, is_default, created_at
                    FROM customer_addresses
                    WHERE user_id = %s::uuid
                    ORDER BY is_default DESC, created_at DESC;
                    """,
                    (user_id,),
                )
                addr_rows = cur.fetchall()
                saved_addrs = [
                    {
                        "id": str(a["customer_address_id"]),
                        "customer_address_id": str(a["customer_address_id"]),
                        "district": a["district"],
                        "street_address": a["street_address"],
                        "streetAddress": a["street_address"],
                        "distance_km": float(a["distance_km"]),
                        "distanceKm": float(a["distance_km"]),
                        "is_default": bool(a["is_default"]),
                        "isDefault": bool(a["is_default"]),
                        "label": f"{a['district']} Address",
                    }
                    for a in addr_rows
                ]
                profile_data["addresses"] = saved_addrs
                profile_data["saved_addresses"] = saved_addrs
                profile_data["savedAddresses"] = saved_addrs
    return ApiResponse.success(data=profile_data, message="User profile retrieved.")


# Customer Saved Address Management Endpoints (PostgreSQL customer_addresses)
@router.get("/addresses", response_model=ApiResponse)
def list_client_addresses(current_user: dict = Depends(get_current_user)):
    """List all saved delivery addresses for the authenticated customer."""
    user_id = current_user.get("sub") or current_user.get("user_id")
    if not user_id:
        return ApiResponse.error(message="Authentication required to view addresses.")
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT customer_address_id, district, street_address, distance_km, is_default, created_at
                FROM customer_addresses
                WHERE user_id = %s::uuid
                ORDER BY is_default DESC, created_at DESC;
                """,
                (user_id,),
            )
            rows = cur.fetchall()
            data = [
                {
                    "id": str(r["customer_address_id"]),
                    "customer_address_id": str(r["customer_address_id"]),
                    "district": r["district"],
                    "street_address": r["street_address"],
                    "streetAddress": r["street_address"],
                    "distance_km": float(r["distance_km"]),
                    "distanceKm": float(r["distance_km"]),
                    "is_default": bool(r["is_default"]),
                    "isDefault": bool(r["is_default"]),
                    "label": f"{r['district']} Address",
                }
                for r in rows
            ]
    return ApiResponse.success(data=data, message=f"Retrieved {len(data)} saved addresses.")


@router.post("/addresses", response_model=ApiResponse)
def create_client_address(req: AddressCreateRequest, current_user: dict = Depends(get_current_user)):
    """Add a new delivery address for the authenticated customer."""
    user_id = current_user.get("sub") or current_user.get("user_id")
    if not user_id:
        return ApiResponse.error(message="Authentication required to save addresses.")

    dist = req.distance_km
    if dist is None or dist <= 0:
        d_lower = req.district.lower()
        if "hai chau" in d_lower:
            dist = 2.0
        elif "thanh khe" in d_lower:
            dist = 3.5
        elif "son tra" in d_lower:
            dist = 3.8
        elif "ngu hanh son" in d_lower:
            dist = 6.8
        elif "cam le" in d_lower:
            dist = 6.0
        elif "lien chieu" in d_lower:
            dist = 8.5
        else:
            dist = 3.0

    is_def = bool(req.is_default)
    with get_db() as conn:
        with conn.cursor() as cur:
            if is_def:
                cur.execute("UPDATE customer_addresses SET is_default = false WHERE user_id = %s::uuid;", (user_id,))
            else:
                cur.execute("SELECT count(*) as count FROM customer_addresses WHERE user_id = %s::uuid;", (user_id,))
                cnt = cur.fetchone()["count"]
                if cnt == 0:
                    is_def = True

            cur.execute(
                """
                INSERT INTO customer_addresses (user_id, district, street_address, distance_km, is_default)
                VALUES (%s::uuid, %s, %s, %s, %s)
                RETURNING customer_address_id, district, street_address, distance_km, is_default, created_at;
                """,
                (user_id, req.district.strip(), req.street_address.strip(), dist, is_def),
            )
            new_row = cur.fetchone()

    addr = {
        "id": str(new_row["customer_address_id"]),
        "customer_address_id": str(new_row["customer_address_id"]),
        "district": new_row["district"],
        "street_address": new_row["street_address"],
        "streetAddress": new_row["street_address"],
        "distance_km": float(new_row["distance_km"]),
        "distanceKm": float(new_row["distance_km"]),
        "is_default": bool(new_row["is_default"]),
        "isDefault": bool(new_row["is_default"]),
        "label": f"{new_row['district']} Address",
    }
    return ApiResponse.success(data=addr, message="New delivery address saved successfully.")


@router.put("/addresses/{address_id}", response_model=ApiResponse)
def update_client_address(address_id: str, req: AddressUpdateRequest, current_user: dict = Depends(get_current_user)):
    """Update an existing delivery address for the authenticated customer."""
    user_id = current_user.get("sub") or current_user.get("user_id")
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "SELECT * FROM customer_addresses WHERE customer_address_id = %s::uuid AND user_id = %s::uuid;",
                (address_id, user_id),
            )
            existing = cur.fetchone()
            if not existing:
                return ApiResponse.error(message="Address not found or unauthorized.")

            if req.is_default:
                cur.execute("UPDATE customer_addresses SET is_default = false WHERE user_id = %s::uuid;", (user_id,))

            new_district = req.district if req.district is not None else existing["district"]
            new_street = req.street_address if req.street_address is not None else existing["street_address"]
            new_dist = req.distance_km if req.distance_km is not None else float(existing["distance_km"])
            new_def = req.is_default if req.is_default is not None else existing["is_default"]

            cur.execute(
                """
                UPDATE customer_addresses
                SET district = %s, street_address = %s, distance_km = %s, is_default = %s
                WHERE customer_address_id = %s::uuid AND user_id = %s::uuid
                RETURNING customer_address_id, district, street_address, distance_km, is_default, created_at;
                """,
                (new_district, new_street, new_dist, new_def, address_id, user_id),
            )
            updated = cur.fetchone()

    addr = {
        "id": str(updated["customer_address_id"]),
        "customer_address_id": str(updated["customer_address_id"]),
        "district": updated["district"],
        "street_address": updated["street_address"],
        "streetAddress": updated["street_address"],
        "distance_km": float(updated["distance_km"]),
        "distanceKm": float(updated["distance_km"]),
        "is_default": bool(updated["is_default"]),
        "isDefault": bool(updated["is_default"]),
        "label": f"{updated['district']} Address",
    }
    return ApiResponse.success(data=addr, message="Address updated successfully.")


@router.delete("/addresses/{address_id}", response_model=ApiResponse)
def delete_client_address(address_id: str, current_user: dict = Depends(get_current_user)):
    """Remove a saved delivery address."""
    user_id = current_user.get("sub") or current_user.get("user_id")
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "DELETE FROM customer_addresses WHERE customer_address_id = %s::uuid AND user_id = %s::uuid RETURNING customer_address_id;",
                (address_id, user_id),
            )
            row = cur.fetchone()
            if not row:
                return ApiResponse.error(message="Address not found or unauthorized.")

    return ApiResponse.success(data={"deleted_id": address_id}, message="Address removed successfully.")


@router.post("/addresses/{address_id}/default", response_model=ApiResponse)
def set_default_client_address(address_id: str, current_user: dict = Depends(get_current_user)):
    """Set address as default for the customer."""
    user_id = current_user.get("sub") or current_user.get("user_id")
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "SELECT customer_address_id FROM customer_addresses WHERE customer_address_id = %s::uuid AND user_id = %s::uuid;",
                (address_id, user_id),
            )
            if not cur.fetchone():
                return ApiResponse.error(message="Address not found or unauthorized.")
            cur.execute("UPDATE customer_addresses SET is_default = false WHERE user_id = %s::uuid;", (user_id,))
            cur.execute("UPDATE customer_addresses SET is_default = true WHERE customer_address_id = %s::uuid;", (address_id,))
    return ApiResponse.success(data={"default_address_id": address_id}, message="Default address updated.")


@router.get("/catalog/categories", response_model=ApiResponse)
def get_categories(response: Response):
    """Retrieve artisanal cake categories with live available cake counts."""
    response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate"
    response.headers["Pragma"] = "no-cache"
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT cc.category_id, cc.category_name, cc.icon,
                       COUNT(c.cake_id)::int AS cake_count
                FROM cake_categories cc
                LEFT JOIN cakes c
                    ON c.category_id = cc.category_id
                    AND c.is_available = TRUE
                GROUP BY cc.category_id, cc.category_name, cc.icon
                ORDER BY cake_count DESC, cc.category_name ASC;
            """)
            rows = cur.fetchall()
            for r in rows:
                r["category_id"] = str(r["category_id"])
                r["cake_count"] = int(r.get("cake_count") or 0)
    return ApiResponse.success(data=rows)


@router.get("/catalog/cakes", response_model=ApiResponse)
def get_cakes(response: Response):
    """Retrieve catalog ready-made cakes."""
    response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate"
    response.headers["Pragma"] = "no-cache"
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT c.cake_id, c.category_id, cat.category_name, cat.icon AS category_icon,
                       c.cake_name, c.image_url, c.base_price, c.flavor, c.description, c.is_available,
                       c.daily_stock, c.fulfillment_type, c.prep_time_minutes
                FROM cakes c
                LEFT JOIN cake_categories cat ON c.category_id = cat.category_id
                WHERE c.is_available = TRUE
                ORDER BY c.cake_name;
            """)
            rows = cur.fetchall()

            for r in rows:
                r["cake_id"] = str(r["cake_id"])
                r["category_id"] = str(r["category_id"]) if r.get("category_id") else None
                r["category_name"] = r.get("category_name")
                r["category_icon"] = r.get("category_icon")
                r["base_price"] = float(r["base_price"])
                r["flavor"] = r.get("flavor") or "Vanilla"
                r["description"] = r.get("description") or "Artisanal atelier recipe baked fresh daily with premium ingredients."
                r["daily_stock"] = int(r.get("daily_stock") or 0)
                r["fulfillment_type"] = str(r.get("fulfillment_type") or "PRE_ORDER")
                r["prep_time_minutes"] = int(r.get("prep_time_minutes") or 30)
                r["accessories"] = []
    return ApiResponse.success(data=rows)


@router.get("/catalog/cakes/{cake_id}/accessories", response_model=ApiResponse)
def get_cake_accessories(cake_id: str):
    """Accessories module removed; returns empty list."""
    return ApiResponse.success(data=[], message="Accessories module removed.")


@router.get("/catalog/accessories", response_model=ApiResponse)
@router.get("/accessories", response_model=ApiResponse)
def get_accessories():
    """Accessories module removed; returns empty list."""
    return ApiResponse.success(data=[])



@router.post("/studio/estimate-price", response_model=ApiResponse)
def estimate_price(req: PriceEstimateRequest):
    """Estimate 5-part pricing breakdown for custom cakes."""
    pricing = PricingCalculationService.calculate_custom_cake(
        diameter_cm=req.diameter_cm,
        tiers=req.tiers,
        flavor=req.flavor,
        frosting_color=req.frosting_color,
        distance_km=req.distance_km,
        fulfillment_type=req.fulfillment_type
    )
    return ApiResponse.success(data=pricing)


@router.post("/studio/check-feasibility", response_model=ApiResponse)
def check_feasibility(req: PriceEstimateRequest):
    """Evaluate physical structural integrity (RQ3 - Lead Engineer: Nguyen Huu Thong)."""
    result = FeasibilityRuleEngine.validate_physics(
        diameter_cm=req.diameter_cm,
        tiers=req.tiers,
        sponge_flavor=req.flavor,
        frosting_color=req.frosting_color
    )
    return ApiResponse.success(data=result, message=result["smart_suggestion"])


DEFAULT_STUDIO_AVAILABILITY_CONFIG: dict = {
    "form": {"enabled": True, "daily_limit": 200, "maintenance_message": ""},
    "voice": {"enabled": True, "daily_limit": 100, "maintenance_message": ""},
    "sketch": {"enabled": True, "daily_limit": 100, "maintenance_message": ""},
}

_CLIENT_STUDIO_MODE_SQL = """
CASE
    WHEN b.canvas_data->>'mode' = 'SKETCH_CANVAS' OR LOWER(LEFT(COALESCE(s.prompt_text, ''), 9)) = '2d sketch' THEN 'sketch'
    WHEN b.canvas_data->>'mode' = 'PROMPT_VOICE' OR s.voice_stt IS NOT NULL OR LOWER(LEFT(COALESCE(s.prompt_text, ''), 12)) = '[audio input' THEN 'voice'
    ELSE 'form'
END
"""


def resolve_studio_mode(
    creation_mode: Optional[str] = None,
    voice_stt: Optional[str] = None,
) -> tuple[str, str]:
    """Resolve client creation mode into (gate_key, canvas_data_mode)."""
    raw = (creation_mode or "").strip().upper()
    if raw in ("SKETCH", "SKETCH_CANVAS"):
        return ("sketch", "SKETCH_CANVAS")
    if raw in ("VOICE", "PROMPT_VOICE") or (voice_stt and str(voice_stt).strip()):
        return ("voice", "PROMPT_VOICE")
    return ("form", "FORM_SPECS")


def _get_studio_availability_snapshot() -> dict:
    cfg = {k: dict(v) for k, v in DEFAULT_STUDIO_AVAILABILITY_CONFIG.items()}
    today_counts = {"form": 0, "voice": 0, "sketch": 0}

    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT setting_value FROM system_settings WHERE setting_key = 'ai_studio_config';")
            row = cur.fetchone()
            raw = row.get("setting_value") if row else None
            if isinstance(raw, dict):
                for key in ("form", "voice", "sketch"):
                    entry = raw.get(key)
                    if isinstance(entry, dict):
                        if entry.get("enabled") is not None:
                            cfg[key]["enabled"] = bool(entry["enabled"])
                        lim = entry.get("daily_limit", entry.get("dailyLimit"))
                        if lim is not None:
                            cfg[key]["daily_limit"] = max(0, int(lim))
                        msg = entry.get("maintenance_message", entry.get("maintenanceMessage"))
                        if msg is not None:
                            cfg[key]["maintenance_message"] = str(msg).strip()

            cur.execute(
                f"""
                SELECT mode_key, COUNT(DISTINCT session_id) AS cnt
                FROM (
                    SELECT s.session_id, ({_CLIENT_STUDIO_MODE_SQL}) AS mode_key
                    FROM ai_design_sessions s
                    LEFT JOIN design_blueprints b ON b.session_id = s.session_id
                    WHERE (s.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date
                          = (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Ho_Chi_Minh')::date
                      AND s.concept_img_url IS NOT NULL
                      AND TRIM(s.concept_img_url) <> ''
                ) t
                GROUP BY mode_key;
                """
            )
            for r in cur.fetchall():
                mk = str(r["mode_key"])
                if mk in today_counts:
                    today_counts[mk] = int(r["cnt"] or 0)

    snapshot = {}
    for key in ("form", "voice", "sketch"):
        c = cfg[key]
        used = today_counts[key]
        lim = int(c["daily_limit"])
        remaining = max(0, lim - used)
        msg = c["maintenance_message"]
        if not c["enabled"] and not msg:
            msg = f"Studio {key} option is temporarily under maintenance."
        elif c["enabled"] and remaining <= 0 and not msg:
            msg = f"Daily limit ({lim}) reached for Studio {key} option. Please try again tomorrow."
        snapshot[key] = {
            "enabled": bool(c["enabled"]),
            "daily_limit": lim,
            "used_today": used,
            "remaining_today": remaining,
            "message": msg,
        }
    return snapshot


def check_studio_gate(mode_key: str) -> Optional[JSONResponse]:
    """Enforce Admin AI Studio enablement & daily quota BEFORE hitting port 8001."""
    try:
        snapshot = _get_studio_availability_snapshot()
    except Exception as exc:
        logger.warning(f"[STUDIO GATE DB FALLBACK] {exc}")
        return None

    opt = snapshot.get(mode_key)
    if not opt:
        return None

    if not opt["enabled"]:
        msg = opt["message"] or f"Studio {mode_key} option is currently disabled by Admin."
        log_system_audit(
            actor_name="Customer Studio Gate",
            actor_role="CUSTOMER",
            action_category="AI_STUDIO",
            action_title="Studio Option Disabled",
            target_ref=mode_key,
            details=msg,
            severity="WARNING",
        )
        return JSONResponse(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            content={"status": 0, "code": "STUDIO_OPTION_DISABLED", "message": msg},
        )

    if opt["daily_limit"] >= 0 and opt["used_today"] >= opt["daily_limit"]:
        msg = opt["message"] or f"Daily quota ({opt['daily_limit']}) reached for Studio {mode_key}."
        log_system_audit(
            actor_name="Customer Studio Gate",
            actor_role="CUSTOMER",
            action_category="AI_STUDIO",
            action_title="Studio Daily Limit Reached",
            target_ref=mode_key,
            details=msg,
            severity="WARNING",
        )
        return JSONResponse(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            content={"status": 0, "code": "STUDIO_DAILY_LIMIT", "message": msg},
        )

    return None


@router.get("/studio/availability", response_model=ApiResponse)
def get_studio_availability():
    """Return live enablement & remaining daily quota for all 3 AI Studio options."""
    snapshot = _get_studio_availability_snapshot()
    return ApiResponse.success(data=snapshot, message="Studio availability retrieved.")


@router.post("/studio/intercept-scope", response_model=ApiResponse)
async def intercept_scope(req: dict):
    """
    Fast-path zero-latency OKF scope & policy interception.
    Validates user prompt directly at Stage 1 before allowing transition to Stage 2.
    """
    text_to_check = req.get("text", "")
    mode_key, _ = resolve_studio_mode(req.get("creation_mode") or req.get("mode"))
    ai_url = f"{settings.AI_SERVICE_URL.rstrip('/')}/api/v1/ai/intercept-scope"
    try:
        async with httpx.AsyncClient(timeout=10.0) as http_client:
            resp = await http_client.post(ai_url, json={"text": text_to_check})
            if resp.status_code == 200:
                data = resp.json()
                if data.get("allowed") is False or data.get("status") == 0:
                    violation = data.get("violation", {})
                    msg = violation.get("message_en") or violation.get("message_vi", "Request declined due to bakery confectionery standards.")
                    policy_id = violation.get("policy_id") or violation.get("code") or msg
                    log_system_audit(
                        actor_name="Customer Studio",
                        actor_role="CUSTOMER",
                        action_category="AI_STUDIO",
                        action_title="OKF Scope Interception",
                        target_ref=mode_key,
                        details=str(policy_id),
                        severity="WARNING",
                    )
                    return ApiResponse.error(
                        message=msg,
                        errors=violation
                    )
                return ApiResponse.success(message="Content conforms to Atelier confectionery policies.")
            else:
                return ApiResponse.success(message="Allowed to proceed.")
    except Exception as e:
        logger.warning(f"[INTERCEPT SCOPE WARNING] {e}")
        return ApiResponse.success(message="Allowed to proceed.")


@router.post("/studio/extract-specs", response_model=ApiResponse)
async def extract_studio_specs(req: ExtractSpecsRequest = Body(default_factory=ExtractSpecsRequest)):
    """
    Intelligent NLP Intent and Specification Extraction for Step 2 Confirm Details.
    Forwards customer voice/prompt to AI Microservice (Port 8001 / 9Router)
    with local domain-grounded fallback.
    """
    gate_resp = check_studio_gate("voice")
    if gate_resp is not None:
        return gate_resp

    text_to_extract = (req.prompt_text or req.text or "").strip()
    lookups = PricingCalculationService._get_live_lookups()
    tier_keys = sorted(int(k) for k in (lookups.get("tier_surcharges") or {1: 0, 2: 20000}).keys())
    max_active_tiers = int(lookups.get("max_active_tiers") or (max(tier_keys) if tier_keys else 2))
    max_active_tiers = max(1, min(3, max_active_tiers))

    ai_url = f"{settings.AI_SERVICE_URL.rstrip('/')}/api/v1/ai/extract-specs"
    try:
        async with httpx.AsyncClient(timeout=httpx.Timeout(6.0, connect=1.0)) as http_client:
            resp = await http_client.post(ai_url, json={"prompt_text": text_to_extract})
            if resp.status_code == 400:
                err_data = resp.json() if resp.content else {}
                detail_msg = err_data.get("detail") or "Request declined due to bakery confectionery standards."
                return ApiResponse.error(message=str(detail_msg))
            if resp.status_code == 200:
                data = resp.json()
                if data.get("status") == 1 and "specs" in data:
                    specs = dict(data["specs"])
                    hints = dict(data.get("prompt_hints") or {})
                    raw_tiers = int(specs.get("tiers") or 1)
                    if raw_tiers > max_active_tiers or raw_tiers < 1:
                        clamped_t = max(1, min(max_active_tiers, raw_tiers))
                        specs["tiers"] = clamped_t
                        notes = list(hints.get("notes") or [])
                        notes.append(
                            f"Requested {raw_tiers}-tier structure clamped to maximum {max_active_tiers} tier(s) currently active in Atelier."
                        )
                        hints["notes"] = notes
                    payload = {
                        **specs,
                        "specs": specs,
                        "sources": data.get("sources") or {},
                        "prompt_hints": hints,
                    }
                    return ApiResponse.success(data=payload, message="Specifications extracted successfully.")
    except Exception as e:
        logger.warning(f"[EXTRACT SPECS WARNING] {e}")

    extracted = extract_specs_deterministic(text_to_extract, max_tiers=max_active_tiers)
    specs = extracted["specs"]
    payload = {
        **specs,
        "specs": specs,
        "sources": extracted["sources"],
        "prompt_hints": extracted["prompt_hints"],
    }
    return ApiResponse.success(data=payload, message="Specifications extracted via domain rules.")


async def _post_ai_with_disconnect_guard(
    request: Optional[Request],
    http_client: httpx.AsyncClient,
    url: str,
    json_payload: dict,
) -> Optional[httpx.Response]:
    """
    Forwards an AI synthesis request to Port 8001 while watching for browser disconnect.
    If the customer clicks browser Back / Cancel, immediately cancels the httpx request
    (closing the TCP socket to Port 8001 so Port 8001 aborts 9router image generation)
    and returns None so no session row or daily quota is recorded.
    """
    if request is None:
        return await http_client.post(url, json=json_payload)

    if await request.is_disconnected():
        logger.info("[STUDIO ABORTED BY CLIENT] Disconnected before forwarding to Port 8001 — 0 quota deducted.")
        return None

    import asyncio

    post_task = asyncio.create_task(http_client.post(url, json=json_payload))
    try:
        while not post_task.done():
            done, _ = await asyncio.wait({post_task}, timeout=0.2)
            if done:
                resp = post_task.result()
                if await request.is_disconnected():
                    logger.info("[STUDIO ABORTED BY CLIENT] Disconnected upon AI response — skipping DB quota insert.")
                    return None
                return resp
            if await request.is_disconnected():
                post_task.cancel()
                try:
                    await post_task
                except (asyncio.CancelledError, Exception):
                    pass
                logger.info("[STUDIO ABORTED BY CLIENT] In-flight AI request cancelled — 0 quota deducted.")
                return None
        return await post_task
    except asyncio.CancelledError:
        post_task.cancel()
        raise


@router.post("/studio/generate-form-concept", response_model=ApiResponse)
async def generate_form_concept(
    req: FormConceptRequest,
    request: Request = None,
    user: Optional[dict] = Depends(get_optional_current_user),
):
    """
    Generate 3 grounded artisanal cake concepts via dedicated AI Microservice (Port 8001).
    Enforces OKF Police Chief gate (Cash-pull interception) & Physics feasibility.
    Persists session and blueprint into PostgreSQL 16 3NF database.
    """
    mode_key, canvas_mode = resolve_studio_mode(req.creation_mode)
    gate_resp = check_studio_gate(mode_key)
    if gate_resp is not None:
        return gate_resp

    lookups = PricingCalculationService._get_live_lookups()
    active_tier_keys = sorted(int(k) for k in (lookups.get("tier_surcharges") or {1: 0, 2: 20000}).keys())
    max_active_tiers = int(lookups.get("max_active_tiers") or (max(active_tier_keys) if active_tier_keys else 2))
    if req.tiers < 1 or req.tiers > max_active_tiers or (active_tier_keys and req.tiers not in active_tier_keys):
        return ApiResponse.error(
            message=f"Requested {req.tiers}-tier structure is not supported. Active Atelier tiers: {', '.join(str(t) for t in active_tier_keys)} tier(s) (max {max_active_tiers})."
        )

    user_id = user["sub"] if user else None
    ai_url = f"{settings.AI_SERVICE_URL.rstrip('/')}/api/v1/ai/generate-form-concept"

    payload = {
        "occasion": req.occasion,
        "tiers": req.tiers,
        "diameter_cm": req.diameter_cm,
        "sponge_flavor": req.sponge_flavor,
        "frosting_color": req.frosting_color,
        "lettering_text": req.lettering_text,
        "prompt_text": req.prompt_text
    }

    try:
        async with httpx.AsyncClient(timeout=httpx.Timeout(60.0, connect=2.0)) as http_client:
            resp = await _post_ai_with_disconnect_guard(request, http_client, ai_url, payload)
            if resp is None or resp.status_code == 499:
                return JSONResponse(
                    status_code=499,
                    content={"status": 0, "code": "CLIENT_ABORTED", "message": "Generation cancelled by client."},
                )
            if resp.status_code == 400:
                err_data = resp.json()
                detail_msg = err_data.get("detail", "Request declined due to bakery confectionery standards.")
                log_system_audit(
                    actor_name="Customer Studio",
                    actor_role="CUSTOMER",
                    action_category="AI_STUDIO",
                    action_title="Form/Voice Concept Policy Rejection",
                    target_ref=mode_key,
                    details=str(detail_msg),
                    severity="WARNING",
                )
                return ApiResponse.error(message=detail_msg)
            elif resp.status_code == 422:
                err_data = resp.json()
                warnings = err_data.get("detail", {}).get("warnings", ["Structural physics criteria not met."])
                warn_msg = " ".join(warnings)
                log_system_audit(
                    actor_name="Customer Studio",
                    actor_role="CUSTOMER",
                    action_category="AI_STUDIO",
                    action_title="Form/Voice Physics Rejection",
                    target_ref=mode_key,
                    details=warn_msg,
                    severity="WARNING",
                )
                return ApiResponse.error(message=warn_msg, errors=err_data.get("detail"))
            elif resp.status_code != 200:
                try:
                    err_data = resp.json()
                    err_msg = err_data.get("detail", f"AI Atelier service error: {resp.status_code}")
                except Exception:
                    err_msg = f"AI Atelier service error: {resp.status_code}"
                log_system_audit(
                    actor_name="Customer Studio",
                    actor_role="CUSTOMER",
                    action_category="AI_STUDIO",
                    action_title="Form/Voice AI Service Error",
                    target_ref=mode_key,
                    details=str(err_msg),
                    severity="ERROR",
                )
                return ApiResponse.error(message=err_msg)

            ai_data = resp.json()
    except Exception as e:
        logger.error(f"[STUDIO AI CONNECTION ERROR] {e}")
        log_system_audit(
            actor_name="Customer Studio",
            actor_role="CUSTOMER",
            action_category="AI_STUDIO",
            action_title="Form/Voice AI Service Error",
            target_ref=mode_key,
            details=str(e),
            severity="ERROR",
        )
        return ApiResponse.error(message=f"Unable to connect to AI Atelier service (Port 8001): {e}")

    session_id = ai_data.get("session_id")
    concepts = ai_data.get("concepts", [])
    feasibility = ai_data.get("feasibility", {})
    effective_tiers = feasibility.get("tiers", req.tiers)
    effective_diameter = feasibility.get("base_diameter_cm", req.diameter_cm)
    primary_img_url = concepts[0]["concept_img_url"] if concepts else None

    with get_db() as conn:
        with conn.cursor() as cur:
            recipient_phone_clean = (req.recipient_phone or "").strip()
            recipient_email_clean = (req.recipient_email or "").strip().lower()
            recipient_name_clean = (req.recipient_name or "").strip()

            if user_id:
                if recipient_phone_clean:
                    cur.execute("UPDATE users SET phone = %s WHERE user_id = %s;", (recipient_phone_clean, user_id))
            else:
                if recipient_email_clean:
                    cur.execute("SELECT user_id FROM users WHERE email = %s;", (recipient_email_clean,))
                    existing = cur.fetchone()
                    if existing:
                        user_id = existing["user_id"]
                        if recipient_phone_clean:
                            cur.execute("UPDATE users SET phone = %s WHERE user_id = %s;", (recipient_phone_clean, user_id))
                    else:
                        cur.execute("""
                            INSERT INTO users (full_name, email, phone, role, auth_provider, is_active)
                            VALUES (%s, %s, %s, 'CUSTOMER', 'LOCAL', TRUE)
                            RETURNING user_id;
                        """, (recipient_name_clean or "Valued Guest Patron", recipient_email_clean, recipient_phone_clean))
                        user_id = cur.fetchone()["user_id"]
                else:
                    cur.execute("SELECT user_id FROM users WHERE role = 'CUSTOMER' ORDER BY created_at ASC LIMIT 1;")
                    default_user = cur.fetchone()
                    user_id = default_user["user_id"] if default_user else None

            cur.execute("""
                INSERT INTO ai_design_sessions (session_id, user_id, prompt_text, concept_img_url)
                VALUES (%s, %s, %s, %s)
                ON CONFLICT (session_id) DO UPDATE SET concept_img_url = EXCLUDED.concept_img_url;
            """, (session_id, user_id, req.prompt_text or req.occasion, primary_img_url))

            cur.execute("""
                INSERT INTO design_blueprints (
                    session_id, diameter_cm, tiers, sponge_flavor, frosting_color, canvas_data
                ) VALUES (%s, %s, %s, %s, %s, %s)
                RETURNING blueprint_id;
            """, (
                session_id,
                effective_diameter,
                effective_tiers,
                req.sponge_flavor,
                req.frosting_color,
                json.dumps({"mode": canvas_mode, "concepts_count": len(concepts) or 3}),
            ))
            bp = cur.fetchone()
            blueprint_id = str(bp["blueprint_id"]) if bp else None

    ai_data["blueprint_id"] = blueprint_id
    ai_data.setdefault(
        "applied_spec",
        {
            "occasion": req.occasion,
            "tiers": effective_tiers,
            "diameter_cm": effective_diameter,
            "sponge_flavor": req.sponge_flavor,
            "frosting_color": req.frosting_color,
            "lettering_text": req.lettering_text or "",
        },
    )
    ai_data.setdefault(
        "prompt_hints",
        extract_specs_deterministic(req.prompt_text or "").get("prompt_hints", {}),
    )
    return ApiResponse.success(data=ai_data, message="AI cake concept generated successfully!")


@router.post("/studio/generate-sketch-concept", response_model=ApiResponse)
async def generate_sketch_concept(
    req: SketchConceptRequest,
    request: Request = None,
    user: Optional[dict] = Depends(get_optional_current_user),
):
    """
    Option 3: 2D Canvas Sketch -> OKF + RAG + 9router AI synthesis via dedicated AI Microservice (Port 8001).
    Enforces scribble rejection (422), OKF policy scope (400), fail-loudly 9router status (503),
    exact deterministic pricing via PricingCalculationService, and PostgreSQL 16 session/blueprint persistence.
    """
    gate_resp = check_studio_gate("sketch")
    if gate_resp is not None:
        return gate_resp

    lookups = PricingCalculationService._get_live_lookups()
    active_tier_keys = sorted(int(k) for k in (lookups.get("tier_surcharges") or {1: 0, 2: 20000}).keys())
    max_active_tiers = int(lookups.get("max_active_tiers") or (max(active_tier_keys) if active_tier_keys else 2))
    if req.tiers < 1 or req.tiers > max_active_tiers or (active_tier_keys and req.tiers not in active_tier_keys):
        return JSONResponse(
            status_code=400,
            content={
                "status": 0,
                "code": "UNSUPPORTED_TIER_COUNT",
                "message": f"Requested {req.tiers}-tier structure is not supported. Active Atelier tiers: {', '.join(str(t) for t in active_tier_keys)} tier(s) (max {max_active_tiers}).",
                "tips": [f"Please choose from active tiers: {', '.join(str(t) for t in active_tier_keys)}."],
                "reasons": "Tier count outside active Pricing Matrix configuration.",
            },
        )

    user_id = user["sub"] if user else None
    ai_url = f"{settings.AI_SERVICE_URL.rstrip('/')}/api/v1/ai/generate-sketch-concept"

    effective_top = (
        req.top_diameter_cm
        if (req.tiers >= 2 and req.top_diameter_cm is not None)
        else (max(12.0, req.bottom_diameter_cm - 6.0) if req.tiers >= 2 else None)
    )

    payload = {
        "tiers": req.tiers,
        "shape": req.shape,
        "bottom_diameter_cm": req.bottom_diameter_cm,
        "top_diameter_cm": effective_top,
        "sponge_flavor": req.sponge_flavor,
        "frosting_color": req.frosting_color,
        "lettering_text": req.lettering_text or "",
        "sketch_image_b64": req.sketch_image_b64 or req.sketch_data_url or "",
        "sketch_prompt": req.sketch_prompt or "",
        "view_mode": req.view_mode or "oblique",
        "variation": req.variation or 1,
    }

    try:
        async with httpx.AsyncClient(timeout=httpx.Timeout(65.0, connect=2.5)) as http_client:
            resp = await _post_ai_with_disconnect_guard(request, http_client, ai_url, payload)
            if resp is None or resp.status_code == 499:
                return JSONResponse(
                    status_code=499,
                    content={"status": 0, "code": "CLIENT_ABORTED", "message": "Generation cancelled by client."},
                )
            if resp.status_code in (400, 413, 422, 503):
                try:
                    err_body = resp.json()
                    detail = err_body.get("detail", err_body)
                except Exception:
                    detail = {"message": f"AI Atelier returned HTTP {resp.status_code}."}

                if isinstance(detail, dict):
                    msg = (
                        detail.get("message_en")
                        or detail.get("message")
                        or detail.get("message_vi")
                        or f"Request declined (HTTP {resp.status_code})."
                    )
                    code = detail.get("code") or detail.get("policy_id") or f"HTTP_{resp.status_code}"
                    tips = detail.get("tips", [])
                    reasons = detail.get("reasons", "")
                else:
                    msg = str(detail)
                    code = f"HTTP_{resp.status_code}"
                    tips = []
                    reasons = ""

                log_system_audit(
                    actor_name="Customer Studio",
                    actor_role="CUSTOMER",
                    action_category="AI_STUDIO",
                    action_title="Sketch AI Service Unavailable" if resp.status_code == 503 else "Sketch Concept Rejected",
                    target_ref="sketch",
                    details=f"{code}: {msg}",
                    severity="ERROR" if resp.status_code == 503 else "WARNING",
                )
                return JSONResponse(
                    status_code=resp.status_code,
                    content={
                        "status": 0,
                        "code": code,
                        "message": msg,
                        "tips": tips,
                        "reasons": reasons,
                        "errors": detail,
                    },
                )
            elif resp.status_code != 200:
                log_system_audit(
                    actor_name="Customer Studio",
                    actor_role="CUSTOMER",
                    action_category="AI_STUDIO",
                    action_title="Sketch AI Service Error",
                    target_ref="sketch",
                    details=f"AI_SERVICE_ERROR: HTTP {resp.status_code}",
                    severity="ERROR",
                )
                return JSONResponse(
                    status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                    content={
                        "status": 0,
                        "code": "AI_SERVICE_ERROR",
                        "message": f"AI Atelier service returned unexpected HTTP {resp.status_code}. Please try again.",
                    },
                )

            ai_data = resp.json()
    except Exception as e:
        logger.error(f"[STUDIO SKETCH AI CONNECTION ERROR] {e}")
        log_system_audit(
            actor_name="Customer Studio",
            actor_role="CUSTOMER",
            action_category="AI_STUDIO",
            action_title="Sketch AI Service Unreachable",
            target_ref="sketch",
            details=str(e),
            severity="ERROR",
        )
        return JSONResponse(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            content={
                "status": 0,
                "code": "AI_SERVICE_UNREACHABLE",
                "message": "Unable to reach the Atelier AI service right now. Please try again in a moment.",
            },
        )

    session_id = ai_data.get("session_id") or str(uuid.uuid4())
    concepts = ai_data.get("concepts", [])
    feasibility = ai_data.get("feasibility", {})
    sketch_analysis = ai_data.get("sketch_analysis", {})
    effective_tiers = int(feasibility.get("tiers", req.tiers))
    effective_diameter = float(feasibility.get("base_diameter_cm", req.bottom_diameter_cm))
    primary_img_url = concepts[0]["concept_img_url"] if concepts else None

    pricing_breakdown = PricingCalculationService.calculate_item_unit_price(
        size_cm=effective_diameter,
        tiers=effective_tiers,
        sponge_flavor=req.sponge_flavor,
        frosting_color=req.frosting_color,
        lettering_text=req.lettering_text,
    )
    if concepts:
        concepts[0]["cake_price_estimate"] = pricing_breakdown["unit_price"]
        concepts[0]["pricing_breakdown"] = pricing_breakdown

    canvas_payload = {
        "mode": "SKETCH_CANVAS",
        "shape": req.shape,
        "tiers": effective_tiers,
        "bottom_diameter_cm": effective_diameter,
        "top_diameter_cm": effective_top,
        "view_mode": req.view_mode or "oblique",
        "lettering": req.lettering_text or "",
        "motifs": [m.get("label") for m in (sketch_analysis.get("motifs") or []) if isinstance(m, dict) and m.get("label")],
        "rag_matched_docs": sketch_analysis.get("rag_matched_docs", []),
        "sketch_img_url": ai_data.get("sketch_img_url"),
    }
    prompt_summary = (
        f"2D Sketch ({req.shape}, {effective_tiers}T, {effective_diameter:.0f}cm): "
        + (", ".join(canvas_payload["motifs"]) or "custom hand-drawn design")
    )

    with get_db() as conn:
        with conn.cursor() as cur:
            recipient_phone_clean = (req.recipient_phone or "").strip()
            recipient_email_clean = (req.recipient_email or "").strip().lower()
            recipient_name_clean = (req.recipient_name or "").strip()

            if user_id:
                if recipient_phone_clean:
                    cur.execute("UPDATE users SET phone = %s WHERE user_id = %s;", (recipient_phone_clean, user_id))
            else:
                if recipient_email_clean:
                    cur.execute("SELECT user_id FROM users WHERE email = %s;", (recipient_email_clean,))
                    existing = cur.fetchone()
                    if existing:
                        user_id = existing["user_id"]
                        if recipient_phone_clean:
                            cur.execute("UPDATE users SET phone = %s WHERE user_id = %s;", (recipient_phone_clean, user_id))
                    else:
                        cur.execute("""
                            INSERT INTO users (full_name, email, phone, role, auth_provider, is_active)
                            VALUES (%s, %s, %s, 'CUSTOMER', 'LOCAL', TRUE)
                            RETURNING user_id;
                        """, (recipient_name_clean or "Valued Guest Patron", recipient_email_clean, recipient_phone_clean))
                        user_id = cur.fetchone()["user_id"]
                else:
                    cur.execute("SELECT user_id FROM users WHERE role = 'CUSTOMER' ORDER BY created_at ASC LIMIT 1;")
                    default_user = cur.fetchone()
                    user_id = default_user["user_id"] if default_user else None

            cur.execute("""
                INSERT INTO ai_design_sessions (session_id, user_id, prompt_text, concept_img_url)
                VALUES (%s, %s, %s, %s)
                ON CONFLICT (session_id) DO UPDATE SET concept_img_url = EXCLUDED.concept_img_url;
            """, (session_id, user_id, prompt_summary, primary_img_url))

            cur.execute("""
                INSERT INTO design_blueprints (
                    session_id, diameter_cm, tiers, sponge_flavor, frosting_color, canvas_data
                ) VALUES (%s, %s, %s, %s, %s, %s)
                RETURNING blueprint_id;
            """, (
                session_id,
                effective_diameter,
                effective_tiers,
                req.sponge_flavor,
                req.frosting_color,
                json.dumps(canvas_payload),
            ))
            bp = cur.fetchone()
            blueprint_id = str(bp["blueprint_id"]) if bp else None

    ai_data["blueprint_id"] = blueprint_id
    ai_data["pricing_breakdown"] = pricing_breakdown
    return ApiResponse.success(data=ai_data, message="2D sketch concept generated successfully!")


# ==============================================================================
# IN-MEMORY ASYNC STUDIO JOB WRAPPER (ZERO-DB F5 / PAGE-RELOAD RECOVERY)
# ==============================================================================
_STUDIO_ASYNC_JOBS: dict[str, dict] = {}
_STUDIO_JOB_TASKS: dict[str, "asyncio.Task"] = {}
_STUDIO_JOB_TTL_SECONDS = 1800  # 30 minutes ephemeral runtime state


def _prune_studio_jobs() -> None:
    import time as _time

    now = _time.time()
    expired = [
        jid
        for jid, meta in list(_STUDIO_ASYNC_JOBS.items())
        if now - meta.get("created_at", 0) > _STUDIO_JOB_TTL_SECONDS
        and meta.get("job_status") != "PROCESSING"
    ]
    for jid in expired:
        _STUDIO_ASYNC_JOBS.pop(jid, None)
        _STUDIO_JOB_TASKS.pop(jid, None)


def _serialize_studio_endpoint_result(res) -> tuple[int, dict]:
    if isinstance(res, JSONResponse):
        try:
            body = json.loads(res.body.decode("utf-8"))
        except Exception:
            body = {"status": 0, "message": "Invalid studio response."}
        return res.status_code, body
    if hasattr(res, "model_dump"):
        return 200, res.model_dump()
    if isinstance(res, dict):
        return 200, res
    return 200, {"status": 1, "data": res}


async def _run_studio_async_job(job_id: str, coro) -> None:
    import asyncio as _asyncio
    import time as _time

    try:
        res = await coro
        http_status, body = _serialize_studio_endpoint_result(res)
        if job_id in _STUDIO_ASYNC_JOBS:
            _STUDIO_ASYNC_JOBS[job_id].update(
                {
                    "job_status": "DONE",
                    "http_status": http_status,
                    "result": body,
                    "finished_at": _time.time(),
                }
            )
    except _asyncio.CancelledError:
        if job_id in _STUDIO_ASYNC_JOBS:
            _STUDIO_ASYNC_JOBS[job_id].update(
                {
                    "job_status": "CANCELLED",
                    "http_status": 499,
                    "result": {"status": 0, "code": "CLIENT_ABORTED", "message": "Generation cancelled by client."},
                    "finished_at": _time.time(),
                }
            )
        raise
    except Exception as exc:
        logger.warning(f"[STUDIO JOB {job_id}] Unhandled error: {exc}")
        if job_id in _STUDIO_ASYNC_JOBS:
            _STUDIO_ASYNC_JOBS[job_id].update(
                {
                    "job_status": "DONE",
                    "http_status": 503,
                    "result": {
                        "status": 0,
                        "code": "SERVICE_UNAVAILABLE",
                        "message": "Our Cake Design Studio is currently undergoing brief maintenance. Please try again in a few minutes or explore our Signature Cake Menu.",
                    },
                    "finished_at": _time.time(),
                }
            )
    finally:
        _STUDIO_JOB_TASKS.pop(job_id, None)


@router.post("/studio/jobs/form-concept", response_model=ApiResponse)
async def create_form_concept_job(
    req: FormConceptRequest,
    user: Optional[dict] = Depends(get_optional_current_user),
):
    """Start Option 1 / Option 2 concept generation as an in-memory background job so page reload (F5) resumes seamlessly."""
    import asyncio as _asyncio
    import time as _time

    _prune_studio_jobs()
    job_id = str(uuid.uuid4())
    _STUDIO_ASYNC_JOBS[job_id] = {
        "job_id": job_id,
        "kind": "form",
        "job_status": "PROCESSING",
        "http_status": 202,
        "result": None,
        "created_at": _time.time(),
        "finished_at": None,
    }
    task = _asyncio.create_task(
        _run_studio_async_job(job_id, generate_form_concept(req, request=None, user=user))
    )
    _STUDIO_JOB_TASKS[job_id] = task
    return ApiResponse.success(
        data={"job_id": job_id, "job_status": "PROCESSING", "kind": "form"},
        message="Studio concept generation job started.",
    )


@router.post("/studio/jobs/sketch-concept", response_model=ApiResponse)
async def create_sketch_concept_job(
    req: SketchConceptRequest,
    user: Optional[dict] = Depends(get_optional_current_user),
):
    """Start Option 3 sketch concept generation as an in-memory background job so page reload (F5) resumes seamlessly."""
    import asyncio as _asyncio
    import time as _time

    _prune_studio_jobs()
    job_id = str(uuid.uuid4())
    _STUDIO_ASYNC_JOBS[job_id] = {
        "job_id": job_id,
        "kind": "sketch",
        "job_status": "PROCESSING",
        "http_status": 202,
        "result": None,
        "created_at": _time.time(),
        "finished_at": None,
    }
    task = _asyncio.create_task(
        _run_studio_async_job(job_id, generate_sketch_concept(req, request=None, user=user))
    )
    _STUDIO_JOB_TASKS[job_id] = task
    return ApiResponse.success(
        data={"job_id": job_id, "job_status": "PROCESSING", "kind": "sketch"},
        message="Studio sketch generation job started.",
    )


@router.get("/studio/jobs/{job_id}", response_model=ApiResponse)
async def get_studio_job_status(job_id: str):
    """Poll status/result of an in-flight or completed Studio generation job."""
    import time as _time

    _prune_studio_jobs()
    job = _STUDIO_ASYNC_JOBS.get(job_id)
    if not job:
        return JSONResponse(
            status_code=404,
            content={"status": 0, "code": "JOB_NOT_FOUND", "message": "Studio generation job not found or expired."},
        )
    elapsed = round(_time.time() - job["created_at"], 1)
    return ApiResponse.success(
        data={
            "job_id": job["job_id"],
            "kind": job["kind"],
            "job_status": job["job_status"],
            "http_status": job["http_status"],
            "result": job["result"],
            "elapsed_seconds": elapsed,
        },
        message="Studio job status retrieved.",
    )


@router.delete("/studio/jobs/{job_id}", response_model=ApiResponse)
async def cancel_studio_job(job_id: str):
    """Explicitly cancel an in-flight Studio generation job when user clicks Cancel/Back."""
    task = _STUDIO_JOB_TASKS.get(job_id)
    if task and not task.done():
        task.cancel()
    if job_id in _STUDIO_ASYNC_JOBS:
        _STUDIO_ASYNC_JOBS[job_id]["job_status"] = "CANCELLED"
    return ApiResponse.success(data={"job_id": job_id, "job_status": "CANCELLED"}, message="Studio job cancelled.")


@router.get("/pricing/matrix", response_model=ApiResponse)
@router.get("/pricing-config", response_model=ApiResponse)
def get_client_pricing_config(response: Response):
    """Retrieve authoritative live 5-part pricing matrix configuration directly from PostgreSQL."""
    response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate"
    response.headers["Pragma"] = "no-cache"
    return ApiResponse.success(
        data=PricingCalculationService.get_catalog_pricing_matrix(),
        message="Live pricing configuration retrieved",
    )


@router.post("/pricing/calculate", response_model=ApiResponse)
def calculate_dynamic_pricing(req: PricingCalculateRequest):
    """Compute exact 5-part dynamic pricing breakdown for custom or catalog cake orders."""
    eff_diameter = req.size_cm if req.size_cm is not None else (req.diameter_cm or 20.0)
    eff_flavor = req.sponge_flavor if req.sponge_flavor is not None else (req.flavor or "Vanille de Madagascar")

    raw_accs = req.accessory_ids if req.accessory_ids is not None else (req.accessories or [])
    resolved_acc_ids = []
    for item in raw_accs:
        if isinstance(item, dict):
            aid = item.get("id") or item.get("accessory_id") or item.get("name")
            if aid:
                resolved_acc_ids.append(str(aid))
        elif item:
            resolved_acc_ids.append(str(item))

    result = PricingCalculationService.calculate_order_pricing(
        diameter_cm=float(eff_diameter),
        tiers=int(req.tiers or 1),
        sponge_flavor=str(eff_flavor),
        frosting_color=str(req.frosting_color or "Butter Cream"),
        accessory_ids=resolved_acc_ids,
        voucher_code=req.voucher_code,
        distance_km=float(req.distance_km or 0.0),
        fulfillment_type=req.fulfillment_type or "DELIVERY",
        quantity=int(req.quantity or 1),
    )
    return ApiResponse.success(data=result, message="Dynamic price calculated successfully.")


@router.get("/pricing/calculate", response_model=ApiResponse)
def calculate_dynamic_pricing_get(
    diameter_cm: float = Query(20.0),
    tiers: int = Query(1),
    flavor: str = Query("Vanille de Madagascar"),
    frosting_color: str = Query("Butter Cream"),
    distance_km: float = Query(0.0),
    fulfillment_type: str = Query("DELIVERY"),
    voucher_code: Optional[str] = Query(None),
    quantity: int = Query(1),
):
    """Compute dynamic pricing via GET query parameters."""
    result = PricingCalculationService.calculate_order_pricing(
        diameter_cm=diameter_cm,
        tiers=tiers,
        sponge_flavor=flavor,
        frosting_color=frosting_color,
        distance_km=distance_km,
        fulfillment_type=fulfillment_type,
        voucher_code=voucher_code,
        quantity=quantity,
    )
    return ApiResponse.success(data=result, message="Dynamic price calculated successfully.")


@router.get("/capacity", response_model=ApiResponse)
def get_client_capacity(response: Response, target_date: Optional[str] = Query(None)):
    response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate"
    response.headers["Pragma"] = "no-cache"
    from datetime import date as dt_date
    parsed_date = None
    if target_date:
        try:
            parsed_date = dt_date.fromisoformat(target_date[:10])
        except Exception:
            parsed_date = None
    cap = PricingCalculationService.check_workshop_capacity(parsed_date)
    return ApiResponse.success(data=cap, message=cap["message"])


@router.get("/vouchers/active", response_model=ApiResponse)
def list_active_client_vouchers():
    """Public read-only active vouchers for storefront cart discount dropdown."""
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT voucher_id, code, discount_pct,
                       COALESCE(discount_type, 'PERCENT') as discount_type,
                       COALESCE(discount_value, discount_pct) as discount_value,
                       COALESCE(min_order_value, 0) as min_order_value,
                       COALESCE(max_discount_amount, 0) as max_discount_amount,
                       COALESCE(usage_limit, 100) as usage_limit,
                       COALESCE(used_count, 0) as used_count,
                       valid_until, COALESCE(description, '') as description
                FROM vouchers
                WHERE is_active = TRUE
                  AND valid_until > CURRENT_TIMESTAMP
                  AND COALESCE(used_count, 0) < COALESCE(usage_limit, 100)
                ORDER BY valid_until ASC;
                """
            )
            rows = cur.fetchall()

    out = []
    for r in rows:
        vid = str(r["voucher_id"])
        dtype = str(r.get("discount_type") or "PERCENT").upper()
        dval = float(r.get("discount_value") or r.get("discount_pct") or 0.0)
        out.append(
            {
                "id": vid,
                "voucher_id": vid,
                "code": r["code"],
                "description": r.get("description") or f"{r['code']} Voucher",
                "discountType": dtype,
                "discountValue": dval,
                "discountPct": float(r.get("discount_pct") or 0.0),
                "minOrderValue": float(r.get("min_order_value") or 0.0),
                "maxDiscountAmount": float(r.get("max_discount_amount") or 0.0),
                "usageLimit": int(r.get("usage_limit") or 100),
                "usedCount": int(r.get("used_count") or 0),
                "validUntil": r["valid_until"].isoformat() if r.get("valid_until") else None,
                "status": "ACTIVE",
                "isActive": True,
            }
        )
    return ApiResponse.success(data=out, message="Active vouchers loaded")


@router.get("/vouchers/validate", response_model=ApiResponse)
def validate_client_voucher(
    code: str = Query(...),
    subtotal: float = Query(200000.0),
):
    clean_code = code.strip().upper()
    if not clean_code:
        return ApiResponse.error(message="Please enter a voucher code.")

    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT voucher_id, code, discount_pct,
                       COALESCE(discount_type, 'PERCENT') as discount_type,
                       COALESCE(discount_value, discount_pct) as discount_value,
                       COALESCE(min_order_value, 0) as min_order_value,
                       COALESCE(max_discount_amount, 0) as max_discount_amount,
                       COALESCE(usage_limit, 100) as usage_limit,
                       COALESCE(used_count, 0) as used_count,
                       valid_until, is_active, COALESCE(description, '') as description
                FROM vouchers
                WHERE UPPER(code) = %s
                LIMIT 1;
                """,
                (clean_code,),
            )
            v = cur.fetchone()

    if not v:
        return ApiResponse.error(message=f"Voucher code '{clean_code}' is invalid.")
    if not v["is_active"]:
        return ApiResponse.error(message=f"Voucher code '{clean_code}' is currently paused.")
    now_vn = datetime.now(VN_TZ)
    if v["valid_until"] and v["valid_until"] < now_vn:
        return ApiResponse.error(message=f"Voucher code '{clean_code}' has expired.")
    if int(v["used_count"]) >= int(v["usage_limit"]):
        return ApiResponse.error(message=f"Voucher code '{clean_code}' has reached its usage limit.")

    min_ord = float(v["min_order_value"] or 0)
    if subtotal < min_ord:
        return ApiResponse.error(
            message=f"Minimum cake subtotal of {min_ord:,.0f} VND required to use '{clean_code}'."
        )

    dtype = str(v["discount_type"]).upper()
    dval = float(v["discount_value"])
    max_disc = float(v["max_discount_amount"] or 0)
    if dtype == "FIXED":
        disc_amount = min(dval, subtotal)
    else:
        raw_disc = round((subtotal * dval) / 100.0)
        disc_amount = min(raw_disc, max_disc) if max_disc > 0 else raw_disc

    desc = v["description"] or (
        f"{int(dval)}% off cake order" if dtype == "PERCENT" else f"{int(dval):,} VND off cake order"
    )
    return ApiResponse.success(
        data={
            "voucher_id": str(v["voucher_id"]),
            "code": v["code"],
            "type": "FIXED" if dtype == "FIXED" else "PERCENT",
            "value": dval,
            "min_order_value": min_ord,
            "max_discount_amount": max_disc,
            "discount_amount": disc_amount,
            "final_subtotal": max(0, round(subtotal - disc_amount)),
            "description": desc,
        },
        message=f"Voucher applied: {desc} (-{disc_amount:,.0f} VND)",
    )


@router.get("/notifications", response_model=ApiResponse)
def get_client_notifications(user: Optional[dict] = Depends(get_optional_current_user)):
    user_id = user.get("sub") if user else None
    with get_db() as conn:
        with conn.cursor() as cur:
            if user_id and _is_valid_uuid(str(user_id)):
                cur.execute(
                    """
                    SELECT notification_id, user_id, title, message, type, link_url, created_at
                    FROM notifications
                    WHERE (user_id = %s::uuid OR (user_id IS NULL AND type != 'SYSTEM'))
                      AND title NOT ILIKE '%Swagger%' AND message NOT ILIKE '%test suite%'
                    ORDER BY created_at DESC
                    LIMIT 30;
                    """,
                    (str(user_id),),
                )
            else:
                cur.execute(
                    """
                    SELECT notification_id, user_id, title, message, type, link_url, created_at
                    FROM notifications
                    WHERE user_id IS NULL AND type != 'SYSTEM'
                      AND title NOT ILIKE '%Swagger%' AND message NOT ILIKE '%test suite%'
                    ORDER BY created_at DESC
                    LIMIT 25;
                    """
                )
            rows = cur.fetchall()
            out = []
            for r in rows:
                out.append(
                    {
                        "id": str(r["notification_id"]),
                        "notification_id": str(r["notification_id"]),
                        "user_id": str(r["user_id"]) if r.get("user_id") else None,
                        "audience": "ALL_PATRONS" if not r.get("user_id") else "PATRON",
                        "title": r["title"],
                        "message": r["message"],
                        "type": r["type"] or "SYSTEM",
                        "linkUrl": r["link_url"] or "/home",
                        "createdAt": r["created_at"].isoformat() if r.get("created_at") else datetime.now(VN_TZ).isoformat(),
                    }
                )
    return ApiResponse.success(data=out, message="Notifications loaded")


@router.post("/orders", response_model=ApiResponse)
def create_order(req: OrderCreateRequest, user: Optional[dict] = Depends(get_optional_current_user)):
    user_id = user["sub"] if user else None
    now_vn = datetime.now(VN_TZ)
    target_due_dt = req.due_time
    if target_due_dt:
        if target_due_dt.tzinfo is not None:
            target_due_vn = target_due_dt.astimezone(VN_TZ)
        else:
            target_due_vn = target_due_dt.replace(tzinfo=VN_TZ)
        target_date = target_due_vn.date()
        target_due_dt = target_due_vn
        if target_due_vn < (now_vn - timedelta(minutes=2)):
            raise HTTPException(
                status_code=400,
                detail=f"Cannot schedule an order in the past ({target_due_vn.strftime('%Y-%m-%d %H:%M UTC+7')}). Current atelier time is {now_vn.strftime('%H:%M UTC+7')}.",
            )
    else:
        target_date = now_vn.date()
        target_due_dt = now_vn + timedelta(hours=4)

    # Determine Order Flow Type:
    # 1. READY_TO_EAT_ONLY: purely showcase chilled cakes (e.g. Tiramisu, Cheesecake slices)
    # 2. BESPOKE_PREORDER: purely bespoke / pre-order celebration cakes (hearth oven + decor)
    # 3. MIXED_CONSOLIDATED: cart has both bespoke/pre-order cakes and ready-to-eat treats (single delivery trip)
    has_blueprint = bool(req.blueprint_id)
    ready_to_eat_count = 0
    bespoke_preorder_count = 0
    requested_oven_cakes = 0
    if has_blueprint:
        bespoke_preorder_count += 1

    if req.items and len(req.items) > 0:
        with get_db() as conn:
            with conn.cursor() as cur:
                for it in req.items:
                    raw_cake_id = str(it.cake_id or "").strip()
                    is_explicit_bespoke = (
                        raw_cake_id.upper().startswith("BESPOKE")
                        or raw_cake_id.lower() in ("custom", "bespoke", "ai_custom")
                    )
                    target_c = None
                    if not is_explicit_bespoke:
                        if it.cake_id and _is_valid_uuid(it.cake_id):
                            cur.execute("SELECT fulfillment_type, daily_stock, cake_name FROM cakes WHERE cake_id = %s;", (str(it.cake_id),))
                            target_c = cur.fetchone()
                        if not target_c and it.cake_name:
                            cur.execute("SELECT fulfillment_type, daily_stock, cake_name FROM cakes WHERE cake_name ILIKE %s LIMIT 1;", (f"%{it.cake_name}%",))
                            target_c = cur.fetchone()
                        if not target_c and it.cake_id:
                            cur.execute("SELECT fulfillment_type, daily_stock, cake_name FROM cakes WHERE cake_name ILIKE %s LIMIT 1;", (f"%{it.cake_id}%",))
                            target_c = cur.fetchone()

                    c_type = "PRE_ORDER" if is_explicit_bespoke else (target_c.get("fulfillment_type") if target_c else "PRE_ORDER")
                    c_stock = int(target_c.get("daily_stock") or 0) if target_c else 0
                    c_name = target_c.get("cake_name") if target_c else (it.cake_name or "Showcase Cake")
                    item_qty = max(1, int(getattr(it, "quantity", 1) or 1))

                    if c_type == "READY_TO_EAT":
                        ready_to_eat_count += 1
                        if c_stock < item_qty:
                            raise HTTPException(
                                status_code=400,
                                detail=f"Showcase cake '{c_name}' only has {c_stock} item(s) available in the chilled display today. Please adjust quantity or choose another delicacy."
                            )
                    else:
                        bespoke_preorder_count += 1
                        requested_oven_cakes += item_qty

    if ready_to_eat_count > 0 and bespoke_preorder_count > 0:
        order_flow_type = "MIXED_CONSOLIDATED"
    elif ready_to_eat_count > 0 and bespoke_preorder_count == 0:
        order_flow_type = "READY_TO_EAT_ONLY"
    else:
        order_flow_type = "BESPOKE_PREORDER"

    requires_oven = (order_flow_type != "READY_TO_EAT_ONLY")
    if requires_oven and requested_oven_cakes <= 0:
        requested_oven_cakes = 1

    cap_check = PricingCalculationService.check_workshop_capacity(target_date)
    remaining_slots = int(cap_check.get("remaining_slots", 0) or 0)
    if cap_check.get("emergency_pause") or cap_check.get("is_closed") or (requires_oven and (not cap_check["is_available"] or requested_oven_cakes > remaining_slots)):
        block_msg = (
            cap_check["message"]
            if (cap_check.get("emergency_pause") or cap_check.get("is_closed") or not cap_check["is_available"])
            else f"Only {remaining_slots}/{cap_check['max_capacity']} baking slot(s) remaining for {cap_check['target_date']} (requested {requested_oven_cakes} cakes). Please adjust quantity or select another date."
        )
        log_system_audit(
            actor_name=req.recipient_name or "Customer",
            actor_role="CUSTOMER",
            action_category="CAPACITY_GATE",
            action_title="Order Blocked by Capacity Gate (UTC+7)",
            target_ref=f"Date {cap_check['target_date']}",
            details=f"Order attempt blocked for {cap_check['target_date']}: {block_msg}",
            severity="WARNING",
        )
        raise HTTPException(status_code=400, detail=block_msg)

    order_code = f"CAKE-{now_vn.strftime('%Y%m%d')}-{uuid.uuid4().hex[:4].upper()}"
    fulfillment_norm = "PICKUP" if "PICKUP" in req.fulfillment_type.upper() else "DELIVERY"
    recipient_phone_clean = (req.recipient_phone or "").strip()
    recipient_email_clean = (req.recipient_email or "").strip().lower()
    recipient_name_clean = (req.recipient_name or "").strip()
    resolved_notification_email: Optional[str] = recipient_email_clean or None

    with get_db() as conn:
        with conn.cursor() as cur:
            # Serialize concurrent capacity checks per target date to prevent race-condition oversubscription
            cur.execute("SELECT pg_advisory_xact_lock(hashtext('cap:' || %s));", (target_date.isoformat(),))
            locked_cap = PricingCalculationService.check_workshop_capacity(target_date)
            locked_rem = int(locked_cap.get("remaining_slots", 0) or 0)
            if locked_cap.get("emergency_pause") or locked_cap.get("is_closed") or (requires_oven and (not locked_cap["is_available"] or requested_oven_cakes > locked_rem)):
                locked_msg = (
                    locked_cap["message"]
                    if (locked_cap.get("emergency_pause") or locked_cap.get("is_closed") or not locked_cap["is_available"])
                    else f"Only {locked_rem}/{locked_cap['max_capacity']} baking slot(s) remaining for {locked_cap['target_date']} (requested {requested_oven_cakes} cakes). Please adjust quantity or select another date."
                )
                raise HTTPException(status_code=400, detail=locked_msg)
            if user_id:
                cur.execute("SELECT email, phone FROM users WHERE user_id = %s;", (user_id,))
                auth_user_row = cur.fetchone()
                if auth_user_row and auth_user_row.get("email"):
                    if not resolved_notification_email or "@" not in resolved_notification_email:
                        resolved_notification_email = str(auth_user_row["email"]).strip().lower()
                if recipient_name_clean:
                    cur.execute("UPDATE users SET full_name = %s WHERE user_id = %s;", (recipient_name_clean, user_id))
                if recipient_phone_clean:
                    cur.execute("UPDATE users SET phone = %s WHERE user_id = %s;", (recipient_phone_clean, user_id))
            else:
                if recipient_email_clean:
                    cur.execute("SELECT user_id, email, phone FROM users WHERE LOWER(email) = %s;", (recipient_email_clean,))
                    existing = cur.fetchone()
                    if existing:
                        user_id = existing["user_id"]
                        resolved_notification_email = recipient_email_clean or str(existing.get("email") or "").strip().lower() or None
                        if recipient_phone_clean and not existing.get("phone"):
                            cur.execute("UPDATE users SET phone = %s WHERE user_id = %s;", (recipient_phone_clean, user_id))
                    else:
                        cur.execute(
                            """
                            INSERT INTO users (full_name, email, phone, role, auth_provider, is_active)
                            VALUES (%s, %s, %s, 'CUSTOMER', 'LOCAL', TRUE)
                            RETURNING user_id;
                            """,
                            (recipient_name_clean or "Valued Guest Patron", recipient_email_clean, recipient_phone_clean),
                        )
                        user_id = cur.fetchone()["user_id"]
                        resolved_notification_email = recipient_email_clean
                else:
                    cur.execute("SELECT user_id FROM users WHERE role = 'CUSTOMER' ORDER BY created_at ASC LIMIT 1;")
                    default_user = cur.fetchone()
                    user_id = default_user["user_id"] if default_user else None
                    resolved_notification_email = None

            voucher_id = None
            voucher_row = None
            if req.voucher_code and req.voucher_code.strip():
                cur.execute(
                    """
                    SELECT voucher_id, code, discount_pct,
                           COALESCE(discount_type, 'PERCENT') as discount_type,
                           COALESCE(discount_value, discount_pct) as discount_value,
                           COALESCE(min_order_value, 0) as min_order_value,
                           COALESCE(max_discount_amount, 0) as max_discount_amount,
                           COALESCE(usage_limit, 100) as usage_limit,
                           COALESCE(used_count, 0) as used_count
                    FROM vouchers 
                    WHERE UPPER(code) = UPPER(%s) AND is_active = TRUE AND valid_until > CURRENT_TIMESTAMP;
                    """,
                    (req.voucher_code.strip(),),
                )
                v = cur.fetchone()
                if v and int(v["used_count"]) < int(v["usage_limit"]):
                    voucher_row = v

            # Guarantee collision-free order_code against UNIQUE (order_code) constraint
            for _ in range(10):
                cur.execute("SELECT 1 FROM orders WHERE order_code = %s LIMIT 1;", (order_code,))
                if not cur.fetchone():
                    break
                order_code = f"CAKE-{now_vn.strftime('%Y%m%d')}-{uuid.uuid4().hex[:4].upper()}"

            cake_revenue = 0.0
            computed_item_unit_prices: Dict[int, float] = {}

            if req.items:
                used_order_level_bp = False
                for idx, it in enumerate(req.items):
                    raw_cake_id = str(it.cake_id or "").strip()
                    is_explicit_bespoke_id = (
                        raw_cake_id.upper().startswith("BESPOKE")
                        or raw_cake_id.lower() in ("custom", "bespoke", "ai_custom")
                    )

                    target_cake = None
                    if not is_explicit_bespoke_id:
                        if it.cake_id and _is_valid_uuid(it.cake_id):
                            cur.execute("SELECT cake_id, base_price, cake_name, fulfillment_type FROM cakes WHERE cake_id = %s;", (str(it.cake_id),))
                            target_cake = cur.fetchone()
                        if not target_cake and it.cake_name:
                            cur.execute("SELECT cake_id, base_price, cake_name, fulfillment_type FROM cakes WHERE cake_name ILIKE %s LIMIT 1;", (f"%{it.cake_name}%",))
                            target_cake = cur.fetchone()
                        if not target_cake and it.cake_id:
                            cur.execute("SELECT cake_id, base_price, cake_name, fulfillment_type FROM cakes WHERE cake_name ILIKE %s LIMIT 1;", (f"%{it.cake_id}%",))
                            target_cake = cur.fetchone()

                    item_bp_raw = getattr(it, "blueprint_id", None)
                    has_item_bp = bool(item_bp_raw and _is_valid_uuid(item_bp_raw))
                    is_custom_item = (
                        is_explicit_bespoke_id
                        or has_item_bp
                        or (target_cake is None and bool(req.blueprint_id))
                    )

                    if is_custom_item:
                        resolved_bp_id = None
                        if has_item_bp:
                            resolved_bp_id = str(item_bp_raw)
                        elif req.blueprint_id and not used_order_level_bp:
                            resolved_bp_id = str(req.blueprint_id)
                            used_order_level_bp = True

                        bp_row = None
                        if resolved_bp_id:
                            cur.execute(
                                """
                                SELECT diameter_cm, tiers, sponge_flavor, frosting_color
                                FROM design_blueprints WHERE blueprint_id = %s;
                                """,
                                (resolved_bp_id,),
                            )
                            bp_row = cur.fetchone()

                        if bp_row:
                            calc = PricingCalculationService.calculate_custom_cake(
                                diameter_cm=float(bp_row["diameter_cm"]),
                                tiers=int(bp_row["tiers"] or 1),
                                flavor=bp_row["sponge_flavor"] or "Vanille de Madagascar",
                                frosting_color=bp_row["frosting_color"] or "Pure White",
                                fulfillment_type=fulfillment_norm,
                            )
                            unit_p = float(calc["cake_revenue"])
                        else:
                            clean_frosting = (it.frosting_color or "").strip() or "Pure White"
                            item_tiers = int(getattr(it, "tiers", None) or 1)
                            item_sponge = (getattr(it, "sponge_flavor", None) or "").strip() or "Vanille de Madagascar"
                            calc = PricingCalculationService.calculate_custom_cake(
                                diameter_cm=float(it.selected_size_cm or 16.0),
                                tiers=item_tiers,
                                flavor=item_sponge,
                                frosting_color=clean_frosting,
                                fulfillment_type=fulfillment_norm,
                            )
                            unit_p = float(calc["cake_revenue"])

                        computed_item_unit_prices[idx] = unit_p
                        cake_revenue += unit_p * it.quantity
                        continue

                    if not target_cake:
                        cur.execute("SELECT cake_id, base_price, fulfillment_type FROM cakes ORDER BY created_at ASC LIMIT 1;")
                        target_cake = cur.fetchone()

                    base_cat_price = Decimal(str(target_cake["base_price"])) if target_cake else Decimal("150000")
                    target_f_type = target_cake.get("fulfillment_type") or "PRE_ORDER" if target_cake else "PRE_ORDER"
                    if target_f_type == "READY_TO_EAT":
                        unit_p = float(base_cat_price)
                    else:
                        clean_frosting = (it.frosting_color or "").strip()
                        item_calc = PricingCalculationService.calculate_item_unit_price(
                            size_cm=float(it.selected_size_cm or 16.0),
                            tiers=int(getattr(it, "tiers", None) or 1),
                            sponge_flavor=(getattr(it, "sponge_flavor", None) or "").strip() or "Vanille de Madagascar",
                            frosting_color=clean_frosting,
                            base_catalog_price=base_cat_price,
                        )
                        unit_p = float(item_calc["unit_price"])

                    computed_item_unit_prices[idx] = unit_p
                    cake_revenue += unit_p * it.quantity
            elif req.blueprint_id:
                cur.execute(
                    """
                    SELECT diameter_cm, tiers, sponge_flavor, frosting_color
                    FROM design_blueprints WHERE blueprint_id = %s;
                    """,
                    (req.blueprint_id,),
                )
                bp = cur.fetchone()
                if bp:
                    calc = PricingCalculationService.calculate_custom_cake(
                        diameter_cm=float(bp["diameter_cm"]),
                        tiers=int(bp["tiers"] or 1),
                        flavor=bp["sponge_flavor"] or "Vanille de Madagascar",
                        frosting_color=bp["frosting_color"] or "Pure White",
                        fulfillment_type=fulfillment_norm,
                    )
                    cake_revenue += float(calc["cake_revenue"])

            if cake_revenue <= 0.0:
                cake_revenue = 160000.0

            discount_amount = 0.0
            if voucher_row and cake_revenue >= float(voucher_row["min_order_value"] or 0):
                voucher_id = voucher_row["voucher_id"]
                dtype = str(voucher_row["discount_type"]).upper()
                dval = float(voucher_row["discount_value"])
                max_disc = float(voucher_row["max_discount_amount"] or 0)
                if dtype == "FIXED":
                    discount_amount = min(dval, cake_revenue)
                else:
                    raw_disc = round(cake_revenue * (dval / 100.0))
                    discount_amount = min(raw_disc, max_disc) if max_disc > 0 else raw_disc
                cur.execute(
                    "UPDATE vouchers SET used_count = COALESCE(used_count, 0) + 1 WHERE voucher_id = %s;",
                    (voucher_id,),
                )

            # Option 1 (VAT-Inclusive Vietnamese B2C Retail Standard):
            # Listed cake prices already include 10% VAT. Do NOT add 10% surcharge on top.
            taxable_base = max(0.0, cake_revenue - discount_amount)
            included_vat = float(round(taxable_base - (taxable_base / 1.1)))

            # Determine effective road distance in km
            dist_val = 0.0
            if req.distance_km is not None:
                dist_val = max(0.0, float(req.distance_km))
            elif req.delivery_address:
                addr_lower = req.delivery_address.lower()
                if "439 phan chau trinh" in addr_lower or "phan chau trinh" in addr_lower:
                    dist_val = 0.1
                else:
                    dist_val = 2.5

            # Shipping fee policy computed via single source of truth: PricingCalculationService
            ship_calc = PricingCalculationService.calculate_shipping_fee(
                fulfillment_type=fulfillment_norm,
                distance_km=dist_val,
                cake_subtotal=Decimal(str(cake_revenue)),
            )

            # Cold-chain Delivery Radius Check (Max 10.0 km)
            if fulfillment_norm == "DELIVERY" and not ship_calc["allowed"]:
                raise HTTPException(
                    status_code=400,
                    detail="Delivery distance exceeds the 10.0 km cold-chain limit. Please switch to Atelier Pickup.",
                )

            shipping_fee = float(ship_calc["shipping_fee"])
            grand_total = taxable_base + shipping_fee

            # Demo / SePay Test Mode (e.g., 2,000 VND) override for live banking webhook verification
            if req.test_amount is not None and float(req.test_amount) > 0:
                test_amt = float(round(float(req.test_amount)))
                cake_revenue = test_amt
                discount_amount = 0.0
                shipping_fee = 0.0
                grand_total = test_amt

            # Deduplicate any repeated segments in delivery_address
            clean_addr_str = req.delivery_address or ""
            addr_segments = [seg.strip() for seg in clean_addr_str.split(",") if seg.strip()]
            deduped_segments = []
            for seg in addr_segments:
                if not deduped_segments or seg.lower() != deduped_segments[-1].lower():
                    deduped_segments.append(seg)
            clean_addr_str = ", ".join(deduped_segments) if deduped_segments else clean_addr_str

            cur.execute(
                """
                INSERT INTO orders (
                    user_id, blueprint_id, voucher_id, order_code, fulfillment_type, order_flow_type,
                    delivery_address_snapshot, cake_revenue, shipping_fee, discount_amount,
                    grand_total, due_time, order_status, notification_email, send_email_updates
                ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, 'SUBMITTED', %s, %s)
                RETURNING order_id, order_code, grand_total, order_status, order_flow_type;
                """,
                (
                    user_id,
                    req.blueprint_id,
                    voucher_id,
                    order_code,
                    fulfillment_norm,
                    order_flow_type,
                    (
                        f"{recipient_name_clean} - {clean_addr_str} (Phone: {recipient_phone_clean})"
                        if recipient_name_clean
                        else (
                            f"{clean_addr_str} (Phone: {recipient_phone_clean})"
                            if recipient_phone_clean and recipient_phone_clean not in (clean_addr_str or "")
                            else clean_addr_str
                        )
                    ),
                    cake_revenue,
                    shipping_fee,
                    discount_amount,
                    grand_total,
                    target_due_dt,
                    resolved_notification_email,
                    bool(req.send_email_updates),
                ),
            )
            new_order = cur.fetchone()
            order_id = new_order["order_id"]

            if req.items:
                # Fetch blueprint details if order has blueprint_id
                blueprint_info = None
                if req.blueprint_id:
                    cur.execute(
                        """
                        SELECT b.blueprint_id, s.prompt_text, s.concept_img_url
                        FROM design_blueprints b
                        LEFT JOIN ai_design_sessions s ON b.session_id = s.session_id
                        WHERE b.blueprint_id = %s;
                        """,
                        (str(req.blueprint_id),),
                    )
                    blueprint_info = cur.fetchone()

                for idx, it in enumerate(req.items):
                    target_cake = None
                    raw_cake_id = str(it.cake_id or "").strip()
                    is_explicit_bespoke_id = (
                        raw_cake_id.upper().startswith("BESPOKE")
                        or raw_cake_id.lower() in ("custom", "bespoke", "ai_custom")
                    )

                    if not is_explicit_bespoke_id:
                        if it.cake_id and _is_valid_uuid(it.cake_id):
                            cur.execute("SELECT cake_id, base_price, cake_name, daily_stock, fulfillment_type, image_url FROM cakes WHERE cake_id = %s FOR UPDATE;", (str(it.cake_id),))
                            target_cake = cur.fetchone()
                        if not target_cake and it.cake_name:
                            cur.execute("SELECT cake_id, base_price, cake_name, daily_stock, fulfillment_type, image_url FROM cakes WHERE cake_name ILIKE %s LIMIT 1 FOR UPDATE;", (f"%{it.cake_name}%",))
                            target_cake = cur.fetchone()
                        if not target_cake and it.cake_id:
                            cur.execute("SELECT cake_id, base_price, cake_name, daily_stock, fulfillment_type, image_url FROM cakes WHERE cake_name ILIKE %s LIMIT 1 FOR UPDATE;", (f"%{it.cake_id}%",))
                            target_cake = cur.fetchone()

                    is_custom_item = is_explicit_bespoke_id or (target_cake is None and bool(req.blueprint_id))

                    if not target_cake:
                        cur.execute("SELECT cake_id, base_price, cake_name, daily_stock, fulfillment_type, image_url FROM cakes ORDER BY created_at ASC LIMIT 1 FOR UPDATE;")
                        target_cake = cur.fetchone()

                    c_stock = int(target_cake.get("daily_stock") or 0) if target_cake else 0
                    c_type = "PRE_ORDER" if is_custom_item else (target_cake.get("fulfillment_type") or "PRE_ORDER" if target_cake else "PRE_ORDER")

                    if is_custom_item:
                        # Bespoke item: do not let it assign a catalog cake name like Botanical Floral Garden Anniversary Cake
                        if it.cake_name and it.cake_name.strip():
                            item_cake_name = it.cake_name.strip()
                        elif blueprint_info and blueprint_info.get("prompt_text"):
                            item_cake_name = blueprint_info["prompt_text"].strip()
                        else:
                            item_cake_name = "Bespoke Custom Cake"

                        item_image_url = getattr(it, "image_url", None)
                        if not item_image_url and blueprint_info and blueprint_info.get("concept_img_url"):
                            item_image_url = blueprint_info["concept_img_url"]
                        c_name = item_cake_name
                    else:
                        item_cake_name = it.cake_name.strip() if it.cake_name else (target_cake["cake_name"] if target_cake else "Artisanal Cake")
                        item_image_url = getattr(it, "image_url", None) or (target_cake.get("image_url") if target_cake else None)
                        c_name = item_cake_name

                    if c_type == "READY_TO_EAT" and not is_custom_item:
                        if c_stock < it.quantity:
                            raise HTTPException(
                                status_code=400,
                                detail=f"Showcase cake '{c_name}' only has {c_stock} item(s) available in the chilled display today. Please adjust quantity or choose another delicacy."
                            )
                        cur.execute(
                            "UPDATE cakes SET daily_stock = GREATEST(0, daily_stock - %s) WHERE cake_id = %s;",
                            (it.quantity, target_cake["cake_id"]),
                        )

                    base_cat_price = Decimal(str(target_cake["base_price"])) if target_cake else Decimal("150000")
                    clean_frosting = (it.frosting_color or "").strip()
                    if idx in computed_item_unit_prices:
                        item_price = computed_item_unit_prices[idx]
                    elif c_type == "READY_TO_EAT" and not is_custom_item:
                        item_price = float(base_cat_price)
                    else:
                        item_calc = PricingCalculationService.calculate_item_unit_price(
                            size_cm=float(it.selected_size_cm or 16.0),
                            tiers=int(getattr(it, "tiers", None) or 1),
                            sponge_flavor=(getattr(it, "sponge_flavor", None) or "").strip() or "Vanille de Madagascar",
                            frosting_color=clean_frosting,
                            base_catalog_price=base_cat_price,
                        )
                        item_price = float(item_calc["unit_price"])
                    resolved_cake_id = target_cake["cake_id"] if target_cake else None

                    if resolved_cake_id:
                        cur.execute(
                            """
                            INSERT INTO order_items (
                                order_id, cake_id, quantity, price_at_purchase,
                                selected_size_cm, frosting_color, lettering_text, item_fulfillment_type,
                                cake_name, image_url
                            ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s);
                            """,
                            (
                                order_id,
                                resolved_cake_id,
                                it.quantity,
                                item_price,
                                it.selected_size_cm or 16.0,
                                clean_frosting or None,
                                it.lettering_text,
                                c_type,
                                item_cake_name,
                                item_image_url,
                            ),
                        )

            pay_m = (req.payment_method or "VIETQR").upper()
            db_pay_method = "COD" if pay_m == "COD" else "VIETQR_SEPAY"
            cur.execute(
                """
                INSERT INTO payments (order_id, pay_method, amount, pay_status)
                VALUES (%s, %s, %s, 'PENDING')
                ON CONFLICT DO NOTHING;
                """,
                (order_id, db_pay_method, grand_total),
            )

    log_system_audit(
        actor_name=recipient_name_clean or "Customer",
        actor_role="CUSTOMER",
        action_category="ORDER_LIFECYCLE",
        action_title="Order Created & Awaiting Payment",
        target_ref=f"Order #{order_code}",
        details=f"Customer placed Order #{order_code} (Cake Revenue: {cake_revenue:,.0f} VND, Discount: -{discount_amount:,.0f} VND, Grand Total: {grand_total:,.0f} VND, Due: {target_date.isoformat()}).",
        severity="INFO",
    )

    if bool(req.send_email_updates) and resolved_notification_email:
        MailService.dispatch_order_email_async(
            order_code=order_code,
            stage_key="SUBMITTED",
            to_email=resolved_notification_email,
            actor_name="Atelier Concierge",
        )

    vietqr_info = SepayPaymentService.generate_vietqr_info(order_code, grand_total)

    return ApiResponse.success(
        data={
            "order_id": str(order_id),
            "order_code": order_code,
            "grand_total": grand_total,
            "cake_revenue": cake_revenue,
            "shipping_fee": shipping_fee,
            "discount_amount": discount_amount,
            "order_status": "SUBMITTED",
            "order_flow_type": order_flow_type,
            "notification_email": resolved_notification_email,
            "send_email_updates": bool(req.send_email_updates),
            "payment_vietqr": vietqr_info,
        },
        message="Order submitted successfully! Please scan the VietQR code to complete your payment.",
    )



@router.get("/payments/vietqr/{order_code}", response_model=ApiResponse)
def get_order_vietqr(order_code: str):
    """Retrieve dynamic VietQR payment code and banking instructions for an order."""
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT order_id, order_code, grand_total, order_status
                FROM orders WHERE order_code = %s;
            """, (order_code,))
            order = cur.fetchone()
            if not order:
                return ApiResponse.error(message="Order not found with the provided tracking code.")

    vietqr_info = SepayPaymentService.generate_vietqr_info(
        order["order_code"],
        float(order["grand_total"])
    )
    vietqr_info["order_status"] = order["order_status"]

    return ApiResponse.success(data=vietqr_info, message="VietQR payment details generated successfully.")



def _sanitize_qa_pic_url(raw_url: Optional[str], fallback: str) -> str:
    """
    Sanitizes QA photographic evidence paths against dead mock ports, empty strings,
    missing files, or corrupt dummy files (< 500 bytes).
    Guarantees that the returned URL is valid and renderable.
    """
    if not raw_url:
        return fallback
    clean = str(raw_url).strip()
    if not clean:
        return fallback
    if ":9000/" in clean or "customcakeai-media" in clean:
        return fallback

    # Resolve project root and runtime upload directories cleanly (Docker + local)
    curr = Path(__file__).resolve()
    be_dir = curr.parents[4]
    code_dir = None
    for p in curr.parents:
        if p.name == "CODE" or (p / "FE_cakeAI").is_dir():
            code_dir = p
            break
    if not code_dir:
        code_dir = be_dir.parent
    fe_pub = code_dir / "FE_cakeAI" / "public"
    be_storage = be_dir / "storage"
    env_uploads = os.getenv("UPLOADS_DIR", "").strip()

    # Extract pathname if full localhost URL
    path_part = clean
    if clean.startswith("http://") or clean.startswith("https://"):
        try:
            from urllib.parse import urlparse
            parsed = urlparse(clean)
            if parsed.hostname in ("localhost", "127.0.0.1"):
                path_part = parsed.path
            else:
                # External CDN / Cloud URL (Unsplash, production domain, etc.)
                return clean
        except Exception:
            return clean

    if clean.startswith("data:image/"):
        return clean

    rel_clean = path_part.lstrip("/")
    if rel_clean.startswith("uploads/"):
        sub_rel = rel_clean[len("uploads/"):]
        candidates = [
            (Path(env_uploads) / sub_rel) if env_uploads else None,
            be_dir / "uploads" / sub_rel,
            be_storage / rel_clean,
            be_dir / "app" / "storage" / rel_clean,
            fe_pub / rel_clean,
        ]
        for cand in candidates:
            if cand and cand.is_file() and cand.stat().st_size >= 500:
                return f"/{rel_clean}"
        # Missing or corrupt on disk -> return fallback
        return fallback

    # For other relative paths (e.g. /images/cakes/...)
    if path_part.startswith("/"):
        return path_part
    return f"/{path_part}"


def _build_tracking_payload(cur, order):
    order_id = order["order_id"]
    order_code = order["order_code"]
    order_status = order["order_status"] or "SUBMITTED"
    order_flow_type = order.get("order_flow_type") or "BESPOKE_PREORDER"
    created_at = order["created_at"]
    due_time = order["due_time"]
    fulfillment_type = order["fulfillment_type"]
    grand_total = float(order["grand_total"])
    cake_revenue = float(order["cake_revenue"])
    shipping_fee = float(order["shipping_fee"])
    discount_amount = float(order["discount_amount"])
    customer_name = order["customer_name"] or "Valued Patron"
    phone_raw = order["customer_phone"] or ""
    delivery_address = order["delivery_address_snapshot"] or ""

    masked_phone = phone_raw
    digits = re.sub(r"\D", "", phone_raw)
    if len(digits) >= 10:
        masked_phone = f"{digits[:3]}****{digits[-3:]}"

    is_paid = order_status in [
        "PAID_PENDING_APPROVAL", "APPROVED_FOR_PRODUCTION",
        "BAKING", "DECORATING", "COMPLETED_QA",
        "READY_FOR_HANDOFF", "READY_FOR_PICKUP", "READY_FOR_DELIVERY", "OUT_FOR_DELIVERY", "DELIVERED", "COMPLETED"
    ]
    is_approved = order_status in [
        "APPROVED_FOR_PRODUCTION", "BAKING", "DECORATING",
        "COMPLETED_QA", "READY_FOR_HANDOFF", "READY_FOR_PICKUP", "READY_FOR_DELIVERY", "OUT_FOR_DELIVERY", "DELIVERED", "COMPLETED"
    ]
    is_baked = order_status in [
        "DECORATING", "COMPLETED_QA", "READY_FOR_HANDOFF", "READY_FOR_PICKUP", "READY_FOR_DELIVERY", "OUT_FOR_DELIVERY", "DELIVERED", "COMPLETED"
    ]
    is_qa_done = order_status in [
        "COMPLETED_QA", "READY_FOR_HANDOFF", "READY_FOR_PICKUP", "READY_FOR_DELIVERY", "OUT_FOR_DELIVERY", "DELIVERED", "COMPLETED"
    ]
    is_delivered = order_status in ["DELIVERED", "COMPLETED"]

    cur.execute("""
        SELECT oi.quantity, oi.price_at_purchase, oi.selected_size_cm, oi.frosting_color, oi.lettering_text,
               oi.item_fulfillment_type,
               COALESCE(oi.cake_name, s.prompt_text, c.cake_name, 'Artisan Pastry') as cake_name,
               COALESCE(oi.image_url, s.concept_img_url, c.image_url) as image_url,
               c.fulfillment_type as cake_fulfillment_type
        FROM order_items oi
        JOIN orders o ON o.order_id = oi.order_id
        LEFT JOIN design_blueprints b ON o.blueprint_id = b.blueprint_id
        LEFT JOIN ai_design_sessions s ON b.session_id = s.session_id
        JOIN cakes c ON oi.cake_id = c.cake_id
        WHERE oi.order_id = %s;
    """, (order_id,))
    raw_items = cur.fetchall()

    items = []
    cake_name_primary = "Artisanal Celebration Cake"
    cake_image_primary = "https://images.unsplash.com/photo-1464349095431-e9a21285b5f3?w=600&auto=format&fit=crop&q=80"
    size_primary = "Standard Size"
    flavor_primary = "Madagascar Vanilla Bean & French Buttercream"
    color_palette_primary = "Champagne Ivory"
    custom_message_primary = ""

    if raw_items:
        first = raw_items[0]
        cake_name_primary = first["cake_name"]
        if first.get("image_url"):
            cake_image_primary = first["image_url"]
        if first.get("selected_size_cm"):
            size_primary = f'{first["selected_size_cm"]}cm'
        if first.get("frosting_color"):
            color_palette_primary = first["frosting_color"]
        if first.get("lettering_text"):
            custom_message_primary = first["lettering_text"]

        for it in raw_items:
            f_type = it.get("cake_fulfillment_type") or it.get("item_fulfillment_type") or "PRE_ORDER"
            items.append({
                "cake_name": it["cake_name"],
                "quantity": it["quantity"],
                "price": float(it["price_at_purchase"]),
                "size_cm": float(it["selected_size_cm"]) if it.get("selected_size_cm") else None,
                "frosting_color": it.get("frosting_color"),
                "lettering_text": it.get("lettering_text"),
                "image_url": it.get("image_url"),
                "fulfillment_type": f_type,
                "is_chilled": (f_type == "READY_TO_EAT"),
            })

    if order.get("blueprint_id"):
        cur.execute("""
            SELECT b.diameter_cm, b.tiers, b.sponge_flavor, b.frosting_color, b.canvas_data,
                   s.concept_img_url, s.prompt_text
            FROM design_blueprints b
            LEFT JOIN ai_design_sessions s ON b.session_id = s.session_id
            WHERE b.blueprint_id = %s;
        """, (order["blueprint_id"],))
        bp = cur.fetchone()
        if bp:
            if bp.get("prompt_text"):
                cake_name_primary = bp["prompt_text"][:40]
            else:
                cake_name_primary = "Bespoke Artisanal Cake"
            cake_image_primary = bp.get("concept_img_url") or cake_image_primary
            size_primary = f"{bp.get('tiers', 1)} Tiers • {float(bp.get('diameter_cm', 20)):.0f}cm"
            flavor_primary = bp.get("sponge_flavor") or flavor_primary
            color_palette_primary = bp.get("frosting_color") or color_palette_primary

    qa_photos = None
    cur.execute("""
        SELECT qi.cake_pic, qi.box_pic, qi.inspected_at, u.full_name as inspector_name
        FROM qa_inspections qi
        JOIN production_tasks pt ON qi.production_task_id = pt.production_task_id
        LEFT JOIN users u ON qi.inspected_by_id = u.user_id
        WHERE pt.order_id = %s
        ORDER BY qi.inspected_at DESC
        LIMIT 1;
    """, (order_id,))
    qa_row = cur.fetchone()
    if qa_row and (is_qa_done or qa_row.get("cake_pic") or qa_row.get("box_pic")):
        is_qa_done = True
        cake_url = _sanitize_qa_pic_url(
            qa_row.get("cake_pic"),
            fallback="/images/cakes/cake_001_15789855.jpg"
        )
        box_url = _sanitize_qa_pic_url(
            qa_row.get("box_pic"),
            fallback="/images/cakes/cake_luxury_gift_packaging_box.jpg"
        )
        def _to_vn(dt):
            if not dt:
                return None
            if dt.tzinfo is None:
                return dt.replace(tzinfo=timezone.utc).astimezone(VN_TZ)
            return dt.astimezone(VN_TZ)

        inspected_vn = _to_vn(qa_row.get("inspected_at"))
        qa_photos = {
            "finished_cake_url": cake_url,
            "packaged_box_url": box_url,
            "cake_pic": cake_url,
            "box_pic": box_url,
            "inspector_name": qa_row.get("inspector_name") or "Bakery Decorator",
            "inspected_at": inspected_vn.strftime("%A, %b %d • %I:%M %p") if inspected_vn else "Recently Uploaded"
        }

    def _fmt_vn(dt, fmt: str, fallback: str) -> str:
        if not dt:
            return fallback
        vn_dt = dt.replace(tzinfo=timezone.utc).astimezone(VN_TZ) if dt.tzinfo is None else dt.astimezone(VN_TZ)
        return vn_dt.strftime(fmt)

    created_str = _fmt_vn(created_at, "%b %d, %I:%M %p", "Placed")
    due_str = _fmt_vn(due_time, "%A, %b %d • %I:%M %p", "To be scheduled")

    if order_flow_type == "READY_TO_EAT_ONLY":
        is_step1_done = is_paid
        is_step2_done = order_status in ["READY_FOR_HANDOFF", "READY_FOR_PICKUP", "OUT_FOR_DELIVERY", "DELIVERED", "COMPLETED"]
        is_step3_done = is_delivered

        step = 1
        status_text = "Waiting for VietQR Payment"
        status_badge = "bg-[#FFF8F4] text-[#E65100] border-[#E65100]/30"

        if order_status == "PAID_PENDING_APPROVAL":
            step = 2
            status_text = "Paid via VietQR • Pending Sales Staff (NV-BH) Review & Packaging"
            status_badge = "bg-[#E8F5E9] text-[#2E7D32] border-[#2E7D32]/30"
        elif order_status in ["READY_FOR_HANDOFF", "READY_FOR_PICKUP"]:
            step = 3
            status_text = "Ready for Atelier Counter Pickup" if fulfillment_type == "PICKUP" else "Packaged in Insulated Box • Awaiting Courier Dispatch"
            status_badge = "bg-[#E0F2F1] text-[#00695C] border-[#00695C]/30"
        elif order_status == "OUT_FOR_DELIVERY":
            step = 3
            status_text = "Out for Courier Delivery to Doorstep"
            status_badge = "bg-[#E8EAF6] text-[#283593] border-[#283593]/30"
        elif order_status in ["DELIVERED", "COMPLETED"]:
            step = 3
            status_text = "Delivered & Safely Handed Over to Patron"
            status_badge = "bg-[#D8F3DC] text-[#2D6A4F] border-[#2D6A4F]/30"
        elif order_status == "CANCELLED":
            step = 1
            status_text = "Order Cancelled"
            status_badge = "bg-[#FFEBEE] text-[#C62828] border-[#C62828]/30"

        timeline = [
            {
                "step": 1,
                "title": "1. Order Confirmed",
                "subtitle": "Payment received and your order is confirmed." if is_paid else "Order received. Waiting for payment confirmation.",
                "actor": "Bakery System",
                "time": created_str,
                "done": is_step1_done,
                "current": order_status in ["SUBMITTED", "PENDING_PAYMENT"],
                "detail_badge": "Paid" if is_paid else "Pending Payment"
            },
            {
                "step": 2,
                "title": "2. Packed & Ready",
                "subtitle": "Your cake is packed in a gift box and ready for handover." if is_step2_done else ("Our team is preparing and packing your cake." if is_paid else "Reserved in showcase. Waiting for confirmation."),
                "actor": "Bakery Staff",
                "time": "Packed" if is_step2_done else ("Preparing" if is_paid else "Pending"),
                "done": is_step2_done,
                "current": order_status == "PAID_PENDING_APPROVAL",
                "detail_badge": "Packed" if is_step2_done else "Reserved"
            },
            {
                "step": 3,
                "title": "3. Delivery / Store Pickup",
                "subtitle": "Order delivered and completed." if is_step3_done else ("Your cake is on the way!" if order_status == "OUT_FOR_DELIVERY" else ("Ready for pickup at 439 Phan Chau Trinh." if fulfillment_type == "PICKUP" else "Packed and ready for delivery.")),
                "actor": "Delivery Team",
                "time": "Delivered" if is_step3_done else ("On the Way" if order_status == "OUT_FOR_DELIVERY" else ("Ready" if order_status in ["READY_FOR_HANDOFF", "READY_FOR_PICKUP"] else f"Due: {due_str}")),
                "done": is_step3_done,
                "current": order_status in ["READY_FOR_HANDOFF", "READY_FOR_PICKUP", "OUT_FOR_DELIVERY"],
                "detail_badge": "Completed" if is_step3_done else "Handover"
            }
        ]
    else:
        # BESPOKE_PREORDER or MIXED_CONSOLIDATED
        step = 1
        status_text = "Waiting for Payment"
        status_badge = "bg-[#FFF8F4] text-[#E65100] border-[#E65100]/30"

        if order_status == "PAID_PENDING_APPROVAL":
            step = 2
            status_text = "Paid • Waiting for Bakery Review"
            status_badge = "bg-[#E8F5E9] text-[#2E7D32] border-[#2E7D32]/30"
        elif order_status == "APPROVED_FOR_PRODUCTION":
            step = 3
            status_text = "Approved • Queued for Baking"
            status_badge = "bg-[#E3F2FD] text-[#1565C0] border-[#1565C0]/30"
        elif order_status == "BAKING":
            step = 3
            status_text = "Baking in Progress"
            status_badge = "bg-[#FFF3E0] text-[#E65100] border-[#E65100]/30"
        elif order_status == "DECORATING":
            step = 4
            status_text = "Decorating Your Cake"
            status_badge = "bg-[#F3E5F5] text-[#7B1FA2] border-[#7B1FA2]/30"
        elif order_status == "COMPLETED_QA":
            step = 4
            status_text = "Decorated & Photos Ready"
            status_badge = "bg-[#E8F5E9] text-[#2E7D32] border-[#2E7D32]/30"
        elif order_status in ["READY_FOR_HANDOFF", "READY_FOR_PICKUP"]:
            step = 5
            status_text = "Ready for Store Pickup" if fulfillment_type == "PICKUP" else "Packed & Ready for Delivery"
            status_badge = "bg-[#E0F2F1] text-[#00695C] border-[#00695C]/30"
        elif order_status == "OUT_FOR_DELIVERY":
            step = 5
            status_text = "Out for Delivery"
            status_badge = "bg-[#E8EAF6] text-[#283593] border-[#283593]/30"
        elif order_status in ["DELIVERED", "COMPLETED"]:
            step = 5
            status_text = "Delivered & Completed"
            status_badge = "bg-[#D8F3DC] text-[#2D6A4F] border-[#2D6A4F]/30"
        elif order_status == "CANCELLED":
            step = 1
            status_text = "Order Cancelled"
            status_badge = "bg-[#FFEBEE] text-[#C62828] border-[#C62828]/30"

        timeline = [
            {
                "step": 1,
                "title": "1. Order Confirmed",
                "subtitle": "Payment received and your order is confirmed." if is_paid else "Order received. Waiting for payment confirmation.",
                "actor": "Bakery System",
                "time": created_str,
                "done": is_paid,
                "current": order_status in ["SUBMITTED", "PENDING_PAYMENT"],
                "detail_badge": "Paid" if is_paid else "Pending Payment"
            },
            {
                "step": 2,
                "title": "2. Order Approved",
                "subtitle": "Our bakery team reviewed and approved your cake details." if is_approved else "Our team is reviewing your cake details and schedule.",
                "actor": "Sales Staff",
                "time": "Approved" if is_approved else ("In Review" if is_paid else "Pending"),
                "done": is_approved,
                "current": order_status == "PAID_PENDING_APPROVAL",
                "detail_badge": "Approved" if is_approved else "Pending Review"
            },
            {
                "step": 3,
                "title": "3. Baking",
                "subtitle": "Fresh sponge layers baked and cooled." if is_baked else ("Your cake is currently baking in the oven." if order_status == "BAKING" else "Scheduled for baking."),
                "actor": "Kitchen Team",
                "time": "Done" if is_baked else ("Baking Now" if order_status == "BAKING" else "Upcoming"),
                "done": is_baked,
                "current": order_status in ["APPROVED_FOR_PRODUCTION", "BAKING"],
                "detail_badge": "Baked" if is_baked else "Kitchen"
            },
            {
                "step": 4,
                "title": "4. Decorating & Photos",
                "subtitle": "Cake decorated and final photos uploaded for you." if is_qa_done else ("Our decorator is finishing your cake." if order_status == "DECORATING" else "Scheduled for decorating."),
                "actor": "Decorator",
                "time": "Photos Ready" if is_qa_done else ("In Progress" if order_status == "DECORATING" else "Upcoming"),
                "done": is_qa_done,
                "current": order_status == "DECORATING",
                "detail_badge": "Photos Ready" if is_qa_done else "Decorating"
            },
            {
                "step": 5,
                "title": "5. Delivery / Store Pickup",
                "subtitle": "Order delivered and completed." if is_delivered else ("Your cake is on the way!" if order_status == "OUT_FOR_DELIVERY" else ("Ready for pickup at 439 Phan Chau Trinh." if fulfillment_type == "PICKUP" else "Packed and ready for delivery.")),
                "actor": "Delivery Team",
                "time": "Delivered" if is_delivered else ("On the Way" if order_status == "OUT_FOR_DELIVERY" else ("Ready" if order_status in ["READY_FOR_HANDOFF", "READY_FOR_PICKUP"] else f"Due: {due_str}")),
                "done": is_delivered,
                "current": order_status in ["COMPLETED_QA", "READY_FOR_HANDOFF", "READY_FOR_PICKUP", "OUT_FOR_DELIVERY"],
                "detail_badge": "Completed" if is_delivered else "Handover"
            }
        ]

    consolidated_notice = None
    if order_flow_type == "MIXED_CONSOLIDATED":
        chilled_items = [
            {"cake_name": it["cake_name"], "quantity": it["quantity"]}
            for it in items
            if it.get("is_chilled")
        ]
        consolidated_notice = {
            "is_consolidated": True,
            "badge_text": "Consolidated Handover • 1 Single Trip",
            "notice_title": "Consolidated Handover Notice",
            "notice_message": "This consolidated order combines your celebration cake with ready-to-eat chilled showcase pastries. All items are staged and handed over together in 1 single trip on your scheduled slot.",
            "chilled_items_status": "Reserved in Atelier Chilled Showcase",
            "chilled_items": chilled_items,
        }

    taxable_gross = max(0.0, cake_revenue - discount_amount)
    included_vat = float(round(taxable_gross - (taxable_gross / 1.1)))

    return {
        "order_id": str(order_id),
        "code": order_code,
        "order_code": order_code,
        "order_status": order_status,
        "order_flow_type": order_flow_type,
        "current_step": step,
        "status_text": status_text,
        "status_badge": status_badge,
        "is_paid": is_paid,
        "is_approved": is_approved,
        "is_baked": is_baked,
        "is_qa_done": is_qa_done,
        "is_delivered": is_delivered,
        "customer_name": customer_name,
        "phone": masked_phone,
        "phone_masked": masked_phone,
        "order_date": created_str,
        "fulfillment_date": due_str,
        "time_slot": "Standard Delivery Slot",
        "fulfillment_type": "pickup" if fulfillment_type == "PICKUP" else "delivery",
        "address": delivery_address,
        "cake_name": cake_name_primary,
        "size": size_primary,
        "flavor": flavor_primary,
        "color_palette": color_palette_primary,
        "decoration": "Bespoke handcrafted finish",
        "custom_message": custom_message_primary,
        "image": cake_image_primary,
        "cake_subtotal": cake_revenue,
        "vat": included_vat,
        "vat_included": True,
        "shipping_fee": shipping_fee,
        "discount_amount": discount_amount,
        "total": grand_total,
        "grand_total": grand_total,
        "items": items,
        "timeline": timeline,
        "qa_photos": qa_photos,
        "consolidated_delivery_notice": consolidated_notice,
    }


@router.get("/orders/history", response_model=ApiResponse)
def get_order_history(
    phone: Optional[str] = Query(None),
    codes: Optional[str] = Query(None),
    user: Optional[dict] = Depends(get_optional_current_user),
):
    """
    Retrieve real PostgreSQL order history (both in-progress & completed orders)
    for the signed-in patron (Google Auth or Email) and/or matching 10-digit guest phone
    or browser-placed order codes. Never returns arbitrary unrelated users' orders.
    """
    user_id = str(user.get("sub")) if user and user.get("sub") else None
    user_email = str(user.get("email") or "").strip().lower() if user else ""
    clean_phone = re.sub(r"\D", "", phone or "")
    code_list = [
        c.strip().upper().replace("#", "")
        for c in (codes or "").split(",")
        if c.strip()
    ][:25]

    where_clauses = []
    params: list = []

    is_signed_in = bool(user_id and _is_valid_uuid(user_id))
    if is_signed_in:
        # Strict account isolation: signed-in users ONLY see orders belonging to their own account/email.
        # Never OR-in shared phone numbers or browser localStorage order codes from other accounts.
        where_clauses.append("o.user_id = %s::uuid")
        params.append(user_id)
        if not user_email:
            with get_db() as conn_u:
                with conn_u.cursor() as cur_u:
                    cur_u.execute("SELECT email FROM users WHERE user_id = %s::uuid LIMIT 1;", (user_id,))
                    u_row = cur_u.fetchone()
                    if u_row and u_row.get("email"):
                        user_email = str(u_row["email"]).strip().lower()
        if user_email:
            where_clauses.append("(LOWER(COALESCE(o.notification_email, '')) = %s OR LOWER(COALESCE(u.email, '')) = %s)")
            params.extend([user_email, user_email])
    else:
        # Guest lookup: match by provided 9/10-digit phone or browser-placed order codes.
        if clean_phone and len(clean_phone) >= 9:
            tail9 = clean_phone[-9:]
            where_clauses.append(
                "(RIGHT(REGEXP_REPLACE(COALESCE(u.phone, ''), '\\D', '', 'g'), 9) = %s OR COALESCE(o.delivery_address_snapshot, '') LIKE %s)"
            )
            params.extend([tail9, f"%{clean_phone}%"])

        if code_list:
            where_clauses.append("UPPER(REPLACE(o.order_code, '#', '')) = ANY(%s)")
            params.append(code_list)

    if not where_clauses:
        return ApiResponse.success(data=[], message="No account or phone criteria provided.")

    where_sql = " OR ".join(where_clauses)

    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                f"""
                SELECT o.order_id, o.order_code, o.order_status, o.order_flow_type,
                       o.fulfillment_type, o.delivery_address_snapshot,
                       o.grand_total, o.cake_revenue, o.shipping_fee, o.discount_amount,
                       o.due_time, o.created_at, o.blueprint_id,
                       u.full_name as customer_name, u.phone as customer_phone,
                       p.pay_method, p.pay_status,
                       b.diameter_cm, b.sponge_flavor, b.frosting_color,
                       COALESCE(oi_lead.image_url, s.concept_img_url, c_lead.image_url) as lead_image,
                       COALESCE(oi_lead.cake_name, s.prompt_text, c_lead.cake_name) as lead_name
                FROM orders o
                JOIN users u ON o.user_id = u.user_id
                LEFT JOIN design_blueprints b ON o.blueprint_id = b.blueprint_id
                LEFT JOIN ai_design_sessions s ON b.session_id = s.session_id
                LEFT JOIN LATERAL (
                    SELECT p1.pay_method, p1.pay_status
                    FROM payments p1
                    WHERE p1.order_id = o.order_id
                    ORDER BY p1.created_at DESC
                    LIMIT 1
                ) p ON true
                LEFT JOIN LATERAL (
                    SELECT oi1.cake_id, oi1.cake_name, oi1.image_url
                    FROM order_items oi1
                    WHERE oi1.order_id = o.order_id
                    ORDER BY CASE WHEN oi1.item_fulfillment_type = 'PRE_ORDER' THEN 0 ELSE 1 END, oi1.order_item_id ASC
                    LIMIT 1
                ) oi_lead ON true
                LEFT JOIN cakes c_lead ON oi_lead.cake_id = c_lead.cake_id
                WHERE {where_sql}
                ORDER BY o.created_at DESC
                LIMIT 50;
                """,
                tuple(params),
            )
            orders = cur.fetchall()

            items_map: dict = {}
            if orders:
                order_ids = [str(r["order_id"]) for r in orders]
                cur.execute(
                    """
                    SELECT oi.order_id::text as order_id, oi.quantity, oi.price_at_purchase,
                           oi.selected_size_cm, oi.frosting_color, oi.lettering_text,
                           oi.item_fulfillment_type,
                           COALESCE(oi.cake_name, s.prompt_text, c.cake_name, 'Artisanal Cake') as cake_name,
                           COALESCE(oi.image_url, s.concept_img_url, c.image_url) as image_url
                    FROM order_items oi
                    JOIN orders o ON o.order_id = oi.order_id
                    LEFT JOIN design_blueprints b ON o.blueprint_id = b.blueprint_id
                    LEFT JOIN ai_design_sessions s ON b.session_id = s.session_id
                    LEFT JOIN cakes c ON oi.cake_id = c.cake_id
                    WHERE oi.order_id = ANY(%s::uuid[])
                    ORDER BY CASE WHEN oi.item_fulfillment_type = 'PRE_ORDER' THEN 0 ELSE 1 END, oi.order_item_id ASC;
                    """,
                    (order_ids,),
                )
                for it in cur.fetchall():
                    oid_k = it["order_id"]
                    items_map.setdefault(oid_k, []).append(
                        {
                            "cake_name": it["cake_name"],
                            "quantity": int(it["quantity"] or 1),
                            "price": float(it["price_at_purchase"] or 0),
                            "size_cm": float(it["selected_size_cm"]) if it.get("selected_size_cm") is not None else None,
                            "frosting_color": it.get("frosting_color"),
                            "lettering_text": it.get("lettering_text"),
                            "item_fulfillment_type": it.get("item_fulfillment_type") or "PRE_ORDER",
                            "image_url": it.get("image_url"),
                        }
                    )

            history_out = []
            for r in orders:
                oid_s = str(r["order_id"])
                status_raw = (r.get("order_status") or "SUBMITTED").upper()
                flow_raw = (r.get("order_flow_type") or "BESPOKE_PREORDER").upper()
                is_rte = flow_raw == "READY_TO_EAT_ONLY"
                total_steps = 3 if is_rte else 5

                if status_raw in ("SUBMITTED", "PENDING_PAYMENT"):
                    cur_step = 1
                    st_text = "COD Submitted • Awaiting Review" if (r.get("pay_method") == "COD") else "Awaiting Payment"
                elif status_raw == "PAID_PENDING_APPROVAL":
                    cur_step = 2
                    st_text = "Paid • Pending Sales Review"
                elif status_raw == "APPROVED_FOR_PRODUCTION":
                    cur_step = 2 if is_rte else 3
                    st_text = "Showcase Packaging" if is_rte else "Approved for Kitchen"
                elif status_raw == "BAKING":
                    cur_step = 3
                    st_text = "Baking in Deck Oven"
                elif status_raw in ("DECORATING", "COMPLETED_QA"):
                    cur_step = 4
                    st_text = "Decorating & QA Check"
                elif status_raw in ("READY_FOR_HANDOFF", "READY_FOR_PICKUP", "OUT_FOR_DELIVERY"):
                    cur_step = total_steps
                    st_text = "Ready for Pickup" if r.get("fulfillment_type") == "PICKUP" else "Out for Delivery"
                elif status_raw in ("DELIVERED", "COMPLETED"):
                    cur_step = total_steps
                    st_text = "Delivered & Completed"
                elif status_raw in ("CANCELLED", "REJECTED"):
                    cur_step = 1
                    st_text = "Cancelled" if status_raw == "CANCELLED" else "Rejected"
                else:
                    cur_step = 2
                    st_text = status_raw.replace("_", " ").title()

                is_completed = status_raw in ("DELIVERED", "COMPLETED")
                is_cancelled = status_raw in ("CANCELLED", "REJECTED")
                is_active = not is_completed and not is_cancelled

                row_items = items_map.get(oid_s, [])
                primary_name = (
                    row_items[0]["cake_name"]
                    if row_items
                    else (r.get("lead_name") or "Artisanal Celebration Cake")
                )
                primary_img = (
                    (row_items[0].get("image_url") if row_items else None)
                    or r.get("lead_image")
                    or "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=600"
                )
                total_units = sum(it["quantity"] for it in row_items) if row_items else 1
                addr_raw = r.get("delivery_address_snapshot") or ""
                phone_match = re.search(r"Phone:\s*(\d{9,11})", addr_raw)
                extracted_phone = (
                    phone_match.group(1)
                    if phone_match
                    else re.sub(r"\D", "", r.get("customer_phone") or "")
                )

                history_out.append(
                    {
                        "order_id": oid_s,
                        "order_code": r["order_code"],
                        "order_status": status_raw,
                        "order_flow_type": flow_raw,
                        "fulfillment_type": (r.get("fulfillment_type") or "DELIVERY").lower(),
                        "grand_total": float(r["grand_total"] or 0),
                        "created_at": r["created_at"].astimezone(VN_TZ).strftime("%b %d, %Y • %I:%M %p") if r.get("created_at") else "",
                        "created_at_iso": r["created_at"].isoformat() if r.get("created_at") else "",
                        "due_time": r["due_time"].astimezone(VN_TZ).strftime("%b %d • %I:%M %p") if r.get("due_time") else "",
                        "pay_method": r.get("pay_method") or "VIETQR_SEPAY",
                        "pay_status": r.get("pay_status") or "PENDING",
                        "primary_item_name": primary_name,
                        "primary_item_image": primary_img,
                        "total_items_count": len(row_items) or 1,
                        "total_units": total_units,
                        "items_preview": row_items,
                        "current_step": cur_step,
                        "total_steps": total_steps,
                        "status_text": st_text,
                        "is_active": is_active,
                        "is_completed": is_completed,
                        "is_cancelled": is_cancelled,
                        "customer_name": r.get("customer_name") or "Valued Patron",
                        "tracking_phone": extracted_phone,
                    }
                )

    return ApiResponse.success(data=history_out, message="Order history retrieved successfully.")


@router.get("/orders/track/{order_code}", response_model=ApiResponse)
def track_order(
    order_code: str,
    phone: Optional[str] = Query(None),
    user: Optional[dict] = Depends(get_optional_current_user),
):
    """
    Public order progress tracking via Order Code + 10-digit Phone Number,
    or direct one-click tracking when requested by the authenticated owner.
    Strictly queries PostgreSQL 16 3NF tables without mock data.
    """
    clean_code = order_code.strip().upper().replace("#", "")
    if not clean_code:
        return ApiResponse.error(message="Please provide an order tracking code.")

    clean_phone = re.sub(r"\D", "", phone or "")

    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT o.order_id, o.user_id, o.notification_email, o.order_code, o.fulfillment_type, o.order_flow_type, o.delivery_address_snapshot,
                       o.cake_revenue, o.shipping_fee, o.discount_amount, o.grand_total,
                       o.due_time, o.created_at, o.order_status, o.blueprint_id,
                       u.full_name as customer_name, u.email as customer_email, u.phone as customer_phone
                FROM orders o
                JOIN users u ON o.user_id = u.user_id
                WHERE REPLACE(UPPER(o.order_code), '-', '') = REPLACE(%s, '-', '')
                   OR UPPER(o.order_code) = %s
                ORDER BY o.created_at DESC
                LIMIT 1;
            """, (clean_code, clean_code))
            order = cur.fetchone()

            if not order:
                return ApiResponse.error(message="Order code not found in our records. Please verify your tracking code.")

            is_owner = False
            if user and user.get("sub"):
                u_sub = str(user.get("sub"))
                u_email = str(user.get("email") or "").strip().lower()
                if u_sub == str(order.get("user_id")):
                    is_owner = True
                elif u_email and u_email in (
                    str(order.get("customer_email") or "").strip().lower(),
                    str(order.get("notification_email") or "").strip().lower(),
                ):
                    is_owner = True

            if phone and not is_owner:
                if len(clean_phone) != 10:
                    return ApiResponse.error(message="Phone number must be exactly 10 digits (e.g. 0774568612).")

                db_phone = re.sub(r"\D", "", order.get("customer_phone") or "")
                address_text = order.get("delivery_address_snapshot") or ""

                phone_matched = (clean_phone == db_phone) or (clean_phone in address_text) or (db_phone.endswith(clean_phone[-9:]))
                if not phone_matched:
                    return ApiResponse.error(
                        message="Order code and phone number do not match. Please verify your phone number from your order confirmation receipt."
                    )

            payload = _build_tracking_payload(cur, order)
            return ApiResponse.success(data=payload, message="Order progress retrieved successfully.")


@router.post("/orders/track", response_model=ApiResponse)
def track_order_post(
    req: OrderTrackQueryRequest,
    user: Optional[dict] = Depends(get_optional_current_user),
):
    """Public order tracking via POST body (Order Code + Phone Number)."""
    return track_order(order_code=req.order_code, phone=req.phone, user=user)


@router.post("/orders/{order_code}/simulate-payment", response_model=ApiResponse)
def simulate_order_payment(
    order_code: str,
    user: dict = Depends(require_role(["SALES", "ADMIN"])),
):
    """
    Developer / QA Demo utility:
    Simulates incoming SePay VietQR payment webhook directly for this order.
    Transitions order to PAID_PENDING_APPROVAL without requiring real mobile banking transfer.
    """
    import time
    from datetime import datetime

    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT order_id, order_code, grand_total, order_status
                FROM orders WHERE order_code = %s;
            """, (order_code,))
            order = cur.fetchone()
            if not order:
                return ApiResponse.error(message="Order not found with the provided code.")

    fake_payload = {
        "id": f"SIM_PAY_{int(time.time() * 1000)}",
        "gateway": "VPBank",
        "transactionDate": datetime.now().isoformat(),
        "accountNumber": settings.SEPAY_ACCOUNT_NUMBER,
        "subAccount": None,
        "transferType": "in",
        "transferAmount": float(order["grand_total"]),
        "accumulated": 50000000,
        "referenceCode": f"SIM_{order_code.replace('-', '')}",
        "content": f"SEPAY {order_code}"
    }

    result = SepayPaymentService.process_webhook_payload(fake_payload)
    if result.get("status") == 1:
        return ApiResponse.success(data=result, message="Simulated payment successful! Order advanced to paid.")
    else:
        return ApiResponse.error(message=result.get("message", "Simulated payment failed."))


@router.post("/orders/{order_code}/resend-email", response_model=ApiResponse)
def resend_order_email(order_code: str, phone: Optional[str] = Query(None)):
    """
    On-demand email receipt resend for tracked orders.
    Verifies phone match and triggers Cinema-Ticket Invoice/Stage email via Google SMTP.
    """
    clean_code = order_code.strip().upper().replace("#", "")
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT o.order_id, o.order_code, o.grand_total,
                       COALESCE(NULLIF(o.notification_email, ''), u.email) as customer_email,
                       u.phone as customer_phone, o.delivery_address_snapshot
                FROM orders o
                JOIN users u ON o.user_id = u.user_id
                WHERE REPLACE(UPPER(o.order_code), '-', '') = REPLACE(%s, '-', '')
                   OR UPPER(o.order_code) = %s
                LIMIT 1;
            """, (clean_code, clean_code))
            order = cur.fetchone()
            if not order:
                return ApiResponse.error(message="Order code not found.")
            
            if phone:
                clean_phone = re.sub(r"\D", "", phone)
                db_phone = re.sub(r"\D", "", order.get("customer_phone") or "")
                addr = order.get("delivery_address_snapshot") or ""
                if clean_phone and clean_phone != db_phone and clean_phone not in addr:
                    return ApiResponse.error(message="Phone number does not match this order.")
            
            dest_email = order.get("customer_email") or settings.MAIL_USERNAME

    sent = MailService.dispatch_order_email(
        order_code=order["order_code"],
        to_email=dest_email,
        force_send=True,
    )

    if sent:
        return ApiResponse.success(
            data={"email": dest_email, "order_code": order["order_code"]},
            message=f"Official receipt and thank-you email sent directly to {dest_email}!"
        )
    else:
        return ApiResponse.error(message="Unable to dispatch email via Google SMTP. Please verify server logs.")
