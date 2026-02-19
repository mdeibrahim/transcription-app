from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app.db.database import get_db
from app.schemas.session import SessionResponse
from app.services import session_service

router = APIRouter()


@router.get("/", response_model=List[SessionResponse])
def list_sessions(skip: int = 0, limit: int = 50, db: Session = Depends(get_db)):
    """Retrieve all saved transcription sessions."""
    return session_service.get_all_sessions(db, skip=skip, limit=limit)


@router.get("/{session_id}", response_model=SessionResponse)
def get_session(session_id: str, db: Session = Depends(get_db)):
    """Retrieve transcript and metadata for a specific session."""
    # Try by UUID session_id first
    session = session_service.get_session_by_id(db, session_id)
    if not session:
        # Try by integer PK
        try:
            pk = int(session_id)
            session = session_service.get_session_by_pk(db, pk)
        except ValueError:
            pass
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    return session
