"""Composes an original lofi hip-hop loop (no samples, nothing to license) for the demo video.

Boom-bap drums with swing, a bouncy sub bass, Rhodes chord stabs that duck with the kick,
and a little pluck melody, over vinyl crackle. 16 bars at 94 BPM (about 40.9 s), seamless loop.

Usage: python make_lofi.py <libs-dir-with-numpy-and-av> <output.mp3>
Needs numpy and PyAV (pip install numpy av).
"""
import sys
sys.path.insert(0, sys.argv[1])
import numpy as np

SR = 44100
BPM = 94
BEAT = 60 / BPM
S16 = BEAT / 4
BARS = 16
LOOP_S = BARS * 4 * BEAT
TAIL_S = 3.0  # ring-out past the loop end, wrapped onto the start so there is no seam
rng = np.random.default_rng(5)
N = int((LOOP_S + TAIL_S) * SR)
SWING = 0.34 * S16  # MPC-style swing on the off 16ths

hz = lambda m: 440.0 * 2 ** ((m - 69) / 12)


def t16(step):
    """Time of a 16th-note step (0..15 in a bar) with swing on the odd steps."""
    return step * S16 + (SWING if step % 2 else 0)


def place(buf, sig, start_s):
    i = int(start_s * SR)
    if i >= len(buf) or i < 0:
        return
    j = min(len(buf), i + len(sig))
    buf[i:j] += sig[: j - i]


def rhodes(midi, length, vel=1.0):
    n = int(length * SR)
    t = np.arange(n) / SR
    f = hz(midi)
    out = np.zeros(n)
    for cents in (-6, 6):
        ff = f * 2 ** (cents / 1200)
        tone = np.sin(2 * np.pi * ff * t) + 0.3 * np.sin(2 * np.pi * 2 * ff * t) * np.exp(-t * 3)
        tine = 0.3 * np.sin(2 * np.pi * 7.1 * ff * t) * np.exp(-t * 16)
        out += 0.5 * (tone + tine)
    env = np.minimum(1, t / 0.005) * np.exp(-t * 2.6) * np.minimum(1, (length - t) / 0.08)
    return out * env * (1 + 0.05 * np.sin(2 * np.pi * 5 * t)) * vel * 0.2


def pluck(midi, length, vel=1.0):
    n = int(length * SR)
    t = np.arange(n) / SR
    f = hz(midi)
    tone = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t * 9) + 0.15 * np.sin(2 * np.pi * 3 * f * t) * np.exp(-t * 14)
    env = np.minimum(1, t / 0.003) * np.exp(-t * 5.5) * np.minimum(1, (length - t) / 0.05)
    return tone * env * vel * 0.22


def sub_bass(midi, length, vel=1.0):
    n = int(length * SR)
    t = np.arange(n) / SR
    f = hz(midi)
    out = np.sin(2 * np.pi * f * t) + 0.22 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t * 4)
    env = np.minimum(1, t / 0.006) * np.exp(-t * 1.3) * np.minimum(1, (length - t) / 0.04)
    return out * env * vel * 0.46


def kick(vel=1.0):
    n = int(0.34 * SR)
    t = np.arange(n) / SR
    f = 130 * np.exp(-t * 26) + 46
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 10)
    click = rng.standard_normal(n) * np.exp(-t * 400) * 0.25
    return (body + click) * 0.95 * vel


def snare(vel=1.0):
    n = int(0.3 * SR)
    t = np.arange(n) / SR
    noise = rng.standard_normal(n)
    noise -= np.convolve(noise, np.ones(10) / 10, mode='same')
    return (noise * np.exp(-t * 16) * 0.5 + np.sin(2 * np.pi * 185 * t) * np.exp(-t * 26) * 0.5) * vel


def hat(vel=1.0, open_=False):
    n = int((0.2 if open_ else 0.05) * SR)
    t = np.arange(n) / SR
    x = rng.standard_normal(n)
    x -= np.convolve(x, np.ones(5) / 5, mode='same')
    return x * np.exp(-t * (16 if open_ else 80)) * 0.16 * vel


# 4-bar chord loop in A minor: Am9 | Dm9 | G13 | Cmaj9, repeated four times
CHORDS = [
    ([57, 60, 64, 67, 71], 33),   # Am9, root A1
    ([53, 57, 60, 64, 69], 38),   # Dm9, root D2
    ([53, 59, 64, 69], 31),       # G13, root G1
    ([52, 55, 59, 62, 67], 36),   # Cmaj9, root C2
]
# Chord stabs on these 16th steps (hip-hop comping: 1, the "a" of 2, the "&" of 3)
STABS = [(0, 1.5), (7, 0.8), (10, 0.9)]
# Kick steps, two alternating bars of boom-bap; snare on 2 and 4
KICKS_A = [0, 6, 10]
KICKS_B = [0, 3, 8, 11]
# Pluck tune (16th step within a 4-bar phrase, MIDI, length in 16ths); A minor pentatonic
TUNE = [
    (2, 76, 3), (6, 74, 2), (8, 72, 4), (14, 69, 2),
    (18, 72, 2), (22, 74, 3), (26, 76, 4), (30, 79, 2),
    (34, 76, 3), (38, 74, 2), (40, 72, 3), (44, 69, 3), (48, 67, 4),
    (50, 69, 2), (54, 72, 3), (58, 74, 2), (60, 76, 4),
]

mix = np.zeros(N)
chords_bus = np.zeros(N)
kick_times = []
for bar in range(BARS):
    b0 = bar * 4 * BEAT
    chord, root = CHORDS[bar % 4]
    # Drums
    kicks = KICKS_A if bar % 2 == 0 else KICKS_B
    for st in kicks:
        place(mix, kick(1.0 if st == 0 else 0.8), b0 + t16(st))
        kick_times.append(b0 + t16(st))
    for st in (4, 12):
        place(mix, snare(1.0), b0 + t16(st))
    ghost = [(7, 0.35), (15, 0.3)] if bar % 2 == 0 else [(9, 0.35)]
    for st, v in ghost:
        place(mix, snare(v), b0 + t16(st))
    for st in range(16):
        v = 1.0 if st % 4 == 0 else (0.7 if st % 2 == 0 else 0.35)
        if bar % 4 == 3 and st >= 12:
            v = 0.8  # a 16th-note roll at the end of each four bars
        place(mix, hat(v, open_=(st == 14 and bar % 2 == 1)), b0 + t16(st))
    # Bass: sits on the root, bounces with the kick
    place(mix, sub_bass(root, 1.6 * BEAT), b0)
    place(mix, sub_bass(root + 12, 0.35 * BEAT, 0.7), b0 + t16(6))
    place(mix, sub_bass(root, 0.9 * BEAT, 0.9), b0 + t16(10))
    # Chord stabs
    for st, length in STABS:
        for k, m in enumerate(chord):
            place(chords_bus, rhodes(m, length * BEAT * 0.5, 1.0 - 0.1 * (st > 0)), b0 + t16(st) + 0.012 * k)

# The tune comes in from bar 5, then plays through
tune_bus = np.zeros(N)
for phrase in range(4, BARS, 4):
    p0 = phrase * 4 * BEAT
    for st, midi, length in TUNE:
        v = 0.8 if phrase == 4 else 1.0
        place(tune_bus, pluck(midi, length * S16 * 1.1, v), p0 + t16(st % 16) + (st // 16) * 4 * BEAT)

# Sidechain-style pump: the chords and tune dip every time the kick hits, then swell back
duck = np.ones(N)
for kt in kick_times:
    i = int(kt * SR)
    L = int(0.22 * SR)
    if i + L < N:
        duck[i:i + L] *= 1 - 0.55 * np.exp(-np.arange(L) / (0.07 * SR))
mix += (chords_bus + tune_bus) * duck

# Vinyl crackle and a whisper of tape hiss
crackle = np.zeros(N)
for i in rng.integers(0, N, int(LOOP_S * 20)):
    crackle[i] = rng.uniform(-1, 1) * rng.uniform(0.05, 0.3)
crackle = np.convolve(crackle, np.ones(3) / 3, mode='same')
mix += crackle * 0.3 + rng.standard_normal(N) * 0.003

# Dusty tone: gentle low-pass and tape-like saturation
k = 4
mix = np.convolve(mix, np.ones(k) / k, mode='same')
mix = np.tanh(mix * 1.7) / 1.7

# Wrap the ring-out onto the start so the loop has no seam
n_loop = int(LOOP_S * SR)
tail = mix[n_loop:]
loop = mix[:n_loop].copy()
loop[: len(tail)] += tail
fade = int(0.003 * SR)
loop[:fade] *= np.linspace(0, 1, fade)
loop[-fade:] *= np.linspace(1, 0, fade)
# Same loudness as the earlier loops (rms ~0.15), peaks kept under 0.9
loop = loop / np.sqrt((loop ** 2).mean()) * 0.15
loop = loop / max(1.0, np.max(np.abs(loop)) / 0.9)

import av
out = sys.argv[2]
pcm = (np.clip(loop, -1, 1) * 32767).astype(np.int16)
stereo = np.repeat(pcm[None, :], 2, axis=0)
c = av.open(out, 'w')
s = c.add_stream('mp3', rate=SR)
rs = av.AudioResampler(format='s16p', layout='stereo', rate=SR)
f = av.AudioFrame.from_ndarray(stereo, format='s16p', layout='stereo')
f.sample_rate = SR
for fr in rs.resample(f):
    for p in s.encode(fr):
        c.mux(p)
for p in s.encode(None):
    c.mux(p)
c.close()
print('wrote', out, round(LOOP_S, 1), 's loop,', BARS, 'bars at', BPM, 'BPM')
