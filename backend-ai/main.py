# app/main.py
from fastapi import FastAPI,  Request
from fastapi.middleware.cors import CORSMiddleware
from common.public import public
from common.smart_router import SmartAPIRouter
from core.config import settings
from core.middleware.auth import auth_middleware
from core.openapi import custom_openapi
from modules.scrapper_tool.route import router as scraper_router
from modules.ocr_manager.route import router as ocr_manager_router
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
app.include_router(scraper_router)
app.include_router(ocr_manager_router)
app.include_router(knowledge_base_router)

