from pydantic_settings import BaseSettings
from pydantic import field_validator, model_validator
from typing import List, Optional

class Settings(BaseSettings):
    APP_NAME: str = "Nelson Tour and Safari API"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = False
    ENVIRONMENT: str = "production"

    SECRET_KEY: str = ""  # REQUIRED in production — raise ValueError if empty
    LOG_LEVEL: str = "INFO"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    DATABASE_URL: str
    DATABASE_URL_SYNC: Optional[str] = None

    REDIS_URL: Optional[str] = None

    CLOUDINARY_CLOUD_NAME: Optional[str] = None
    CLOUDINARY_API_KEY: Optional[str] = None
    CLOUDINARY_API_SECRET: Optional[str] = None

    AWS_ACCESS_KEY_ID: Optional[str] = None
    AWS_SECRET_ACCESS_KEY: Optional[str] = None
    AWS_REGION: str = "us-east-1"
    AWS_BUCKET_NAME: Optional[str] = None

    ALLOWED_ORIGINS: str = "http://localhost:5173,http://localhost:3000"

    FIRST_ADMIN_EMAIL: str = "info@nelsontoursandsafaris.com"
    FIRST_ADMIN_PASSWORD: str = ""  # MUST be set via .env in production

    # Permanent Super Administrator — seeded/synced automatically on startup
    # and promoted idempotently by migration s1t2u3v4w5x6. Must differ from
    # FIRST_ADMIN_EMAIL to avoid a unique-email conflict during seeding.
    SUPER_ADMIN_EMAIL: str = "ngoekenedy@gmail.com"
    SUPER_ADMIN_PASSWORD: str = ""  # MUST be set via .env in production
    SUPER_ADMIN_NAME: str = "Kenedy"

    RESEND_API_KEY: Optional[str] = None
    RESEND_FROM_EMAIL: str = "Nelson Tours & Safari <bookings@nelsontoursandsafaris.com>"
    EMAIL_FROM: str = "info@nelsontoursandsafaris.com"  # Legacy admin notification recipient
    ADMIN_NOTIFICATION_EMAILS: str = "admin@nelsontoursandsafaris.com,nelsonmichael90@gmail.com"
    BCC_EMAILS: str = "nelsonmichael90@gmail.com"
    FRONTEND_URL: str = "https://nelsontoursandsafaris.com"
    BACKEND_URL: str = "https://api.nelsontoursandsafaris.com"
    PRODUCTION_DOMAIN: str = "nelsontoursandsafaris.com"
    # When unset, canonical redirects are enabled only in production.
    ENABLE_CANONICAL_REDIRECTS: Optional[bool] = None
    # Old Railway fallback: "https://nelsonsafari-backend-development.up.railway.app"

    # Google Identity Services "OAuth 2.0 Client ID" (Web application).
    # Enables "Continue with Google" on the review form; leave unset to hide it.
    GOOGLE_CLIENT_ID: Optional[str] = None

    PESAPAL_CONSUMER_KEY: Optional[str] = None
    PESAPAL_CONSUMER_SECRET: Optional[str] = None
    PESAPAL_ENVIRONMENT: str = "sandbox"
    PESAPAL_IPN_ID: Optional[str] = None

    @field_validator("ALLOWED_ORIGINS", mode="before")
    @classmethod
    def parse_cors(cls, v: str) -> str:
        return v

    @model_validator(mode="after")
    def normalise_and_validate(self) -> "Settings":
        def _to_asyncpg(url: str) -> str:
            if url.startswith("postgres://"):
                return "postgresql+asyncpg://" + url[len("postgres://"):]
            if url.startswith("postgresql://"):
                return "postgresql+asyncpg://" + url[len("postgresql://"):]
            return url

        def _to_psycopg2(url: str) -> str:
            if url.startswith("postgres://"):
                return "postgresql+psycopg2://" + url[len("postgres://"):]
            if url.startswith("postgresql://"):
                return "postgresql+psycopg2://" + url[len("postgresql://"):]
            if url.startswith("postgresql+asyncpg://"):
                return "postgresql+psycopg2://" + url[len("postgresql+asyncpg://"):]
            return url

        if self.ENABLE_CANONICAL_REDIRECTS is None:
            self.ENABLE_CANONICAL_REDIRECTS = self.ENVIRONMENT == "production"

        self.DATABASE_URL = _to_asyncpg(self.DATABASE_URL)
        if not self.DATABASE_URL_SYNC:
            self.DATABASE_URL_SYNC = _to_psycopg2(self.DATABASE_URL)
        else:
            self.DATABASE_URL_SYNC = _to_psycopg2(self.DATABASE_URL_SYNC)

        if self.ENVIRONMENT == "production":
            if not self.SECRET_KEY:
                raise ValueError(
                    "SECRET_KEY must be set in production. Generate one with:\n"
                    "  python -c \"import secrets; print(secrets.token_urlsafe(64))\""
                )
            if not self.REDIS_URL:
                raise ValueError(
                    "REDIS_URL must be set in production.  Without Redis, the slowapi rate limiter "
                    "falls back to in-memory storage (per-process), making rate limits ineffective "
                    "under multi-worker deployments and enabling brute-force attacks on payment "
                    "and auth endpoints.  Set REDIS_URL or change ENVIRONMENT to 'development'."
                )
            if not self.FIRST_ADMIN_PASSWORD:
                raise ValueError("FIRST_ADMIN_PASSWORD must be set via .env in production")
            if not self.SUPER_ADMIN_PASSWORD:
                raise ValueError("SUPER_ADMIN_PASSWORD must be set via .env in production")

        return self

    def get_allowed_origins(self) -> List[str]:
        return [origin.strip() for origin in self.ALLOWED_ORIGINS.split(",")]

    class Config:
        env_file = ".env"
        case_sensitive = True
        extra = "ignore"


settings = Settings()
