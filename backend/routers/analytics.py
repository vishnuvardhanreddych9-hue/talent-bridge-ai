"""
Community Needs Intelligence – all analytics derived from real DB data.
No fabricated statistics.
"""
from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session
from database import get_db
import models, schemas

router = APIRouter(prefix="/api/analytics", tags=["analytics"])


@router.get("/community", response_model=schemas.CommunityAnalytics)
def community_analytics(db: Session = Depends(get_db)):
    total_requests = db.query(models.HelpRequest).count()
    open_requests = db.query(models.HelpRequest).filter(
        models.HelpRequest.status == models.RequestStatus.OPEN
    ).count()
    completed_requests = db.query(models.HelpRequest).filter(
        models.HelpRequest.status == models.RequestStatus.COMPLETED
    ).count()
    total_volunteers = (
        db.query(models.User)
        .filter(models.User.skills.any())
        .count()
    )
    total_contributions = db.query(models.Contribution).count()

    # Per-skill demand
    skill_stats = (
        db.query(
            models.Skill.id,
            models.Skill.name,
            models.Skill.category,
            func.count(models.HelpRequest.id).label("total_req"),
        )
        .outerjoin(models.HelpRequest, models.HelpRequest.skill_id == models.Skill.id)
        .group_by(models.Skill.id)
        .all()
    )

    open_per_skill = (
        db.query(models.HelpRequest.skill_id, func.count(models.HelpRequest.id).label("cnt"))
        .filter(models.HelpRequest.status == models.RequestStatus.OPEN)
        .group_by(models.HelpRequest.skill_id)
        .all()
    )
    open_map = {r.skill_id: r.cnt for r in open_per_skill}

    # Volunteer count per skill
    vol_per_skill = {}
    all_skills = db.query(models.Skill).all()
    for skill in all_skills:
        vol_per_skill[skill.id] = len(skill.users)

    skill_demands = []
    for row in skill_stats:
        if row.total_req == 0 and vol_per_skill.get(row.id, 0) == 0:
            continue
        open_cnt = open_map.get(row.id, 0)
        vol_cnt = vol_per_skill.get(row.id, 0)
        # gap_score: high = many open requests, few volunteers
        gap = open_cnt / max(vol_cnt, 1)
        skill_demands.append(schemas.SkillDemand(
            skill_name=row.name,
            category=row.category,
            total_requests=row.total_req,
            open_requests=open_cnt,
            volunteer_count=vol_cnt,
            gap_score=round(gap, 3),
        ))

    skill_demands.sort(key=lambda x: x.total_requests, reverse=True)

    # Category distribution (based on total requests)
    cat_stats = (
        db.query(
            models.Skill.category,
            func.count(models.HelpRequest.id).label("cnt"),
        )
        .join(models.HelpRequest, models.HelpRequest.skill_id == models.Skill.id)
        .group_by(models.Skill.category)
        .order_by(func.count(models.HelpRequest.id).desc())
        .all()
    )
    total_cat = sum(r.cnt for r in cat_stats) or 1
    category_distribution = [
        schemas.CategoryDemand(
            category=r.category,
            request_count=r.cnt,
            percentage=round(r.cnt / total_cat * 100, 1),
        )
        for r in cat_stats
    ]

    # Trending: top 3 skills by open requests
    trending = [
        sd.skill_name
        for sd in sorted(skill_demands, key=lambda x: x.open_requests, reverse=True)[:3]
    ]

    # Underserved: gap_score > 1 and open_requests >= 1
    underserved = [
        sd.skill_name
        for sd in sorted(skill_demands, key=lambda x: x.gap_score, reverse=True)
        if sd.gap_score > 1.0 and sd.open_requests >= 1
    ][:5]

    return schemas.CommunityAnalytics(
        total_requests=total_requests,
        open_requests=open_requests,
        completed_requests=completed_requests,
        total_volunteers=total_volunteers,
        total_contributions=total_contributions,
        skill_demands=skill_demands[:15],
        category_distribution=category_distribution,
        trending_skills=trending,
        underserved_skills=underserved,
    )

