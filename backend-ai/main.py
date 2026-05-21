# app/main.py
from fastapi import FastAPI, HTTPException, Request, status
from fastapi.responses import JSONResponse
from fastapi.security import HTTPAuthorizationCredentials
from fastapi.openapi.utils import get_openapi
from fastapi.middleware.cors import CORSMiddleware
from common.public import is_public_endpoint, public
from common.smart_router import SmartAPIRouter
from core.config import settings
from core.jwt import verify_token
from core.middleware.auth import auth_middleware
from core.openapi import custom_openapi
from modules.ocr_manager.service import OcrManager
from modules.user.route import router as users_router
from modules.auth.route import router as auth_router
from modules.scrapper_tool.route import router as scraper_router
from modules.parcel_manager.route import router as parcel_manager_router
from modules.ocr_manager.route import router as ocr_manager_router
from modules.pdf_processing.route import router as pdf_processing_router
from modules.kag.route import router as kag_router
from modules.knowledge_base.route import router as knowledge_base_router

app = FastAPI(title=settings.APP_NAME)

# Inject custom OpenAPI
app.openapi = lambda: custom_openapi(
    app, title=settings.APP_NAME, version="1.0.0")


# Add authentication middleware
@app.middleware("http")
async def middleware_entrypoint(request: Request, call_next):
    return await auth_middleware(request, call_next, app)


# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, replace with specific domains
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


router = SmartAPIRouter()


@router.get("/health-check")
@public
async def health_check():
    return {
        "status": "healthy",
        "service": settings.APP_NAME,
        "env": settings.APP_ENV,
        "version": "1.0.0",
    }


@router.get("/private-health-check")
async def private_health_check():
    return {
        "status": "healthy",
        "service": settings.APP_NAME,
        "env": settings.APP_ENV,
        "version": "1.0.0",
    }


# Routers
app.include_router(router)
app.include_router(auth_router)
app.include_router(parcel_manager_router)
app.include_router(users_router)
app.include_router(scraper_router)
app.include_router(ocr_manager_router)
app.include_router(pdf_processing_router)
app.include_router(kag_router)
app.include_router(knowledge_base_router)

