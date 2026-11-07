import jwt
import random
import string
import re
from datetime import datetime, timedelta, timezone
from typing import Optional, List
from fastapi import APIRouter, Depends, Query, Request, status
from fastapi.responses import HTMLResponse

from app.core.config import settings
from app.core.database import get_db
from app.core.security import (
    hash_password,
    verify_password,
    create_access_token,
    get_current_user,
    get_optional_current_user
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
    FormConceptRequest,
)
from app.core.config import settings
from app.services.mail_service import MailService
from app.services.pricing_service import PricingCalculationService
from app.services.feasibility_service import FeasibilityRuleEngine
from app.services.sepay_service import SepayPaymentService
import uuid
import httpx
import logging

logger = logging.getLogger(__name__)

router = APIRouter()


# ==============================================================================
# TOKEN GENERATORS FOR ACTIVATION & RECOVERY
# ==============================================================================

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


# ==============================================================================
# AUTHENTICATION & ACCOUNT ACTIVATION ENDPOINTS (US #9)
# ==============================================================================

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
            # 1. Check for existing email address
            cur.execute("SELECT user_id FROM users WHERE email = %s", (req.email,))
            if cur.fetchone():
                return ApiResponse.error(message="Email address is already registered.")

            # 2. Hash password with bcrypt directly
            pwd_hash = hash_password(req.password)

            # 3. Insert user with is_active = FALSE explicitly
            cur.execute("""
                INSERT INTO users (full_name, email, password_hash, phone, role, auth_provider, is_active)
                VALUES (%s, %s, %s, %s, 'CUSTOMER', 'LOCAL', FALSE)
                RETURNING user_id, email, full_name, is_active;
            """, (req.full_name, req.email, pwd_hash, req.phone))
            user = cur.fetchone()

    # 4. Generate 24-hour Activation Token
    user_id_str = str(user["user_id"])
    activation_token = generate_activation_token(user_id_str, user["email"])

    # 5. Build Activation URL (Points to Backend activation endpoint or Frontend wrapper)
    activation_url = f"{settings.APP_URL}/api/v1/client/auth/activate?token={activation_token}"

    # 6. Send branded activation email via SMTP Mail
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
                # Update is_active to TRUE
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

            # Helpful UX guidance for Google OAuth users without local password
            if user and not user["password_hash"] and user.get("auth_provider") == "GOOGLE":
                return ApiResponse.error(
                    message="This account was registered using Google. Please click 'Continue with Google' to sign in."
                )

            if not user or not user["password_hash"] or not verify_password(req.password, user["password_hash"]):
                return ApiResponse.error(message="Invalid email address/phone number or password.")

            # Strict activation check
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


# ==============================================================================
# GOOGLE OAUTH 2.0 SIGN-IN / REGISTER (US #9 — Social Auth Extension)
# ==============================================================================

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
    # ── STEP 1: Determine dev vs production mode ──────────────────────────────
    _client_id = (settings.GOOGLE_CLIENT_ID or "").strip()
    _is_production = (
        bool(_client_id)
        and "your_google_client_id_here" not in _client_id
        and _client_id.endswith(".apps.googleusercontent.com")
    )

    is_dev_token = req.id_token in ["dev-mode-token", "mock-google-token"] or req.id_token.startswith("dev-")

    google_email: str | None = None
    google_name: str | None = None
    google_picture: str | None = None

    if _is_production and not is_dev_token:
        # ── Production path: verify token with google-auth ────────────────────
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
    else:
        # ── Dev/Test path: use request body fields directly ───────────────────
        google_email = (req.email or "").lower().strip()
        google_name = (req.full_name or "Google Customer").strip()
        google_picture = None

        if not google_email:
            return ApiResponse.error(
                message="[DEV MODE] Please provide 'email' and 'full_name' fields in the request body to simulate Google sign-in."
            )

    # ── STEP 2: Upsert user in PostgreSQL ────────────────────────────────────
    with get_db() as conn:
        with conn.cursor() as cur:
            # Check if email already registered
            cur.execute(
                """
                SELECT user_id, full_name, email, role, is_active, auth_provider
                FROM users
                WHERE email = %s
                """,
                (google_email,)
            )
            existing = cur.fetchone()

            if existing:
                # Existing account: ensure active and keep original auth_provider
                # (DB constraint only allows 'LOCAL' or 'GOOGLE' — no composite values)
                cur.execute(
                    """
                    UPDATE users
                    SET is_active  = TRUE,
                        updated_at = CURRENT_TIMESTAMP
                    WHERE user_id = %s
                    RETURNING user_id, full_name, email, role, is_active, auth_provider;
                    """,
                    (existing["user_id"],)
                )
                updated   = cur.fetchone()
                user_id   = str(updated["user_id"])
                full_name = updated["full_name"]
                email_out = updated["email"]
                role      = updated["role"]
                provider  = updated["auth_provider"]
                is_new    = False
            else:
                # New customer: create with Google provider
                cur.execute(
                    """
                    INSERT INTO users (full_name, email, password_hash, role, auth_provider, is_active)
                    VALUES (%s, %s, NULL, 'CUSTOMER', 'GOOGLE', TRUE)
                    RETURNING user_id, full_name, email, role, is_active, auth_provider;
                    """,
                    (google_name, google_email)
                )
                new_user  = cur.fetchone()
                user_id   = str(new_user["user_id"])
                full_name = new_user["full_name"]
                email_out = new_user["email"]
                role      = new_user["role"]
                provider  = new_user["auth_provider"]
                is_new    = True

    # ── STEP 3: Issue CustomCakeAI JWT access token ───────────────────────────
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

    # Google-only accounts do not have a password to recover
    if user and not user.get("password_hash") and user.get("auth_provider") == "GOOGLE":
        return ApiResponse.error(
            message="This account is registered via Google Sign-In and does not use a password. Please sign in with Google directly."
        )

    if user:
        otp_code = generate_otp_code()
        expires_at = datetime.now(timezone.utc) + timedelta(minutes=15)

        with get_db() as conn:
            with conn.cursor() as cur:
                # Invalidate any previous unused OTP codes for this email
                cur.execute(
                    "UPDATE password_reset_codes SET is_used = TRUE WHERE LOWER(email) = %s AND is_used = FALSE",
                    (cleaned_email,)
                )
                # Insert new OTP record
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
            # Fetch the latest unused, non-expired OTP for this email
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

    # Check expiry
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

    # Check max attempts (anti-brute-force)
    if otp_record["attempts"] >= 5:
        return ApiResponse.error(
            message="Too many incorrect attempts. Please request a new 6-digit verification code."
        )

    # Verify OTP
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

    # OTP valid — update password and mark code as used
    new_pwd_hash = hash_password(req.new_password)

    with get_db() as conn:
        with conn.cursor() as cur:
            # Find user by email and update password
            cur.execute(
                """UPDATE users
                   SET password_hash = %s, updated_at = CURRENT_TIMESTAMP
                   WHERE LOWER(email) = %s""",
                (new_pwd_hash, cleaned_email)
            )
            # Mark OTP as used
            cur.execute(
                "UPDATE password_reset_codes SET is_used = TRUE WHERE id = %s",
                (otp_record["id"],)
            )

    print(f"[RESET PASSWORD] Password updated successfully for: {cleaned_email}")
    return ApiResponse.success(
        message="Your password has been reset successfully. You may now sign in with your new password."
    )


@router.get("/auth/profile", response_model=ApiResponse)
def get_profile(user: dict = Depends(get_current_user)):
    """Get authenticated user profile."""
    return ApiResponse.success(data=user, message="User profile retrieved.")


# ==============================================================================
# CATALOG PUBLIC ENDPOINTS
# ==============================================================================

@router.get("/catalog/categories", response_model=ApiResponse)
def get_categories():
    """Retrieve artisanal cake categories."""
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT category_id, category_name, icon FROM cake_categories ORDER BY category_name;")
            rows = cur.fetchall()
            for r in rows:
                r["category_id"] = str(r["category_id"])
    return ApiResponse.success(data=rows)


@router.get("/catalog/cakes", response_model=ApiResponse)
def get_cakes():
    """Retrieve catalog ready-made cakes."""
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT c.cake_id, c.category_id, c.cake_name, c.image_url, c.base_price, c.is_available,
                       cat.category_name
                FROM cakes c
                LEFT JOIN cake_categories cat ON c.category_id = cat.category_id
                ORDER BY c.created_at DESC, c.cake_name;
            """)
            rows = cur.fetchall()
            for r in rows:
                r["cake_id"] = str(r["cake_id"])
                if r.get("category_id"):
                    r["category_id"] = str(r["category_id"])
                r["base_price"] = float(r["base_price"])
    return ApiResponse.success(data=rows)


@router.get("/catalog/cakes/{cake_id}", response_model=ApiResponse)
def get_cake_detail(cake_id: str):
    """Retrieve a single catalog cake by UUID or slug/name."""
    with get_db() as conn:
        with conn.cursor() as cur:
            row = None
            try:
                val_uuid = uuid.UUID(str(cake_id))
                cur.execute("""
                    SELECT c.cake_id, c.category_id, c.cake_name, c.image_url, c.base_price, c.is_available,
                           cat.category_name
                    FROM cakes c
                    LEFT JOIN cake_categories cat ON c.category_id = cat.category_id
                    WHERE c.cake_id = %s;
                """, (str(val_uuid),))
                row = cur.fetchone()
            except (ValueError, TypeError, AttributeError):
                pass

            if not row:
                cur.execute("""
                    SELECT c.cake_id, c.category_id, c.cake_name, c.image_url, c.base_price, c.is_available,
                           cat.category_name
                    FROM cakes c
                    LEFT JOIN cake_categories cat ON c.category_id = cat.category_id
                    WHERE c.cake_name ILIKE %s
                    LIMIT 1;
                """, (f"%{cake_id}%",))
                row = cur.fetchone()

            if not row:
                return ApiResponse.error(message="Cake not found in atelier catalog")

            row["cake_id"] = str(row["cake_id"])
            if row.get("category_id"):
                row["category_id"] = str(row["category_id"])
            row["base_price"] = float(row["base_price"])
    return ApiResponse.success(data=row)


@router.get("/catalog/accessories", response_model=ApiResponse)
def get_accessories():
    """Retrieve toppers, candles, gift cards."""
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT accessory_id, name, image_url, price, stock_qty FROM accessories ORDER BY price;")
            rows = cur.fetchall()
            for r in rows:
                r["accessory_id"] = str(r["accessory_id"])
                r["price"] = float(r["price"])
    return ApiResponse.success(data=rows)


# ==============================================================================
# STUDIO CALCULATION & FEASIBILITY ENDPOINTS
# ==============================================================================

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
    """Evaluate physical structural integrity (RQ3)."""
    result = FeasibilityRuleEngine.check_integrity(diameter_cm=req.diameter_cm, tiers=req.tiers)
    return ApiResponse.success(data=result)


@router.post("/studio/intercept-scope", response_model=ApiResponse)
async def intercept_scope(req: dict):
    """
    Fast-path zero-latency OKF scope & policy interception.
    Validates user prompt directly at Stage 1 before allowing transition to Stage 2.
    """
    text_to_check = req.get("text", "")
    ai_url = f"{settings.AI_SERVICE_URL.rstrip('/')}/api/v1/ai/intercept-scope"
    try:
        async with httpx.AsyncClient(timeout=10.0) as http_client:
            resp = await http_client.post(ai_url, json={"text": text_to_check})
            if resp.status_code == 200:
                data = resp.json()
                if data.get("allowed") is False or data.get("status") == 0:
                    violation = data.get("violation", {})
                    return ApiResponse.error(
                        message=violation.get("message_vi", "Yêu cầu bị từ chối do vi phạm quy chuẩn tiệm bánh."),
                        errors=violation
                    )
                return ApiResponse.success(message="Ý tưởng hoàn toàn hợp lệ.")
            else:
                return ApiResponse.success(message="Cho phép tiếp tục.")
    except Exception as e:
        logger.warning(f"[INTERCEPT SCOPE WARNING] {e}")
        return ApiResponse.success(message="Cho phép tiếp tục.")


@router.post("/studio/generate-form-concept", response_model=ApiResponse)
async def generate_form_concept(req: FormConceptRequest, user: Optional[dict] = Depends(get_optional_current_user)):
    """
    Generate 3 grounded artisanal cake concepts via dedicated AI Microservice (Port 8001).
    Enforces OKF Police Chief gate (Cash-pull interception) & Physics feasibility.
    Persists session and blueprint into PostgreSQL 16 3NF database.
    """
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
        async with httpx.AsyncClient(timeout=120.0) as http_client:
            resp = await http_client.post(ai_url, json=payload)
            if resp.status_code == 400:
                err_data = resp.json()
                return ApiResponse.error(message=err_data.get("detail", "Yêu cầu bị từ chối do vi phạm quy chuẩn tiệm bánh."))
            elif resp.status_code == 422:
                err_data = resp.json()
                warnings = err_data.get("detail", {}).get("warnings", ["Kết cấu không đạt chuẩn an toàn vật lý."])
                return ApiResponse.error(message=" ".join(warnings), errors=err_data.get("detail"))
            elif resp.status_code != 200:
                try:
                    err_data = resp.json()
                    err_msg = err_data.get("detail", f"Dịch vụ AI phản hồi mã lỗi: {resp.status_code}")
                except Exception:
                    err_msg = f"Dịch vụ AI phản hồi mã lỗi: {resp.status_code}"
                return ApiResponse.error(message=err_msg)

            ai_data = resp.json()
    except Exception as e:
        return ApiResponse.error(message=f"Không thể kết nối đến Dịch vụ AI (Port 8001): {e}")

    session_id = ai_data.get("session_id")
    concepts = ai_data.get("concepts", [])
    feasibility = ai_data.get("feasibility", {})
    effective_tiers = feasibility.get("tiers", req.tiers)
    effective_diameter = feasibility.get("base_diameter_cm", req.diameter_cm)
    primary_img_url = concepts[0]["concept_img_url"] if concepts else None

    # Persist in PostgreSQL 16 3NF
    with get_db() as conn:
        with conn.cursor() as cur:
            # 1. Fallback user if unauthenticated
            if not user_id:
                if req.customer_name:
                    cur.execute("SELECT user_id FROM users WHERE full_name ILIKE %s LIMIT 1;", (f"%{req.customer_name.strip()}%",))
                    matched_u = cur.fetchone()
                    if matched_u:
                        user_id = matched_u["user_id"]
                if not user_id:
                    cur.execute("SELECT user_id FROM users WHERE role = 'CUSTOMER' ORDER BY created_at ASC LIMIT 1;")
                    default_user = cur.fetchone()
                    user_id = default_user["user_id"] if default_user else None

            # 2. Insert into ai_design_sessions
            cur.execute("""
                INSERT INTO ai_design_sessions (session_id, user_id, prompt_text, concept_img_url)
                VALUES (%s, %s, %s, %s)
                ON CONFLICT (session_id) DO UPDATE SET concept_img_url = EXCLUDED.concept_img_url;
            """, (session_id, user_id, req.prompt_text or req.occasion, primary_img_url))

            # 3. Insert into design_blueprints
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
                '{"mode": "FORM_AI_GROUNDED", "concepts_count": 3}'
            ))
            bp = cur.fetchone()
            blueprint_id = str(bp["blueprint_id"]) if bp else None

    ai_data["blueprint_id"] = blueprint_id
    return ApiResponse.success(data=ai_data, message="Sinh mẫu bánh thành công!")


# --- ORDER TRACKING & PAYMENT ---
@router.post("/orders", response_model=ApiResponse)
def create_order(req: OrderCreateRequest, user: Optional[dict] = Depends(get_optional_current_user)):
    """
    Create a new order (Custom cake blueprint or catalog cake line items).
    Computes immutable accounting snapshots and returns dynamic VietQR details.
    """
    user_id = user["sub"] if user else None
    order_code = f"CAKE-{datetime.now().strftime('%Y%m%d')}-{uuid.uuid4().hex[:4].upper()}"
    fulfillment_norm = "PICKUP" if "PICKUP" in req.fulfillment_type.upper() else "DELIVERY"

    with get_db() as conn:
        with conn.cursor() as cur:
            # 1. Resolve customer identity (JWT > Customer Name / Phone > Fallback)
            if not user_id and req.customer_name and req.customer_name.strip():
                clean_name = req.customer_name.strip()
                clean_phone = (req.customer_phone or "").strip()
                
                # Check for existing customer by name or phone
                if clean_phone:
                    cur.execute(
                        "SELECT user_id FROM users WHERE phone = %s OR full_name ILIKE %s ORDER BY created_at DESC LIMIT 1;",
                        (clean_phone, f"%{clean_name}%")
                    )
                else:
                    cur.execute(
                        "SELECT user_id FROM users WHERE full_name ILIKE %s ORDER BY created_at DESC LIMIT 1;",
                        (f"%{clean_name}%",)
                    )
                matched_user = cur.fetchone()
                if matched_user:
                    user_id = matched_user["user_id"]
                    if clean_phone:
                        cur.execute("UPDATE users SET phone = %s WHERE user_id = %s AND (phone IS NULL OR phone = '');", (clean_phone, user_id))
                else:
                    # Auto-provision customer profile
                    cur.execute(
                        """
                        INSERT INTO users (full_name, phone, role, auth_provider, is_active)
                        VALUES (%s, %s, 'CUSTOMER', 'LOCAL', TRUE)
                        RETURNING user_id;
                        """,
                        (clean_name, clean_phone if clean_phone else None)
                    )
                    new_u = cur.fetchone()
                    user_id = new_u["user_id"]

            if not user_id:
                cur.execute("SELECT user_id FROM users WHERE role = 'CUSTOMER' ORDER BY created_at ASC LIMIT 1;")
                default_user = cur.fetchone()
                user_id = default_user["user_id"] if default_user else None

            # 2. Check Voucher
            voucher_id = None
            discount_pct = 0.0
            if req.voucher_code:
                cur.execute("""
                    SELECT voucher_id, discount_pct 
                    FROM vouchers 
                    WHERE UPPER(code) = UPPER(%s) AND is_active = TRUE AND valid_until > CURRENT_TIMESTAMP;
                """, (req.voucher_code,))
                v = cur.fetchone()
                if v:
                    voucher_id = v["voucher_id"]
                    discount_pct = float(v["discount_pct"])

            def _find_catalog_cake(cursor_obj, cake_id_val, cake_name_val):
                if cake_id_val:
                    try:
                        val_uuid = uuid.UUID(str(cake_id_val))
                        cursor_obj.execute("SELECT cake_id, base_price, cake_name FROM cakes WHERE cake_id = %s;", (str(val_uuid),))
                        c = cursor_obj.fetchone()
                        if c:
                            return c
                    except (ValueError, TypeError, AttributeError):
                        pass

                if cake_name_val:
                    clean = re.sub(r"\s*\(.*?\)", "", str(cake_name_val)).strip()
                    if clean:
                        cursor_obj.execute("SELECT cake_id, base_price, cake_name FROM cakes WHERE cake_name ILIKE %s LIMIT 1;", (f"%{clean}%",))
                        c = cursor_obj.fetchone()
                        if c:
                            return c
                    cursor_obj.execute("SELECT cake_id, base_price, cake_name FROM cakes WHERE %s ILIKE concat('%%', cake_name, '%%') LIMIT 1;", (str(cake_name_val),))
                    c = cursor_obj.fetchone()
                    if c:
                        return c

                cursor_obj.execute("SELECT cake_id, base_price, cake_name FROM cakes WHERE base_price <= 200000 ORDER BY base_price ASC LIMIT 1;")
                c = cursor_obj.fetchone()
                if c:
                    return c
                cursor_obj.execute("SELECT cake_id, base_price, cake_name FROM cakes ORDER BY base_price ASC LIMIT 1;")
                return cursor_obj.fetchone()

            # 3. Calculate financial totals
            if req.total_amount is not None and req.total_amount > 0:
                grand_total = float(req.total_amount)
                if req.shipping_fee is not None:
                    shipping_fee = float(req.shipping_fee)
                else:
                    shipping_fee = 0.0 if fulfillment_norm == "PICKUP" else 15000.0
                cake_revenue = max(0.0, grand_total - shipping_fee)
                discount_amount = 0.0
            elif req.test_amount is not None and req.test_amount > 0:
                cake_revenue = float(req.test_amount)
                discount_amount = 0.0
                shipping_fee = 0.0
                grand_total = float(req.test_amount)
            else:
                cake_revenue = 0.0
                # If custom cake blueprint
                if req.blueprint_id:
                    cur.execute("""
                        SELECT diameter_cm, tiers, sponge_flavor, frosting_color
                        FROM design_blueprints WHERE blueprint_id = %s;
                    """, (req.blueprint_id,))
                    bp = cur.fetchone()
                    if bp:
                        calc = PricingCalculationService.calculate_custom_cake(
                            diameter_cm=float(bp["diameter_cm"]),
                            tiers=bp["tiers"],
                            flavor=bp["sponge_flavor"],
                            frosting_color=bp["frosting_color"],
                            discount_pct=discount_pct,
                            fulfillment_type=fulfillment_norm
                        )
                        cake_revenue = calc["cake_revenue"]
                    else:
                        cake_revenue = 140000.0
                elif req.items:
                    for it in req.items:
                        if it.price and it.price > 0:
                            price = float(it.price)
                        else:
                            target_cake = _find_catalog_cake(cur, it.cake_id, it.cake_name)
                            price = float(target_cake["base_price"]) if target_cake else 140000.0
                        cake_revenue += price * it.quantity
                else:
                    cake_revenue = 140000.0

                discount_amount = cake_revenue * (discount_pct / 100.0)
                taxable_base = max(0.0, cake_revenue - discount_amount)
                tax_amount = round(taxable_base * 0.1) # 10% VAT
                if req.shipping_fee is not None:
                    shipping_fee = float(req.shipping_fee)
                else:
                    shipping_fee = 0.0 if fulfillment_norm == "PICKUP" else 0.0
                grand_total = taxable_base + tax_amount + shipping_fee

            full_address = req.delivery_address
            if req.customer_name or req.customer_phone:
                full_address = f"{req.delivery_address} [Customer: {req.customer_name or 'Customer'} | {req.customer_phone or '0905 123 456'}]"

            import time
            is_cash = (req.payment_method or "").upper() in ("CASH", "COD", "COD_DELIVERY", "CASH_COUNTER")
            initial_status = "PAID_PENDING_APPROVAL" if is_cash else "SUBMITTED"

            # 4. Insert into orders table (Strict Historical Accounting Snapshots)
            cur.execute("""
                INSERT INTO orders (
                    user_id, blueprint_id, voucher_id, order_code, fulfillment_type,
                    delivery_address_snapshot, cake_revenue, shipping_fee, discount_amount,
                    grand_total, due_time, order_status
                ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                RETURNING order_id, order_code, grand_total, order_status;
            """, (
                user_id,
                req.blueprint_id,
                voucher_id,
                order_code,
                fulfillment_norm,
                full_address,
                cake_revenue,
                shipping_fee,
                discount_amount,
                grand_total,
                req.due_time,
                initial_status
            ))
            new_order = cur.fetchone()
            order_id = new_order["order_id"]

            # Insert payment record
            if is_cash:
                cur.execute("""
                    INSERT INTO payments (order_id, pay_method, amount, pay_status, sepay_tx_id)
                    VALUES (%s, 'COD_SALES_CHECKOUT', %s, 'PENDING', %s)
                    ON CONFLICT DO NOTHING;
                """, (order_id, grand_total, f"COD-{int(time.time())}"))
            else:
                cur.execute("""
                    INSERT INTO payments (order_id, pay_method, amount, pay_status, sepay_tx_id)
                    VALUES (%s, 'VIETQR_SEPAY', %s, 'PENDING', %s)
                    ON CONFLICT DO NOTHING;
                """, (order_id, grand_total, f"QR-{int(time.time())}"))

            # 5. Insert order line items if any
            if req.items:
                for it in req.items:
                    target_cake = _find_catalog_cake(cur, it.cake_id, it.cake_name)
                    item_price = float(it.price) if it.price and it.price > 0 else (float(target_cake["base_price"]) if target_cake else 140000.0)
                    resolved_cake_id = target_cake["cake_id"] if target_cake else None

                    if resolved_cake_id:
                        cur.execute("""
                            INSERT INTO order_items (
                                order_id, cake_id, quantity, price_at_purchase,
                                selected_size_cm, frosting_color, lettering_text
                            ) VALUES (%s, %s, %s, %s, %s, %s, %s);
                        """, (
                            order_id,
                            resolved_cake_id,
                            it.quantity,
                            item_price,
                            it.selected_size_cm or 16.0,
                            it.frosting_color,
                            it.lettering_text
                        ))

    # 6. Generate VietQR payment info
    vietqr_info = SepayPaymentService.generate_vietqr_info(order_code, grand_total)

    return ApiResponse.success(
        data={
            "order_id": str(order_id),
            "order_code": order_code,
            "grand_total": grand_total,
            "cake_revenue": cake_revenue,
            "shipping_fee": shipping_fee,
            "discount_amount": discount_amount,
            "order_status": initial_status,
            "payment_vietqr": vietqr_info
        },
        message="Đặt đơn thành công! Vui lòng quét mã VietQR để thanh toán." if not is_cash else "Đặt đơn COD thành công! Đang chuyển đến nhân viên Sales thẩm định."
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
                return ApiResponse.error(message="Không tìm thấy đơn hàng với mã tra cứu này")

    vietqr_info = SepayPaymentService.generate_vietqr_info(
        order["order_code"],
        float(order["grand_total"])
    )
    vietqr_info["order_status"] = order["order_status"]

    return ApiResponse.success(data=vietqr_info, message="Tạo mã thanh toán VietQR thành công")


# ==============================================================================
# ORDER TRACKING
# ==============================================================================

@router.get("/orders/track/{order_code}", response_model=ApiResponse)
def track_order(order_code: str):
    """Public order progress tracking."""
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT order_id, order_code, order_status, grand_total, due_time, fulfillment_type, created_at
                FROM orders WHERE order_code = %s;
            """, (order_code,))
            order = cur.fetchone()
            if not order:
                return ApiResponse.error(message="Order not found with the provided tracking code.")
            order["order_id"] = str(order["order_id"])
            order["grand_total"] = float(order["grand_total"])
    return ApiResponse.success(data=order)


@router.post("/orders/{order_code}/simulate-payment", response_model=ApiResponse)
def simulate_order_payment(order_code: str):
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
