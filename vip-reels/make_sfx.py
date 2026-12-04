"""Synthesize the sound effects track for misasi_vip_reels.mp4 (timings match index.html)."""
import numpy as np
from scipy.signal import butter, sosfilt
from scipy.io import wavfile

SR = 44100
D = 8.0            # extra wait before the cards (matches T_CARDS=14.6 in index.html)
TOTAL = 37.4 + D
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

# ---- doors: latch + crack on "짠" (3.6s), slow creak under the narration, wide swing at 11.4-13.2s
click = noise_band(.06, 1500, 5000) * env(int(.06 * SR), .001, .015)          # latch
add(click / np.abs(click).max(), 3.55, .35, -.2)
add(click / np.abs(click).max(), 3.60, .30, .2)
t = np.arange(int(1.2 * SR)) / SR
add(np.sin(2 * np.pi * 55 * t) * env(len(t), .2, .6, 1.2), 3.6, .16)
add(shimmer(1.6, 14, 2500, 6500, .6), 3.7, .07)
creak = sweep_noise(6.5, 180, 420, .25); creak = creak / np.abs(creak).max() * np.minimum(1, np.arange(len(creak)) / SR / 1.5) * np.minimum(1, (6.5 - np.arange(len(creak)) / SR) / 1.5)
add(creak, 4.6, .07)
add(shimmer(1.3, 8, 3000, 6500, .5), 6.7, .05); add(shimmer(1.3, 8, 3000, 6500, .5), 9.7, .05)
T_SWING = 11.4
t = np.arange(int(2.4 * SR)) / SR
rumble = np.sin(2 * np.pi * 55 * t + 2 * np.sin(2 * np.pi * .7 * t)) * env(len(t), .6, 1.0, 1.2)
add(rumble, T_SWING, .22)
wh = sweep_noise(2.2, 250, 2200); wh *= env(len(wh), .9, .9, 1.6)
wh /= np.abs(wh).max()
add(wh, T_SWING, .38, -.35); add(np.roll(wh, 900), T_SWING, .38, .35)
add(shimmer(2.2, 24, 2500, 6500, .6), T_SWING + 1.3, .09)

# ---- six names: a different, punchy entrance sound for each (timings mirror FX in index.html)
def add_st(sig, t0, gain):
    i = int(t0 * SR); m = min(len(sig), len(mix) - i); mix[i:i + m] += sig[:m] * gain


def norm(x):
    return x / max(1e-9, np.abs(x).max())


def tt(d):
    return np.arange(int(d * SR)) / SR


def hp(x, f): return sosfilt(butter(2, f, 'high', fs=SR, output='sos'), x)
def lp(x, f): return sosfilt(butter(2, f, 'low', fs=SR, output='sos'), x)
def bp(x, lo, hi): return sosfilt(butter(2, [lo, hi], 'bandpass', fs=SR, output='sos'), x)


def kick(f0=150, f1=45, d=.45):
    t = tt(d); return np.sin(2 * np.pi * np.cumsum(f1 + (f0 - f1) * np.exp(-t * 28)) / SR) * np.exp(-t * 7)


def boom(d=1.6):  # cinematic sub impact
    t = tt(d); sub = np.sin(2 * np.pi * np.cumsum(32 + 60 * np.exp(-t * 9)) / SR) * np.exp(-t * 2.2)
    body = lp(rng.standard_normal(len(t)), 400) * np.exp(-t * 6)
    crack = hp(rng.standard_normal(len(t)), 1800) * np.exp(-t * 35)
    return norm(sub * 1.0 + norm(body) * .5 + norm(crack) * .45 + kick(180, 40, d) * .6)


def crash(d=2.2):
    t = tt(d); n = hp(rng.standard_normal(len(t)), 4000)
    metal = sum(np.sin(2 * np.pi * f * t + rng.uniform(0, 6)) for f in rng.uniform(3000, 9000, 40)) / 40
    return norm(n * (.8 + .4 * metal)) * np.exp(-t * 2.6) * np.minimum(1, t / .002)


def snare(d=.22):
    t = tt(d); tone = np.sin(2 * np.pi * 190 * t) * np.exp(-t * 30)
    return norm(norm(bp(rng.standard_normal(len(t)), 1500, 8000)) * np.exp(-t * 18) + tone * .5)


def clap1():
    t = tt(.12); out = np.zeros(len(t))
    for o in (0, .008, .016):   # clap = 3 smeared bursts
        k = int(o * SR); n = len(t) - k; out[k:] += bp(rng.standard_normal(n), 900, 4000) * np.exp(-np.arange(n) / SR * 45)
    return norm(out)


def whoosh(d, f0, f1):
    w = sweep_noise(d, f0, f1, .9); return norm(w) * np.sin(np.pi * tt(d)[:len(w)] / d) ** 1.5


def shing():  # bright metallic "shing"
    t = tt(1.4); s = sum(np.sin(2 * np.pi * f * t) * np.exp(-t * (2 + f / 3000)) for f in [2637, 3520, 4186, 5274, 6645, 7902])
    return norm(s + norm(hp(rng.standard_normal(len(t)), 6000)) * np.exp(-t * 25) * .6)


def shutter():
    t = tt(.09); c = hp(rng.standard_normal(len(t)), 2500)
    env_ = np.exp(-t * 120) + .7 * np.exp(-np.maximum(0, t - .045) * 120) * (t > .045)
    return norm(c * env_)


def zap():
    t = tt(.35); return np.sin(2 * np.pi * np.cumsum(400 + 3600 * np.exp(-t * 14)) / SR) * np.exp(-t * 9)


def tom(f=95):
    t = tt(.6); return np.sin(2 * np.pi * np.cumsum(f * (1 + .6 * np.exp(-t * 20))) / SR) * np.exp(-t * 6)


def whip():
    t = tt(.25); return norm(hp(rng.standard_normal(len(t)), 3000)) * np.exp(-((t - .03) / .02) ** 2) + \
        norm(sweep_noise(.25, 6000, 900, .8)) * np.exp(-t * 14) * .5


def rocket(d):
    t = tt(d); w = np.sin(2 * np.pi * np.cumsum(500 * (5 ** (t / d))) / SR) * (t / d) * .5
    return norm(w + norm(bp(rng.standard_normal(len(t)), 2000, 7000)) * (t / d) * .5)


def crackle(d=1.5, n=90):
    out = np.zeros(int(d * SR))
    for _ in range(n):
        k = int(rng.uniform(0, d) ** 1.2 / d ** .2 * SR); c = hp(rng.standard_normal(250), 2000) * np.exp(-np.arange(250) / 40)
        m = min(250, len(out) - k); out[k:k + m] += c[:m] * rng.uniform(.3, 1) * np.exp(-k / SR * 1.5)
    return norm(out)


def drumroll(d):
    out = np.zeros(int(d * SR)); k = 0.0
    while k < d - .05:
        g = .25 + .75 * (k / d) ** 1.6; s = snare(.12) * g * rng.uniform(.85, 1.0)
        i = int(k * SR); m = min(len(s), len(out) - i); out[i:i + m] += s[:m]; k += .045
    return norm(out)


def stab(root=196.0):  # one powerful orchestral-style hit (single chord, no melody)
    t = tt(1.0); env_ = np.exp(-t * 4) * np.minimum(1, t / .004)
    s = 0
    for f in [root / 2, root, root * 1.5, root * 2, root * 3]:
        ph = np.cumsum(f * (1 + rng.uniform(-.003, .003)) * np.ones(len(t))) / SR
        s = s + (2 * (ph % 1) - 1)
    return norm(np.tanh(lp(s, 3500) * 1.8)) * env_


def applause(dur=1.8, density=26):
    n = int(dur * SR); s = np.zeros((n, 2))
    for _ in range(int(density * dur)):
        t0 = rng.uniform(0, dur); k = int(t0 * SR)
        cl = clap1() * rng.uniform(.4, 1) * min(1, t0 / .25 + .3) * np.exp(-max(0, t0 - dur * .5) * 2.5)
        p = rng.uniform(.15, .85); m = min(len(cl), n - k)
        s[k:k + m, 0] += cl[:m] * p; s[k:k + m, 1] += cl[:m] * (1 - p)
    return s / max(1e-9, np.abs(s).max())


def crowd_cheer(dur=3.5, voices=46):
    """'와아~!' crowd: many glottal voices through vowel formants + breath."""
    n = int(dur * SR); s = np.zeros((n, 2))
    vowels = [(800, 1200, 2500), (700, 1100, 2450), (550, 900, 2400), (850, 1350, 2600)]
    for _ in range(voices):
        f0 = rng.uniform(170, 360); on = rng.uniform(0, .35); d = rng.uniform(1.4, dur - on)
        t = tt(d); contour = f0 * (1 + .18 * np.minimum(1, t / .25) - .12 * (t / d)) * (1 + .01 * np.sin(2 * np.pi * rng.uniform(4, 7) * t))
        ph = np.cumsum(contour) / SR; src = 2 * (ph % 1) - 1 + .3 * rng.standard_normal(len(t))
        F = vowels[rng.integers(len(vowels))]
        v = bp(src, F[0] * .85, F[0] * 1.15) + .6 * bp(src, F[1] * .9, F[1] * 1.1) + .3 * bp(src, F[2] * .92, F[2] * 1.08)
        v = norm(v) * np.minimum(1, t / .12) * np.minimum(1, (d - t) / .7)
        k = int(on * SR); p = rng.uniform(.1, .9); m = min(len(v), n - k)
        s[k:k + m, 0] += v[:m] * p * rng.uniform(.5, 1); s[k:k + m, 1] += v[:m] * (1 - p) * rng.uniform(.5, 1)
    breath = bp(rng.standard_normal(n), 500, 3500) * np.minimum(1, np.arange(n) / SR / .2) * np.exp(-np.arange(n) / SR * .6)
    s += norm(breath)[:, None] * .25
    return s / max(1e-9, np.abs(s).max())


def whistle():  # "fwee-fweeet!"
    a = glide2(1400, 2600, .18); b = glide2(1500, 3000, .35)
    out = np.zeros(int(.65 * SR)); out[:len(a)] += a; k = int(.25 * SR); out[k:k + len(b)] += b
    return out


def glide2(f0, f1, d):
    t = tt(d); return np.sin(2 * np.pi * np.cumsum(f0 * (f1 / f0) ** (t / d)) / SR) * np.sin(np.pi * t / d) ** .5


S = [6.6 + D + 2.9 * i for i in range(6)]
FX = [(0.70, 1.02), (0.70, 1.20), (0.75, 0.97), (0.70, 1.05), (0.75, 1.30), (1.75, 2.00)]
Bt = [S[i] + FX[i][0] for i in range(6)]; At = [S[i] + FX[i][1] for i in range(6)]

for i in range(6):                     # light swish as 새별이 hops to each card
    add(whoosh(.6, 600, 2400), S[i] + .05, .12, -.3 if i % 2 else .3)

# 1 드림소운 — falls from the sky: falling whoosh -> BOOM + crash
add(whoosh(At[0] - Bt[0] + .05, 4000, 400), Bt[0], .35, -.3)
add(boom(), At[0], .75); add(crash(), At[0], .28, -.3); add(crackle(1.0, 40), At[0] + .05, .12, -.3)
# 2 쿠킹밀리 — spins in: swirl -> metallic SHING + snaps
sw = whoosh(At[1] - Bt[1], 900, 3500); sw *= .6 + .4 * np.sin(2 * np.pi * 14 * tt(len(sw) / SR))[:len(sw)]
add(sw, Bt[1], .32, .4); add(shing(), At[1], .38, .4); add(kick(), At[1], .45)
add(clap1(), At[1] + .38, .35, .2); add(clap1(), At[1] + .58, .35, -.2); add(kick(), At[1] + .58, .35)
# 3 단아한재경 — camera flash + heavy STAMP + boom-boom toms
add(shutter(), At[2] - .1, .35, -.3); add(zap(), At[2] - .02, .18, -.3)
add(kick(120, 38, .6), At[2], .8); add(lp(rng.standard_normal(int(.3 * SR)), 300) * np.exp(-tt(.3) * 14), At[2], .5)
add(tom(110), At[2] + .32, .5, -.4); add(tom(82), At[2] + .52, .55, .4); add(crash(1.4), At[2] + .52, .14)
# 4 와이키키 — whip slide + snare fill + groove claps
add(whip(), Bt[3], .45, .5)
for k, o in enumerate([-.24, -.16, -.08]): add(snare(), At[3] + o, .25 + .1 * k, .3)
add(kick(), At[3], .6); add(snare(), At[3], .45); add(crash(1.6), At[3], .2, .5)
for o in (.45, .9, 1.35): add(kick(), At[3] + o, .4); add(clap1(), At[3] + o + .22, .32, .3 if o != .9 else -.3)
# 5 행복박사 — rocket launch whistle -> firework BANG + crackle
add(rocket(At[4] - Bt[4]), Bt[4], .28, -.3)
add(boom(1.2), At[4], .55, -.3); add(crackle(1.8, 120), At[4] + .08, .32, -.3); add(crackle(1.6, 80), At[4] + .2, .22, .3)
# 6 늘배움 — same as 행복박사: rocket launch whistle -> firework BANG + crackle
add(rocket(At[4] - Bt[4]), At[5] - (At[4] - Bt[4]), .28, .3)
add(boom(1.2), At[5], .55, .3); add(crackle(1.8, 120), At[5] + .08, .32, .3); add(crackle(1.6, 80), At[5] + .2, .22, -.3)

# ---- all cards glow (24.6s)
add(shimmer(1.6, 18, 2500, 6000, .5), 24.6 + D, .07)

# ---- finale (27.0s): poppers, crash, crowd cheering + whistles + big applause
TE = 26.8 + D + .2
add(kick(160, 40, .5), TE - .02, .5); add(crash(3.0), TE, .3)
add(crackle(1.5, 80), TE, .25); add(crackle(1.2, 50), TE + .12, .2, .4)
add_st(crowd_cheer(3.6, 50), TE + .05, .55)
add_st(applause(3.8, 60), TE + .1, .5)
add(whistle(), TE + .7, .12, -.5); add(whistle(), TE + 1.6, .10, .5)
add(shimmer(2.5, 25, 2500, 7000, .6), TE + .1, .06)

# ---- outro (30.8s): wipe to the MISASI logo
TO = 30.8 + D
add(whoosh(.9, 300, 3800), TO - .15, .28)
sw2 = whoosh(.9, 700, 3000); sw2 *= .6 + .4 * np.sin(2 * np.pi * 10 * tt(len(sw2) / SR))[:len(sw2)]
add(sw2, TO + .35, .25)
add(boom(1.8), TO + 1.0, .45); add(shing(), TO + 1.0, .22)
add(shimmer(2.6, 30, 2500, 7000, .7), TO + 1.05, .08)
air = bp(rng.standard_normal(int(5.5 * SR)), 250, 2200); air = norm(air) * np.minimum(1, tt(5.5) / 1.2) * np.minimum(1, (5.5 - tt(5.5)) / 1.5)
add(air, TO + .9, .06)
add(shimmer(1.2, 10, 3000, 6500, .5), TO + 1.6, .05)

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
