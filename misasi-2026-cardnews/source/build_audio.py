import json, wave, os
import numpy as np

H = os.path.dirname(os.path.abspath(__file__))
SR = 44100
REEL = bool(os.environ.get('REEL')); SUF = '_reel' if REEL else ''
FPS = 30
lines = json.load(open(f'{H}/lines.json'))
subs = json.load(open(f'{H}/subs.json'))

# slide: (id, [(seg, gap_before)], tail, counts[(from_seg_start_offset_seg, to_seg)], dings)
SLIDES = [
    dict(id='cover', segs=([('c2', .6)] if REEL else [('c1', 1.1), ('c2', .3)]) + [('c3', .3)], tail=1.3),
    dict(id='total', segs=[('t1', .7), ('t2', .15), ('t3', .55)], tail=1.3,
         counts=[('t1', 't2')], dings=['t2', 't3']),
    dict(id='monthly', segs=[('m1', 1.0), ('m2', .15), ('m3', .5)], tail=1.3,
         counts=[('m1', 'm2')], dings=['m2']),
    dict(id='category', segs=[('k1', 1.0), ('k2', .15)], tail=2.2,
         counts=[('k1', 'k2')], big=['k2']),
    dict(id='top10', segs=[('r1', .6), ('r2', .35), ('r3', .35), ('r4', .35), ('r5', .5)], tail=1.4,
         dings=['r2', 'r3'], big=['r4']),
    dict(id='donation', segs=[('d1', .7), ('d2', .3), ('d3', .1), ('d4', .55)], tail=1.3,
         counts=[('d2', 'd3')], big=['d3']),
    dict(id='outro', segs=[('o1', .9), ('o2', .45)], tail=2.4),
]


def load(k):
    f = wave.open(f'{H}/voice/{k}.wav')
    x = np.frombuffer(f.readframes(f.getnframes()), np.int16).astype(np.float32) / 32767
    a = np.abs(x); thr = a.max() * 0.02
    nz = np.where(a > thr)[0]
    m = int(0.05 * SR)
    return x[max(0, nz[0] - m): min(len(x), nz[-1] + m)]


def env_adsr(n, a=0.005, r=None):
    t = np.arange(n) / SR
    e = np.minimum(1, t / a)
    return e * np.exp(-t * (r or 6))


def bell(freqs, dur=1.4, vol=.18, decay=4.5):
    n = int(dur * SR); t = np.arange(n) / SR; y = np.zeros(n)
    for i, f in enumerate(freqs):
        y += np.sin(2 * np.pi * f * t) * (0.6 ** i) + 0.25 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 9)
    return y * env_adsr(n, r=decay) * vol / len(freqs) ** .5


def shimmer(dur, vol=.05):
    """rising sparkle of short plucks, accelerating"""
    n = int(dur * SR); y = np.zeros(n + SR)
    scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.7, 1318.5, 1568, 1760]
    t, i = 0.0, 0
    while t < dur:
        f = scale[i % len(scale)] * (2 if i >= len(scale) else 1)
        p = bell([f], dur=.35, vol=vol, decay=14)
        s = int(t * SR); y[s:s + len(p)] += p
        i += 1; t += max(0.045, 0.16 * (1 - t / dur) + 0.04)
    return y


def whoosh(dur=.45, vol=.06):
    n = int(dur * SR); rng = np.random.default_rng(3)
    x = rng.standard_normal(n)
    # simple moving-average lowpass with sweeping window
    out = np.zeros(n); acc = 0
    k = np.linspace(40, 4, n).astype(int)
    c = np.cumsum(np.concatenate([[0], x]))
    for i in range(n):
        j = max(0, i - k[i]); out[i] = (c[i + 1] - c[j]) / (i + 1 - j)
    e = np.sin(np.pi * np.arange(n) / n) ** 2
    return out * e * vol * 3


def pad(total, vol=.022):
    n = int(total * SR); t = np.arange(n) / SR; y = np.zeros(n)
    chords = [[261.63, 329.63, 392.0, 493.88], [220.0, 261.63, 329.63, 392.0],
              [174.61, 220.0, 261.63, 329.63], [196.0, 246.94, 293.66, 392.0]]
    L = 3.2
    for ci in range(int(total / L) + 2):
        ch = chords[ci % 4]; s = ci * L
        seg = (t >= s - .8) & (t < s + L + .8)
        tt = t[seg] - s
        e = np.clip((tt + .8) / 1.0, 0, 1) * np.clip((L + .8 - tt) / 1.0, 0, 1)
        for f in ch:
            y[seg] += (np.sin(2 * np.pi * f * t[seg]) + .3 * np.sin(2 * np.pi * f * 2 * t[seg] + .4)) * e
    return y * vol / 2


def build():
    tl = {'fps': FPS, 'slides': []}
    full = []
    for sl in SLIDES:
        cur = 0.0; segs = {}; clips = []
        for k, gap in sl['segs']:
            cur += gap; x = load(k)
            segs[k] = dict(s=round(cur, 3), e=round(cur + len(x) / SR, 3), text=subs.get(k, lines[k]))
            clips.append((cur, x)); cur += len(x) / SR
        dur = cur + sl['tail']
        n = int(np.ceil(dur * FPS)) * SR // FPS
        voice = np.zeros(n + SR)
        for s, x in clips:
            i = int(s * SR); voice[i:i + len(x)] += x
        voice = voice[:n]
        fx = np.zeros(n + 3 * SR)

        def put(t, y):
            i = int(t * SR); fx[i:i + len(y)] += y[:max(0, len(fx) - i)]
        put(0.0, whoosh())
        for a, b in sl.get('counts', []):
            t0 = segs[a]['s'] if a != 'd2' else segs[a]['s'] - .4
            put(t0, shimmer(segs[b]['s'] - t0))
        for d in sl.get('dings', []):
            put(segs[d]['s'], bell([1318.5, 1975.5], vol=.14))
        for d in sl.get('big', []):
            put(segs[d]['s'], bell([1046.5, 1318.5, 1568, 2093], dur=2.2, vol=.2, decay=2.5))
        mix = voice * 0.95 + fx[:n] + pad(n / SR + 1)[:n]
        # fade in/out
        f = int(.08 * SR); mix[:f] *= np.linspace(0, 1, f); mix[-int(.4*SR):] *= np.linspace(1, 0, int(.4*SR))
        mix = np.clip(mix, -1, 1)
        with wave.open(f'{H}/audio_{sl["id"]}{SUF}.wav', 'wb') as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
            w.writeframes((mix * 32767).astype(np.int16).tobytes())
        # per-frame speaking envelope
        nf = n * FPS // SR; spf = SR // FPS
        env = [float(np.sqrt(np.mean(voice[i * spf:(i + 1) * spf] ** 2))) for i in range(nf)]
        mx = max(env) or 1
        env = [round(min(1, v / mx * 1.6), 3) for v in env]
        tl['slides'].append(dict(id=sl['id'], dur=round(nf / FPS, 3), frames=nf, segs=segs, env=env))
        print(sl['id'], round(nf / FPS, 2), 's')
    json.dump(tl, open(f'{H}/timeline{SUF}.json', 'w'), ensure_ascii=False)


build()
