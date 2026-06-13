from pydantic import BaseModel, Field
from typing import Optional, List, Any, Dict
from datetime import datetime
from enum import Enum


class ContentType(str, Enum):
    TRANSCRIPT = "TRANSCRIPT"
    PPT = "PPT"
    SUMMARY = "SUMMARY"
    AUDIO = "AUDIO"


class JobStatus(str, Enum):
    PENDING = "PENDING"
    PROCESSING = "PROCESSING"
    COMPLETED = "COMPLETED"
    FAILED = "FAILED"


class MatchConfidence(str, Enum):
    EXCELLENT = "EXCELLENT"
    STRONG = "STRONG"
    RELEVANT = "RELEVANT"
    WEAK = "WEAK"


class QuestionStatus(str, Enum):
    OPEN = "OPEN"
    ANSWERED = "ANSWERED"
    ARCHIVED = "ARCHIVED"


class ApiResponse(BaseModel):
    success: bool = True
    data: Optional[Any] = None
    message: Optional[str] = None


class ErrorResponse(BaseModel):
    success: bool = False
    message: str
    code: str


class PaginationMeta(BaseModel):
    page: int
    pageSize: int
    total: int


class PaginatedResponse(BaseModel):
    success: bool = True
    data: List[Any]
    pagination: PaginationMeta


class EventCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = None


class EventCreateResponse(BaseModel):
    eventId: str
    eventCode: str


class EventResponse(BaseModel):
    id: str
    title: str
    description: Optional[str]
    eventCode: str
    qrCodeUrl: Optional[str]
    createdAt: str


class AttendeeCreate(BaseModel):
    eventCode: str = Field(..., min_length=1)
    name: str = Field(..., min_length=1, max_length=100)
    email: str = Field(..., pattern=r"^[\w\.-]+@[\w\.-]+\.\w+$")
    role: Optional[str] = Field(None, max_length=50)
    interests: str = Field(..., min_length=1)


class AttendeeCreateResponse(BaseModel):
    attendeeId: str


class AttendeeResponse(BaseModel):
    id: str
    name: str
    email: Optional[str]
    role: Optional[str]
    interests: Optional[str]
    joinedAt: str


class ProfileGenerateRequest(BaseModel):
    attendeeId: str


class ProfileResponse(BaseModel):
    role: Optional[str]
    interests: List[str]
    summary: Optional[str]


class QuestionCreate(BaseModel):
    eventId: str
    attendeeId: Optional[str] = None
    question: str = Field(..., min_length=1)


class QuestionCreateResponse(BaseModel):
    questionId: str


class AnswerGenerateRequest(BaseModel):
    questionId: str


class AnswerResponse(BaseModel):
    answer: str
    confidence: float
    sources: List[str]


class MatchGenerateRequest(BaseModel):
    eventId: str
    attendeeId: str


class MatchResponse(BaseModel):
    score: float
    confidence: MatchConfidence
    reason: Optional[str]


class IntroductionGenerateRequest(BaseModel):
    matchId: str


class IntroductionResponse(BaseModel):
    message: str


class InsightsGenerateRequest(BaseModel):
    eventId: str


class InsightsResponse(BaseModel):
    audienceBreakdown: Dict[str, Any]
    topTopics: List[str]
    topQuestions: List[str]
    engagementMetrics: Dict[str, Any]
    questionCategories: Dict[str, int]


class ProcessEventRequest(BaseModel):
    eventId: str


class ProcessProfilesRequest(BaseModel):
    eventId: str


class ProcessMatchesRequest(BaseModel):
    eventId: str


class ContentUploadRequest(BaseModel):
    eventId: str
    contentType: ContentType
    title: str
    filePath: Optional[str] = None
    contentText: Optional[str] = None
