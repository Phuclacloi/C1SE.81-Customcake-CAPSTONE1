from decimal import Decimal, ROUND_HALF_UP
from datetime import date, datetime, timezone, timedelta
from typing import Optional, List, Dict, Any
from app.core.database import get_db

VN_TZ = timezone(timedelta(hours=7))


def log_system_audit(
    actor_name: str,
    actor_role: str,
    action_category: str,
    action_title: str,
    target_ref: str,
    details: str,
    severity: str = "INFO",
    ip_address: str = "127.0.0.1",
) -> None:
    try:
        with get_db() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    INSERT INTO audit_logs (actor_name, actor_role, action_category, action_title, target_ref, details, severity, ip_address)
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s);
                    """,
                    (actor_name, actor_role, action_category, action_title, target_ref, details, severity, ip_address),
                )
    except Exception:
        pass


class PricingCalculationService:
    BASE_SPONGE_PRICES: Dict[int, Decimal] = {
        16: Decimal("100000"),
        18: Decimal("110000"),
        20: Decimal("120000"),
        22: Decimal("130000"),
        24: Decimal("140000"),
        26: Decimal("150000"),
        28: Decimal("160000"),
        30: Decimal("170000"),
    }

    TIER_MULTIPLIERS: Dict[int, Decimal] = {
        1: Decimal("1.00"),
        2: Decimal("1.15"),
        3: Decimal("1.25"),
    }

    TIER_SURCHARGES: Dict[int, Decimal] = {
        1: Decimal("0"),
        2: Decimal("20000"),
        3: Decimal("30000"),
    }

    FLAVOR_SURCHARGE: Dict[str, Decimal] = {
        "Vanille de Madagascar": Decimal("0"),
        "Vanilla Bean": Decimal("0"),
        "Valrhona Chocolate 70%": Decimal("10000"),
        "Red Velvet & Cream Cheese": Decimal("10000"),
        "Red Velvet": Decimal("10000"),
        "Kyoto Uji Matcha Organic": Decimal("10000"),
        "Matcha": Decimal("10000"),
        "Earl Grey Lavender Infusion": Decimal("10000"),
        "Salted Caramel": Decimal("10000"),
    }

    FROSTING_SURCHARGE: Dict[str, Decimal] = {
        "Butter Cream": Decimal("0"),
        "Pure White": Decimal("0"),
        "Blush Pink": Decimal("5000"),
        "Pastel Rose": Decimal("5000"),
        "Ruby Red": Decimal("5000"),
        "Peach Apricot": Decimal("5000"),
        "Pastel Lemon": Decimal("5000"),
        "Fresh Mint": Decimal("5000"),
        "Sage Green": Decimal("5000"),
        "Sky Blue": Decimal("5000"),
        "Baby Lavender": Decimal("5000"),
        "Dusty Lilac": Decimal("5000"),
        "Soft Ganache": Decimal("10000"),
        "Royal Burgundy": Decimal("10000"),
        "Gold Leaf Dust": Decimal("15000"),
    }

    LETTERING_SURCHARGE = Decimal("0")
    FREE_DELIVERY_RADIUS_KM = Decimal("2.0")
    MAX_DELIVERY_RADIUS_KM = Decimal("10.0")
    STANDARD_DELIVERY_FEE = Decimal("15000")
    SHIPPING_RATE_PER_KM = Decimal("10000")
    FREE_SHIPPING_SUBTOTAL_THRESHOLD = Decimal("500000")
    VAT_RATE = Decimal("0.10")
    MAX_DAILY_WORKSHOP_CAPACITY = 15

    @classmethod
    def load_live_pricing_matrix(cls) -> Dict[str, Any]:
        matrix: Dict[str, Any] = {}
        try:
            with get_db() as conn:
                with conn.cursor() as cur:
                    cur.execute("SELECT setting_value FROM system_settings WHERE setting_key = 'pricing_matrix';")
                    row = cur.fetchone()
                    if row and row.get("setting_value"):
                        matrix = dict(row["setting_value"])
        except Exception:
            pass
        return matrix

    @staticmethod
    def _is_item_active(item: Dict[str, Any]) -> bool:
        val = item.get("active", True)
        if isinstance(val, bool):
            return val
        if val is None:
            return True
        return str(val).strip().lower() not in ("false", "0", "no", "inactive", "off")

    @classmethod
    def _get_live_lookups(cls) -> Dict[str, Any]:
        matrix = cls.load_live_pricing_matrix()
        inactive_sponges = set()
        inactive_frostings = set()

        raw_sizes = matrix.get("sizes")
        if isinstance(raw_sizes, list) and len(raw_sizes) > 0:
            base_prices: Dict[int, Decimal] = {}
            for s in raw_sizes:
                if s.get("diameterCm") is not None and s.get("basePrice") is not None and cls._is_item_active(s):
                    base_prices[int(round(float(s["diameterCm"])))] = Decimal(str(s["basePrice"]))
            if not base_prices:
                base_prices = dict(cls.BASE_SPONGE_PRICES)
        else:
            base_prices = dict(cls.BASE_SPONGE_PRICES)

        raw_tiers = matrix.get("tiers")
        if isinstance(raw_tiers, list) and len(raw_tiers) > 0:
            tier_surcharges: Dict[int, Decimal] = {}
            for t in raw_tiers:
                if t.get("tiers") is not None and t.get("surchargePrice") is not None and cls._is_item_active(t):
                    t_num = int(t["tiers"])
                    if 1 <= t_num <= 3:
                        tier_surcharges[t_num] = Decimal(str(t["surchargePrice"]))
            if not tier_surcharges:
                tier_surcharges = {1: Decimal("0")}
        else:
            tier_surcharges = dict(cls.TIER_SURCHARGES)

        max_active_tiers = min(3, max(tier_surcharges.keys())) if tier_surcharges else 1

        raw_sponges = matrix.get("sponges")
        if isinstance(raw_sponges, list) and len(raw_sponges) > 0:
            flavor_surcharges: Dict[str, Decimal] = {}
            for sp in raw_sponges:
                if sp.get("name") and sp.get("surchargePrice") is not None:
                    name_str = str(sp["name"]).strip()
                    clean_name = name_str.lower()
                    if cls._is_item_active(sp):
                        flavor_surcharges[name_str] = Decimal(str(sp["surchargePrice"]))
                    else:
                        inactive_sponges.add(clean_name)
        else:
            flavor_surcharges = dict(cls.FLAVOR_SURCHARGE)

        raw_frostings = matrix.get("frostings")
        if isinstance(raw_frostings, list) and len(raw_frostings) > 0:
            frosting_surcharges: Dict[str, Decimal] = {}
            for fr in raw_frostings:
                if fr.get("name") and fr.get("surchargePrice") is not None:
                    name_str = str(fr["name"]).strip()
                    clean_name = name_str.lower()
                    if cls._is_item_active(fr):
                        frosting_surcharges[name_str] = Decimal(str(fr["surchargePrice"]))
                    else:
                        inactive_frostings.add(clean_name)
        else:
            frosting_surcharges = dict(cls.FROSTING_SURCHARGE)

        return {
            "base_prices": base_prices,
            "tier_surcharges": tier_surcharges,
            "max_active_tiers": max_active_tiers,
            "flavor_surcharges": flavor_surcharges,
            "frosting_surcharges": frosting_surcharges,
            "inactive_sponges": list(inactive_sponges),
            "inactive_frostings": list(inactive_frostings),
            "accessories": matrix.get("accessories", []),
        }

    @classmethod
    def calculate_item_unit_price(
        cls,
        size_cm: float = 20.0,
        tiers: int = 1,
        sponge_flavor: str = "Vanille de Madagascar",
        frosting_color: str = "Butter Cream",
        lettering_text: Optional[str] = None,
        base_catalog_price: Optional[Decimal] = None,
    ) -> Dict[str, Any]:
        lookups = cls._get_live_lookups()
        base_prices = lookups["base_prices"]
        tier_surcharges = lookups["tier_surcharges"]
        max_active_tiers = int(lookups.get("max_active_tiers") or 3)
        flavor_surcharges = lookups["flavor_surcharges"]
        frosting_surcharges = lookups["frosting_surcharges"]
        inactive_sponges = lookups.get("inactive_sponges", [])
        inactive_frostings = lookups.get("inactive_frostings", [])

        rounded_size = int(round(size_cm))
        closest_size = min(base_prices.keys(), key=lambda k: abs(k - rounded_size))
        size_base = base_prices[closest_size]

        if base_catalog_price is not None and base_catalog_price > Decimal("0"):
            min_base_size_price = base_prices[min(base_prices.keys())]
            size_delta = max(Decimal("0"), size_base - min_base_size_price)
            part1_base_size = base_catalog_price + size_delta
        else:
            part1_base_size = size_base

        clamped_tiers = max(1, min(max_active_tiers, int(tiers or 1)))
        if clamped_tiers in tier_surcharges:
            part2_tier_surcharge = tier_surcharges[clamped_tiers]
        elif tier_surcharges:
            closest_tier = min(tier_surcharges.keys(), key=lambda k: abs(k - clamped_tiers))
            part2_tier_surcharge = tier_surcharges[closest_tier]
        else:
            part2_tier_surcharge = Decimal("0")
        tier_multiplier = cls.TIER_MULTIPLIERS.get(clamped_tiers, Decimal("1.00"))

        part3_sponge_surcharge = Decimal("0")
        clean_sponge = (sponge_flavor or "").lower().strip()
        is_sponge_inactive = any(
            in_sp == clean_sponge or in_sp in clean_sponge or clean_sponge in in_sp
            for in_sp in inactive_sponges
        )
        if not is_sponge_inactive and clean_sponge:
            exact_hit = next(
                (val for key, val in flavor_surcharges.items() if key.lower().strip() == clean_sponge),
                None,
            )
            if exact_hit is not None:
                part3_sponge_surcharge = exact_hit
            else:
                for key, val in flavor_surcharges.items():
                    k_lower = key.lower().strip()
                    if k_lower in clean_sponge or clean_sponge in k_lower:
                        part3_sponge_surcharge = val
                        break

        part4_frosting_surcharge = Decimal("0")
        if frosting_color and frosting_color.strip():
            clean_frosting = frosting_color.lower().strip()
            is_frosting_inactive = any(
                in_fr == clean_frosting or in_fr in clean_frosting or clean_frosting in in_fr
                for in_fr in inactive_frostings
            )
            if not is_frosting_inactive:
                exact_hit = next(
                    (val for key, val in frosting_surcharges.items() if key.lower().strip() == clean_frosting),
                    None,
                )
                if exact_hit is not None:
                    part4_frosting_surcharge = exact_hit
                else:
                    found = False
                    for key, val in frosting_surcharges.items():
                        k_lower = key.lower().strip()
                        if k_lower in clean_frosting or clean_frosting in k_lower:
                            part4_frosting_surcharge = val
                            found = True
                            break
                    if not found and clean_frosting not in ("butter cream", "pure white", "standard"):
                        part4_frosting_surcharge = Decimal("5000")

        lettering_fee = Decimal("0")
        unit_price = (
            part1_base_size
            + part2_tier_surcharge
            + part3_sponge_surcharge
            + part4_frosting_surcharge
            + lettering_fee
        ).quantize(Decimal("1"), rounding=ROUND_HALF_UP)

        return {
            "base_sponge_price": float(part1_base_size),
            "tier_multiplier": float(tier_multiplier),
            "tier_structural_surcharge": float(part2_tier_surcharge),
            "tiered_sponge_price": float(part1_base_size + part2_tier_surcharge),
            "flavor_surcharge": float(part3_sponge_surcharge),
            "frosting_surcharge": float(part4_frosting_surcharge),
            "lettering_surcharge": float(lettering_fee),
            "unit_price": float(unit_price),
        }

    @classmethod
    def calculate_shipping_fee(
        cls,
        fulfillment_type: str,
        distance_km: float,
        cake_subtotal: Decimal,
    ) -> Dict[str, Any]:
        norm_type = (fulfillment_type or "DELIVERY").upper()
        if norm_type in ("PICKUP", "AT_COUNTER", "COUNTER"):
            return {
                "allowed": True,
                "shipping_fee": Decimal("0"),
                "distance_km": 0.0,
                "free_shipping_applied": True,
                "shipping_note": "Store Pickup at 439 Phan Chau Trinh, Hai Chau, Da Nang (Free).",
            }

        dist = Decimal(str(max(0.0, distance_km)))
        if dist > cls.MAX_DELIVERY_RADIUS_KM:
            return {
                "allowed": False,
                "shipping_fee": Decimal("0"),
                "distance_km": float(dist),
                "free_shipping_applied": False,
                "shipping_note": (
                    f"Distance ({dist:.1f}km) exceeds our maximum 10km refrigerated delivery radius. "
                    "Please switch to Store Pickup."
                ),
            }

        if cake_subtotal >= cls.FREE_SHIPPING_SUBTOTAL_THRESHOLD:
            return {
                "allowed": True,
                "shipping_fee": Decimal("0"),
                "distance_km": float(dist),
                "free_shipping_applied": True,
                "shipping_note": "Free Metro Courier applied for orders from 500,000 VND within 10km.",
            }

        if dist <= cls.FREE_DELIVERY_RADIUS_KM:
            return {
                "allowed": True,
                "shipping_fee": Decimal("0"),
                "distance_km": float(dist),
                "free_shipping_applied": True,
                "shipping_note": f"Free delivery within {cls.FREE_DELIVERY_RADIUS_KM}km of Central Atelier.",
            }

        return {
            "allowed": True,
            "shipping_fee": cls.STANDARD_DELIVERY_FEE,
            "distance_km": float(dist),
            "free_shipping_applied": False,
            "shipping_note": f"Metro Courier ({dist:.1f}km): Standard delivery fee {int(cls.STANDARD_DELIVERY_FEE):,} VND.",
        }

    @classmethod
    def calculate_order_pricing(
        cls,
        diameter_cm: float = 20.0,
        tiers: int = 1,
        sponge_flavor: str = "Vanille de Madagascar",
        frosting_color: str = "Butter Cream",
        lettering_text: Optional[str] = None,
        accessory_ids: Optional[List[str]] = None,
        voucher_code: Optional[str] = None,
        distance_km: float = 0.0,
        fulfillment_type: str = "DELIVERY",
        quantity: int = 1,
        include_vat: bool = False,
    ) -> Dict[str, Any]:
        item_calc = cls.calculate_item_unit_price(
            size_cm=diameter_cm,
            tiers=tiers,
            sponge_flavor=sponge_flavor,
            frosting_color=frosting_color,
            lettering_text=lettering_text,
        )
        qty = max(1, quantity)
        cake_base_total = Decimal(str(item_calc["unit_price"])) * Decimal(str(qty))

        accessories_total = Decimal("0")
        accessory_details: List[Dict[str, Any]] = []
        voucher_id: Optional[str] = None
        discount_pct = Decimal("0")
        discount_amount = Decimal("0")
        voucher_message: Optional[str] = None

        with get_db() as conn:
            with conn.cursor() as cur:
                cake_subtotal = cake_base_total + accessories_total

                if voucher_code and voucher_code.strip():
                    clean_code = voucher_code.strip().upper()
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
                    v_row = cur.fetchone()
                    now_vn = datetime.now(VN_TZ)
                    if not v_row:
                        voucher_message = f"Voucher code '{clean_code}' does not exist."
                    elif not v_row["is_active"]:
                        voucher_message = f"Voucher code '{clean_code}' is currently paused."
                    elif v_row["valid_until"] and v_row["valid_until"] < now_vn:
                        voucher_message = f"Voucher code '{clean_code}' has expired."
                    elif int(v_row["used_count"]) >= int(v_row["usage_limit"]):
                        voucher_message = f"Voucher code '{clean_code}' has reached its maximum redemption limit."
                    elif cake_subtotal < Decimal(str(v_row["min_order_value"])):
                        min_val = float(v_row["min_order_value"])
                        voucher_message = f"Minimum order of {min_val:,.0f} VND required for '{clean_code}'."
                    else:
                        voucher_id = str(v_row["voucher_id"])
                        dtype = str(v_row["discount_type"]).upper()
                        dval = Decimal(str(v_row["discount_value"]))
                        max_disc = Decimal(str(v_row["max_discount_amount"]))
                        if dtype == "FIXED":
                            discount_pct = Decimal("0")
                            discount_amount = min(dval, cake_subtotal)
                            voucher_message = f"Applied {clean_code}: -{float(discount_amount):,.0f} VND"
                        else:
                            discount_pct = dval
                            raw_disc = (cake_subtotal * (discount_pct / Decimal("100"))).quantize(
                                Decimal("1"), rounding=ROUND_HALF_UP
                            )
                            if max_disc > Decimal("0"):
                                discount_amount = min(raw_disc, max_disc)
                            else:
                                discount_amount = raw_disc
                            voucher_message = f"Applied {clean_code} (-{discount_pct:.0f}%): -{float(discount_amount):,.0f} VND"
                else:
                    cake_subtotal = cake_base_total + accessories_total

        shipping_info = cls.calculate_shipping_fee(
            fulfillment_type=fulfillment_type,
            distance_km=distance_km,
            cake_subtotal=cake_subtotal,
        )
        shipping_fee = shipping_info["shipping_fee"]
        taxable_amount = max(Decimal("0"), cake_subtotal - discount_amount)
        vat_amount = (
            (taxable_amount * cls.VAT_RATE).quantize(Decimal("1"), rounding=ROUND_HALF_UP)
            if include_vat
            else Decimal("0")
        )
        grand_total = max(Decimal("0"), taxable_amount + vat_amount + shipping_fee)

        return {
            "status": 1 if shipping_info["allowed"] else 0,
            "delivery_allowed": shipping_info["allowed"],
            "item_breakdown": item_calc,
            "quantity": qty,
            "cake_base_total": float(cake_base_total),
            "accessories": accessory_details,
            "accessories_total": float(accessories_total),
            "cake_revenue": float(cake_subtotal),
            "voucher_id": voucher_id,
            "voucher_code": voucher_code.strip().upper() if voucher_id and voucher_code else None,
            "discount_pct": float(discount_pct),
            "discount_amount": float(discount_amount),
            "voucher_message": voucher_message,
            "vat_amount": float(vat_amount),
            "shipping_fee": float(shipping_fee),
            "free_shipping_applied": shipping_info["free_shipping_applied"],
            "shipping_note": shipping_info["shipping_note"],
            "grand_total": float(grand_total),
        }

    @classmethod
    def check_workshop_capacity(cls, target_date: Optional[date] = None) -> Dict[str, Any]:
        now_vn = datetime.now(VN_TZ)
        check_date = target_date or now_vn.date()
        date_key = check_date.isoformat()

        default_weekday = cls.MAX_DAILY_WORKSHOP_CAPACITY
        default_weekend = 20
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
                    emergency_pause = bool(cfg.get("emergency_pause", False))
                    day_overrides = cfg.get("day_overrides") or {}

                cur.execute(
                    """
                    SELECT COALESCE(SUM(
                        CASE
                            WHEN (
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
                            )
                            ELSE 0
                        END
                    ), 0) as active_count
                    FROM orders o
                    WHERE (o.due_time AT TIME ZONE 'Asia/Ho_Chi_Minh')::date = %s
                      AND o.order_status NOT IN ('CANCELLED', 'REJECTED');
                    """,
                    (check_date,),
                )
                row = cur.fetchone()
                active_count = int(row["active_count"]) if row else 0

        is_weekend = check_date.weekday() in (5, 6)
        max_cap = default_weekend if is_weekend else default_weekday
        is_closed = False

        if date_key in day_overrides:
            ov = day_overrides[date_key]
            if "max_capacity" in ov and ov["max_capacity"] is not None:
                max_cap = int(ov["max_capacity"])
            if "is_closed" in ov:
                is_closed = bool(ov["is_closed"])

        if emergency_pause:
            is_available = False
            remaining = 0
            msg = "Workshop is temporarily paused for new orders by Atelier Administration."
        elif is_closed or max_cap <= 0:
            is_available = False
            remaining = 0
            msg = f"Atelier workshop is closed for baking on {date_key}. Please choose another date."
        else:
            remaining = max(0, max_cap - active_count)
            is_available = remaining > 0
            if is_available:
                msg = f"Workshop has {remaining}/{max_cap} baking slots available on {date_key} (UTC+7)."
            else:
                msg = f"Daily baking capacity reached for {date_key} ({active_count}/{max_cap} cakes). Please select another date."

        return {
            "target_date": date_key,
            "timezone": "Asia/Ho_Chi_Minh (UTC+7)",
            "max_capacity": max_cap,
            "current_active_orders": active_count,
            "remaining_slots": remaining,
            "available_slots": remaining,
            "is_available": is_available,
            "is_closed": is_closed,
            "emergency_pause": emergency_pause,
            "message": msg,
        }

    @classmethod
    def get_catalog_pricing_matrix(cls) -> Dict[str, Any]:
        lookups = cls._get_live_lookups()
        matrix = cls.load_live_pricing_matrix()
        sizes_out = [{**s, "active": cls._is_item_active(s)} for s in (matrix.get("sizes") or [])]
        tiers_out = [{**t, "active": cls._is_item_active(t)} for t in (matrix.get("tiers") or [])]
        sponges_out = [{**sp, "active": cls._is_item_active(sp)} for sp in (matrix.get("sponges") or [])]
        frostings_out = [{**fr, "active": cls._is_item_active(fr)} for fr in (matrix.get("frostings") or [])]
        return {
            "sizes": sizes_out,
            "tiers": tiers_out,
            "sponges": sponges_out,
            "frostings": frostings_out,
            "base_sponge_prices": {str(k): float(v) for k, v in lookups["base_prices"].items()},
            "tier_multipliers": {str(k): float(v) for k, v in cls.TIER_MULTIPLIERS.items()},
            "tier_surcharges": {str(k): float(v) for k, v in lookups["tier_surcharges"].items()},
            "max_active_tiers": lookups["max_active_tiers"],
            "active_tier_numbers": sorted(lookups["tier_surcharges"].keys()),
            "flavor_surcharges": {k: float(v) for k, v in lookups["flavor_surcharges"].items()},
            "frosting_surcharges": {k: float(v) for k, v in lookups["frosting_surcharges"].items()},
            "accessories": lookups["accessories"],
            "matrix": matrix,
            "lettering_surcharge": float(cls.LETTERING_SURCHARGE),
            "shipping_policy": {
                "free_radius_km": float(cls.FREE_DELIVERY_RADIUS_KM),
                "max_radius_km": float(cls.MAX_DELIVERY_RADIUS_KM),
                "standard_delivery_fee_vnd": float(cls.STANDARD_DELIVERY_FEE),
                "rate_per_km_vnd": float(cls.STANDARD_DELIVERY_FEE),
                "free_shipping_subtotal_vnd": float(cls.FREE_SHIPPING_SUBTOTAL_THRESHOLD),
            },
            "max_daily_workshop_capacity": cls.MAX_DAILY_WORKSHOP_CAPACITY,
        }

    @classmethod
    def calculate_custom_cake(
        cls,
        diameter_cm: float = 20.0,
        tiers: int = 1,
        flavor: str = "Vanille de Madagascar",
        frosting_color: str = "Butter Cream",
        distance_km: float = 0.0,
        fulfillment_type: str = "DELIVERY",
        discount_pct: float = 0.0,
        accessory_ids: Optional[List[str]] = None,
        voucher_code: Optional[str] = None,
    ) -> Dict[str, Any]:
        res = cls.calculate_order_pricing(
            diameter_cm=diameter_cm,
            tiers=tiers,
            sponge_flavor=flavor,
            frosting_color=frosting_color,
            accessory_ids=accessory_ids,
            voucher_code=voucher_code,
            distance_km=distance_km or 0.0,
            fulfillment_type=fulfillment_type or "DELIVERY",
        )
        cake_rev = Decimal(str(res["cake_revenue"]))
        if not voucher_code and discount_pct and discount_pct > 0:
            disc_amt = (cake_rev * (Decimal(str(discount_pct)) / Decimal("100"))).quantize(
                Decimal("1"), rounding=ROUND_HALF_UP
            )
            ship_fee = Decimal(str(res["shipping_fee"]))
            grand = max(Decimal("0"), cake_rev - disc_amt) + ship_fee
            res["discount_pct"] = float(discount_pct)
            res["discount_amount"] = float(disc_amt)
            res["grand_total"] = float(grand)
        ib = res["item_breakdown"]
        res["base_sponge_price"] = ib["base_sponge_price"]
        res["tier_surcharge"] = ib["tier_structural_surcharge"]
        res["flavor_surcharge"] = ib["flavor_surcharge"]
        res["frosting_surcharge"] = ib["frosting_surcharge"]
        return res

    @classmethod
    def calculate_5part_dynamic_pricing(
        cls,
        diameter_cm: float = 20.0,
        tiers: int = 1,
        sponge_flavor: str = "Vanille de Madagascar",
        frosting_color: str = "Butter Cream",
        accessories_items: Optional[List[Dict[str, Any]]] = None,
        fulfillment_type: str = "DELIVERY",
        address: Optional[str] = None,
        dest_lat: Optional[float] = None,
        dest_lng: Optional[float] = None,
        distance_km: Optional[float] = None,
        discount_pct: float = 0.0,
        voucher_code: Optional[str] = None,
    ) -> Dict[str, Any]:
        item_calc = cls.calculate_item_unit_price(
            size_cm=diameter_cm,
            tiers=tiers,
            sponge_flavor=sponge_flavor,
            frosting_color=frosting_color,
        )
        acc_total = Decimal("0")
        for acc in accessories_items or []:
            p = Decimal(str(acc.get("price", acc.get("unitPrice", 15000))))
            q = Decimal(str(acc.get("quantity", acc.get("qty", 1))))
            acc_total += p * q

        cake_subtotal = Decimal(str(item_calc["unit_price"])) + acc_total
        res = cls.calculate_order_pricing(
            diameter_cm=diameter_cm,
            tiers=tiers,
            sponge_flavor=sponge_flavor,
            frosting_color=frosting_color,
            voucher_code=voucher_code,
            distance_km=distance_km if distance_km is not None else 2.5,
            fulfillment_type=fulfillment_type or "DELIVERY",
        )
        disc_amt = Decimal(str(res["discount_amount"]))
        if acc_total > Decimal("0"):
            if voucher_code and res.get("discount_pct", 0) > 0:
                disc_amt = (cake_subtotal * (Decimal(str(res["discount_pct"])) / Decimal("100"))).quantize(
                    Decimal("1"), rounding=ROUND_HALF_UP
                )
            elif discount_pct > 0:
                disc_amt = (cake_subtotal * (Decimal(str(discount_pct)) / Decimal("100"))).quantize(
                    Decimal("1"), rounding=ROUND_HALF_UP
                )
        elif not voucher_code and discount_pct > 0:
            disc_amt = (cake_subtotal * (Decimal(str(discount_pct)) / Decimal("100"))).quantize(
                Decimal("1"), rounding=ROUND_HALF_UP
            )

        ship_info = cls.calculate_shipping_fee(
            fulfillment_type=fulfillment_type or "DELIVERY",
            distance_km=distance_km if distance_km is not None else 2.5,
            cake_subtotal=cake_subtotal,
        )
        ship_fee = ship_info["shipping_fee"]
        grand_total = max(Decimal("0"), cake_subtotal - disc_amt) + ship_fee

        line_items = [
            {"name": "Base Sponge Cake", "amount": float(item_calc["base_sponge_price"])},
            {"name": "Tier Structural Surcharge", "amount": float(item_calc["tier_structural_surcharge"])},
            {"name": "Sponge Flavor Surcharge", "amount": float(item_calc["flavor_surcharge"])},
            {"name": "Artisanal Frosting Surcharge", "amount": float(item_calc["frosting_surcharge"])},
            {"name": "Atelier Metro Delivery", "amount": float(ship_fee)},
        ]
        if acc_total > Decimal("0"):
            line_items.append({"name": "Accessories & Decor", "amount": float(acc_total)})

        delivery_warning = None
        if not ship_info["allowed"]:
            dist_val = float(distance_km if distance_km is not None else 0.0)
            delivery_warning = (
                f"Distance ({dist_val:.1f}km) exceeds our maximum 10km refrigerated delivery radius. "
                "Please switch to Store Pickup or update your address."
            )

        return {
            "part1_base_sponge": item_calc["base_sponge_price"],
            "part2_tier_surcharge": item_calc["tier_structural_surcharge"],
            "part3_sponge_flavor": item_calc["flavor_surcharge"],
            "part4_frosting_color": item_calc["frosting_surcharge"],
            "part5_accessories": float(acc_total),
            "base_cake_price": float(item_calc["base_sponge_price"]),
            "tier_surcharge": float(item_calc["tier_structural_surcharge"]),
            "frosting_surcharge": float(item_calc["frosting_surcharge"]),
            "flavor_surcharge": float(item_calc["flavor_surcharge"]),
            "cake_subtotal": float(cake_subtotal),
            "cake_revenue": float(cake_subtotal),
            "discount_pct": float(res.get("discount_pct") or discount_pct),
            "discount_amount": float(disc_amt),
            "voucher_code": res.get("voucher_code") or voucher_code,
            "voucher_message": res.get("voucher_message"),
            "shipping_fee": float(ship_fee),
            "distance_km": ship_info["distance_km"],
            "delivery_allowed": ship_info["allowed"],
            "is_deliverable": ship_info["allowed"],
            "delivery_warning": delivery_warning,
            "shipping_note": ship_info["shipping_note"],
            "line_items": line_items,
            "grand_total": float(grand_total),
        }

