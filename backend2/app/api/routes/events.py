import random
import string
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import func, select

from app.core.database import get_db
from app.models.models import Event, EventAttendee, Question
from app.schemas.schemas import ApiResponse, EventCreate, PaginatedResponse, PaginationMeta

router = APIRouter(prefix="/events", tags=["Events"])


def generate_event_code() -> str:
    chars = string.ascii_uppercase + string.digits
    chars = chars.replace('O', '').replace('0', '').replace('I', '').replace('1', '')
    return ''.join(random.choices(chars, k=6))


@router.post("", response_model=ApiResponse)
async def create_event(
    event_data: EventCreate,
    db: AsyncSession = Depends(get_db)
):
    event = Event(
        title=event_data.title,
        description=event_data.description,
        event_code=generate_event_code()
    )
    
    db.add(event)
    await db.commit()
    await db.refresh(event)
    
    return ApiResponse(
        success=True,
        data={"eventId": event.id, "eventCode": event.event_code}
    )


@router.get("/{event_id}", response_model=ApiResponse)
async def get_event(
    event_id: str,
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(Event).where(Event.id == event_id)
    )
    event = result.scalar_one_or_none()
    
    if not event:
        raise HTTPException(
            status_code=404,
            detail={"success": False, "message": "Event not found", "code": "EVENT_NOT_FOUND"}
        )
    
    return ApiResponse(
        success=True,
        data={
            "id": event.id,
            "title": event.title,
            "description": event.description,
            "eventCode": event.event_code,
            "createdAt": event.created_at.isoformat() if event.created_at else None,
            "attendeesCount": await _count_event_attendees(db, event.id),
            "questionsCount": await _count_event_questions(db, event.id),
        }
    )


@router.get("/code/{event_code}", response_model=ApiResponse)
async def get_event_by_code(
    event_code: str,
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(Event).where(Event.event_code == event_code)
    )
    event = result.scalar_one_or_none()
    
    if not event:
        raise HTTPException(
            status_code=404,
            detail={"success": False, "message": "Event not found", "code": "EVENT_NOT_FOUND"}
        )
    
    return ApiResponse(
        success=True,
        data={
            "id": event.id,
            "title": event.title,
            "description": event.description,
            "eventCode": event.event_code,
            "createdAt": event.created_at.isoformat() if event.created_at else None,
            "attendeesCount": await _count_event_attendees(db, event.id),
            "questionsCount": await _count_event_questions(db, event.id),
        }
    )


@router.get("", response_model=dict)
async def list_events(db: AsyncSession = Depends(get_db)):
    """Return all events in the database."""
    try:
        result = await db.execute(select(Event))
        events = result.scalars().all()
    except Exception as exc:
        raise HTTPException(status_code=500, detail="Database error") from exc

    attendee_counts = await _event_counts(db, EventAttendee.event_id)
    question_counts = await _event_counts(db, Question.event_id)

    out: List[Dict[str, Any]] = []
    for ev in events:
        # serialize columns to a simple dict (convert datetimes to iso strings when possible)
        row = {col.name: getattr(ev, col.name) for col in ev.__table__.columns}
        for k, v in list(row.items()):
            if hasattr(v, "isoformat"):
                try:
                    row[k] = v.isoformat()
                except Exception:
                    pass
        row["attendeesCount"] = attendee_counts.get(ev.id, 0)
        row["questionsCount"] = question_counts.get(ev.id, 0)
        out.append(row)

    return {"success": True, "data": out}


async def _event_counts(db: AsyncSession, column):
    result = await db.execute(
        select(column, func.count())
        .group_by(column)
    )
    return {event_id: count for event_id, count in result.all()}


async def _count_event_attendees(db: AsyncSession, event_id: str) -> int:
    result = await db.execute(
        select(func.count()).select_from(EventAttendee).where(EventAttendee.event_id == event_id)
    )
    return int(result.scalar() or 0)


async def _count_event_questions(db: AsyncSession, event_id: str) -> int:
    result = await db.execute(
        select(func.count()).select_from(Question).where(Question.event_id == event_id)
    )
    return int(result.scalar() or 0)
