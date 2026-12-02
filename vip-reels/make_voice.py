"""Place the SunHi narration clips (narration/*.mp3) on a timeline matching index.html."""
import subprocess, numpy as np
from scipy.io import wavfile
SR, TOTAL = 44100, 37.4
S = [6.6 + 2.9 * i for i in range(6)]
A = [S[i] + o for i, o in enumerate([1.02, 1.20, 0.97, 1.05, 1.30, 2.00])]
T_OUT = 26.8 + 4.0
CUES = [('intro', 1.0)] + [(f'n{i+1}', A[i] + 0.22) for i in range(6)] + [('tag', T_OUT + 1.65)]

def load(name):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'narration/{name}.mp3', '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'],
                         capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.int16).astype(float) / 32768
    loud = np.where(np.abs(x) > 0.02)[0]
    return x[max(0, loud[0] - 400): loud[-1] + 2000]

out = np.zeros(int(TOTAL * SR))
for name, t in CUES:
    x = load(name); i = int(t * SR); out[i:i + len(x)] += x[:len(out) - i]
    print(name, round(t, 2), round(len(x) / SR, 2))
out /= np.abs(out).max() / 0.95
wavfile.write('voice.wav', SR, (np.stack([out, out], 1) * 32767).astype(np.int16))
