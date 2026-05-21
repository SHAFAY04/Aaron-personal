# app/core/config.py
from pydantic_settings import BaseSettings
from pydantic import Field


class Settings(BaseSettings):
    # App
    APP_NAME: str = Field(default="fastapi_boilerplate")
    APP_ENV: str = Field(default="development")
    APP_PORT: int = Field(default=8000)
    X_API_KEY:str=Field(default="")

    # Chrome binary path (from backend-core puppeteer cache)
    CHROME_BINARY_PATH: str = Field(default="")

    # Database
    DB_TYPE: str
    DB_HOST: str
    DB_PORT: int
    DB_USER: str
    DB_PASSWORD: str
    DB_NAME: str
    
    #MISTRAL OCR
    MISTRAL_API_KEY:str

    # OpenAI (embeddings for KAG / RAG)
    OPENAI_API_KEY: str = Field(default="")
    OPENAI_MODEL:str
    # Qdrant Cloud (REST API — no official Python client)
    QDRANT_URL: str = Field(
        default=""
    )
    QDRANT_API_KEY: str = Field(default="")
    QDRANT_COLLECTION: str = Field(default="kag_chunks")
    QDRANT_KB_COLLECTION: str = Field(default="knowledge_base_chunks")
    
    NEO4J_URI:str
    NEO4J_USERNAME:str
    NEO4J_PASSWORD:str
    NEO4J_DATABASE:str
    AURA_INSTANCEID:str
    AURA_INSTANCENAME:str

    # # JWT
    # JWT_SECRET_KEY: str
    # JWT_ALGORITHM: str = "HS256"
    # JWT_ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    # JWT_REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    # # Airtable
    # AIRTABLE_API_KEY: str
    # AIRTABLE_BASE_ID: str

    # # Regrid
    # REGRID_ACCESS_TOKEN: str
    # REGRID_BASE_URL: str

    class Config:
        env_file = ".env"


settings = Settings()
