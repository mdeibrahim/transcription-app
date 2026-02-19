import uuid
import time
import json
import logging
from datetime import datetime, timezone
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Depends
from sqlalchemy.orm import Session
from app.db.database import get_db
from app.schemas.session import SessionCreate, SessionUpdate
from app.services import session_service
from app.services.transcription import transcribe_audio_chunk, count_words

router = APIRouter()
logger = logging.getLogger(__name__)

# Buffer size: accumulate ~1 second of 16kHz 16-bit mono audio = 32000 bytes
CHUNK_BUFFER_SIZE = 32000


@router.websocket("/ws/transcribe")
async def transcribe_ws(websocket: WebSocket, db: Session = Depends(get_db)):
    await websocket.accept()

    session_id = str(uuid.uuid4())
    start_time = time.time()
    audio_buffer = bytearray()
    partial_texts = []

    # Persist session start
    session_service.create_session(db, SessionCreate(session_id=session_id))

    # Send session ID to client
    await websocket.send_text(json.dumps({"type": "session_start", "session_id": session_id}))

    try:
        while True:
            message = await websocket.receive()

            # Handle binary audio data
            if "bytes" in message and message["bytes"]:
                audio_buffer.extend(message["bytes"])

                # Process when buffer is large enough (~1 second)
                if len(audio_buffer) >= CHUNK_BUFFER_SIZE:
                    chunk = bytes(audio_buffer)
                    audio_buffer.clear()

                    text, success = transcribe_audio_chunk(chunk)
                    if success and text:
                        partial_texts.append(text)
                        combined = " ".join(partial_texts)
                        await websocket.send_text(json.dumps({
                            "type": "partial",
                            "text": combined,
                            "session_id": session_id,
                        }))

            # Handle text control messages
            elif "text" in message and message["text"]:
                data = json.loads(message["text"])

                if data.get("action") == "stop":
                    # Process remaining buffer
                    if audio_buffer:
                        text, success = transcribe_audio_chunk(bytes(audio_buffer))
                        if success and text:
                            partial_texts.append(text)

                    final_text = " ".join(partial_texts).strip()
                    duration = round(time.time() - start_time, 2)
                    words = count_words(final_text)

                    # Persist final result
                    session_service.update_session(db, session_id, SessionUpdate(
                        final_transcript=final_text,
                        word_count=words,
                        duration_seconds=duration,
                        status="completed",
                        ended_at=datetime.now(timezone.utc),
                    ))

                    await websocket.send_text(json.dumps({
                        "type": "final",
                        "text": final_text,
                        "word_count": words,
                        "duration": duration,
                        "session_id": session_id,
                    }))
                    break

    except WebSocketDisconnect:
        logger.info(f"WebSocket disconnected: {session_id}")
        # Save whatever we have
        if partial_texts:
            final_text = " ".join(partial_texts).strip()
            duration = round(time.time() - start_time, 2)
            session_service.update_session(db, session_id, SessionUpdate(
                final_transcript=final_text,
                word_count=count_words(final_text),
                duration_seconds=duration,
                status="completed",
                ended_at=datetime.now(timezone.utc),
            ))
    except Exception as e:
        logger.error(f"WebSocket error: {e}")
        await websocket.send_text(json.dumps({"type": "error", "text": str(e)}))
