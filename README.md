# 🎙️ Real-Time Microphone Transcription Web Application

A fully functional, real-time speech-to-text application where audio captured from the browser is streamed to a FastAPI backend for CPU-only transcription using **Faster-Whisper (tiny model)**.

---

## 📁 Project Structure

```
transcription-app/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   ├── sessions.py       # REST endpoints: GET /sessions, GET /sessions/{id}
│   │   │   └── websocket.py      # WebSocket: /ws/transcribe
│   │   ├── db/
│   │   │   └── database.py       # SQLAlchemy engine + session factory
│   │   ├── models/
│   │   │   └── session.py        # ORM model: TranscriptionSession
│   │   ├── schemas/
│   │   │   └── session.py        # Pydantic schemas
│   │   ├── services/
│   │   │   ├── transcription.py  # Faster-Whisper inference logic
│   │   │   └── session_service.py # CRUD operations
│   │   └── main.py               # FastAPI app entry point
│   ├── tests/
│   │   └── test_api.py           # Automated tests (pytest)
│   ├── schema.sql                # Raw SQL schema (SQLite + PostgreSQL)
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx          # Main page
│   │   │   └── globals.css
│   │   ├── components/
│   │   │   ├── Transcriber.tsx   # Recording UI + live transcript display
│   │   │   └── SessionsList.tsx  # Past sessions browser
│   │   ├── hooks/
│   │   │   └── useTranscription.ts  # WebSocket + AudioContext hook
│   │   └── lib/
│   │       └── api.ts            # REST API helpers
│   ├── package.json
│   ├── next.config.mjs
│   ├── tailwind.config.js
│   └── Dockerfile
├── docker-compose.yml
└── README.md
```

---

## 🚀 Quick Start (Docker — Recommended)

### Prerequisites
- Docker & Docker Compose installed

### 1. Clone / unzip the project
```bash
git clone <repo-url>
cd transcription-app
```

### 2. Start all services
```bash
docker compose up --build
```

> ⚠️ **First run**: The backend will automatically download the Faster-Whisper `tiny` model (~75MB) during the Docker build. Subsequent builds use the cache.

### 3. Open the app
- **Frontend**: http://localhost:3000
- **Backend API docs**: http://localhost:8000/docs

---

## 🛠️ Manual Installation (Without Docker)

### Backend

```bash
cd backend

# Create virtualenv
python -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Start server
uvicorn app.main:app --app-dir backend --reload --port 8000

# If you're already inside backend/, you can also run:
# uvicorn app.main:app --reload --port 8000
```

### Frontend

```bash
cd frontend

# Install dependencies
npm install

# Start dev server
npm run dev
```

---

## 📡 API Reference

### REST Endpoints

#### `GET /sessions/`
Retrieve all saved transcription sessions (most recent first).

**cURL:**
```bash
curl http://localhost:8000/sessions/
```

**Response:**
```json
[
  {
    "id": 1,
    "session_id": "a1b2c3d4-...",
    "started_at": "2024-01-15T10:30:00Z",
    "ended_at": "2024-01-15T10:30:45Z",
    "final_transcript": "Hello this is a test transcription",
    "word_count": 7,
    "duration_seconds": 4.2,
    "audio_language": "en",
    "status": "completed"
  }
]
```

---

#### `GET /sessions/{id}`
Retrieve a specific session by its UUID `session_id` or integer `id`.

**cURL (by UUID):**
```bash
curl http://localhost:8000/sessions/a1b2c3d4-e5f6-7890-abcd-ef1234567890
```

**cURL (by integer ID):**
```bash
curl http://localhost:8000/sessions/1
```

**Response:** Same as single object from list above.

**Error (404):**
```json
{ "detail": "Session not found" }
```

---

#### `GET /health`
Health check.

```bash
curl http://localhost:8000/health
# → {"status": "ok"}
```

---

### WebSocket Endpoint

#### `WS /ws/transcribe`
Real-time audio streaming and transcription.

**Protocol:**

1. **Connect** to `ws://localhost:8000/ws/transcribe`
2. **Receive** session start confirmation:
   ```json
   { "type": "session_start", "session_id": "uuid-here" }
   ```
3. **Send** raw PCM audio binary frames (16kHz, 16-bit mono Int16Array)
4. **Receive** partial transcriptions during recording:
   ```json
   { "type": "partial", "text": "Hello this is...", "session_id": "uuid" }
   ```
5. **Send** stop signal:
   ```json
   { "action": "stop" }
   ```
6. **Receive** final result:
   ```json
   {
     "type": "final",
     "text": "Hello this is a complete sentence",
     "word_count": 6,
     "duration": 3.8,
     "session_id": "uuid"
   }
   ```

---

## 🗄️ Database Schema

The application uses a single table: `transcription_sessions`.

```sql
CREATE TABLE transcription_sessions (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id       VARCHAR(36) NOT NULL UNIQUE,  -- UUID
    started_at       DATETIME DEFAULT CURRENT_TIMESTAMP,
    ended_at         DATETIME,                      -- NULL while recording
    final_transcript TEXT,                          -- Full transcript text
    word_count       INTEGER DEFAULT 0,
    duration_seconds REAL DEFAULT 0.0,              -- Total recording duration
    audio_language   VARCHAR(10) DEFAULT 'en',
    status           VARCHAR(20) DEFAULT 'in_progress'  -- or 'completed'
);
```

### Design Decisions:
- **SQLite default**: Zero-configuration for development and evaluation. Switch to PostgreSQL by setting `DATABASE_URL=postgresql://user:pass@host/db`.
- **session_id (UUID)**: A client-friendly identifier separate from the auto-increment PK. The frontend receives this UUID at connect-time before any transcript exists.
- **status field**: Allows distinguishing sessions interrupted by network drop (still `in_progress`) from properly completed ones.
- **Soft schema**: `final_transcript` is nullable — it's only populated on successful `stop` or disconnect-with-content.

---

## 🤖 AI Model

| Property | Value |
|---|---|
| Model | `faster-whisper` (tiny) |
| Backend | CTranslate2 (CPU-optimized) |
| Compute | CPU-only, `int8` quantization |
| Language | English (configurable) |
| Source | [github.com/SYSTRAN/faster-whisper](https://github.com/SYSTRAN/faster-whisper) |

The `tiny` model (~75MB) provides a good balance between speed and accuracy for CPU-only environments. VAD (Voice Activity Detection) filtering is enabled to skip silence.

---

## 🧪 Running Tests

```bash
cd backend
pytest tests/ -v
```

**Tests included:**
1. `test_health_check` — confirms `/health` returns 200
2. `test_list_sessions_empty` — confirms GET `/sessions/` returns a list
3. `test_get_nonexistent_session` — confirms 404 for unknown session IDs

---

## ⚠️ Known Limitations

- **CPU latency**: The `tiny` Whisper model on CPU takes ~1–3 seconds per audio chunk. A faster CPU or the use of `float16` on a GPU would significantly improve latency.
- **English-focused**: The model is initialized with `language="en"`. Multi-language support would require language detection or user selection.
- **SQLite concurrency**: SQLite handles low concurrency fine for a demo but is not suitable for production multi-user traffic. Swap `DATABASE_URL` for PostgreSQL.
- **No authentication**: Sessions are public. A production system would require user accounts and session ownership.
- **Audio format assumption**: The frontend sends raw 16kHz 16-bit PCM. Browser compatibility with `AudioContext` + `ScriptProcessorNode` is broad but `ScriptProcessorNode` is deprecated in favour of `AudioWorklet` (future improvement).

---

## 🔮 Suggested Future Improvements

- **AudioWorklet** instead of deprecated `ScriptProcessorNode`
- **Speaker diarization** using `pyannote.audio`
- **Multi-language auto-detection** with Whisper's built-in language detection
- **WebRTC** for lower-latency audio transport
- **PostgreSQL** + Alembic migrations for production
- **JWT authentication** for multi-user support
- **Export** transcripts as `.txt` or `.srt` subtitle files
- **Confidence scores** per word using Whisper's segment probabilities

---

## 📦 Environment Variables

| Variable | Default | Description |
|---|---|---|
| `DATABASE_URL` | `sqlite:///./transcription.db` | Database connection string |
| `NEXT_PUBLIC_API_URL` | `http://localhost:8000` | Backend REST URL |
| `NEXT_PUBLIC_WS_URL` | `ws://localhost:8000` | Backend WebSocket URL |

---

## 🐳 Docker Notes

- The Whisper model is downloaded **during the Docker build** step, so the container starts immediately without a cold-start delay.
- The model is cached in a Docker volume (`whisper_cache`) to avoid re-downloading on container restarts.
- For production, consider a multi-stage build to reduce image size.
