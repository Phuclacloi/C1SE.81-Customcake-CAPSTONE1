from typing import Optional
from fastapi import APIRouter, HTTPException, Query, status

from app.schemas.response_envelope import ApiResponse
from app.services.recommendation_service import (
    AIServiceUnavailableError,
    CakeNotFoundError,
    ModelConsistencyError,
    recommend_by_query,
    recommend_for_cake,
)

router = APIRouter()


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
