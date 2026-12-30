# Independent GIF check (Pillow): frame count, per-frame delay, loop flag, dominant colour per frame.
import sys, json
from PIL import Image, ImageSequence
path, expect_ms = sys.argv[1], int(sys.argv[2])
im = Image.open(path)
out = {"format": im.format, "frames": im.n_frames, "loop": im.info.get("loop"), "size": im.size, "delays": [], "colors": []}
for f in ImageSequence.Iterator(im):
    out["delays"].append(f.info.get("duration"))
    r, g, b = f.convert("RGB").getpixel((im.size[0] // 2, im.size[1] // 2))
    out["colors"].append("red" if r > 150 and g < 90 else "green" if g > 130 and r < 90 else "blue" if b > 150 and r < 90 else f"other{(r,g,b)}")
out["delays_ok"] = all(abs(d - expect_ms) <= 10 for d in out["delays"])
print(json.dumps(out))
