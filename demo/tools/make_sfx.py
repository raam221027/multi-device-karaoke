"""Composes the demo's sound effects (original, synthesized; nothing to license).

Usage: python make_sfx.py <libs-dir-with-numpy-and-av> <output-dir>
"""
import os, sys
sys.path.insert(0, sys.argv[1])
import numpy as np
import av

SR = 44100
rng = np.random.default_rng(11)
OUT = sys.argv[2]
os.makedirs(OUT, exist_ok=True)


def lowpass_sweep(x, fc):
    """One-pole low-pass whose cutoff (Hz) changes per sample."""
    a = 1 - np.exp(-2 * np.pi * fc / SR)
    y = np.empty_like(x)
    s = 0.0
    for i in range(len(x)):
        s += a[i] * (x[i] - s)
        y[i] = s
    return y


def whoosh(length, f_from, f_to, peak, attack=0.35, vol=1.0):
    n = int(length * SR)
    t = np.linspace(0, 1, n)
    noise = rng.standard_normal(n)
    fc = np.exp(np.log(f_from) + (np.log(f_to) - np.log(f_from)) * t)
    band = lowpass_sweep(noise, fc * 1.0) - lowpass_sweep(noise, fc * 0.35)
    env = np.where(t < peak, (t / peak) ** (1 / attack + 0.5), ((1 - t) / (1 - peak)) ** 1.6)
    return band * env * vol


def click():
    n = int(0.06 * SR)
    t = np.arange(n) / SR
    noise = rng.standard_normal(n)
    noise -= np.convolve(noise, np.ones(8) / 8, mode='same')
    return (noise * np.exp(-t * 180) * 0.35 + np.sin(2 * np.pi * 1700 * t) * np.exp(-t * 140) * 0.7)


def pop():
    n = int(0.16 * SR)
    t = np.arange(n) / SR
    f = 420 + 700 * (1 - np.exp(-t * 40))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 22)


def bell(freq, length, decay=5.0):
    n = int(length * SR)
    t = np.arange(n) / SR
    tone = np.sin(2 * np.pi * freq * t) + 0.35 * np.sin(2 * np.pi * 2.76 * freq * t) * np.exp(-t * 8) + 0.2 * np.sin(2 * np.pi * 5.4 * freq * t) * np.exp(-t * 14)
    return tone * np.exp(-t * decay) * np.minimum(1, t / 0.003)


def place(buf, sig, at):
    i = int(at * SR)
    buf[i:i + len(sig)] += sig[: max(0, len(buf) - i)]


def chime():  # success: a bright rising pair
    buf = np.zeros(int(1.3 * SR))
    place(buf, bell(1046.5, 1.0) * 0.8, 0.0)   # C6
    place(buf, bell(1318.5, 1.1) * 0.8, 0.09)  # E6
    place(buf, bell(1568.0, 1.2) * 0.6, 0.18)  # G6
    return buf


def ding():
    return bell(1568.0, 0.7, decay=6.5)


def shimmer():  # colour change: quick sparkle up
    buf = np.zeros(int(0.9 * SR))
    for k, f in enumerate((1318.5, 1568.0, 2093.0, 2637.0)):
        place(buf, bell(f, 0.5, decay=9) * 0.6, k * 0.05)
    return buf


def party_pop():  # confetti burst
    n = int(0.4 * SR)
    t = np.arange(n) / SR
    thump = np.sin(2 * np.pi * np.cumsum(180 * np.exp(-t * 14) + 60) / SR) * np.exp(-t * 12)
    noise = rng.standard_normal(n)
    noise -= np.convolve(noise, np.ones(5) / 5, mode='same')
    return thump * 0.8 + noise * np.exp(-t * 18) * 0.35


def save(name, sig, gain=0.8):
    sig = sig / (np.max(np.abs(sig)) + 1e-9) * gain
    fade = int(0.004 * SR)
    sig[:fade] *= np.linspace(0, 1, fade)
    sig[-fade:] *= np.linspace(1, 0, fade)
    pcm = (np.clip(sig, -1, 1) * 32767).astype(np.int16)
    stereo = np.repeat(pcm[None, :], 2, axis=0)
    c = av.open(os.path.join(OUT, name + '.mp3'), 'w')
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
    print('wrote', name, round(len(sig) / SR, 2), 's')


# The whooshes come from Pixabay now: see use_pixabay_whooshes.py
save('click', click(), 0.7)
save('pop', pop(), 0.75)
save('chime', chime(), 0.75)
save('ding', ding(), 0.7)
save('shimmer', shimmer(), 0.7)
save('party', party_pop(), 0.8)
