from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from typing import List
from database import get_db
import models, schemas, auth as auth_utils

router = APIRouter(prefix="/api/badges", tags=["badges"])

# Badge definitions seed data
BADGE_SEEDS = [
    dict(name="First Step",        description="Completed your very first help task",                    icon="🌱", tier="bronze",   condition_type="contributions_count", condition_value=1,  category_filter=None),
    dict(name="Helping Hand",      description="Completed 5 help tasks",                                 icon="🤝", tier="bronze",   condition_type="contributions_count", condition_value=5,  category_filter=None),
    dict(name="Community Pillar",  description="Completed 10 help tasks",                                icon="🏛️", tier="silver",  condition_type="contributions_count", condition_value=10, category_filter=None),
    dict(name="Dedicated Servant", description="Completed 25 help tasks",                                icon="⭐", tier="silver",   condition_type="contributions_count", condition_value=25, category_filter=None),
    dict(name="Community Hero",    description="Completed 50 help tasks",                                icon="🦸", tier="gold",     condition_type="contributions_count", condition_value=50, category_filter=None),
    dict(name="Legend",            description="Completed 100 help tasks",                               icon="🏆", tier="platinum", condition_type="contributions_count", condition_value=100,category_filter=None),
    dict(name="Tech Guru",         description="Completed 5 technology-related tasks",                   icon="💻", tier="bronze",   condition_type="category_count",      condition_value=5,  category_filter="Technology"),
    dict(name="Educator",          description="Completed 5 education-related tasks",                    icon="📚", tier="bronze",   condition_type="category_count",      condition_value=5,  category_filter="Education"),
    dict(name="Caregiver",         description="Completed 5 healthcare or elder-care tasks",             icon="❤️", tier="bronze",  condition_type="category_count",      condition_value=5,  category_filter="Healthcare"),
    dict(name="Highly Rated",      description="Received an average rating of 4.5 or above (min 5 tasks)",icon="⭐", tier="gold",   condition_type="avg_rating",          condition_value=5,  category_filter=None),
]


def seed_badges(db: Session):
    for seed in BADGE_SEEDS:
        existing = db.query(models.BadgeDefinition).filter(
            models.BadgeDefinition.name == seed["name"]
        ).first()
        if not existing:
            db.add(models.BadgeDefinition(**seed))
    db.commit()


def evaluate_badges(user_id: int, db: Session):
    """Award any newly earned badges to the user. Safe to call multiple times."""
    badges = db.query(models.BadgeDefinition).all()
    contribs = (
        db.query(models.Contribution)
        .filter(models.Contribution.volunteer_id == user_id)
        .all()
    )
    total = len(contribs)
    ratings = [c.feedback_rating for c in contribs if c.feedback_rating is not None]
    avg_rating = sum(ratings) / len(ratings) if ratings else 0.0

    for badge in badges:
        # Skip already awarded
        already = db.query(models.UserBadge).filter(
            models.UserBadge.user_id == user_id,
            models.UserBadge.badge_def_id == badge.id,
        ).first()
        if already:
            continue

        earned = False
        if badge.condition_type == "contributions_count":
            earned = total >= badge.condition_value
        elif badge.condition_type == "category_count":
            cat_count = sum(
                1 for c in contribs
                if c.skill and c.skill.category == badge.category_filter
            )
            earned = cat_count >= badge.condition_value
        elif badge.condition_type == "avg_rating":
            earned = len(ratings) >= badge.condition_value and avg_rating >= 4.5

        if earned:
            db.add(models.UserBadge(user_id=user_id, badge_def_id=badge.id))

    db.commit()


@router.get("/definitions", response_model=List[schemas.BadgeDefOut])
def list_badge_definitions(db: Session = Depends(get_db)):
    return db.query(models.BadgeDefinition).all()


@router.get("/mine", response_model=List[schemas.UserBadgeOut])
def my_badges(
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(get_db),
):
    return db.query(models.UserBadge).filter(models.UserBadge.user_id == current_user.id).all()


@router.get("/user/{user_id}", response_model=List[schemas.UserBadgeOut])
def user_badges(user_id: int, db: Session = Depends(get_db)):
    return db.query(models.UserBadge).filter(models.UserBadge.user_id == user_id).all()

