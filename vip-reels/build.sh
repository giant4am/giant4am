#!/bin/sh
# Final reel = opening clip (1.3x, cut after "짠!") dissolving into the animation (1.3x) + SFX + SunHi narration.
# Needs: node + playwright (capture.js), ffmpeg, python3 with numpy/scipy.
set -e
cd "$(dirname "$0")"
python3 make_sfx.py && python3 make_voice.py && python3 make_bed.py
ffmpeg -y -loglevel error -i bed.wav -i voice.wav -filter_complex "[1:a]asplit=2[v1][v2];[0:a][v1]sidechaincompress=threshold=0.03:ratio=6:attack=15:release=350[duck];[v2]volume=1.6,equalizer=f=3000:t=q:w=1:g=2[vo];[duck][vo]amix=inputs=2:normalize=0,loudnorm=I=-14:TP=-1.0:LRA=11" -ar 44100 mix.wav
CLIP=$(python3 -c "from timing import *; print(CLIP_END)"); SP=$(python3 -c "from timing import *; print(SPEED)")
XA=$(python3 -c "from timing import *; print(XFADE_AT)"); XL=$(python3 -c "from timing import *; print(XFADE_LEN)")
ffmpeg -y -loglevel error -t "$CLIP" -i intro/opening.mp4 -an -vf "setpts=PTS/$SP,fps=30,scale=1080:1920,format=yuv420p" -c:v libx264 -crf 16 clip_v.mp4
node capture.js | ffmpeg -y -loglevel error -f image2pipe -framerate 30 -c:v mjpeg -i - -c:v libx264 -crf 16 -pix_fmt yuv420p anim_v.mp4
ffmpeg -y -loglevel error -i clip_v.mp4 -i anim_v.mp4 -i mix.wav -filter_complex "[0:v][1:v]xfade=transition=fade:duration=$XL:offset=$XA,format=yuv420p[v]" -map "[v]" -map 2:a -c:v libx264 -crf 18 -preset medium -c:a aac -b:a 192k -shortest -movflags +faststart misasi_vip_reels.mp4
rm -f sfx.wav voice.wav bed.wav mix.wav clip_v.mp4 anim_v.mp4
