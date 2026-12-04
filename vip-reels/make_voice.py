"""Place the SunHi narration clips (narration/*.mp3) on the final output timeline."""
import subprocess, numpy as np
from scipy.io import wavfile
from timing import *
SR = 44100
A = [T_CARDS + SLOT * i + o for i, o in enumerate(IMPACT)]
CUES = [('intro', 3.45)] + [(f'n{i+1}', out(A[i]) + 0.15) for i in range(6)] + [('tag', out(T_OUT + 1.65))]

def load(name):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'narration/{name}.mp3', '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'],
                         capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.int16).astype(float) / 32768
    loud = np.where(np.abs(x) > 0.02)[0]
    return x[max(0, loud[0] - 400): loud[-1] + 2000]

o = np.zeros(int((OUT_TOTAL + .5) * SR))
for name, t in CUES:
    x = load(name); i = int(t * SR); o[i:i + len(x)] += x[:len(o) - i]
    print(f'{name:5s} {t:6.2f}-{t + len(x) / SR:6.2f}')
o /= np.abs(o).max() / 0.95
wavfile.write('voice.wav', SR, (np.stack([o, o], 1) * 32767).astype(np.int16))
