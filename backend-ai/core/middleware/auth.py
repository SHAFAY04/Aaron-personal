from fastapi import Request, HTTPException, status
from fastapi.responses import JSONResponse
from fastapi.security import HTTPAuthorizationCredentials

from common.public import is_public_endpoint
from core.config import settings
from core.jwt import verify_token


async def auth_middleware(request: Request, call_next, app):
    """Global authentication middleware that applies to all endpoints except public ones"""

    endpoint = request.url.path
    route = None

    # Find the matching route
    for route_obj in app.routes:
        if hasattr(route_obj, 'path') and hasattr(route_obj, 'endpoint'):
            # Check if the path matches (considering path parameters)
            if route_obj.path == endpoint or (hasattr(route_obj, 'path_regex') and route_obj.path_regex.match(endpoint)):
                route = route_obj
                break

    # Allow docs & schema
    if endpoint.startswith(("/openapi")):
        return await call_next(request)

    # Allow public endpoints
    if route and hasattr(route, 'endpoint') and is_public_endpoint(route.endpoint):
        print(f"[DEBUG] Public endpoint accessed: {endpoint}")
        
        return await call_next(request)

    # For all other endpoints, verify backend key
    try:
        
        api_key_header = request.headers.get("x-api-key")
        backend_ai_api_key = settings.X_API_KEY

        if (
            not api_key_header 
            or not backend_ai_api_key 
            or not api_key_header.strip() == backend_ai_api_key.strip()
        ):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Missing or invalid x-api-key header"
            )

    except HTTPException as e:
        print(f"[DEBUG] Authentication failed: {e.detail}")
        return JSONResponse(
            status_code=e.status_code,
            content={"detail": e.detail}
        )
    except Exception as e:
        print(f"[DEBUG] Authentication error: {str(e)}")
        return JSONResponse(
            status_code=status.HTTP_401_UNAUTHORIZED,
            content={"detail": "Authentication failed"}
        )

    return await call_next(request)
