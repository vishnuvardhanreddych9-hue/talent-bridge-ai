from sqlalchemy import (
    Column, Integer, String, Text, Boolean, DateTime, Float,
    ForeignKey, Table, Enum as SAEnum
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import enum
from database import Base


# ── Enums ─────────────────────────────────────────────────────────────────────

class RequestStatus(str, enum.Enum):
    OPEN = "open"
    MATCHED = "matched"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    CANCELLED = "cancelled"


class BadgeTier(str, enum.Enum):
    BRONZE = "bronze"
    SILVER = "silver"
    GOLD = "gold"
    PLATINUM = "platinum"


# ── Association table: User ↔ Skill ──────────────────────────────────────────

user_skills = Table(
    "user_skills",
    Base.metadata,
    Column("user_id", Integer, ForeignKey("users.id"), primary_key=True),
    Column("skill_id", Integer, ForeignKey("skills.id"), primary_key=True),
)


# ── Models ────────────────────────────────────────────────────────────────────

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(120), nullable=False)
    email = Column(String(200), unique=True, index=True, nullable=False)
    hashed_password = Column(String(256), nullable=False)
    bio = Column(Text, nullable=True)
    location = Column(String(200), nullable=True)
    avatar_url = Column(String(500), nullable=True)
    is_active = Column(Boolean, default=True)
    is_verified = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    skills = relationship("Skill", secondary=user_skills, back_populates="users")
    help_requests = relationship("HelpRequest", back_populates="requester", foreign_keys="HelpRequest.requester_id")
    volunteered_tasks = relationship("HelpRequest", back_populates="volunteer", foreign_keys="HelpRequest.volunteer_id")
    contributions = relationship("Contribution", back_populates="volunteer", foreign_keys="Contribution.volunteer_id")
    received_contributions = relationship("Contribution", back_populates="beneficiary", foreign_keys="Contribution.beneficiary_id")
    badges = relationship("UserBadge", back_populates="user")
    skill_recommendations = relationship("SkillRecommendation", back_populates="user")


class Skill(Base):
    __tablename__ = "skills"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, nullable=False)
    category = Column(String(100), nullable=False)
    description = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    users = relationship("User", secondary=user_skills, back_populates="skills")
    help_requests = relationship("HelpRequest", back_populates="skill")


class HelpRequest(Base):
    __tablename__ = "help_requests"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(300), nullable=False)
    description = Column(Text, nullable=False)
    location = Column(String(200), nullable=True)
    urgency = Column(String(20), default="normal")  # low / normal / high / urgent
    status = Column(SAEnum(RequestStatus), default=RequestStatus.OPEN)

    requester_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    skill_id = Column(Integer, ForeignKey("skills.id"), nullable=True)
    volunteer_id = Column(Integer, ForeignKey("users.id"), nullable=True)

    requester_confirmed = Column(Boolean, default=False)
    volunteer_confirmed = Column(Boolean, default=False)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    completed_at = Column(DateTime(timezone=True), nullable=True)

    # Relationships
    requester = relationship("User", back_populates="help_requests", foreign_keys=[requester_id])
    volunteer = relationship("User", back_populates="volunteered_tasks", foreign_keys=[volunteer_id])
    skill = relationship("Skill", back_populates="help_requests")
    contribution = relationship("Contribution", back_populates="task", uselist=False)
    matches = relationship("TaskMatch", back_populates="task")


class TaskMatch(Base):
    """AI-generated volunteer candidates for a help request."""
    __tablename__ = "task_matches"

    id = Column(Integer, primary_key=True, index=True)
    task_id = Column(Integer, ForeignKey("help_requests.id"), nullable=False)
    volunteer_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    match_score = Column(Float, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    task = relationship("HelpRequest", back_populates="matches")
    volunteer = relationship("User")


class Contribution(Base):
    """Verified contribution record – created ONLY after both parties confirm."""
    __tablename__ = "contributions"

    id = Column(Integer, primary_key=True, index=True)
    task_id = Column(Integer, ForeignKey("help_requests.id"), unique=True, nullable=False)
    volunteer_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    beneficiary_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    skill_id = Column(Integer, ForeignKey("skills.id"), nullable=True)

    feedback_rating = Column(Integer, nullable=True)   # 1-5
    feedback_text = Column(Text, nullable=True)
    feedback_given_at = Column(DateTime(timezone=True), nullable=True)

    verified_at = Column(DateTime(timezone=True), server_default=func.now())

    task = relationship("HelpRequest", back_populates="contribution")
    volunteer = relationship("User", back_populates="contributions", foreign_keys=[volunteer_id])
    beneficiary = relationship("User", back_populates="received_contributions", foreign_keys=[beneficiary_id])
    skill = relationship("Skill")


class BadgeDefinition(Base):
    """Catalog of all possible badges."""
    __tablename__ = "badge_definitions"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, nullable=False)
    description = Column(Text, nullable=False)
    icon = Column(String(50), nullable=False)          # emoji or icon key
    tier = Column(SAEnum(BadgeTier), nullable=False)
    condition_type = Column(String(50), nullable=False) # e.g. "contributions_count"
    condition_value = Column(Integer, nullable=False)   # e.g. 1, 5, 10, 25
    category_filter = Column(String(100), nullable=True) # optional skill category

    user_badges = relationship("UserBadge", back_populates="badge_def")


class UserBadge(Base):
    """Awarded badges for a user."""
    __tablename__ = "user_badges"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    badge_def_id = Column(Integer, ForeignKey("badge_definitions.id"), nullable=False)
    awarded_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="badges")
    badge_def = relationship("BadgeDefinition", back_populates="user_badges")


class SkillRecommendation(Base):
    """AI-generated skill growth recommendations per user."""
    __tablename__ = "skill_recommendations"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    skill_id = Column(Integer, ForeignKey("skills.id"), nullable=False)
    reason = Column(Text, nullable=False)
    score = Column(Float, default=0.0)   # relevance score
    generated_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="skill_recommendations")
    skill = relationship("Skill")
