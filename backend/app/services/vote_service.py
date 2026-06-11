from sqlalchemy.orm import Session

from app.models.question import Question
from app.models.answer import Answer
from app.models.article import Article
from app.models.vote import Vote
from app.services import reputation_service


def vote_question(db: Session, question_id: int, user_id: int, value: int) -> int:
    """Vote on a question. Value should be 1 or -1."""
    question = db.query(Question).filter(Question.id == question_id).first()
    if not question:
        return -999  # caller should raise 404

    vote = (
        db.query(Vote)
        .filter(Vote.user_id == user_id, Vote.question_id == question_id)
        .first()
    )
    if vote:
        if vote.vote_type == value:
            db.delete(vote)
            question.likes_count -= value
        else:
            question.likes_count += (value - vote.vote_type)
            vote.vote_type = value
    else:
        db.add(Vote(user_id=user_id, question_id=question_id, vote_type=value))
        question.likes_count += value

    db.commit()
    return question.likes_count


def _answer_vote_delta(value: int) -> int:
    """Return the reputation delta for a given vote value (1 or -1)."""
    return reputation_service.ANSWER_UPVOTE if value == 1 else reputation_service.ANSWER_DOWNVOTE


def vote_answer(db: Session, answer_id: int, user_id: int, value: int) -> int:
    """Vote on an answer. Value should be 1 or -1."""
    answer = db.query(Answer).filter(Answer.id == answer_id).first()
    if not answer:
        return -999

    vote = (
        db.query(Vote)
        .filter(Vote.user_id == user_id, Vote.answer_id == answer_id)
        .first()
    )

    if vote:
        if vote.vote_type == value:
            # Same direction — cancel the vote and reverse the exact reputation change
            # that was applied (stored in vote.reputation_delta to handle floor correctly).
            stored_delta = vote.reputation_delta if vote.reputation_delta is not None else _answer_vote_delta(value)
            db.delete(vote)
            answer.likes_count -= value
            reputation_service.add_points(db, answer.author_id, -stored_delta)
        else:
            # Direction switch — reverse old delta, apply new delta
            old_stored = vote.reputation_delta if vote.reputation_delta is not None else _answer_vote_delta(vote.vote_type)
            answer.likes_count += (value - vote.vote_type)
            reputation_service.add_points(db, answer.author_id, -old_stored)
            new_delta = reputation_service.add_points(db, answer.author_id, _answer_vote_delta(value))
            vote.vote_type = value
            vote.reputation_delta = new_delta
    else:
        # New vote — store the actual delta applied
        actual_delta = reputation_service.add_points(db, answer.author_id, _answer_vote_delta(value))
        db.add(Vote(user_id=user_id, answer_id=answer_id, vote_type=value, reputation_delta=actual_delta))
        answer.likes_count += value

    db.commit()
    return answer.likes_count


def _article_vote_delta(value: int) -> int:
    """Return the reputation delta for a given article vote value (1 or -1)."""
    return reputation_service.ARTICLE_UPVOTE if value == 1 else reputation_service.ARTICLE_DOWNVOTE


def vote_article(db: Session, article_id: int, user_id: int, value: int) -> int:
    """Vote on an article. Value must be 1 (upvote) or -1 (downvote).

    Raises:
        ValueError: if value is not 1 or -1, or if the user tries to vote on their own article.
    """
    if value not in (1, -1):
        raise ValueError("Invalid vote value")

    article = db.query(Article).filter(Article.id == article_id).first()
    if not article:
        return -999  # caller should raise 404

    if user_id == article.author_id:
        raise ValueError("Cannot vote on your own article")

    vote = (
        db.query(Vote)
        .filter(Vote.user_id == user_id, Vote.article_id == article_id)
        .first()
    )

    if vote:
        if vote.vote_type == value:
            # Same direction — cancel the vote and reverse the exact reputation change
            # that was applied (stored in vote.reputation_delta to handle floor correctly).
            stored_delta = vote.reputation_delta if vote.reputation_delta is not None else _article_vote_delta(value)
            db.delete(vote)
            article.likes_count -= value
            reputation_service.add_points(db, article.author_id, -stored_delta)
        else:
            # Direction switch — reverse old delta, apply new delta
            old_stored = vote.reputation_delta if vote.reputation_delta is not None else _article_vote_delta(vote.vote_type)
            article.likes_count += (value - vote.vote_type)
            reputation_service.add_points(db, article.author_id, -old_stored)
            new_delta = reputation_service.add_points(db, article.author_id, _article_vote_delta(value))
            vote.vote_type = value
            vote.reputation_delta = new_delta
    else:
        # New vote — store the actual delta applied
        actual_delta = reputation_service.add_points(db, article.author_id, _article_vote_delta(value))
        db.add(Vote(user_id=user_id, article_id=article_id, vote_type=value, reputation_delta=actual_delta))
        article.likes_count += value

    db.commit()
    return article.likes_count
