const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export interface Session {
  id: number;
  session_id: string;
  started_at: string;
  ended_at: string | null;
  final_transcript: string | null;
  word_count: number;
  duration_seconds: number;
  audio_language: string;
  status: string;
}

export async function fetchSessions(): Promise<Session[]> {
  const res = await fetch(`${API_URL}/sessions/`);
  if (!res.ok) throw new Error("Failed to fetch sessions");
  return res.json();
}

export async function fetchSession(id: string): Promise<Session> {
  const res = await fetch(`${API_URL}/sessions/${id}`);
  if (!res.ok) throw new Error("Session not found");
  return res.json();
}
