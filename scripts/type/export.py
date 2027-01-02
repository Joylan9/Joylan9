"""Export letter outlines from the two OFL fonts to glyphs.json so SVG text looks identical everywhere.
Run locally: python scripts/type/export.py <BodoniModa.ttf> <InstrumentSans.ttf>   (needs fonttools)"""
import json, sys
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.recordingPen import DecomposingRecordingPen

CHARS = "".join(chr(c) for c in range(32, 127)) + "éç·–—‘’“”…×©•→↗★°"
FACES = {
    "display": (1, {"opsz": 96, "wght": 500}),   # very large only: hairline serifs
    "title": (1, {"opsz": 24, "wght": 500}),     # headings: sturdier thin strokes, survives phones
    "sans": (2, {"wdth": 100, "wght": 450}),
    "bold": (2, {"wdth": 100, "wght": 600}),
}

def pairs(font, names):
    out = {}
    if "GPOS" not in font: return out
    g = font["GPOS"].table
    idx = {i for f in g.FeatureList.FeatureRecord if f.FeatureTag == "kern" for i in f.Feature.LookupListIndex}
    for i in sorted(idx):
        seen = set()
        for st in g.LookupList.Lookup[i].SubTable:
            if st.LookupType == 9: st = st.ExtSubTable
            if st.LookupType != 2: continue
            cov = set(st.Coverage.glyphs)
            for a in names:
                if a not in cov: continue
                if st.Format == 1:
                    recs = {r.SecondGlyph: r.Value1 for r in st.PairSet[st.Coverage.glyphs.index(a)].PairValueRecord}
                    for b in names:
                        if b in recs and (a, b) not in seen:
                            seen.add((a, b)); out[a, b] = out.get((a, b), 0) + (getattr(recs[b], "XAdvance", 0) or 0)
                else:
                    c1 = st.ClassDef1.classDefs.get(a, 0)
                    for b in names:
                        if (a, b) in seen: continue
                        seen.add((a, b))
                        v = st.Class1Record[c1].Class2Record[st.ClassDef2.classDefs.get(b, 0)].Value1
                        out[a, b] = out.get((a, b), 0) + ((getattr(v, "XAdvance", 0) or 0) if v else 0)
    return {k: v for k, v in out.items() if v}

data = {}
for face, (arg, axes) in FACES.items():
    font = instantiateVariableFont(TTFont(sys.argv[arg]), axes)
    k = 1000 / font["head"].unitsPerEm
    cmap, gs = font.getBestCmap(), font.getGlyphSet()
    chars = {c: cmap[ord(c)] for c in CHARS if ord(c) in cmap}
    rev = {}
    for c, n in chars.items(): rev.setdefault(n, []).append(c)
    glyphs = {}
    for c, n in chars.items():
        pen = SVGPathPen(gs, ntos=lambda v: str(round(v)))
        rec = DecomposingRecordingPen(gs); gs[n].draw(rec)
        rec.replay(TransformPen(pen, (k, 0, 0, -k, 0, 0)))
        glyphs[c] = [round(gs[n].width * k), pen.getCommands()]
    kern = {x + y: round(v * k) for (a, b), v in pairs(font, set(rev)).items() for x in rev[a] for y in rev[b] if round(v * k)}
    data[face] = {"glyphs": glyphs, "kern": kern}
    print(face, len(glyphs), "glyphs", len(kern), "kerns; missing:", "".join(c for c in CHARS if c not in glyphs))
out = Path(__file__).with_name("glyphs.json")
out.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print(out.stat().st_size // 1024, "KB")
