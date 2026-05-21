from urllib.parse import unquote, urlparse, parse_qs

import httpx


class S3Service:
    """
    Helpers for S3-related flows. Presigned GET URLs are plain HTTPS; this service
    downloads the object into memory without writing to disk.
    """

    async def download_bytes_from_presigned_url(
        self, url: str, *, timeout: float = 120.0
    ) -> bytes:
        if not url or not url.strip():
            raise ValueError("presigned URL is empty")

        async with httpx.AsyncClient(timeout=timeout, follow_redirects=True) as client:
            response = await client.get(url.strip())
            response.raise_for_status()
            return response.content

    def filename_hint_from_url(self, url: str) -> str | None:
        """
        Best-effort filename from Content-Disposition in the query string (common on S3 presigned URLs)
        or the last path segment. Returns None if nothing usable.
        """
        parsed = urlparse(url)
        q = parse_qs(parsed.query)
        for key in ("response-content-disposition", "response_content_disposition"):
            if key not in q or not q[key]:
                continue
            raw = q[key][0]
            if "filename=" in raw.lower():
                part = raw.split("filename=", 1)[-1].strip().strip('"').strip("'")
                if part:
                    return unquote(part.split(";")[0].strip())
        segment = parsed.path.rstrip("/").rsplit("/", 1)[-1]
        if segment and "." in segment:
            return unquote(segment)
        return None
