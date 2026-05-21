import uuid
from typing import Any, Dict, List

import httpx
from fastapi import HTTPException

from common.public import public
from common.smart_router import SmartAPIRouter
from modules.kag.schema import CreateEmbeddingsAndKagRequest
from modules.kag.service import KagService
from modules.pdf_processing.service import PdfProcessingService
from modules.s3.service import S3Service

router = SmartAPIRouter(prefix="/kag", tags=["KAG"])


@router.post("/create-embeddings-and-kag")
@public
async def create_embeddings_and_kag(body: CreateEmbeddingsAndKagRequest) -> Dict[str, Any]:
    """
    Entry point:
    - Accept an S3 presigned GET URL (document stays in memory; nothing written to disk)
    - Convert bytes to chunks using `PdfProcessingService.process_pdf_bytes`
    - Create embeddings and upsert them into Qdrant via HTTP
    """
    s3_service = S3Service()
    try:
        pdf_bytes = await s3_service.download_bytes_from_presigned_url(body.preSignedUrl)
    except httpx.HTTPStatusError as e:
        raise HTTPException(
            status_code=502,
            detail=f"Failed to download document: HTTP {e.response.status_code}",
        ) from e
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e)) from e
    except Exception as e:
        raise HTTPException(
            status_code=502, detail=f"Failed to download document: {str(e)}"
        ) from e

    if not pdf_bytes:
        raise HTTPException(status_code=400, detail="Downloaded file is empty")

    file_id = str(uuid.uuid4())
    file_name = (
        (body.fileName or "").strip()
        or s3_service.filename_hint_from_url(body.preSignedUrl)
        or "document.pdf"
    )

    pdf_processing_service = PdfProcessingService()
    try:
        chunks = pdf_processing_service.process_pdf_bytes(pdf_bytes)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e)) from e

    service = KagService()
    await service.create_embeddings_and_kag(chunks, file_id, file_name)

    return {"status": "ok", "file_id": file_id, "file_name": file_name, "chunks": chunks}

@router.post("/ask")
@public
async def answer_query(user_query: str) -> Dict[str, Any]:
    
    service = KagService()
    return await service.answer_query(user_query.strip())
   
