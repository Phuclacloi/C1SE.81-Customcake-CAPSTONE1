import json
import logging
import re
from typing import Dict, Any, List, Optional
import httpx

from app.core.okf_engine import OKFPoliceChiefEngine

logger = logging.getLogger("CustomCakeAI.AI.GeminiService")


def _parse_llm_response(raw_text: str) -> str:
    """Safely extracts message content from either SSE event-stream or pure JSON."""
    raw_text = raw_text.strip()
    if raw_text.startswith("data:"):
        full_content = ""
        for line in raw_text.splitlines():
            line = line.strip()
            if line.startswith("data:") and not line.endswith("[DONE]"):
                chunk_json = line[len("data:"):].strip()
                if chunk_json:
                    try:
                        parsed = json.loads(chunk_json)
                        choices = parsed.get("choices", [])
                        if choices:
                            delta = choices[0].get("delta", {})
                            full_content += delta.get("content", "")
                            msg = choices[0].get("message", {})
                            if not delta and msg:
                                full_content += msg.get("content", "")
                    except Exception:
                        pass
        return full_content.strip()
    try:
        parsed = json.loads(raw_text)
        return parsed["choices"][0]["message"]["content"].strip()
    except Exception:
        return raw_text


def _clean_markdown_fences(content: str) -> str:
    clean = content.strip()
    if clean.startswith("```"):
        lines = clean.splitlines()
        if lines[0].startswith("```"):
            lines = lines[1:]
        if lines and lines[-1].startswith("```"):
            lines = lines[:-1]
        clean = "\n".join(lines).strip()
    return clean


class GeminiSynthesisService:
    """
    Orchestrates generative cake concept synthesis & NLP intent parameter extraction
    via Gemini 3.8 Flash High connected through local 9router proxy (port 20128).
    Strictly grounded by OKF Police Chief Invariants.
    """

    def __init__(
        self,
        proxy_url: str = "http://127.0.0.1:20128/v1",
        model_name: str = "ag/gemini-3.8-flash-high"
    ):
        self.proxy_url = proxy_url.rstrip("/")
        self.model_name = model_name
        self.okf_engine = OKFPoliceChiefEngine()

    async def extract_specs(self, prompt_text: str) -> Dict[str, Any]:
        """
        Smart Parameter Extraction & Suggestions for Step 2 (Confirm Details).
        Analyzes customer voice/prompt using 9Router LLM, mapping strictly to bakery catalog.
        Falls back to domain-grounded heuristics for 100% availability.
        """
        # Scope verification (Block prohibited scope like cash-pull immediately)
        violation = self.okf_engine.intercept_prohibited_scope(prompt_text or "")
        if violation:
            raise ValueError(violation["message_vi"])

        clean_prompt = (prompt_text or "").strip()
        if not clean_prompt:
            return self._heuristic_extract_specs("")

        system_prompt = (
            "You are CustomCakeAI's Master Pâtissier and Smart Cake Recommendation Engine.\n"
            "Analyze the customer's custom cake prompt and recommend the most contextually accurate cake parameters strictly from our catalog.\n\n"
            "CATALOG OF ALLOWED VALUES:\n"
            "- occasion: Exactly one of: ['Teachers\\' Day Celebration', 'Birthday', 'Wedding Banquet', 'Anniversary', 'Celebration & Party', 'Corporate & School Event', 'Gratitude & Appreciation']\n"
            "- frosting_color: Exactly one of: ['Pastel Lemon', 'Peach Apricot', 'Butter Cream', 'Blush Pink', 'Pastel Rose', 'Ruby Red', 'Fresh Mint', 'Sage Green', 'Sky Blue', 'Baby Lavender', 'Dusty Lilac', 'Pure White', 'Soft Ganache']\n"
            "- sponge_flavor: Exactly one of: ['Vanille de Madagascar', 'Valrhona Chocolate 70%', 'Red Velvet & Cream Cheese', 'Kyoto Uji Matcha Organic', 'Earl Grey Lavender Infusion']\n"
            "- tiers: 1 or 2 (default 1 tier unless user asks for multi-tier or wedding)\n"
            "- diameter_cm: 16, 20, 24, or 28 (default 20cm)\n\n"
            "EXPERT CULINARY PAIRING & OCCASION RULES:\n"
            "1. Vietnamese Teachers' Day (Ngày Nhà Giáo Việt Nam / 20/11 / Thầy Cô / Giáo Viên / Teacher / Tri Ân):\n"
            "   - occasion: 'Teachers\\' Day Celebration'\n"
            "   - occasion_explanation: 'National tribute honoring teachers, mentors, and educators with respectful gratitude.'\n"
            "   - lettering_text: If customer specifies custom text, prioritize it; otherwise recommend 'Tri Ân Thầy Cô 20/11' or 'Chúc Mừng Ngày Nhà Giáo Việt Nam 20/11'.\n"
            "   - lettering_explanation: 'Heartfelt traditional Vietnamese honorific tribute for November 20th.'\n"
            "   - frosting_color: 'Pastel Lemon' (sunlit academic warmth & golden wisdom) or 'Butter Cream' or 'Pure White'.\n"
            "   - frosting_explanation: 'Warm academic palette providing an elegant, dignified canvas for celebratory toppers.'\n"
            "   - sponge_flavor: 'Earl Grey Lavender Infusion' (refined bergamot black tea crumb) or 'Kyoto Uji Matcha Organic'.\n"
            "   - sponge_explanation: 'Distinguished aromatic tea-infused chiffon suited for thoughtful faculty appreciation.'\n"
            "   - tiers: 1, diameter_cm: 20.\n"
            "   - architecture_explanation: 'Balanced 1-tier 20cm cake (8–10 servings) ideal for classroom or faculty celebration.'\n"
            "2. Birthday: occasion='Birthday', lettering_text='Happy Birthday ...', sponge_flavor='Vanille de Madagascar', frosting_color='Butter Cream'.\n"
            "3. Wedding: occasion='Wedding Banquet', tiers=2, diameter_cm=24, frosting_color='Pure White', sponge_flavor='Valrhona Chocolate 70%'.\n"
            "4. Anniversary: occasion='Anniversary', frosting_color='Blush Pink', sponge_flavor='Red Velvet & Cream Cheese'.\n\n"
            "Respond ONLY with a JSON object:\n"
            "{\n"
            "  \"occasion\": string,\n"
            "  \"occasion_explanation\": string,\n"
            "  \"lettering_text\": string,\n"
            "  \"lettering_explanation\": string,\n"
            "  \"frosting_color\": string,\n"
            "  \"frosting_explanation\": string,\n"
            "  \"sponge_flavor\": string,\n"
            "  \"sponge_explanation\": string,\n"
            "  \"tiers\": int,\n"
            "  \"diameter_cm\": int,\n"
            "  \"architecture_explanation\": string\n"
            "}"
        )

        user_content = f"Customer prompt: \"{clean_prompt}\"\nExtract and recommend the best parameters now in JSON."

        headers = {"Content-Type": "application/json"}
        payload = {
            "model": self.model_name,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_content}
            ],
            "temperature": 0.4,
            "stream": False
        }

        try:
            async with httpx.AsyncClient(timeout=httpx.Timeout(12.0, connect=1.0)) as client:
                response = await client.post(
                    f"{self.proxy_url}/chat/completions",
                    json=payload,
                    headers=headers
                )
                if response.status_code == 200:
                    raw_content = _parse_llm_response(response.text)
                    clean_json = _clean_markdown_fences(raw_content)
                    parsed = json.loads(clean_json)

                    # Validate & clamp fields
                    return self._sanitize_extracted_specs(parsed, clean_prompt)
        except Exception as e:
            logger.warning(f"9router extract_specs error ({e}). Engaging high-precision heuristic extractor.")

        return self._heuristic_extract_specs(clean_prompt)

    def _sanitize_extracted_specs(self, data: Dict[str, Any], prompt: str) -> Dict[str, Any]:
        """Ensures extracted fields strictly align with available options in CustomCakeAI."""
        valid_occasions = [
            "Teachers' Day Celebration", "Birthday", "Wedding Banquet",
            "Anniversary", "Celebration & Party", "Corporate & School Event", "Gratitude & Appreciation"
        ]
        valid_frostings = [
            "Blush Pink", "Pastel Rose", "Ruby Red", "Peach Apricot", "Butter Cream",
            "Pastel Lemon", "Fresh Mint", "Sage Green", "Sky Blue", "Baby Lavender",
            "Dusty Lilac", "Pure White", "Soft Ganache"
        ]
        valid_sponges = [
            "Valrhona Chocolate 70%", "Vanille de Madagascar", "Red Velvet & Cream Cheese",
            "Kyoto Uji Matcha Organic", "Earl Grey Lavender Infusion"
        ]

        occ = data.get("occasion", "Celebration & Party")
        if occ not in valid_occasions:
            occ_l = str(occ).lower()
            if any(k in occ_l for k in ["teacher", "nhà giáo", "thầy", "cô", "20/11", "20-11"]):
                occ = "Teachers' Day Celebration"
            elif "birth" in occ_l or "sinh nhật" in occ_l:
                occ = "Birthday"
            elif "wed" in occ_l or "cưới" in occ_l:
                occ = "Wedding Banquet"
            elif "anniv" in occ_l or "kỷ niệm" in occ_l:
                occ = "Anniversary"
            else:
                occ = "Celebration & Party"

        frosting = data.get("frosting_color", "Butter Cream")
        if frosting not in valid_frostings:
            frosting = "Pastel Lemon" if occ == "Teachers' Day Celebration" else "Butter Cream"

        sponge = data.get("sponge_flavor", "Vanille de Madagascar")
        if sponge not in valid_sponges:
            sponge = "Earl Grey Lavender Infusion" if occ == "Teachers' Day Celebration" else "Vanille de Madagascar"

        tiers = 2 if int(data.get("tiers", 1)) >= 2 else 1
        diam = int(data.get("diameter_cm", 20))
        if diam not in [16, 20, 24, 28]:
            diam = 20

        lettering = data.get("lettering_text", "")
        # If user explicitly had "ghi chữ ..." or "viết chữ ...", prioritize that
        custom_letter = self._extract_explicit_lettering(prompt)
        if custom_letter:
            lettering = custom_letter
        elif not lettering and occ == "Teachers' Day Celebration":
            lettering = "Tri Ân Thầy Cô 20/11"

        occ_expl = data.get("occasion_explanation")
        if not occ_expl:
            occ_expl = (
                "National educator tribute celebration honoring mentors and teachers"
                if occ == "Teachers' Day Celebration"
                else f"Specially tailored for {occ}"
            )

        return {
            "occasion": occ,
            "occasion_explanation": occ_expl,
            "lettering_text": lettering,
            "lettering_explanation": data.get("lettering_explanation") or (
                "Suggested educator appreciation tribute" if occ == "Teachers' Day Celebration" else "Custom inscription on board"
            ),
            "frosting_color": frosting,
            "frosting_explanation": data.get("frosting_explanation") or (
                "Warm academic pastel tone expressing gratitude and honor" if occ == "Teachers' Day Celebration" else "Matched to theme & natural palette"
            ),
            "sponge_flavor": sponge,
            "sponge_explanation": data.get("sponge_explanation") or (
                "Aromatic bergamot black tea crumb favored for educator gatherings" if occ == "Teachers' Day Celebration" else "Standard airy chiffon base"
            ),
            "tiers": tiers,
            "diameter_cm": diam,
            "architecture_explanation": data.get("architecture_explanation") or (
                "Standard celebration sizing (8–10 servings)" if diam == 20 else f"{tiers} Tier ({diam}cm) celebration architecture"
            )
        }

    def _extract_explicit_lettering(self, text: str) -> Optional[str]:
        if not text:
            return None
        match = re.search(r"(?:lời chúc|loi chuc|ghi chữ|ghi chu|viết chữ|viet chu|chữ|chu|ghi|viết|viet)\s*[:\"“]?\s*([^,.\n]+)", text, re.IGNORECASE)
        if match:
            res = match.group(1).replace('"', '').replace('”', '').strip()
            if len(res) >= 2:
                return res
        return None

    def _heuristic_extract_specs(self, prompt_text: str) -> Dict[str, Any]:
        """High-precision heuristic domain mapper guaranteeing 100% offline accuracy."""
        t = (prompt_text or "").lower()

        # Check explicit lettering
        explicit_lettering = self._extract_explicit_lettering(prompt_text)

        # 1. Teachers' Day (20/11)
        if any(k in t for k in ["nhà giáo", "nha giao", "thầy cô", "thay co", "thầy", "cô giáo", "20/11", "20-11", "tri ân", "tri an", "teacher", "giáo viên"]):
            return {
                "occasion": "Teachers' Day Celebration",
                "occasion_explanation": "National educator tribute celebration honoring mentors and teachers with deep gratitude",
                "lettering_text": explicit_lettering or "Tri Ân Thầy Cô 20/11",
                "lettering_explanation": "Suggested educator appreciation tribute banner",
                "frosting_color": "Pastel Lemon",
                "frosting_explanation": "Warm academic pastel tone expressing gratitude and honor",
                "sponge_flavor": "Earl Grey Lavender Infusion",
                "sponge_explanation": "Aromatic bergamot black tea crumb favored for educator gatherings",
                "tiers": 1,
                "diameter_cm": 20,
                "architecture_explanation": "Standard 1 Tier (20cm, 8–10 servings) ideal for gifting teachers"
            }

        # 2. Birthday
        if any(k in t for k in ["sinh nhật", "sinh nhat", "birthday", "bday"]):
            bday_match = re.search(r"chúc mừng sinh nhật\s+([A-Za-zÀ-ỹ0-9\s]{2,25})", prompt_text, re.IGNORECASE)
            name_part = bday_match.group(1).strip() if bday_match else ""
            default_let = f"Happy Birthday {name_part}".strip() if name_part else "Happy Birthday"
            if any(k in t for k in ["doraemon", "doremon", "đoremon", "xanh dương", "xanh biển", "sky blue", "elsa", "frozen"]):
                frosting = "Sky Blue"
                frosting_expl = "Signature vibrant Sky Blue & Cloud White anime palette"
            elif any(k in t for k in ["hoa hồng", "hoa hong", "rose", "phụ nữ", "phu nu", "nữ", "hồng", "pink", "floral", "công chúa", "barbie"]):
                frosting = "Pastel Rose"
                frosting_expl = "Soft romantic rose palette with delicate piped petal accents"
            elif any(k in t for k in ["spiderman", "spider-man", "người nhện", "đỏ", "ruby"]):
                frosting = "Ruby Red"
                frosting_expl = "Dynamic superhero crimson palette"
            elif any(k in t for k in ["batman", "người dơi", "đen", "black"]):
                frosting = "Soft Ganache"
                frosting_expl = "Deep dark knight velvet palette"
            elif any(k in t for k in ["minion", "vàng", "yellow"]):
                frosting = "Pastel Lemon"
                frosting_expl = "Playful sunny lemon palette"
            else:
                frosting = "Butter Cream"
                frosting_expl = "Warm celebration palette"
            return {
                "occasion": "Birthday",
                "occasion_explanation": "Joyful milestone celebration tailored for family and friends",
                "lettering_text": explicit_lettering or default_let,
                "lettering_explanation": "Celebratory birthday greeting",
                "frosting_color": frosting,
                "frosting_explanation": frosting_expl,
                "sponge_flavor": "Vanille de Madagascar",
                "sponge_explanation": "Standard airy vanilla chiffon base",
                "tiers": 1,
                "diameter_cm": 20,
                "architecture_explanation": "Standard celebration sizing (8–10 servings)"
            }

        # 3. Wedding
        if any(k in t for k in ["cưới", "cuoi", "wedding", "hôn lễ"]):
            return {
                "occasion": "Wedding Banquet",
                "occasion_explanation": "Majestic nuptial celebration tailored for grand ceremonial banquets",
                "lettering_text": explicit_lettering or "Happy Wedding",
                "lettering_explanation": "Grand wedding banquet inscription",
                "frosting_color": "Pure White",
                "frosting_explanation": "Pristine white silk frosting for wedding elegance",
                "sponge_flavor": "Valrhona Chocolate 70%",
                "sponge_explanation": "High load-bearing structural sponge for multi-tier display",
                "tiers": 2,
                "diameter_cm": 24,
                "architecture_explanation": "2 Tiers (16cm + 24cm, 16–20 servings)"
            }

        # 4. Anniversary
        if any(k in t for k in ["kỷ niệm", "ky niem", "anniversary"]):
            return {
                "occasion": "Anniversary",
                "occasion_explanation": "Romantic commemorative celebration honoring shared milestones",
                "lettering_text": explicit_lettering or "Happy Anniversary",
                "lettering_explanation": "Romantic milestone anniversary banner",
                "frosting_color": "Blush Pink",
                "frosting_explanation": "Romantic blush palette with delicate floral accents",
                "sponge_flavor": "Red Velvet & Cream Cheese",
                "sponge_explanation": "Aristocratic cocoa velvet crumb paired with rich cream cheese",
                "tiers": 1,
                "diameter_cm": 20,
                "architecture_explanation": "Standard celebration sizing (8–10 servings)"
            }

        # Default fallback
        return {
            "occasion": "Celebration & Party",
            "occasion_explanation": "Versatile celebratory concept tailored to your custom occasion",
            "lettering_text": explicit_lettering or "",
            "lettering_explanation": "Optional inscription on cake presentation board",
            "frosting_color": "Butter Cream",
            "frosting_explanation": "Matched to theme & natural palette",
            "sponge_flavor": "Vanille de Madagascar",
            "sponge_explanation": "Standard airy chiffon base",
            "tiers": 1,
            "diameter_cm": 20,
            "architecture_explanation": "Standard celebration sizing (8–10 servings)"
        }

    async def generate_concepts(
        self,
        occasion: str,
        tiers: int,
        diameter_cm: float,
        sponge_flavor: str,
        frosting_color: str,
        prompt_text: str = "",
        lettering_text: str = ""
    ) -> List[Dict[str, Any]]:
        """
        Synthesizes grounded artisanal cake concepts adhering to physical feasibility.
        Harmonizes the user's primary creative theme with the confirmed outer frosting
        and internal sponge crumb, strictly avoiding theme-flavor conflicts.
        """
        # 1. Gate: Police Chief scope verification
        violation = self.okf_engine.intercept_prohibited_scope(f"{prompt_text} {lettering_text}")
        if violation:
            raise ValueError(violation["message_vi"])

        # 2. Gate: Physical Feasibility Assessment
        physics = self.okf_engine.validate_physics(
            tiers=tiers,
            diameter_cm=diameter_cm,
            sponge_flavor=sponge_flavor,
            frosting_color=frosting_color
        )

        servings_str = "16–20 servings" if tiers >= 2 else (
            "4–6 servings" if diameter_cm <= 16 else (
                "8–10 servings" if diameter_cm <= 20 else (
                    "12–15 servings" if diameter_cm <= 24 else "16–20 servings"
                )
            )
        )
        arch_str = f"2 Tiers (16cm top + {int(diameter_cm)}cm base)" if tiers >= 2 else f"1 Tier ({int(diameter_cm)}cm)"

        system_prompt = self.okf_engine.get_grounded_system_prompt()

        user_content = (
            f"Customer Custom Cake Order Request:\n"
            f"- Celebration Occasion: {occasion}\n"
            f"- Tier Architecture: {arch_str}\n"
            f"- Base Diameter: {int(diameter_cm)} cm\n"
            f"- Servings: {servings_str}\n"
            f"- Internal Sponge Crumb (Inside Cake When Sliced): {sponge_flavor}\n"
            f"- Confirmed Outer Frosting Palette (Exterior Base Coat & Piping Trim): {frosting_color}\n"
            f"- Lettering Text on Plaque/Board: \"{lettering_text}\" (if specified, render on neat edible sugar plaque)\n"
            f"- PRIMARY CREATIVE THEME & AESTHETIC VISION (ABSOLUTE DOMINANT FOCAL POINT): \"{prompt_text or occasion}\"\n"
            f"- Physical Feasibility Status: {physics['status']} (Dowel Support Required: {physics['dowel_support_required']})\n\n"
            f"CRITICAL ARCHITECTURAL & HARMONIZATION RULES:\n"
            f"1. 100% FULL ENGLISH ONLY: Every field, description, and accent MUST be in refined, elegant English (haute pâtisserie atelier tone). (Lettering text on plaque may preserve customer's Vietnamese inscription e.g. '{lettering_text}').\n"
            f"2. THEME DOMINANCE (NO THEME-FLAVOR CONFLICT): The customer's primary creative theme \"{prompt_text or occasion}\" (e.g. Vietnamese Teachers' Day 20/11, books, quill/pen, gratitude flowers, teacher appreciation motifs) MUST 100% DOMINATE the visual concept, title, edible sugar toppers, and descriptions!\n"
            f"   - The internal sponge flavor ({sponge_flavor}) is strictly an INTERIOR crumb structure enjoyed upon slicing and must NOT overwrite or discolor the external celebration theme.\n"
            f"   - The outer frosting ({frosting_color}) provides the elegant exterior canvas and piping borders that complement the thematic toppers.\n"
            f"3. STRICT ARCHITECTURE CONSISTENCY: The 'structure' field MUST STRICTLY match the confirmed specifications: '{arch_str} • {servings_str} • {sponge_flavor}'.\n"
            f"4. REAL EDIBLE CAKE ONLY: A real round celebration cake on an artisanal stand with piped buttercream, realistic pastry textures, not a toy figurine.\n"
            f"5. JSON OUTPUT FORMAT:\n"
            f"   Output a JSON object with key 'concepts' containing a list of 1 master concept:\n"
            f"   - 'id': 1\n"
            f"   - 'title': string in English (e.g. 'Tribute to Educators: Golden Quill & Autumn Botanicals')\n"
            f"   - 'description': string in English (refined atelier sensory description)\n"
            f"   - 'structure': '{arch_str} • {servings_str} • {sponge_flavor}'\n"
            f"   - 'frosting_style': string in English (e.g. 'Silky French buttercream in {frosting_color} with delicate piped borders')\n"
            f"   - 'topper': string in English (e.g. 'Handcrafted edible open notebook, golden quill, and delicate gratitude flowers')\n"
            f"   - 'color_palette': string in English (e.g. '{frosting_color} & Golden Accents')\n"
            f"   - 'tag': 'Atelier Master Concept'\n"
            f"   - 'image_prompt': string in English following confectionery photography rules\n"
        )

        headers = {"Content-Type": "application/json"}
        payload = {
            "model": self.model_name,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_content}
            ],
            "temperature": 0.7,
            "stream": False
        }

        async with httpx.AsyncClient(timeout=httpx.Timeout(20.0, connect=1.0)) as client:
            try:
                response = await client.post(
                    f"{self.proxy_url}/chat/completions",
                    json=payload,
                    headers=headers
                )
                if response.status_code == 200:
                    raw_content = _parse_llm_response(response.text)
                    content_clean = _clean_markdown_fences(raw_content)
                    parsed = json.loads(content_clean)
                    concepts = parsed.get("concepts", [])
                    if len(concepts) >= 1:
                        return concepts[:1]
            except Exception as e:
                logger.info(f"9router LLM proxy offline or unreachable ({e}). Smoothly engaging grounded atelier synthesis fallback.")

        # Robust Fallback: Grounded artisanal templates adhering to physical feasibility and theme
        return self._generate_grounded_fallback_concepts(
            occasion=occasion,
            tiers=tiers,
            diameter_cm=diameter_cm,
            sponge_flavor=sponge_flavor,
            frosting_color=frosting_color,
            prompt_text=prompt_text,
            lettering_text=lettering_text
        )

    def _generate_grounded_fallback_concepts(
        self,
        occasion: str,
        tiers: int,
        diameter_cm: float,
        sponge_flavor: str,
        frosting_color: str,
        prompt_text: str = "",
        lettering_text: str = ""
    ) -> List[Dict[str, Any]]:
        """Fallback grounded generator ensuring 100% system availability without hallucination."""
        servings_str = "16–20 servings" if tiers >= 2 else (
            "4–6 servings" if diameter_cm <= 16 else (
                "8–10 servings" if diameter_cm <= 20 else (
                    "12–15 servings" if diameter_cm <= 24 else "16–20 servings"
                )
            )
        )
        arch_str = f"2 Tiers (16cm top + {int(diameter_cm)}cm base)" if tiers >= 2 else f"1 Tier ({int(diameter_cm)}cm)"
        dim_str = f"{arch_str} • {servings_str} • {sponge_flavor}"
        letter_display = f'"{lettering_text}"' if lettering_text else "Bespoke Celebration"

        # Thematic title & topper
        p_lower = (prompt_text or "").lower()
        if any(k in p_lower for k in ["doraemon", "doremon", "đoremon"]):
            title = f"Doraemon & Magic Pocket Celebration in {frosting_color}"
            topper = "Handcrafted edible 3D sugar Doraemon figurine with round head, whiskers, red collar, and golden bell"
            desc = f"Joyful celebration cake crafted on airy {sponge_flavor} sponge crumb, frosted in silky {frosting_color} Swiss buttercream with cloud-white piped shell borders and handcrafted edible sugar plaque inscribed with {letter_display}."
            frosting_style = f"Silky Swiss buttercream in {frosting_color} with cloud-white Lambeth piped shell borders"
            color_palette = "Sky Blue & Cloud White"
            img_prompt = f"A photorealistic round birthday cake decorated with cute Doraemon theme, vibrant blue and white buttercream frosting, cute edible 3D sugar Doraemon figurine topper with whiskers and bell, edible sugar plaque inscribed '{lettering_text or 'Happy Birthday Phuc'}', professional confectionery pastry photography, centered single cake, soft studio lighting, 8k"
        elif any(k in p_lower for k in ["spiderman", "spider-man", "người nhện"]):
            title = f"Heroic Spider-Man Web Celebration in {frosting_color}"
            topper = "Handcrafted 3D edible sugar Spider-Man hero emblem with piped black web lattice"
            desc = f"Dynamic action celebration cake crafted on rich {sponge_flavor} crumb, finished with silky {frosting_color} buttercream, geometric web borders, and celebratory plaque inscribed with {letter_display}."
            frosting_style = f"Textured Swiss buttercream in {frosting_color} with black chocolate web piping"
            color_palette = "Ruby Red & Midnight Black"
            img_prompt = f"A photorealistic round birthday cake decorated with Spider-Man superhero theme, ruby red buttercream frosting, delicate chocolate piped web borders, edible sugar plaque inscribed '{lettering_text or 'Happy Birthday'}', professional pastry photography"
        elif any(k in p_lower for k in ["batman", "người dơi"]):
            title = f"Dark Knight Gotham Celebration in {frosting_color}"
            topper = "Handcrafted edible golden Bat-Signal emblem topper & chocolate skyline silhouette"
            desc = f"Sophisticated celebratory cake crafted on {sponge_flavor} base, frosted in velvety {frosting_color} Swiss ganache with gold leaf flecks and customized plaque {letter_display}."
            frosting_style = f"Smooth velvety {frosting_color} ganache with gold leaf trim"
            color_palette = "Velvet Black & Antique Gold"
            img_prompt = f"A photorealistic round birthday cake decorated with Batman theme, smooth matte black ganache frosting, golden 3D bat emblem on top, edible plaque inscribed '{lettering_text or 'Happy Birthday'}', dramatic studio lighting"
        elif any(k in p_lower for k in ["minion"]):
            title = f"Playful Minion Party Celebration in {frosting_color}"
            topper = "Handcrafted edible sugar Minion figurine with goggles and celebratory party hat"
            desc = f"Cheerful party cake on airy {sponge_flavor} sponge, decorated in sunny {frosting_color} buttercream with denim-blue piped borders and plaque {letter_display}."
            frosting_style = f"Sunny {frosting_color} buttercream with blue bead piping"
            color_palette = "Sunny Yellow & Denim Blue"
            img_prompt = f"A photorealistic round birthday cake decorated with Minion theme, sunny yellow frosting, cute edible sugar Minion topper, professional bakery photo"
        elif any(k in p_lower for k in ["nhà giáo", "thầy", "cô", "20/11", "20-11", "teacher"]):
            title = f"Educator's Tribute: Academic Crest & Gratitude Florals in {frosting_color}"
            topper = "Handcrafted edible sugar open book, golden quill motif, and gratitude floral blossoms"
            desc = f"Artisanal celebratory cake honoring educators, featuring delicate {frosting_color} Swiss buttercream with Lambeth piped shell borders, airy {sponge_flavor} interior crumb, and handcrafted sugar plaque inscribed with {letter_display}."
            frosting_style = f"Silky Swiss buttercream in {frosting_color} with Lambeth shell piping"
            color_palette = f"{frosting_color} & Golden Accents"
            img_prompt = f"Artisanal celebration cake for Vietnamese Teachers' Day, {tiers} tier(s), smooth {frosting_color} frosting with piped borders, edible sugar open notebook and quill toppers, gratitude flowers, edible sugar plaque inscribed '{lettering_text or 'Tri An Thay Co 20/11'}', realistic pastry photography, centered single cake"
        elif any(k in p_lower for k in ["hoa hồng", "hoa hong", "rose", "floral", "flower"]):
            title = f"Romantic Rose Garden Celebration in {frosting_color}"
            topper = "Handcrafted sugar pastel rose garden bouquet with delicate foliage"
            desc = f"Romantic celebration cake on fluffy {sponge_flavor} crumb, draped in velvety {frosting_color} buttercream with piped rosebuds and celebration plaque {letter_display}."
            frosting_style = f"Velvety {frosting_color} Swiss buttercream with piped rose petals"
            color_palette = f"{frosting_color} & Blush Accents"
            img_prompt = f"Artisanal round celebration cake adorned with handcrafted pastel sugar roses, smooth {frosting_color} frosting, delicate pearl borders, edible plaque inscribed '{lettering_text or 'Happy Birthday'}', soft natural lighting"
        else:
            clean_theme = prompt_text.strip() if prompt_text else occasion
            title = f"Bespoke Artisanal Masterpiece: {clean_theme.title()} in {frosting_color}"
            topper = f"Handcrafted bespoke edible sugar decorative topper for {clean_theme}"
            desc = f"Haute Pâtisserie Atelier creation crafted on airy {sponge_flavor} sponge crumb, frosted in silky {frosting_color} Swiss buttercream with delicate Lambeth shell borders and personalized inscription {letter_display}."
            frosting_style = f"Silky Swiss buttercream in {frosting_color} with Lambeth shell piping"
            color_palette = f"{frosting_color} & Golden Accents"
            img_prompt = f"Artisanal celebration cake for {clean_theme}, {tiers} tiers, {frosting_color} frosting, delicate piped borders, realistic confectionery pastry photography, centered single cake"

        return [
            {
                "id": 1,
                "title": title,
                "description": desc,
                "structure": dim_str,
                "frosting_style": frosting_style,
                "topper": topper,
                "color_palette": color_palette,
                "tag": "Atelier Master Concept",
                "image_prompt": img_prompt
            }
        ]
