import logging
import re
from io import BytesIO
from typing import Any, Dict, List, Set

import pdfplumber

logger = logging.getLogger(__name__)

# ALL-CAPS one-word line must be at least this long to consider dropping it as a
# mirror of another token in the *same* chunk (no document-specific word lists).
_MIN_MIRROR_LETTERS = 5


class PdfProcessingService:
    def process_pdf_bytes(self, pdf_bytes: bytes) -> List[Dict[str, Any]]:
        """
        Process the PDF document to extract text and tables as LLM-friendly chunks.

        Table cells are not duplicated in the page-text chunks: after detecting each
        table's bbox, text is taken from the page with those regions removed
        (pdfplumber ``outside_bbox``), then each table is emitted as its own chunk.

        Args:
            pdf_bytes: Raw PDF file bytes

        Returns:
            A list of chunk dictionaries with content and metadata
        """
        chunks: List[Dict[str, Any]] = []
        chunk_index = 0

        try:
            pdf_file = BytesIO(pdf_bytes)

            with pdfplumber.open(pdf_file) as pdf_doc:
                for page_num, page in enumerate(pdf_doc.pages, 1):
                    # Drop duplicate overlapping characters (common in layered PDFs).
                    working = page.dedupe_chars()

                    found_tables = list(working.find_tables())
                    found_tables.sort(key=lambda t: (t.bbox[1], t.bbox[0]))

                    for table in found_tables:
                        try:
                            rows = table.extract()
                        except Exception as e:
                            logger.warning(
                                "Skipping table on page %s: %s", page_num, e
                            )
                            continue
                        if not rows:
                            continue
                        table_text = self.extract_table_data(rows, context="")
                        table_text = self._clean_text(table_text)
                        if table_text.strip():
                            chunks.append(
                                {
                                    "content": table_text,
                                    "chunk_index": chunk_index,
                                    "page_number": page_num,
                                    "chunk_type": "table",
                                }
                            )
                            chunk_index += 1

                    outside = working
                    for table in found_tables:
                        try:
                            outside = outside.outside_bbox(
                                table.bbox, strict=False
                            )
                        except Exception as e:
                            logger.warning(
                                "outside_bbox failed on page %s: %s", page_num, e
                            )

                    raw_outside = outside.extract_text() or ""
                    outside_text = self._clean_text(raw_outside)
                    if outside_text.strip():
                        chunks.append(
                            {
                                "content": outside_text,
                                "chunk_index": chunk_index,
                                "page_number": page_num,
                                "chunk_type": "page_text",
                            }
                        )
                        chunk_index += 1

        except Exception as e:
            logger.error(f"Error processing PDF: {e}")
            raise Exception(f"Failed to process PDF: {str(e)}") from e

        return chunks

    def extract_table_data(self, table: List[List[str]], context: str = "") -> str:
        """
        Extract and format table data into a markdown-style string, with dynamic context if provided.
        """
        output = f"{context}\n\n" if context else ""

        table = [row for row in table if any(cell and cell.strip() for cell in row)]
        if not table or not table[0]:
            return output

        headers = [str(cell).strip() if cell else "" for cell in table[0]]
        non_empty_indices = [
            i
            for i in range(len(headers))
            if any(row[i] and row[i].strip() for row in table)
        ]
        if not non_empty_indices:
            return output
        headers = [headers[i] for i in non_empty_indices]

        output += "| " + " | ".join(headers) + " |\n"
        output += (
            "|" + "|".join(["-" * max(len(header), 3) for header in headers]) + "|\n"
        )

        for row in table[1:]:
            row_data = [
                str(row[i]).strip() if row[i] else "" for i in non_empty_indices
            ]
            output += "| " + " | ".join(row_data) + " |\n"

        return output

    def _clean_text(self, text: str) -> str:
        """
        Generic cleanup only: whitespace normalization, and optional removal of
        ALL-CAPS mirror tokens when the reversed spelling appears as another word
        in the same chunk (no phrase lists or per-document rules).
        """
        if not text:
            return ""

        word_set: Set[str] = set(re.findall(r"[a-z]{4,}", text.lower()))

        out_lines: List[str] = []
        for line in text.splitlines():
            stripped = line.strip()
            if not stripped:
                out_lines.append("")
                continue
            if self._is_mirror_shout_token(stripped, word_set):
                continue
            out_lines.append(line)

        joined = "\n".join(out_lines)
        joined = re.sub(r"\n{3,}", "\n\n", joined)
        return joined.strip()

    @staticmethod
    def _is_mirror_shout_token(line: str, word_set: Set[str]) -> bool:
        """
        Drop a single-token ALL-CAPS line if its lowercase reversal is a separate
        word also present in this chunk (same-chunk evidence only).
        """
        if " " in line.strip():
            return False
        letters = "".join(c for c in line if c.isalpha())
        if len(letters) < _MIN_MIRROR_LETTERS or not letters.isupper():
            return False
        core = letters.lower()
        rev = core[::-1]
        return rev in word_set and rev != core
