from fastapi import APIRouter
import time
from common.smart_router import SmartAPIRouter
from common.public import public
from modules.scrapper_tool.service import ScrapperService

router = SmartAPIRouter(prefix="/scrapper-tool", tags=["Scrapper"])


@router.get("/scrape-washington/{parcel_number}")
@public
def scrape_washington(parcel_number: str):
    start_time = time.perf_counter()
    service = ScrapperService()
    print(parcel_number)
    data = service.scrape_washington_stealth(parcel_number)
    elapsed_seconds = time.perf_counter() - start_time
    print(f"scrape_washington took {elapsed_seconds:.2f} seconds")
    return data


@router.get("/scrape-benton/{parcel_number}")
@public
def scrape_benton(parcel_number: str):
    start_time = time.perf_counter()
    service = ScrapperService()
    print(parcel_number)
    data = service.scrape_benton(parcel_number)
    elapsed_seconds = time.perf_counter() - start_time
    print(f"scrape_benton took {elapsed_seconds:.2f} seconds")
    return data
