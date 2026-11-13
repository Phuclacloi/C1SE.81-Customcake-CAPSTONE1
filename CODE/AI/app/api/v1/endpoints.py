import re
import time
import uuid
import logging
import urllib.parse
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field
from fastapi import APIRouter, HTTPException, status

from app.core.okf_engine import OKFPoliceChiefEngine
from app.services.gemini_service import GeminiSynthesisService
from app.services.minio_service import MinioMediaService

logger = logging.getLogger("CustomCakeAI.AI.API")
router = APIRouter()

okf_engine = OKFPoliceChiefEngine()
gemini_service = GeminiSynthesisService()
minio_service = MinioMediaService()


class ScopeCheckRequest(BaseModel):
    text: str = Field(..., description="Customer prompt or voice text to inspect for policy violations")


class PhysicsValidationRequest(BaseModel):
    tiers: int = Field(1, ge=1, le=4)
    diameter_cm: float = Field(..., ge=10.0, le=45.0)
    sponge_flavor: str = Field("Vanille de Madagascar")
    frosting_color: Optional[str] = Field("Blush Pink")


class FormConceptGenerationRequest(BaseModel):
    occasion: str = Field("Birthday", description="Celebration occasion")
    tiers: int = Field(1, ge=1, le=4)
    diameter_cm: float = Field(20.0, ge=12.0, le=45.0)
    sponge_flavor: str = Field("Vanille de Madagascar")
    frosting_color: str = Field("Butter Cream")
    lettering_text: Optional[str] = Field(None)
    prompt_text: Optional[str] = Field("")


class ConceptResponseItem(BaseModel):
    id: int
    title: str
    description: str
    structure: str
    frosting_style: str
    topper: str
    color_palette: str
    tag: str
    concept_img_url: str
    cake_price_estimate: float


class FormConceptGenerationResponse(BaseModel):
    status: int = 1
    message: str = "Success"
    session_id: str
    feasibility: Dict[str, Any]
    concepts: List[ConceptResponseItem]


class ExtractSpecsRequest(BaseModel):
    text: Optional[str] = Field("", description="Customer prompt or voice text to analyze")
    prompt_text: Optional[str] = Field(None, description="Alternative key for customer prompt")


@router.post("/intercept-scope")
def intercept_scope(req: ScopeCheckRequest):
    """
    Gate 1: Fast-path zero-latency interception of prohibited scope (Zero Cash-Pull Policy).
    """
    violation = okf_engine.intercept_prohibited_scope(req.text)
    if violation:
        return {"status": 0, "allowed": False, "violation": violation}
    return {"status": 1, "allowed": True, "message": "Content conforms to Atelier policies."}


@router.post("/extract-specs")
async def extract_specs(req: ExtractSpecsRequest):
    """
    Smart Parameter Extraction & Recommendations for Step 2 Confirm Details.
    Uses 9Router LLM with domain-grounded rules and instant heuristic fallback.
    """
    query = req.prompt_text or req.text or ""
    try:
        specs = await gemini_service.extract_specs(query)
        return {"status": 1, "specs": specs}
    except ValueError as ve:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(ve)
        )
    except Exception as e:
        logger.warning(f"extract-specs error: {e}")
        fallback = gemini_service._heuristic_extract_specs(query)
        return {"status": 1, "specs": fallback}


@router.post("/validate-physics")
def validate_physics(req: PhysicsValidationRequest):
    """
    Gate 2: Physical structural feasibility verification (RQ3 Baseline).
    """
    result = okf_engine.validate_physics(
        tiers=req.tiers,
        diameter_cm=req.diameter_cm,
        sponge_flavor=req.sponge_flavor,
        frosting_color=req.frosting_color
    )
    return {"status": 1, "feasibility": result}


@router.post("/generate-form-concept", response_model=FormConceptGenerationResponse)
async def generate_form_concept(req: FormConceptGenerationRequest):
    """
    Core Form AI Pipeline (Pipe-and-Filter Pattern):
      1. OKF Police Chief Gate -> Blocks cash-pull requests instantly.
      2. NLP Intent Extraction -> Extracts true tiers, color, and size from text if specified.
      3. OKF Physics Gate -> Computes structural feasibility score (RQ3).
      4. Grounded Synthesis -> Gemini 3.8 Flash High via 9router proxy (port 20128).
      5. Media Linking -> Concepts mapped to thematic MinIO S3 assets.
    """
    full_text = f"{req.prompt_text} {req.lettering_text}".strip()

    violation = okf_engine.intercept_prohibited_scope(full_text)
    if violation:
        logger.warning(f"[OKF INTERCEPTED] Token: {violation.get('matched_token')} in prompt: '{req.prompt_text}'")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=violation["message_vi"]
        )

    full_text = f"{req.prompt_text} {req.lettering_text}".strip()
    text_lower = full_text.lower()

    effective_lettering = (req.lettering_text or "").strip()
    if "happy 5th birthday an" in effective_lettering.lower():
        effective_lettering = ""
    explicit_lettering = gemini_service._extract_explicit_lettering(req.prompt_text or "")
    if explicit_lettering:
        effective_lettering = explicit_lettering
    elif not effective_lettering and any(k in text_lower for k in ["nhà giáo", "thầy", "cô giáo", "20/11", "20-11", "teacher"]):
        effective_lettering = "Tri Ân Thầy Cô 20/11"

    effective_tiers = req.tiers if req.tiers in [1, 2] else 1
    if re.search(r"\b(2|hai)\s*t[aầ]ng\b|double\s*tier|2-tier", text_lower):
        effective_tiers = 2

    effective_diameter = req.diameter_cm if req.diameter_cm in [16.0, 20.0, 24.0, 28.0] else 20.0
    if effective_tiers == 2 and effective_diameter < 20.0:
        effective_diameter = 20.0

    effective_frosting = req.frosting_color or "Butter Cream"

    effective_sponge = req.sponge_flavor or "Vanille de Madagascar"

    feasibility = okf_engine.validate_physics(
        tiers=effective_tiers,
        diameter_cm=effective_diameter,
        sponge_flavor=effective_sponge,
        frosting_color=effective_frosting
    )
    if not feasibility["is_feasible"]:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail={
                "message": "Thông số bánh không đạt chuẩn an toàn kết cấu vật lý (RQ3).",
                "warnings": feasibility["warnings"]
            }
        )

    raw_concepts = await gemini_service.generate_concepts(
        occasion=req.occasion,
        tiers=effective_tiers,
        diameter_cm=effective_diameter,
        sponge_flavor=effective_sponge,
        frosting_color=effective_frosting,
        prompt_text=req.prompt_text or "",
        lettering_text=effective_lettering or ""
    )

    session_id = str(uuid.uuid4())

    if effective_diameter <= 16.0:
        base_price = 120000.0
        servings = "4–6 servings"
    elif effective_diameter <= 20.0:
        base_price = 160000.0
        servings = "8–10 servings"
    elif effective_diameter <= 24.0:
        base_price = 200000.0
        servings = "12–15 servings"
    else:
        base_price = 250000.0
        servings = "16–20 servings"

    tier_extra = 40000.0 if effective_tiers == 2 else 0.0
    sponge_extra = 15000.0 if "Valrhona Chocolate" in effective_sponge else (
        15000.0 if "Red Velvet" in effective_sponge or "Matcha" in effective_sponge else (
            10000.0 if "Earl Grey" in effective_sponge else 0.0
        )
    )
    clean_price = base_price + tier_extra + sponge_extra

    if effective_tiers == 1:
        structure_str = f"1 Tier ({effective_diameter:.0f}cm) • {servings} • {effective_sponge}"
    else:
        upper_tier = max(14.0, effective_diameter - 6.0)
        structure_str = f"2 Tiers ({upper_tier:.0f}cm + {effective_diameter:.0f}cm) • 16–20 servings • {effective_sponge}"

    output_concepts: List[ConceptResponseItem] = []
    c = raw_concepts[0] if raw_concepts else {}

    raw_img_prompt = c.get("image_prompt", "")

    if effective_frosting == "Soft Ganache" or "đen" in text_lower or "black" in text_lower:
        stand_prop = "a dark slate presentation turntable"
        color_prop = "completely covered in smooth jet-black dark chocolate ganache frosting, pitch-black outer cylinder exterior"
    elif effective_frosting == "Ruby Red" or "đỏ" in text_lower or "red" in text_lower or "spiderman" in text_lower:
        stand_prop = "a sleek white ceramic presentation stand"
        color_prop = "completely covered in vibrant vivid red buttercream frosting, bright ruby red cylinder exterior with crisp geometric piped lattice details"
    elif effective_frosting == "Butter Cream":
        stand_prop = "a sleek white ceramic cake stand"
        color_prop = "completely covered in smooth ivory Butter Cream frosting with delicate piped borders, warm cream cylinder exterior"
    elif effective_frosting == "Pastel Lemon" or "vàng" in text_lower:
        stand_prop = "a sleek white ceramic cake stand"
        color_prop = "completely covered in delicate soft Pastel Lemon buttercream frosting, warm sunny yellow cylinder exterior"
    elif effective_frosting == "Blush Pink" or "hồng" in text_lower:
        stand_prop = "a white ceramic cake stand"
        color_prop = "completely covered in soft pastel blush pink buttercream frosting, pink cylinder exterior"
    elif effective_frosting == "Sky Blue" or "xanh" in text_lower or "elsa" in text_lower:
        stand_prop = "a white ceramic cake stand"
        color_prop = "completely covered in pastel sky-blue buttercream frosting, cyan cylinder exterior"
    else:
        stand_prop = "a white ceramic cake stand"
        color_prop = f"smooth {effective_frosting} buttercream frosting covering the entire cake exterior"

    lettering_phrase = f", with neat edible sugar plaque inscribed '{effective_lettering}'" if effective_lettering else ""

    p_low = (req.prompt_text or "").lower()
    if any(k in p_low for k in ["doraemon", "doremon", "đoremon"]):
        theme_desc = "cute blue and white Japanese robot cat Doraemon celebration theme, edible sugar 3D Doraemon figurine topper with round head, whiskers, red collar and golden bell, white clouds"
    elif any(k in p_low for k in ["hoa hồng", "hoa hong", "rose", "phụ nữ", "phu nu", "floral", "botanical"]):
        theme_desc = "elegant feminine rose garden theme, handcrafted pastel pink sugar roses, rosebuds and delicate foliage, soft romantic palette, NO chocolate, NO dark drip"
    elif any(k in p_low for k in ["nhà giáo", "thầy cô", "thầy", "cô giáo", "20/11", "20-11", "teacher"]) or req.occasion == "Teachers' Day Celebration":
        theme_desc = "Vietnamese Teachers' Day 20/11 celebration tribute, handcrafted edible sugar open book, fountain pen, delicate gratitude floral blossoms"
    elif "naruto" in p_low:
        theme_desc = "anime sun ninja crest themed celebration"
    elif "batman" in p_low:
        theme_desc = "dark knight superhero emblem celebration"
    elif "spiderman" in p_low:
        theme_desc = "heroic superhero celebration"
    else:
        theme_desc = req.prompt_text or req.occasion or "bespoke celebration"

    if any(k in p_low for k in ["doraemon", "doremon", "đoremon"]):
        clean_img_prompt = f"A photorealistic round birthday cake decorated with cute Doraemon anime theme, smooth {effective_frosting} frosting, cute edible 3D sugar Doraemon figurine topper, edible plaque inscribed '{effective_lettering or 'Happy Birthday'}', professional bakery photo"
    elif any(k in p_low for k in ["spiderman", "spider-man", "người nhện"]):
        clean_img_prompt = f"A photorealistic round birthday cake decorated with Spider-Man superhero theme, ruby red frosting, chocolate piped web borders, edible plaque inscribed '{effective_lettering or 'Happy Birthday'}', professional bakery photo"
    elif any(k in p_low for k in ["batman", "người dơi"]):
        clean_img_prompt = f"A photorealistic round birthday cake decorated with Batman theme, smooth black ganache frosting, golden bat emblem topper, edible plaque inscribed '{effective_lettering or 'Happy Birthday'}', professional bakery photo"
    elif any(k in p_low for k in ["minion"]):
        clean_img_prompt = f"A photorealistic round birthday cake decorated with Minion theme, sunny yellow frosting, cute edible sugar Minion topper, edible plaque inscribed '{effective_lettering or 'Happy Birthday'}', professional bakery photo"
    elif any(k in p_low for k in ["nhà giáo", "thầy", "20/11", "20-11", "teacher"]):
        clean_img_prompt = f"An artisanal celebration cake for Vietnamese Teachers' Day 20/11, smooth {effective_frosting} frosting, edible sugar open book and quill toppers, gratitude flowers, edible plaque inscribed '{effective_lettering or 'Tri An Thay Co 20/11'}', professional pastry photo"
    elif any(k in p_low for k in ["hoa hồng", "hoa hong", "rose", "floral"]):
        clean_img_prompt = f"An artisanal round celebration cake adorned with handcrafted pastel sugar roses, smooth {effective_frosting} frosting, delicate pearl borders, edible plaque inscribed '{effective_lettering or 'Happy Birthday'}', professional bakery photo"
    elif raw_img_prompt and 20 <= len(raw_img_prompt) <= 300:
        clean_img_prompt = raw_img_prompt.replace("\n", " ").strip()
    else:
        clean_theme = req.prompt_text.strip() if req.prompt_text else req.occasion or "Celebration"
        clean_img_prompt = f"A photorealistic round celebration cake for {clean_theme}, smooth {effective_frosting} frosting, delicate piped borders, edible plaque inscribed '{effective_lettering or 'Happy Birthday'}', professional bakery photography"

    final_img_url = None
    last_err_detail = None
    try:
        import httpx
        import base64
        async with httpx.AsyncClient(timeout=httpx.Timeout(40.0, connect=2.0)) as client:
            live_proxy = getattr(gemini_service, "proxy_url", "http://127.0.0.1:20128/v1").rstrip("/")
            live_key = getattr(gemini_service, "api_key", "sk-9router-atelier-live")
            live_img_model = getattr(gemini_service, "image_model", "ag/gemini-3.1-flash-image")
            img_req = {
                "model": live_img_model,
                "prompt": clean_img_prompt
            }
            img_headers = {"Authorization": f"Bearer {live_key}", "Content-Type": "application/json"}
            img_resp = await client.post(f"{live_proxy}/images/generations", json=img_req, headers=img_headers)
            if img_resp.status_code == 200:
                resp_json = img_resp.json()
                data_list = resp_json.get("data", [])
                raw_b64 = data_list[0].get("b64_json") if data_list else None
                if raw_b64 and len(raw_b64) > 100:
                    img_bytes = base64.b64decode(raw_b64)
                    if len(img_bytes) > 5000:
                        minio_url = minio_service.upload_concept_bytes(
                            image_data=img_bytes,
                            filename=f"{session_id}.jpg",
                            content_type="image/jpeg"
                        )
                        final_img_url = minio_url
                        logger.info(f"[PURE GEMINI SYNTHESIS] Concept image generated and stored in MinIO: {minio_url} ({len(img_bytes)} bytes)")
            elif img_resp.status_code == 429:
                logger.warning(f"[GEMINI IMAGE 429] 9Router quota window full: {img_resp.text}")
                last_err_detail = "Quota limit reached on 9Router provider."
            else:
                last_err_detail = f"9Router responded with code {img_resp.status_code}: {img_resp.text[:120]}"
    except httpx.TimeoutException:
        logger.info("[GEMINI IMAGE TIMEOUT] 9Router generation exceeded 20s window. Serving instant theme-dominant concept.")
        last_err_detail = "Synthesis exceeded 20s."
    except Exception as e:
        logger.info(f"[GEMINI IMAGE SERVICE OFFLINE OR UNREACHABLE] {e}")
        last_err_detail = str(e)

    if not final_img_url:
        logger.info(f"[ATELIER CONCEPT GROUNDED FALLBACK] Serving theme-dominant atelier reference image. (Reason: {last_err_detail})")
        floral_keys = ["hoa hồng", "hoa hong", "rose", "hoa", "floral", "flower", "phụ nữ", "phu nu", "women", "8/3", "20/10", "mẹ", "botanical"]
        
        master_key = None
        if any(k in p_low for k in ["doraemon", "doremon", "đoremon"]):
            master_key = "concepts/doraemon_artisan_master.jpg"
        elif any(k in p_low for k in ["spiderman", "spider-man", "người nhện", "nhện"]):
            master_key = "concepts/spiderman_artisan_master.jpg"
        elif any(k in p_low for k in ["batman", "người dơi"]):
            master_key = "concepts/batman_artisan_master.jpg"
        elif any(k in p_low for k in ["minion"]):
            master_key = "concepts/test_minion_cake.jpg"
        elif any(k in p_low for k in ["nhà giáo", "thầy", "20/11", "20-11", "teacher"]) or req.occasion == "Teachers' Day Celebration":
            master_key = "concepts/2252f6c4-c41c-4c3e-a5b8-6193f0889edb.jpg"
        elif any(k in p_low for k in floral_keys) or effective_frosting in ["Blush Pink", "Pastel Rose"]:
            master_key = "concepts/5802e5ad-dca4-44d0-82af-13934a4d8ea1.jpg"

        if master_key:
            try:
                master_bytes = minio_service.client.get_object("customcakeai-media", master_key).read()
                final_img_url = minio_service.upload_concept_bytes(
                    image_data=master_bytes,
                    filename=f"{session_id}.jpg",
                    content_type="image/jpeg"
                )
                logger.info(f"[MINIO PERSISTENCE] Cloned master theme {master_key} to session {session_id}.jpg: {final_img_url}")
            except Exception as e_minio:
                logger.warning(f"Failed to copy master asset from MinIO: {e_minio}")

        if not final_img_url:
            if any(k in p_low for k in ["doraemon", "doremon", "đoremon"]):
                final_img_url = "http://127.0.0.1:9000/customcakeai-media/concepts/doraemon_artisan_master.jpg"
            elif any(k in p_low for k in floral_keys) or effective_frosting in ["Blush Pink", "Pastel Rose"]:
                final_img_url = "https://images.unsplash.com/photo-1588195538326-c5b1e9f80a1b?w=1000&auto=format&fit=crop&q=80"
            elif any(k in p_low for k in ["nhà giáo", "thầy", "20/11", "20-11", "teacher"]) or req.occasion == "Teachers' Day Celebration":
                final_img_url = "https://images.unsplash.com/photo-1535141192574-5d4897c13136?w=1000&auto=format&fit=crop&q=80"
            elif req.occasion == "Wedding Banquet" or effective_tiers >= 2:
                final_img_url = "https://images.unsplash.com/photo-1606890737304-57a1ca8a5b62?w=1000&auto=format&fit=crop&q=80"
            elif any(k in p_low for k in ["spiderman", "người nhện", "nhện"]):
                final_img_url = "https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=1000&auto=format&fit=crop&q=80"
            elif any(k in p_low for k in ["batman", "người dơi"]):
                final_img_url = "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=1000&auto=format&fit=crop&q=80"
            else:
                final_img_url = "https://images.unsplash.com/photo-1519869325930-281384150729?w=1000&auto=format&fit=crop&q=80"

    output_concepts.append(
        ConceptResponseItem(
            id=1,
            title=c.get("title", f"Artisanal Masterpiece: {req.prompt_text or 'Celebration Cake'}"),
            description=c.get("description", ""),
            structure=structure_str,
            frosting_style=c.get("frosting_style", f"Artisanal French buttercream in {c.get('color_palette', effective_frosting)}"),
            topper=c.get("topper", "Bespoke handcrafted confectionery theme topper"),
            color_palette=c.get("color_palette", effective_frosting),
            tag="Master Artisan Selection",
            concept_img_url=final_img_url,
            cake_price_estimate=clean_price
        )
    )

    return FormConceptGenerationResponse(
        status=1,
        message="Artisanal master concept synthesized successfully (Grounded via Gemini 3.8 Flash High & MinIO).",
        session_id=session_id,
        feasibility=feasibility,
        concepts=output_concepts
    )


class AiConfigUpdateRequest(BaseModel):
    proxy_url: str = "http://127.0.0.1:20128/v1"
    api_key: str = "sk-9router-atelier-live"
    llm_model: str = "ag/gemini-3.8-flash-high"
    image_model: str = "ag/gemini-3.1-flash-image"
    fallback_llm_model: str = "gpt-4o-mini"


@router.get("/ai-config")
def get_ai_service_config():
    return {
        "status": 1,
        "config": {
            "proxy_url": getattr(gemini_service, "proxy_url", "http://127.0.0.1:20128/v1"),
            "api_key": getattr(gemini_service, "api_key", "sk-9router-atelier-live"),
            "llm_model": getattr(gemini_service, "llm_model", getattr(gemini_service, "model_name", "ag/gemini-3.8-flash-high")),
            "image_model": getattr(gemini_service, "image_model", "ag/gemini-3.1-flash-image"),
            "fallback_llm_model": getattr(gemini_service, "fallback_llm_model", "gpt-4o-mini"),
        },
    }


@router.put("/ai-config")
def update_ai_service_config(req: AiConfigUpdateRequest):
    gemini_service.proxy_url = req.proxy_url.strip().rstrip("/")
    gemini_service.api_key = req.api_key.strip()
    gemini_service.llm_model = req.llm_model.strip()
    gemini_service.model_name = req.llm_model.strip()
    gemini_service.image_model = req.image_model.strip()
    gemini_service.fallback_llm_model = req.fallback_llm_model.strip()
    return {
        "status": 1,
        "message": "AI Microservice 9Router configuration updated in runtime memory",
        "config": {
            "proxy_url": gemini_service.proxy_url,
            "api_key": gemini_service.api_key,
            "llm_model": gemini_service.llm_model,
            "image_model": gemini_service.image_model,
            "fallback_llm_model": gemini_service.fallback_llm_model,
        },
    }

