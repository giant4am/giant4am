"""Synthesize the sound effects track for misasi_vip_reels.mp4 (timings match index.html)."""
import numpy as np
from scipy.signal import butter, sosfilt
from scipy.io import wavfile

SR = 44100
TOTAL = 31.0
rng = np.random.default_rng(3)
mix = np.zeros((int(SR * TOTAL), 2))


def add(sig, t0, gain=1.0, pan=0.0):
    """Place a mono signal at t0 seconds with equal-power pan (-1..1)."""
    i = int(t0 * SR)
    sig = sig[: max(0, len(mix) - i)]
    a = (pan + 1) * np.pi / 4
    mix[i:i + len(sig), 0] += sig * gain * np.cos(a)
    mix[i:i + len(sig), 1] += sig * gain * np.sin(a)


def env(n, attack, release, shape=2.0):
    t = np.arange(n) / SR
    e = np.minimum(1, t / max(attack, 1e-4))
    return e * np.exp(-np.maximum(0, t - attack) / release * shape)


def bell(freq, dur=2.2, bright=1.0):
    t = np.arange(int(dur * SR)) / SR
    partials = [(1, 1.0, 1.0), (2.0, .45, .55), (2.76, .3 * bright, .35), (5.4, .14 * bright, .18), (8.9, .06 * bright, .1)]
    s = sum(a * np.sin(2 * np.pi * freq * r * t) * np.exp(-t / (dur * d * .45)) for r, a, d in partials)
    return s * np.minimum(1, t / .003)


def noise_band(dur, lo, hi):
    n = rng.standard_normal(int(dur * SR))
    return sosfilt(butter(2, [lo, hi], 'bandpass', fs=SR, output='sos'), n)


def sweep_noise(dur, f0, f1, q=0.6):
    """Noise through a band that sweeps f0->f1 (processed in short blocks)."""
    n = int(dur * SR); out = np.zeros(n); blk = 512
    src = rng.standard_normal(n)
    for k in range(0, n, blk):
        f = f0 * (f1 / f0) ** (k / n)
        sos = butter(2, [f * (1 - q / 2), min(f * (1 + q), SR / 2 - 100)], 'bandpass', fs=SR, output='sos')
        out[k:k + blk] = sosfilt(sos, src[max(0, k - 2048):k + blk])[-len(src[k:k + blk]):]
    return out


def shimmer(dur, count, lo=2200, hi=5200, decay=.5):
    s = np.zeros(int(dur * SR))
    for _ in range(count):
        f = rng.uniform(lo, hi); st = int(rng.uniform(0, dur - .3) * SR)
        b = bell(f, decay, .4)[: len(s) - st]
        s[st:st + len(b)] += b * rng.uniform(.3, 1)
    return s * np.minimum(1, np.arange(len(s)) / (dur * SR * .3))


# ---- logo reveal (0.3-3.2s): soft airy pad + sparkle on the gold sweep
pad = noise_band(3.2, 300, 1800); pad *= env(len(pad), 1.2, 1.4, 1.5) * np.minimum(1, np.linspace(3.2, 0, len(pad)) / .6)
add(pad / np.abs(pad).max(), 0.2, .10)
add(shimmer(1.4, 10, 3000, 6000, .45), 2.0, .07)

# ---- door opening (3.6-5.0s)
click = noise_band(.06, 1500, 5000) * env(int(.06 * SR), .001, .015)          # latch
add(click / np.abs(click).max(), 3.55, .35, -.2)
add(click / np.abs(click).max(), 3.60, .30, .2)
t = np.arange(int(1.9 * SR)) / SR
rumble = np.sin(2 * np.pi * 55 * t + 2 * np.sin(2 * np.pi * .7 * t)) * env(len(t), .5, .9, 1.2)
add(rumble, 3.6, .22)
wh = sweep_noise(1.8, 250, 2200); wh *= env(len(wh), .7, .8, 1.6)
wh /= np.abs(wh).max()
add(wh, 3.6, .38, -.35); add(np.roll(wh, 900), 3.6, .38, .35)                   # two doors, L/R
for k, f in enumerate([523.25, 659.25, 783.99, 1046.5, 1318.5]):              # warm reveal chime (C major)
    add(bell(f, 2.6, .7), 4.55 + k * .07, .16, -.5 + k * .25)
add(shimmer(2.0, 22, 2500, 6500, .6), 4.6, .09)

# ---- six name cards: 새별이 hops over, party popper + "ta-da!" fanfare + confetti + applause
def popper():
    n = int(.25 * SR); t = np.arange(n) / SR
    thump = np.sin(2 * np.pi * np.cumsum(55 + 110 * np.exp(-t * 30)) / SR) * np.exp(-t * 22)   # 165->55 Hz drop
    crack = sosfilt(butter(2, 2500, 'high', fs=SR, output='sos'), rng.standard_normal(n)) * np.exp(-t * 60)
    return thump * .9 + crack * .8


def rustle(dur=1.1):
    n = int(dur * SR); s = sosfilt(butter(2, [3000, 9000], 'bandpass', fs=SR, output='sos'), rng.standard_normal(n))
    grains = np.zeros(n)
    for _ in range(int(60 * dur)):
        k = int(rng.uniform(0, n - 400)); grains[k:k + 300] += rng.uniform(.3, 1) * np.exp(-np.arange(300) / 60)
    return s * (0.15 + grains) * np.exp(-np.arange(n) / SR * 2.2)


def brass(freq, dur):
    n = int(dur * SR); t = np.arange(n) / SR
    vib = 1 + .004 * np.sin(2 * np.pi * 5.5 * t) * np.minimum(1, t / .3)
    ph = np.cumsum(freq * vib / SR)
    saw = sum(np.sin(2 * np.pi * k * ph) / k for k in range(1, 14))
    a = np.minimum(1, t / .025) * np.minimum(1, (dur - t) / .08) * (0.75 + .25 * np.exp(-t * 6))
    bright = sosfilt(butter(2, min(freq * 6, 9000), 'low', fs=SR, output='sos'), saw)
    return bright * a


def tada(root):
    """short pickup note, then a big major chord (ta-DA!)"""
    third, fifth, octv = root * 2 ** (4 / 12), root * 2 ** (7 / 12), root * 2
    pick = brass(fifth / 2, .13)
    dur = 1.0
    chord = brass(root, dur) + brass(third, dur) * .8 + brass(fifth, dur) * .8 + brass(octv, dur) * .6 + brass(root / 2, dur) * .6
    out = np.zeros(int(1.2 * SR)); out[:len(pick)] += pick * 1.2
    k = int(.15 * SR); out[k:k + len(chord)] += chord
    return out / np.abs(out).max()


def clap():
    n = int(.06 * SR); t = np.arange(n) / SR
    s = sosfilt(butter(2, [900, 3200], 'bandpass', fs=SR, output='sos'), rng.standard_normal(n))
    return s * np.exp(-t * 70)


def applause(dur=1.8, density=26):
    n = int(dur * SR); s = np.zeros((n, 2)); c = 0
    for _ in range(int(density * dur)):
        tt = rng.uniform(0, dur) ** 1.3 / dur ** .3; k = int(tt * SR)
        cl = clap() * rng.uniform(.4, 1) * np.exp(-tt * 1.4)
        p = rng.uniform(.2, .8); m = min(len(cl), n - k)
        s[k:k + m, 0] += cl[:m] * p; s[k:k + m, 1] += cl[:m] * (1 - p)
    return s / max(1e-9, np.abs(s).max())


def add_st(sig, t0, gain):
    i = int(t0 * SR); m = min(len(sig), len(mix) - i); mix[i:i + m] += sig[:m] * gain


def glide(f0, f1, dur, vib=0.0):
    n = int(dur * SR); t = np.arange(n) / SR
    f = f0 * (f1 / f0) ** (t / dur) * (1 + vib * np.sin(2 * np.pi * 9 * t))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / dur)


T_CARDS, SLOT, TRAVEL, POP = 6.6, 2.9, 0.7, 0.75
roots = [261.63, 293.66, 329.63, 349.23, 392.0, 440.0]          # fanfare climbs C D E F G A
for i in range(6):
    s = T_CARDS + i * SLOT; p = s + POP
    pan = -.4 if i % 2 == 0 else .4
    add(glide(520, 1250, TRAVEL, .01), s, .07, pan)             # slide-whistle hop over
    add(popper(), p - .03, .55, pan)
    add(tada(roots[i]), p, .30, pan * .3)
    add(rustle(), p + .02, .22, pan)
    add_st(applause(1.9, 24), p + .12, .22)
    for h in (0.12, 0.62, 1.12):                                 # little "boing" on each cheer hop
        add(glide(330, 760, .16), s + TRAVEL + h, .06, pan)
    add(shimmer(1.0, 8, 3000, 6500, .4), p + .1, .05, pan)

# ---- all cards glow (24.6s) and finale burst (27.0s)
add(shimmer(1.6, 18, 2500, 6000, .5), 24.6, .08)
add(popper(), 26.97, .55, -.5); add(popper(), 27.09, .55, .5)
add(tada(523.25), 27.0, .33)
add(rustle(2.4), 27.05, .25)
add_st(applause(3.0, 34), 27.1, .28)
for k, f in enumerate([1046.5, 1318.5, 1567.98, 2093.0]):
    add(bell(f, 2.2, .6), 27.25 + k * .08, .08, -.6 + k * .4)
add(shimmer(2.5, 30, 2500, 7000, .6), 27.2, .08)

# ---- light room reverb + fade out
def reverb(x):
    y = x.copy()
    for d, g in [(1557, .32), (1617, .30), (1491, .28), (1422, .26), (2113, .22)]:
        z = np.zeros(len(x))
        z[d:] = x[:-d] * g
        z[2 * d:] += x[:-2 * d] * g * g
        z[3 * d:] += x[:-3 * d] * g ** 3
        y += z
    return sosfilt(butter(1, 6000, 'low', fs=SR, output='sos'), y)

out = np.stack([reverb(mix[:, 0]), reverb(mix[:, 1])], 1) * .6 + mix * .4
fade = np.ones(len(out)); nf = int(1.0 * SR); fade[-nf:] = np.linspace(1, 0, nf)
out *= fade[:, None]
out /= max(1e-9, np.abs(out).max()) / 0.89
wavfile.write('sfx.wav', SR, (out * 32767).astype(np.int16))
print('ok', out.shape)
