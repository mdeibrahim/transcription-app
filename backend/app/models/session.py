from sqlalchemy import Column, Integer, String, Float, DateTime, Text
from sqlalchemy.sql import func
from app.db.database import Base


class TranscriptionSession(Base):
    __tablename__ = "transcription_sessions"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(String(36), unique=True, index=True, nullable=False)
    started_at = Column(DateTime(timezone=True), server_default=func.now())
    ended_at = Column(DateTime(timezone=True), nullable=True)
    final_transcript = Column(Text, nullable=True)
    word_count = Column(Integer, default=0)
    duration_seconds = Column(Float, default=0.0)
    audio_language = Column(String(10), default="en")
    status = Column(String(20), default="in_progress")  # in_progress, completed
