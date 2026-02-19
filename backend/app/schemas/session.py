from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class SessionBase(BaseModel):
    session_id: str
    audio_language: Optional[str] = "en"


class SessionCreate(SessionBase):
    pass


class SessionUpdate(BaseModel):
    final_transcript: Optional[str] = None
    word_count: Optional[int] = None
    duration_seconds: Optional[float] = None
    status: Optional[str] = None
    ended_at: Optional[datetime] = None


class SessionResponse(BaseModel):
    id: int
    session_id: str
    started_at: datetime
    ended_at: Optional[datetime]
    final_transcript: Optional[str]
    word_count: int
    duration_seconds: float
    audio_language: str
    status: str

    class Config:
        from_attributes = True


class TranscriptionMessage(BaseModel):
    type: str  # "partial" | "final" | "error"
    text: str
    word_count: Optional[int] = None
    duration: Optional[float] = None
    session_id: Optional[str] = None
