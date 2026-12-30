# usage: verify_margin.py file margin_px side(all|right)  -> prints count of pixels in the margin that are neither bg nor accent
import sys
from PIL import Image
im = Image.open(sys.argv[1]).convert("RGB"); W, H = im.size
m = int(sys.argv[2]); side = sys.argv[3]
ok = {(15, 23, 42), (251, 191, 36)}
bad = 0
px = im.load()
for y in range(H):
    for x in range(W):
        inside = m <= x < W - m and m <= y < H - m
        if side == "right": inside = x < W - m
        if inside: continue
        if px[x, y] not in ok: bad += 1
print(bad)
