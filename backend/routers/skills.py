from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from database import get_db
import models, schemas, auth as auth_utils

router = APIRouter(prefix="/api/skills", tags=["skills"])

SKILL_CATEGORIES = [
    "Technology", "Education", "Healthcare", "Arts & Crafts",
    "Legal", "Financial", "Home Repair", "Transportation",
    "Mental Health", "Elder Care", "Child Care", "Environment",
    "Sports & Fitness", "Language", "Community Organizing", "Other"
]


@router.get("/categories")
def list_categories():
    return {"categories": SKILL_CATEGORIES}


@router.get("", response_model=List[schemas.SkillOut])
def list_skills(category: str = None, db: Session = Depends(get_db)):
    q = db.query(models.Skill)
    if category:
        q = q.filter(models.Skill.category == category)
    return q.order_by(models.Skill.category, models.Skill.name).all()


@router.post("", response_model=schemas.SkillOut, status_code=201)
def create_skill(
    payload: schemas.SkillCreate,
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(get_db),
):
    existing = db.query(models.Skill).filter(models.Skill.name == payload.name).first()
    if existing:
        return existing
    skill = models.Skill(**payload.model_dump())
    db.add(skill)
    db.commit()
    db.refresh(skill)
    return skill


@router.get("/{skill_id}", response_model=schemas.SkillOut)
def get_skill(skill_id: int, db: Session = Depends(get_db)):
    skill = db.query(models.Skill).filter(models.Skill.id == skill_id).first()
    if not skill:
        raise HTTPException(status_code=404, detail="Skill not found")
    return skill

