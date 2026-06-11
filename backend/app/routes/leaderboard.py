from typing import Literal

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.deps import get_db
from app.schemas.leaderboard import LeaderboardEntry, LeaderboardResponse
from app.services import leaderboard_service

router = APIRouter(prefix="/leaderboard", tags=["Leaderboard"])


@router.get("/", response_model=LeaderboardResponse)
def get_leaderboard(
    limit: int = Query(default=20, ge=1, le=100),
    period: Literal["all-time", "monthly", "weekly"] = Query(default="all-time"),
    db: Session = Depends(get_db),
):
    """Return a ranked leaderboard of users ordered by reputation score.

    - **limit**: number of entries to return (1–100, default 20)
    - **period**: time window — "all-time" (default), "monthly", or "weekly"
    """
    entries_data = leaderboard_service.get_leaderboard(db, limit=limit, period=period)
    entries = [LeaderboardEntry.model_validate(entry) for entry in entries_data]
    return LeaderboardResponse(entries=entries, period=period)
