"""One short local question from stdin. Model downloads are disabled at runtime."""
import sys

import numpy as np
from faster_whisper import WhisperModel

samples = np.frombuffer(sys.stdin.buffer.read(384000), dtype="<i2").astype(np.float32) / 32768
if samples.size < 2400 or np.max(np.abs(samples)) < 0.003:
    sys.exit(0)

model = WhisperModel("small", device="cpu", compute_type="int8", cpu_threads=5, local_files_only=True)
parts, info = model.transcribe(samples, beam_size=2, temperature=0, max_new_tokens=80,
                               vad_filter=True, condition_on_previous_text=False)
if info.language not in ("hi", "en") or info.language_probability < 0.5:
    parts, _ = model.transcribe(samples, language=sys.argv[1], beam_size=2, temperature=0,
                                max_new_tokens=80, vad_filter=True, condition_on_previous_text=False)
print(" ".join(p.text.strip() for p in parts if p.no_speech_prob < 0.65 and p.avg_logprob > -1.2))
