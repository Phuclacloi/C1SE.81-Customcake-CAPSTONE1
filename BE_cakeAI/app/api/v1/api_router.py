from fastapi import APIRouter, Response
from app.schemas.response_envelope import ApiResponse
from app.services.pricing_service import PricingCalculationService

from app.api.v1.endpoints import client
from app.api.v1.endpoints import recommendation
from app.api.v1.endpoints import sales
from app.api.v1.endpoints import kitchen
from app.api.v1.endpoints import decorator
from app.api.v1.endpoints import admin
from app.api.v1.endpoints import webhook
from app.api.v1.endpoints import voice
from app.api.v1.endpoints import feasibility_production

api_router = APIRouter()

# Authoritative Root Pricing Engine (/api/v1/pricing)
@api_router.get("/pricing", response_model=ApiResponse, tags=["Pricing Engine"])
def get_root_pricing_matrix(response: Response):
    """Retrieve authoritative live 5-part pricing matrix directly from PostgreSQL."""
    response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate"
    response.headers["Pragma"] = "no-cache"
    return ApiResponse.success(
        data=PricingCalculationService.get_catalog_pricing_matrix(),
        message="Live pricing matrix retrieved successfully from PostgreSQL",
    )

# Actor 1: Customer Storefront & Studio (/api/v1/client)
api_router.include_router(client.router, prefix="/client", tags=["Client (Customer)"])
api_router.include_router(recommendation.router, prefix="/client", tags=["Client (Customer)"])

# Actor 2: Sales & Order Approval (/api/v1/sales)
api_router.include_router(sales.router, prefix="/sales", tags=["Sales Staff (NV-BH)"])

# Actor 3: Kitchen Station Board (/api/v1/kitchen)
api_router.include_router(kitchen.router, prefix="/kitchen", tags=["Kitchen Staff (NV-BEP)"])

# Actor 4: Decorator Station Board (/api/v1/decorator)
api_router.include_router(decorator.router, prefix="/decorator", tags=["Decorator (NV-DECOR)"])

# Actor 5: Atelier Administration (/api/v1/admin)
api_router.include_router(admin.router, prefix="/admin", tags=["Admin (ADMIN)"])

# Subsystem: Studio Voice & Audio Processing Pipeline (/api/v1/voice)
api_router.include_router(voice.router, prefix="/voice", tags=["Voice & Audio Pipeline"])

# External: SePay Banking Webhook (/api/v1/webhook and plural alias /api/v1/webhooks)
api_router.include_router(webhook.router, prefix="/webhook", tags=["Payments & Webhook"])
api_router.include_router(webhook.router, prefix="/webhooks", tags=["Payments & Webhook"], include_in_schema=False)

# Subsystem: Kitchen & Feasibility Engine (Thông - RQ3)
api_router.include_router(feasibility_production.router, tags=["Kitchen & Feasibility Engine (Thông - RQ3)"])
