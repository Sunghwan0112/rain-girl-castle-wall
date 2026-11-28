"""The castle wall's guide from its Tripo model, and the drawing over it cut into the game's wall picture.

    python tools/wallguide.py guide   -> art/wall3d/wall5/render.png + input.png (the guide the image model draws over), guide-check.png
    python ~/Desktop/spritecast/skills/spritecast/scripts/isoprop.py draw art/wall3d/wall5.json --yes     (PAID, ~$0.08)
    python tools/wallguide.py cut     -> assets/map/wall.png, and where it goes in the game (printed; game.js WALL_AT)

The model (art/wall3d/wall5.json: Tripo text-to-model, 20 credits) is a whole small castle: a short wall and a tower set back behind its
walk. Seen from the walk's side (yaw 90) the walk runs in front of the battlements and the tower rises behind it - as the game has them.
It was made short (the wall barely longer than the tower), and it stands a little crooked (its walk rises 3 % to the right, its foot
1 %). So, in 2D, before anything is drawn:
  1. Each column is moved and stretched so the crenels' sill and the foot are level (two lines measured on the render).
  2. It is mirrored: the tower on the left, the light (rendered from the right) from the upper left, as on the rest of the board.
  3. The wall right of the tower is carried on to the board's middle by repeating one battlement period (crenel middle to crenel
     middle), and ends in a crenel's middle, where the board's right half - its mirror - begins.
  4. The door of the model's other side (yaw 270) goes on the wall's foot under the tower, where the gate was.
One render pixel is one game pixel (the walk to the ground: 387 px in both)."""
import json, sys, os
from pathlib import Path
import numpy as np
from PIL import Image, ImageOps
sys.path.insert(0, os.path.expanduser('~/Desktop/spritecast/skills/spritecast/scripts'))
G = Path(__file__).resolve().parent.parent; D = G / 'art/wall3d/wall5'
FEET = 31                      # the walk: where feet stand, px under the crenels' sill - the middle of its flagstones (12, the sill's own foot,
                               # stood everyone on the back parapet's step, 19 px above the walk: the user saw it)
ROOF = 140                     # the tower's roof, in the cut picture's rows: behind its front parapet, under the crenels' sill (112)
FRONT_TOP, CREN_SILL = 57, 112 # the front parapet: from its merlons' caps; the crenels between them open down to their sill
CRENELS = [(150, 167), (227, 257), (312, 337)]   # the front row's crenels (picture columns): open, so what stands on the roof shows through
GAME_FEET, MID = 600, 1600     # the wall-walk's y in the game; the board's middle (the right half is the left one mirrored)


def outline(a):
    al = a[..., 3] > 128; xs = np.nonzero(al.any(0))[0]
    top = np.array([np.nonzero(al[:, x])[0].min() if al[:, x].any() else -1 for x in range(a.shape[1])])
    bot = np.array([np.nonzero(al[:, x])[0].max() if al[:, x].any() else -1 for x in range(a.shape[1])])
    return xs.min(), xs.max(), top, bot


def level(a):
    """every column moved and stretched so the crenels' sill (fitted on the crenels' tops) and the foot are two level lines"""
    x0, x1, top, bot = outline(a)
    cols = [x for x in range(x0 + 100, x0 + 430) if top[x] > 270]                       # crenels: the outline's top drops to the sill there
    ps = np.polyfit(cols, top[cols], 1); feet = [x for x in range(x0 + 120, x1 - 60)]; pb = np.polyfit(feet, bot[feet], 1)
    xr = x0 + 250; S, B = np.polyval(ps, xr), np.polyval(pb, xr)
    out = np.zeros_like(a); ys = np.arange(a.shape[0], dtype=float)
    for x in range(a.shape[1]):
        s, b = np.polyval(ps, x), np.polyval(pb, x)
        src = np.where(ys <= S, ys - S + s, s + (ys - S) * (b - s) / (B - S))         # above the sill: moved; under it: stretched to the foot
        i = np.clip(np.round(src).astype(int), 0, a.shape[0] - 1); out[:, x] = np.where(((src >= 0) & (src < a.shape[0]))[:, None], a[i, x], 0)
    print(f'level: sill {ps[0]:+.4f} px/px, foot {pb[0]:+.4f}; now at y {S:.1f} and {B:.1f}')
    return out, S, B


def guide():
    a, S, B = level(np.asarray(Image.open(D / 'render-yaw90.png').convert('RGBA')))
    m = np.ascontiguousarray(a[:, ::-1]); x0, x1, top, bot = outline(m)
    # the crenels right of the tower (mirrored): runs of columns whose top is the sill
    cren = [x for x in range(x0, x1) if abs(top[x] - S) < 6]; runs = []
    for x in cren:
        if runs and x - runs[-1][1] <= 2: runs[-1][1] = x
        else: runs.append([x, x])
    mids = [(r0 + r1) / 2 for r0, r1 in runs if r1 - r0 > 12 and r0 > x0 + 420]; print('crenels (middle x):', [round(c) for c in mids])
    c0, c1 = round(mids[0]), round(mids[1]); P = c1 - c0                               # one battlement period, crenel middle to crenel middle
    end = c1 + P * round((MID - 10 - c1) / P)                                            # (the wall carried on, in whole periods, to the crenel nearest
                                                                                        # x 1590: the image then starts near the game's x 10 and the tower stands where it stood)
    W = end + 1; out = np.zeros((m.shape[0], W, 4), np.uint8); out[:, :c1] = m[:, :c1]
    for x in range(c1, W): out[:, x] = m[:, c0 + (x - c1) % P]
    # the door from the other side (yaw 270): its brown wood and the arch round it, mirrored for the light, on the wall's foot under the tower
    d = np.asarray(Image.open(D / 'render-yaw270.png').convert('RGBA')).astype(int); r_, g_, b_ = d[..., 0], d[..., 1], d[..., 2]
    wood = (r_ > g_ + 18) & (g_ > b_ + 8) & (d[..., 3] > 200); ys, xs = np.nonzero(wood)
    dx0, dx1, dy0, dy1 = xs.min(), xs.max(), ys.min(), ys.max(); pad = round((dx1 - dx0) * 0.28)
    _, _, _, dbot = outline(d.astype(np.uint8)); gap = dbot[(dx0 + dx1) // 2] - dy1                # how far above the model's foot the door's sill is
    door = Image.fromarray(d[dy0 - pad:dy1 + 1, dx0 - pad:dx1 + pad + 1].astype(np.uint8)); door = ImageOps.mirror(door)
    tx0, tx1 = x0 + 60, x0 + 470                                                        # (the tower's span, mirrored)
    cx = round((tx0 + tx1) / 2); g = Image.fromarray(out); g.alpha_composite(door, (cx - door.width // 2, round(B) - gap - (dy1 - dy0) - pad))
    g.save(D / 'render.png'); json.dump({'S': float(S), 'B': float(B), 'feet_y': float(S + FEET), 'P': int(P), 'end': int(end),
                                         'tower': [int(tx0), int(tx1)], 'door_x': int(cx)}, open(D / 'guide.json', 'w'), indent=1)
    import isoprop as IP; IP.model_input(D)                                             # the guide on magenta, as the image model gets it
    chk = Image.new('RGBA', g.size, (40, 44, 52, 255)); chk.alpha_composite(g); chk.save(D / 'guide-check.png')
    print(f'guide: {g.size}, period {P} px, the tower {tx0}-{tx1}, the door at {cx}; ends at {end} (a crenel middle) - {D / "guide-check.png"}')


def cut():
    import isoprop as IP
    j = json.load(open(D / 'guide.json')); g = Image.open(D / 'render.png').convert('RGBA'); bb = g.getbbox(); cw, ch = bb[2] - bb[0], bb[3] - bb[1]
    k = min(1536 * 0.84 / cw, 1024 * 0.84 / ch); w, h = round(cw * k), round(ch * k); ox, oy = (1536 - w) // 2, (1024 - h) // 2
    drawn = IP.drop_specks(IP.soft_key(Image.open(D / 'drawn.png'))).crop((ox, oy, ox + w, oy + h))
    drawn = drawn.convert('RGBa').resize((cw, ch), Image.LANCZOS).convert('RGBA')          # (resized premultiplied: straight, the clear pixels' black bled into the edge as a dotted line)
    q = np.asarray(drawn).copy(); q[q[..., 3] < 24] = 0; drawn = Image.fromarray(q)
    # the arrow slits were drawn see-through to the magenta paper. A clear hole shut in by stone is a slit: filled with a slit's dark, with
    # the magenta-tinted pixels round it. Tinted pixels on the OUTSIDE edge are the paper's fringe: cleared (filled dark, they were a
    # dotted line round every merlon). (Kept as it was when the user looked at it - other ways were tried and the user asked for this back;
    # holes of the user's own are cut in the editor, "구멍".)
    from scipy import ndimage
    q = np.asarray(drawn).astype(int); pink = (q[..., 0] - q[..., 1] > 14) & (q[..., 2] - q[..., 1] > 14) & (q[..., 3] > 0)
    clear = q[..., 3] < 128; lab, n = ndimage.label(clear); edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])))
    holes = clear & ~np.isin(lab, list(edge)); near = ndimage.binary_dilation(holes, iterations=2)
    slit = holes | (pink & near); q[slit] = (22, 24, 28, 255); q[pink & ~near] = 0
    print('cut: slits filled', int(slit.sum()), 'px; fringe cleared', int((pink & ~near).sum()), 'px'); drawn = Image.fromarray(q.astype(np.uint8))
    half = Image.new('RGBA', g.size); half.paste(drawn, bb[:2])
    half = half.crop((0, 0, j['end'], half.height))          # (the guide ends in a crenel's middle: the mirror joins there)
    board = Image.new('RGBA', (half.width * 2, half.height)); board.paste(half, (0, 0)); board.paste(ImageOps.mirror(half), (half.width, 0))
    bx = MID - half.width; by = GAME_FEET - round(j['S'] + FEET)
    board.save(G / 'assets/map/wall.png', optimize=True)
    # THE TOWER'S FRONT PARAPET, a picture of its own drawn in front of whoever stands on the roof (the user: "the monsters should be inside the
    # tower top, and its wall turn see-through when she climbs up"): its merlons from their caps, the parapet under the crenels down to the
    # roof - the crenels left open, so what stands there shows through them
    tx0, tx1 = j['tower']; fr = np.asarray(half).copy(); keep = np.zeros(fr.shape[:2], bool); keep[FRONT_TOP:ROOF, tx0:tx1] = True
    for c0, c1 in CRENELS: keep[:CREN_SILL, c0:c1] = False
    fr[~keep] = 0; front = Image.fromarray(fr).crop((tx0, FRONT_TOP, tx1, ROOF)); front.save(G / 'assets/map/wall-front.png', optimize=True)
    head = j['S'] + FEET; by = GAME_FEET - round(head)
    print(f'cut: assets/map/wall.png {board.size} at ({bx}, {by}) in the game; the tower {tx0 + bx}-{tx1 + bx}, its roof at y {ROOF + by}, the door at {j["door_x"] + bx}')
    print(f'cut: assets/map/wall-front.png {front.size} at ({tx0 + bx}, {FRONT_TOP + by}); mirrored for the right tower at ({2 * MID - (tx1 + bx)}, {FRONT_TOP + by})')




def slits():
    """the arrow slits as HOLES (assets/map/wall-holes.png, which the editor paints - "구멍"): the magenta shut in by stone on the drawing,
    with its blended rim, mapped onto the wall's picture and mirrored like it; added to what is painted there already. The picture itself
    keeps them shut, so a slit the user does not want open is filled again in the editor."""
    from scipy import ndimage
    j = json.load(open(D / 'guide.json')); g = Image.open(D / 'render.png').convert('RGBA'); bb = g.getbbox(); cw, ch = bb[2] - bb[0], bb[3] - bb[1]
    k = min(1536 * 0.84 / cw, 1024 * 0.84 / ch); w, h = round(cw * k), round(ch * k); ox, oy = (1536 - w) // 2, (1024 - h) // 2
    raw = np.asarray(Image.open(D / 'drawn.png').convert('RGB')).astype(int)
    mag = (raw[..., 0] - raw[..., 1] > 40) & (raw[..., 2] - raw[..., 1] > 40); lab, n = ndimage.label(mag)
    outside = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) | {0}
    slit = ndimage.binary_dilation(mag & ~np.isin(lab, list(outside)), structure=np.ones((3, 3)), iterations=1)
    slit = np.asarray(Image.fromarray((slit * 255).astype(np.uint8)).crop((ox, oy, ox + w, oy + h)).resize((cw, ch), Image.BILINEAR)) > 100
    half = np.zeros((g.size[1], g.size[0]), bool); half[bb[1]:bb[1] + ch, bb[0]:bb[0] + cw] = slit; half = half[:, :j['end']]
    full = np.concatenate([half, half[:, ::-1]], 1)
    out = G / 'assets/map/wall-holes.png'; have = np.asarray(Image.open(out).convert('RGBA'))[..., 3] > 0 if out.exists() else np.zeros_like(full)
    m = full | have; rgba = np.zeros(m.shape + (4,), np.uint8); rgba[m] = (255, 255, 255, 255); Image.fromarray(rgba).save(out, optimize=True)
    print(f'slits: {n - len(outside) + 1} on the drawing, {int(full.sum())} px as holes (both halves), {int(have.sum())} px painted before kept -> {out}')


if __name__ == '__main__':
    {'guide': guide, 'cut': cut, 'slits': slits}[sys.argv[1]]()
