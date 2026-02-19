"use client";

import { useRef, useState, useCallback } from "react";

export type TranscriptionStatus =
  | "idle"
  | "connecting"
  | "recording"
  | "processing"
  | "done"
  | "error";

export interface TranscriptionResult {
  sessionId: string;
  partialText: string;
  finalText: string;
  wordCount: number;
  duration: number;
}

const WS_URL =
  process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:8000";

export function useTranscription() {
  const [status, setStatus] = useState<TranscriptionStatus>("idle");
  const [result, setResult] = useState<TranscriptionResult>({
    sessionId: "",
    partialText: "",
    finalText: "",
    wordCount: 0,
    duration: 0,
  });
  const [error, setError] = useState<string>("");

  const wsRef = useRef<WebSocket | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);

  const startRecording = useCallback(async () => {
    try {
      setStatus("connecting");
      setError("");
      setResult({ sessionId: "", partialText: "", finalText: "", wordCount: 0, duration: 0 });

      // Get microphone access
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      // Connect WebSocket
      const ws = new WebSocket(`${WS_URL}/ws/transcribe`);
      wsRef.current = ws;

      ws.onopen = () => {
        setStatus("recording");

        // Set up audio context to send raw PCM to WebSocket
        const audioContext = new AudioContext({ sampleRate: 16000 });
        audioContextRef.current = audioContext;

        const source = audioContext.createMediaStreamSource(stream);
        const processor = audioContext.createScriptProcessor(4096, 1, 1);
        processorRef.current = processor;

        processor.onaudioprocess = (e) => {
          if (ws.readyState !== WebSocket.OPEN) return;
          const float32 = e.inputBuffer.getChannelData(0);
          // Convert float32 → int16 PCM
          const int16 = new Int16Array(float32.length);
          for (let i = 0; i < float32.length; i++) {
            const s = Math.max(-1, Math.min(1, float32[i]));
            int16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
          }
          ws.send(int16.buffer);
        };

        source.connect(processor);
        processor.connect(audioContext.destination);
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);

          if (msg.type === "session_start") {
            setResult((prev) => ({ ...prev, sessionId: msg.session_id }));
          } else if (msg.type === "partial") {
            setResult((prev) => ({ ...prev, partialText: msg.text }));
          } else if (msg.type === "final") {
            setResult((prev) => ({
              ...prev,
              finalText: msg.text,
              wordCount: msg.word_count,
              duration: msg.duration,
              partialText: msg.text,
            }));
            setStatus("done");
            cleanup();
          } else if (msg.type === "error") {
            setError(msg.text);
            setStatus("error");
            cleanup();
          }
        } catch {
          // ignore parse errors
        }
      };

      ws.onerror = () => {
        setError("WebSocket connection error. Is the backend running?");
        setStatus("error");
        cleanup();
      };

      ws.onclose = () => {
        if (status === "recording") {
          setStatus("idle");
        }
      };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Unknown error";
      setError(`Failed to start: ${msg}`);
      setStatus("error");
    }
  }, []);

  const stopRecording = useCallback(() => {
    setStatus("processing");
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ action: "stop" }));
    }
    cleanup();
  }, []);

  const cleanup = useCallback(() => {
    processorRef.current?.disconnect();
    processorRef.current = null;
    audioContextRef.current?.close();
    audioContextRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  const reset = useCallback(() => {
    cleanup();
    wsRef.current?.close();
    wsRef.current = null;
    setStatus("idle");
    setError("");
    setResult({ sessionId: "", partialText: "", finalText: "", wordCount: 0, duration: 0 });
  }, [cleanup]);

  return { status, result, error, startRecording, stopRecording, reset };
}
