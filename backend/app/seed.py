"""
Database seeder — idempotent.
Drops tables and recreates them, then inserts sample data.
"""
from app.database import engine, Base, SessionLocal
# Import all models so Base.metadata registers every table
from app.models import User, Question, Answer, Vote, Article, ArticleComment, Notification  # noqa: F401
from app.models.user import UserRole, UserLevel
from app.models.question import RoleCategory
from app.security import get_password_hash


def seed_data():
    # ── 1. Drop and recreate tables ──
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()
    try:
        # ── 2. Create Users ──
        expert = User(
            email="expert@fcaj.com",
            hashed_password=get_password_hash("password123"),
            full_name="Nguyễn Văn Chuyên Gia",
            job_title="Principal AI Engineer",
            role=UserRole.EXPERT,
            level=UserLevel.PRINCIPAL,
            is_verified=True,
            reputation_score=2500,
            avatar_url="https://ui-avatars.com/api/?name=Chuyen+Gia&background=0D8ABC&color=fff",
        )
        admin = User(
            email="admin@fcaj.com",
            hashed_password=get_password_hash("admin123"),
            full_name="Quản trị viên",
            job_title="System Admin",
            role=UserRole.ADMIN,
            level=UserLevel.SENIOR,
            is_verified=True,
            reputation_score=9999,
            avatar_url="https://ui-avatars.com/api/?name=Admin&background=E53E3E&color=fff",
        )
        db.add_all([expert, admin])
        db.commit()
        db.refresh(expert)
        db.refresh(admin)

        print("🌱 Seeded data successfully! (Dropped and recreated tables)")
    finally:
        db.close()


if __name__ == "__main__":
    seed_data()
