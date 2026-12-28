from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List, Optional
from database import get_db
import models, schemas, auth as auth_utils

router = APIRouter(prefix="/api/contributions", tags=["contributions"])


@router.get("/portfolio", response_model=schemas.ContributionSummary)
def my_portfolio(
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(get_db),
):
    contribs = (
        db.query(models.Contribution)
        .filter(models.Contribution.volunteer_id == current_user.id)
        .order_by(models.Contribution.verified_at.desc())
        .all()
    )
    people_helped = len(set(c.beneficiary_id for c in contribs))
    ratings = [c.feedback_rating for c in contribs if c.feedback_rating is not None]
    avg_rating = round(sum(ratings) / len(ratings), 2) if ratings else None
    categories = list(
        set(c.skill.category for c in contribs if c.skill)
    )
    return {
        "total_tasks_completed": len(contribs),
        "people_assisted": people_helped,
        "avg_rating": avg_rating,
        "categories": categories,
        "contributions": contribs,
    }


@router.post("/{contribution_id}/feedback", response_model=schemas.ContributionOut)
def submit_feedback(
    contribution_id: int,
    payload: schemas.FeedbackCreate,
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(get_db),
):
    """Only the beneficiary can submit feedback for a contribution."""
    from datetime import datetime, timezone

    contrib = db.query(models.Contribution).filter(models.Contribution.id == contribution_id).first()
    if not contrib:
        raise HTTPException(status_code=404, detail="Contribution not found")
    if contrib.beneficiary_id != current_user.id:
        raise HTTPException(status_code=403, detail="Only the beneficiary can submit feedback")
    if contrib.feedback_given_at is not None:
        raise HTTPException(status_code=400, detail="Feedback already submitted")

    contrib.feedback_rating = payload.rating
    contrib.feedback_text = payload.text
    contrib.feedback_given_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(contrib)
    return contrib


@router.get("/history/{user_id}", response_model=schemas.ContributionSummary)
def user_portfolio(
    user_id: int,
    db: Session = Depends(get_db),
):
    """Public view of a user's contribution portfolio."""
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    contribs = (
        db.query(models.Contribution)
        .filter(models.Contribution.volunteer_id == user_id)
        .order_by(models.Contribution.verified_at.desc())
        .all()
    )
    people_helped = len(set(c.beneficiary_id for c in contribs))
    ratings = [c.feedback_rating for c in contribs if c.feedback_rating is not None]
    avg_rating = round(sum(ratings) / len(ratings), 2) if ratings else None
    categories = list(set(c.skill.category for c in contribs if c.skill))
    return {
        "total_tasks_completed": len(contribs),
        "people_assisted": people_helped,
        "avg_rating": avg_rating,
        "categories": categories,
        "contributions": contribs,
    }


@router.get("/pending-feedback", response_model=List[schemas.ContributionOut])
def pending_feedback(
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(get_db),
):
    """Tasks where the current user is beneficiary and has not given feedback."""
    return (
        db.query(models.Contribution)
        .filter(
            models.Contribution.beneficiary_id == current_user.id,
            models.Contribution.feedback_given_at == None,
        )
        .all()
    )

