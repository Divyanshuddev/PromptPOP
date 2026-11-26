from app.core.config import Settings, normalize_database_url


def test_neon_database_url_normalization():
    pooled = normalize_database_url("postgres://user:pass@ep-demo-pooler.us-east-2.aws.neon.tech/promptpop")
    assert pooled == "postgresql+psycopg://user:pass@ep-demo-pooler.us-east-2.aws.neon.tech/promptpop?sslmode=require"

    direct = normalize_database_url("postgresql://user:pass@ep-demo.us-east-2.aws.neon.tech/promptpop?sslmode=require")
    assert direct == "postgresql+psycopg://user:pass@ep-demo.us-east-2.aws.neon.tech/promptpop?sslmode=require"


def test_production_settings_for_render_and_neon():
    s = Settings(
        _env_file=None,
        ENVIRONMENT="production",
        DATABASE_URL="postgresql://u:p@ep-x-pooler.us-east-2.aws.neon.tech/db",
        DATABASE_URL_UNPOOLED="postgresql://u:p@ep-x.us-east-2.aws.neon.tech/db",
    )
    assert s.is_production is True
    assert s.db_url.startswith("postgresql+psycopg://")
    assert "ep-x-pooler" in s.db_url
    assert "ep-x-pooler" not in s.migration_db_url
    assert s.effective_cookie_secure is True
    assert s.effective_cookie_samesite == "none"
