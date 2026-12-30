# Independent image check using Pillow: prints JSON {format,size,mode,pixel}
import sys, json
from PIL import Image
im = Image.open(sys.argv[1]); im.load()
px = im.convert("RGB").getpixel((im.width // 2, im.height // 2))
print(json.dumps({"format": im.format, "size": im.size, "mode": im.mode, "pixel": px}))
