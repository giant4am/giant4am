#!/bin/sh
# Rebuild audio: SFX + SunHi narration (ducked), then mux with frames captured from index.html
set -e
python3 make_sfx.py && python3 make_voice.py
ffmpeg -y -loglevel error -i sfx.wav -i voice.wav -filter_complex "[1:a]asplit=2[v1][v2];[0:a][v1]sidechaincompress=threshold=0.03:ratio=6:attack=15:release=350[duck];[v2]volume=1.6,equalizer=f=3000:t=q:w=1:g=2[vo];[duck][vo]amix=inputs=2:normalize=0,loudnorm=I=-14:TP=-1.0:LRA=11" -ar 44100 mix.wav
