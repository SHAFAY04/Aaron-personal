"""
Semantic chunker: takes page-level text extraction and produces overlapping
chunks suitable for embedding.  Each chunk inherits page-number provenance
from the original pages it spans.
"""

import re
from typing import Any, Dict, List, Tuple

_CHARS_PER_TOKEN = 4  # rough approximation for English text
_DEFAULT_TARGET_TOKENS = 512
_DEFAULT_OVERLAP_TOKENS = 64


def _split_into_paragraphs(text: str) -> List[str]:
    parts = re.split(r"\n{2,}", text)
    return [p.strip() for p in parts if p.strip()]


def semantic_chunk(
    pages: List[Dict[str, Any]],
    *,
    target_tokens: int = _DEFAULT_TARGET_TOKENS,
    overlap_tokens: int = _DEFAULT_OVERLAP_TOKENS,
) -> List[Dict[str, Any]]:
    """
    Build overlapping text chunks from page-level extractions.

    Parameters
    ----------
    pages : list of dicts
        Each dict must have ``content`` (str) and ``page_number`` (int).
        Tables and page-text chunks from PdfProcessingService both work.
    target_tokens : int
        Approximate token budget per chunk.
    overlap_tokens : int
        How many tokens of overlap to carry into the next chunk.

    Returns
    -------
    list of dicts with ``content``, ``chunk_index``, ``page_numbers``,
    and ``chunk_type``.
    """
    paragraphs: List[Tuple[str, int]] = []
    for page in pages:
        page_num = page.get("page_number", 0)
        content = page.get("content", "")
        if not content.strip():
            continue
        for para in _split_into_paragraphs(content):
            paragraphs.append((para, page_num))

    if not paragraphs:
        return []

    target_chars = target_tokens * _CHARS_PER_TOKEN
    overlap_chars = overlap_tokens * _CHARS_PER_TOKEN

    chunks: List[Dict[str, Any]] = []
    chunk_idx = 0
    para_idx = 0

    while para_idx < len(paragraphs):
        chunk_text = ""
        chunk_pages: set[int] = set()
        chunk_start = para_idx

        while para_idx < len(paragraphs):
            para, page = paragraphs[para_idx]
            candidate = f"{chunk_text}\n\n{para}".strip() if chunk_text else para

            if chunk_text and len(candidate) > target_chars:
                break

            chunk_text = candidate
            chunk_pages.add(page)
            para_idx += 1

        if not chunk_text:
            if para_idx < len(paragraphs):
                chunk_text = paragraphs[para_idx][0]
                chunk_pages.add(paragraphs[para_idx][1])
                para_idx += 1
            else:
                break

        chunks.append(
            {
                "content": chunk_text.strip(),
                "chunk_index": chunk_idx,
                "page_numbers": sorted(chunk_pages),
                "chunk_type": "text",
            }
        )
        chunk_idx += 1

        if para_idx >= len(paragraphs) or overlap_chars <= 0:
            continue

        overlap_size = 0
        back = para_idx - 1
        while back >= chunk_start and overlap_size < overlap_chars:
            overlap_size += len(paragraphs[back][0])
            back -= 1
        new_start = back + 1
        if new_start < para_idx:
            para_idx = new_start
        if para_idx <= chunk_start:
            para_idx = chunk_start + 1

    return chunks
