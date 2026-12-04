"""Gently lift the mouth corners of cover_src.jpg for a soft smile (local warp, no generative model)."""
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates

im = np.asarray(Image.open('cover_src.jpg')).astype(float)
H, W = im.shape[:2]
yy, xx = np.mgrid[0:H, 0:W].astype(float)
dx = np.zeros((H, W)); dy = np.zeros((H, W))

def bump(cx, cy, sx, sy, ax, ay):
    g = np.exp(-(((xx - cx) / sx) ** 2 + ((yy - cy) / sy) ** 2) / 2)
    dx[:] += ax * g; dy[:] += ay * g

L, R = (572, 916), (662, 911)          # mouth corners
for (cx, cy), side in ((L, -1), (R, 1)):
    bump(cx, cy, 14, 10, side * -3.6, 8.0)          # corner up + slightly outward
    bump(cx + side * 6, cy - 4, 28, 22, side * -1.6, 3.6)   # soft surrounding lift
    bump(cx + side * 22, cy - 45, 36, 32, 0, 2.6)  # cheeks rise a touch

out = np.stack([map_coordinates(im[..., c], [yy + dy, xx + dx], order=3, mode='nearest') for c in range(3)], -1)
Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).save('cover_smile.jpg', quality=97)
