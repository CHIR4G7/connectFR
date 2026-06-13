from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.models.models import Answer, Event, EventAttendee, Question
from app.services.speaker_assistant import speaker_assistant

router = APIRouter(prefix="/questions", tags=["Questions"])


@router.post("", response_model=dict)
async def create_question(
    event_id: str,
    question_text: str,
    attendee_id: str = None,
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

    if attendee_id:
        attendee_result = await db.execute(
            select(EventAttendee).where(EventAttendee.id == attendee_id)
        )
        attendee = attendee_result.scalar_one_or_none()
        if not attendee or attendee.event_id != event_id:
            raise HTTPException(
                status_code=400,
                detail={"success": False, "message": "Attendee does not belong to this event", "code": "INVALID_INPUT"}
            )
    
    question = Question(
        event_id=event_id,
        event_attendee_id=attendee_id,
        question_text=question_text
    )
    
    db.add(question)
    await db.commit()
    await db.refresh(question)
    
    return {
        "success": True,
        "data": {"questionId": question.id}
    }


@router.get("/{question_id}", response_model=dict)
async def get_question(
    question_id: str,
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(Question)
        .options(selectinload(Question.answer))
        .where(Question.id == question_id)
    )
    question = result.scalar_one_or_none()
    
    if not question:
        raise HTTPException(
            status_code=404,
            detail={"success": False, "message": "Question not found", "code": "QUESTION_NOT_FOUND"}
        )
    
    data = {
        "id": question.id,
        "eventId": question.event_id,
        "attendeeId": question.event_attendee_id,
        "questionText": question.question_text,
        "topic": question.topic,
        "createdAt": question.created_at.isoformat() if question.created_at else None,
        "answer": None
    }
    
    if question.answer:
        data["answer"] = {
            "answerText": question.answer.answer_text,
            "confidence": question.answer.confidence,
            "sources": question.answer.sources,
            "status": question.answer.status
        }
    
    return {"success": True, "data": data}


@router.get("/event/{event_id}", response_model=dict)
async def get_event_questions(
    event_id: str,
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(Question)
        .options(selectinload(Question.answer))
        .where(Question.event_id == event_id)
        .order_by(Question.created_at.desc())
    )
    questions = result.scalars().all()
    
    return {
        "success": True,
        "data": [
            {
                "id": q.id,
                "questionText": q.question_text,
                "topic": q.topic,
                "createdAt": q.created_at.isoformat() if q.created_at else None,
                "hasAnswer": q.answer is not None
            }
            for q in questions
        ]
    }


@router.post("/{question_id}/answer", response_model=dict)
async def generate_answer(
    question_id: str,
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(Question).where(Question.id == question_id)
    )
    question = result.scalar_one_or_none()
    
    if not question:
        raise HTTPException(
            status_code=404,
            detail={"success": False, "message": "Question not found", "code": "QUESTION_NOT_FOUND"}
        )
    
    if question.answer:
        return {
            "success": True,
            "data": {
                "answerText": question.answer.answer_text,
                "confidence": question.answer.confidence,
                "sources": question.answer.sources
            }
        }
    
    # Generate answer using Speaker Assistant (RAG)
    answer_data = speaker_assistant.answer_question(
        question=question.question_text,
        event_id=question.event_id
    )
    
    answer = Answer(
        question_id=question_id,
        answer_text=answer_data["answer"],
        confidence=answer_data["confidence"],
        sources=answer_data["sources"],
        answer_type="AI",
        status="PENDING"
    )
    
    db.add(answer)
    await db.commit()
    await db.refresh(answer)
    
    return {
        "success": True,
        "data": {
            "answerText": answer_data["answer"],
            "confidence": answer_data["confidence"],
            "sources": answer_data["sources"]
        }
    }
