from sqlalchemy.orm import Session
from datetime import datetime, timezone
from app.models.session import TranscriptionSession
from app.schemas.session import SessionCreate, SessionUpdate
from typing import List, Optional


def create_session(db: Session, data: SessionCreate) -> TranscriptionSession:
    session = TranscriptionSession(
        session_id=data.session_id,
        audio_language=data.audio_language,
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    return session


def get_session_by_id(db: Session, session_id: str) -> Optional[TranscriptionSession]:
    return db.query(TranscriptionSession).filter(
        TranscriptionSession.session_id == session_id
    ).first()


def get_session_by_pk(db: Session, pk: int) -> Optional[TranscriptionSession]:
    return db.query(TranscriptionSession).filter(
        TranscriptionSession.id == pk
    ).first()


def get_all_sessions(db: Session, skip: int = 0, limit: int = 50) -> List[TranscriptionSession]:
    return db.query(TranscriptionSession).order_by(
        TranscriptionSession.started_at.desc()
    ).offset(skip).limit(limit).all()


def update_session(db: Session, session_id: str, data: SessionUpdate) -> Optional[TranscriptionSession]:
    session = get_session_by_id(db, session_id)
    if not session:
        return None
    for field, value in data.model_dump(exclude_none=True).items():
        setattr(session, field, value)
    db.commit()
    db.refresh(session)
    return session
