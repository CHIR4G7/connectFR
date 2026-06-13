from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.models.models import Event, EventAttendee, Introduction, Match, User
from app.services.matchmaking import matchmaking_engine
from app.services.introduction_generator import introduction_generator

router = APIRouter(prefix="/ai", tags=["AI"])


@router.post("/matches", response_model=dict)
async def generate_match(
    attendee_id: str,
    db: AsyncSession = Depends(get_db)
):
    """Generate match between attendee interests and event topics"""
    result = await db.execute(
        select(EventAttendee)
        .options(selectinload(EventAttendee.user).selectinload(User.profile))
        .where(EventAttendee.id == attendee_id)
    )
    attendee = result.scalar_one_or_none()
    
    if not attendee:
        raise HTTPException(
            status_code=404,
            detail={"success": False, "message": "Attendee not found", "code": "ATTENDEE_NOT_FOUND"}
        )
    
    if not attendee.user or not attendee.user.profile:
        raise HTTPException(
            status_code=400,
            detail={"success": False, "message": "Profile not generated", "code": "PROFILE_NOT_FOUND"}
        )
    
    # Use matchmaking engine to calculate match
    match_result = matchmaking_engine.calculate_match(
        attendee_interests=attendee.user.profile.interests,
        attendee_role=attendee.user.profile.role,
        event_topics=[],  # Will be extracted from vector DB
        event_id=attendee.event_id
    )
    
    match = Match(
        event_attendee_id=attendee_id,
        matched_topic=match_result["matched_topic"],
        score=match_result["score"],
        confidence=match_result["confidence"],
        reason=match_result["reason"]
    )
    
    db.add(match)
    await db.commit()
    await db.refresh(match)
    
    return {
        "success": True,
        "data": {
            "score": match_result["score"],
            "confidence": match_result["confidence"],
            "matchedTopic": match_result["matched_topic"],
            "reason": match_result["reason"]
        }
    }


@router.get("/matches/{attendee_id}", response_model=dict)
async def get_attendee_matches(
    attendee_id: str,
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(Match)
        .where(Match.event_attendee_id == attendee_id)
        .order_by(Match.score.desc())
    )
    matches = result.scalars().all()
    
    return {
        "success": True,
        "data": [
            {
                "id": m.id,
                "score": m.score,
                "confidence": m.confidence,
                "matchedTopic": m.matched_topic,
                "reason": m.reason
            }
            for m in matches
        ]
    }


@router.post("/introductions", response_model=dict)
async def generate_introduction(
    match_id: str,
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(Match)
        .options(selectinload(Match.event_attendee).selectinload(EventAttendee.user).selectinload(User.profile))
        .where(Match.id == match_id)
    )
    match = result.scalar_one_or_none()
    
    if not match:
        raise HTTPException(
            status_code=404,
            detail={"success": False, "message": "Match not found", "code": "MATCH_NOT_FOUND"}
        )
    
    result = await db.execute(
        select(Introduction).where(Introduction.match_id == match_id)
    )
    existing = result.scalar_one_or_none()
    
    if existing:
        return {"success": True, "data": {"message": existing.message}}
    
    attendee = match.event_attendee
    user = attendee.user
    profile = user.profile if user else None
    
    # Generate introduction using AI
    message = introduction_generator.generate_introduction(
        attendee_name=user.name if user else "Attendee",
        attendee_interests=profile.interests if profile else [],
        attendee_role=profile.role if profile else None,
        matched_topic=match.matched_topic,
        event_title=""
    )
    
    introduction = Introduction(
        match_id=match_id,
        message=message
    )
    
    db.add(introduction)
    await db.commit()
    await db.refresh(introduction)
    
    return {"success": True, "data": {"message": message}}


@router.get("/insights/{event_id}", response_model=dict)
async def get_event_insights(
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
    
    result = await db.execute(
        select(EventAttendee)
        .options(selectinload(EventAttendee.user).selectinload(User.profile))
        .where(EventAttendee.event_id == event_id)
    )
    attendees = result.scalars().all()
    
    roles = {}
    all_interests = []
    for attendee in attendees:
        user = attendee.user
        profile = user.profile if user else None
        role = (profile.role if profile and profile.role else user.role if user else None)
        if role:
            roles[role] = roles.get(role, 0) + 1
        if profile and profile.interests:
            all_interests.extend(profile.interests)
    
    interest_counts = {}
    for interest in all_interests:
        interest_counts[interest] = interest_counts.get(interest, 0) + 1
    
    top_interests = sorted(interest_counts.items(), key=lambda x: x[1], reverse=True)[:5]
    
    total = len(attendees)
    audience_breakdown = {role: int((count / total) * 100) if total > 0 else 0 for role, count in roles.items()}
    
    return {
        "success": True,
        "data": {
            "audienceBreakdown": audience_breakdown,
            "totalAttendees": total,
            "topTopics": [topic for topic, _ in top_interests],
            "engagementMetrics": {
                "totalAttendees": total,
                "rolesDistribution": roles
            }
        }
    }
