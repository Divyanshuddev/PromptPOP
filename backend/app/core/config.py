from functools import lru_cache
from pathlib import Path
from typing import List, Optional
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[2]
ROOT_DIR = BACKEND_DIR.parent


def normalize_database_url(url: str) -> str:
    """Normalize Neon / Render Postgres URLs to SQLAlchemy psycopg v3 format with SSL."""
    cleaned = url.strip()
    if cleaned.startswith("postgres://"):
        cleaned = "postgresql+psycopg://" + cleaned[len("postgres://"):]
    elif cleaned.startswith("postgresql://"):
        cleaned = "postgresql+psycopg://" + cleaned[len("postgresql://"):]

    if ".neon.tech" in cleaned and "sslmode=" not in cleaned:
        sep = "&" if "?" in cleaned else "?"
        cleaned = f"{cleaned}{sep}sslmode=require"
    return cleaned


class Settings(BaseSettings):
    APP_NAME: str = "PROMPTPOP"
    ENVIRONMENT: str = "development"
    DEBUG: bool = True
    API_V1_PREFIX: str = "/api"

    # Neon Postgres: use pooled (-pooler) URL for DATABASE_URL, direct URL for DATABASE_URL_UNPOOLED
    DATABASE_URL: str = "postgresql+psycopg://promptpop:promptpop@localhost:5432/promptpop"
    DATABASE_URL_UNPOOLED: Optional[str] = None
    NEON_BRANCH: Optional[str] = None
    NEON_BRANCH_ID: Optional[str] = None
    TEST_DATABASE_URL: str = "sqlite+pysqlite:///./test_promptpop.db"

    JWT_SECRET_KEY: str = "dev-secret-key-change-in-production-promptpop-99"
    JWT_REFRESH_SECRET_KEY: str = "dev-refresh-secret-key-change-in-production-promptpop-99"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    COOKIE_SECURE: Optional[bool] = None
    COOKIE_SAMESITE: Optional[str] = None

    CORS_ORIGINS: str = "http://localhost:3000,http://127.0.0.1:3000"
    CORS_ORIGIN_REGEX: Optional[str] = r"https://.*\.vercel\.app"

    model_config = SettingsConfigDict(
        env_file=(
            BACKEND_DIR / ".env",
            BACKEND_DIR / ".env.local",
            ROOT_DIR / ".env",
            ROOT_DIR / ".env.local",
        ),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def is_production(self) -> bool:
        return self.ENVIRONMENT.strip().lower() == "production"

    @property
    def db_url(self) -> str:
        return normalize_database_url(self.DATABASE_URL)

    @property
    def migration_db_url(self) -> str:
        raw = self.DATABASE_URL_UNPOOLED or self.DATABASE_URL
        return normalize_database_url(raw)

    @property
    def effective_cookie_secure(self) -> bool:
        if self.COOKIE_SECURE is not None:
            return self.COOKIE_SECURE
        return self.is_production

    @property
    def effective_cookie_samesite(self) -> str:
        if self.COOKIE_SAMESITE:
            return self.COOKIE_SAMESITE.strip().lower()
        return "none" if self.effective_cookie_secure else "lax"

    @property
    def cors_origins_list(self) -> List[str]:
        return [origin.strip().rstrip("/") for origin in self.CORS_ORIGINS.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
