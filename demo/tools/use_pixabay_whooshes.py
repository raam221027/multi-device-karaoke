"""Builds the demo's whoosh files from the two Pixabay downloads in public/sfx.

  whoosh-in   : the "funny smile" woosh, trimmed so it lands right on the frame it is placed at
  whoosh-out  : the "whoosh transitions" sound, for things sliding off or scenes ending
  whoosh-up   : the funny woosh, pitched up a little (a sheet rising)
  whoosh-down : the transition whoosh, pitched down a little (a sheet dropping)

Usage: python use_pixabay_whooshes.py <libs-dir-with-numpy-and-av> <sfx-dir>
"""
import glob, os, sys
sys.path.insert(0, sys.argv[1])
import numpy as np
import av

SR = 44100
sfx = sys.argv[2]


def load(path):
    c = av.open(path)
    rs = av.AudioResampler(format='fltp', layout='stereo', rate=SR)
    chunks = []
    for fr in c.decode(audio=0):
        for out in rs.resample(fr):
            chunks.append(out.to_ndarray())
    return np.concatenate(chunks, axis=1)


def trim(x, lead=0.008, tail=0.1):
    m = np.abs(x).mean(axis=0)
    w = int(SR * 0.005)
    env = np.array([m[i:i + w].mean() for i in range(0, len(m) - w, w)])
    on = int(np.argmax(env > env.max() * 0.05)) * w
    off = (len(env) - int(np.argmax(env[::-1] > env.max() * 0.05))) * w
    return x[:, max(0, on - int(lead * SR)): min(x.shape[1], off + int(tail * SR))]


def speed(x, factor):
    n = int(x.shape[1] / factor)
    idx = np.linspace(0, x.shape[1] - 1, n)
    return np.stack([np.interp(idx, np.arange(x.shape[1]), ch) for ch in x])


def save(name, x, peak=0.9):
    x = x / (np.abs(x).max() + 1e-9) * peak
    f = int(0.003 * SR)
    x[:, -f:] *= np.linspace(1, 0, f)
    pcm = (np.clip(x, -1, 1) * 32767).astype(np.int16)
    c = av.open(os.path.join(sfx, name + '.mp3'), 'w')
    s = c.add_stream('mp3', rate=SR)
    rs = av.AudioResampler(format='s16p', layout='stereo', rate=SR)
    fr = av.AudioFrame.from_ndarray(pcm, format='s16p', layout='stereo')
    fr.sample_rate = SR
    for o in rs.resample(fr):
        for p in s.encode(o):
            c.mux(p)
    for p in s.encode(None):
        c.mux(p)
    c.close()
    print('wrote', name, round(x.shape[1] / SR, 2), 's')


funny = trim(load(glob.glob(os.path.join(sfx, '*funny-smile-woosh*.mp3'))[0]))
trans = trim(load(glob.glob(os.path.join(sfx, '*whoosh-transitions*.mp3'))[0]))
save('whoosh-in', funny)
save('whoosh-out', trans)
save('whoosh-up', speed(funny, 1.25))
save('whoosh-down', speed(trans, 0.85))
