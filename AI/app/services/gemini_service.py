import json
import logging
import os
import re
from typing import Any, Dict, List, Optional
import httpx

from app.core.okf_engine import OKFPoliceChiefEngine
from app.services.spec_extractor import (
    VALID_DIAMETERS,
    VALID_FROSTINGS,
    VALID_OCCASIONS,
    VALID_SPONGES,
    extract_specs as deterministic_extract_specs,
)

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


def _summarize_theme_for_title(theme_en: str, fallback_occasion: str) -> str:
    """Build a concise, clean title subject from open-ended theme_en without boilerplate."""
    clean = re.sub(r"\([^)]*\)", "", theme_en or "").strip()
    clean = re.split(r"\b(?:cruising along|surrounded by|with edible|with tiny|with honey)\b", clean, maxsplit=1, flags=re.IGNORECASE)[0]
    clean = re.sub(r"\bcombined with\b", "&", clean, flags=re.IGNORECASE)
    clean = re.sub(r"\s+", " ", clean).strip(" ,.;:-")
    words = clean.split(" ")
    if len(words) > 10:
        clean = " ".join(words[:10]).rstrip(" ,.;:-")
    if not clean:
        return fallback_occasion
    return clean[0].upper() + clean[1:]


class GeminiSynthesisService:
    """
    Orchestrates generative cake concept synthesis & NLP intent parameter extraction
    via Gemini 3.8 Flash High connected through local 9router proxy (port 20128).
    Strictly grounded by OKF Police Chief Invariants and open-ended spec_extractor.
    """

    def __init__(
        self,
        proxy_url: Optional[str] = None,
        model_name: str = "ag/gemini-3.8-flash-high",
    ):
        resolved_proxy = proxy_url or os.getenv("NINEROUTER_PROXY_URL", "http://127.0.0.1:20128/v1")
        self.proxy_url = resolved_proxy.rstrip("/")
        self.model_name = model_name
        self.okf_engine = OKFPoliceChiefEngine()

    async def extract_specs(self, prompt_text: str) -> Dict[str, Any]:
        """
        Conflict-safe Parameter Extraction for Step 2 (Confirm Details).
        Always runs deterministic open-ended spec_extractor first; if 9Router LLM is online,
        allows semantic suggestions ONLY for catalog fields where source == 'default',
        and NEVER overwrites prompt-extracted fields, theme_raw, or empty lettering.
        """
        violation = self.okf_engine.intercept_prohibited_scope(prompt_text or "")
        if violation:
            raise ValueError(violation.get("message_en") or violation["message_vi"])

        clean_prompt = (prompt_text or "").strip()
        base = deterministic_extract_specs(clean_prompt)
        if not clean_prompt:
            return base

        core_fields = ("occasion", "frosting_color", "sponge_flavor", "tiers", "diameter_cm")
        if all(base["sources"][f] != "default" for f in core_fields):
            return base

        system_prompt = (
            "You are CustomCakeAI's Master Pâtissier.\n"
            "Suggest ONLY missing cake catalog parameters based on the customer's prompt.\n"
            "RULES:\n"
            "1. NEVER invent or fabricate plaque/lettering text.\n"
            "2. Choose strictly from the allowed catalog values:\n"
            f"   - occasion: {list(VALID_OCCASIONS)}\n"
            f"   - frosting_color: {list(VALID_FROSTINGS)}\n"
            f"   - sponge_flavor: {list(VALID_SPONGES)}\n"
            "   - tiers: 1 or 2\n"
            f"   - diameter_cm: {list(VALID_DIAMETERS)}\n"
            "3. Also translate the customer's open-ended cake theme (if any) into concise English `theme_en`.\n"
            "4. Respond ONLY with a compact JSON object."
        )

        payload = {
            "model": self.model_name,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": f'Customer prompt: "{clean_prompt}"'},
            ],
            "temperature": 0.2,
            "stream": False,
        }

        try:
            async with httpx.AsyncClient(timeout=httpx.Timeout(10.0, connect=1.0)) as client:
                response = await client.post(
                    f"{self.proxy_url}/chat/completions",
                    json=payload,
                    headers={"Content-Type": "application/json"},
                )
                if response.status_code == 200:
                    raw_content = _parse_llm_response(response.text)
                    parsed = json.loads(_clean_markdown_fences(raw_content))
                    if isinstance(parsed, dict):
                        return self._merge_llm_with_deterministic(base, parsed)
        except Exception as e:
            logger.warning(f"9router extract_specs error ({e}). Using deterministic spec_extractor.")

        return base

    def _merge_llm_with_deterministic(
        self, base: Dict[str, Any], llm_data: Dict[str, Any]
    ) -> Dict[str, Any]:
        """
        Merge LLM suggestions ONLY for fields where deterministic source == 'default'.
        Explicit prompt matches, theme_raw, and empty lettering are never overwritten.
        """
        specs = dict(base["specs"])
        sources = dict(base["sources"])
        prompt_hints = dict(base["prompt_hints"])

        if sources["occasion"] == "default":
            cand_occ = llm_data.get("occasion")
            if cand_occ in VALID_OCCASIONS and cand_occ != "Celebration & Party":
                specs["occasion"] = cand_occ
                specs["occasion_explanation"] = f"Tailored for {cand_occ}"

        if sources["frosting_color"] == "default":
            cand_frost = llm_data.get("frosting_color")
            if cand_frost in VALID_FROSTINGS:
                specs["frosting_color"] = cand_frost
                specs["frosting_explanation"] = f"Silky {cand_frost} buttercream finish"

        if sources["sponge_flavor"] == "default":
            cand_sponge = llm_data.get("sponge_flavor")
            if cand_sponge in VALID_SPONGES:
                specs["sponge_flavor"] = cand_sponge
                specs["sponge_explanation"] = f"Recommended {cand_sponge} sponge base"

        if sources["tiers"] == "default":
            try:
                cand_tiers = int(llm_data.get("tiers", specs["tiers"]))
                if cand_tiers in (1, 2):
                    specs["tiers"] = cand_tiers
            except (TypeError, ValueError):
                pass

        if sources["diameter_cm"] == "default":
            try:
                cand_diam = int(llm_data.get("diameter_cm", specs["diameter_cm"]))
                if cand_diam in VALID_DIAMETERS:
                    specs["diameter_cm"] = cand_diam
            except (TypeError, ValueError):
                pass

        if specs["tiers"] >= 2 and specs["diameter_cm"] < 20:
            specs["diameter_cm"] = 20

        if not prompt_hints.get("theme_raw"):
            cand_theme_en = str(llm_data.get("theme_en") or "").strip()
            if cand_theme_en and all(ord(c) < 128 for c in cand_theme_en):
                prompt_hints["theme_en"] = cand_theme_en

        return {
            "specs": specs,
            "sources": sources,
            "prompt_hints": prompt_hints,
        }

    async def generate_concepts(
        self,
        occasion: str,
        tiers: int,
        diameter_cm: float,
        sponge_flavor: str,
        frosting_color: str,
        prompt_text: str = "",
        lettering_text: str = "",
    ) -> List[Dict[str, Any]]:
        """
        Synthesizes grounded artisanal cake concepts adhering to physical feasibility.
        Confirmed frosting_color controls the cake exterior; open-ended theme_raw
        is faithfully translated and preserved in 100% English without dropping any motif.
        """
        violation = self.okf_engine.intercept_prohibited_scope(f"{prompt_text} {lettering_text}")
        if violation:
            raise ValueError(violation.get("message_en") or violation["message_vi"])

        physics = self.okf_engine.validate_physics(
            tiers=tiers,
            diameter_cm=diameter_cm,
            sponge_flavor=sponge_flavor,
            frosting_color=frosting_color,
        )

        servings_str = (
            "24–30 servings"
            if tiers >= 3
            else (
                "16–20 servings"
                if tiers == 2
                else (
                    "4–6 servings"
                    if diameter_cm <= 16
                    else (
                        "8–10 servings"
                        if diameter_cm <= 20
                        else ("12–15 servings" if diameter_cm <= 24 else "16–20 servings")
                    )
                )
            )
        )
        arch_str = (
            f"3 Tiers (16cm top + 20cm middle + {max(24, int(diameter_cm))}cm base)"
            if tiers >= 3
            else (
                f"2 Tiers (16cm top + {int(diameter_cm)}cm base)"
                if tiers == 2
                else f"1 Tier ({int(diameter_cm)}cm)"
            )
        )
        structure_str = f"{arch_str} • {servings_str} • {sponge_flavor}"

        extracted = deterministic_extract_specs(prompt_text)
        hints = extracted["prompt_hints"]
        theme_raw = hints.get("theme_raw") or ""
        base_theme_en = hints["theme_en"]

        system_prompt = self.okf_engine.get_grounded_system_prompt()
        user_content = (
            f"Customer Confirmed Cake Specifications:\n"
            f"- Celebration Occasion: {occasion}\n"
            f"- Tier Architecture (STRICTLY ENFORCE EXACT TIER COUNT = {tiers}): {arch_str}\n"
            f"- Base Diameter: {int(diameter_cm)} cm\n"
            f"- Servings: {servings_str}\n"
            f"- Internal Sponge Crumb (Inside Cake When Sliced, invisible externally): {sponge_flavor}\n"
            f"- Confirmed Outer Frosting Color (Controls Cake Exterior & Piping): {frosting_color}\n"
            f"- Plaque Lettering Text: \"{lettering_text}\" (if empty, cake has NO text/letters/ages)\n"
            f"- Open-ended Customer Theme (MUST faithfully include EVERY motif visually): \"{theme_raw}\"\n"
            f"- Offline English Theme Hint: \"{base_theme_en}\"\n"
            f"- Physical Feasibility: {physics['status']} (Dowel Support: {physics['dowel_support_required']})\n\n"
            f"CRITICAL RULES:\n"
            f"1. 100% ENGLISH ONLY for title, description, topper, and theme_en.\n"
            f"2. OPEN-ENDED THEME FIDELITY: Faithfully translate and design 3D edible sugar toppers for EVERY motif in "
            f"\"{theme_raw or occasion}\". NEVER substitute, omit, or simplify the customer's theme into generic balloons/flowers "
            f"when specific objects/characters (cars, guitar, kitten, submarine, astronauts, etc.) were requested.\n"
            f"3. CONFIRMED FROSTING CONTROLS EXTERIOR: The cake exterior body and piping MUST be {frosting_color}, "
            f"while toppers keep their own characteristic colors.\n"
            f"4. NEVER invent lettering text, greetings, or ages if Plaque Lettering Text is empty.\n"
            f"5. Output JSON object with key 'concepts' containing 1 object with ONLY these 4 keys:\n"
            f"   - 'title': concise English cake title reflecting the customer's theme(s)\n"
            f"   - 'description': refined English atelier description\n"
            f"   - 'topper': English description of edible sugar toppers covering every requested motif\n"
            f"   - 'theme_en': vivid English visual theme phrase for bakery photography (include all motifs)\n"
        )

        payload = {
            "model": self.model_name,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_content},
            ],
            "temperature": 0.6,
            "stream": False,
        }

        async with httpx.AsyncClient(timeout=httpx.Timeout(20.0, connect=1.0)) as client:
            try:
                response = await client.post(
                    f"{self.proxy_url}/chat/completions",
                    json=payload,
                    headers={"Content-Type": "application/json"},
                )
                if response.status_code == 200:
                    raw_content = _parse_llm_response(response.text)
                    parsed = json.loads(_clean_markdown_fences(raw_content))
                    concepts = parsed.get("concepts", [])
                    if len(concepts) >= 1 and isinstance(concepts[0], dict):
                        c0 = concepts[0]
                        return [
                            {
                                "id": 1,
                                "title": str(c0.get("title") or f"{occasion} Atelier Cake in {frosting_color}").strip(),
                                "description": str(c0.get("description") or "").strip(),
                                "structure": structure_str,
                                "frosting_style": f"Silky Swiss buttercream in {frosting_color} with delicate piped borders",
                                "topper": str(c0.get("topper") or "Handcrafted edible sugar decorative accents").strip(),
                                "color_palette": frosting_color,
                                "tag": "Atelier Master Concept",
                                "theme_en": str(c0.get("theme_en") or base_theme_en).strip(),
                            }
                        ]
            except Exception as e:
                logger.info(
                    f"9router LLM proxy offline or unreachable ({e}). Engaging grounded atelier fallback."
                )

        return self._generate_grounded_fallback_concepts(
            occasion=occasion,
            tiers=tiers,
            diameter_cm=diameter_cm,
            sponge_flavor=sponge_flavor,
            frosting_color=frosting_color,
            prompt_text=prompt_text,
            lettering_text=lettering_text,
        )

    def _generate_grounded_fallback_concepts(
        self,
        occasion: str,
        tiers: int,
        diameter_cm: float,
        sponge_flavor: str,
        frosting_color: str,
        prompt_text: str = "",
        lettering_text: str = "",
    ) -> List[Dict[str, Any]]:
        """Open-ended grounded fallback injecting translated/enriched customer themes cleanly."""
        servings_str = (
            "24–30 servings"
            if tiers >= 3
            else (
                "16–20 servings"
                if tiers == 2
                else (
                    "4–6 servings"
                    if diameter_cm <= 16
                    else (
                        "8–10 servings"
                        if diameter_cm <= 20
                        else ("12–15 servings" if diameter_cm <= 24 else "16–20 servings")
                    )
                )
            )
        )
        arch_str = (
            f"3 Tiers (16cm top + 20cm middle + {max(24, int(diameter_cm))}cm base)"
            if tiers >= 3
            else (
                f"2 Tiers (16cm top + {int(diameter_cm)}cm base)"
                if tiers == 2
                else f"1 Tier ({int(diameter_cm)}cm)"
            )
        )
        dim_str = f"{arch_str} • {servings_str} • {sponge_flavor}"

        clean_lettering = (lettering_text or "").strip()
        plaque_note = (
            f'a handcrafted edible sugar plaque inscribed "{clean_lettering}"'
            if clean_lettering
            else "a clean uninscribed finish"
        )

        extracted = deterministic_extract_specs(prompt_text)
        hints = extracted["prompt_hints"]
        theme_raw: str = hints.get("theme_raw") or ""
        theme_en: str = hints["theme_en"]

        if theme_raw:
            subject_title = _summarize_theme_for_title(theme_en, occasion)
            title = f"{subject_title} Cake in {frosting_color}"
            topper = f"Handcrafted edible 3D sugar toppers featuring {theme_en}"
            desc = (
                f"Artisanal {occasion.lower()} cake crafted on airy {sponge_flavor} sponge crumb, "
                f"frosted in silky {frosting_color} Swiss buttercream adorned with {theme_en} and {plaque_note}."
            )
            frosting_style = f"Silky Swiss buttercream in {frosting_color} with delicate piped borders"
        elif occasion == "Teachers' Day Celebration":
            title = f"Educator's Tribute: Golden Quill & Florals in {frosting_color}"
            topper = "Handcrafted edible sugar open book, golden quill motif, and gratitude blossoms"
            desc = (
                f"Artisanal celebratory cake honoring educators, featuring {frosting_color} Swiss buttercream "
                f"with Lambeth piped shell borders, {sponge_flavor} interior crumb, and {plaque_note}."
            )
            frosting_style = f"Silky Swiss buttercream in {frosting_color} with Lambeth shell piping"
        elif occasion == "Wedding Banquet":
            title = f"Timeless Bridal Elegance Cake in {frosting_color}"
            topper = "Handcrafted sugar white peonies and delicate Lambeth lace piping"
            desc = (
                f"Ceremonial celebration cake crafted on {sponge_flavor} sponge, "
                f"draped in {frosting_color} buttercream with refined Lambeth borders and {plaque_note}."
            )
            frosting_style = f"Pristine {frosting_color} buttercream with classic Lambeth lace piping"
        else:
            title = f"Bespoke {occasion} Atelier Cake in {frosting_color}"
            topper = f"Handcrafted edible sugar motifs tailored for {occasion}"
            desc = (
                f"Haute Pâtisserie Atelier creation crafted on {sponge_flavor} sponge crumb, "
                f"frosted in silky {frosting_color} Swiss buttercream with Lambeth shell borders and {plaque_note}."
            )
            frosting_style = f"Silky Swiss buttercream in {frosting_color} with Lambeth shell piping"

        return [
            {
                "id": 1,
                "title": title,
                "description": desc,
                "structure": dim_str,
                "frosting_style": frosting_style,
                "topper": topper,
                "color_palette": frosting_color,
                "tag": "Atelier Master Concept",
                "theme_en": theme_en,
            }
        ]
