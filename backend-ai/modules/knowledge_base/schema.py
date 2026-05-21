from typing import Any, Dict, List, Optional

from pydantic import BaseModel, ConfigDict, Field


# ── Ingestion ──


class IngestRequest(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    fileId: int = Field(...,
                        description="Unique integer identifier for the document")
    preSignedUrl: str = Field(
        ..., description="S3 presigned GET URL for the document"
    )
    fileName: Optional[str] = Field(
        default=None, description="Original filename for metadata"
    )


class GeographicScope(BaseModel):
    city: Optional[str] = None
    county: Optional[str] = None
    state: Optional[str] = None
    region: Optional[str] = None


class DocumentMetadata(BaseModel):
    document_type: str = "other"
    market_area: Optional[str] = None
    sub_market: Optional[str] = None
    property_sectors: List[str] = Field(default_factory=list)
    date_context: Optional[str] = None
    geographic_scope: GeographicScope = Field(default_factory=GeographicScope)
    key_topics: List[str] = Field(default_factory=list)
    data_quality: str = "unknown"
    summary: str = ""


class IngestResponse(BaseModel):
    status: str
    file_id: str
    file_name: str
    total_chunks: int
    metadata: DocumentMetadata


# ── Q&A ──


class QueryFilters(BaseModel):
    property_sectors: Optional[List[str]] = None
    document_type: Optional[str] = None
    city: Optional[str] = None
    county: Optional[str] = None
    state: Optional[str] = None
    region: Optional[str] = None


class AskRequest(BaseModel):
    query: str = Field(..., description="Natural language question")
    filters: Optional[QueryFilters] = None
    top_k: int = Field(default=8, ge=1, le=50)


class SourceReference(BaseModel):
    """One retrieved chunk. `file_id` matches Nest `media.id` / ingest `fileId` for URL enrichment."""

    document_name: str
    document_type: str
    date_context: Optional[str] = None
    relevant_excerpt: str
    page_numbers: List[int] = Field(default_factory=list)
    relevance_score: float
    file_id: Optional[str] = Field(
        default=None,
        description="Media / ingest id (string) for presigned document links in backend-core",
    )


class SearchStats(BaseModel):
    chunks_retrieved: int
    unique_documents: int
    filters_applied: Dict[str, Any] = Field(default_factory=dict)


class AskResponse(BaseModel):
    answer: str
    confidence: str  # high | medium | low | no_coverage
    sources: List[SourceReference] = Field(default_factory=list)
    knowledge_gaps: List[str] = Field(default_factory=list)
    search_stats: SearchStats
