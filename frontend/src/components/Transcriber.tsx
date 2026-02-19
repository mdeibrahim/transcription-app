"use client";

import { useTranscription } from "@/hooks/useTranscription";
import { Mic, MicOff, RotateCcw, Loader2 } from "lucide-react";

export default function Transcriber() {
  const { status, result, error, startRecording, stopRecording, reset } =
    useTranscription();

  const isRecording = status === "recording";
  const isProcessing = status === "processing" || status === "connecting";
  const isDone = status === "done";

  return (
    <section className="w-full rounded-2xl border border-slate-200/90 bg-white/80 p-6 shadow-sm backdrop-blur-sm md:p-8">
      <h2 className="text-xl font-semibold text-slate-900 md:text-2xl">
        Live Transcription
      </h2>
      <p className="mt-1 text-sm text-slate-600">
        CPU-only, Faster-Whisper (tiny), low-latency stream.
      </p>

      {/* Live transcript area */}
      <div className="relative mt-6 min-h-[180px] overflow-auto rounded-xl border border-slate-200 bg-slate-50 p-5 font-mono text-sm leading-relaxed text-slate-700">
        {isRecording && !result.partialText && (
          <span className="animate-pulse italic text-slate-400">
            Listening... speak now
          </span>
        )}
        {result.partialText && <span>{result.partialText}</span>}
        {!isRecording && !result.partialText && status === "idle" && (
          <span className="italic text-slate-400">
            Your transcript will appear here...
          </span>
        )}
        {isRecording && (
          <span className="ml-1 inline-block h-4 w-2 animate-pulse rounded-sm bg-emerald-500" />
        )}
      </div>

      {/* Stats (shown after done) */}
      {isDone && (
        <div className="mb-6 mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-blue-100 bg-blue-50 px-4 py-3 text-center">
            <p className="text-2xl font-bold text-blue-700">{result.wordCount}</p>
            <p className="text-xs uppercase tracking-wide text-blue-500">words</p>
          </div>
          <div className="rounded-lg border border-emerald-100 bg-emerald-50 px-4 py-3 text-center">
            <p className="text-2xl font-bold text-emerald-700">{result.duration}s</p>
            <p className="text-xs uppercase tracking-wide text-emerald-500">duration</p>
          </div>
          {result.sessionId && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-5 py-3 text-center">
              <p className="mx-auto max-w-[140px] truncate text-xs font-mono text-slate-700">
                {result.sessionId.slice(0, 8)}…
              </p>
              <p className="text-xs uppercase tracking-wide text-slate-500">session</p>
            </div>
          )}
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        {status === "idle" && (
          <button
            onClick={startRecording}
            className="flex items-center gap-2 rounded-full bg-slate-900 px-6 py-3 font-semibold text-white shadow-sm transition hover:bg-slate-800 active:scale-95"
          >
            <Mic size={18} />
            Start Recording
          </button>
        )}

        {isRecording && (
          <button
            onClick={stopRecording}
            className="flex animate-pulse items-center gap-2 rounded-full bg-rose-600 px-6 py-3 font-semibold text-white shadow-sm transition hover:bg-rose-700 active:scale-95"
          >
            <MicOff size={18} />
            Stop Recording
          </button>
        )}

        {isProcessing && (
          <button
            disabled
            className="flex cursor-not-allowed items-center gap-2 rounded-full bg-slate-200 px-6 py-3 font-semibold text-slate-500"
          >
            <Loader2 size={18} className="animate-spin" />
            Processing…
          </button>
        )}

        {(isDone || status === "error") && (
          <button
            onClick={reset}
            className="flex items-center gap-2 rounded-full bg-blue-600 px-6 py-3 font-semibold text-white shadow-sm transition hover:bg-blue-700 active:scale-95"
          >
            <RotateCcw size={18} />
            New Recording
          </button>
        )}
      </div>
    </section>
  );
}
