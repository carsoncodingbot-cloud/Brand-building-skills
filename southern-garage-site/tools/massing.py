"""Exact-scale massing renders of each catalog size (feet). Pure geometry -> PNG. Used as the layout reference
for the cover photos so door sizes, spacing and proportions come from numbers, not from a guess.
usage: python3 massing.py <outdir>"""
import sys, math
import numpy as np
from PIL import Image, ImageDraw

SS = 2; W, H = 1536, 1024; CW, CHH = 4200, 2800   # big canvas, cropped to the building afterwards
CH = (78, 78, 80); BLK = (22, 22, 24); ROOF = (176, 186, 196); WHT = (242, 242, 240); SLAB = (190, 188, 182); SKY = (214, 226, 238); GRD = (150, 160, 128)

def cam(eye, target, fov=38):
    eye = np.array(eye, float); f = np.array(target, float) - eye; f /= np.linalg.norm(f)
    r = np.cross(f, [0, 0, 1]); r /= np.linalg.norm(r); u = np.cross(r, f)
    k = 2900 * SS
    def proj(p):
        d = np.array(p, float) - eye; z = d @ f
        return (CW * SS / 2 + k * (d @ r) / z, CHH * SS / 2 - k * (d @ u) / z)
    return proj, eye

def render(w, l, h, layout, eye_dir, out, pitch=3 / 12, dw=10, dh=10):
    """Building: x 0..w is the front gable end (y=0), y 0..l runs back. Right side wall is x=w, left is x=0."""
    side = 'R' if eye_dir[0] > 0 else 'L'
    ridge = h + (w / 2) * pitch
    span = max(w, l * 0.72)
    dist = span * 1.55 + 26
    tgt = (w / 2, l * 0.36, h * 0.42)
    eye = (tgt[0] + eye_dir[0] * dist, tgt[1] - eye_dir[1] * dist, 6.2)
    proj, E = cam(eye, tgt, fov=40)
    im = Image.new('RGB', (CW * SS, CHH * SS), SKY); d = ImageDraw.Draw(im)
    hz = proj((tgt[0] + (tgt[0] - eye[0]) * 400, tgt[1] + (tgt[1] - eye[1]) * 400, 0))[1]
    d.rectangle([0, hz, CW * SS, CHH * SS], fill=GRD)
    P = lambda pts, c: d.polygon([proj(p) for p in pts], fill=c)
    # slab apron: 1 ft proud all round, plus a 20 ft drive in front of the roll-up doors
    if layout['doors'] == 'front': P([(-1, -22, 0), (w + 1, -22, 0), (w + 1, l + 1, 0), (-1, l + 1, 0)], SLAB)
    else:
        xs = (w, w + 22) if side == 'R' else (-22, 0)
        P([(-1, -1, 0), (w + 1, -1, 0), (w + 1, l + 1, 0), (-1, l + 1, 0)], SLAB); P([(xs[0], -1, 0), (xs[1], -1, 0), (xs[1], l + 1, 0), (xs[0], l + 1, 0)], SLAB)
    X = w if side == 'R' else 0
    # side wall (far-to-near safe: single convex box, draw side then front)
    def wall_side():
        P([(X, 0, 0), (X, l, 0), (X, l, h), (X, 0, h)], CH); P([(X, 0, 0), (X, l, 0), (X, l, 3), (X, 0, 3)], BLK)
        for z in np.arange(1, h, 1.0): d.line([proj((X, 0, z)), proj((X, l, z))], fill=(60, 60, 62) if z > 3 else (10, 10, 12), width=SS)
        for a, b, top in layout.get('side', []): P([(X, a, 0), (X, b, 0), (X, b, top), (X, a, top)], WHT); frame([(X, a, 0), (X, a, top), (X, b, top), (X, b, 0)])
    def frame(pts):
        d.line([proj(p) for p in pts], fill=BLK, width=SS * 3)
    def wall_front():
        P([(0, 0, 0), (w, 0, 0), (w, 0, h), (w / 2, 0, ridge), (0, 0, h)], CH); P([(0, 0, 0), (w, 0, 0), (w, 0, 3), (0, 0, 3)], BLK)
        for z in np.arange(1, ridge, 1.0):
            x0 = 0 if z <= h else (z - h) / pitch; d.line([proj((x0, 0, z)), proj((w - x0, 0, z))], fill=(60, 60, 62) if z > 3 else (10, 10, 12), width=SS)
        for a, b, top in layout.get('front', []): P([(a, 0, 0), (b, 0, 0), (b, 0, top), (a, 0, top)], WHT); frame([(a, 0, 0), (a, 0, top), (b, 0, top), (b, 0, 0)])
    # roof plane on the visible side, with 1 ft overhang
    def roof():
        xe = w + 0.6 if side == 'R' else -0.6
        P([(xe, -0.6, h - 0.15), (xe, l + 0.6, h - 0.15), (w / 2, l + 0.6, ridge), (w / 2, -0.6, ridge)], ROOF)
        for y in np.arange(0, l + 0.1, 3.0): d.line([proj((xe, y, h - 0.15)), proj((w / 2, y, ridge))], fill=(150, 160, 170), width=SS)
    roof(); wall_side(); wall_front()
    # trim: corners, eave, rake
    for a, b in [((X, 0, 0), (X, 0, h)), ((X, l, 0), (X, l, h)), ((w - X, 0, 0), (w - X, 0, h)), ((0, 0, h), (w / 2, 0, ridge)), ((w, 0, h), (w / 2, 0, ridge)), ((X, 0, h), (X, l, h))]:
        d.line([proj(a), proj(b)], fill=BLK, width=SS * 4)
    pts = [proj(q) for q in [(0, 0, 0), (w, 0, 0), (0, l, 0), (w, l, 0), (0, 0, h), (w, 0, h), (0, l, h), (w, l, h), (w / 2, 0, ridge), (w / 2, l, ridge)]]
    x0, x1 = min(q[0] for q in pts), max(q[0] for q in pts); y0, y1 = min(q[1] for q in pts), max(q[1] for q in pts)
    cw = max((x1 - x0) / 0.80, (y1 - y0) / 0.46 * 1.5); ch = cw / 1.5
    cx = (x0 + x1) / 2; top = y1 - ch * 0.70
    im = im.crop((int(cx - cw / 2), int(top), int(cx + cw / 2), int(top + ch))).resize((W, H), Image.LANCZOS); im.save(out); return im

FRONT = lambda w, dw, dh, gap: {'doors': 'front', 'front': [((w - 2 * dw - gap) / 2, (w - 2 * dw - gap) / 2 + dw, dh), ((w + gap) / 2, (w + gap) / 2 + dw, dh)], 'side': [(7, 10, 7)]}
def SIDE(l, first, gap, wgap): a = first; b = a + 10 + gap; c = b + 10 + wgap; return {'doors': 'side', 'side': [(a, a + 10, 10), (b, b + 10, 10), (c, c + 3, 7)]}
SPEC = {
  '30x35':  (30, 35, 12, FRONT(30, 10, 10, 4), (0.62, 0.78)),
  '30x40':  (30, 40, 12, SIDE(40, 5, 5, 3.5), (0.80, 0.60)),
  '30x50':  (30, 50, 12, SIDE(50, 7, 6, 5), (0.80, 0.60)),
  '30x60':  (30, 60, 12, FRONT(30, 10, 10, 4), (0.66, 0.75)),
  '30x70':  (30, 70, 12, SIDE(70, 10, 9, 7), (0.82, 0.57)),
  '30x100': (30, 100, 12, FRONT(30, 10, 10, 4), (0.70, 0.71)),
  '40x60':  (40, 60, 14, FRONT(40, 12, 12, 6), (0.62, 0.78)),
}
if __name__ == '__main__':
    out = sys.argv[1]
    for k, (w, l, h, lay, ed) in SPEC.items():
        n = math.hypot(*ed); render(w, l, h, lay, (ed[0] / n, ed[1] / n), f'{out}/m{k}.png'); print(k)
