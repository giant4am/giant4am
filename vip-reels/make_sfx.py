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

# ---- six name cards: whoosh on throw, bell "ding" when it lands
T_CARDS, SLOT = 6.6, 2.9
notes = [783.99, 880.0, 987.77, 1174.66, 1318.51, 1567.98]                      # rising scale per VIP
for i in range(6):
    toss = T_CARDS + i * SLOT + (0.1 if i == 0 else 0.85)
    pan = -.45 if i % 2 == 0 else .45
    sw = sweep_noise(.45, 700, 4200, .8); sw *= env(len(sw), .25, .12, 1.5)
    add(sw / np.abs(sw).max(), toss + .12, .20, pan * .5)
    tap = noise_band(.05, 600, 3000) * env(int(.05 * SR), .001, .012)           # paper landing
    add(tap / np.abs(tap).max(), toss + .78, .16, pan)
    add(bell(notes[i], 2.4), toss + .80, .30, pan)
    add(bell(notes[i] * 1.5, 1.6, .6), toss + .83, .10, pan)
    add(shimmer(1.0, 7, 3000, 6500, .4), toss + .85, .06, pan)

# ---- all cards glow (24.6s) and finale burst (27.1s)
add(shimmer(1.6, 18, 2500, 6000, .5), 24.6, .08)
for k, f in enumerate([523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98, 2093.0]):
    add(bell(f, 2.8, .7), 27.1 + k * .09, .17, -.6 + k * .2)
add(shimmer(2.5, 30, 2500, 7000, .6), 27.2, .09)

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
