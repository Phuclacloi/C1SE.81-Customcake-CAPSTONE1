import json
import time
import uuid
import calendar
from datetime import datetime, date, timezone, timedelta
from typing import Optional, List, Dict, Any
import httpx
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from pydantic import BaseModel
from app.core.config import settings
from app.core.database import get_db
from app.core.security import require_role, hash_password, verify_password, create_access_token
from app.schemas import ApiResponse, BroadcastNotificationRequest, VoucherCreateRequest
from app.services.pricing_service import PricingCalculationService, log_system_audit, VN_TZ

router = APIRouter()
admin_guard = require_role(["ADMIN"])


class StaffLoginRequest(BaseModel):
    identifier: Optional[str] = None
    username: Optional[str] = None
    email: Optional[str] = None
    password: str


class StaffCreateRequest(BaseModel):
    full_name: Optional[str] = None
    fullName: Optional[str] = None
    email: str
    phone: str = "0905 123 456"
    password: str = "1234565"
    role: str = "SALES"
    staff_code: Optional[str] = None
    staffCode: Optional[str] = None
    workstation: Optional[str] = None
    specialty: Optional[str] = "Atelier Operations"


class StaffUpdateRequest(BaseModel):
    full_name: Optional[str] = None
    fullName: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    password: Optional[str] = None
    role: Optional[str] = None
    staff_code: Optional[str] = None
    staffCode: Optional[str] = None
    workstation: Optional[str] = None
    specialty: Optional[str] = None
    is_active: Optional[bool] = None
    isActive: Optional[bool] = None
    status: Optional[str] = None


class StaffStatusPatchRequest(BaseModel):
    is_active: Optional[bool] = None
    isActive: Optional[bool] = None
    status: Optional[str] = None


class PricingMatrixUpdateRequest(BaseModel):
    sizes: List[Dict[str, Any]]
    tiers: List[Dict[str, Any]]
    sponges: List[Dict[str, Any]]
    frostings: List[Dict[str, Any]]
    accessories: Optional[List[Dict[str, Any]]] = []


class AdminVoucherUpsertRequest(BaseModel):
    code: str
    description: str = ""
    discount_type: Optional[str] = None
    discountType: Optional[str] = None
    discount_value: Optional[float] = None
    discountValue: Optional[float] = None
    min_order_value: Optional[float] = None
    minOrderValue: Optional[float] = None
    min_order_amount: Optional[float] = None
    minOrderAmount: Optional[float] = None
    max_discount_amount: Optional[float] = None
    maxDiscountAmount: Optional[float] = None
    usage_limit: Optional[int] = None
    usageLimit: Optional[int] = None
    valid_from: Optional[str] = None
    validFrom: Optional[str] = None
    valid_until: Optional[str] = None
    validUntil: Optional[str] = None
    is_active: Optional[bool] = None
    isActive: Optional[bool] = None
    status: Optional[str] = None


class VoucherStatusPatchRequest(BaseModel):
    status: Optional[str] = None
    is_active: Optional[bool] = None
    isActive: Optional[bool] = None


class CapacityDayUpdateRequest(BaseModel):
    date_key: Optional[str] = None
    dateKey: Optional[str] = None
    date: Optional[str] = None
    target_date: Optional[str] = None
    max_capacity: Optional[int] = None
    maxCapacity: Optional[int] = None
    is_closed: Optional[bool] = None
    isClosed: Optional[bool] = None


class CapacityDefaultsUpdateRequest(BaseModel):
    default_weekday_max: Optional[int] = None
    defaultWeekdayMax: Optional[int] = None
    weekday_max: Optional[int] = None
    default_weekend_max: Optional[int] = None
    defaultWeekendMax: Optional[int] = None
    weekend_max: Optional[int] = None
    auto_pause_threshold_pct: Optional[int] = None
    apply_to_current_month: Optional[bool] = None
    applyToCurrentMonth: Optional[bool] = None
    year: Optional[int] = None
    month: Optional[int] = None


class EmergencyPauseRequest(BaseModel):
    emergency_pause: Optional[bool] = None
    emergencyPause: Optional[bool] = None
    paused: Optional[bool] = None
    reason: Optional[str] = None


class DrawerUpdateRequest(BaseModel):
    opening_float: Optional[float] = None
    openingFloat: Optional[float] = None
    actual_counted_cash: Optional[float] = None
    actualCountedCash: Optional[float] = None


class AiGatewayConfigRequest(BaseModel):
    proxy_url: Optional[str] = None
    proxyUrl: Optional[str] = None
    api_key: Optional[str] = None
    apiKey: Optional[str] = None
    llm_model: Optional[str] = None
    llmModel: Optional[str] = None
    image_model: Optional[str] = None
    imageModel: Optional[str] = None
    fallback_llm_model: Optional[str] = None
    fallbackLlmModel: Optional[str] = None


def _role_portal_meta(role_db: str) -> Dict[str, str]:
    r = (role_db or "SALES").upper()
    if r == "ADMIN":
        return {
            "role": "ADMIN",
            "frontendRole": "ADMIN",
            "roleBadge": "ADMIN • Atelier Director",
            "shortCode": "AD",
            "redirectPath": "/admin/dashboard",
            "defaultStation": "Executive Atelier Console",
        }
    if r == "KITCHEN":
        return {
            "role": "KITCHEN",
            "frontendRole": "KITCHEN_STAFF",
            "roleBadge": "NV-BEP • Pastry Kitchen",
            "shortCode": "BP",
            "redirectPath": "/kitchen/board",
            "defaultStation": "Station BEP-01 • Deck Oven & Crumb",
        }
    if r == "DECORATOR":
        return {
            "role": "DECORATOR",
            "frontendRole": "DECORATOR",
            "roleBadge": "NV-DECOR • Cake Decorator",
            "shortCode": "DC",
            "redirectPath": "/decorator/board",
            "defaultStation": "Station DEC-01 • Piping & QA Bench",
        }
    return {
        "role": "SALES",
        "frontendRole": "SALES_STAFF",
        "roleBadge": "NV-BH • Sales & Approvals",
        "shortCode": "BH",
        "redirectPath": "/sales/dashboard",
        "defaultStation": "POS-01 • Counter & Online Dispatch",
    }


def _format_staff_row(u: Dict[str, Any]) -> Dict[str, Any]:
    meta = _role_portal_meta(u.get("role", "SALES"))
    name = u.get("full_name") or "Atelier Staff"
    parts = [p[0].upper() for p in name.split() if p]
    initials = "".join(parts[:2]) if parts else "ST"
    uid_str = str(u["user_id"])
    staff_code = u.get("staff_code") or f"{meta['shortCode']}-{uid_str[:4].upper()}"
    return {
        "id": uid_str,
        "user_id": uid_str,
        "staffCode": staff_code,
        "name": name,
        "fullName": name,
        "initials": initials,
        "email": u.get("email") or "",
        "phone": u.get("phone") or "0905 123 456",
        "role": meta["role"],
        "frontendRole": meta["frontendRole"],
        "roleBadge": meta["roleBadge"],
        "redirectPath": meta["redirectPath"],
        "station": u.get("workstation") or meta["defaultStation"],
        "workstation": u.get("workstation") or meta["defaultStation"],
        "specialty": u.get("specialty") or "Artisanal Operations",
        "status": "ACTIVE" if u.get("is_active", True) else "LOCKED",
        "isActive": bool(u.get("is_active", True)),
        "joinedDate": u["created_at"].astimezone(VN_TZ).strftime("%d/%m/%Y") if u.get("created_at") else "01/09/2026",
    }


@router.post("/auth/login", response_model=ApiResponse)
def staff_or_admin_login(req: StaffLoginRequest):
    ident = (req.identifier or req.username or req.email or "").strip()
    pw = req.password.strip()
    if not ident or not pw:
        raise HTTPException(status_code=400, detail="Please enter both workstation username/email and password.")

    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT user_id, full_name, email, password_hash, phone, role, is_active,
                       staff_code, workstation, specialty, created_at
                FROM users
                WHERE role IN ('ADMIN', 'SALES', 'KITCHEN', 'DECORATOR')
                AND (
                      LOWER(email) = LOWER(%s)
                      OR LOWER(COALESCE(staff_code, '')) = LOWER(%s)
                      OR LOWER(SPLIT_PART(email, '@', 1)) = LOWER(%s)
                  )
                ORDER BY CASE WHEN LOWER(email) = LOWER(%s) THEN 0 ELSE 1 END
                LIMIT 1;
                """,
                (ident, ident, ident.split("@")[0], ident),
            )
            u = cur.fetchone()

            if not u:
                raise HTTPException(status_code=401, detail="Staff or Admin account not found. Please check your login identifier.")

            if not u["is_active"]:
                raise HTTPException(status_code=403, detail="This staff workstation account has been locked by Atelier Administration.")

            pw_valid = False
            if u.get("password_hash"):
                pw_valid = verify_password(pw, u["password_hash"])
            elif pw in ("1234565", "123456") and u["email"] in (
                "nguyenhuuphuc@123",
                "admin@customcake.vn",
                "sales@customcake.vn",
                "uyen.ngo@customcake.vn",
                "kitchen@customcake.vn",
                "tuan.pham@customcake.vn",
                "decorator@customcake.vn",
                "linh.dang@customcake.vn",
            ):
                new_hash = hash_password(pw)
                cur.execute("UPDATE users SET password_hash = %s WHERE user_id = %s;", (new_hash, u["user_id"]))
                pw_valid = True

            if not pw_valid:
                raise HTTPException(status_code=401, detail="Invalid workstation password.")

    staff_obj = _format_staff_row(u)
    token = create_access_token({"sub": str(u["user_id"]), "email": u["email"], "role": u["role"]})

    log_system_audit(
        actor_name=staff_obj["fullName"],
        actor_role=staff_obj["role"],
        action_category="AUTH_SECURITY",
        action_title=f"{staff_obj['role']} Workstation Login",
        target_ref=f"Account {staff_obj['email']}",
        details=f"{staff_obj['fullName']} ({staff_obj['roleBadge']}) signed in to {staff_obj['redirectPath']}.",
        severity="INFO",
    )

    return ApiResponse.success(
        data={
            **staff_obj,
            "token": token,
            "access_token": token,
            "token_type": "bearer",
            "staff": staff_obj,
            "redirect_path": staff_obj["redirectPath"],
        },
        message=f"Welcome back, {staff_obj['fullName']} ({staff_obj['roleBadge']}).",
    )

protected_router = APIRouter(dependencies=[Depends(admin_guard)])


@protected_router.get("/dashboard", response_model=ApiResponse)
def get_admin_dashboard():
    now_vn = datetime.now(VN_TZ)
    cap_today = PricingCalculationService.check_workshop_capacity(now_vn.date())

    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT COUNT(*) as settled_count, COALESCE(SUM(p.amount), 0) as net_revenue
                FROM payments p
                JOIN orders o ON p.order_id = o.order_id
                WHERE p.pay_status IN ('SUCCESS', 'PAID')
                  AND o.order_status NOT IN ('CANCELLED', 'REJECTED');
                """
            )
            pay_row = cur.fetchone()
            settled_count = int(pay_row["settled_count"] or 0)
            net_revenue = float(pay_row["net_revenue"] or 0.0)

            cur.execute(
                """
                SELECT COUNT(*) as total_orders,
                       COUNT(CASE WHEN order_status IN (
                           'APPROVED_FOR_PRODUCTION', 'BAKING', 'DECORATING',
                           'READY_FOR_HANDOFF', 'READY_FOR_PICKUP', 'READY_FOR_DELIVERY',
                           'OUT_FOR_DELIVERY', 'DELIVERED', 'COMPLETED', 'COMPLETED_QA'
                       ) THEN 1 END) as cakes_baked,
                       COUNT(CASE WHEN order_status = 'PAID_PENDING_APPROVAL'
                           OR (order_status = 'SUBMITTED' AND EXISTS (
                               SELECT 1 FROM payments pc
                               WHERE pc.order_id = orders.order_id
                                 AND pc.pay_method = 'COD'
                                 AND pc.pay_status = 'PENDING'
                           )) THEN 1 END) as pending_approval,
                       COUNT(CASE WHEN blueprint_id IS NOT NULL THEN 1 END) as custom_count,
                       COUNT(CASE WHEN blueprint_id IS NULL THEN 1 END) as catalog_count
                FROM orders
                WHERE order_status NOT IN ('CANCELLED', 'REJECTED');
                """
            )
            ord_row = cur.fetchone()
            total_orders = int(ord_row["total_orders"] or 0)
            cakes_baked = int(ord_row["cakes_baked"] or 0)
            pending_approval = int(ord_row["pending_approval"] or 0)
            custom_count = int(ord_row["custom_count"] or 0)
            catalog_count = int(ord_row["catalog_count"] or 0)

            cur.execute(
                """
                SELECT role, COUNT(*) as cnt
                FROM users
                WHERE role IN ('ADMIN', 'SALES', 'KITCHEN', 'DECORATOR') AND is_active = TRUE
                GROUP BY role;
                """
            )
            role_counts = {"ADMIN": 0, "SALES": 0, "KITCHEN": 0, "DECORATOR": 0}
            for r in cur.fetchall():
                role_counts[r["role"]] = int(r["cnt"])
            active_staff_total = sum(role_counts.values())

            cur.execute(
                """
                SELECT (p.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date as d,
                       COALESCE(SUM(p.amount), 0) as rev,
                       COUNT(*) as orders_cnt
                FROM payments p
                JOIN orders o ON p.order_id = o.order_id
                WHERE p.pay_status IN ('SUCCESS', 'PAID')
                  AND o.order_status NOT IN ('CANCELLED', 'REJECTED')
                GROUP BY (p.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date
                ORDER BY d ASC;
                """
            )
            daily_rows = cur.fetchall()

            cur.execute(
                """
                SELECT CASE WHEN o.blueprint_id IS NOT NULL THEN 'Custom 2D Studio Cakes' ELSE COALESCE(cat.category_name, 'Counter & Standard Cakes') END as category_name,
                       COUNT(o.order_id) as order_cnt,
                       COALESCE(SUM(o.grand_total), 0) as rev_sum
                FROM orders o
                LEFT JOIN LATERAL (
                    SELECT oi2.cake_id
                    FROM order_items oi2
                    WHERE oi2.order_id = o.order_id
                    ORDER BY (COALESCE(oi2.price_at_purchase, 0) * COALESCE(oi2.quantity, 1)) DESC NULLS LAST
                    LIMIT 1
                ) oi ON TRUE
                LEFT JOIN cakes c ON oi.cake_id = c.cake_id
                LEFT JOIN cake_categories cat ON c.category_id = cat.category_id
                WHERE o.order_status NOT IN ('CANCELLED', 'REJECTED')
                GROUP BY CASE WHEN o.blueprint_id IS NOT NULL THEN 'Custom 2D Studio Cakes' ELSE COALESCE(cat.category_name, 'Counter & Standard Cakes') END
                ORDER BY rev_sum DESC
                LIMIT 5;
                """
            )
            cat_rows = cur.fetchall()

            cur.execute(
                """
                SELECT log_id, actor_name, actor_role, action_category, action_title, target_ref, details, severity, created_at
                FROM audit_logs
                ORDER BY created_at DESC
                LIMIT 8;
                """
            )
            audit_rows = cur.fetchall()

    aov = round(net_revenue / settled_count) if settled_count > 0 else 0

    daily_map = {r["d"].isoformat(): {"rev": float(r["rev"]), "orders": int(r["orders_cnt"])} for r in daily_rows if r.get("d")}

    series_7d = []
    for i in range(6, -1, -1):
        dt = now_vn.date() - timedelta(days=i)
        d_key = dt.isoformat()
        entry = daily_map.get(d_key, {"rev": 0.0, "orders": 0})
        series_7d.append(
            {
                "label": dt.strftime("%a %d/%m"),
                "revenue": round(entry["rev"] / 1000000.0, 2),
                "revenueVnd": entry["rev"],
                "orders": entry["orders"],
            }
        )

    series_30d = []
    for w in range(3, -1, -1):
        w_end = now_vn.date() - timedelta(days=w * 7)
        w_start = w_end - timedelta(days=6)
        rev_sum = 0.0
        ord_sum = 0
        for d_iso, val in daily_map.items():
            d_obj = date.fromisoformat(d_iso)
            if w_start <= d_obj <= w_end:
                rev_sum += val["rev"]
                ord_sum += val["orders"]
        series_30d.append(
            {
                "label": f"{w_start.strftime('%d/%m')}-{w_end.strftime('%d/%m')}",
                "revenue": round(rev_sum / 1000000.0, 2),
                "revenueVnd": rev_sum,
                "orders": ord_sum,
            }
        )

    palette = ["#4C0816", "#92400E", "#2D6A4F", "#C9A45C", "#71594D"]
    total_cat_rev = sum(float(r["rev_sum"] or 0) for r in cat_rows) or 1.0
    category_mix = []
    for idx, r in enumerate(cat_rows):
        rv = float(r["rev_sum"] or 0)
        pct = round((rv / total_cat_rev) * 100)
        category_mix.append(
            {
                "name": r["category_name"],
                "percent": pct,
                "revenue": rv,
                "orders": int(r["order_cnt"] or 0),
                "color": palette[idx % len(palette)],
            }
        )

    recent_events = []
    for a in audit_rows:
        dt = a["created_at"].astimezone(VN_TZ) if a.get("created_at") else now_vn
        diff_mins = max(0, int((now_vn - dt).total_seconds() // 60))
        if diff_mins < 1:
            rel_str = "Just now"
        elif diff_mins < 60:
            rel_str = f"{diff_mins}m ago"
        elif diff_mins < 1440:
            rel_str = f"{diff_mins // 60}h ago"
        else:
            rel_str = dt.strftime("%d/%m %H:%M")

        recent_events.append(
            {
                "id": str(a["log_id"]),
                "actor": f"{a['actor_name']} ({a['actor_role']})",
                "action": f"{a['action_title']} — {a['target_ref']}",
                "details": a["details"],
                "time": rel_str,
                "severity": a["severity"],
                "category": a["action_category"],
            }
        )

    return ApiResponse.success(
        data={
            "net_revenue": net_revenue,
            "settled_count": settled_count,
            "aov": aov,
            "total_orders": total_orders,
            "cakes_baked": cakes_baked,
            "pending_approval": pending_approval,
            "custom_orders_count": custom_count,
            "catalog_orders_count": catalog_count,
            "active_staff_total": active_staff_total,
            "staff_breakdown": role_counts,
            "emergency_pause": bool(cap_today.get("emergency_pause", False)),
            "capacity_today": cap_today,
            "trajectory": {
                "7D": series_7d,
                "30D": series_30d,
            },
            "category_mix": category_mix,
            "recent_events": recent_events,
        },
        message="Admin executive dashboard loaded from PostgreSQL",
    )


@protected_router.get("/users", response_model=ApiResponse)
def list_users(user: dict = Depends(admin_guard)):
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT user_id, full_name, email, phone, role, auth_provider, is_active,
                       staff_code, workstation, specialty, created_at
                FROM users
                ORDER BY created_at DESC;
                """
            )
            rows = cur.fetchall()
            for r in rows:
                r["user_id"] = str(r["user_id"])
    return ApiResponse.success(data=rows, message="Users list retrieved")


@protected_router.get("/staff", response_model=ApiResponse)
def list_staff():
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT user_id, full_name, email, phone, role, auth_provider, is_active,
                       staff_code, workstation, specialty, created_at
                FROM users
                WHERE role IN ('ADMIN', 'SALES', 'KITCHEN', 'DECORATOR')
                ORDER BY 
                    CASE role
                        WHEN 'ADMIN' THEN 1
                        WHEN 'SALES' THEN 2
                        WHEN 'KITCHEN' THEN 3
                        WHEN 'DECORATOR' THEN 4
                        ELSE 5
                    END,
                    created_at ASC;
                """
            )
            rows = cur.fetchall()
    formatted = [_format_staff_row(r) for r in rows]
    return ApiResponse.success(data=formatted, message="Staff roster retrieved")


@protected_router.post("/staff", response_model=ApiResponse)
def create_staff_member(req: StaffCreateRequest):
    role_clean = req.role.strip().upper()
    if role_clean not in ("ADMIN", "SALES", "KITCHEN", "DECORATOR"):
        role_clean = "SALES"
    meta = _role_portal_meta(role_clean)
    email_clean = req.email.strip().lower()
    if not email_clean:
        raise HTTPException(status_code=400, detail="Staff email or login username is required.")

    name_clean = (req.full_name or req.fullName or "").strip()
    if not name_clean:
        raise HTTPException(status_code=400, detail="Staff full name is required.")

    pw_hash = hash_password(req.password.strip() or "1234565")
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT user_id FROM users WHERE LOWER(email) = LOWER(%s) LIMIT 1;", (email_clean,))
            if cur.fetchone():
                raise HTTPException(status_code=400, detail=f"Account '{email_clean}' already exists.")

            new_uid = uuid.uuid4()
            staff_code = req.staff_code or req.staffCode or f"{meta['shortCode']}-{new_uid.hex[:4].upper()}"
            workstation = req.workstation or meta["defaultStation"]

            cur.execute(
                """
                INSERT INTO users (
                    user_id, full_name, email, password_hash, phone, role, auth_provider,
                    is_active, staff_code, workstation, specialty
                )
                VALUES (%s, %s, %s, %s, %s, %s, 'LOCAL', TRUE, %s, %s, %s)
                RETURNING user_id, full_name, email, phone, role, is_active, staff_code, workstation, specialty, created_at;
                """,
                (
                    new_uid,
                    name_clean,
                    email_clean,
                    pw_hash,
                    req.phone.strip(),
                    role_clean,
                    staff_code,
                    workstation,
                    req.specialty or "Atelier Operations",
                ),
            )
            created = cur.fetchone()

    staff_obj = _format_staff_row(created)
    log_system_audit(
        actor_name="Nguyen Huu Phuc",
        actor_role="ADMIN",
        action_category="STAFF_RBAC",
        action_title="Provisioned New Staff Account",
        target_ref=f"{staff_obj['fullName']} ({staff_obj['staffCode']})",
        details=f"Created {staff_obj['roleBadge']} account '{email_clean}' assigned to {staff_obj['workstation']}.",
        severity="SUCCESS",
    )
    return ApiResponse.success(data=staff_obj, message=f"Staff account '{staff_obj['fullName']}' provisioned.")


@protected_router.put("/staff/{user_id}", response_model=ApiResponse)
def update_staff_member(user_id: str, req: StaffUpdateRequest):
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT user_id, full_name, email, phone, role, is_active,
                       staff_code, workstation, specialty, password_hash, created_at
                FROM users
                WHERE user_id::text = %s OR LOWER(email) = LOWER(%s)
                LIMIT 1;
                """,
                (user_id, user_id),
            )
            existing = cur.fetchone()
            if not existing:
                raise HTTPException(status_code=404, detail="Staff member not found.")

            new_role = (req.role or existing["role"]).strip().upper()
            if new_role not in ("ADMIN", "SALES", "KITCHEN", "DECORATOR"):
                new_role = existing["role"]
            meta = _role_portal_meta(new_role)

            name_input = req.full_name or req.fullName
            new_name = name_input.strip() if name_input else existing["full_name"]
            new_email = req.email.strip().lower() if req.email else existing["email"]
            new_phone = req.phone.strip() if req.phone else existing["phone"]
            code_input = req.staff_code or req.staffCode
            new_code = code_input.strip() if code_input else existing["staff_code"]
            new_station = (
                req.workstation.strip()
                if req.workstation
                else (meta["defaultStation"] if new_role != existing["role"] else existing["workstation"])
            )
            new_spec = req.specialty.strip() if req.specialty else existing["specialty"]
            active_input = (
                req.is_active
                if req.is_active is not None
                else (
                    req.isActive
                    if req.isActive is not None
                    else (req.status.upper() == "ACTIVE" if req.status else None)
                )
            )
            new_active = active_input if active_input is not None else existing["is_active"]
            new_pw_hash = hash_password(req.password.strip()) if (req.password and req.password.strip()) else existing["password_hash"]

            cur.execute(
                """
                UPDATE users
                SET full_name = %s, email = %s, phone = %s, role = %s,
                    staff_code = %s, workstation = %s, specialty = %s,
                    is_active = %s, password_hash = %s, updated_at = CURRENT_TIMESTAMP
                WHERE user_id = %s
                RETURNING user_id, full_name, email, phone, role, is_active, staff_code, workstation, specialty, created_at;
                """,
                (
                    new_name,
                    new_email,
                    new_phone,
                    new_role,
                    new_code,
                    new_station,
                    new_spec,
                    new_active,
                    new_pw_hash,
                    existing["user_id"],
                ),
            )
            updated = cur.fetchone()

    staff_obj = _format_staff_row(updated)
    log_system_audit(
        actor_name="Nguyen Huu Phuc",
        actor_role="ADMIN",
        action_category="STAFF_RBAC",
        action_title="Updated Staff Role & Assignment",
        target_ref=f"{staff_obj['fullName']} ({staff_obj['staffCode']})",
        details=f"Updated {staff_obj['fullName']} -> Role: {staff_obj['roleBadge']}, Station: {staff_obj['workstation']}, Portal: {staff_obj['redirectPath']}.",
        severity="INFO",
    )
    return ApiResponse.success(data=staff_obj, message=f"Updated {staff_obj['fullName']} ({staff_obj['roleBadge']}).")


@protected_router.patch("/staff/{user_id}/status", response_model=ApiResponse)
def toggle_staff_status(user_id: str, req: StaffStatusPatchRequest):
    active_val = (
        req.is_active
        if req.is_active is not None
        else (
            req.isActive
            if req.isActive is not None
            else (req.status.upper() == "ACTIVE" if req.status else True)
        )
    )
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                UPDATE users
                SET is_active = %s, updated_at = CURRENT_TIMESTAMP
                WHERE user_id::text = %s
                RETURNING user_id, full_name, email, phone, role, is_active, staff_code, workstation, specialty, created_at;
                """,
                (active_val, user_id),
            )
            updated = cur.fetchone()
            if not updated:
                raise HTTPException(status_code=404, detail="Staff member not found.")

    staff_obj = _format_staff_row(updated)
    state_label = "Unlocked (Active)" if staff_obj["isActive"] else "Locked (Suspended)"
    log_system_audit(
        actor_name="Nguyen Huu Phuc",
        actor_role="ADMIN",
        action_category="STAFF_RBAC",
        action_title=f"Staff Account {state_label}",
        target_ref=f"{staff_obj['fullName']} ({staff_obj['staffCode']})",
        details=f"Changed access state for {staff_obj['fullName']} ({staff_obj['email']}) to {state_label}.",
        severity="WARNING" if not staff_obj["isActive"] else "INFO",
    )
    return ApiResponse.success(data=staff_obj, message=f"{staff_obj['fullName']} is now {state_label}.")


@protected_router.delete("/staff/{user_id}", response_model=ApiResponse)
def delete_staff_member(user_id: str):
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT user_id, full_name, email, role FROM users WHERE user_id::text = %s LIMIT 1;", (user_id,))
            target = cur.fetchone()
            if not target:
                raise HTTPException(status_code=404, detail="Staff member not found.")
            if target["email"] == "nguyenhuuphuc@123":
                raise HTTPException(status_code=400, detail="Cannot delete the primary System Architect Admin account.")

            cur.execute("UPDATE orders SET approved_by_id = NULL WHERE approved_by_id = %s;", (target["user_id"],))
            cur.execute("UPDATE production_tasks SET assigned_staff_id = NULL WHERE assigned_staff_id = %s;", (target["user_id"],))
            cur.execute("DELETE FROM qa_inspections WHERE inspected_by_id = %s;", (target["user_id"],))
            cur.execute("DELETE FROM users WHERE user_id = %s;", (target["user_id"],))

    log_system_audit(
        actor_name="Nguyen Huu Phuc",
        actor_role="ADMIN",
        action_category="STAFF_RBAC",
        action_title="Removed Staff Account",
        target_ref=f"{target['full_name']} ({target['email']})",
        details=f"Deleted staff account {target['full_name']} ({target['role']}).",
        severity="WARNING",
    )
    return ApiResponse.success(data={"deleted_id": str(target["user_id"])}, message=f"Removed {target['full_name']}.")


def _parse_active_flag(val: Any) -> bool:
    if isinstance(val, bool):
        return val
    if val is None:
        return True
    return str(val).strip().lower() not in ("false", "0", "no", "inactive", "off")


@protected_router.get("/pricing", response_model=ApiResponse)
def get_admin_pricing_matrix(response: Response):
    response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate"
    response.headers["Pragma"] = "no-cache"
    matrix = PricingCalculationService.load_live_pricing_matrix()
    return ApiResponse.success(data=matrix, message="Dynamic pricing matrix loaded from PostgreSQL")


@protected_router.put("/pricing", response_model=ApiResponse)
def update_admin_pricing_matrix(req: PricingMatrixUpdateRequest):
    existing_matrix = PricingCalculationService.load_live_pricing_matrix()
    clean_sizes: List[Dict[str, Any]] = []
    for idx, s in enumerate(req.sizes):
        diam = int(round(float(s.get("diameterCm") or 16)))
        b_price = max(0.0, float(s.get("basePrice") or 0))
        item = dict(s)
        item["id"] = str(s.get("id") or f"sz-{diam}-{idx + 1}")
        item["diameterCm"] = diam
        item["basePrice"] = b_price
        item["label"] = str(s.get("label") or f"{diam}cm")
        item["active"] = _parse_active_flag(s.get("active", True))
        clean_sizes.append(item)

    clean_tiers: List[Dict[str, Any]] = []
    for idx, t in enumerate(req.tiers):
        t_num = int(t.get("tiers") or (idx + 1))
        if t_num < 1 or t_num > 2:
            raise HTTPException(
                status_code=400,
                detail=f"Unsupported tier count '{t_num}'. Atelier strictly supports 1 to 2 tiers maximum for structural and delivery safety.",
            )
        s_price = max(0.0, float(t.get("surchargePrice") or 0))
        item = dict(t)
        item["id"] = str(t.get("id") or f"tr-{t_num}")
        item["tiers"] = t_num
        item["surchargePrice"] = s_price
        item["label"] = str(t.get("label") or (f"{t_num} Tier" if t_num == 1 else f"{t_num} Tiers"))
        item["active"] = _parse_active_flag(t.get("active", True))
        clean_tiers.append(item)

    clean_sponges: List[Dict[str, Any]] = []
    for idx, sp in enumerate(req.sponges):
        sp_name = str(sp.get("name") or "").strip()
        if not sp_name:
            continue
        item = dict(sp)
        item["id"] = str(sp.get("id") or f"sp-{uuid.uuid4().hex[:6]}")
        item["name"] = sp_name
        item["surchargePrice"] = max(0.0, float(sp.get("surchargePrice") or 0))
        item["active"] = _parse_active_flag(sp.get("active", True))
        clean_sponges.append(item)

    clean_frostings: List[Dict[str, Any]] = []
    for idx, fr in enumerate(req.frostings):
        fr_name = str(fr.get("name") or "").strip()
        if not fr_name:
            continue
        raw_hex = str(fr.get("hex") or "#FFF8E7").strip()
        if not raw_hex.startswith("#"):
            raw_hex = f"#{raw_hex}"
        item = dict(fr)
        item["id"] = str(fr.get("id") or f"fr-{uuid.uuid4().hex[:6]}")
        item["name"] = fr_name
        item["surchargePrice"] = max(0.0, float(fr.get("surchargePrice") or 0))
        item["hex"] = raw_hex
        item["active"] = _parse_active_flag(fr.get("active", True))
        clean_frostings.append(item)

    preserved_accessories = (
        req.accessories
        if (req.accessories is not None and len(req.accessories) > 0)
        else existing_matrix.get("accessories", [])
    )

    payload: Dict[str, Any] = {
        "sizes": clean_sizes,
        "tiers": clean_tiers,
        "sponges": clean_sponges,
        "frostings": clean_frostings,
    }
    if preserved_accessories:
        payload["accessories"] = preserved_accessories

    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO system_settings (setting_key, setting_value, updated_at)
                VALUES ('pricing_matrix', %s::jsonb, CURRENT_TIMESTAMP)
                ON CONFLICT (setting_key) DO UPDATE
                SET setting_value = EXCLUDED.setting_value, updated_at = CURRENT_TIMESTAMP;
                """,
                (json.dumps(payload),),
            )

    size_summary = ", ".join([f"{s.get('diameterCm')}cm={int(s.get('basePrice', 0)):,}" for s in clean_sizes])
    log_system_audit(
        actor_name="Nguyen Huu Phuc",
        actor_role="ADMIN",
        action_category="PRICING_ENGINE",
        action_title="Published 4-Part Pricing Formula Matrix",
        target_ref="System Pricing Engine",
        details=f"Updated live pricing matrix in PostgreSQL ({size_summary} VND).",
        severity="SUCCESS",
    )
    return ApiResponse.success(data=payload, message="Pricing formulas saved to PostgreSQL and synced to Customer Studio & Checkout.")


@protected_router.get("/vouchers", response_model=ApiResponse)
def list_admin_vouchers():
    now_vn = datetime.now(VN_TZ)
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT voucher_id, code, COALESCE(description, '') as description,
                       COALESCE(discount_type, 'PERCENT') as discount_type,
                       COALESCE(discount_value, discount_pct) as discount_value,
                       discount_pct,
                       COALESCE(min_order_value, 0) as min_order_value,
                       COALESCE(max_discount_amount, 0) as max_discount_amount,
                       COALESCE(usage_limit, 100) as usage_limit,
                       COALESCE(used_count, 0) as used_count,
                       valid_from, valid_until, is_active, created_at
                FROM vouchers
                ORDER BY created_at DESC;
                """
            )
            rows = cur.fetchall()

    result = []
    for r in rows:
        v_until = r.get("valid_until")
        v_from = r.get("valid_from") or r.get("created_at") or now_vn
        is_expired = bool(v_until and v_until < now_vn)
        if not r["is_active"]:
            status_str = "PAUSED"
        elif is_expired or int(r["used_count"]) >= int(r["usage_limit"]):
            status_str = "EXPIRED"
        else:
            status_str = "ACTIVE"

        result.append(
            {
                "id": str(r["voucher_id"]),
                "voucher_id": str(r["voucher_id"]),
                "code": r["code"],
                "description": r["description"] or f"Promotional discount code {r['code']}",
                "discountType": "FIXED" if str(r["discount_type"]).upper() == "FIXED" else "PERCENT",
                "discountValue": float(r["discount_value"]),
                "minOrderValue": float(r["min_order_value"]),
                "minOrderAmount": float(r["min_order_value"]),
                "maxDiscountAmount": float(r["max_discount_amount"]),
                "usageLimit": int(r["usage_limit"]),
                "usedCount": int(r["used_count"]),
                "validFrom": v_from.astimezone(VN_TZ).strftime("%Y-%m-%d") if hasattr(v_from, "astimezone") else "2026-09-01",
                "validUntil": v_until.astimezone(VN_TZ).strftime("%Y-%m-%d") if (v_until and hasattr(v_until, "astimezone")) else "2026-12-31",
                "status": status_str,
                "isActive": bool(r["is_active"]),
            }
        )
    return ApiResponse.success(data=result, message="Vouchers retrieved from PostgreSQL")


@protected_router.post("/vouchers", response_model=ApiResponse)
def create_admin_voucher(req: AdminVoucherUpsertRequest):
    code_clean = req.code.strip().upper()
    if not code_clean:
        raise HTTPException(status_code=400, detail="Voucher code is required.")

    raw_dtype = req.discount_type or req.discountType or "PERCENT"
    dtype = "FIXED" if str(raw_dtype).upper() == "FIXED" else "PERCENT"
    dval = float(req.discount_value if req.discount_value is not None else (req.discountValue if req.discountValue is not None else 10.0))
    dpct = dval if dtype == "PERCENT" else 10.0
    raw_min_order = (
        req.min_order_value
        if req.min_order_value is not None
        else (
            req.minOrderValue
            if req.minOrderValue is not None
            else (req.min_order_amount if req.min_order_amount is not None else req.minOrderAmount)
        )
    )
    min_order = float(raw_min_order if raw_min_order is not None else 100000.0)
    max_disc = float(req.max_discount_amount if req.max_discount_amount is not None else (req.maxDiscountAmount if req.maxDiscountAmount is not None else 50000.0))
    u_limit = int(req.usage_limit if req.usage_limit is not None else (req.usageLimit if req.usageLimit is not None else 100))
    raw_until = req.valid_until or req.validUntil
    raw_from = req.valid_from or req.validFrom
    v_until = f"{raw_until[:10]} 23:59:59+07" if raw_until else "2026-12-31 23:59:59+07"
    v_from = f"{raw_from[:10]} 00:00:00+07" if raw_from else datetime.now(VN_TZ).isoformat()
    active_flag = req.is_active if req.is_active is not None else (req.isActive if req.isActive is not None else (str(req.status).upper() == "ACTIVE" if req.status else True))

    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT voucher_id FROM vouchers WHERE UPPER(code) = %s LIMIT 1;", (code_clean,))
            existing = cur.fetchone()
            if existing:
                cur.execute(
                    """
                    UPDATE vouchers
                    SET description = %s, discount_type = %s, discount_value = %s, discount_pct = %s,
                        min_order_value = %s, max_discount_amount = %s, usage_limit = %s,
                        valid_from = %s::timestamptz, valid_until = %s::timestamptz, is_active = %s
                    WHERE voucher_id = %s
                    RETURNING voucher_id;
                    """,
                    (
                        req.description.strip(),
                        dtype,
                        dval,
                        dpct,
                        min_order,
                        max_disc,
                        u_limit,
                        v_from,
                        v_until,
                        active_flag,
                        existing["voucher_id"],
                    ),
                )
                vid = str(cur.fetchone()["voucher_id"])
            else:
                cur.execute(
                    """
                    INSERT INTO vouchers (
                        code, description, discount_type, discount_value, discount_pct,
                        min_order_value, max_discount_amount, usage_limit, used_count,
                        valid_from, valid_until, is_active
                    )
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s, 0, %s::timestamptz, %s::timestamptz, %s)
                    RETURNING voucher_id;
                    """,
                    (
                        code_clean,
                        req.description.strip(),
                        dtype,
                        dval,
                        dpct,
                        min_order,
                        max_disc,
                        u_limit,
                        v_from,
                        v_until,
                        active_flag,
                    ),
                )
                vid = str(cur.fetchone()["voucher_id"])

    log_system_audit(
        actor_name="Nguyen Huu Phuc",
        actor_role="ADMIN",
        action_category="VOUCHER_PROMO",
        action_title="Created / Updated Voucher Campaign",
        target_ref=f"Code {code_clean}",
        details=f"Voucher {code_clean} ({dtype}: {dval:,.0f}, Min Order: {min_order:,.0f} VND) saved to PostgreSQL.",
        severity="SUCCESS",
    )
    return ApiResponse.success(data={"id": vid, "voucher_id": vid, "code": code_clean}, message=f"Voucher {code_clean} saved.")


@protected_router.put("/vouchers/{voucher_id}", response_model=ApiResponse)
def update_admin_voucher(voucher_id: str, req: AdminVoucherUpsertRequest):
    code_clean = req.code.strip().upper()
    raw_dtype = req.discount_type or req.discountType or "PERCENT"
    dtype = "FIXED" if str(raw_dtype).upper() == "FIXED" else "PERCENT"
    dval = float(req.discount_value if req.discount_value is not None else (req.discountValue if req.discountValue is not None else 10.0))
    dpct = dval if dtype == "PERCENT" else 10.0
    raw_min_order = (
        req.min_order_value
        if req.min_order_value is not None
        else (
            req.minOrderValue
            if req.minOrderValue is not None
            else (req.min_order_amount if req.min_order_amount is not None else req.minOrderAmount)
        )
    )
    min_order = float(raw_min_order if raw_min_order is not None else 100000.0)
    max_disc = float(req.max_discount_amount if req.max_discount_amount is not None else (req.maxDiscountAmount if req.maxDiscountAmount is not None else 50000.0))
    u_limit = int(req.usage_limit if req.usage_limit is not None else (req.usageLimit if req.usageLimit is not None else 100))
    raw_until = req.valid_until or req.validUntil
    raw_from = req.valid_from or req.validFrom
    v_until = f"{raw_until[:10]} 23:59:59+07" if raw_until else "2026-12-31 23:59:59+07"
    v_from = f"{raw_from[:10]} 00:00:00+07" if raw_from else datetime.now(VN_TZ).isoformat()
    active_flag = req.is_active if req.is_active is not None else (req.isActive if req.isActive is not None else (str(req.status).upper() == "ACTIVE" if req.status else True))

    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                UPDATE vouchers
                SET code = %s, description = %s, discount_type = %s, discount_value = %s, discount_pct = %s,
                    min_order_value = %s, max_discount_amount = %s, usage_limit = %s,
                    valid_from = %s::timestamptz, valid_until = %s::timestamptz, is_active = %s
                WHERE voucher_id::text = %s OR UPPER(code) = %s
                RETURNING voucher_id, code;
                """,
                (
                    code_clean,
                    req.description.strip(),
                    dtype,
                    dval,
                    dpct,
                    min_order,
                    max_disc,
                    u_limit,
                    v_from,
                    v_until,
                    active_flag,
                    voucher_id,
                    code_clean,
                ),
            )
            row = cur.fetchone()
            if not row:
                raise HTTPException(status_code=404, detail="Voucher not found.")

    log_system_audit(
        actor_name="Nguyen Huu Phuc",
        actor_role="ADMIN",
        action_category="VOUCHER_PROMO",
        action_title="Updated Voucher Campaign",
        target_ref=f"Code {code_clean}",
        details=f"Modified voucher {code_clean} ({dtype}: {dval:,.0f}, Min Order: {min_order:,.0f} VND).",
        severity="INFO",
    )
    return ApiResponse.success(data={"id": str(row["voucher_id"]), "voucher_id": str(row["voucher_id"]), "code": row["code"]}, message=f"Voucher {code_clean} updated.")


@protected_router.patch("/vouchers/{voucher_id}/toggle", response_model=ApiResponse)
def toggle_admin_voucher(voucher_id: str):
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                UPDATE vouchers
                SET is_active = NOT is_active
                WHERE voucher_id::text = %s OR UPPER(code) = UPPER(%s)
                RETURNING voucher_id, code, is_active;
                """,
                (voucher_id, voucher_id),
            )
            row = cur.fetchone()
            if not row:
                raise HTTPException(status_code=404, detail="Voucher not found.")

    state_str = "ACTIVE" if row["is_active"] else "PAUSED"
    log_system_audit(
        actor_name="Nguyen Huu Phuc",
        actor_role="ADMIN",
        action_category="VOUCHER_PROMO",
        action_title=f"Voucher {state_str}",
        target_ref=f"Code {row['code']}",
        details=f"Toggled voucher {row['code']} status to {state_str}.",
        severity="INFO",
    )
    return ApiResponse.success(
        data={"voucher_id": str(row["voucher_id"]), "code": row["code"], "isActive": row["is_active"], "status": state_str},
        message=f"Voucher {row['code']} is now {state_str}.",
    )


@protected_router.patch("/vouchers/{voucher_id}/status", response_model=ApiResponse)
def patch_admin_voucher_status(voucher_id: str, req: VoucherStatusPatchRequest):
    target_active: Optional[bool] = None
    if req.is_active is not None:
        target_active = bool(req.is_active)
    elif req.isActive is not None:
        target_active = bool(req.isActive)
    elif req.status is not None:
        target_active = str(req.status).strip().upper() == "ACTIVE"

    if target_active is None:
        return toggle_admin_voucher(voucher_id)

    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                UPDATE vouchers
                SET is_active = %s
                WHERE voucher_id::text = %s OR UPPER(code) = UPPER(%s)
                RETURNING voucher_id, code, is_active;
                """,
                (target_active, voucher_id, voucher_id),
            )
            row = cur.fetchone()
            if not row:
                raise HTTPException(status_code=404, detail="Voucher not found.")

    state_str = "ACTIVE" if row["is_active"] else "PAUSED"
    log_system_audit(
        actor_name="Nguyen Huu Phuc",
        actor_role="ADMIN",
        action_category="VOUCHER_PROMO",
        action_title=f"Voucher {state_str}",
        target_ref=f"Code {row['code']}",
        details=f"Changed voucher {row['code']} status to {state_str}.",
        severity="INFO",
    )
    return ApiResponse.success(
        data={"voucher_id": str(row["voucher_id"]), "code": row["code"], "isActive": row["is_active"], "status": state_str},
        message=f"Voucher {row['code']} is now {state_str}.",
    )


@protected_router.delete("/vouchers/{voucher_id}", response_model=ApiResponse)
def delete_admin_voucher(voucher_id: str):
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT voucher_id, code FROM vouchers WHERE voucher_id::text = %s OR UPPER(code) = UPPER(%s) LIMIT 1;", (voucher_id, voucher_id))
            target = cur.fetchone()
            if not target:
                raise HTTPException(status_code=404, detail="Voucher not found.")
            cur.execute("UPDATE orders SET voucher_id = NULL WHERE voucher_id = %s;", (target["voucher_id"],))
            cur.execute("DELETE FROM vouchers WHERE voucher_id = %s;", (target["voucher_id"],))

    log_system_audit(
        actor_name="Nguyen Huu Phuc",
        actor_role="ADMIN",
        action_category="VOUCHER_PROMO",
        action_title="Deleted Voucher Campaign",
        target_ref=f"Code {target['code']}",
        details=f"Deleted voucher {target['code']} from PostgreSQL.",
        severity="WARNING",
    )
    return ApiResponse.success(data={"deleted_id": str(target["voucher_id"])}, message=f"Voucher {target['code']} deleted.")


@protected_router.get("/notifications", response_model=ApiResponse)
def list_admin_notifications():
    now_vn = datetime.now(VN_TZ)
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT notification_id, user_id, title, message, type, link_url, created_at
                FROM notifications
                WHERE user_id IS NULL
                ORDER BY created_at DESC
                LIMIT 50;
                """
            )
            rows = cur.fetchall()
            cur.execute("SELECT COUNT(*) as c FROM users WHERE role = 'CUSTOMER' AND is_active = TRUE;")
            patron_count = int(cur.fetchone()["c"] or 1)

    out = []
    for r in rows:
        dt = r["created_at"].astimezone(VN_TZ) if r.get("created_at") else now_vn
        out.append(
            {
                "id": str(r["notification_id"]),
                "notification_id": str(r["notification_id"]),
                "title": r["title"],
                "message": r["message"],
                "type": (r["type"] or "SYSTEM").upper(),
                "audience": "ALL_PATRONS",
                "linkUrl": r["link_url"] or "/menu",
                "sentAt": dt.strftime("%d/%m/%Y %H:%M"),
                "createdAt": dt.isoformat(),
                "readCount": patron_count,
                "status": "PUBLISHED",
            }
        )
    return ApiResponse.success(data=out, message="Broadcast notifications retrieved")


class AdminNotificationBroadcastRequest(BaseModel):
    title: str
    message: str
    type: str = "PROMO"
    audience: Optional[str] = "ALL_PATRONS"
    link_url: Optional[str] = None
    linkUrl: Optional[str] = None


@protected_router.post("/notifications", response_model=ApiResponse)
@protected_router.post("/notifications/broadcast", response_model=ApiResponse)
def broadcast_notification(req: AdminNotificationBroadcastRequest):
    now_vn = datetime.now(VN_TZ)
    l_url = req.link_url or req.linkUrl or "/menu"
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO notifications (user_id, title, message, type, link_url)
                VALUES (NULL, %s, %s, %s, %s)
                RETURNING notification_id, title, message, type, link_url, created_at;
                """,
                (req.title.strip(), req.message.strip(), req.type.strip().upper(), l_url),
            )
            r = cur.fetchone()

    nid = str(r["notification_id"])
    log_system_audit(
        actor_name="Nguyen Huu Phuc",
        actor_role="ADMIN",
        action_category="NOTIFICATION_BROADCAST",
        action_title="Dispatched Storefront Bell Broadcast",
        target_ref=r["title"],
        details=f"Broadcasted '{r['title']}' ({r['type']}) to Customer Storefront bell popover -> {r['link_url']}.",
        severity="SUCCESS",
    )
    return ApiResponse.success(
        data={
            "id": nid,
            "notification_id": nid,
            "title": r["title"],
            "message": r["message"],
            "type": r["type"],
            "linkUrl": r["link_url"],
            "sentAt": now_vn.strftime("%d/%m/%Y %H:%M"),
            "createdAt": now_vn.isoformat(),
        },
        message="Broadcast notification published to Customer bell menu.",
    )


@protected_router.delete("/notifications/{notification_id}", response_model=ApiResponse)
def delete_admin_notification(notification_id: str):
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("DELETE FROM notifications WHERE notification_id::text = %s RETURNING notification_id, title;", (notification_id,))
            deleted = cur.fetchone()
            if not deleted:
                raise HTTPException(status_code=404, detail="Notification not found.")

    log_system_audit(
        actor_name="Nguyen Huu Phuc",
        actor_role="ADMIN",
        action_category="NOTIFICATION_BROADCAST",
        action_title="Removed Broadcast Notification",
        target_ref=deleted["title"],
        details=f"Deleted broadcast notification '{deleted['title']}'.",
        severity="INFO",
    )
    return ApiResponse.success(data={"deleted_id": str(deleted["notification_id"])}, message="Broadcast notification deleted.")


@protected_router.get("/capacity", response_model=ApiResponse)
def get_admin_capacity_calendar(
    year: Optional[int] = Query(None),
    month: Optional[int] = Query(None),
):
    now_vn = datetime.now(VN_TZ)
    y = year or now_vn.year
    m = month or now_vn.month
    _, days_in_month = calendar.monthrange(y, m)
    first_weekday_sun0 = (date(y, m, 1).weekday() + 1) % 7

    default_weekday = 15
    default_weekend = 20
    auto_pause_threshold_pct = 100
    emergency_pause = False
    day_overrides: Dict[str, Any] = {}

    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT setting_value FROM system_settings WHERE setting_key = 'capacity_config';")
            cfg_row = cur.fetchone()
            if cfg_row and cfg_row.get("setting_value"):
                cfg = cfg_row["setting_value"]
                default_weekday = int(cfg.get("default_weekday_max", 15))
                default_weekend = int(cfg.get("default_weekend_max", 20))
                auto_pause_threshold_pct = int(cfg.get("auto_pause_threshold_pct", 100))
                emergency_pause = bool(cfg.get("emergency_pause", False))
                day_overrides = cfg.get("day_overrides") or {}

            start_date = date(y, m, 1)
            end_date = date(y, m, days_in_month)
            cur.execute(
                """
                SELECT (o.due_time AT TIME ZONE 'Asia/Ho_Chi_Minh')::date as due_date,
                       COUNT(*) as total_all_orders,
                       COALESCE(SUM(CASE WHEN (
                           o.blueprint_id IS NOT NULL
                           OR NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.order_id)
                           OR EXISTS (
                               SELECT 1 FROM order_items oi
                               WHERE oi.order_id = o.order_id
                                 AND COALESCE(oi.item_fulfillment_type, 'PRE_ORDER') = 'PRE_ORDER'
                           )
                       ) THEN GREATEST(
                           1,
                           COALESCE((
                               SELECT SUM(COALESCE(oi2.quantity, 1))
                               FROM order_items oi2
                               WHERE oi2.order_id = o.order_id
                                 AND COALESCE(oi2.item_fulfillment_type, 'PRE_ORDER') = 'PRE_ORDER'
                           ), 0)
                       ) ELSE 0 END), 0) as oven_booked,
                       COUNT(CASE WHEN o.blueprint_id IS NOT NULL THEN 1 END) as custom_cnt,
                       COUNT(CASE WHEN o.blueprint_id IS NULL THEN 1 END) as catalog_cnt
                FROM orders o
                WHERE (o.due_time AT TIME ZONE 'Asia/Ho_Chi_Minh')::date BETWEEN %s AND %s
                  AND o.order_status NOT IN ('CANCELLED', 'REJECTED')
                GROUP BY (o.due_time AT TIME ZONE 'Asia/Ho_Chi_Minh')::date;
                """,
                (start_date, end_date),
            )
            booked_map = {}
            for r in cur.fetchall():
                if r.get("due_date"):
                    booked_map[r["due_date"].isoformat()] = {
                        "booked": int(r["oven_booked"] or 0),
                        "totalAll": int(r["total_all_orders"] or 0),
                        "custom": int(r["custom_cnt"] or 0),
                        "catalog": int(r["catalog_cnt"] or 0),
                    }

    days_list = []
    today_vn_date = now_vn.date()
    for d_num in range(1, days_in_month + 1):
        dt = date(y, m, d_num)
        d_key = dt.isoformat()
        is_wknd = dt.weekday() in (5, 6)
        max_cap = default_weekend if is_wknd else default_weekday
        is_closed = False
        if d_key in day_overrides:
            ov = day_overrides[d_key]
            if ov.get("max_capacity") is not None:
                max_cap = int(ov["max_capacity"])
            if "is_closed" in ov:
                is_closed = bool(ov["is_closed"])

        counts = booked_map.get(d_key, {"booked": 0, "totalAll": 0, "custom": 0, "catalog": 0})
        booked_cnt = counts["booked"]
        remaining_slots = 0 if (emergency_pause or is_closed or max_cap <= 0) else max(0, max_cap - booked_cnt)
        if emergency_pause:
            day_status = "PAUSED"
        elif is_closed or max_cap <= 0:
            day_status = "CLOSED"
        elif booked_cnt >= max_cap:
            day_status = "FULL"
        elif max_cap > 0 and (booked_cnt / max_cap) >= 0.8:
            day_status = "WARNING"
        else:
            day_status = "OPEN"

        days_list.append(
            {
                "day": d_num,
                "dateStr": dt.strftime("%d/%m/%Y"),
                "dateKey": d_key,
                "weekday": dt.strftime("%a"),
                "isWeekend": is_wknd,
                "isToday": d_key == today_vn_date.isoformat(),
                "isPast": dt < today_vn_date,
                "bookedOrders": booked_cnt,
                "totalAllOrders": counts["totalAll"],
                "maxCapacity": max_cap,
                "remainingSlots": remaining_slots,
                "isClosed": is_closed,
                "status": day_status,
                "customCakeCount": counts["custom"],
                "catalogCakeCount": counts["catalog"],
            }
        )

    today_cap = PricingCalculationService.check_workshop_capacity(today_vn_date)
    return ApiResponse.success(
        data={
            "timezone": "Asia/Ho_Chi_Minh (UTC+7)",
            "current_vn_time": now_vn.strftime("%Y-%m-%d %H:%M:%S UTC+7"),
            "today_key": today_vn_date.isoformat(),
            "today_date": today_vn_date.isoformat(),
            "year": y,
            "month": m,
            "month_label": date(y, m, 1).strftime("%B %Y"),
            "first_weekday_offset": first_weekday_sun0,
            "default_weekday_max": default_weekday,
            "default_weekend_max": default_weekend,
            "default_rules": {
                "weekday_max": default_weekday,
                "weekend_max": default_weekend,
                "auto_pause_threshold_pct": auto_pause_threshold_pct,
            },
            "emergency_pause": emergency_pause,
            "today_capacity": today_cap,
            "today_check": today_cap,
            "days": days_list,
        },
        message="Workshop capacity calendar loaded in UTC+7 Vietnam Time",
    )


@protected_router.put("/capacity/day", response_model=ApiResponse)
@protected_router.put("/capacity/override", response_model=ApiResponse)
def update_admin_capacity_day(req: CapacityDayUpdateRequest):
    d_key = (req.date_key or req.dateKey or req.date or req.target_date or datetime.now(VN_TZ).date().isoformat())[:10]
    try:
        target_date = date.fromisoformat(d_key)
    except ValueError:
        raise HTTPException(status_code=400, detail=f"Invalid date format '{d_key}'. Expected YYYY-MM-DD.")
    today_vn = datetime.now(VN_TZ).date()
    if target_date < today_vn:
        raise HTTPException(status_code=400, detail="Cannot modify baking capacity for past dates.")
    m_cap = int(req.max_capacity if req.max_capacity is not None else (req.maxCapacity if req.maxCapacity is not None else 15))
    closed_flag = bool(req.is_closed if req.is_closed is not None else (req.isClosed if req.isClosed is not None else False))
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT setting_value FROM system_settings WHERE setting_key = 'capacity_config';")
            row = cur.fetchone()
            cfg = dict(row["setting_value"]) if (row and row.get("setting_value")) else {
                "default_weekday_max": 15,
                "default_weekend_max": 20,
                "emergency_pause": False,
                "day_overrides": {},
            }
            overrides = dict(cfg.get("day_overrides") or {})
            overrides[d_key] = {
                "max_capacity": 0 if closed_flag else max(0, m_cap),
                "is_closed": closed_flag,
            }
            cfg["day_overrides"] = overrides
            cur.execute(
                """
                INSERT INTO system_settings (setting_key, setting_value, updated_at)
                VALUES ('capacity_config', %s::jsonb, CURRENT_TIMESTAMP)
                ON CONFLICT (setting_key) DO UPDATE
                SET setting_value = EXCLUDED.setting_value, updated_at = CURRENT_TIMESTAMP;
                """,
                (json.dumps(cfg),),
            )

    check = PricingCalculationService.check_workshop_capacity(date.fromisoformat(d_key))
    log_system_audit(
        actor_name="Nguyen Huu Phuc",
        actor_role="ADMIN",
        action_category="CAPACITY_OVERRIDE",
        action_title="Updated Daily Baking Slot Limit (UTC+7)",
        target_ref=f"Date {d_key}",
        details=f"Set capacity for {d_key} to {'CLOSED' if closed_flag else f'{m_cap} cakes/day'} (Current active orders: {check['current_active_orders']}).",
        severity="WARNING" if closed_flag else "INFO",
    )
    return ApiResponse.success(data=check, message=f"Capacity for {d_key} updated.")


@protected_router.put("/capacity/defaults", response_model=ApiResponse)
def update_admin_capacity_defaults(req: CapacityDefaultsUpdateRequest):
    wkday = int(
        req.default_weekday_max
        if req.default_weekday_max is not None
        else (
            req.defaultWeekdayMax
            if req.defaultWeekdayMax is not None
            else (req.weekday_max if req.weekday_max is not None else 15)
        )
    )
    wkend = int(
        req.default_weekend_max
        if req.default_weekend_max is not None
        else (
            req.defaultWeekendMax
            if req.defaultWeekendMax is not None
            else (req.weekend_max if req.weekend_max is not None else 20)
        )
    )
    apply_month = bool(req.apply_to_current_month if req.apply_to_current_month is not None else (req.applyToCurrentMonth if req.applyToCurrentMonth is not None else False))
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT setting_value FROM system_settings WHERE setting_key = 'capacity_config';")
            row = cur.fetchone()
            cfg = dict(row["setting_value"]) if (row and row.get("setting_value")) else {
                "default_weekday_max": 15,
                "default_weekend_max": 20,
                "emergency_pause": False,
                "day_overrides": {},
            }
            cfg["default_weekday_max"] = max(1, wkday)
            cfg["default_weekend_max"] = max(1, wkend)
            if req.auto_pause_threshold_pct is not None:
                cfg["auto_pause_threshold_pct"] = max(10, min(100, int(req.auto_pause_threshold_pct)))
            if apply_month:
                overrides = dict(cfg.get("day_overrides") or {})
                now_vn = datetime.now(VN_TZ)
                y = req.year or now_vn.year
                m = req.month or now_vn.month
                prefix = f"{y:04d}-{m:02d}-"
                for k in list(overrides.keys()):
                    if k.startswith(prefix) and not overrides[k].get("is_closed"):
                        del overrides[k]
                cfg["day_overrides"] = overrides

            cur.execute(
                """
                INSERT INTO system_settings (setting_key, setting_value, updated_at)
                VALUES ('capacity_config', %s::jsonb, CURRENT_TIMESTAMP)
                ON CONFLICT (setting_key) DO UPDATE
                SET setting_value = EXCLUDED.setting_value, updated_at = CURRENT_TIMESTAMP;
                """,
                (json.dumps(cfg),),
            )

    log_system_audit(
        actor_name="Nguyen Huu Phuc",
        actor_role="ADMIN",
        action_category="CAPACITY_OVERRIDE",
        action_title="Updated Default Baking Capacity Thresholds",
        target_ref="Monthly Baking Calendar",
        details=f"Set Mon-Fri default to {wkday} cakes/day and Sat-Sun default to {wkend} cakes/day.",
        severity="INFO",
    )
    return ApiResponse.success(data=cfg, message="Default baking capacity limits updated.")


@protected_router.put("/capacity/emergency-pause", response_model=ApiResponse)
@protected_router.post("/capacity/pause", response_model=ApiResponse)
def toggle_emergency_pause(req: EmergencyPauseRequest):
    pause_flag = bool(
        req.emergency_pause
        if req.emergency_pause is not None
        else (
            req.emergencyPause
            if req.emergencyPause is not None
            else (req.paused if req.paused is not None else False)
        )
    )
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT setting_value FROM system_settings WHERE setting_key = 'capacity_config';")
            row = cur.fetchone()
            cfg = dict(row["setting_value"]) if (row and row.get("setting_value")) else {
                "default_weekday_max": 15,
                "default_weekend_max": 20,
                "emergency_pause": False,
                "day_overrides": {},
            }
            cfg["emergency_pause"] = pause_flag
            cur.execute(
                """
                INSERT INTO system_settings (setting_key, setting_value, updated_at)
                VALUES ('capacity_config', %s::jsonb, CURRENT_TIMESTAMP)
                ON CONFLICT (setting_key) DO UPDATE
                SET setting_value = EXCLUDED.setting_value, updated_at = CURRENT_TIMESTAMP;
                """,
                (json.dumps(cfg),),
            )

    state_txt = "PAUSED (Emergency Intake Halt)" if pause_flag else "OPEN (Normal Order Intake)"
    reason_suffix = f" — {req.reason}" if req.reason else ""
    log_system_audit(
        actor_name="Nguyen Huu Phuc",
        actor_role="ADMIN",
        action_category="CAPACITY_OVERRIDE",
        action_title=f"Store Order Intake {state_txt}",
        target_ref="Global Storefront Checkout",
        details=f"Emergency Store Pause set to {pause_flag}{reason_suffix}.",
        severity="CRITICAL" if pause_flag else "SUCCESS",
    )
    return ApiResponse.success(data=cfg, message=f"Store intake is now {state_txt}.")


@protected_router.get("/revenue", response_model=ApiResponse)
def get_admin_revenue_analytics():
    now_vn = datetime.now(VN_TZ)
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT o.order_id, o.order_code, o.fulfillment_type, o.cake_revenue, o.shipping_fee,
                       o.discount_amount, o.grand_total, o.order_status, o.created_at, o.blueprint_id,
                       COALESCE(u.full_name, 'Valued Customer') as customer_name,
                       COALESCE(u.phone, '0905 123 456') as customer_phone,
                       COALESCE(u.email, '') as customer_email,
                       p.payment_id, p.pay_method, p.pay_status, p.amount as paid_amount, p.sepay_tx_id, p.created_at as paid_at,
                       b.diameter_cm, b.tiers, b.sponge_flavor, b.frosting_color,
                       v.code as voucher_code
                FROM orders o
                LEFT JOIN users u ON o.user_id = u.user_id
                JOIN payments p ON p.order_id = o.order_id AND p.pay_status IN ('SUCCESS', 'PAID')
                LEFT JOIN design_blueprints b ON o.blueprint_id = b.blueprint_id
                LEFT JOIN vouchers v ON o.voucher_id = v.voucher_id
                WHERE o.order_status NOT IN ('CANCELLED', 'REJECTED')
                ORDER BY p.created_at DESC;
                """
            )
            order_rows = cur.fetchall()

            cur.execute(
                """
                SELECT oi.order_id, oi.quantity, oi.price_at_purchase, oi.selected_size_cm, oi.frosting_color,
                       COALESCE(c.cake_name, 'Artisanal Cake') as cake_name,
                       COALESCE(cat.category_name, 'Boutique Cakes') as category_name
                FROM order_items oi
                LEFT JOIN cakes c ON oi.cake_id = c.cake_id
                LEFT JOIN cake_categories cat ON c.category_id = cat.category_id;
                """
            )
            items_by_order: Dict[str, List[Dict[str, Any]]] = {}
            for ir in cur.fetchall():
                oid_k = str(ir["order_id"])
                items_by_order.setdefault(oid_k, []).append(ir)

    settled_orders = []
    gross_revenue = 0.0
    bespoke_revenue = 0.0
    catalog_revenue = 0.0
    bespoke_count = 0
    catalog_count = 0
    cat_agg: Dict[str, Dict[str, Any]] = {}
    weekly_buckets = [
        {"week": "Week 1", "bespokeRevenue": 0.0, "catalogRevenue": 0.0, "totalOrders": 0},
        {"week": "Week 2", "bespokeRevenue": 0.0, "catalogRevenue": 0.0, "totalOrders": 0},
        {"week": "Week 3", "bespokeRevenue": 0.0, "catalogRevenue": 0.0, "totalOrders": 0},
        {"week": "Week 4", "bespokeRevenue": 0.0, "catalogRevenue": 0.0, "totalOrders": 0},
    ]

    for r in order_rows:
        oid_str = str(r["order_id"])
        amt = float(r["paid_amount"] or r["grand_total"] or 0.0)
        gross_revenue += amt
        is_bespoke = r.get("blueprint_id") is not None
        if is_bespoke:
            bespoke_revenue += amt
            bespoke_count += 1
        else:
            catalog_revenue += amt
            catalog_count += 1

        dt = (r.get("paid_at") or r.get("created_at") or now_vn).astimezone(VN_TZ)
        w_idx = min(3, max(0, (dt.day - 1) // 7))
        if is_bespoke:
            weekly_buckets[w_idx]["bespokeRevenue"] += round(amt / 1000000.0, 3)
        else:
            weekly_buckets[w_idx]["catalogRevenue"] += round(amt / 1000000.0, 3)
        weekly_buckets[w_idx]["totalOrders"] += 1

        o_items = items_by_order.get(oid_str, [])
        if is_bespoke:
            diam = int(float(r.get("diameter_cm") or 20))
            trs = int(r.get("tiers") or 1)
            sp_flav = r.get("sponge_flavor") or "Vanille de Madagascar"
            fr_col = r.get("frosting_color") or "Butter Cream"
            calc = PricingCalculationService.calculate_item_unit_price(
                size_cm=diam, tiers=trs, sponge_flavor=sp_flav, frosting_color=fr_col
            )
            cat_name = "Bespoke 2D AI Studio"
            line_items = [
                {
                    "name": f"Bespoke {trs}-Tier {diam}cm ({sp_flav})",
                    "type": "BESPOKE_AI",
                    "qty": 1,
                    "baseSizePrice": calc["base_sponge_price"],
                    "tierSurcharge": calc["tier_structural_surcharge"],
                    "spongeSurcharge": calc["flavor_surcharge"],
                    "frostingSurcharge": calc["frosting_surcharge"],
                    "accessoriesTotal": max(0.0, float(r.get("cake_revenue") or amt) - calc["unit_price"]),
                    "lineTotal": float(r.get("cake_revenue") or amt),
                }
            ]
        elif o_items:
            first_cat = o_items[0].get("category_name") or "Boutique Cakes"
            cat_name = first_cat
            line_items = []
            for it in o_items:
                p_unit = float(it.get("price_at_purchase") or 150000)
                q = int(it.get("quantity") or 1)
                line_items.append(
                    {
                        "name": it.get("cake_name") or "Catalog Cake",
                        "type": "CATALOG",
                        "qty": q,
                        "baseSizePrice": p_unit,
                        "tierSurcharge": 0,
                        "spongeSurcharge": 0,
                        "frostingSurcharge": 0,
                        "accessoriesTotal": 0,
                        "lineTotal": p_unit * q,
                    }
                )
        else:
            cat_name = "Counter & Standard Cakes"
            line_items = [
                {
                    "name": f"Atelier Order #{r['order_code']}",
                    "type": "CATALOG",
                    "qty": 1,
                    "baseSizePrice": float(r.get("cake_revenue") or amt),
                    "tierSurcharge": 0,
                    "spongeSurcharge": 0,
                    "frostingSurcharge": 0,
                    "accessoriesTotal": 0,
                    "lineTotal": float(r.get("cake_revenue") or amt),
                }
            ]

        cat_entry = cat_agg.setdefault(cat_name, {"category": cat_name, "revenueVnd": 0.0, "ordersCount": 0})
        cat_entry["revenueVnd"] += amt
        cat_entry["ordersCount"] += 1

        pm_raw = str(r.get("pay_method") or "VIETQR_SEPAY").upper()
        if "VIETQR" in pm_raw or "SEPAY" in pm_raw:
            pm_label = "VIETQR_SEPAY"
        elif "COUNTER" in str(r.get("fulfillment_type") or "").upper() or "PICKUP" in str(r.get("fulfillment_type") or "").upper():
            pm_label = "COUNTER_CASH"
        else:
            pm_label = "COD"

        o_sub = float(r.get("cake_revenue") or amt)
        o_disc = float(r.get("discount_amount") or 0.0)
        o_ship = float(r.get("shipping_fee") or 0.0)
        o_taxable = max(0.0, o_sub - o_disc)
        o_inc_vat = float(round(o_taxable - (o_taxable / 1.1)))

        settled_orders.append(
            {
                "id": oid_str,
                "orderCode": f"#{r['order_code']}" if not str(r["order_code"]).startswith("#") else r["order_code"],
                "customerName": r["customer_name"],
                "customerPhone": r["customer_phone"],
                "settledAt": dt.strftime("%d/%m/%Y %H:%M"),
                "channel": "BESPOKE_STUDIO" if is_bespoke else ("COUNTER_POS" if "COUNTER" in str(r.get("fulfillment_type") or "").upper() else "WEB_CATALOG"),
                "paymentMethod": pm_label,
                "sepayRef": r.get("sepay_tx_id") or f"TX-{r['order_code'][-4:]}",
                "subtotal": o_sub,
                "includedVat": o_inc_vat,
                "voucherDiscount": o_disc,
                "voucherCode": r.get("voucher_code"),
                "shippingFee": o_ship,
                "netSettled": amt,
                "items": line_items,
            }
        )

    total_count = len(settled_orders)
    aov = round(gross_revenue / total_count) if total_count > 0 else 0
    bespoke_pct = round((bespoke_revenue / gross_revenue) * 100) if gross_revenue > 0 else 0
    catalog_pct = 100 - bespoke_pct if gross_revenue > 0 else 0

    palette = ["#4C0816", "#92400E", "#2D6A4F", "#B45309", "#71594D"]
    cat_list = sorted(cat_agg.values(), key=lambda x: x["revenueVnd"], reverse=True)
    for idx, c_item in enumerate(cat_list):
        c_item["sharePct"] = round((c_item["revenueVnd"] / gross_revenue) * 100, 1) if gross_revenue > 0 else 0.0
        c_item["color"] = palette[idx % len(palette)]

    for wb in weekly_buckets:
        wb["bespokeRevenue"] = round(wb["bespokeRevenue"], 2)
        wb["catalogRevenue"] = round(wb["catalogRevenue"], 2)

    return ApiResponse.success(
        data={
            "gross_revenue": gross_revenue,
            "settled_count": total_count,
            "aov": aov,
            "gross_margin_pct": 64.2,
            "bespoke_revenue": bespoke_revenue,
            "catalog_revenue": catalog_revenue,
            "bespoke_count": bespoke_count,
            "catalog_count": catalog_count,
            "bespoke_share_pct": bespoke_pct,
            "catalog_share_pct": catalog_pct,
            "weekly_revenue": weekly_buckets,
            "category_revenue": cat_list,
            "settled_orders": settled_orders,
        },
        message="Real revenue analytics loaded from PostgreSQL",
    )


@protected_router.get("/settlement", response_model=ApiResponse)
def get_admin_settlement():
    now_vn = datetime.now(VN_TZ)
    opening_float = 2000000.0
    actual_counted_cash: Optional[float] = None

    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT setting_value FROM system_settings WHERE setting_key = 'settlement_drawer';")
            dr_row = cur.fetchone()
            if dr_row and dr_row.get("setting_value"):
                dr = dr_row["setting_value"]
                opening_float = float(dr.get("opening_float", 2000000.0))
                if dr.get("actual_counted_cash") is not None:
                    actual_counted_cash = float(dr["actual_counted_cash"])

            cur.execute(
                """
                SELECT p.payment_id, p.order_id, p.pay_method, p.amount, p.pay_status, p.sepay_tx_id, p.created_at,
                       o.order_code, o.fulfillment_type, o.grand_total, o.order_status,
                       COALESCE(u.full_name, 'Valued Customer') as customer_name,
                       COALESCE(u.phone, '0905 123 456') as customer_phone,
                       EXISTS (
                           SELECT 1 FROM payments ps
                           WHERE ps.order_id = o.order_id AND ps.pay_status IN ('SUCCESS', 'PAID')
                       ) as order_already_settled
                FROM payments p
                JOIN orders o ON p.order_id = o.order_id
                LEFT JOIN users u ON o.user_id = u.user_id
                WHERE o.order_status NOT IN ('CANCELLED', 'REJECTED')
                  AND p.pay_status != 'REFUNDED'
                ORDER BY p.created_at DESC;
                """
            )
            pay_rows = cur.fetchall()

            cur.execute(
                """
                SELECT o.order_id, o.order_code, o.fulfillment_type, o.grand_total, o.order_status, o.created_at,
                       COALESCE(u.full_name, 'Valued Customer') as customer_name,
                       COALESCE(u.phone, '0905 123 456') as customer_phone
                FROM orders o
                LEFT JOIN users u ON o.user_id = u.user_id
                WHERE o.order_status NOT IN ('CANCELLED', 'REJECTED')
                  AND NOT EXISTS (
                    SELECT 1 FROM payments ps WHERE ps.order_id = o.order_id AND ps.pay_status IN ('SUCCESS', 'PAID', 'REFUNDED')
                  )
                  AND NOT EXISTS (
                    SELECT 1 FROM payments pv
                    WHERE pv.order_id = o.order_id
                      AND (UPPER(COALESCE(pv.pay_method, '')) LIKE '%VIETQR%' OR UPPER(COALESCE(pv.pay_method, '')) LIKE '%SEPAY%')
                  )
                  AND (
                    o.order_status IN (
                        'APPROVED_FOR_PRODUCTION', 'BAKING', 'DECORATING',
                        'READY_FOR_HANDOFF', 'READY_FOR_PICKUP', 'READY_FOR_DELIVERY', 'OUT_FOR_DELIVERY'
                    )
                    OR (o.order_status = 'SUBMITTED' AND EXISTS (
                        SELECT 1 FROM payments pc
                        WHERE pc.order_id = o.order_id AND pc.pay_method = 'COD' AND pc.pay_status = 'PENDING'
                    ))
                  )
                ORDER BY o.created_at DESC;
                """
            )
            pending_cod_orders = cur.fetchall()
            real_cod_pending_sum = sum(float(o_row.get("grand_total") or 0.0) for o_row in pending_cod_orders)

    records = []
    seen_order_ids = set()
    sepay_verified_sum = 0.0
    counter_cash_sum = 0.0
    cod_collected_sum = 0.0
    cod_pending_sum = real_cod_pending_sum

    for r in pay_rows:
        dt = r["created_at"].astimezone(VN_TZ) if r.get("created_at") else now_vn
        amt = float(r["amount"] or r["grand_total"] or 0.0)
        pm_raw = str(r.get("pay_method") or "VIETQR_SEPAY").upper()
        tx_ref = r.get("sepay_tx_id") or f"SP-{str(r['payment_id'])[:6].upper()}"
        is_success = str(r.get("pay_status") or "").upper() in ("SUCCESS", "PAID")
        if not is_success and r.get("order_already_settled"):
            # Skip superseded retry attempts for an order that already has a verified SUCCESS payment
            continue
        if not is_success and ("VIETQR" in pm_raw or "SEPAY" in pm_raw) and str(r.get("order_status") or "").upper() == "SUBMITTED":
            # Skip abandoned pre-checkout VietQR attempts so AWAITING_REMITTANCE mirrors real pending COD pipeline
            continue

        seen_order_ids.add(str(r["order_id"]))
        if "VIETQR" in pm_raw or "SEPAY" in pm_raw:
            method_key = "VIETQR_SEPAY"
            status_key = "VERIFIED" if is_success else "AWAITING_REMITTANCE"
            if is_success:
                sepay_verified_sum += amt
            staff_handler = "SePay Webhook Auto-Sync"
            bank_note = f"VPBank • 0909322844 • Memo: {r['order_code'].replace('-', '')}"
        elif str(tx_ref).startswith("COD-") or "DELIVERY" in str(r.get("fulfillment_type") or "").upper():
            method_key = "COD"
            status_key = "REMITTED_TO_SAFE" if is_success else "AWAITING_REMITTANCE"
            if is_success:
                cod_collected_sum += amt
            staff_handler = "Ta Quoc Thong (NV-BH)"
            bank_note = f"Courier COD Handoff • {r['fulfillment_type']}"
        else:
            method_key = "COUNTER_CASH"
            status_key = "DRAWER_COUNTED" if is_success else "AWAITING_REMITTANCE"
            if is_success:
                counter_cash_sum += amt
            staff_handler = "Ta Quoc Thong (NV-BH)"
            bank_note = "POS-01 Counter Cash Drawer"

        records.append(
            {
                "id": str(r["payment_id"]),
                "txRef": str(tx_ref),
                "orderCode": f"#{r['order_code']}" if not str(r["order_code"]).startswith("#") else r["order_code"],
                "customerName": r["customer_name"],
                "customerPhone": r["customer_phone"],
                "timestamp": dt.strftime("%d/%m/%Y %H:%M"),
                "method": method_key,
                "amount": amt,
                "status": status_key,
                "staffHandler": staff_handler,
                "bankAccountOrNote": bank_note,
            }
        )

    for o_row in pending_cod_orders:
        oid_str = str(o_row["order_id"])
        if oid_str in seen_order_ids:
            continue
        dt = o_row["created_at"].astimezone(VN_TZ) if o_row.get("created_at") else now_vn
        o_code = o_row["order_code"]
        records.append(
            {
                "id": f"cod-pending-{oid_str}",
                "txRef": f"COD-DUE-{o_code}",
                "orderCode": f"#{o_code}" if not str(o_code).startswith("#") else o_code,
                "customerName": o_row["customer_name"],
                "customerPhone": o_row["customer_phone"],
                "timestamp": dt.strftime("%d/%m/%Y %H:%M"),
                "method": "COD",
                "amount": float(o_row["grand_total"] or 0.0),
                "status": "AWAITING_REMITTANCE",
                "staffHandler": "Awaiting Handoff / Production",
                "bankAccountOrNote": f"Pipeline COD ({o_row['order_status']}) • {o_row['fulfillment_type']}",
            }
        )

    expected_drawer = opening_float + counter_cash_sum + cod_collected_sum
    if actual_counted_cash is None:
        actual_counted_cash = expected_drawer

    return ApiResponse.success(
        data={
            "sepay_verified_sum": sepay_verified_sum,
            "counter_cash_sum": counter_cash_sum,
            "cod_collected_sum": cod_collected_sum,
            "cod_pending_sum": cod_pending_sum,
            "opening_float": opening_float,
            "expected_drawer_cash": expected_drawer,
            "actual_counted_cash": actual_counted_cash,
            "records": records,
        },
        message="Payment settlement ledger retrieved from PostgreSQL",
    )


@protected_router.put("/settlement/drawer", response_model=ApiResponse)
def update_settlement_drawer(req: DrawerUpdateRequest):
    op_float = float(req.opening_float if req.opening_float is not None else (req.openingFloat if req.openingFloat is not None else 2000000.0))
    raw_counted = req.actual_counted_cash if req.actual_counted_cash is not None else req.actualCountedCash
    payload = {
        "opening_float": op_float,
        "actual_counted_cash": float(raw_counted) if raw_counted is not None else None,
    }
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO system_settings (setting_key, setting_value, updated_at)
                VALUES ('settlement_drawer', %s::jsonb, CURRENT_TIMESTAMP)
                ON CONFLICT (setting_key) DO UPDATE
                SET setting_value = EXCLUDED.setting_value, updated_at = CURRENT_TIMESTAMP;
                """,
                (json.dumps(payload),),
            )

    log_system_audit(
        actor_name="Nguyen Huu Phuc",
        actor_role="ADMIN",
        action_category="PAYMENT_SETTLEMENT",
        action_title="Reconciled Physical Cash Drawer",
        target_ref="Atelier Safe & POS Drawer",
        details=f"Updated drawer opening float to {op_float:,.0f} VND and counted cash to {(raw_counted or 0):,.0f} VND.",
        severity="SUCCESS",
    )
    return ApiResponse.success(data=payload, message="Cash drawer reconciliation saved.")


@protected_router.get("/audit", response_model=ApiResponse)
def get_admin_audit_logs(
    category: Optional[str] = Query(None),
    role: Optional[str] = Query(None),
    severity: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
):
    now_vn = datetime.now(VN_TZ)
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT log_id, actor_name, actor_role, action_category, action_title,
                       target_ref, details, severity, ip_address, created_at
                FROM audit_logs
                ORDER BY created_at DESC
                LIMIT 100;
                """
            )
            rows = cur.fetchall()

    logs = []
    for r in rows:
        dt = r["created_at"].astimezone(VN_TZ) if r.get("created_at") else now_vn
        item = {
            "id": str(r["log_id"]),
            "timestamp": dt.strftime("%Y-%m-%d %H:%M:%S"),
            "actorName": r["actor_name"],
            "actorRole": r["actor_role"],
            "category": r["action_category"],
            "actionTitle": r["action_title"],
            "targetRef": r["target_ref"],
            "details": r["details"],
            "severity": r["severity"],
            "ipAddress": r.get("ip_address") or "127.0.0.1",
        }
        if category and category != "ALL" and item["category"] != category:
            continue
        if role and role != "ALL" and item["actorRole"] != role:
            continue
        if severity and severity != "ALL" and item["severity"] != severity:
            continue
        if search and search.strip():
            q = search.strip().lower()
            if (
                q not in item["actionTitle"].lower()
                and q not in item["actorName"].lower()
                and q not in item["targetRef"].lower()
                and q not in item["details"].lower()
            ):
                continue
        logs.append(item)

    return ApiResponse.success(data=logs, message=f"Loaded {len(logs)} system audit records")


@protected_router.get("/ai-config", response_model=ApiResponse)
def get_admin_ai_config():
    cfg = {
        "proxy_url": "http://127.0.0.1:20128/v1",
        "api_key": "sk-9router-atelier-live",
        "llm_model": "ag/gemini-3.8-flash-high",
        "image_model": "ag/gemini-3.1-flash-image",
        "fallback_llm_model": "gpt-4o-mini",
    }
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT setting_value FROM system_settings WHERE setting_key = 'ai_gateway_config';")
            row = cur.fetchone()
            if row and row.get("setting_value"):
                cfg.update(row["setting_value"])

    ai_base = settings.AI_SERVICE_URL.rstrip("/")
    ai_service_online = False
    try:
        resp = httpx.get(f"{ai_base}/api/v1/ai/ai-config", timeout=2.0)
        if resp.status_code == 200:
            ai_service_online = True
    except Exception:
        ai_service_online = False

    return ApiResponse.success(
        data={
            **cfg,
            "ai_microservice_url": ai_base,
            "ai_service_online": ai_service_online,
        },
        message="9Router AI Gateway configuration retrieved",
    )


@protected_router.put("/ai-config", response_model=ApiResponse)
def update_admin_ai_config(req: AiGatewayConfigRequest):
    p_url = (req.proxy_url or req.proxyUrl or "http://127.0.0.1:20128/v1").strip().rstrip("/")
    a_key = (req.api_key or req.apiKey or "sk-9router-atelier-live").strip()
    l_mod = (req.llm_model or req.llmModel or "ag/gemini-3.8-flash-high").strip()
    i_mod = (req.image_model or req.imageModel or "ag/gemini-3.1-flash-image").strip()
    f_mod = (req.fallback_llm_model or req.fallbackLlmModel or "gpt-4o-mini").strip()
    payload = {
        "proxy_url": p_url,
        "api_key": a_key,
        "llm_model": l_mod,
        "image_model": i_mod,
        "fallback_llm_model": f_mod,
    }
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO system_settings (setting_key, setting_value, updated_at)
                VALUES ('ai_gateway_config', %s::jsonb, CURRENT_TIMESTAMP)
                ON CONFLICT (setting_key) DO UPDATE
                SET setting_value = EXCLUDED.setting_value, updated_at = CURRENT_TIMESTAMP;
                """,
                (json.dumps(payload),),
            )

    synced_to_ai_service = False
    ai_base = settings.AI_SERVICE_URL.rstrip("/")
    try:
        resp = httpx.put(f"{ai_base}/api/v1/ai/ai-config", json=payload, timeout=3.0)
        synced_to_ai_service = resp.status_code == 200
    except Exception:
        synced_to_ai_service = False

    log_system_audit(
        actor_name="Nguyen Huu Phuc",
        actor_role="ADMIN",
        action_category="AI_GATEWAY",
        action_title="Updated 9Router AI Proxy & Key Configuration",
        target_ref=payload["proxy_url"],
        details=f"Updated 9Router endpoint to {payload['proxy_url']} (LLM: {payload['llm_model']}, Image: {payload['image_model']}, Synced to AI service: {synced_to_ai_service}).",
        severity="SUCCESS",
    )
    return ApiResponse.success(
        data={**payload, "synced_to_ai_service": synced_to_ai_service},
        message="9Router AI Gateway configuration saved and pushed to AI Microservice.",
    )


@protected_router.post("/ai-config/test", response_model=ApiResponse)
def test_admin_ai_connection(req: Optional[AiGatewayConfigRequest] = None):
    cfg_resp = get_admin_ai_config()
    if req and (req.proxy_url or req.proxyUrl):
        proxy_url = (req.proxy_url or req.proxyUrl or cfg_resp.data["proxy_url"]).strip().rstrip("/")
        api_key = (req.api_key or req.apiKey or cfg_resp.data["api_key"]).strip()
        llm_model = (req.llm_model or req.llmModel or cfg_resp.data["llm_model"]).strip()
        image_model = (req.image_model or req.imageModel or cfg_resp.data["image_model"]).strip()
        fallback_model = (req.fallback_llm_model or req.fallbackLlmModel or cfg_resp.data["fallback_llm_model"]).strip()
    else:
        proxy_url = cfg_resp.data["proxy_url"]
        api_key = cfg_resp.data["api_key"]
        llm_model = cfg_resp.data["llm_model"]
        image_model = cfg_resp.data["image_model"]
        fallback_model = cfg_resp.data["fallback_llm_model"]

    t0 = time.time()
    reachable = False
    status_code = 0
    models_found: List[str] = []
    detail_msg = ""

    headers = {"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"}
    try:
        resp = httpx.get(f"{proxy_url}/models", headers=headers, timeout=2.0)
        status_code = resp.status_code
        if resp.status_code == 200:
            reachable = True
            body = resp.json()
            if isinstance(body, dict) and isinstance(body.get("data"), list):
                models_found = [str(m.get("id")) for m in body["data"][:12] if m.get("id")]
            detail_msg = "AI Gateway is online and ready."
        else:
            reachable = False
            detail_msg = f"AI Gateway responded with status {resp.status_code}."
    except Exception:
        reachable = False
        status_code = 0
        detail_msg = "AI Gateway is currently offline or unreachable. Please turn on 9Router."

    latency_ms = round((time.time() - t0) * 1000, 1)
    return ApiResponse.success(
        data={
            "reachable": reachable,
            "proxy_url": proxy_url,
            "llm_model": llm_model,
            "http_status": status_code,
            "latency_ms": latency_ms,
            "models_sample": models_found,
            "detail": detail_msg,
        },
        message=detail_msg,
    )


DEFAULT_AI_STUDIO_CONFIG: Dict[str, Dict[str, Any]] = {
    "form": {"enabled": True, "daily_limit": 200, "maintenance_message": ""},
    "voice": {"enabled": True, "daily_limit": 100, "maintenance_message": ""},
    "sketch": {"enabled": True, "daily_limit": 100, "maintenance_message": ""},
}

STUDIO_OPTION_LABELS: Dict[str, str] = {
    "form": "Option 1: Guided Form",
    "voice": "Option 2: Voice & Prompt",
    "sketch": "Option 3: 2D Canvas",
}

_STUDIO_MODE_SQL = """
CASE
    WHEN b.canvas_data->>'mode' = 'SKETCH_CANVAS' OR LOWER(LEFT(COALESCE(s.prompt_text, ''), 9)) = '2d sketch' THEN 'sketch'
    WHEN b.canvas_data->>'mode' = 'PROMPT_VOICE' OR s.voice_stt IS NOT NULL OR LOWER(LEFT(COALESCE(s.prompt_text, ''), 12)) = '[audio input' THEN 'voice'
    ELSE 'form'
END
"""


class StudioOptionControlPatch(BaseModel):
    enabled: Optional[bool] = None
    daily_limit: Optional[int] = None
    dailyLimit: Optional[int] = None
    maintenance_message: Optional[str] = None
    maintenanceMessage: Optional[str] = None


class AiStudioOptionsUpdateRequest(BaseModel):
    form: Optional[StudioOptionControlPatch] = None
    voice: Optional[StudioOptionControlPatch] = None
    sketch: Optional[StudioOptionControlPatch] = None


def _normalize_ai_studio_config(raw: Optional[Dict[str, Any]]) -> Dict[str, Dict[str, Any]]:
    merged: Dict[str, Dict[str, Any]] = {
        k: dict(v) for k, v in DEFAULT_AI_STUDIO_CONFIG.items()
    }
    if not isinstance(raw, dict):
        return merged
    for key in ("form", "voice", "sketch"):
        entry = raw.get(key)
        if not isinstance(entry, dict):
            continue
        if "enabled" in entry and entry["enabled"] is not None:
            merged[key]["enabled"] = bool(entry["enabled"])
        limit_val = entry.get("daily_limit", entry.get("dailyLimit"))
        if limit_val is not None:
            merged[key]["daily_limit"] = max(0, int(limit_val))
        msg_val = entry.get("maintenance_message", entry.get("maintenanceMessage"))
        if msg_val is not None:
            merged[key]["maintenance_message"] = str(msg_val).strip()
    return merged


def _load_ai_studio_config(cur) -> Dict[str, Dict[str, Any]]:
    cur.execute("SELECT setting_value FROM system_settings WHERE setting_key = 'ai_studio_config';")
    row = cur.fetchone()
    raw = row.get("setting_value") if row else None
    return _normalize_ai_studio_config(raw)


def _range_cutoff(range_key: str) -> Optional[datetime]:
    r = (range_key or "7d").strip().lower()
    now_utc = datetime.now(timezone.utc)
    if r == "7d":
        return now_utc - timedelta(days=7)
    if r == "30d":
        return now_utc - timedelta(days=30)
    return None


@protected_router.get("/ai-studio/options", response_model=ApiResponse)
def get_ai_studio_options():
    with get_db() as conn:
        with conn.cursor() as cur:
            cfg = _load_ai_studio_config(cur)
    return ApiResponse.success(data=cfg, message="AI Studio option controls retrieved.")


@protected_router.put("/ai-studio/options", response_model=ApiResponse)
def update_ai_studio_options(req: AiStudioOptionsUpdateRequest):
    with get_db() as conn:
        with conn.cursor() as cur:
            current = _load_ai_studio_config(cur)
            for key in ("form", "voice", "sketch"):
                patch = getattr(req, key, None)
                if patch is None:
                    continue
                if patch.enabled is not None:
                    current[key]["enabled"] = bool(patch.enabled)
                lim = patch.daily_limit if patch.daily_limit is not None else patch.dailyLimit
                if lim is not None:
                    current[key]["daily_limit"] = max(0, int(lim))
                msg = (
                    patch.maintenance_message
                    if patch.maintenance_message is not None
                    else patch.maintenanceMessage
                )
                if msg is not None:
                    current[key]["maintenance_message"] = msg.strip()

            cur.execute(
                """
                INSERT INTO system_settings (setting_key, setting_value, updated_at)
                VALUES ('ai_studio_config', %s::jsonb, CURRENT_TIMESTAMP)
                ON CONFLICT (setting_key) DO UPDATE
                SET setting_value = EXCLUDED.setting_value, updated_at = CURRENT_TIMESTAMP;
                """,
                (json.dumps(current),),
            )

    summary_parts = [
        f"{k}={'ON' if current[k]['enabled'] else 'OFF'}(limit={current[k]['daily_limit']})"
        for k in ("form", "voice", "sketch")
    ]
    log_system_audit(
        actor_name="Nguyen Huu Phuc",
        actor_role="ADMIN",
        action_category="AI_GATEWAY",
        action_title="Updated AI Studio Option Controls",
        target_ref="AI Studio (Form / Voice / Sketch)",
        details="Updated AI Studio option controls: " + ", ".join(summary_parts),
        severity="SUCCESS",
    )
    return ApiResponse.success(data=current, message="AI Studio option controls updated.")


@protected_router.get("/ai-studio/overview", response_model=ApiResponse)
def get_ai_studio_overview(range: str = Query(default="7d")):
    range_norm = range.strip().lower() if range and range.strip().lower() in ("7d", "30d", "all") else "7d"
    cutoff = _range_cutoff(range_norm)

    gateway_cfg = {
        "proxy_url": "http://127.0.0.1:20128/v1",
        "llm_model": "ag/gemini-3.8-flash-high",
        "image_model": "ag/gemini-3.1-flash-image",
        "fallback_llm_model": "gpt-4o-mini",
    }

    with get_db() as conn:
        with conn.cursor() as cur:
            studio_cfg = _load_ai_studio_config(cur)

            cur.execute("SELECT setting_value FROM system_settings WHERE setting_key = 'ai_gateway_config';")
            gw_row = cur.fetchone()
            if gw_row and isinstance(gw_row.get("setting_value"), dict):
                for gk in ("proxy_url", "llm_model", "image_model", "fallback_llm_model"):
                    if gw_row["setting_value"].get(gk):
                        gateway_cfg[gk] = gw_row["setting_value"][gk]

            # Today's session counts (always Asia/Ho_Chi_Minh date, independent of range filter)
            cur.execute(
                f"""
                SELECT mode_key, COUNT(DISTINCT session_id) AS cnt
                FROM (
                    SELECT s.session_id, ({_STUDIO_MODE_SQL}) AS mode_key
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
            today_by_mode = {str(r["mode_key"]): int(r["cnt"] or 0) for r in cur.fetchall()}

            # Range-filtered session + order + payment conversion stats (completed concept sessions only)
            session_where = (
                "WHERE s.concept_img_url IS NOT NULL AND TRIM(s.concept_img_url) <> '' AND s.created_at >= %s"
                if cutoff is not None
                else "WHERE s.concept_img_url IS NOT NULL AND TRIM(s.concept_img_url) <> ''"
            )
            session_params: tuple = (cutoff,) if cutoff is not None else ()
            cur.execute(
                f"""
                SELECT
                    mode_key,
                    COUNT(DISTINCT session_id) AS sessions,
                    COUNT(DISTINCT CASE WHEN order_id IS NOT NULL THEN session_id ELSE NULL END) AS converted_sessions,
                    COUNT(DISTINCT order_id) AS orders_created,
                    COUNT(DISTINCT CASE WHEN is_paid THEN order_id ELSE NULL END) AS orders_paid
                FROM (
                    SELECT
                        s.session_id,
                        ({_STUDIO_MODE_SQL}) AS mode_key,
                        o.order_id,
                        EXISTS (
                            SELECT 1 FROM payments p
                            WHERE p.order_id = o.order_id AND p.pay_status = 'SUCCESS'
                        ) AS is_paid
                    FROM ai_design_sessions s
                    LEFT JOIN design_blueprints b ON b.session_id = s.session_id
                    LEFT JOIN orders o ON o.blueprint_id = b.blueprint_id
                    {session_where}
                ) t
                GROUP BY mode_key;
                """,
                session_params,
            )
            stats_by_mode = {str(r["mode_key"]): r for r in cur.fetchall()}

            # Range-filtered AI_STUDIO rejections & errors from audit_logs
            audit_where = "WHERE action_category = 'AI_STUDIO'"
            audit_params: tuple = ()
            if cutoff is not None:
                audit_where += " AND created_at >= %s"
                audit_params = (cutoff,)

            cur.execute(
                f"""
                SELECT
                    LOWER(COALESCE(target_ref, 'form')) AS mode_key,
                    SUM(CASE WHEN severity = 'WARNING' THEN 1 ELSE 0 END) AS rejections,
                    SUM(CASE WHEN severity = 'ERROR' THEN 1 ELSE 0 END) AS errors
                FROM audit_logs
                {audit_where}
                GROUP BY 1;
                """,
                audit_params,
            )
            audit_by_mode = {str(r["mode_key"]): r for r in cur.fetchall()}

            cur.execute(
                f"""
                SELECT
                    LOWER(COALESCE(target_ref, 'form')) AS mode_key,
                    COALESCE(NULLIF(TRIM(details), ''), action_title) AS reason,
                    COUNT(*) AS cnt
                FROM audit_logs
                {audit_where} AND severity IN ('WARNING', 'ERROR')
                GROUP BY 1, 2
                ORDER BY 1, cnt DESC;
                """,
                audit_params,
            )
            top_reasons_by_mode: Dict[str, List[Dict[str, Any]]] = {}
            for rr in cur.fetchall():
                mk = str(rr["mode_key"])
                bucket = top_reasons_by_mode.setdefault(mk, [])
                if len(bucket) < 5:
                    bucket.append({"reason": str(rr["reason"]), "count": int(rr["cnt"] or 0)})

    ai_base = settings.AI_SERVICE_URL.rstrip("/")
    ai_service_online = False
    try:
        resp = httpx.get(f"{ai_base}/api/v1/ai/ai-config", timeout=1.5)
        ai_service_online = resp.status_code == 200
    except Exception:
        ai_service_online = False

    options_out: Dict[str, Dict[str, Any]] = {}
    total_sessions = 0
    total_today = 0
    total_rejections = 0
    total_converted_sessions = 0
    total_orders_created = 0

    for key in ("form", "voice", "sketch"):
        opt_cfg = studio_cfg[key]
        s_row = stats_by_mode.get(key, {})
        a_row = audit_by_mode.get(key, {})

        sessions_cnt = int(s_row.get("sessions") or 0)
        converted_cnt = int(s_row.get("converted_sessions") or 0)
        orders_created = int(s_row.get("orders_created") or 0)
        orders_paid = int(s_row.get("orders_paid") or 0)
        today_cnt = int(today_by_mode.get(key, 0))
        daily_limit = int(opt_cfg.get("daily_limit", 100))
        remaining_today = max(0, daily_limit - today_cnt)

        rejections = int(a_row.get("rejections") or 0)
        errors = int(a_row.get("errors") or 0)
        attempts = sessions_cnt + rejections
        rejection_rate = round((rejections / attempts) * 100.0, 1) if attempts > 0 else 0.0
        conversion_rate = min(100.0, round((converted_cnt / sessions_cnt) * 100.0, 1)) if sessions_cnt > 0 else 0.0

        options_out[key] = {
            "key": key,
            "label": STUDIO_OPTION_LABELS[key],
            "enabled": bool(opt_cfg.get("enabled", True)),
            "daily_limit": daily_limit,
            "maintenance_message": opt_cfg.get("maintenance_message", ""),
            "today_sessions": today_cnt,
            "remaining_today": remaining_today,
            "sessions": sessions_cnt,
            "rejections": rejections,
            "errors": errors,
            "rejection_rate": rejection_rate,
            "orders_created": orders_created,
            "orders_paid": orders_paid,
            "conversion_rate": conversion_rate,
            "top_rejections": top_reasons_by_mode.get(key, []),
        }

        total_sessions += sessions_cnt
        total_today += today_cnt
        total_rejections += rejections
        total_converted_sessions += converted_cnt
        total_orders_created += orders_created

    overall_conversion_rate = (
        min(100.0, round((total_converted_sessions / total_sessions) * 100.0, 1))
        if total_sessions > 0
        else 0.0
    )

    return ApiResponse.success(
        data={
            "range": range_norm,
            "summary": {
                "total_sessions": total_sessions,
                "today_sessions": total_today,
                "total_rejections": total_rejections,
                "overall_conversion_rate": overall_conversion_rate,
                "ai_service_online": ai_service_online,
                "ai_microservice_url": ai_base,
                "proxy_url": gateway_cfg["proxy_url"],
                "llm_model": gateway_cfg["llm_model"],
                "image_model": gateway_cfg["image_model"],
                "fallback_llm_model": gateway_cfg["fallback_llm_model"],
            },
            "options": options_out,
        },
        message="AI Studio overview loaded.",
    )


@protected_router.get("/ai-studio/sessions", response_model=ApiResponse)
def get_ai_studio_sessions(
    mode: str = Query(default="all"),
    limit: int = Query(default=30, ge=1, le=200),
):
    mode_norm = (mode or "all").strip().lower()
    if mode_norm not in ("all", "form", "voice", "sketch"):
        mode_norm = "all"

    mode_filter_sql = "WHERE s.concept_img_url IS NOT NULL AND TRIM(s.concept_img_url) <> ''"
    params: List[Any] = []
    if mode_norm != "all":
        mode_filter_sql += f" AND ({_STUDIO_MODE_SQL}) = %s"
        params.append(mode_norm)
    params.append(limit)

    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                f"""
                SELECT
                    s.session_id::text AS session_id,
                    ({_STUDIO_MODE_SQL}) AS mode,
                    s.prompt_text,
                    s.voice_stt,
                    s.concept_img_url,
                    COALESCE(u.full_name, 'Guest Patron') AS customer_name,
                    b.diameter_cm,
                    b.tiers,
                    b.sponge_flavor,
                    b.frosting_color,
                    o.order_code,
                    o.order_status,
                    EXISTS (
                        SELECT 1 FROM payments p
                        WHERE p.order_id = o.order_id AND p.pay_status = 'SUCCESS'
                    ) AS paid,
                    s.created_at
                FROM ai_design_sessions s
                LEFT JOIN users u ON u.user_id = s.user_id
                LEFT JOIN design_blueprints b ON b.session_id = s.session_id
                LEFT JOIN orders o ON o.blueprint_id = b.blueprint_id
                {mode_filter_sql}
                ORDER BY s.created_at DESC
                LIMIT %s;
                """,
                tuple(params),
            )
            rows = cur.fetchall()

    sessions_out: List[Dict[str, Any]] = []
    for r in rows:
        mk = str(r.get("mode") or "form")
        dt = r["created_at"].astimezone(VN_TZ) if r.get("created_at") else None
        sessions_out.append(
            {
                "session_id": str(r["session_id"]),
                "mode": mk,
                "mode_label": STUDIO_OPTION_LABELS.get(mk, mk),
                "prompt_text": r.get("prompt_text"),
                "voice_stt": r.get("voice_stt"),
                "concept_img_url": r.get("concept_img_url"),
                "customer_name": r.get("customer_name") or "Guest Patron",
                "diameter_cm": float(r["diameter_cm"]) if r.get("diameter_cm") is not None else None,
                "tiers": int(r["tiers"]) if r.get("tiers") is not None else None,
                "sponge_flavor": r.get("sponge_flavor"),
                "frosting_color": r.get("frosting_color"),
                "order_code": r.get("order_code"),
                "order_status": r.get("order_status"),
                "paid": bool(r.get("paid")),
                "created_at": dt.isoformat() if dt else None,
            }
        )

    return ApiResponse.success(
        data={"sessions": sessions_out, "total": len(sessions_out)},
        message=f"Loaded {len(sessions_out)} AI Studio sessions.",
    )


router.include_router(protected_router)
