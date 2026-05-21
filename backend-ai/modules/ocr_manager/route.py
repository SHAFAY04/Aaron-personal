from common.smart_router import SmartAPIRouter
from common.public import public
from modules.ocr_manager.schema import PerformOcrRequest
from modules.ocr_manager.service import OcrManager

router = SmartAPIRouter(prefix="/document-ocr", tags=["Ocr"])


@router.post("/perform-ocr")
@public
async def perform_ocr(body: PerformOcrRequest):
    service = OcrManager()

    return await service.perform_ocr(body.preSignedUrl)
