"""
KnowledgeBaseService — document ingestion + hybrid retrieval engine.

Ingestion:  PDF bytes → page extraction → metadata classification →
            semantic chunking → batch embedding → Qdrant upsert.

Retrieval:  Natural-language query → query decomposition → Qdrant
            (metadata filter + vector search) → temporal re-rank →
            LLM synthesis with citations + confidence scoring.
"""

import json
import logging
import re
import uuid
from typing import Any, Dict, List, Optional

import httpx
from fastapi import HTTPException
from openai import OpenAI

from core.config import settings
from modules.knowledge_base.chunker import semantic_chunk
from modules.knowledge_base.document_reader import extract_pages
from modules.knowledge_base.prompts import (
    METADATA_EXTRACTION_PROMPT,
    QUERY_DECOMPOSITION_PROMPT,
    SYNTHESIS_PROMPT,
)
from modules.knowledge_base.schema import (
    AskResponse,
    DocumentMetadata,
    GeographicScope,
    IngestResponse,
    SearchStats,
    SourceReference,
)

logger = logging.getLogger(__name__)

_EMBED_MODEL = "text-embedding-3-small"
_EMBED_BATCH_LIMIT = 2048
_QDRANT_UPSERT_BATCH = 100
_MAX_CONTEXT_CHUNKS = 8  # cap chunks fed into the synthesis LLM call


class KnowledgeBaseService:
    """Stateless service — safe to instantiate per request."""

    def __init__(self) -> None:
        self._openai: Optional[OpenAI] = None
        api_key = settings.OPENAI_API_KEY
        self._model = getattr(settings, "OPENAI_MODEL", "gpt-4o") or "gpt-4o"

        if api_key:
            try:
                self._openai = OpenAI(api_key=api_key)
            except Exception as exc:
                logger.error("Failed to initialise OpenAI client: %s", exc)

        self._qdrant_base = settings.QDRANT_URL.rstrip("/")
        self._collection = getattr(
            settings, "QDRANT_KB_COLLECTION", "knowledge_base_chunks"
        )

    # ── OpenAI helpers ───────────────────────────────────────────────

    def _require_openai(self) -> OpenAI:
        if self._openai is None:
            raise RuntimeError("OPENAI_API_KEY is not configured")
        return self._openai

    def _embed_texts(self, texts: List[str]) -> List[List[float]]:
        client = self._require_openai()
        vectors: List[List[float]] = []
        for i in range(0, len(texts), _EMBED_BATCH_LIMIT):
            batch = texts[i: i + _EMBED_BATCH_LIMIT]
            resp = client.embeddings.create(model=_EMBED_MODEL, input=batch)
            vectors.extend(d.embedding for d in resp.data)
        return vectors

    def _embed_query(self, text: str) -> List[float]:
        return self._embed_texts([text])[0]

    def _llm_json(self, prompt: str) -> Any:
        client = self._require_openai()
        resp = client.chat.completions.create(
            model=self._model,
            temperature=0,
            response_format={"type": "json_object"},
            messages=[{"role": "user", "content": prompt}],
        )
        raw = resp.choices[0].message.content or "{}"
        return json.loads(raw)

    def _llm_text(self, prompt: str) -> str:
        client = self._require_openai()
        resp = client.chat.completions.create(
            model=self._model,
            temperature=0.3,
            messages=[{"role": "user", "content": prompt}],
        )
        return resp.choices[0].message.content or ""

    # ── Qdrant helpers ───────────────────────────────────────────────

    def _qdrant_headers(self) -> Dict[str, str]:
        headers: Dict[str, str] = {"Content-Type": "application/json"}
        if settings.QDRANT_API_KEY:
            headers["api-key"] = settings.QDRANT_API_KEY
        return headers
    
    async def _ensure_payload_indexes(
    self,
    http: httpx.AsyncClient,
) -> None:
        index_fields = [
            ("file_id", "keyword"),
            ("document_type", "keyword"),
            ("market_area", "keyword"),
            ("sub_market", "keyword"),
            ("city", "keyword"),
            ("county", "keyword"),
            ("state", "keyword"),
            ("region", "keyword"),
            ("chunk_type", "keyword"),
            ("date_context", "keyword"),
            ("property_sectors", "keyword"),
            ("key_topics", "keyword"),
        ]

        for field_name, field_schema in index_fields:
            url = (
                f"{self._qdrant_base}/collections/"
                f"{self._collection}/index"
            )

            body = {
                "field_name": field_name,
                "field_schema": field_schema,
            }

            r = await http.put(
                url,
                headers=self._qdrant_headers(),
                json=body,
            )

            # Qdrant returns success if index already exists
            if not r.is_success:
                raise HTTPException(
                    502,
                    f"Qdrant index creation failed for "
                    f"{field_name}: {r.text}"
                )

    async def _ensure_collection(
        self, http: httpx.AsyncClient, dim: int
    ) -> None:
        url = f"{self._qdrant_base}/collections/{self._collection}"
        r = await http.get(url, headers=self._qdrant_headers())
        if r.status_code == 200:
            await self._ensure_payload_indexes(http)
            return
        if r.status_code == 404:
            body = {"vectors": {"size": dim, "distance": "Cosine"}}
            r2 = await http.put(url, headers=self._qdrant_headers(), json=body)
            if r2.is_success:
                await self._ensure_payload_indexes(http)
                return
            raise HTTPException(
                502, f"Qdrant create-collection failed: {r2.text}"
            )
        raise HTTPException(
            502, f"Qdrant collection check failed: {r.status_code}")

    async def _upsert_points(
        self, http: httpx.AsyncClient, points: List[Dict]
    ) -> None:
        url = f"{self._qdrant_base}/collections/{self._collection}/points"
        r = await http.put(
            url,
            headers=self._qdrant_headers(),
            params={"wait": "true"},
            json={"points": points},
        )
        if not r.is_success:
            raise HTTPException(502, f"Qdrant upsert failed: {r.text}")

    async def _search(
        self,
        http: httpx.AsyncClient,
        vector: List[float],
        limit: int,
        payload_filter: Optional[Dict] = None,
    ) -> List[Dict]:
        url = f"{self._qdrant_base}/collections/{self._collection}/points/search"
        body: Dict[str, Any] = {
            "vector": vector,
            "limit": limit,
            "with_payload": True,
        }
        if payload_filter:
            body["filter"] = payload_filter
        r = await http.post(url, headers=self._qdrant_headers(), json=body)
        if r.status_code == 404:
            return []
        if not r.is_success:
            logger.warning("Qdrant search failed: %s %s",
                           r.status_code, r.text)
            return []
        return r.json().get("result", [])

    # ── Metadata extraction ──────────────────────────────────────────

    def _extract_metadata(self, full_text: str) -> DocumentMetadata:
        sample = full_text[:6000]
        prompt = METADATA_EXTRACTION_PROMPT.format(document_text=sample)
        try:
            data = self._llm_json(prompt)
        except Exception as exc:
            logger.warning(
                "Metadata extraction failed, using defaults: %s", exc)
            return DocumentMetadata()

        geo_raw = data.get("geographic_scope") or {}
        return DocumentMetadata(
            document_type=data.get("document_type", "other"),
            market_area=data.get("market_area"),
            sub_market=data.get("sub_market"),
            property_sectors=data.get("property_sectors") or [],
            date_context=data.get("date_context"),
            geographic_scope=GeographicScope(
                city=geo_raw.get("city"),
                county=geo_raw.get("county"),
                state=geo_raw.get("state"),
                region=geo_raw.get("region"),
            ),
            key_topics=data.get("key_topics") or [],
            data_quality=data.get("data_quality", "unknown"),
            summary=data.get("summary", ""),
        )

    # ══════════════════════════════════════════════════════════════════
    #  INGESTION
    # ══════════════════════════════════════════════════════════════════

    async def ingest_document(
        self, file_bytes: bytes, file_id: str, file_name: str
    ) -> IngestResponse:
        pages = extract_pages(file_bytes, file_name)
        if not pages:
            raise HTTPException(
                400, "No text could be extracted from the document")

        full_text = "\n\n".join(
            p["content"] for p in pages if p.get("content", "").strip()
        )

        metadata = self._extract_metadata(full_text)

        chunks = semantic_chunk(pages, target_tokens=512, overlap_tokens=64)
        if not chunks:
            raise HTTPException(400, "Chunking produced no output")

        texts = [c["content"] for c in chunks]
        vectors = self._embed_texts(texts)

        shared_payload = {
            "file_id": file_id,
            "file_name": file_name,
            "document_type": metadata.document_type,
            "market_area": metadata.market_area or "",
            "sub_market": metadata.sub_market or "",
            "property_sectors": metadata.property_sectors,
            "date_context": metadata.date_context or "",
            "city": (metadata.geographic_scope.city or "").lower(),
            "county": (metadata.geographic_scope.county or "").lower(),
            "state": (metadata.geographic_scope.state or "").upper(),
            "region": (metadata.geographic_scope.region or "").lower(),
            "key_topics": metadata.key_topics,
            "data_quality": metadata.data_quality,
            "summary": metadata.summary,
        }

        points: List[Dict[str, Any]] = []
        for chunk, vec in zip(chunks, vectors):
            points.append(
                {
                    "id": str(uuid.uuid4()),
                    "vector": vec,
                    "payload": {
                        **shared_payload,
                        "content": chunk["content"],
                        "chunk_index": chunk["chunk_index"],
                        "page_numbers": chunk.get("page_numbers", []),
                        "chunk_type": chunk.get("chunk_type", "text"),
                    },
                }
            )

        async with httpx.AsyncClient(timeout=120.0) as http:
            await self._ensure_collection(http, dim=len(vectors[0]))
            for i in range(0, len(points), _QDRANT_UPSERT_BATCH):
                await self._upsert_points(http, points[i: i + _QDRANT_UPSERT_BATCH])

        return IngestResponse(
            status="ok",
            file_id=file_id,
            file_name=file_name,
            total_chunks=len(chunks),
            metadata=metadata,
        )

    # ══════════════════════════════════════════════════════════════════
    #  DOCUMENT MANAGEMENT
    # ══════════════════════════════════════════════════════════════════

    async def list_documents(self) -> List[Dict[str, Any]]:
        """Return unique documents stored in Qdrant (grouped by file_id)."""
        async with httpx.AsyncClient(timeout=30.0) as http:
            url = f"{self._qdrant_base}/collections/{self._collection}/points/scroll"
            documents: Dict[str, Dict[str, Any]] = {}
            offset = None

            while True:
                body: Dict[str, Any] = {
                    "limit": 100,
                    "with_payload": True,
                    "with_vector": False,
                }
                if offset is not None:
                    body["offset"] = offset

                r = await http.post(url, headers=self._qdrant_headers(), json=body)
                if not r.is_success:
                    break

                data = r.json()
                points = data.get("result", {}).get("points", [])
                if not points:
                    break

                for pt in points:
                    payload = pt.get("payload", {})
                    fid = payload.get("file_id", "")
                    if fid and fid not in documents:
                        documents[fid] = {
                            "file_id": fid,
                            "file_name": payload.get("file_name", "Unknown"),
                            "document_type": payload.get("document_type", "unknown"),
                            "market_area": payload.get("market_area", ""),
                            "property_sectors": payload.get("property_sectors", []),
                            "date_context": payload.get("date_context", ""),
                            "summary": payload.get("summary", ""),
                            "data_quality": payload.get("data_quality", "unknown"),
                            "chunk_count": 0,
                        }
                    if fid:
                        documents[fid]["chunk_count"] += 1

                next_offset = data.get("result", {}).get("next_page_offset")
                if next_offset is None:
                    break
                offset = next_offset

        return list(documents.values())

    async def delete_document(self, file_id: str) -> Dict[str, Any]:
        """Delete all chunks belonging to a document from Qdrant."""
        async with httpx.AsyncClient(timeout=60.0) as http:
            url = (
                f"{self._qdrant_base}/collections/{self._collection}"
                f"/points/delete"
            )
            body = {
                "filter": {
                    "must": [
                        {"key": "file_id", "match": {"value": file_id}}
                    ]
                }
            }
            try:
                r = await http.post(
                    url,
                    headers=self._qdrant_headers(),
                    params={"wait": "true"},
                    json=body,
                )
            except:
                raise HTTPException(
                    502, f"Qdrant delete failed: {r.status_code} {r.text}"
                )

        return {"status": "ok", "file_id": file_id, "message": "Document deleted"}

    # ══════════════════════════════════════════════════════════════════
    #  RETRIEVAL  (Q&A)
    # ══════════════════════════════════════════════════════════════════

    def _decompose_query(
        self, user_query: str, explicit_filters: Optional[Dict] = None
    ) -> Dict:
        extra = ""
        if explicit_filters:
            extra = (
                "The user also provided explicit filters — merge them with "
                f"anything you extract from the question:\n{json.dumps(explicit_filters)}"
            )
        prompt = QUERY_DECOMPOSITION_PROMPT.format(
            user_query=user_query, existing_filters=extra
        )
        try:
            return self._llm_json(prompt)
        except Exception as exc:
            logger.warning("Query decomposition failed: %s", exc)
            return {"search_query": user_query, "metadata_filters": {}}

    @staticmethod
    def _build_qdrant_filter(filters: Dict) -> Optional[Dict]:
        must: List[Dict] = []

        if filters.get("property_sectors"):
            must.append(
                {
                    "key": "property_sectors",
                    "match": {"any": filters["property_sectors"]},
                }
            )
        for key, qdrant_key, transform in [
            ("city", "city", str.lower),
            ("county", "county", str.lower),
            ("state", "state", str.upper),
            ("region", "region", str.lower),
            ("document_type", "document_type", str),
        ]:
            val = filters.get(key)
            if val:
                must.append(
                    {"key": qdrant_key, "match": {"value": transform(val)}}
                )

        return {"must": must} if must else None

    @staticmethod
    def _date_score(date_context: str) -> float:
        if not date_context:
            return 0.0
        m = re.match(r"(\d{4})(?:-Q(\d))?", date_context)
        if not m:
            return 0.0
        year = int(m.group(1))
        quarter = int(m.group(2)) if m.group(2) else 2
        return year + (quarter - 1) * 0.25

    @classmethod
    def _temporal_rerank(cls, results: List[Dict]) -> List[Dict]:
        if not results:
            return results
        max_ds = max(
            (cls._date_score(r.get("payload", {}).get("date_context", ""))
             for r in results),
            default=0,
        )
        for r in results:
            ds = cls._date_score(r.get("payload", {}).get("date_context", ""))
            freshness = ds / max_ds if max_ds else 0
            r["_final_score"] = r.get("score", 0) * 0.8 + freshness * 0.2
        results.sort(key=lambda r: r.get("_final_score", 0), reverse=True)
        return results

    @staticmethod
    def _compute_confidence(results: List[Dict]) -> str:
        if not results:
            return "no_coverage"
        scores = [r.get("score", 0) for r in results]
        avg = sum(scores) / len(scores)
        unique_docs = len(
            {r.get("payload", {}).get("file_id", "") for r in results}
        )
        if unique_docs >= 3 and avg >= 0.72:
            return "high"
        if unique_docs >= 1 and avg >= 0.60:
            return "medium"
        if avg >= 0.40:
            return "low"
        return "no_coverage"

    @staticmethod
    def _build_context(results: List[Dict]) -> str:
        parts: List[str] = []
        for i, r in enumerate(results[:_MAX_CONTEXT_CHUNKS], 1):
            p = r.get("payload", {})
            parts.append(
                f"--- Source {i} ---\n"
                f"Document: {p.get('file_name', 'Unknown')}\n"
                f"Type: {p.get('document_type', 'unknown')}\n"
                f"Date: {p.get('date_context', 'unknown')}\n"
                f"Pages: {p.get('page_numbers', [])}\n"
                f"Content:\n{p.get('content', '')}\n"
            )
        return "\n".join(parts)

    @staticmethod
    def _detect_gaps(
        results: List[Dict], decomposed: Dict
    ) -> List[str]:
        gaps: List[str] = []
        filters = decomposed.get("metadata_filters") or {}

        if not results:
            location = (
                filters.get("city")
                or filters.get("region")
                or "the specified area"
            )
            sector = ", ".join(filters.get(
                "property_sectors") or []) or "this sector"
            gaps.append(
                f"No documents found for {sector} in {location}. "
                "Consider uploading relevant market research."
            )
            return gaps

        unique_docs = {r.get("payload", {}).get("file_id") for r in results}
        if len(unique_docs) == 1:
            gaps.append(
                "Only one source document matches this query. "
                "Additional sources would improve confidence."
            )

        years: List[int] = []
        for r in results:
            dc = r.get("payload", {}).get("date_context", "")
            m = re.match(r"(\d{4})", dc)
            if m:
                years.append(int(m.group(1)))
        if years and max(years) < 2025:
            gaps.append(
                f"Most recent data is from {max(years)}. "
                "Consider uploading more current research."
            )

        return gaps

    async def ask(
        self,
        query: str,
        filters: Optional[Dict] = None,
        top_k: int = 8,
    ) -> AskResponse:
        decomposed = self._decompose_query(query, filters)
        search_query = decomposed.get("search_query", query)
        meta_filters: Dict = decomposed.get("metadata_filters") or {}

        if filters:
            for k, v in filters.items():
                if v is not None:
                    meta_filters[k] = v

        query_vector = self._embed_query(search_query)
        qdrant_filter = self._build_qdrant_filter(meta_filters)

        used_fallback = False
        async with httpx.AsyncClient(timeout=60.0) as http:
            results = await self._search(http, query_vector, top_k, qdrant_filter)

            if not results and qdrant_filter:
                logger.info(
                    "Filtered search returned 0 results — retrying without filters"
                )
                results = await self._search(http, query_vector, top_k, None)
                used_fallback = True

        results = self._temporal_rerank(results)
        confidence = self._compute_confidence(results)
        gaps = self._detect_gaps(results, decomposed)

        if used_fallback and results:
            gaps.insert(
                0,
                "Exact metadata filters matched nothing; showing best "
                "semantic matches across the full knowledge base.",
            )

        unique_docs = {r.get("payload", {}).get("file_id") for r in results}

        if not results:
            return AskResponse(
                answer=(
                    "I don't have any documents in the knowledge base that "
                    "match this query. "
                    + (" ".join(gaps) if gaps else "")
                ),
                confidence="no_coverage",
                sources=[],
                knowledge_gaps=gaps,
                search_stats=SearchStats(
                    chunks_retrieved=0,
                    unique_documents=0,
                    filters_applied=meta_filters,
                ),
            )

        context = self._build_context(results)
        answer = self._llm_text(
            SYNTHESIS_PROMPT.format(user_query=query, context=context)
        )

        sources: List[SourceReference] = []
        for r in results:
            p = r.get("payload", {})
            content = p.get("content", "")
            excerpt = (content[:300] +
                       "...") if len(content) > 300 else content
            sources.append(
                SourceReference(
                    document_name=p.get("file_name", "Unknown"),
                    document_type=p.get("document_type", "unknown"),
                    date_context=p.get("date_context") or None,
                    relevant_excerpt=excerpt,
                    page_numbers=p.get("page_numbers", []),
                    relevance_score=round(r.get("score", 0), 3),
                    file_id=str(p.get("file_id") or "") or None,
                )
            )

        return AskResponse(
            answer=answer,
            confidence=confidence,
            sources=sources,
            knowledge_gaps=gaps,
            search_stats=SearchStats(
                chunks_retrieved=len(results),
                unique_documents=len(unique_docs),
                filters_applied=meta_filters,
            ),
        )
