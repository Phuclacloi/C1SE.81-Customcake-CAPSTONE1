from typing import Optional
from fastapi import APIRouter, HTTPException, Query, status
from pydantic import BaseModel, Field

from app.schemas.response_envelope import ApiResponse
from app.services.recommendation_service import (
    AIServiceUnavailableError,
    CakeNotFoundError,
    ModelConsistencyError,
    recommend_by_image,
    recommend_by_query,
    recommend_for_cake,
)

router = APIRouter()


class StudioImageRecommendationRequest(BaseModel):
    image_url: str = Field(..., min_length=1, description="Studio concept image URL or data URI")
    query_text: Optional[str] = Field(default="", max_length=300, description="Optional Studio prompt or cake title")
    limit: int = Field(default=5, ge=1, le=20)


@router.get("/catalog/cakes/{cake_id}/recommendations", response_model=ApiResponse)
def get_cake_recommendations(
    cake_id: str,
    limit: int = Query(default=5, ge=1, le=20),
):
    """Recommend visually and stylistically similar catalog cakes for a source cake."""
    try:
        data = recommend_for_cake(cake_id, limit=limit)
    except CakeNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
    except ModelConsistencyError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(exc),
        ) from exc
    return ApiResponse.success(data=data)


@router.get("/catalog/recommendations", response_model=ApiResponse)
def get_query_recommendations(
    q: str = Query(default="", max_length=300),
    cake_id: Optional[str] = Query(default=None),
    limit: int = Query(default=5, ge=1, le=20),
):
    """Recommend catalog cakes via hybrid CLIP text search + bilingual lexical RRF, or cold-start."""
    try:
        data = recommend_by_query(query=q, cake_id=cake_id, limit=limit)
    except CakeNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
    except AIServiceUnavailableError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except ModelConsistencyError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(exc),
        ) from exc
    return ApiResponse.success(data=data)


@router.post("/catalog/recommendations/by-image", response_model=ApiResponse)
def get_studio_image_recommendations(req: StudioImageRecommendationRequest):
    """Recommend top catalog cakes matching a Studio-generated concept image via CLIP vision + pgvector."""
    try:
        data = recommend_by_image(
            image_url=req.image_url,
            query_text=req.query_text or "",
            limit=req.limit,
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc
    except AIServiceUnavailableError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except ModelConsistencyError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(exc),
        ) from exc
    return ApiResponse.success(data=data)
