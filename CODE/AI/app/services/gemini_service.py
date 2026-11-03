import json
import logging
from typing import Dict, Any, List, Optional
import httpx

from app.core.okf_engine import OKFPoliceChiefEngine

logger = logging.getLogger("CustomCakeAI.AI.GeminiService")


class GeminiSynthesisService:
    """
    Orchestrates generative cake concept synthesis via Gemini 3.8 Flash High
    connected through local 9router proxy (port 20128).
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
        Synthesizes 3 distinct, grounded artisanal cake concepts adhering to physical feasibility.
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
            f"- Occasion: {occasion}\n"
            f"- Tier Architecture: {arch_str}\n"
            f"- Base Diameter: {int(diameter_cm)} cm\n"
            f"- Servings: {servings_str}\n"
            f"- Sponge Flavor: {sponge_flavor}\n"
            f"- Confirmed Frosting Palette: {frosting_color}\n"
            f"- Lettering Text on Cake: \"{lettering_text}\" (if empty, omit lettering)\n"
            f"- CUSTOMER THEME & AESTHETIC VISION (ABSOLUTE PRIORITY): \"{prompt_text}\"\n"
            f"- Physical Feasibility Status: {physics['status']} (Dowel Support Required: {physics['dowel_support_required']})\n\n"
            f"CRITICAL ARCHITECTURAL & LINGUISTIC RULES:\n"
            f"1. 100% FULL ENGLISH ONLY: Every field, description, and accent MUST be in refined, elegant English (haute pâtisserie atelier tone). NEVER output any Vietnamese words.\n"
            f"2. THEME DOMINANCE: If the customer specified a theme (e.g. Naruto, Batman, Spider-Man, Anime, Princess, etc.), that theme MUST 100% dominate the concept title, description, and edible sugar toppers in English!\n"
            f"3. STRICT ARCHITECTURE CONSISTENCY: The 'structure' field MUST STRICTLY match the confirmed specifications: '{arch_str} • {servings_str} • {sponge_flavor}'. NEVER alter or hallucinate a different diameter or servings!\n"
            f"4. REAL EDIBLE CAKE ONLY: A real round celebration cake on a ceramic stand with piped buttercream, not a cartoon body or toy figurine.\n"
            f"5. JSON OUTPUT FORMAT:\n"
            f"   Output a JSON object with key 'concepts' containing a list of 1 master concept:\n"
            f"   - 'id': 1\n"
            f"   - 'title': string in English (e.g. 'The Radiant Sun Village Anime Masterpiece')\n"
            f"   - 'description': string in English (sensory description of crumb texture, piping accents, and theme presentation)\n"
            f"   - 'structure': '{arch_str} • {servings_str} • {sponge_flavor}'\n"
            f"   - 'frosting_style': string in English (e.g. 'Silky French buttercream in {frosting_color} with delicate Lambeth borders')\n"
            f"   - 'topper': string in English (e.g. 'Handcrafted 3D fondant characters with gold leaf accents')\n"
            f"   - 'color_palette': string in English (e.g. '{frosting_color} & Golden Accents')\n"
            f"   - 'tag': 'Atelier Master Concept ✦'\n"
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

        async with httpx.AsyncClient(timeout=60.0) as client:
            try:
                response = await client.post(
                    f"{self.proxy_url}/chat/completions",
                    json=payload,
                    headers=headers
                )
                if response.status_code == 200:
                    data = response.json()
                    content = data["choices"][0]["message"]["content"]
                    # Clean markdown code blocks if any
                    content_clean = content.strip()
                    if content_clean.startswith("```"):
                        lines = content_clean.splitlines()
                        if lines[0].startswith("```"):
                            lines = lines[1:]
                        if lines and lines[-1].startswith("```"):
                            lines = lines[:-1]
                        content_clean = "\n".join(lines).strip()

                    parsed = json.loads(content_clean)
                    concepts = parsed.get("concepts", [])
                    if len(concepts) >= 1:
                        return concepts[:1]
            except Exception as e:
                logger.warning(f"9router LLM synthesis failed or timed out: {e}. Fallback to grounded local atelier concepts.")

        # Robust Fallback: Grounded artisanal templates adhering to physical feasibility
        return self._generate_grounded_fallback_concepts(
            occasion=occasion,
            tiers=tiers,
            diameter_cm=diameter_cm,
            sponge_flavor=sponge_flavor,
            frosting_color=frosting_color,
            lettering_text=lettering_text
        )

    def _generate_grounded_fallback_concepts(
        self,
        occasion: str,
        tiers: int,
        diameter_cm: float,
        sponge_flavor: str,
        frosting_color: str,
        lettering_text: str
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

        return [
            {
                "id": 1,
                "title": f"Bespoke Masterpiece: Royal Crown & Satin Ribbon in {frosting_color}",
                "description": f"Haute Pâtisserie Atelier creation crafted on airy {sponge_flavor} sponge crumb, frosted in silky {frosting_color} Swiss buttercream with delicate Lambeth shell borders and handcrafted satin ribbon.",
                "structure": dim_str,
                "frosting_style": f"Silky Swiss buttercream in {frosting_color} with Lambeth shell piping",
                "topper": "Artisanal gold-plated royal crown topper & handmade satin ribbons",
                "color_palette": f"{frosting_color} & Champagne Gold",
                "tag": "Atelier Master Concept ✦",
                "image_prompt": f"Artisanal celebration cake, {tiers} tiers, {frosting_color} frosting, golden crown topper, silk ribbon, French pastry style"
            },
            {
                "id": 2,
                "title": f"Bespoke Vintage: Lambeth Rosettes & Sugar Pearls in {frosting_color}",
                "description": f"Classic European vintage aesthetic featuring hand-piped buttercream ruffles and edible sugar pearls on structural {sponge_flavor} layers, inscribed with {letter_display}.",
                "structure": dim_str,
                "frosting_style": "Vintage Lambeth ruffled buttercream with edible sugar pearls",
                "topper": "Handcrafted acrylic calligraphy lettering board",
                "color_palette": f"{frosting_color} & Soft Ivory Cream",
                "tag": "Bespoke Vintage",
                "image_prompt": f"Vintage Victorian Lambeth cake, {tiers} tiers, piped buttercream ruffles, pearl borders, elegant calligraphy"
            },
            {
                "id": 3,
                "title": f"Modern Minimalist: 24K Edible Gold Leaf & Silk Glaze",
                "description": f"Refined modern minimalist aesthetic with satin-smooth {frosting_color} frosting, embellished with genuine 24K edible gold leaf flakes and organic edible botanicals.",
                "structure": dim_str,
                "frosting_style": "Ultra-smooth satin buttercream finish with edible 24K gold flakes",
                "topper": "Sterilized organic edible flowers & pastel artisan taper candles",
                "color_palette": f"{frosting_color} & 24K Gold Leaf",
                "tag": "Modern Atelier",
                "image_prompt": f"Minimalist Korean celebration cake, smooth {frosting_color} finish, edible 24k gold leaf flakes, organic fresh blooms"
            }
        ]
