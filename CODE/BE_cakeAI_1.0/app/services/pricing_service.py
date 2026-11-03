from decimal import Decimal
from typing import Dict, Any, Union


class PricingCalculationService:
    """Canonical 5-Part Pricing Formula Engine for CustomCakeAI Atelier."""

    BASE_PRICE_12CM = Decimal("250000")
    TIER_MULTIPLIERS = {1: Decimal("1.0"), 2: Decimal("1.8"), 3: Decimal("2.6"), 4: Decimal("3.5")}
    FLAVOR_SURCHARGE = {
        "Vanille de Madagascar": Decimal("0"),
        "Valrhona Chocolate 70%": Decimal("35000"),
        "Matcha Uji & White Peach": Decimal("45000"),
        "Earl Grey & Bergamot": Decimal("30000"),
        "Red Velvet & Cream Cheese": Decimal("40000")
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
        """
        Calculates 5-part breakdown:
          Grand Total = (Base + Tiers + Flavor + Frosting + Accessories) * (1 - Discount) + Shipping
        """
        acc_cost = Decimal(str(accessories_cost))
        disc_pct = Decimal(str(discount_pct))

        # 1. Size base cost
        size_ratio = Decimal(str(max(diameter_cm, 12.0) / 12.0))
        base_calc = cls.BASE_PRICE_12CM * size_ratio

        # 2. Tiers multiplier
        tier_mult = cls.TIER_MULTIPLIERS.get(tiers, Decimal("1.0"))
        cake_structure_cost = base_calc * tier_mult

        # 3. Flavor premium
        flavor_cost = cls.FLAVOR_SURCHARGE.get(flavor, Decimal("30000"))

        # 4. Total cake revenue before discount
        cake_revenue = cake_structure_cost + flavor_cost + acc_cost

        # 5. Voucher discount
        discount_amount = cake_revenue * (disc_pct / Decimal("100"))

        # 6. Shipping fee calculation (Free within 3km, 5,000 VND/km afterwards; Free if pickup)
        if fulfillment_type == "SELF_PICKUP" or distance_km <= 3.0:
            shipping_fee = Decimal("0")
        else:
            shipping_fee = Decimal(str(round((distance_km - 3.0) * 5000, -3)))

        grand_total = max(Decimal("0"), cake_revenue - discount_amount) + shipping_fee

        return {
            "cake_revenue": float(round(cake_revenue, 2)),
            "discount_amount": float(round(discount_amount, 2)),
            "shipping_fee": float(round(shipping_fee, 2)),
            "grand_total": float(round(grand_total, 2)),
            "breakdown": {
                "base_size_cost": float(round(base_calc, 2)),
                "tier_multiplier": float(tier_mult),
                "flavor_premium": float(flavor_cost),
                "accessories_cost": float(accessories_cost),
                "distance_km": distance_km,
                "fulfillment_type": fulfillment_type
            }
        }
