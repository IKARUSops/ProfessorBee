#!/usr/bin/env python3
"""Generate WAV audio from text with Kokoro TTS.

Usage:
  python kokoro-tts.py <input_text_file> <output_wav_file> <model_path> <voices_path> [voice]
"""

from __future__ import annotations

import sys
from pathlib import Path

from kokoro_tts import convert_text_to_audio


def main() -> int:
    if len(sys.argv) < 5:
        print(
            "Usage: python kokoro-tts.py <input_text_file> <output_wav_file> <model_path> <voices_path> [voice]",
            file=sys.stderr,
        )
        return 2

    input_file = Path(sys.argv[1])
    output_file = Path(sys.argv[2])
    model_path = Path(sys.argv[3])
    voices_path = Path(sys.argv[4])
    voice = sys.argv[5] if len(sys.argv) > 5 and sys.argv[5].strip() else "af_nova"

    text = input_file.read_text(encoding="utf-8").strip()
    if not text:
        print("ERROR: input text file is empty", file=sys.stderr)
        return 1

    try:
        convert_text_to_audio(
            input_file=str(input_file),
            output_file=str(output_file),
            voice=voice,
            model_path=str(model_path),
            voices_path=str(voices_path),
        )
        print("SUCCESS")
        return 0
    except Exception as exc:  # pragma: no cover - surfaced through route logs
        print(f"ERROR: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
