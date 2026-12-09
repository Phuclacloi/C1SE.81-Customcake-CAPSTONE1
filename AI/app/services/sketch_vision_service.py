import json
import logging
import os
import re
from typing import Any, Dict, List, Optional
import httpx

from app.services.gemini_service import _parse_llm_response, _clean_markdown_fences

logger = logging.getLogger("CustomCakeAI.AI.SketchVision")


class SketchVisionUnavailableError(RuntimeError):
    """Raised when the 9router vision endpoint cannot inspect the sketch."""


def normalize_data_uri(raw_b64_or_uri: str) -> str:
    val = (raw_b64_or_uri or "").strip()
    if val.startswith("data:image/"):
        return val
    return f"data:image/png;base64,{val}"


def _extract_json_object(raw_text: str) -> Dict[str, Any]:
    cleaned = _clean_markdown_fences(raw_text)
    try:
        data = json.loads(cleaned)
        if isinstance(data, dict):
            return data
    except Exception:
        pass
    match = re.search(r"\{[\s\S]*\}", cleaned)
    if match:
        return json.loads(match.group(0))
    raise ValueError("Vision response did not contain a valid JSON object.")


def _sanitize_vision_payload(data: Dict[str, Any]) -> Dict[str, Any]:
    raw_motifs = data.get("motifs") or []
    clean_motifs: List[Dict[str, Any]] = []
    if isinstance(raw_motifs, list):
        for item in raw_motifs[:12]:
            if isinstance(item, dict) and str(item.get("label", "")).strip():
                colors_raw = item.get("colors") or []
                clean_colors = [str(c).strip() for c in colors_raw if str(c).strip()] if isinstance(colors_raw, list) else []
                clean_motifs.append({
                    "label": str(item.get("label")).strip().lower(),
                    "placement": str(item.get("placement") or "cake top").strip(),
                    "colors": clean_colors,
                })
            elif isinstance(item, str) and item.strip():
                clean_motifs.append({
                    "label": item.strip().lower(),
                    "placement": "cake top",
                    "colors": [],
                })

    try:
        confidence = float(data.get("confidence", 0.0))
    except (TypeError, ValueError):
        confidence = 0.0
    confidence = max(0.0, min(1.0, confidence))

    is_scribble = bool(data.get("is_scribble", False))
    is_recognizable = bool(data.get("is_recognizable", False)) and len(clean_motifs) > 0 and not is_scribble

    return {
        "is_recognizable": is_recognizable,
        "is_scribble": is_scribble,
        "confidence": round(confidence, 3),
        "motifs": clean_motifs,
        "reasons": str(data.get("reasons") or "").strip(),
    }


class SketchVisionService:
    """
    Inspects customer 2D Canvas PNG snapshots via 9router multimodal chat/completions
    to extract drawn cake motifs and detect random scribbles before spending image-generation tokens.
    """

    def __init__(
        self,
        proxy_url: Optional[str] = None,
        api_key: str = "sk-9router-atelier-live",
        primary_model: str = "ag/gemini-3.8-flash-high",
        fallback_model: str = "my-free-models",
    ):
        resolved_proxy = proxy_url or os.getenv("NINEROUTER_PROXY_URL", "http://127.0.0.1:20128/v1")
        self.proxy_url = resolved_proxy.rstrip("/")
        self.api_key = api_key
        self.primary_model = primary_model
        self.fallback_model = fallback_model

    async def analyze_sketch(
        self,
        sketch_image_b64: str,
        shape: str = "round",
        tiers: int = 1,
        frosting_color: str = "Butter Cream",
        lettering_text: str = "",
        transport: Optional[httpx.AsyncBaseTransport] = None,
    ) -> Dict[str, Any]:
        data_uri = normalize_data_uri(sketch_image_b64)

        system_prompt = (
            "You are a Pastry Design Sketch Vision Inspector for CustomCakeAI.\n"
            "You are looking at a 2D freehand drawing drawn by a customer on a cake mold canvas.\n"
            "Your job:\n"
            "1. Determine whether the customer drew recognizable celebration figures/motifs "
            "(e.g., snowman, christmas tree, pine tree, star, heart, flower, rose, bow, ribbon, candle, "
            "crown, butterfly, bear, rabbit, cat, smiley face, cute doodle face with X/wink eyes, rainbow, banner, readable numbers/letters) "
            "OR chaotic random scribbles / meaningless zigzags / stray lines.\n"
            "2. Note that simple childlike or doodle-style drawings (e.g., a simple pine tree with a star, "
            "a round-circle snowman wearing a hat and scarf, or a minimalist face with X eyes and a smile) ARE VALID and recognizable! Mark is_recognizable=true for clear doodles.\n"
            "3. Only mark is_scribble=true / is_recognizable=false if the strokes form chaotic tangled loops, "
            "meaningless scribbling, or contain no identifiable figure/motif.\n"
            "4. Also flag prohibited currency motifs if the customer literally drew banknotes/dollar bills/money.\n\n"
            "Return STRICTLY valid JSON (no markdown fences, no commentary):\n"
            "{\n"
            "  \"is_recognizable\": boolean,\n"
            "  \"is_scribble\": boolean,\n"
            "  \"confidence\": float (0.0 to 1.0),\n"
            "  \"motifs\": [\n"
            "    {\"label\": \"short lowercase motif name\", \"placement\": \"top-left|top-center|top-right|front|sides\", \"colors\": [\"color1\"]}\n"
            "  ],\n"
            "  \"reasons\": \"one concise sentence explaining what you see\"\n"
            "}"
        )

        user_text = (
            f"Cake canvas metadata: shape={shape}, tiers={tiers}, base frosting={frosting_color}"
            + (f", board text=\"{lettering_text}\"" if lettering_text else "")
            + ". Inspect the customer's drawn strokes on and above the cake outline and return the JSON result."
        )

        models_to_try = [self.primary_model]
        if self.fallback_model and self.fallback_model != self.primary_model:
            models_to_try.append(self.fallback_model)

        last_error: Optional[str] = None
        client_kwargs: Dict[str, Any] = {"timeout": httpx.Timeout(45.0, connect=3.0)}
        if transport is not None:
            client_kwargs["transport"] = transport

        async with httpx.AsyncClient(**client_kwargs) as client:
            for model_id in models_to_try:
                payload = {
                    "model": model_id,
                    "messages": [
                        {"role": "system", "content": system_prompt},
                        {
                            "role": "user",
                            "content": [
                                {"type": "text", "text": user_text},
                                {"type": "image_url", "image_url": {"url": data_uri}},
                            ],
                        },
                    ],
                    "temperature": 0.1,
                    "stream": False,
                }
                headers = {
                    "Authorization": f"Bearer {self.api_key}",
                    "Content-Type": "application/json",
                }
                try:
                    resp = await client.post(
                        f"{self.proxy_url}/chat/completions",
                        json=payload,
                        headers=headers,
                    )
                    if resp.status_code != 200:
                        last_error = f"Model {model_id} returned HTTP {resp.status_code}: {resp.text[:160]}"
                        logger.warning(f"[SKETCH VISION] {last_error}")
                        continue

                    raw_content = _parse_llm_response(resp.text)
                    parsed = _extract_json_object(raw_content)
                    sanitized = _sanitize_vision_payload(parsed)
                    sanitized["vision_model"] = model_id
                    return sanitized
                except Exception as exc:
                    last_error = f"Model {model_id} vision call failed: {exc}"
                    logger.warning(f"[SKETCH VISION] {last_error}")

        raise SketchVisionUnavailableError(
            last_error or "Unable to inspect sketch via 9router vision endpoint."
        )
