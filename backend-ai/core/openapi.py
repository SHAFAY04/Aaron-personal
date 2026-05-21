from fastapi.openapi.utils import get_openapi
from common.public import is_public_endpoint


def custom_openapi(app, title: str, version: str, description: str = "API docs"):
    """
    Generate a custom OpenAPI schema with BearerAuth
    and mark @public endpoints as unsecured.
    """
    if app.openapi_schema:
        return app.openapi_schema

    openapi_schema = get_openapi(
        title=title,
        version=version,
        description=description,
        routes=app.routes,
    )

    # Add Bearer token scheme
    openapi_schema["components"]["securitySchemes"] = {
        "BearerAuth": {
            "type": "http",
            "scheme": "bearer",
            "bearerFormat": "JWT",
        }
    }

    # Default: all endpoints require BearerAuth
    openapi_schema["security"] = [{"BearerAuth": []}]

    # Override for @public endpoints
    for route in app.routes:
        if hasattr(route, "endpoint") and is_public_endpoint(route.endpoint):
            path = route.path
            methods = [method.lower() for method in route.methods or []]

            for method in methods:
                if (
                    path in openapi_schema["paths"]
                    and method in openapi_schema["paths"][path]
                ):
                    # Explicitly mark as public (no security)
                    openapi_schema["paths"][path][method]["security"] = []

    app.openapi_schema = openapi_schema
    return app.openapi_schema
