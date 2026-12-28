# SkillBridge AI — Community Impact Edition
**AI-Powered Community Help & Skill Network**
> No tokens. No credits. Just genuine community service.

---

## Quick Start

```bash
# Terminal 1 — Backend
cd backend
pip install -r requirements.txt
python -m uvicorn main:app --reload --port 8000

# Terminal 2 — Frontend
cd frontend
npm install        # first time only
npm run dev
```

Open **http://localhost:5173** in your browser.
API Swagger docs: **http://localhost:8000/docs**

---

## Project Structure

```
talentbridge ai/
│
├── backend/
│   ├── main.py                   ← FastAPI app + startup seed
│   ├── database.py               ← SQLAlchemy engine + session
│   ├── models.py                 ← All 9 DB models (ORM)
│   ├── schemas.py                ← Pydantic v2 schemas
│   ├── auth.py                   ← JWT + bcrypt auth
│   ├── requirements.txt          ← Python dependencies
│   ├── test_api.py               ← 22-test end-to-end suite
│   └── routers/
│       ├── auth.py               ← Register, Login, /me
│       ├── users.py              ← Profile CRUD, skill management
│       ├── skills.py             ← Skill catalog + categories
│       ├── requests.py           ← Help requests lifecycle
│       ├── matching.py           ← AI matching (TF-IDF)
│       ├── contributions.py      ← Portfolio + feedback
│       ├── badges.py             ← Achievement badges
│       ├── recommendations.py    ← AI skill growth recs
│       └── analytics.py          ← Community needs dashboard
│
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   ├── public/favicon.svg
│   └── src/
│       ├── main.jsx              ← React entry + QueryClient
│       ├── App.jsx               ← Router + protected routes
│       ├── index.css             ← Tailwind + component styles
│       ├── api/index.js          ← All API calls (axios)
│       ├── context/
│       │   └── AuthContext.jsx   ← JWT auth state
│       ├── components/
│       │   ├── Navbar.jsx        ← Responsive navigation
│       │   ├── BadgeCard.jsx     ← Badge display (earned/locked)
│       │   ├── RequestCard.jsx   ← Request list item
│       │   ├── EmptyState.jsx    ← Empty state component
│       │   └── LoadingSpinner.jsx
│       └── pages/
│           ├── HomePage.jsx      ← Landing page
│           ├── LoginPage.jsx
│           ├── RegisterPage.jsx
│           ├── DashboardPage.jsx ← Overview + active tasks
│           ├── ProfilePage.jsx   ← Edit profile + skills
│           ├── ImpactPage.jsx    ← Portfolio + badges + recs + feedback
│           ├── RequestsPage.jsx  ← Browse/filter requests
│           ├── NewRequestPage.jsx
│           ├── RequestDetailPage.jsx ← AI matches + confirm workflow
│           ├── AnalyticsPage.jsx ← Community needs charts
│           └── SkillsPage.jsx    ← Skill directory
│
├── README.md                     ← Full documentation
├── start-backend.bat             ← One-click backend
└── start-frontend.bat            ← One-click frontend
```

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | FastAPI 0.141 + Python 3.14 |
| Database | SQLite (SQLAlchemy 2.x ORM) |
| Auth | JWT (python-jose) + bcrypt |
| AI Matching | TF-IDF Cosine Similarity (scikit-learn) |
| Frontend | React 18 + Vite 5 |
| Styling | Tailwind CSS 3 |
| State | TanStack React Query v5 |
| Charts | Recharts 2 |
| HTTP | Axios |
| Notifications | react-hot-toast |

---

## Database Tables

| Table | Purpose |
|-------|---------|
| `users` | User accounts |
| `skills` | Skill catalog (20 seeded) |
| `user_skills` | User ↔ Skill many-to-many |
| `help_requests` | Help requests with status lifecycle |
| `task_matches` | AI match results cache |
| `contributions` | Verified contributions (post dual-confirm) |
| `badge_definitions` | 10 badge types seeded |
| `user_badges` | Earned badges per user |
| `skill_recommendations` | AI-generated skill growth suggestions |

---

## Features

### Core Workflow
1. Register → create skill profile
2. Post help request (title, description, skill, urgency)
3. AI matches request to volunteers (TF-IDF score)
4. Volunteer accepts → task goes `in_progress`
5. Both parties confirm → task goes `completed`
6. Contribution record created automatically
7. Beneficiary rates volunteer (1–5 stars)

### Community Impact Portfolio
- Total verified tasks completed
- Unique people helped
- Average rating from beneficiaries
- Skill categories contributed
- Full timestamped contribution history

### Achievement Badges (10 total)
| Badge | Tier | Condition |
|-------|------|-----------|
| First Step | Bronze | 1 contribution |
| Helping Hand | Bronze | 5 contributions |
| Tech Guru | Bronze | 5 Technology tasks |
| Educator | Bronze | 5 Education tasks |
| Caregiver | Bronze | 5 Healthcare tasks |
| Community Pillar | Silver | 10 contributions |
| Dedicated Servant | Silver | 25 contributions |
| Community Hero | Gold | 50 contributions |
| Highly Rated | Gold | Avg rating ≥ 4.5 (min 5 tasks) |
| Legend | Platinum | 100 contributions |

### AI Skill Growth Recommendations
Transparent algorithm:
1. Finds skills user does NOT have
2. Scores each by: open requests for that skill × category overlap bonus + past activity bonus
3. Returns top 5 with human-readable reasons
4. 100% based on real DB data — no fabricated suggestions

### Community Needs Analytics
- Total / open / completed request counts
- Volunteer count
- Skill demand bar chart
- Category distribution pie chart
- Gap Analysis table (demand ÷ volunteers)
- Trending skills (most open requests)
- Underserved skills (high gap score)

---

## API — All 30 Endpoints

```
GET  /health
POST /api/auth/register
POST /api/auth/login
GET  /api/auth/me

GET  /api/users/me
PUT  /api/users/me
POST /api/users/me/skills/{id}
DEL  /api/users/me/skills/{id}
GET  /api/users/{id}

GET  /api/skills
POST /api/skills
GET  /api/skills/categories

GET  /api/requests
POST /api/requests
GET  /api/requests/my
GET  /api/requests/volunteering
GET  /api/requests/{id}
POST /api/requests/{id}/accept
POST /api/requests/{id}/confirm
DEL  /api/requests/{id}

GET  /api/matching/{request_id}

GET  /api/contributions/portfolio
GET  /api/contributions/history/{user_id}
POST /api/contributions/{id}/feedback
GET  /api/contributions/pending-feedback

GET  /api/badges/definitions
GET  /api/badges/mine
GET  /api/badges/user/{id}

GET  /api/recommendations
GET  /api/analytics/community
```

---

## Test Results

```
22/22 PASSED — python backend/test_api.py

[PASS] Health check
[PASS] Register volunteer
[PASS] Register requester
[PASS] Login (both users)
[PASS] Get /me
[PASS] List 20 skills + 16 categories
[PASS] Add skill to profile
[PASS] Post help request
[PASS] List open requests
[PASS] AI volunteer matching (TF-IDF score: 0.1511)
[PASS] Accept request → status: in_progress
[PASS] Requester confirms completion
[PASS] Volunteer confirms completion → status: completed
[PASS] Portfolio (1 task, 1 person helped)
[PASS] 10 badge definitions
[PASS] Badge auto-awarded: "First Step" (bronze)
[PASS] Pending feedback list
[PASS] Submit 5-star feedback
[PASS] Skill recommendations
[PASS] Community analytics (live data)
```

---

## No Credit/Token System — Confirmed

Zero instances of credits, tokens, balance, wallet, or ledger anywhere in the codebase.
All recognition uses: **verified contributions + badges + community ratings only**.
