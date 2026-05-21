"""
Document text extraction for PDF and DOCX files.

Returns a uniform list of page/section dicts with ``content``,
``page_number``, and ``chunk_type`` — regardless of input format.
"""

import logging
import re
from io import BytesIO
from typing import Any, Dict, List

logger = logging.getLogger(__name__)


def detect_file_type(file_bytes: bytes, file_name: str) -> str:
    if file_name:
        lower = file_name.lower()
        if lower.endswith(".pdf"):
            return "pdf"
        if lower.endswith((".docx", ".doc")):
            return "docx"

    if file_bytes[:5] == b"%PDF-":
        return "pdf"
    if file_bytes[:2] == b"PK":
        return "docx"

    return "pdf"


def extract_pages(file_bytes: bytes, file_name: str) -> List[Dict[str, Any]]:
    """
    Dispatch to the correct reader based on file type.
    Returns list of dicts: ``content``, ``page_number``, ``chunk_type``.
    """
    fmt = detect_file_type(file_bytes, file_name)
    if fmt == "docx":
        return _extract_docx(file_bytes)
    return _extract_pdf(file_bytes)


def _extract_pdf(file_bytes: bytes) -> List[Dict[str, Any]]:
    from modules.pdf_processing.service import PdfProcessingService

    svc = PdfProcessingService()
    return svc.process_pdf_bytes(file_bytes)


def _extract_docx(file_bytes: bytes) -> List[Dict[str, Any]]:
    try:
        from docx import Document
    except ImportError:
        raise RuntimeError(
            "python-docx is required for .docx support. "
            "Install it with: pip install python-docx"
        )

    doc = Document(BytesIO(file_bytes))
    sections: List[Dict[str, Any]] = []
    current_text: List[str] = []
    section_num = 1

    def _flush() -> None:
        nonlocal section_num
        body = "\n\n".join(current_text).strip()
        if body:
            sections.append(
                {
                    "content": body,
                    "page_number": section_num,
                    "chunk_type": "page_text",
                }
            )
            section_num += 1
        current_text.clear()

    for para in doc.paragraphs:
        style = (para.style.name or "").lower() if para.style else ""
        text = para.text.strip()
        if not text:
            continue

        is_heading = "heading" in style and style != "heading" or re.match(
            r"heading\s*\d", style
        )
        if is_heading and current_text:
            _flush()

        current_text.append(text)

    _flush()

    for table in doc.tables:
        rows = []
        for row in table.rows:
            cells = [cell.text.strip() for cell in row.cells]
            rows.append(cells)
        if not rows:
            continue

        from modules.pdf_processing.service import PdfProcessingService

        svc = PdfProcessingService()
        table_md = svc.extract_table_data(rows)
        if table_md.strip():
            sections.append(
                {
                    "content": table_md.strip(),
                    "page_number": section_num,
                    "chunk_type": "table",
                }
            )
            section_num += 1

    return sections
