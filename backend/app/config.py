import os

from dotenv import load_dotenv

load_dotenv()


def _parse_bool(value: str | None, default: bool = False) -> bool:
    if value is None:
        return default
    return value.strip().lower() in {"1", "true", "yes", "on"}


def _parse_origins(value: str | None) -> list[str]:
    if not value:
        return ["http://localhost:5173"]
    return [origin.strip() for origin in value.split(",") if origin.strip()]


def _normalize_database_url(url: str | None) -> str:
    if not url or not url.strip():
        return "sqlite:///ktx.db"
    cleaned = url.strip()
    if cleaned.startswith("postgres://"):
        return "postgresql+psycopg://" + cleaned[len("postgres://") :]
    if cleaned.startswith("postgresql://") and not cleaned.startswith("postgresql+"):
        return "postgresql+psycopg://" + cleaned[len("postgresql://") :]
    return cleaned


class Config:
    SECRET_KEY = os.getenv("SECRET_KEY", "dev-only-change-me-with-32-bytes-min")
    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY") or SECRET_KEY
    JWT_EXPIRES_HOURS = int(os.getenv("JWT_EXPIRES_HOURS", "24"))

    SQLALCHEMY_DATABASE_URI = _normalize_database_url(os.getenv("DATABASE_URL"))
    SQLALCHEMY_TRACK_MODIFICATIONS = False

    CORS_ORIGINS = _parse_origins(os.getenv("CORS_ORIGINS"))

    SMTP_HOST = os.getenv("SMTP_HOST", "")
    SMTP_PORT = int(os.getenv("SMTP_PORT", "587"))
    SMTP_USER = os.getenv("SMTP_USER", "")
    SMTP_PASSWORD = os.getenv("SMTP_PASSWORD", "")
    SMTP_FROM = os.getenv("SMTP_FROM") or SMTP_USER
    SMTP_USE_TLS = _parse_bool(os.getenv("SMTP_USE_TLS"), default=True)
