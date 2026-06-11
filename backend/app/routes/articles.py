from pathlib import Path
import secrets

from fastapi import APIRouter, Depends, File, HTTPException, Query, Request, UploadFile, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.deps import get_db, get_current_user
from app.models.user import User, UserRole
from app.schemas.article import ArticleCreate, ArticleListResponse, ArticleResponse, ArticleUpdate
from app.schemas.article_comment import ArticleCommentCreate, ArticleCommentResponse
from app.services import article_service, comment_service, vote_service

router = APIRouter(prefix="/articles", tags=["Articles"])

ALLOWED_IMAGE_TYPES = {
    "image/png": ".png",
    "image/jpeg": ".jpg",
    "image/webp": ".webp",
    "image/gif": ".gif",
}
MAX_IMAGE_SIZE = 5 * 1024 * 1024
UPLOAD_DIR = Path(__file__).resolve().parents[2] / "uploads" / "articles"


class VoteRequest(BaseModel):
    value: int  # 1 for upvote, -1 for downvote


# ---------------------------------------------------------------------------
# Article CRUD
# ---------------------------------------------------------------------------

@router.get("/", response_model=list[ArticleListResponse])
def list_articles(
    search: str | None = None,
    tag: str | None = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    return article_service.get_articles(db, search=search, tag=tag, page=page, page_size=page_size)


@router.post("/", response_model=ArticleResponse, status_code=status.HTTP_201_CREATED)
def create_article(
    data: ArticleCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return article_service.create_article(db, data, author_id=current_user.id)


@router.post("/upload-image", status_code=status.HTTP_201_CREATED)
async def upload_article_image(
    request: Request,
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
):
    extension = ALLOWED_IMAGE_TYPES.get(file.content_type or "")
    if not extension:
        raise HTTPException(status_code=400, detail="Only PNG, JPG, WEBP, and GIF images are allowed")

    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="Uploaded file is empty")
    if len(content) > MAX_IMAGE_SIZE:
        raise HTTPException(status_code=400, detail="Image must be 5MB or smaller")

    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    safe_name = secrets.token_hex(16)
    file_path = UPLOAD_DIR / f"{current_user.id}-{safe_name}{extension}"
    file_path.write_bytes(content)

    image_url = str(request.base_url).rstrip("/") + f"/uploads/articles/{file_path.name}"
    alt_text = Path(file.filename or "image").stem.replace("-", " ").replace("_", " ").strip() or "image"
    return {
        "url": image_url,
        "markdown": f"![{alt_text}]({image_url})",
    }


@router.get("/{article_id}", response_model=ArticleResponse)
def get_article(article_id: int, db: Session = Depends(get_db)):
    article = article_service.get_article_by_id(db, article_id)
    if not article:
        raise HTTPException(status_code=404, detail="Article not found")
    return article


@router.put("/{article_id}", response_model=ArticleResponse)
def update_article(
    article_id: int,
    data: ArticleUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    article = article_service.get_article_by_id(db, article_id)
    if not article:
        raise HTTPException(status_code=404, detail="Article not found")
    if article.author_id != current_user.id and current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Not authorized")
    return article_service.update_article(db, article, data)


@router.delete("/{article_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_article(
    article_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    article = article_service.get_article_by_id(db, article_id)
    if not article:
        raise HTTPException(status_code=404, detail="Article not found")
    if article.author_id != current_user.id and current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Not authorized")
    article_service.delete_article(db, article, author_id=current_user.id)


# ---------------------------------------------------------------------------
# Article voting
# ---------------------------------------------------------------------------

@router.post("/{article_id}/vote")
def vote_on_article(
    article_id: int,
    data: VoteRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        likes_count = vote_service.vote_article(db, article_id, current_user.id, data.value)
    except ValueError as exc:
        msg = str(exc)
        if msg == "Cannot vote on your own article":
            raise HTTPException(status_code=400, detail=msg)
        if msg == "Invalid vote value":
            raise HTTPException(status_code=400, detail=msg)
        raise HTTPException(status_code=400, detail=msg)

    if likes_count == -999:
        raise HTTPException(status_code=404, detail="Article not found")

    return {"likes_count": likes_count}


# ---------------------------------------------------------------------------
# Article comments
# ---------------------------------------------------------------------------

@router.get("/{article_id}/comments", response_model=list[ArticleCommentResponse])
def list_comments(article_id: int, db: Session = Depends(get_db)):
    return comment_service.get_comments(db, article_id)


@router.post(
    "/{article_id}/comments",
    response_model=ArticleCommentResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_comment(
    article_id: int,
    data: ArticleCommentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return comment_service.create_comment(db, article_id, data, author_id=current_user.id)


@router.delete(
    "/{article_id}/comments/{comment_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_comment(
    article_id: int,
    comment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    from app.models.article_comment import ArticleComment

    comment = (
        db.query(ArticleComment)
        .filter(ArticleComment.id == comment_id, ArticleComment.article_id == article_id)
        .first()
    )
    if not comment:
        raise HTTPException(status_code=404, detail="Comment not found")
    if comment.author_id != current_user.id and current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Not authorized")
    comment_service.delete_comment(db, comment)
