# Deterministic, harmless synthetic fixtures: test tones, noise, silence, colour patterns, an SVG with active content.
import math, random, struct, wave, os
from PIL import Image, ImageDraw
d = os.path.join(os.path.dirname(__file__), "fixtures"); os.makedirs(d, exist_ok=True)
def write_wav(name, samples, sr=16000):
    with wave.open(os.path.join(d, name), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr)
        w.writeframes(b"".join(struct.pack("<h", max(-32767, min(32767, int(s * 32767)))) for s in samples))
random.seed(1)
sr = 16000
noise = [random.uniform(-0.01, 0.01) for _ in range(sr)]            # 1 s of faint hiss (about -43 dBFS peak)
tone = [0.5 * math.sin(2 * math.pi * 440 * i / sr) for i in range(sr)]  # 1 s of 440 Hz at half scale
write_wav("noise-then-tone.wav", noise + tone)
write_wav("silence1s.wav", [0.0] * sr)
open(os.path.join(d, "not-audio.wav"), "wb").write(b"this is plain text, not audio\n" * 20)
im = Image.new("RGB", (400, 300), (255, 255, 255)); dr = ImageDraw.Draw(im)
dr.rectangle([0, 0, 199, 149], fill=(255, 0, 0)); dr.rectangle([200, 0, 399, 149], fill=(0, 255, 0))
dr.rectangle([0, 150, 199, 299], fill=(0, 0, 255)); dr.rectangle([200, 150, 399, 299], fill=(255, 255, 0))
im.save(os.path.join(d, "pattern.png"))
al = Image.new("RGBA", (200, 200), (0, 0, 0, 0)); ImageDraw.Draw(al).ellipse([20, 20, 180, 180], fill=(10, 200, 30, 255)); al.save(os.path.join(d, "transparent.png"))
open(os.path.join(d, "evil.svg"), "w").write('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="100" onload="window.__svgpwn=1"><script>window.__svgpwn=1</script><rect width="200" height="100" fill="#09f"/><foreignObject width="10" height="10"><body xmlns="http://www.w3.org/1999/xhtml"><img src="https://evil.invalid/x.png"/></body></foreignObject></svg>')
print("fixtures written")
