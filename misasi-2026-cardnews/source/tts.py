"""Minimal Supertonic-2 ONNX inference (ported from the official demo script.js)."""
import json, sys, unicodedata, re, wave
import numpy as np
import onnxruntime as ort

import os
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'model')
cfg = json.load(open(f'{D}/onnx/tts.json'))
idx = json.load(open(f'{D}/onnx/unicode_indexer.json'))
so = ort.SessionOptions(); so.intra_op_num_threads = 4
S = {k: ort.InferenceSession(f'{D}/onnx/{k}.onnx', so, providers=['CPUExecutionProvider'])
     for k in ['duration_predictor', 'text_encoder', 'vector_estimator', 'vocoder']}
SR = cfg['ae']['sample_rate']; CH = cfg['ae']['base_chunk_size'] * cfg['ttl']['chunk_compress_factor']
LD = cfg['ttl']['latent_dim'] * cfg['ttl']['chunk_compress_factor']


def style(name):
    s = json.load(open(f'{D}/voice_styles/{name}.json'))
    return (np.array(s['style_ttl']['data'], dtype=np.float32).reshape(s['style_ttl']['dims']),
            np.array(s['style_dp']['data'], dtype=np.float32).reshape(s['style_dp']['dims']))


def prep(t, lang='ko'):
    t = unicodedata.normalize('NFKD', t)
    t = re.sub(r'\s+', ' ', t).strip()
    if not re.search(r'[.!?;:,\'")\]}…]$', t):
        t += '.'
    return f'<{lang}>{t}</{lang}>'


def synth(text, voice='F1', steps=10, speed=1.0, seed=0):
    st_ttl, st_dp = style(voice)
    p = prep(text)
    ids = np.array([[idx[ord(c)] if ord(c) < len(idx) and idx[ord(c)] not in (-1, None) else 0 for c in p]], dtype=np.int64)
    mask = np.ones((1, 1, ids.shape[1]), dtype=np.float32)
    dur = S['duration_predictor'].run(None, {'text_ids': ids, 'style_dp': st_dp, 'text_mask': mask})[0].reshape(-1)[0] / speed
    emb = S['text_encoder'].run(None, {'text_ids': ids, 'style_ttl': st_ttl, 'text_mask': mask})[0]
    wl = int(dur * SR); L = (wl + CH - 1) // CH
    rng = np.random.default_rng(seed)
    x = rng.standard_normal((1, LD, L)).astype(np.float32)
    lm = np.ones((1, 1, L), dtype=np.float32)
    for s in range(steps):
        x = S['vector_estimator'].run(None, {'noisy_latent': x, 'text_emb': emb, 'style_ttl': st_ttl, 'text_mask': mask,
                                              'latent_mask': lm, 'total_step': np.array([steps], np.float32),
                                              'current_step': np.array([s], np.float32)})[0]
    w = S['vocoder'].run(None, {'latent': x})[0].reshape(-1)[:wl]
    return w


def save(w, path):
    w = np.clip(w / max(1e-6, np.abs(w).max()) * 0.92, -1, 1)
    with wave.open(path, 'wb') as f:
        f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR)
        f.writeframes((w * 32767).astype(np.int16).tobytes())


if __name__ == '__main__':
    # usage: tts.py lines.json outdir voice speed
    lines = json.load(open(sys.argv[1])); out = sys.argv[2]
    voice = sys.argv[3] if len(sys.argv) > 3 else 'F1'; sp = float(sys.argv[4]) if len(sys.argv) > 4 else 1.0
    for k, t in lines.items():
        w = synth(t, voice, speed=sp)
        save(w, f'{out}/{k}.wav'); print(k, round(len(w) / SR, 2), 's', flush=True)
