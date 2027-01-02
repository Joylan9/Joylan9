"""Burn fixed type into a flight's frames and save one looping file, or a still, to assets/sky/.
Run: python scripts/sky/encode.py <frames> <overlay> <avif|webp|still> <width> [quality] [still-frame]   (needs Pillow with AVIF)
<overlay> is a PNG in dist/overlay/ (or a set <overlay>-0..n.png shown in turn). Frames are centre-cropped to its shape."""
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image
root = Path(__file__).resolve().parents[2]
frames_name, name, kind, width = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4])
q = int(sys.argv[5]) if len(sys.argv) > 5 else 60
files = sorted((root / "dist/frames" / frames_name).glob("*.png"))
od = root / "dist/overlay"
overs = [Image.open(f).convert("RGBA") for f in ([od / f"{name}.png"] if (od / f"{name}.png").exists() else sorted(od.glob(f"{name}-[0-9].png")))]
assert overs, f"no overlay for {name}"
W, H = overs[0].size
def load(i):
    im = Image.open(files[i]).convert("RGB")
    k = max(W / im.width, H / im.height)
    if k != 1: im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    x, y = (im.width - W) // 2, (im.height - H) // 2
    im = im.crop((x, y, x + W, y + H)); ov = overs[i * len(overs) // len(files)]
    im.paste(ov, (0, 0), ov)
    return im if width == W else im.resize((width, round(width * H / W)), Image.LANCZOS)
out = root / "assets/sky"; out.mkdir(parents=True, exist_ok=True)
if kind == "still":
    f = out / f"{name}-still.webp"; load(int(sys.argv[6])).save(f, quality=q, method=6)
else:
    with ThreadPoolExecutor(4) as ex: frames = list(ex.map(load, range(len(files))))
    f = out / f"{name}.{kind}"
    opts = dict(speed=7, max_threads=4) if kind == "avif" else dict(method=3)
    # Cycle 42/42/41 ms so the average is a true 24 fps.
    frames[0].save(f, save_all=True, append_images=frames[1:], duration=[42, 42, 41] * (len(files) // 3), loop=0, quality=q, **opts)
print(f.name, f"{f.stat().st_size / 1048576:.2f} MB", len(files), "frames")
