from contextlib import asynccontextmanager
from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.api.routes import (
    auth,
    bookmarks,
    categories,
    collections,
    connections,
    dashboard,
    notifications,
    prompts,
    users,
)
from app.core.config import settings
from app.core.database import SessionLocal, get_db
from app.services.seed_service import seed_initial_data


@asynccontextmanager
async def lifespan(_app: FastAPI):
    db = SessionLocal()
    try:
        seed_initial_data(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title="PROMPTPOP API",
    description="Retro-futuristic AI Prompt Management & Social Sharing Platform API",
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_origin_regex=settings.CORS_ORIGIN_REGEX or None,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

api_prefix = settings.API_V1_PREFIX
app.include_router(auth.router, prefix=api_prefix)
app.include_router(users.router, prefix=api_prefix)
app.include_router(prompts.router, prefix=api_prefix)
app.include_router(bookmarks.router, prefix=api_prefix)
app.include_router(connections.router, prefix=api_prefix)
app.include_router(collections.router, prefix=api_prefix)
app.include_router(notifications.router, prefix=api_prefix)
app.include_router(categories.router, prefix=api_prefix)
app.include_router(dashboard.router, prefix=api_prefix)


@app.get("/health", tags=["Health"])
def health_check():
    return {"status": "ok", "app": settings.APP_NAME, "environment": settings.ENVIRONMENT}


@app.get("/health/db", tags=["Health"])
def health_db_check(db: Session = Depends(get_db)):
    db.execute(text("SELECT 1"))
    return {
        "status": "ok",
        "database": "connected",
        "neon_branch": settings.NEON_BRANCH,
        "neon_branch_id": settings.NEON_BRANCH_ID,
    }
