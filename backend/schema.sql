-- Schema for transcription_sessions table
-- Run this manually if not using SQLAlchemy auto-create

CREATE TABLE IF NOT EXISTS transcription_sessions (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id      VARCHAR(36) NOT NULL UNIQUE,
    started_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
    ended_at        DATETIME,
    final_transcript TEXT,
    word_count      INTEGER DEFAULT 0,
    duration_seconds REAL DEFAULT 0.0,
    audio_language  VARCHAR(10) DEFAULT 'en',
    status          VARCHAR(20) DEFAULT 'in_progress'
);

CREATE INDEX IF NOT EXISTS ix_transcription_sessions_session_id
    ON transcription_sessions(session_id);

-- PostgreSQL version (uncomment if using PostgreSQL):
-- CREATE TABLE IF NOT EXISTS transcription_sessions (
--     id              SERIAL PRIMARY KEY,
--     session_id      VARCHAR(36) NOT NULL UNIQUE,
--     started_at      TIMESTAMPTZ DEFAULT NOW(),
--     ended_at        TIMESTAMPTZ,
--     final_transcript TEXT,
--     word_count      INTEGER DEFAULT 0,
--     duration_seconds FLOAT DEFAULT 0.0,
--     audio_language  VARCHAR(10) DEFAULT 'en',
--     status          VARCHAR(20) DEFAULT 'in_progress'
-- );
