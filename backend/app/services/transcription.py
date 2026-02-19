import io
import time
import logging
import numpy as np
from typing import Optional, Tuple

logger = logging.getLogger(__name__)

# Lazy-load model to avoid startup delay
_model = None


def get_model():
    global _model
    if _model is None:
        try:
            from faster_whisper import WhisperModel
            logger.info("Loading Faster-Whisper tiny model (CPU)...")
            _model = WhisperModel("tiny", device="cpu", compute_type="int8")
            logger.info("Model loaded successfully.")
        except Exception as e:
            logger.error(f"Failed to load Faster-Whisper model: {e}")
            raise
    return _model


def transcribe_audio_chunk(audio_bytes: bytes, sample_rate: int = 16000) -> Tuple[str, bool]:
    """
    Transcribe raw PCM audio bytes.
    Returns (transcript_text, is_final).
    """
    try:
        model = get_model()

        # Convert raw PCM bytes to float32 numpy array
        audio_np = np.frombuffer(audio_bytes, dtype=np.int16).astype(np.float32) / 32768.0

        if len(audio_np) < sample_rate * 0.1:  # less than 100ms — skip
            return "", False

        segments, info = model.transcribe(
            audio_np,
            beam_size=1,
            language="en",
            vad_filter=True,
            vad_parameters={"min_silence_duration_ms": 300},
        )

        text = " ".join(seg.text.strip() for seg in segments)
        return text.strip(), True

    except Exception as e:
        logger.error(f"Transcription error: {e}")
        return "", False


def count_words(text: str) -> int:
    if not text:
        return 0
    return len(text.split())
