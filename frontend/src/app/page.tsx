import Transcriber from "@/components/Transcriber";
import SessionsList from "@/components/SessionsList";

export default function Home() {
  return (
    <main className="min-h-screen px-4 py-10 md:py-14">
      <div className="mx-auto w-full max-w-5xl space-y-8">
        <header className="rounded-2xl border border-slate-200/80 bg-white/70 px-6 py-7 shadow-sm backdrop-blur-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
            Real-time Speech to Text
          </p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900 md:text-3xl">
            Transcription Dashboard
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Stream microphone audio, get live transcript updates, and review saved sessions.
          </p>
        </header>

        <Transcriber />
        <SessionsList />
      </div>
    </main>
  );
}
