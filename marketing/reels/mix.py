#!/usr/bin/env python3
"""Mixes the reel's soundtrack: the narration lines, synthesised sound effects and (optionally) a music track.

    python3 marketing/reels/mix.py <voDir> <out.wav> [--music track.mp3]

<voDir> holds line1.mp3 … line9.mp3 (made with voiceover.py). Sound effects are generated here from sine waves and
noise, so they are free and need no licence. Music, if given, plays quietly under the voice and lifts for the ending.
Decoding uses macOS's afconvert. The result is 30 s, 44.1 kHz stereo; mux it onto the video with mux.swift.
"""
import subprocess
import sys
import tempfile
import wave
from pathlib import Path

import numpy as np

SR = 44100
DURATION = 30.0

# When each narration line starts (seconds), matched to the scenes in old-way-vs-easy-rent.html.
VO_AT = [0.1, 3.0, 5.0, 7.05, 9.6, 12.0, 16.2, 20.8, 25.3]

t_ = lambda d: np.arange(int(SR * d)) / SR


def env(n, attack=0.005, decay=None):
    """A quick attack and an exponential decay over n samples."""
    a = max(1, int(SR * attack))
    e = np.ones(n)
    e[:a] = np.linspace(0, 1, a)
    if decay:
        e[a:] *= np.exp(-np.arange(n - a) / (SR * decay))
    return e


def bell(freqs, d=0.9, decay=0.25):
    t = t_(d)
    return sum(np.sin(2 * np.pi * f * t) / (i + 1) for i, f in enumerate(freqs)) * env(len(t), 0.003, decay)


def noise(d):
    return np.random.default_rng(7).uniform(-1, 1, int(SR * d))


def lowpass(x, k):
    return np.convolve(x, np.ones(k) / k, mode='same')


SFX = {
    'buzz': lambda: (np.sign(np.sin(2 * np.pi * 150 * t_(0.28))) * 0.5 + np.sin(2 * np.pi * 75 * t_(0.28))) * env(int(SR * 0.28), 0.004, 0.09) * 0.45,
    'whoosh': lambda: lowpass(noise(0.6), 12) * np.sin(np.linspace(0, np.pi, int(SR * 0.6))) ** 2 * 1.6,
    'rise': lambda: lowpass(noise(0.8), 8) * np.linspace(0, 1, int(SR * 0.8)) ** 2 * 1.4,
    'chime': lambda: bell([1046.5, 1568, 2093], 1.2, 0.35) * 0.5,
    'tap': lambda: (lowpass(noise(0.04), 2) * env(int(SR * 0.04), 0.001, 0.008) + np.sin(2 * np.pi * 1800 * t_(0.04)) * env(int(SR * 0.04), 0.001, 0.01)) * 0.6,
    'kaching': lambda: np.concatenate([lowpass(noise(0.05), 3) * env(int(SR * 0.05), 0.001, 0.015) * 0.6,
                                       bell([2093, 2637, 3136], 1.0, 0.3) * 0.55]),
    'pop': lambda: np.sin(2 * np.pi * np.cumsum(np.linspace(500, 950, int(SR * 0.09))) / SR) * env(int(SR * 0.09), 0.002, 0.03) * 0.6,
    'off': lambda: np.sin(2 * np.pi * np.cumsum(np.linspace(110, 40, int(SR * 0.4))) / SR) * env(int(SR * 0.4), 0.003, 0.12) * 0.7,
    'on': lambda: np.sin(2 * np.pi * np.cumsum(np.linspace(50, 140, int(SR * 0.45))) / SR) * np.sin(np.linspace(0, np.pi, int(SR * 0.45))) * 0.4,
    'success': lambda: np.concatenate([bell([1046.5], 0.12, 0.08), bell([1318.5], 0.12, 0.08), bell([1568, 2093], 0.8, 0.3)]) * 0.5,
    'ding': lambda: bell([1568, 3136], 1.0, 0.3) * 0.45,
    'stamp': lambda: (np.sin(2 * np.pi * np.cumsum(np.linspace(180, 60, int(SR * 0.22))) / SR) * env(int(SR * 0.22), 0.002, 0.06)
                      + lowpass(noise(0.22), 4) * env(int(SR * 0.22), 0.001, 0.02) * 0.5) * 0.9,
}

# Sound effects on the timeline (the cue sheet in README.md).
CUES = [
    (0.3, 'pop'), (0.65, 'pop'), (1.0, 'pop'), (3.5, 'buzz'), (5.5, 'buzz'), (7.2, 'pop'), (7.5, 'buzz'), (7.7, 'pop'),
    (8.2, 'off'), (8.85, 'rise'), (9.3, 'chime'), (11.0, 'whoosh'), (12.2, 'tap'), (12.8, 'tap'), (13.4, 'tap'),
    (14.0, 'tap'), (14.3, 'whoosh'), (15.6, 'tap'), (16.8, 'stamp'), (17.6, 'stamp'), (17.75, 'success'),
    (21.4, 'tap'), (22.0, 'pop'), (23.2, 'pop'), (24.75, 'whoosh'), (28.2, 'ding'),
]


def decode(path: Path, tmp: Path, channels=1) -> np.ndarray:
    """Any audio file macOS can read, as float samples at 44.1 kHz."""
    out = tmp / (path.stem + '.wav')
    subprocess.run(['afconvert', '-f', 'WAVE', '-d', f'LEI16@{SR}', '-c', str(channels), str(path), str(out)], check=True)
    with wave.open(str(out)) as w:
        data = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64) / 32768
    return data.reshape(-1, channels) if channels > 1 else data


def place(track: np.ndarray, clip: np.ndarray, at: float, gain: float):
    start = int(at * SR)
    end = min(len(track), start + len(clip))
    if start < end:
        track[start:end] += clip[: end - start] * gain


def main():
    vo_dir, out = Path(sys.argv[1]), Path(sys.argv[2])
    music = Path(sys.argv[sys.argv.index('--music') + 1]) if '--music' in sys.argv else None
    n = int(SR * DURATION)
    voice = np.zeros(n)
    fx = np.zeros(n)
    with tempfile.TemporaryDirectory() as td:
        tmp = Path(td)
        for i, at in enumerate(VO_AT, 1):
            place(voice, decode(vo_dir / f'line{i}.mp3', tmp), at, 1.0)
        for at, name in CUES:
            place(fx, SFX[name](), at, 0.35)
        mix = np.stack([voice + fx, voice + fx], axis=1)
        if music:
            m = decode(music, tmp, channels=2)[:n]
            m = np.pad(m, ((0, n - len(m)), (0, 0)))
            # Duck the music under the voice (about -20 dB), louder between lines and for the ending; fade in and out.
            speaking = np.convolve(np.abs(voice) > 0.02, np.ones(int(SR * 0.25)), mode='same') > 0
            gain = np.where(speaking, 0.12, 0.28)
            gain[int(SR * 25.0):] = np.maximum(gain[int(SR * 25.0):], 0.22)
            gain = np.convolve(gain, np.ones(int(SR * 0.2)) / int(SR * 0.2), mode='same')
            gain[: int(SR * 0.5)] *= np.linspace(0, 1, int(SR * 0.5))
            gain[-int(SR * 1.5):] *= np.linspace(1, 0, int(SR * 1.5))
            mix += m * gain[:, None]
    mix *= 0.7 / max(1e-6, np.abs(mix).max())  # peak at about -3 dBFS, room for AAC overshoot
    with wave.open(str(out), 'wb') as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((mix * 32767).astype(np.int16).tobytes())
    print(f'wrote {out} ({DURATION:.0f} s{", with music" if music else ""})')


if __name__ == '__main__':
    main()
