from pydantic import BaseModel, Field


class PerformOcrRequest(BaseModel):
    preSignedUrl: str = Field(..., description="S3 presigned GET URL for the document")
