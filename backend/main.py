import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import engine, SessionLocal
import models
from routers import auth, users, skills, requests, matching, contributions, badges, recommendations, analytics

# Create all DB tables
models.Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="SkillBridge AI",
    description="AI-Powered Community Help & Skill Network – Community Impact Edition",
    version="2.0.0",
)

default_origins = "http://localhost:5173,http://localhost:3000,http://127.0.0.1:5173"
allowed_origins = [
    origin.strip().rstrip("/")
    for origin in os.getenv("CORS_ORIGINS", default_origins).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(auth.router)
app.include_router(users.router)
app.include_router(skills.router)
app.include_router(requests.router)
app.include_router(matching.router)
app.include_router(contributions.router)
app.include_router(badges.router)
app.include_router(recommendations.router)
app.include_router(analytics.router)


@app.on_event("startup")
def seed_data():
    """Seed badge definitions and sample skills on first run."""
    db = SessionLocal()
    try:
        from routers.badges import seed_badges
        seed_badges(db)

        # Seed default skill catalog if empty
        if db.query(models.Skill).count() == 0:
            default_skills = [
                ("Python Programming", "Technology", "Help with Python scripting and automation"),
                ("Web Development", "Technology", "HTML, CSS, JavaScript, React, etc."),
                ("Data Analysis", "Technology", "Data processing and visualization"),
                ("Graphic Design", "Arts & Crafts", "Logos, posters, digital art"),
                ("Mathematics Tutoring", "Education", "Algebra, calculus, statistics"),
                ("English Language", "Language", "Grammar, writing, conversation practice"),
                ("Legal Advice", "Legal", "General legal guidance (non-binding)"),
                ("Accounting Basics", "Financial", "Bookkeeping and personal finance"),
                ("Home Repair", "Home Repair", "Plumbing, electrical, carpentry basics"),
                ("Elder Care", "Elder Care", "Companionship and assistance for seniors"),
                ("Child Care", "Child Care", "Babysitting and educational activities"),
                ("Mental Health Support", "Mental Health", "Peer emotional support and listening"),
                ("Gardening", "Environment", "Planting, composting, urban farming"),
                ("Transportation Help", "Transportation", "Rides to appointments or errands"),
                ("Fitness Coaching", "Sports & Fitness", "Exercise guidance and wellness plans"),
                ("Community Organizing", "Community Organizing", "Event planning and volunteer coordination"),
                ("First Aid", "Healthcare", "Basic first aid and CPR guidance"),
                ("Music Lessons", "Arts & Crafts", "Guitar, piano, vocals, music theory"),
                ("Cooking Lessons", "Other", "Nutrition and healthy cooking tips"),
                ("CV / Resume Writing", "Education", "Career guidance and resume review"),
            ]
            for name, category, description in default_skills:
                db.add(models.Skill(name=name, category=category, description=description))
            db.commit()
    finally:
        db.close()


@app.get("/")
def root():
    return {"message": "SkillBridge AI API v2 – Community Impact Edition", "status": "running"}


@app.get("/health")
def health():
    return {"status": "healthy"}

