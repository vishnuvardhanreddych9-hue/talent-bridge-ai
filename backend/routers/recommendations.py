"""
AI Skill Growth Recommendations – transparent algorithm using real DB data.
No black-box model: logic is documented and auditable.
"""
from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session
from typing import List
from database import get_db
import models, schemas, auth as auth_utils

router = APIRouter(prefix="/api/recommendations", tags=["recommendations"])


def generate_recommendations(user: models.User, db: Session) -> list[dict]:
    """
    Algorithm:
    1. Find skills the user does NOT already have.
    2. Score each missing skill by:
       a. demand_score  – how many OPEN requests exist for that skill.
       b. activity_score – how many times similar skills appear in the user's past contributions.
    3. Rank by combined score; return top 5.
    """
    user_skill_ids = {s.id for s in user.skills}
    user_skill_categories = {s.category for s in user.skills}

    # Count open requests per skill
    open_requests = (
        db.query(models.HelpRequest.skill_id, func.count(models.HelpRequest.id).label("cnt"))
        .filter(
            models.HelpRequest.status == models.RequestStatus.OPEN,
            models.HelpRequest.skill_id != None,
        )
        .group_by(models.HelpRequest.skill_id)
        .all()
    )
    demand_map = {r.skill_id: r.cnt for r in open_requests}

    # Skills the user has contributed in (past tasks)
    past_skill_ids = set()
    for contrib in user.contributions:
        if contrib.skill_id:
            past_skill_ids.add(contrib.skill_id)

    all_skills = db.query(models.Skill).all()
    candidates = []

    for skill in all_skills:
        if skill.id in user_skill_ids:
            continue  # already has it

        demand = demand_map.get(skill.id, 0)

        # Category overlap bonus
        category_bonus = 1.5 if skill.category in user_skill_categories else 1.0

        # Past activity bonus (user has done tasks in related category)
        past_cat_activity = sum(
            1 for c in user.contributions
            if c.skill and c.skill.category == skill.category
        )
        activity_bonus = min(past_cat_activity * 0.2, 1.0)

        score = (demand * category_bonus) + activity_bonus
        if score > 0:
            candidates.append((skill, score))

    candidates.sort(key=lambda x: x[1], reverse=True)
    top = candidates[:5]

    results = []
    for skill, score in top:
        demand_count = demand_map.get(skill.id, 0)
        reasons = []
        if demand_count > 0:
            reasons.append(f"{demand_count} community members currently need help with {skill.name}")
        if skill.category in user_skill_categories:
            reasons.append(f"aligns with your existing {skill.category} expertise")
        reason = " and ".join(reasons) if reasons else f"Growing demand in the {skill.category} category"

        results.append({
            "skill": skill,
            "reason": reason,
            "score": round(score, 3),
        })

    return results


@router.get("", response_model=List[schemas.SkillRecommendationOut])
def get_recommendations(
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(get_db),
):
    # Delete old recommendations for this user
    db.query(models.SkillRecommendation).filter(
        models.SkillRecommendation.user_id == current_user.id
    ).delete()

    recs = generate_recommendations(current_user, db)

    saved = []
    for r in recs:
        obj = models.SkillRecommendation(
            user_id=current_user.id,
            skill_id=r["skill"].id,
            reason=r["reason"],
            score=r["score"],
        )
        db.add(obj)
        db.flush()
        db.refresh(obj)
        saved.append(obj)

    db.commit()

    # Reload with relationships
    return (
        db.query(models.SkillRecommendation)
        .filter(models.SkillRecommendation.user_id == current_user.id)
        .order_by(models.SkillRecommendation.score.desc())
        .all()
    )

