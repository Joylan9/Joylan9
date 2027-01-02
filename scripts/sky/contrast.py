"""Text contrast over a flight, measured on the pixels that actually surround each letter.
Run: python scripts/sky/contrast.py <frames> <overlay> [step]   e.g. noon noon-tall 3
For each frame: burn the overlay in, take the ring 3-9px around the dark and light type, report the weakest 2% against the type's own colour."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
root = Path(__file__).resolve().parents[2]
scene, name, step = sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 3
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
lum = lambda c: lin(c / 255) @ np.array([.2126, .7152, .0722])
od = root / "dist/overlay"
overs = [Image.open(f).convert("RGBA") for f in ([od / f"{name}.png"] if (od / f"{name}.png").exists() else sorted(od.glob(f"{name}-[0-9].png")))]
W, H = overs[0].size
def rings(ov):
    a = np.asarray(ov).astype(int); out = []
    for ink in ((10, 16, 38), (244, 241, 238)):
        m = (np.abs(a[..., :3] - ink).max(-1) <= 2) & (a[..., 3] > 250)
        if m.sum() < 50: continue
        im = Image.fromarray((m * 255).astype("uint8"))
        ring = (np.asarray(im.filter(ImageFilter.MaxFilter(19))) > 0) & ~(np.asarray(im.filter(ImageFilter.MaxFilter(7))) > 0) & (a[..., 3] < 235)
        if ring.sum() > 50: out.append((float(lum(np.array(ink, float))), np.nonzero(ring)))
    return out
sets = [rings(o) for o in overs]
files = sorted((root / "dist/frames" / scene).glob("*.png")); res = []
for i in range(0, len(files), step):
    im = Image.open(files[i]).convert("RGB"); k = max(W / im.width, H / im.height)
    if k != 1: im = im.resize((round(im.width * k), round(im.height * k)), Image.BILINEAR)
    x, y = (im.width - W) // 2, (im.height - H) // 2; im = im.crop((x, y, x + W, y + H))
    n = i * len(overs) // len(files); im.paste(overs[n], (0, 0), overs[n]); a = np.asarray(im).astype(float)
    for T, at in sets[n]:
        L = lum(a[at]); res.append((float(np.percentile((np.maximum(L, T) + .05) / (np.minimum(L, T) + .05), 2)), i))
res.sort(); bad = sum(r < 4.5 for r, _ in res)
print(f"{name}: {len(res)} checks, worst {res[0][0]:.1f}:1 at frame {res[0][1]}, {bad} under 4.5:1")
