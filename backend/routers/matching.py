"""
AI Matching Engine – TF-IDF cosine similarity between help-request description
and volunteer skill profiles.  No paid model required.
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
import numpy as np

from database import get_db
import models, schemas, auth as auth_utils

router = APIRouter(prefix="/api/matching", tags=["matching"])


def _build_volunteer_corpus(volunteers: list[models.User]) -> list[str]:
    docs = []
    for v in volunteers:
        parts = [v.bio or "", v.location or ""]
        for s in v.skills:
            parts.append(s.name)
            parts.append(s.category)
            if s.description:
                parts.append(s.description)
        docs.append(" ".join(parts))
    return docs


def match_volunteers(request: models.HelpRequest, db: Session, top_k: int = 5) -> list[dict]:
    # Fetch eligible volunteers (not the requester, active users with at least 1 skill)
    all_users = (
        db.query(models.User)
        .filter(
            models.User.id != request.requester_id,
            models.User.is_active == True,
        )
        .all()
    )
    # Only users with skills
    volunteers = [u for u in all_users if u.skills]
    if not volunteers:
        return []

    query_text = f"{request.title} {request.description} {request.location or ''}"
    if request.skill:
        query_text += f" {request.skill.name} {request.skill.category}"

    corpus = _build_volunteer_corpus(volunteers)
    documents = [query_text] + corpus

    vectorizer = TfidfVectorizer(stop_words="english", ngram_range=(1, 2))
    try:
        tfidf_matrix = vectorizer.fit_transform(documents)
    except ValueError:
        return []

    query_vec = tfidf_matrix[0]
    volunteer_vecs = tfidf_matrix[1:]
    scores = cosine_similarity(query_vec, volunteer_vecs).flatten()

    # Sort by score descending
    ranked_indices = np.argsort(scores)[::-1][:top_k]
    results = []
    for idx in ranked_indices:
        if scores[idx] < 0.01:
            continue
        v = volunteers[idx]
        results.append({
            "volunteer_id": v.id,
            "volunteer_name": v.full_name,
            "volunteer_location": v.location,
            "skills": [s.name for s in v.skills],
            "match_score": float(round(scores[idx], 4)),
        })
    return results


@router.get("/{request_id}", response_model=List[schemas.MatchOut])
def get_matches(
    request_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth_utils.get_current_user),
):
    req = db.query(models.HelpRequest).filter(models.HelpRequest.id == request_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
    if req.requester_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not your request")

    matches = match_volunteers(req, db, top_k=10)

    # Persist matches (upsert)
    for m in matches:
        existing = (
            db.query(models.TaskMatch)
            .filter(
                models.TaskMatch.task_id == request_id,
                models.TaskMatch.volunteer_id == m["volunteer_id"],
            )
            .first()
        )
        if not existing:
            db.add(models.TaskMatch(
                task_id=request_id,
                volunteer_id=m["volunteer_id"],
                match_score=m["match_score"],
            ))
    db.commit()

    return matches

