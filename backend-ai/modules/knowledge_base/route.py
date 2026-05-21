from typing import Any, Dict, List

import httpx
from fastapi import HTTPException

from common.public import public
from common.smart_router import SmartAPIRouter
from modules.knowledge_base.schema import AskRequest, IngestRequest
from modules.knowledge_base.service import KnowledgeBaseService
from modules.s3.service import S3Service

router = SmartAPIRouter(prefix="/knowledge-base", tags=["Knowledge Base"])


@router.post("/ingest")
@public
async def ingest_document(body: IngestRequest) -> Dict[str, Any]:
    """
    Ingest a document (PDF or DOCX) into the knowledge base.

    Downloads from a presigned S3 URL, extracts text, classifies metadata,
    produces semantic chunks, embeds them, and stores in Qdrant with metadata
    payloads for filtered retrieval.
    """
    s3 = S3Service()
    try:
        file_bytes = await s3.download_bytes_from_presigned_url(body.preSignedUrl)
    except httpx.HTTPStatusError as exc:
        raise HTTPException(
            502, f"Failed to download document: HTTP {exc.response.status_code}"
        ) from exc
    except ValueError as exc:
        raise HTTPException(400, str(exc)) from exc
    except Exception as exc:
        raise HTTPException(
            502, f"Failed to download document: {exc}") from exc

    if not file_bytes:
        raise HTTPException(400, "Downloaded file is empty")

    file_id = str(body.fileId)
    file_name = (
        (body.fileName or "").strip()
        or s3.filename_hint_from_url(body.preSignedUrl)
        or "document.pdf"
    )

    service = KnowledgeBaseService()
    result = await service.ingest_document(file_bytes, file_id, file_name)
    return result.model_dump()


@router.post("/ask")
@public
async def ask_knowledge_base(body: AskRequest) -> Dict[str, Any]:
    """
    Query the knowledge base with a natural-language question.

    The system decomposes the query into semantic search terms and metadata
    filters, searches Qdrant, re-ranks by temporal freshness, and synthesises
    an answer with citations and confidence scoring.
    """
    if not body.query.strip():
        raise HTTPException(400, "Query cannot be empty")

    filters = None
    if body.filters:
        filters = {
            k: v for k, v in body.filters.model_dump().items() if v is not None
        }

    service = KnowledgeBaseService()
    result = await service.ask(body.query.strip(), filters, body.top_k)
    return result.model_dump()


@router.get("/documents")
@public
async def list_documents() -> List[Dict[str, Any]]:
    """List all documents in the knowledge base (grouped by file_id)."""
    service = KnowledgeBaseService()
    return await service.list_documents()


@router.delete("/documents/{file_id}")
@public
async def delete_document(file_id: str) -> Dict[str, Any]:
    """Delete all chunks for a document from the knowledge base."""
    if not file_id.strip():
        raise HTTPException(400, "file_id is required")

    service = KnowledgeBaseService()
    return await service.delete_document(file_id.strip())


@router.post("/documents/{file_id}/reingest")
@public
async def reingest_document(file_id: str, body: IngestRequest) -> Dict[str, Any]:
    """
    Re-ingest a document: deletes existing chunks for file_id, then
    re-downloads and re-ingests from the presigned URL.
    """
    service = KnowledgeBaseService()

    await service.delete_document(file_id.strip())

    s3 = S3Service()
    try:
        file_bytes = await s3.download_bytes_from_presigned_url(body.preSignedUrl)
    except httpx.HTTPStatusError as exc:
        raise HTTPException(
            502, f"Failed to download document: HTTP {exc.response.status_code}"
        ) from exc
    except ValueError as exc:
        raise HTTPException(400, str(exc)) from exc
    except Exception as exc:
        raise HTTPException(
            502, f"Failed to download document: {exc}") from exc

    if not file_bytes:
        raise HTTPException(400, "Downloaded file is empty")

    file_name = (
        (body.fileName or "").strip()
        or s3.filename_hint_from_url(body.preSignedUrl)
        or "document.pdf"
    )

    result = await service.ingest_document(file_bytes, file_id.strip(), file_name)
    return result.model_dump()
