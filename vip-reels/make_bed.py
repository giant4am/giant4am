"""Opening clip audio (1.3x) + animation SFX (1.3x) on the output timeline."""
import subprocess, numpy as np
from scipy.io import wavfile
from timing import *
SR = 44100

def dec(args):
    raw = subprocess.run(['ffmpeg', '-v', 'error'] + args + ['-ac', '2', '-ar', str(SR), '-f', 's16le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.int16).astype(float).reshape(-1, 2) / 32768

clip = dec(['-t', str(CLIP_END), '-i', 'intro/opening.mp4', '-af', f'atempo={SPEED}'])
n = len(clip); fade = np.ones(n); k = int(.25 * SR); fade[-k:] = np.linspace(1, 0, k); clip *= fade[:, None]
sfx = dec(['-ss', str(REELS_FROM), '-i', 'sfx.wav', '-af', f'atempo={SPEED}'])
o = np.zeros((int((OUT_TOTAL + .5) * SR), 2))
o[:n] += clip * 1.4
i = int(XFADE_AT * SR); m = min(len(sfx), len(o) - i); o[i:i + m] += sfx[:m]
o /= np.abs(o).max() / 0.95
wavfile.write('bed.wav', SR, (o * 32767).astype(np.int16))
print('bed', len(o) / SR)
