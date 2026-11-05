from decimal import Decimal
from typing import Dict, Any, Union, List, Optional
import math


class PricingCalculationService:
    """
    Canonical 5-Part Dynamic Pricing Formula Engine for CustomCakeAI Atelier.
    
    Formula:
      Grand Total = Giá cốt bánh gốc + Phụ phí số tầng + Phụ phí màu kem & vị + Tiền phụ kiện + Phí ship Google Maps (- Giảm giá Voucher)
    """

    # 1. Base Sponge Cake Price Matrix (Aligned with size 16-28cm, ranging 120k - 250k)
    BASE_SPONGE_PRICES = {
        16.0: Decimal("120000"),  # 4–6 pax (Phổ thông)
        20.0: Decimal("160000"),  # 8–10 pax (Chuẩn xưởng bán chạy nhất)
        24.0: Decimal("200000"),  # 12–15 pax
        28.0: Decimal("250000"),  # 16–20 pax
    }

    # 2. Tier Architecture Surcharges (Phụ phí gia cố trục dowel rod)
    TIER_SURCHARGE = {
        1: Decimal("0"),
        2: Decimal("40000"),
        3: Decimal("80000"),
        4: Decimal("140000"),
    }

    # 3. Sponge Flavor Premiums
    FLAVOR_SURCHARGE = {
        "Vanille de Madagascar": Decimal("0"),
        "Valrhona Chocolate 70%": Decimal("15000"),
        "Kyoto Uji Matcha Organic": Decimal("15000"),
        "Matcha Uji & White Peach": Decimal("15000"),
        "Red Velvet & Cream Cheese": Decimal("15000"),
        "Earl Grey Lavender Infusion": Decimal("10000"),
        "Earl Grey & Bergamot": Decimal("10000"),
    }

    # 4. Artisan Frosting Palette Surcharges
    FROSTING_SURCHARGE = {
        "Butter Cream": Decimal("0"),
        "Classic Ivory": Decimal("0"),
        "Pure White": Decimal("0"),
        "Blush Pink": Decimal("10000"),
        "Lavender Mist": Decimal("10000"),
        "Sage Green": Decimal("10000"),
        "Sky Blue": Decimal("10000"),
        "Midnight Navy": Decimal("15000"),
        "Ruby Velvet": Decimal("15000"),
        "Champagne Gold": Decimal("15000"),
    }

    # Origin Atelier coordinates (439 Phan Châu Trinh, Hải Châu, Đà Nẵng)
    ORIGIN_LAT = 16.0544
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
        Calculates Google Maps delivery fee from 439 Phan Chau Trinh Atelier.
        Rules:
          - Self-Pickup: 0 VND
          - Subtotal >= 500,000 VND: Free Shipping (0 VND)
          - Distance <= 2.0 km: Free Shipping (0 VND)
          - Distance 2.0 km - 10.0 km: 10,000 VND / km beyond 2km
          - Distance > 10.0 km: Exceeds safe cold-chain delivery limit (is_deliverable = False)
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

        # Resolve distance km if coordinates provided
        computed_km = float(distance_km or 0.0)
        if (computed_km <= 0.0) and (dest_lat is not None) and (dest_lng is not None):
            R = 6371.0
            d_lat = math.radians(dest_lat - cls.ORIGIN_LAT)
            d_lng = math.radians(dest_lng - cls.ORIGIN_LNG)
            a = (
                math.sin(d_lat / 2) ** 2
                + math.cos(math.radians(cls.ORIGIN_LAT)) * math.cos(math.radians(dest_lat)) * math.sin(d_lng / 2) ** 2
            )
            c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
            # 1.32x urban road winding factor for Da Nang streets (matching Google Maps driving distance)
            computed_km = round(R * c * 1.32, 1)

        is_over_10km = computed_km > 10.0
        is_deliverable = not is_over_10km

        if not is_deliverable:
            shipping_fee = Decimal("0")
            note = "Exceeds 10km safe chilled courier radius from 439 Phan Chau Trinh. Please select Self-Pickup."
        elif subtotal >= Decimal("500000"):
            shipping_fee = Decimal("0")
            note = "Complimentary Delivery Privilege for Orders from 500,000 VND"
        elif computed_km <= 2.0:
            shipping_fee = Decimal("0")
            note = "Complimentary Inner-City Atelier Delivery (Within 2.0 km)"
        else:
            fee_num = round((computed_km - 2.0) * 10000.0, -3)
            shipping_fee = Decimal(str(int(fee_num)))
            note = f"Standard Google Maps Chilled Courier (10,000 VND/km beyond 2km): {computed_km:.1f} km"

        return {
            "fulfillment_type": "DELIVERY",
            "distance_km": computed_km,
            "shipping_fee": shipping_fee,
            "is_deliverable": is_deliverable,
            "is_over_10km": is_over_10km,
            "note": note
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
        """
        Calculates exact 5-Part Dynamic Pricing Breakdown (Task #19):
          1. Giá cốt bánh gốc (base_sponge_price)
          2. Phụ phí số tầng (tier_surcharge)
          3. Phụ phí màu kem & vị nghệ thuật (frosting_surcharge + flavor_surcharge)
          4. Tiền phụ kiện (accessories_cost)
          5. Phí ship Google Maps (google_maps_shipping_fee)
        """
        # Part 1: Base Sponge Price (120k - 250k)
        base_sponge_price = cls.get_base_sponge_price(diameter_cm)

        # Part 2: Tier Surcharge (0k - 40k)
        tier_surcharge = cls.TIER_SURCHARGE.get(int(tiers), Decimal("0"))

        # Part 3: Artisan Frosting & Flavor Surcharge (0k - 25k)
        flavor_extra = Decimal("0")
        for k, v in cls.FLAVOR_SURCHARGE.items():
            if k.lower() in sponge_flavor.lower():
                flavor_extra = v
                break

        frosting_extra = Decimal("0")
        for k, v in cls.FROSTING_SURCHARGE.items():
            if k.lower() in frosting_color.lower():
                frosting_extra = v
                break
        artisan_finish_fee = flavor_extra + frosting_extra

        # Part 4: Accessories Cost
        acc_total = Decimal("0")
        accessories_breakdown: List[Dict[str, Any]] = []
        if accessories_items:
            for item in accessories_items:
                item_price = Decimal(str(item.get("price", 0)))
                qty = int(item.get("quantity", 1))
                item_subtotal = item_price * qty
                acc_total += item_subtotal
                accessories_breakdown.append({
                    "name": item.get("name", "Artisan Accessory"),
                    "unit_price": float(item_price),
                    "quantity": qty,
                    "subtotal": float(item_subtotal)
                })

        # Cake Operating Revenue before discount
        cake_revenue = (
            base_sponge_price
            + tier_surcharge
            + artisan_finish_fee
            + acc_total
        )

        # Voucher Discount Calculation
        disc_pct_dec = Decimal(str(discount_pct))
        discount_amount = Decimal(str(round(float(cake_revenue * (disc_pct_dec / Decimal("100"))), 2)))

        # Part 5: Google Maps Chilled Courier Shipping Fee
        shipping_calc = cls.calculate_google_maps_shipping(
            fulfillment_type=fulfillment_type,
            distance_km=distance_km,
            dest_lat=dest_lat,
            dest_lng=dest_lng,
            subtotal=cake_revenue
        )
        shipping_fee = shipping_calc["shipping_fee"]

        # Grand Total
        grand_total = max(Decimal("0"), cake_revenue - discount_amount) + shipping_fee

        return {
            "grand_total": float(grand_total),
            "currency": "VND",
            "is_deliverable": shipping_calc["is_deliverable"],
            "5_part_breakdown": {
                "part_1_base_sponge": {
                    "label": "Base Sponge Cake Matrix",
                    "diameter_cm": diameter_cm,
                    "amount": float(base_sponge_price)
                },
                "part_2_tier_surcharge": {
                    "label": "Tier Architecture Surcharge",
                    "tiers": tiers,
                    "amount": float(tier_surcharge)
                },
                "part_3_artisan_frosting_and_flavor": {
                    "label": "Artisan Palette & Flavor Surcharge",
                    "sponge_flavor": sponge_flavor,
                    "frosting_color": frosting_color,
                    "flavor_extra": float(flavor_extra),
                    "frosting_extra": float(frosting_extra),
                    "amount": float(artisan_finish_fee)
                },
                "part_4_accessories": {
                    "label": "Artisan Accents & Accessories",
                    "items": accessories_breakdown,
                    "amount": float(acc_total)
                },
                "part_5_google_maps_shipping": {
                    "label": "Google Maps Chilled Courier Fee",
                    "fulfillment_type": fulfillment_type,
                    "distance_km": shipping_calc["distance_km"],
                    "is_over_10km": shipping_calc["is_over_10km"],
                    "amount": float(shipping_fee),
                    "note": shipping_calc["note"]
                }
            },
            "financial_summary": {
                "cake_revenue": float(cake_revenue),
                "voucher_code": voucher_code,
                "discount_pct": float(disc_pct_dec),
                "discount_amount": float(discount_amount),
                "shipping_fee": float(shipping_fee),
                "final_amount_due": float(grand_total)
            }
        }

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
        """Helper for order checkout and backend endpoints."""
        res = cls.calculate_5part_dynamic_pricing(
            diameter_cm=diameter_cm,
            tiers=tiers,
            sponge_flavor=flavor,
            frosting_color=frosting_color,
            accessories_items=[{"name": "Add-on", "price": float(accessories_cost), "quantity": 1}] if accessories_cost else None,
            fulfillment_type=fulfillment_type,
            distance_km=distance_km,
            discount_pct=discount_pct
        )
        return {
            "cake_revenue": res["financial_summary"]["cake_revenue"],
            "discount_amount": res["financial_summary"]["discount_amount"],
            "shipping_fee": res["financial_summary"]["shipping_fee"],
            "grand_total": res["financial_summary"]["final_amount_due"],
            "breakdown": res["5_part_breakdown"]
        }
