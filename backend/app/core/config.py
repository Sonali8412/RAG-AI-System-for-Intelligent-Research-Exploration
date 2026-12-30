from functools import lru_cache

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "RAISE API"
    app_env: str = "development"
    app_version: str = "0.1.0"
    app_host: str = "0.0.0.0"
    app_port: int = 8000
    cors_origins: list[str] = Field(default_factory=lambda: ["http://localhost:3000"])

    # Database
    database_url: str = "sqlite:///./raise_dev.db"

    # Authentication & JWT
    auth_provider: str = "auto"
    auth_jwt_secret: str = ""
    auth_jwt_algorithm: str = "HS256"
    auth_access_token_expire_minutes: int = 1440

    # Gemini LLM
    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.5-flash"

    # Supabase
    supabase_url: str = ""
    supabase_anon_key: str = ""
    supabase_service_role_key: str = ""
    supabase_jwt_secret: str = ""
    supabase_storage_bucket: str = "research-papers"
    storage_provider: str = "auto"
    upload_directory: str = "./uploads"

    # Academic APIs
    semantic_scholar_api_key: str = ""
    semantic_scholar_base_url: str = "https://api.semanticscholar.org/graph/v1"
    openalex_api_base_url: str = "https://api.openalex.org"
    openalex_email: str = ""
    arxiv_api_base_url: str = "https://export.arxiv.org/api/query"
    crossref_api_base_url: str = "https://api.crossref.org"
    crossref_mailto: str = ""
    pubmed_api_base_url: str = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils"
    europe_pmc_api_base_url: str = "https://www.ebi.ac.uk/europepmc/webservices/rest"
    doaj_api_base_url: str = "https://doaj.org/api"
    openaire_api_base_url: str = "https://api.openaire.eu"
    plos_api_base_url: str = "https://api.plos.org"
    datacite_api_base_url: str = "https://api.datacite.org"
    core_api_base_url: str = "https://api.core.ac.uk/v3"
    core_api_key: str = ""
    academic_api_timeout_seconds: int = 20

    # OCR
    ocr_enabled: bool = True
    tesseract_cmd: str = ""
    ocr_language: str = "eng"
    ocr_dpi: int = 300
    ocr_min_text_chars: int = 40

    # Vector DB & Embeddings
    vector_db_provider: str = "chromadb"
    chroma_persist_directory: str = "./chroma_db"
    chroma_collection_name: str = "raise_document_chunks"
    embedding_model_name: str = "sentence-transformers/all-MiniLM-L6-v2"


@lru_cache
def get_settings() -> Settings:
    """Return cached application settings instance."""
    return Settings()
