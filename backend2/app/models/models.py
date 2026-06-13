import uuid
import random
import string
from datetime import datetime
from sqlalchemy import Column, String, Text, DateTime, ForeignKey, Float, Integer, JSON
from sqlalchemy.orm import relationship
import enum

from app.core.database import Base


def generate_uuid():
    return str(uuid.uuid4())


def generate_event_code():
    chars = string.ascii_uppercase + string.digits
    chars = chars.replace('O', '').replace('0', '').replace('I', '').replace('1', '')
    return ''.join(random.choices(chars, k=6))


class JobStatus(str, enum.Enum):
    PENDING = "PENDING"
    PROCESSING = "PROCESSING"
    COMPLETED = "COMPLETED"
    FAILED = "FAILED"


class MatchConfidence(str, enum.Enum):
    EXCELLENT = "EXCELLENT"
    STRONG = "STRONG"
    RELEVANT = "RELEVANT"
    WEAK = "WEAK"


class Event(Base):
    __tablename__ = "events"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    title = Column(String(255), nullable=False)
    description = Column(Text)
    event_code = Column(String(20), unique=True, nullable=False, index=True)
    start_time = Column(DateTime)
    end_time = Column(DateTime)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    documents = relationship("EventDocument", back_populates="event", cascade="all, delete-orphan")
    attendees = relationship("EventAttendee", back_populates="event", cascade="all, delete-orphan")
    questions = relationship("Question", back_populates="event", cascade="all, delete-orphan")


class User(Base):
    __tablename__ = "users"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    name = Column(String(100), nullable=False)
    email = Column(String(255))
    role = Column(String(50))
    raw_interests = Column(Text)
    is_sample = Column(String(5), default="false")
    created_at = Column(DateTime, default=datetime.utcnow)

    profile = relationship("UserProfile", back_populates="user", uselist=False, cascade="all, delete-orphan")
    event_attendances = relationship("EventAttendee", back_populates="user", cascade="all, delete-orphan")


class UserProfile(Base):
    __tablename__ = "user_profiles"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, unique=True)
    role = Column(String(50))
    interests = Column(JSON, default=list)  # ["AI Agents", "Healthcare", "Startups"]
    summary = Column(Text)  # Brief summary
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user = relationship("User", back_populates="profile")


class EventAttendee(Base):
    __tablename__ = "event_attendees"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    event_id = Column(String(36), ForeignKey("events.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    joined_at = Column(DateTime, default=datetime.utcnow)

    event = relationship("Event", back_populates="attendees")
    user = relationship("User", back_populates="event_attendances")
    questions = relationship("Question", back_populates="event_attendee", cascade="all, delete-orphan")
    matches = relationship("Match", back_populates="event_attendee", cascade="all, delete-orphan")


class Question(Base):
    __tablename__ = "questions"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    event_id = Column(String(36), ForeignKey("events.id", ondelete="CASCADE"), nullable=False)
    event_attendee_id = Column(String(36), ForeignKey("event_attendees.id", ondelete="SET NULL"), nullable=True)
    question_text = Column(Text, nullable=False)
    topic = Column(String(255))  # Extracted topic
    created_at = Column(DateTime, default=datetime.utcnow)

    event = relationship("Event", back_populates="questions")
    event_attendee = relationship("EventAttendee", back_populates="questions")
    answer = relationship("Answer", back_populates="question", uselist=False, cascade="all, delete-orphan")


class Answer(Base):
    __tablename__ = "answers"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    question_id = Column(String(36), ForeignKey("questions.id", ondelete="CASCADE"), nullable=False, unique=True)
    answer_text = Column(Text)
    answer_type = Column(String(20), default="AI")  # AI, MANUAL
    confidence = Column(Float)
    sources = Column(JSON, default=list)  # Source topics used
    status = Column(String(20), default="PENDING")  # PENDING, APPROVED, REJECTED
    created_at = Column(DateTime, default=datetime.utcnow)
    approved_at = Column(DateTime)

    question = relationship("Question", back_populates="answer")


class EventDocument(Base):
    __tablename__ = "event_documents"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    event_id = Column(String(36), ForeignKey("events.id", ondelete="CASCADE"), nullable=False, index=True)
    speaker_id = Column(String(100), nullable=False, index=True)
    title = Column(String(255), nullable=False)
    file_name = Column(String(255), nullable=False)
    file_type = Column(String(20), nullable=False)
    file_path = Column(Text, nullable=False)
    vector_collection = Column(String(255), nullable=False)
    embedding_provider = Column(String(50), default="chroma")
    ingestion_status = Column(String(20), default="PENDING")
    chunk_count = Column(Integer, default=0)
    metadata_json = Column(JSON, default=dict)
    created_at = Column(DateTime, default=datetime.utcnow)
    processed_at = Column(DateTime)

    event = relationship("Event", back_populates="documents")


class Match(Base):
    __tablename__ = "matches"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    event_attendee_id = Column(String(36), ForeignKey("event_attendees.id", ondelete="CASCADE"), nullable=False)
    matched_topic = Column(String(255), nullable=False)
    score = Column(Float, nullable=False)
    confidence = Column(String(20), nullable=False)  # EXCELLENT, STRONG, RELEVANT, WEAK
    reason = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)

    event_attendee = relationship("EventAttendee", back_populates="matches", foreign_keys=[event_attendee_id])
    introduction = relationship("Introduction", back_populates="match", uselist=False, cascade="all, delete-orphan")


class Introduction(Base):
    __tablename__ = "introductions"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    match_id = Column(String(36), ForeignKey("matches.id", ondelete="CASCADE"), nullable=False, unique=True)
    message = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    match = relationship("Match", back_populates="introduction")


class ProcessingJob(Base):
    __tablename__ = "processing_jobs"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    event_id = Column(String(36), ForeignKey("events.id", ondelete="CASCADE"), nullable=False)
    job_type = Column(String(50), nullable=False)  # PROCESS_CONTENT, GENERATE_PROFILES, GENERATE_MATCHES, GENERATE_INSIGHTS
    status = Column(String(20), default="PENDING")
    result = Column(JSON, default=dict)
    error_message = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)
    completed_at = Column(DateTime)
