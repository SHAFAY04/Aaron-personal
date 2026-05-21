import httpx
from core.config import settings


class RegridService:
    def __init__(self):
        self.api_key = settings.REGRID_ACCESS_TOKEN
        self.base_url = settings.REGRID_BASE_URL

    async def fetch_parcels(self, params: dict) -> dict:
        """Fetch parcels from Regrid API"""
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{self.base_url}/parcels",
                params={**params, "api_key": self.api_key},
                timeout=30
            )
            response.raise_for_status()
            return response.json()
