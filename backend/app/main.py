from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.database import engine, Base
# Import all models so Base.metadata knows about every table
from app.models import User, Question, Answer, Vote, Article, ArticleComment, Notification  # noqa: F401
from app.routes import questions_router, answers_router, votes_router, auth_router, users_router, articles_router, leaderboard_router, admin_router, notifications_router


def create_app() -> FastAPI:
    """Application factory."""

    # Create all tables in the database (safe to call multiple times)
    Base.metadata.create_all(bind=engine)

    application = FastAPI(
        title="FCAJ Interview Questions API",
        description="API for managing interview questions for IT roles on AWS.",
        version="1.0.0",
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    upload_root = Path(__file__).resolve().parents[1] / "uploads"
    upload_root.mkdir(parents=True, exist_ok=True)
    application.mount("/uploads", StaticFiles(directory=upload_root), name="uploads")

    # Register routers
    application.include_router(auth_router)
    application.include_router(questions_router)
    application.include_router(answers_router)
    application.include_router(votes_router)
    application.include_router(users_router)
    application.include_router(articles_router)
    application.include_router(leaderboard_router)
    application.include_router(admin_router)
    application.include_router(notifications_router)

    @application.get("/", tags=["Health"])
    def read_root():
        return {"message": "Welcome to FCAJ Interview Questions API"}

    return application


app = create_app()
