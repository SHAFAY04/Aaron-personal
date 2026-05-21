from fastapi import APIRouter


class SmartAPIRouter(APIRouter):
    def add_api_route(self, path: str, *args, **kwargs):
        # Ensure leading slash
        if not path.startswith("/"):
            path = "/" + path

        # Remove trailing slash, but keep "/" intact
        if len(path) > 1 and path.endswith("/"):
            path = path.rstrip("/")

        return super().add_api_route(path, *args, **kwargs)
