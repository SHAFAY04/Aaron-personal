from fastapi import Request, HTTPException, status
from fastapi.responses import JSONResponse
from fastapi.security import HTTPAuthorizationCredentials

from common.public import is_public_endpoint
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
    if endpoint.startswith(("/docs", "/openapi", "/redoc")):
        return await call_next(request)

    # Allow public endpoints
    if route and hasattr(route, 'endpoint') and is_public_endpoint(route.endpoint):
        print(f"[DEBUG] Public endpoint accessed: {endpoint}")
        return await call_next(request)

    # For all other endpoints, verify token
    try:
        auth_header = request.headers.get("Authorization")
        if not auth_header or not auth_header.startswith("Bearer "):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Missing or invalid authorization header"
            )

        credentials = HTTPAuthorizationCredentials(
            scheme="Bearer",
            credentials=auth_header.split(" ")[1]
        )

        # Verify token
        verify_token(credentials)

        # You can also attach payload to request.state if needed
        # request.state.user = payload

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
