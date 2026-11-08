import math
import urllib.request
import json
from decimal import Decimal
from datetime import date, datetime
from typing import Dict, Any, List, Optional, Union
from uuid import UUID
from app.core.database import get_db

# Tọa độ Xưởng bánh Atelier CustomCakeAI: 439 Phan Châu Trinh, Hải Châu, Đà Nẵng
ATELIER_LATITUDE = 16.0592
ATELIER_LONGITUDE = 108.2195
ORIGIN_LAT = 16.0592
ORIGIN_LNG = 108.2195
MAX_DELIVERY_DISTANCE_KM = 10.0
MAX_DAILY_WORKSHOP_CAPACITY = 15


class PricingCalculationService:
    """
    Bộ máy định giá động 5 thành phần (5-Part Dynamic Pricing Engine) & OSRM / Google Maps
    dành cho Atelier Bánh Nghệ Nhân CustomCakeAI (C1SE.81).
    """

    # Bảng giá chuẩn cốt bánh đường kính 12cm
    BASE_PRICE_12CM = Decimal("250000")

    # 1. Base Sponge Cake Price Matrix
    BASE_SPONGE_PRICES = {
        16.0: Decimal("120000"),
        20.0: Decimal("160000"),
        24.0: Decimal("200000"),
        28.0: Decimal("250000"),
    }

    # 2. Hệ số phụ phí số tầng bánh (Structural Tier Multipliers)
    TIER_MULTIPLIERS = {
        1: Decimal("0"),       # 1 tầng: không phụ phí cấu trúc
        2: Decimal("180000"),  # 2 tầng: gia cố trụ chịu lực + công xếp tầng
        3: Decimal("380000"),  # 3 tầng: khung trụ đa điểm nghệ thuật
        4: Decimal("650000"),  # 4 tầng: kết cấu đại tiệc cao cấp
    }
    TIER_SURCHARGE = {
        1: Decimal("0"),
        2: Decimal("40000"),
        3: Decimal("80000"),
        4: Decimal("140000"),
    }

    # 3. Phụ phí vị cốt bánh thượng hạng
    FLAVOR_SURCHARGE = {
        "Vanille de Madagascar": Decimal("0"),
        "Valrhona Chocolate 70%": Decimal("35000"),
        "Kyoto Uji Matcha Organic": Decimal("25000"),
        "Matcha Uji & White Peach": Decimal("45000"),
        "Earl Grey & Bergamot": Decimal("30000"),
        "Earl Grey Lavender Infusion": Decimal("25000"),
        "Red Velvet & Cream Cheese": Decimal("40000"),
        "Passionfruit & Mango Curd": Decimal("35000"),
    }

    # 4. Phụ phí màu kem nghệ thuật thủ công
    FROSTING_SURCHARGE = {
        "Pure White Buttercream": Decimal("0"),
        "Butter Cream": Decimal("0"),
        "Pure White": Decimal("0"),
        "Classic Ivory": Decimal("0"),
        "Blush Pink": Decimal("15000"),
        "Lavender Mist": Decimal("15000"),
        "Sage Green": Decimal("15000"),
        "Sky Blue": Decimal("15000"),
        "Midnight Navy": Decimal("25000"),
        "Ruby Velvet": Decimal("30000"),
        "Champagne Gold": Decimal("35000"),
        "Velvet Burgundy": Decimal("40000"),
        "Deep Navy & Ombre": Decimal("45000"),
        "Pastel Marble Palette": Decimal("50000"),
        "Emerald & Gold Leaf": Decimal("55000"),
    }

    ORIGIN_LAT = 16.0592
    ORIGIN_LNG = 108.2195

    @classmethod
    def get_base_sponge_price(cls, diameter_cm: float) -> Decimal:
        """Determines base sponge price according to size bracket."""
        d = float(diameter_cm)
        if d <= 16.0:
            return cls.BASE_SPONGE_PRICES[16.0]
        elif d <= 20.0:
            return cls.BASE_SPONGE_PRICES[20.0]
        elif d <= 24.0:
            return cls.BASE_SPONGE_PRICES[24.0]
        elif d <= 28.0:
            return cls.BASE_SPONGE_PRICES[28.0]
        else:
            return Decimal(str(int(round(250000.0 * (d / 28.0), -3))))

    @staticmethod
    def calculate_distance_km(
        dest_lat: Optional[float] = None,
        dest_lon: Optional[float] = None,
        manual_km: Optional[float] = None
    ) -> float:
        """
        Tính khoảng cách thực tế từ xưởng bánh (439 Phan Châu Trinh) tới địa chỉ khách.
        Ưu tiên gọi OpenStreetMap OSRM API; nếu mất mạng thì dùng công thức Haversine đường chim bay * 1.35.
        """
        if manual_km is not None and manual_km >= 0:
            return round(manual_km, 2)

        if dest_lat is None or dest_lon is None:
            return 3.0  # Mặc định cự ly nội thành 3km nếu không truyền tọa độ

        # Thử gọi OSRM public API
        try:
            url = (
                f"http://router.project-osrm.org/route/v1/driving/"
                f"{ATELIER_LONGITUDE},{ATELIER_LATITUDE};{dest_lon},{dest_lat}?overview=false"
            )
            req = urllib.request.Request(url, headers={"User-Agent": "CustomCakeAI-OSRM/1.0"})
            with urllib.request.urlopen(req, timeout=2.0) as response:
                if response.status == 200:
                    data = json.loads(response.read().decode())
                    if data.get("routes") and len(data["routes"]) > 0:
                        distance_meters = data["routes"][0]["distance"]
                        return round(distance_meters / 1000.0, 2)
        except Exception:
            pass  # Fallback sang Haversine

        # Haversine Formula (Đường chim bay * hệ số quanh co đường phố 1.35)
        dlat = math.radians(dest_lat - ATELIER_LATITUDE)
        dlon = math.radians(dest_lon - ATELIER_LONGITUDE)
        a = (
            math.sin(dlat / 2) ** 2
            + math.cos(math.radians(ATELIER_LATITUDE))
            * math.cos(math.radians(dest_lat))
            * math.sin(dlon / 2) ** 2
        )
        c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
        straight_km = 6371.0 * c
        road_km = straight_km * 1.35
        return round(road_km, 2)

    @classmethod
    def calculate_google_maps_shipping(
        cls,
        fulfillment_type: str = "DELIVERY",
        distance_km: Optional[float] = None,
        dest_lat: Optional[float] = None,
        dest_lng: Optional[float] = None,
        subtotal: Decimal = Decimal("0")
    ) -> Dict[str, Any]:
        """
        Calculates Google Maps / OSRM delivery fee from 439 Phan Chau Trinh Atelier.
        """
        is_pickup = "PICKUP" in fulfillment_type.upper()
        if is_pickup:
            return {
                "fulfillment_type": "PICKUP",
                "distance_km": 0.0,
                "shipping_fee": Decimal("0"),
                "is_deliverable": True,
                "is_over_10km": False,
                "note": "Counter Self-Pickup at 439 Phan Chau Trinh (No delivery charge)"
            }

        computed_km = float(distance_km or 0.0)
        if (computed_km <= 0.0) and (dest_lat is not None) and (dest_lng is not None):
            computed_km = cls.calculate_distance_km(dest_lat, dest_lng)

        is_over_10km = computed_km > MAX_DELIVERY_DISTANCE_KM
        is_deliverable = not is_over_10km

        if not is_deliverable:
            shipping_fee = Decimal("0")
            note = f"Khoảng cách {computed_km}km vượt quá bán kính bảo đảm chất lượng ({MAX_DELIVERY_DISTANCE_KM}km). Quý khách vui lòng chọn hình thức Nhận tại xưởng."
        elif subtotal >= Decimal("500000"):
            shipping_fee = Decimal("0")
            note = "Complimentary Delivery Privilege for Orders from 500,000 VND"
        elif computed_km <= 3.0:
            shipping_fee = Decimal("15000")
            note = f"Standard Chilled Courier (Within 3.0 km): {computed_km:.1f} km"
        else:
            extra_km = math.ceil(computed_km - 3.0)
            shipping_fee = Decimal("15000") + Decimal(str(extra_km * 5000))
            note = f"Standard Chilled Courier (15k base + 5k/extra km): {computed_km:.1f} km"

        return {
            "fulfillment_type": "DELIVERY",
            "distance_km": computed_km,
            "shipping_fee": shipping_fee,
            "is_deliverable": is_deliverable,
            "is_over_10km": is_over_10km,
            "note": note
        }

    @classmethod
    def calculate_5part_pricing(
        cls,
        diameter_cm: float,
        tiers: int = 1,
        sponge_flavor: str = "Vanille de Madagascar",
        frosting_color: str = "Champagne Gold",
        accessory_ids: Optional[List[UUID]] = None,
        voucher_code: Optional[str] = None,
        delivery_address: Optional[str] = None,
        dest_lat: Optional[float] = None,
        dest_lon: Optional[float] = None,
        distance_km: Optional[float] = None,
        fulfillment_type: str = "DELIVERY"
    ) -> Dict[str, Any]:
        """
        Định giá động 5 thành phần (US #8):
          1. Giá cốt bánh gốc theo đường kính + vị
          2. Phụ phí số tầng
          3. Phụ phí màu kem nghệ thuật
          4. Tiền phụ kiện
          5. Phí vận chuyển OSRM
        """
        line_items: List[Dict[str, Any]] = []

        # 1. Base sponge price
        effective_diameter = max(12.0, min(diameter_cm, 45.0))
        size_factor = Decimal(str(round((effective_diameter / 12.0) ** 1.35, 4)))
        base_sponge_price = round(cls.BASE_PRICE_12CM * size_factor, -3)

        flavor_fee = Decimal("0")
        for k, v in cls.FLAVOR_SURCHARGE.items():
            if k.lower() in sponge_flavor.lower():
                flavor_fee = v
                break

        part1_base_total = base_sponge_price + flavor_fee
        line_items.append({
            "item_name": f"Cốt bánh {sponge_flavor} (Ø {effective_diameter}cm)",
            "category": "BASE_SPONGE",
            "unit_price": float(part1_base_total),
            "quantity": 1,
            "total_amount": float(part1_base_total),
            "notes": f"Đường kính {effective_diameter}cm, vị {sponge_flavor}"
        })

        # 2. Tier surcharge
        part2_tier_surcharge = cls.TIER_MULTIPLIERS.get(int(tiers), Decimal("0"))
        if part2_tier_surcharge > 0:
            line_items.append({
                "item_name": f"Phụ phí kết cấu {tiers} tầng (Trục chịu lực & công tạo hình)",
                "category": "TIER_STRUCTURE",
                "unit_price": float(part2_tier_surcharge),
                "quantity": 1,
                "total_amount": float(part2_tier_surcharge),
                "notes": f"Gia cố kết cấu tháp {tiers} tầng tiêu chuẩn xưởng"
            })

        # 3. Frosting surcharge
        part3_frosting_surcharge = Decimal("0")
        for k, v in cls.FROSTING_SURCHARGE.items():
            if k.lower() in frosting_color.lower():
                part3_frosting_surcharge = v
                break

        if part3_frosting_surcharge > 0:
            line_items.append({
                "item_name": f"Màu kem nghệ thuật: {frosting_color}",
                "category": "ARTISAN_FROSTING",
                "unit_price": float(part3_frosting_surcharge),
                "quantity": 1,
                "total_amount": float(part3_frosting_surcharge),
                "notes": "Phối màu kem thủ công chuẩn Haute Pâtisserie"
            })

        # 4. Accessories cost
        part4_accessories_cost = Decimal("0")
        if accessory_ids:
            with get_db() as conn:
                with conn.cursor() as cur:
                    cur.execute(
                        "SELECT accessory_id, accessory_name, price FROM accessories WHERE accessory_id = ANY(%s::uuid[]);",
                        (accessory_ids,)
                    )
                    rows = cur.fetchall()
                    for acc in rows:
                        p = Decimal(str(acc["price"]))
                        part4_accessories_cost += p
                        line_items.append({
                            "item_name": f"Phụ kiện: {acc['accessory_name']}",
                            "category": "ACCESSORY",
                            "unit_price": float(p),
                            "quantity": 1,
                            "total_amount": float(p),
                            "notes": "Phụ kiện trang trí chính hãng đi kèm"
                        })

        # Subtotal cake revenue before discount
        subtotal_cake_revenue = part1_base_total + part2_tier_surcharge + part3_frosting_surcharge + part4_accessories_cost

        # Voucher discount
        discount_amount = Decimal("0")
        voucher_applied = None
        if voucher_code:
            with get_db() as conn:
                with conn.cursor() as cur:
                    cur.execute(
                        "SELECT code, discount_pct FROM vouchers WHERE UPPER(code) = UPPER(%s) AND is_active = TRUE AND valid_until > CURRENT_TIMESTAMP;",
                        (voucher_code,)
                    )
                    v = cur.fetchone()
                    if v:
                        voucher_applied = v["code"]
                        pct = Decimal(str(v["discount_pct"]))
                        discount_amount = round(subtotal_cake_revenue * (pct / Decimal("100")), -3)

        # 5. Shipping fee calculation
        actual_distance = cls.calculate_distance_km(dest_lat, dest_lon, distance_km)
        shipping_fee = Decimal("0")
        is_deliverable = True
        delivery_warning = None

        if fulfillment_type.upper() in ["PICKUP", "SELF_PICKUP"]:
            shipping_fee = Decimal("0")
            line_items.append({
                "item_name": "Tự đến nhận bánh tại tiệm (439 Phan Châu Trinh)",
                "category": "SHIPPING",
                "unit_price": 0.0,
                "quantity": 1,
                "total_amount": 0.0,
                "notes": "Miễn phí vận chuyển nhận tại quầy"
            })
        else:
            if actual_distance > MAX_DELIVERY_DISTANCE_KM:
                is_deliverable = False
                delivery_warning = (
                    f"Khoảng cách {actual_distance}km vượt quá bán kính bảo đảm chất lượng ({MAX_DELIVERY_DISTANCE_KM}km). "
                    "Khách hàng vui lòng chọn hình thức 'Tự đến nhận bánh tại tiệm' (PICKUP) hoặc liên hệ Hotline."
                )

            if actual_distance <= 3.0:
                shipping_fee = Decimal("15000")
            else:
                extra_km = math.ceil(actual_distance - 3.0)
                shipping_fee = Decimal("15000") + Decimal(str(extra_km * 5000))

            line_items.append({
                "item_name": f"Phí vận chuyển OSRM ({actual_distance}km từ xưởng)",
                "category": "SHIPPING",
                "unit_price": float(shipping_fee),
                "quantity": 1,
                "total_amount": float(shipping_fee),
                "notes": f"Khoảng cách {actual_distance}km — Giao bánh tươi bằng xe lạnh chuyên dụng"
            })

        cake_after_discount = max(Decimal("0"), subtotal_cake_revenue - discount_amount)
        grand_total = cake_after_discount + shipping_fee

        return {
            "base_cake_price": float(round(part1_base_total, 2)),
            "tier_surcharge": float(round(part2_tier_surcharge, 2)),
            "frosting_surcharge": float(round(part3_frosting_surcharge, 2)),
            "accessories_cost": float(round(part4_accessories_cost, 2)),
            "subtotal_cake_revenue": float(round(subtotal_cake_revenue, 2)),
            "discount_amount": float(round(discount_amount, 2)),
            "voucher_applied": voucher_applied,
            "distance_km": float(actual_distance),
            "shipping_fee": float(round(shipping_fee, 2)),
            "grand_total": float(round(grand_total, 2)),
            "is_deliverable": is_deliverable,
            "delivery_warning": delivery_warning,
            "line_items": line_items,
            # Backward-compatibility wrappers for friend's frontend views:
            "5_part_breakdown": {
                "part_1_base_sponge": {"amount": float(part1_base_total), "diameter_cm": diameter_cm},
                "part_2_tier_surcharge": {"amount": float(part2_tier_surcharge), "tiers": tiers},
                "part_3_artisan_frosting_and_flavor": {"amount": float(part3_frosting_surcharge + flavor_fee)},
                "part_4_accessories": {"amount": float(part4_accessories_cost)},
                "part_5_google_maps_shipping": {"amount": float(shipping_fee), "distance_km": float(actual_distance), "is_over_10km": not is_deliverable}
            },
            "financial_summary": {
                "cake_revenue": float(subtotal_cake_revenue),
                "discount_amount": float(discount_amount),
                "shipping_fee": float(shipping_fee),
                "final_amount_due": float(grand_total)
            }
        }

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
        discount_pct: Union[Decimal, float] = Decimal("0"),
        voucher_code: Optional[str] = None
    ) -> Dict[str, Any]:
        """Wrapper method maintaining full compatibility with friend's dashboard view."""
        return cls.calculate_5part_pricing(
            diameter_cm=diameter_cm,
            tiers=tiers,
            sponge_flavor=sponge_flavor,
            frosting_color=frosting_color,
            voucher_code=voucher_code,
            delivery_address=address,
            dest_lat=dest_lat,
            dest_lon=dest_lng,
            distance_km=distance_km,
            fulfillment_type=fulfillment_type
        )

    @classmethod
    def calculate_custom_cake(
        cls,
        diameter_cm: float,
        tiers: int = 1,
        flavor: str = "Vanille de Madagascar",
        frosting_color: str = "Champagne Gold",
        accessories_cost: Union[Decimal, float] = Decimal("0"),
        discount_pct: Union[Decimal, float] = Decimal("0"),
        distance_km: float = 0.0,
        fulfillment_type: str = "HOME_DELIVERY"
    ) -> Dict[str, Any]:
        """Legacy helper for order checkout."""
        res = cls.calculate_5part_pricing(
            diameter_cm=diameter_cm,
            tiers=tiers,
            sponge_flavor=flavor,
            frosting_color=frosting_color,
            distance_km=distance_km,
            fulfillment_type=fulfillment_type
        )
        return {
            "cake_revenue": res["subtotal_cake_revenue"],
            "discount_amount": res["discount_amount"],
            "shipping_fee": res["shipping_fee"],
            "grand_total": res["grand_total"],
            "breakdown": res["5_part_breakdown"]
        }

    @classmethod
    def check_workshop_capacity(cls, target_date: date) -> Dict[str, Any]:
        """
        Đếm số bánh nghệ nhân trong ngày hẹn giao (due_time).
        Nếu đã đạt trần 15 bánh/ngày thì cảnh báo xưởng quá tải.
        Chỉ tính các đơn đã duyệt sản xuất hoặc đang sản xuất trong ngày đó.
        """
        date_str = target_date.strftime("%Y-%m-%d")

        with get_db() as conn:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT COUNT(*) as current_count
                    FROM orders
                    WHERE (
                        (DATE(due_time) = %s AND order_status IN ('APPROVED_FOR_PRODUCTION', 'IN_PRODUCTION', 'READY_FOR_DELIVERY', 'COMPLETED'))
                        OR (order_status IN ('APPROVED_FOR_PRODUCTION', 'IN_PRODUCTION') AND DATE(updated_at) = %s AND (due_time IS NULL OR DATE(due_time) <= %s))
                    )
                    AND order_status NOT IN ('CANCELLED', 'REJECTED', 'PAID_PENDING_APPROVAL', 'SUBMITTED', 'PENDING_PAYMENT');
                """, (date_str, date_str, date_str))
                row = cur.fetchone()
                current_orders = row["current_count"] if row else 0

        max_capacity = MAX_DAILY_WORKSHOP_CAPACITY
        available_slots = max(0, max_capacity - current_orders)
        is_available = available_slots > 0

        if is_available:
            status_tag = "AVAILABLE"
            message = (
                f"Ngày {date_str} xưởng còn nhận được {available_slots}/{max_capacity} chiếc bánh thủ công."
            )
        else:
            status_tag = "FULL"
            message = (
                f"Xưởng đã đạt công suất tối đa ({max_capacity}/{max_capacity} bánh) cho ngày {date_str}. "
                "Cảnh báo xưởng quá tải, vui lòng chọn ngày giao khác!"
            )

        return {
            "date": date_str,
            "current_orders": current_orders,
            "max_capacity": max_capacity,
            "available_slots": available_slots,
            "is_available": is_available,
            "status": status_tag,
            "message": message
        }
