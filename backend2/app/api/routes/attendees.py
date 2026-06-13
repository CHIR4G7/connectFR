from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.models.models import Event, EventAttendee, User, UserProfile
from app.services.profile_generator import profile_generator

router = APIRouter(prefix="/attendees", tags=["Attendees"])


SAMPLE_ATTENDEE_TEMPLATES = [
    {
        "name": "Aarav Mehta",
        "role": "Student",
        "interests": "Healthcare AI, AI Agents, medical imaging, diagnostics",
    },
    {
        "name": "Riya Kapoor",
        "role": "Founder",
        "interests": "Digital health, healthcare startups, patient engagement, AI copilots",
    },
    {
        "name": "Kabir Shah",
        "role": "Developer",
        "interests": "LLMs, RAG systems, clinical workflows, healthcare automation",
    },
    {
        "name": "Ananya Iyer",
        "role": "Researcher",
        "interests": "Drug discovery, bioinformatics, machine learning, healthcare data",
    },
    {
        "name": "Dev Malhotra",
        "role": "Doctor",
        "interests": "Medical imaging, MRI analysis, cancer diagnosis, radiology AI",
    },
    {
        "name": "Sneha Verma",
        "role": "Product Manager",
        "interests": "Hospital operations, workflow automation, scheduling, AI assistants",
    },
    {
        "name": "Arjun Nair",
        "role": "Investor",
        "interests": "Healthcare startups, AI platforms, medical devices, growth trends",
    },
    {
        "name": "Neha Singh",
        "role": "Researcher",
        "interests": "Public health, epidemiology, predictive analytics, population health",
    },
    {
        "name": "Rahul Jain",
        "role": "Engineer",
        "interests": "Speech to text, event platforms, recommendation systems, semantic search",
    },
    {
        "name": "Priya Desai",
        "role": "Student",
        "interests": "AI agents, healthcare education, clinical decision support, startups",
    },
]


async def _get_event_by_code(db: AsyncSession, event_code: str) -> Event | None:
    result = await db.execute(
        select(Event).where(Event.event_code == event_code)
    )
    return result.scalar_one_or_none()


async def _create_user_with_profile(
    db: AsyncSession,
    name: str,
    email: str,
    role: str | None,
    interests: str | None,
    is_sample: bool = False,
):
    user = User(
        name=name,
        email=email,
        role=role,
        raw_interests=interests,
        is_sample="true" if is_sample else "false",
    )

    db.add(user)
    await db.flush()

    profile_data = profile_generator.generate_profile(
        raw_interests=user.raw_interests or "",
        attendee_role=user.role,
    )
    profile = UserProfile(
        user_id=user.id,
        role=profile_data.get("role") or user.role,
        interests=profile_data.get("interests", []),
        summary=profile_data.get("summary"),
    )
    db.add(profile)
    await db.flush()
    await db.refresh(user)
    await db.refresh(profile)

    return user, profile


async def _create_event_attendance(
    db: AsyncSession,
    event: Event,
    user: User,
):
    event_attendee = EventAttendee(
        event_id=event.id,
        user_id=user.id,
    )
    db.add(event_attendee)
    await db.flush()
    await db.refresh(event_attendee)
    return event_attendee


@router.post("", response_model=dict)
async def create_attendee(
    event_code: str,
    name: str,
    email: str,
    role: str = None,
    interests: str = None,
    db: AsyncSession = Depends(get_db)
):
    event = await _get_event_by_code(db, event_code)
    
    if not event:
        raise HTTPException(
            status_code=404,
            detail={"success": False, "message": "Event not found", "code": "EVENT_NOT_FOUND"}
        )

    user, profile = await _create_user_with_profile(
        db=db,
        name=name,
        email=email,
        role=role,
        interests=interests,
    )
    event_attendee = await _create_event_attendance(db=db, event=event, user=user)
    await db.commit()
    
    return {
        "success": True,
        "data": {
            "attendeeId": event_attendee.id,
            "userId": user.id,
            "profile": {
                "role": profile.role,
                "interests": profile.interests,
                "summary": profile.summary
            }
        }
    }


@router.post("/sample", response_model=dict)
async def create_sample_attendees(
    event_code: str,
    count: int = 10,
    db: AsyncSession = Depends(get_db)
):
    event = await _get_event_by_code(db, event_code)

    if not event:
        raise HTTPException(
            status_code=404,
            detail={"success": False, "message": "Event not found", "code": "EVENT_NOT_FOUND"}
        )

    if count < 1 or count > 50:
        raise HTTPException(
            status_code=400,
            detail={"success": False, "message": "count must be between 1 and 50", "code": "INVALID_INPUT"}
        )

    created_attendees = []

    for index in range(count):
        template = SAMPLE_ATTENDEE_TEMPLATES[index % len(SAMPLE_ATTENDEE_TEMPLATES)]
        unique_suffix = str(uuid4())[:8]
        user, profile = await _create_user_with_profile(
            db=db,
            name=f"{template['name']} {index + 1}",
            email=f"sample-{event.id[:8]}-{unique_suffix}@eventiq.test",
            role=template["role"],
            interests=template["interests"],
            is_sample=True,
        )
        event_attendee = await _create_event_attendance(db=db, event=event, user=user)
        created_attendees.append(
            {
                "attendeeId": event_attendee.id,
                "userId": user.id,
                "name": user.name,
                "email": user.email,
                "role": user.role,
                "rawInterests": user.raw_interests,
                "profile": {
                    "role": profile.role,
                    "interests": profile.interests,
                    "summary": profile.summary,
                },
            }
        )

    await db.commit()

    return {
        "success": True,
        "data": {
            "eventId": event.id,
            "eventCode": event.event_code,
            "createdCount": len(created_attendees),
            "attendees": created_attendees,
        },
    }


@router.get("/by-user/{user_id}", response_model=dict)
async def get_attendee_by_user_id(
    user_id: str,
    event_id: str | None = None,
    db: AsyncSession = Depends(get_db)
):
    query = (
        select(EventAttendee)
        .options(selectinload(EventAttendee.user).selectinload(User.profile))
        .where(EventAttendee.user_id == user_id)
    )

    if event_id:
        query = query.where(EventAttendee.event_id == event_id)

    result = await db.execute(query.order_by(EventAttendee.joined_at.desc()))
    attendees = result.scalars().all()

    if not attendees:
        raise HTTPException(
            status_code=404,
            detail={"success": False, "message": "Attendee not found for this user", "code": "ATTENDEE_NOT_FOUND"}
        )

    if len(attendees) > 1 and not event_id:
        raise HTTPException(
            status_code=400,
            detail={
                "success": False,
                "message": "Multiple event attendees found for this user. Please provide event_id.",
                "code": "MULTIPLE_ATTENDEES_FOUND",
            }
        )

    attendee = attendees[0]
    user = attendee.user
    profile = user.profile if user else None

    return {
        "success": True,
        "data": {
            "attendeeId": attendee.id,
            "eventId": attendee.event_id,
            "userId": user.id if user else None,
            "name": user.name if user else None,
            "email": user.email if user else None,
            "role": user.role if user else None,
            "interests": user.raw_interests if user else None,
            "profile": {
                "role": profile.role,
                "interests": profile.interests,
                "summary": profile.summary,
            } if profile else None,
            "joinedAt": attendee.joined_at.isoformat() if attendee.joined_at else None,
        }
    }


@router.get("/{attendee_id}", response_model=dict)
async def get_attendee(
    attendee_id: str,
    db: AsyncSession = Depends(get_db)
):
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

    user = attendee.user
    
    return {
        "success": True,
        "data": {
            "id": attendee.id,
            "eventId": attendee.event_id,
            "userId": user.id,
            "name": user.name,
            "email": user.email,
            "role": user.role,
            "interests": user.raw_interests,
            "joinedAt": attendee.joined_at.isoformat() if attendee.joined_at else None
        }
    }


@router.get("/{attendee_id}/profile", response_model=dict)
async def get_profile(
    attendee_id: str,
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(EventAttendee)
        .options(selectinload(EventAttendee.user).selectinload(User.profile))
        .where(EventAttendee.id == attendee_id)
    )
    attendee = result.scalar_one_or_none()
    
    if not attendee or not attendee.user or not attendee.user.profile:
        raise HTTPException(
            status_code=404,
            detail={"success": False, "message": "Profile not found", "code": "PROFILE_NOT_FOUND"}
        )

    profile = attendee.user.profile
    
    return {
        "success": True,
        "data": {
            "role": profile.role,
            "interests": profile.interests,
            "summary": profile.summary
        }
    }


@router.post("/{attendee_id}/profile/generate", response_model=dict)
async def generate_profile(
    attendee_id: str,
    db: AsyncSession = Depends(get_db)
):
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

    user = attendee.user

    if user and user.profile:
        return {
            "success": True,
            "data": {
                "role": user.profile.role,
                "interests": user.profile.interests,
                "summary": user.profile.summary
            }
        }
    
    # Generate profile using AI
    profile_data = profile_generator.generate_profile(
        raw_interests=user.raw_interests or "",
        attendee_role=user.role
    )
    
    profile = UserProfile(
        user_id=user.id,
        role=profile_data.get("role") or user.role,
        interests=profile_data.get("interests", []),
        summary=profile_data.get("summary")
    )
    
    db.add(profile)
    await db.commit()
    await db.refresh(profile)
    
    return {
        "success": True,
        "data": {
            "role": profile.role,
            "interests": profile.interests,
            "summary": profile.summary
        }
    }
