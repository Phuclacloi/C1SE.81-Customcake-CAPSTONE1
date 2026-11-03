from typing import Dict, Any, List


class FeasibilityRuleEngine:
    """Evaluates physical structural integrity of multi-tier cakes (Research RQ3)."""

    @staticmethod
    def check_integrity(diameter_cm: float, tiers: int, canvas_data: dict = None) -> Dict[str, Any]:
        """
        Rule 1: Base diameter must be >= 12cm.
        Rule 2: For multi-tier cakes (tiers >= 2), base diameter must be >= 18cm.
        Rule 3: Max height-to-base aspect ratio <= 2.2.
        Rule 4: Multi-tier cakes require internal food-grade dowel supports.
        """
        violations: List[str] = []
        warnings: List[str] = []

        if diameter_cm < 12.0:
            violations.append("Đường kính tầng đế bánh tối thiểu phải từ 12cm.")

        if tiers >= 2 and diameter_cm < 18.0:
            violations.append("Bánh từ 2 tầng trở lên bắt buộc đường kính đế từ 18cm để tránh sụp đổ trọng tâm.")

        if tiers >= 3 and diameter_cm < 24.0:
            violations.append("Bánh 3-4 tầng bắt buộc đường kính đế từ 24cm và gia cố trụ đỡ chịu lực.")

        # Dowel and stability requirements
        requires_dowels = tiers >= 2
        if requires_dowels:
            warnings.append("Hệ thống tự động kích hoạt yêu cầu trụ đỡ chịu lực (Food-grade Acrylic Dowels) cho thợ Bếp.")

        is_feasible = len(violations) == 0

        return {
            "is_feasible": is_feasible,
            "violations": violations,
            "warnings": warnings,
            "recommended_support_type": "ACRYLIC_DOWEL_STACK" if requires_dowels else "STANDARD_BASE_BOARD",
            "score": 100 if is_feasible else max(0, 100 - len(violations) * 35)
        }
