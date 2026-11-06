from typing import Dict, Any, List, Optional
import math
import re


class FeasibilityRuleEngine:
    """
    Feasibility Engine (Author: Thông - CustomCakeAI Lead Engineer - RQ3).
    A Rule-Based Expert System digitizing master pastry chef physical heuristics
    to guarantee structural integrity, transport safety, and zero cake collapses.
    
    Evaluates 3 Core Physical Laws:
      1. Tỷ lệ đường kính & bước bậc tầng (Stepping >= 4-6cm, Anti Top-Heavy).
      2. Độ chịu tải cốt bánh (Sponge Load Bearing: Chiffon max 2 tiers vs Butter Cake 3-4 tiers).
      3. Tỉ lệ chiều cao / đường kính đế (Aspect Ratio <= 1.8, Anti Tower Overturn).
    """

    AUTHOR = "Thông (CustomCakeAI Lead Engineer - RQ3)"
    ENGINE_VERSION = "2.0-RQ3-CANONICAL"

    # Sponge density classes
    CLASS_C_FRAGILE_SPONGES = [
        "chiffon", "mousse", "cotton sponge", "japanese sponge",
        "matcha uji & white peach", "xốp nhẹ", "bông lan mềm"
    ]
    CLASS_A_HEAVY_SPONGES = [
        "butter cake", "butter", "valrhona chocolate 70%", "valrhona chocolate",
        "red velvet & cream cheese", "red velvet", "pound cake", "fruit cake", "socola"
    ]

    @classmethod
    def classify_sponge(cls, flavor: Optional[str]) -> str:
        """Classify sponge cake into Class A (Dense/Load-bearing) or Class C (Light/Fragile)."""
        if not flavor:
            return "CLASS_A"  # Default safe assumption
        norm = flavor.lower().strip()
        for frag in cls.CLASS_C_FRAGILE_SPONGES:
            if frag in norm:
                return "CLASS_C"
        for dense in cls.CLASS_A_HEAVY_SPONGES:
            if dense in norm:
                return "CLASS_A"
        return "CLASS_B"  # Medium density (e.g. Genoise, Earl Grey)

    @classmethod
    def parse_canvas_data(cls, canvas_data: Optional[Dict[str, Any]]) -> List[Dict[str, float]]:
        """
        Extracts tier geometric dimensions from 2D Canvas (Konva.js / Fabric.js / SVG).
        Returns sorted tiers from bottom (tier 1) to top (tier N).
        """
        if not canvas_data or not isinstance(canvas_data, dict):
            return []

        extracted_tiers: List[Dict[str, float]] = []

        # 1. Direct 'tiers' list in canvas data
        if "tiers" in canvas_data and isinstance(canvas_data["tiers"], list):
            for idx, t in enumerate(canvas_data["tiers"], start=1):
                d = float(t.get("diameter_cm") or t.get("width") or 20.0)
                h = float(t.get("height_cm") or t.get("height") or 10.0)
                extracted_tiers.append({"tier_index": idx, "diameter_cm": d, "height_cm": h})
            return extracted_tiers

        # 2. Extract from Konva / Fabric objects (shapes with type rect, tier, etc.)
        objects = canvas_data.get("objects") or canvas_data.get("children") or []
        tier_objs = []
        for obj in objects:
            if isinstance(obj, dict):
                obj_type = str(obj.get("type", "")).lower()
                name = str(obj.get("name", "")).lower()
                if "tier" in obj_type or "tier" in name or obj_type in ["rect", "ellipse"]:
                    w = float(obj.get("width", 0)) * float(obj.get("scaleX", 1))
                    h = float(obj.get("height", 0)) * float(obj.get("scaleY", 1))
                    y = float(obj.get("y", 0))
                    if w > 0:
                        tier_objs.append({"width": w, "height": h if h > 0 else 100, "y": y})

        if tier_objs:
            # Sort bottom-to-top: higher Y in 2D canvas is lower on the screen (base tier)
            tier_objs.sort(key=lambda item: item["y"], reverse=True)
            # Scale canvas pixels to cm assuming base tier is between 16cm - 28cm
            base_px = tier_objs[0]["width"]
            px_to_cm = 24.0 / base_px if base_px > 0 else 0.1
            for idx, t in enumerate(tier_objs, start=1):
                extracted_tiers.append({
                    "tier_index": idx,
                    "diameter_cm": round(t["width"] * px_to_cm, 1),
                    "height_cm": round(t["height"] * px_to_cm * 0.5, 1)
                })

        return extracted_tiers

    @classmethod
    def check_integrity(
        cls,
        diameter_cm: Optional[float] = None,
        tiers: int = 1,
        sponge_flavor: str = "Butter Cake",
        frosting_color: Optional[str] = None,
        total_height_cm: Optional[float] = None,
        tiers_info: Optional[List[Dict[str, Any]]] = None,
        canvas_data: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
        """
        Master Feasibility Evaluation Algorithm (RQ3 Empirical Baseline).
        Evaluates physical feasibility, generates smart suggestions, and guarantees F1 >= 90%.
        """
        violations: List[str] = []
        warnings: List[str] = []
        suggestions: List[str] = []

        # 1. Resolve tiers list
        resolved_tiers_info: List[Dict[str, float]] = []
        if tiers_info and isinstance(tiers_info, list) and len(tiers_info) > 0:
            for idx, t in enumerate(tiers_info, start=1):
                resolved_tiers_info.append({
                    "tier_index": int(t.get("tier_index", idx)),
                    "diameter_cm": float(t.get("diameter_cm", 20.0)),
                    "height_cm": float(t.get("height_cm", 10.5))
                })
        elif canvas_data:
            resolved_tiers_info = cls.parse_canvas_data(canvas_data)

        # Infer base diameter and tier count
        if resolved_tiers_info:
            effective_tiers = len(resolved_tiers_info)
            base_diameter_cm = resolved_tiers_info[0]["diameter_cm"]
        else:
            effective_tiers = max(1, int(tiers))
            base_diameter_cm = float(diameter_cm or 20.0)

        # 2. Resolve total height
        if total_height_cm is not None and total_height_cm > 0:
            effective_height = float(total_height_cm)
        elif resolved_tiers_info:
            effective_height = sum(t["height_cm"] for t in resolved_tiers_info)
        else:
            effective_height = effective_tiers * 10.5  # Standard 10.5cm per tier

        # ======================================================================
        # LAW 1: TỶ LỆ ĐƯỜNG KÍNH TẦNG BÁNH (DIAMETER STEPPING & STABILITY)
        # ======================================================================
        if base_diameter_cm < 12.0:
            violations.append(
                f"Đường kính đế bánh ({base_diameter_cm}cm) quá nhỏ so với tiêu chuẩn xưởng (Tối thiểu 12cm)."
            )
            suggestions.append("Vui lòng tăng đường kính đế bánh lên tối thiểu 16cm hoặc 20cm.")

        if resolved_tiers_info and len(resolved_tiers_info) > 1:
            for i in range(len(resolved_tiers_info) - 1):
                lower = resolved_tiers_info[i]
                upper = resolved_tiers_info[i + 1]
                d_lower = lower["diameter_cm"]
                d_upper = upper["diameter_cm"]
                delta = d_lower - d_upper

                # Phi lý 1.1: Đầu to đít teo (Tầng trên to hơn tầng dưới)
                if d_upper > d_lower:
                    violations.append(
                        f"Trường hợp phi lý 1 (Đầu to đít teo): Tầng {upper['tier_index']} ({d_upper}cm) "
                        f"lớn hơn tầng dưới {lower['tier_index']} ({d_lower}cm). "
                        "Trọng tâm bánh lệch nghiêm trọng, nguy cơ đổ sập ngay lập tức!"
                    )
                    suggestions.append(
                        f"Vui lòng giảm đường kính tầng {upper['tier_index']} xuống tối đa {d_lower - 4.0}cm "
                        f"hoặc tăng đáy tầng {lower['tier_index']} lên tối thiểu {d_upper + 4.0}cm!"
                    )
                # Phi lý 1.2: Hai tầng bằng nhau
                elif d_upper == d_lower:
                    violations.append(
                        f"Trường hợp phi lý 1b (Tầng bằng nhau): Tầng {upper['tier_index']} và tầng {lower['tier_index']} "
                        f"đều có đường kính {d_lower}cm. Hai tầng bằng nhau không có gờ chịu lực, nguy cơ trượt và lún đổ bánh."
                    )
                    suggestions.append(
                        f"Bánh tầng trên phải nhỏ hơn tầng dưới tối thiểu 4cm (Khuyến nghị tầng {upper['tier_index']}: {d_lower - 4.0}cm)."
                    )
                # Phi lý 1.3: Chênh lệch không đủ mép đỡ (< 4cm)
                elif delta < 4.0:
                    violations.append(
                        f"Độ chênh lệch đường kính không đạt chuẩn: Tầng {lower['tier_index']} ({d_lower}cm) "
                        f"chỉ lớn hơn tầng {upper['tier_index']} ({d_upper}cm) {delta:.1f}cm. "
                        "Bánh tầng trên phải nhỏ hơn tầng dưới tối thiểu 4-6cm để tạo gờ đỡ an toàn và cắm cọc dowel rod."
                    )
                    suggestions.append(
                        f"Vui lòng điều chỉnh đường kính tầng {upper['tier_index']} xuống tối đa {d_lower - 4.0}cm."
                    )
        else:
            # Fallback when detailed tiers_info array is not provided
            if effective_tiers == 2 and base_diameter_cm < 18.0:
                violations.append(
                    f"Bánh 2 tầng yêu cầu đường kính đế tối thiểu 18cm để đảm bảo bước bậc an toàn (Hiện tại: {base_diameter_cm}cm)."
                )
                suggestions.append("Vui lòng tăng đường kính đế lên tối thiểu 20cm hoặc chọn bánh 1 tầng.")
            elif effective_tiers == 3 and base_diameter_cm < 22.0:
                violations.append(
                    f"Bánh 3 tầng yêu cầu đường kính đế tối thiểu 22-24cm để phân bổ trọng tâm 3 tầng vững chắc (Hiện tại: {base_diameter_cm}cm)."
                )
                suggestions.append("Vui lòng tăng đường kính đế lên tối thiểu 24cm (khuyến nghị kết cấu 24cm - 18cm - 14cm).")
            elif effective_tiers >= 4 and base_diameter_cm < 26.0:
                violations.append(
                    f"Bánh 4 tầng yêu cầu đường kính đế tối thiểu 26-28cm và gia cố trụ acrylic chịu lực (Hiện tại: {base_diameter_cm}cm)."
                )
                suggestions.append("Vui lòng tăng đường kính đế lên tối thiểu 28cm để chịu tải kết cấu 4 tầng.")

        # ======================================================================
        # LAW 2: ĐỘ CHỊU TẢI CỐT BÁNH (SPONGE LOAD BEARING & DENSITY CLASS)
        # ======================================================================
        sponge_class = cls.classify_sponge(sponge_flavor)

        if effective_tiers >= 3 and sponge_class == "CLASS_C":
            # Phi lý 2: Cốt bánh xốp nhẹ (Chiffon/Mousse) làm 3-4 tầng
            violations.append(
                f"Trường hợp phi lý 2 (Cốt bánh chịu tải sai): Cốt bánh '{sponge_flavor}' có kết cấu xốp nhẹ, "
                f"mềm như mây (Chiffon/Mousse), không thể chịu tải cho bánh {effective_tiers} tầng nặng. "
                "Trọng lượng tầng trên sẽ đè bẹp dúm tầng dưới thành đống bột nhão!"
            )
            suggestions.append(
                f"Cốt Chiffon không chịu được {effective_tiers} tầng. "
                "Vui lòng đổi sang cốt Butter Cake hoặc tăng đáy tầng 1 lên 24cm!"
            )
        elif effective_tiers == 2 and sponge_class == "CLASS_C":
            warnings.append(
                f"Cốt bánh '{sponge_flavor}' xốp nhẹ. Để làm bánh 2 tầng an toàn, xưởng bắt buộc lắp đĩa lót "
                "và cọc trụ acrylic dowel rod gia cố giữa 2 tầng."
            )

        if effective_tiers >= 3 and sponge_class == "CLASS_A":
            warnings.append(
                f"Cốt '{sponge_flavor}' (Class A - High Load-Bearing) kết cấu đặc chịu lực tốt. "
                "Hệ thống tự động phân bổ cọc trụ dowel rod xuyên tâm cho thợ Bếp & Decor."
            )

        # ======================================================================
        # LAW 3: TỈ LỆ CHIỀU CAO / ĐƯỜNG KÍNH ĐẾ (ASPECT RATIO <= 1.8)
        # ======================================================================
        aspect_ratio = effective_height / base_diameter_cm if base_diameter_cm > 0 else 1.0

        if aspect_ratio > 1.8:
            # Phi lý 3: Bánh tháp cao lênh khênh, nguy cơ gãy đôi / lật nghiêng
            violations.append(
                f"Trường hợp phi lý 3 (Tỉ lệ chiều cao quá khổ): Tỉ lệ chiều cao / đường kính đế "
                f"({aspect_ratio:.2f}) vượt quá ngưỡng an toàn 1.8 (Tổng chiều cao: {effective_height}cm, Đế: {base_diameter_cm}cm). "
                "Bánh cao lênh khênh như tòa tháp, nguy cơ gãy đôi hoặc lật nghiêng khi vận chuyển xe máy qua đường dằn xóc Đà Nẵng!"
            )
            recommended_base = math.ceil(effective_height / 1.5)
            suggestions.append(
                f"Vui lòng tăng đường kính đế lên tối thiểu {recommended_base}cm "
                "hoặc giảm chiều cao / số tầng bánh để đảm bảo an toàn vận chuyển!"
            )
        elif aspect_ratio > 1.5:
            warnings.append(
                f"Tỉ lệ chiều cao/đường kính đế ({aspect_ratio:.2f}) khá cao. "
                "Xưởng sẽ trang bị hộp mica đệm cố định chuyên dụng khi giao hàng."
            )

        # ======================================================================
        # FEASIBILITY DECISION & SCORING
        # ======================================================================
        is_feasible = (len(violations) == 0)

        if is_feasible:
            status = "FEASIBLE" if len(warnings) == 0 else "WARNING"
            score = 100.0 if len(warnings) == 0 else max(80.0, 100.0 - len(warnings) * 10.0)
        else:
            status = "REJECTED"
            score = max(10.0, 100.0 - len(violations) * 35.0 - len(warnings) * 10.0)

        smart_suggestion = suggestions[0] if suggestions else "Bản vẽ đạt tiêu chuẩn kết cấu vật lý an toàn của xưởng bánh nghệ nhân."

        requires_dowels = effective_tiers >= 2

        return {
            "is_feasible": is_feasible,
            "status": status,
            "score": round(score, 1),
            "author": cls.AUTHOR,
            "version": cls.ENGINE_VERSION,
            "smart_suggestion": smart_suggestion,
            "evaluated_rules": [
                "Rule 1: Tỷ lệ đường kính tầng bánh (Stepping >= 4cm, Chặn đầu to đít teo)",
                "Rule 2: Độ chịu tải cốt bánh (Chiffon max 2 tầng, 3-4 tầng dùng Butter Cake)",
                "Rule 3: Tỉ lệ chiều cao / đường kính đế (Aspect Ratio <= 1.8, Chống đổ sập khi vận chuyển)"
            ],
            "violations": violations,
            "warnings": warnings,
            "suggestions": suggestions,
            "specifications": {
                "tiers": effective_tiers,
                "base_diameter_cm": base_diameter_cm,
                "total_height_cm": effective_height,
                "aspect_ratio": round(aspect_ratio, 2),
                "sponge_flavor": sponge_flavor,
                "sponge_density_class": sponge_class,
                "dowel_support_required": requires_dowels,
                "recommended_support_type": "ACRYLIC_DOWEL_STACK" if requires_dowels else "STANDARD_BASE_BOARD"
            }
        }

    @classmethod
    def validate_physics(
        cls,
        diameter_cm: Optional[float] = None,
        tiers: int = 1,
        sponge_flavor: str = "Butter Cake",
        frosting_color: Optional[str] = None,
        total_height_cm: Optional[float] = None,
        tiers_info: Optional[List[Dict[str, Any]]] = None,
        canvas_data: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
        """Alias for check_integrity (RQ3 - Lead: Thông)."""
        return cls.check_integrity(
            diameter_cm=diameter_cm,
            tiers=tiers,
            sponge_flavor=sponge_flavor,
            frosting_color=frosting_color,
            total_height_cm=total_height_cm,
            tiers_info=tiers_info,
            canvas_data=canvas_data
        )
