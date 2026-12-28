from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from database import get_db
import models, schemas, auth as auth_utils

router = APIRouter(prefix="/api/requests", tags=["requests"])


@router.post("", response_model=schemas.HelpRequestOut, status_code=201)
def create_request(
    payload: schemas.HelpRequestCreate,
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(get_db),
):
    req = models.HelpRequest(
        title=payload.title,
        description=payload.description,
        location=payload.location,
        urgency=payload.urgency,
        skill_id=payload.skill_id,
        requester_id=current_user.id,
    )
    db.add(req)
    db.commit()
    db.refresh(req)
    return req


@router.get("", response_model=List[schemas.HelpRequestOut])
def list_requests(
    status: Optional[str] = None,
    skill_id: Optional[int] = None,
    skip: int = 0,
    limit: int = 20,
    db: Session = Depends(get_db),
):
    q = db.query(models.HelpRequest)
    if status:
        q = q.filter(models.HelpRequest.status == status)
    if skill_id:
        q = q.filter(models.HelpRequest.skill_id == skill_id)
    return q.order_by(models.HelpRequest.created_at.desc()).offset(skip).limit(limit).all()


@router.get("/my", response_model=List[schemas.HelpRequestOut])
def my_requests(
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(get_db),
):
    return (
        db.query(models.HelpRequest)
        .filter(models.HelpRequest.requester_id == current_user.id)
        .order_by(models.HelpRequest.created_at.desc())
        .all()
    )


@router.get("/volunteering", response_model=List[schemas.HelpRequestOut])
def my_volunteering(
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(get_db),
):
    return (
        db.query(models.HelpRequest)
        .filter(models.HelpRequest.volunteer_id == current_user.id)
        .order_by(models.HelpRequest.created_at.desc())
        .all()
    )


@router.get("/{request_id}", response_model=schemas.HelpRequestOut)
def get_request(request_id: int, db: Session = Depends(get_db)):
    req = db.query(models.HelpRequest).filter(models.HelpRequest.id == request_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
    return req


@router.post("/{request_id}/accept", response_model=schemas.HelpRequestOut)
def accept_request(
    request_id: int,
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(get_db),
):
    req = db.query(models.HelpRequest).filter(models.HelpRequest.id == request_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
    if req.requester_id == current_user.id:
        raise HTTPException(status_code=400, detail="You cannot volunteer for your own request")
    if req.status != models.RequestStatus.OPEN:
        raise HTTPException(status_code=400, detail="Request is no longer open")
    req.volunteer_id = current_user.id
    req.status = models.RequestStatus.IN_PROGRESS
    db.commit()
    db.refresh(req)
    return req


@router.post("/{request_id}/confirm", response_model=schemas.HelpRequestOut)
def confirm_completion(
    request_id: int,
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(get_db),
):
    """Both requester and volunteer must call this to mark a task fully complete."""
    from datetime import datetime, timezone

    req = db.query(models.HelpRequest).filter(models.HelpRequest.id == request_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")

    is_requester = req.requester_id == current_user.id
    is_volunteer = req.volunteer_id == current_user.id

    if not is_requester and not is_volunteer:
        raise HTTPException(status_code=403, detail="Not a participant of this task")

    if req.status not in (models.RequestStatus.IN_PROGRESS, models.RequestStatus.MATCHED):
        raise HTTPException(status_code=400, detail="Task is not in progress")

    if is_requester:
        req.requester_confirmed = True
    if is_volunteer:
        req.volunteer_confirmed = True

    # Both confirmed → mark completed and create contribution record
    if req.requester_confirmed and req.volunteer_confirmed:
        req.status = models.RequestStatus.COMPLETED
        req.completed_at = datetime.now(timezone.utc)

        # Prevent duplicate contribution
        existing = db.query(models.Contribution).filter(models.Contribution.task_id == req.id).first()
        if not existing:
            contribution = models.Contribution(
                task_id=req.id,
                volunteer_id=req.volunteer_id,
                beneficiary_id=req.requester_id,
                skill_id=req.skill_id,
            )
            db.add(contribution)

        # Evaluate badges for the volunteer
        from routers.badges import evaluate_badges
        db.commit()
        evaluate_badges(req.volunteer_id, db)
    else:
        db.commit()

    db.refresh(req)
    return req


@router.delete("/{request_id}", status_code=204)
def cancel_request(
    request_id: int,
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(get_db),
):
    req = db.query(models.HelpRequest).filter(models.HelpRequest.id == request_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
    if req.requester_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not your request")
    if req.status == models.RequestStatus.COMPLETED:
        raise HTTPException(status_code=400, detail="Cannot cancel a completed request")
    req.status = models.RequestStatus.CANCELLED
    db.commit()

