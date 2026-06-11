"""
Models package – import all models here so that SQLAlchemy's Base.metadata
knows about every table when create_all() is called.
"""
from app.models.user import User, UserRole, UserLevel          # noqa: F401
from app.models.question import Question, RoleCategory         # noqa: F401
from app.models.answer import Answer                           # noqa: F401
from app.models.vote import Vote                               # noqa: F401
from app.models.article import Article                         # noqa: F401
from app.models.article_comment import ArticleComment          # noqa: F401
from app.models.notification import Notification               # noqa: F401
