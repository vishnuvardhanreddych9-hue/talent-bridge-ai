from __future__ import annotations
from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, EmailStr, field_validator


# ── Auth ──────────────────────────────────────────────────────────────────────

class UserRegister(BaseModel):
    full_name: str
    email: EmailStr
    password: str
    bio: Optional[str] = None
    location: Optional[str] = None


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


# ── Skill ─────────────────────────────────────────────────────────────────────

class SkillBase(BaseModel):
    name: str
    category: str
    description: Optional[str] = None


class SkillCreate(SkillBase):
    pass


class SkillOut(SkillBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True


# ── User ──────────────────────────────────────────────────────────────────────

class UserOut(BaseModel):
    id: int
    full_name: str
    email: str
    bio: Optional[str] = None
    location: Optional[str] = None
    avatar_url: Optional[str] = None
    is_active: bool
    created_at: datetime
    skills: List[SkillOut] = []

    class Config:
        from_attributes = True


class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    bio: Optional[str] = None
    location: Optional[str] = None
    avatar_url: Optional[str] = None


# ── Help Request ──────────────────────────────────────────────────────────────

class HelpRequestCreate(BaseModel):
    title: str
    description: str
    location: Optional[str] = None
    urgency: str = "normal"
    skill_id: Optional[int] = None


class HelpRequestOut(BaseModel):
    id: int
    title: str
    description: str
    location: Optional[str]
    urgency: str
    status: str
    requester_id: int
    skill_id: Optional[int]
    volunteer_id: Optional[int]
    requester_confirmed: bool
    volunteer_confirmed: bool
    created_at: datetime
    updated_at: Optional[datetime]
    completed_at: Optional[datetime]
    requester: Optional[UserOut] = None
    skill: Optional[SkillOut] = None

    class Config:
        from_attributes = True


# ── Match ─────────────────────────────────────────────────────────────────────

class MatchOut(BaseModel):
    volunteer_id: int
    volunteer_name: str
    volunteer_location: Optional[str]
    skills: List[str]
    match_score: float

    class Config:
        from_attributes = True


# ── Contribution ──────────────────────────────────────────────────────────────

class FeedbackCreate(BaseModel):
    rating: int
    text: Optional[str] = None

    @field_validator("rating")
    @classmethod
    def rating_range(cls, v: int) -> int:
        if not 1 <= v <= 5:
            raise ValueError("Rating must be 1–5")
        return v


class ContributionOut(BaseModel):
    id: int
    task_id: int
    volunteer_id: int
    beneficiary_id: int
    skill_id: Optional[int]
    feedback_rating: Optional[int]
    feedback_text: Optional[str]
    feedback_given_at: Optional[datetime]
    verified_at: datetime
    skill: Optional[SkillOut] = None

    class Config:
        from_attributes = True


# ── Portfolio ─────────────────────────────────────────────────────────────────

class ContributionSummary(BaseModel):
    total_tasks_completed: int
    people_assisted: int
    avg_rating: Optional[float]
    categories: List[str]
    contributions: List[ContributionOut]


# ── Badge ─────────────────────────────────────────────────────────────────────

class BadgeDefOut(BaseModel):
    id: int
    name: str
    description: str
    icon: str
    tier: str
    condition_type: str
    condition_value: int
    category_filter: Optional[str]

    class Config:
        from_attributes = True


class UserBadgeOut(BaseModel):
    id: int
    badge_def: BadgeDefOut
    awarded_at: datetime

    class Config:
        from_attributes = True


# ── Skill Recommendation ──────────────────────────────────────────────────────

class SkillRecommendationOut(BaseModel):
    id: int
    skill: SkillOut
    reason: str
    score: float
    generated_at: datetime

    class Config:
        from_attributes = True


# ── Analytics ────────────────────────────────────────────────────────────────

class SkillDemand(BaseModel):
    skill_name: str
    category: str
    total_requests: int
    open_requests: int
    volunteer_count: int
    gap_score: float


class CategoryDemand(BaseModel):
    category: str
    request_count: int
    percentage: float


class CommunityAnalytics(BaseModel):
    total_requests: int
    open_requests: int
    completed_requests: int
    total_volunteers: int
    total_contributions: int
    skill_demands: List[SkillDemand]
    category_distribution: List[CategoryDemand]
    trending_skills: List[str]
    underserved_skills: List[str]

