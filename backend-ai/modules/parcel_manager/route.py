from fastapi import Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from common.dependency import get_db
from common.pagination import Page, PageParams, to_offset_limit
from common.public import public
from common.smart_router import SmartAPIRouter

from modules.parcel_manager.parcel_sync_service import ParcelSyncService
from modules.user.repository import UserRepository


router = SmartAPIRouter(prefix="/parcel-manager", tags=["Parcel Manager"])


@router.get("sync-from-dummy")
@public
async def sync_from_dummy():
    service = ParcelSyncService()
    # filename = 'example_regrid_data.json'
    filename = 'parcel_data.json'
    result = service.sync_from_dummy(filename)
    return result


@router.get("create-tables")
@public
async def create_tables():
    service = ParcelSyncService()
    result = service.create_tables()
    return result
