"use client";

import { useEffect, useState } from "react";
import { fetchSessions, Session } from "@/lib/api";
import { Clock, FileText, RefreshCw } from "lucide-react";

export default function SessionsList() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<Session | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const data = await fetchSessions();
      setSessions(data);
    } catch {
      setError("Could not load sessions");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center py-8 text-slate-400">
        <RefreshCw className="animate-spin" size={20} />
      </div>
    );
  }

  if (error) {
    return <p className="text-center text-sm text-rose-600">{error}</p>;
  }

  if (sessions.length === 0) {
    return (
      <p className="py-4 text-center text-sm text-slate-500">
        No sessions yet. Record something!
      </p>
    );
  }

  return (
    <section className="w-full rounded-2xl border border-slate-200/90 bg-white/80 p-6 shadow-sm backdrop-blur-sm md:p-8">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-semibold text-slate-900">Past Sessions</h2>
        <button
          onClick={load}
          className="rounded-full border border-slate-200 p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700"
          title="Refresh"
        >
          <RefreshCw size={16} />
        </button>
      </div>

      <div className="space-y-3">
        {sessions.map((s) => (
          <div
            key={s.id}
            className="cursor-pointer rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-all hover:border-blue-300 hover:shadow"
            onClick={() => setSelected(selected?.id === s.id ? null : s)}
          >
            <div className="flex justify-between items-start">
              <div className="flex items-center gap-2">
                <FileText size={16} className="shrink-0 text-blue-500" />
                <span className="font-mono text-xs text-slate-500">
                  {s.session_id.slice(0, 8)}…
                </span>
                <span
                  className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                    s.status === "completed"
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-amber-100 text-amber-700"
                  }`}
                >
                  {s.status}
                </span>
              </div>
              <div className="flex items-center gap-1 text-xs text-slate-500">
                <Clock size={12} />
                {new Date(s.started_at).toLocaleString()}
              </div>
            </div>

            <div className="mt-2 flex flex-wrap gap-4 text-sm text-slate-600">
              <span>📝 {s.word_count} words</span>
              <span>⏱ {s.duration_seconds}s</span>
              <span>🌐 {s.audio_language}</span>
            </div>

            {selected?.id === s.id && (
              <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-sm text-slate-700">
                {s.final_transcript || (
                  <span className="italic text-slate-400">No transcript</span>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
