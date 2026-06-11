from .questions import router as questions_router
from .answers import router as answers_router
from .votes import router as votes_router
from .auth import router as auth_router
from .users import router as users_router
from .articles import router as articles_router
from .leaderboard import router as leaderboard_router
from .admin import router as admin_router
from .notifications import router as notifications_router

__all__ = [
    "questions_router",
    "answers_router",
    "votes_router",
    "auth_router",
    "users_router",
    "articles_router",
    "leaderboard_router",
    "admin_router",
    "notifications_router",
]
