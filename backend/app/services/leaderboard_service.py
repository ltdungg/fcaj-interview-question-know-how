"""
Leaderboard service — returns ranked users ordered by reputation_score descending.
"""

from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from typing import List, Optional

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models.answer import Answer
from app.models.article import Article
from app.models.question import Question
from app.models.user import User, UserLevel, UserRole


@dataclass
class LeaderboardEntryData:
    """Data object compatible with the LeaderboardEntry Pydantic schema."""

    rank: int
    id: int
    full_name: str
    avatar_url: Optional[str]
    reputation_score: int
    total_upvotes: int
    role: UserRole
    job_title: Optional[str]
    level: UserLevel
    questions_count: int
    answers_count: int
    articles_count: int


def get_leaderboard(
    db: Session,
    limit: int = 20,
    period: str = "all-time",
) -> List[LeaderboardEntryData]:
    """Return a ranked list of users ordered by reputation_score descending.

    Args:
        db: SQLAlchemy session.
        limit: Maximum number of entries to return (default 20).
        period: One of "all-time", "weekly", or "monthly".
                For "weekly"/"monthly" the user's ``created_at`` is used as a
                proxy to filter recently-joined users (as specified in the task).

    Returns:
        A list of :class:`LeaderboardEntryData` objects, ranked starting from 1.
        Returns an empty list (never raises 404) when no users match.
    """
    query = db.query(User)

    # Apply time-window filter using user.created_at as a proxy
    now = datetime.now(timezone.utc)
    if period == "weekly":
        cutoff = now - timedelta(days=7)
        query = query.filter(User.created_at >= cutoff)
    elif period == "monthly":
        cutoff = now - timedelta(days=30)
        query = query.filter(User.created_at >= cutoff)
    # "all-time" → no filter

    users = query.order_by(User.reputation_score.desc()).limit(limit).all()

    if not users:
        return []

    # Build a set of user IDs for efficient subquery counts
    user_ids = [u.id for u in users]

    # Count questions and sum likes per user
    questions_stats = db.query(Question.author_id, func.count(Question.id), func.sum(Question.likes_count))\
        .filter(Question.author_id.in_(user_ids))\
        .group_by(Question.author_id)\
        .all()
    questions_counts = {r[0]: r[1] for r in questions_stats}
    questions_upvotes = {r[0]: r[2] or 0 for r in questions_stats}

    # Count answers and sum likes per user
    answers_stats = db.query(Answer.author_id, func.count(Answer.id), func.sum(Answer.likes_count))\
        .filter(Answer.author_id.in_(user_ids))\
        .group_by(Answer.author_id)\
        .all()
    answers_counts = {r[0]: r[1] for r in answers_stats}
    answers_upvotes = {r[0]: r[2] or 0 for r in answers_stats}

    # Count articles and sum likes per user
    articles_stats = db.query(Article.author_id, func.count(Article.id), func.sum(Article.likes_count))\
        .filter(Article.author_id.in_(user_ids))\
        .group_by(Article.author_id)\
        .all()
    articles_counts = {r[0]: r[1] for r in articles_stats}
    articles_upvotes = {r[0]: r[2] or 0 for r in articles_stats}

    # Calculate total upvotes and sort users
    # Build list of user dicts before assigning rank
    unsorted_entries = []
    for user in users:
        upvotes = (
            questions_upvotes.get(user.id, 0) +
            answers_upvotes.get(user.id, 0) +
            articles_upvotes.get(user.id, 0)
        )
        unsorted_entries.append(
            LeaderboardEntryData(
                rank=0, # Will assign after sorting
                id=user.id,
                full_name=user.full_name,
                avatar_url=user.avatar_url,
                reputation_score=user.reputation_score,
                total_upvotes=upvotes,
                role=user.role,
                job_title=user.job_title,
                level=user.level,
                questions_count=questions_counts.get(user.id, 0),
                answers_count=answers_counts.get(user.id, 0),
                articles_count=articles_counts.get(user.id, 0),
            )
        )

    # Sort by total_upvotes descending
    unsorted_entries.sort(key=lambda x: x.total_upvotes, reverse=True)

    entries: List[LeaderboardEntryData] = []
    for rank, entry in enumerate(unsorted_entries[:limit], start=1):
        entry.rank = rank
        entries.append(entry)

    return entries
