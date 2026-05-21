import uuid
from typing import Any, Dict

from fastapi import File, HTTPException, UploadFile

from common.smart_router import SmartAPIRouter
from modules.pdf_processing.service import PdfProcessingService

router = SmartAPIRouter(prefix="/pdf-processing", tags=["PDF Processing"])


@router.post("/process")
async def process_pdf(file: UploadFile = File(...)) -> Dict[str, Any]:
    if not file:
        raise HTTPException(status_code=400, detail="Missing file")

    # UploadFile.read() gives raw bytes (no extra lib needed).
    pdf_bytes = await file.read()
    if not pdf_bytes:
        print("didnt get the file ")
        raise HTTPException(status_code=400, detail="Uploaded file is empty")

    pdf_processing_service = PdfProcessingService()
    try:
        chunks = pdf_processing_service.process_pdf_bytes(pdf_bytes)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e)) from e

    file_id = str(uuid.uuid4())
    file_name = file.filename or "uploaded.pdf"

    return {
        "chunks": chunks,
        "file_id": file_id,
        "file_name": file_name,
    }
