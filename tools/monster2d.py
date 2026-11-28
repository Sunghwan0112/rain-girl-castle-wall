"""A side-view monster drawn straight in 2D - no 3D model: one design, then sheets of four frames drawn from it, cut and stood on one
ground line. PAID (OpenAI, through SpriteCast's charpipe.gpt): a design about $0.06, a sheet about $0.10.

    python monster2d.py design NAME STYLE.png "what it is"            -> art/NAME/design.png
    python monster2d.py sheet  NAME KIND HEIGHT "the four moments"     -> art/NAME/KIND-drawn.png, assets/monsters/NAME-KIND.png (+ .json)
    python monster2d.py cut    NAME KIND HEIGHT [top]                  (free: the drawn sheet cut again; top: frames hung from their tops)
    python monster2d.py walk-guide NAME [N]                            (free: a four-legged monster's walk as N stick skeletons -> art/NAME/walk-guide.png)
    python monster2d.py walk   NAME HEIGHT [N]                         -> the monster drawn on those skeletons: art/NAME/walk-drawn.png, assets/monsters/NAME-move.png
    python monster2d.py fit    NAME MANNEQUIN.json                     (free: the mannequin's walk rendered with THIS monster's leg length and build -> prints its RENDERS folder)
    python monster2d.py mannequin-guide NAME RENDERS [N]               (free: the guide from a plain mannequin's rendered walk instead - RENDERS/walk-east-<k>.png)
    python monster2d.py walk   NAME HEIGHT N RENDERS                   -> the monster drawn on the mannequin's poses
    python monster2d.py walk-cut NAME HEIGHT [N]                       (free: the drawn walk cut again)

HEIGHT: how tall the FIRST frame is in the game, px - every frame of the sheet is scaled by the same number, so a squashed frame stays
squashed; 0: the scale the monster's last sheet was cut at (a second sheet of the same monster). Each frame is stood on the bottom of its cell (the game lifts a hopping monster itself) and centred on its own middle."""
import json, os, sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage
sys.path.insert(0, os.path.expanduser('~/Desktop/spritecast/skills/spritecast/scripts'))
import charpipe as CP, charlib as CL          # noqa: E402
import creature as CR                         # noqa: E402  (its cut-out: the paper shut in between limbs goes too)
G = Path(__file__).resolve().parent.parent; ART = G / 'art'; OUT = G / 'assets/monsters'
STYLE = ("in exactly the drawing style of image {n}: an anime film illustration with natural, realistic proportions - the same thin, fine dark line, the same smooth soft "
         "shading with gentle gradients and natural highlights, the same clear but natural colours and believable materials. A finished illustration: not a cartoon mascot, "
         "not chibi, no thick outline, not pixel art, not a 3D render")


def design(name, style, what):
    d = ART / name; d.mkdir(parents=True, exist_ok=True)
    P = (f"Image 1 is the heroine of a side-scrolling game, shown for her DRAWING STYLE only. Draw a MONSTER for the same game {STYLE.format(n=1)}: {what} "
         "ONE monster, whole, seen from the side and FACING RIGHT, in the middle of the picture, small enough that there is white all round it. "
         "A creature of a gentle fantasy world, drawn seriously as a real living thing with believable anatomy and materials - not a mascot, not a sticker, no emoji face; not gory or horrible either. Plain pure white background, no ground, no shadow, no text, no frame, and nothing of image 1 in the picture.")
    (d / 'design-prompt.txt').write_text(P); c = CP.gpt(P, [style], d / 'design.png', '1024x1024'); print(f'design: {d / "design.png"}  ${c:.2f}')


def figures(im):
    """the drawn figures of a sheet, left to right: [x0, x1] of each run of columns with something in it"""
    m = CL.white_key(im); col = m.sum(0) > 2; out = []; x = 0
    while x < len(col):
        if col[x]:
            s = x
            while x < len(col) and col[x]: x += 1
            if out and s - out[-1][1] < 14: out[-1][1] = x
            else: out.append([s, x])
        x += 1
    return [b for b in out if b[1] - b[0] > 24], m


def cut(name, kind, height, top=False):
    d = ART / name; im = Image.open(d / f'{kind}-drawn.png').convert('RGB'); bs, m = figures(im)
    if len(bs) != 4:                                  # figures that touch: four equal cells instead
        print(f'cut: {len(bs)} figures found, not 4 - cut as four equal cells'); bs = [[i * im.width // 4, (i + 1) * im.width // 4] for i in range(4)]
    fr = []
    for x0, x1 in bs:
        c = im.crop((x0, 0, x1, im.height)); f = CR.cut_out(c, CR.key(c)); fr.append(f.crop(f.getbbox()))
    sc = d / 'scale.txt'                              # HEIGHT 0: the scale of this monster's sheet cut before (its frames are one size with those)
    k = height / fr[0].height if height else float(sc.read_text()); sc.write_text(repr(k)); fr = [f.resize((max(1, round(f.width * k)), max(1, round(f.height * k))), Image.LANCZOS) for f in fr]
    cw = max(f.width for f in fr) + 4; ch = max(f.height for f in fr) + 4; strip = Image.new('RGBA', (cw * 4, ch), (0, 0, 0, 0))
    for i, f in enumerate(fr): strip.alpha_composite(f, (i * cw + (cw - f.width) // 2, 2 if top else ch - 2 - f.height))       # (top: a thing that floats hangs from its top - its rain falls under it)
    OUT.mkdir(parents=True, exist_ok=True); strip.save(OUT / f'{name}-{kind}.png', optimize=True)
    (OUT / f'{name}-{kind}.json').write_text(json.dumps({'cell': [cw, ch], 'n': 4, 'align': 'top' if top else 'bottom', 'sizes': [list(f.size) for f in fr]}))
    print(f'cut: {OUT / f"{name}-{kind}.png"}  cell {cw}x{ch}, frames {[f.size for f in fr]}')


def sheet(name, kind, height, what):
    d = ART / name; guide = d / 'guide.png'
    g = Image.new('RGB', (1536, 1024), 'white'); g.save(guide)
    P = (f"Image 2 is a monster of a side-scrolling game. Image 1 is the blank sheet to draw on. Draw the SAME monster FOUR times in ONE ROW, side by side with clear white "
         f"space between them, read left to right - four moments of one animation: {what} "
         "It is the same monster in all four: the same colours, the same face and markings, the same drawing style and line as image 2, the same size "
         "(only its shape changes as said), all four FACING RIGHT, their lowest points on one level line across the sheet. Each one whole, none touching another or the "
         "sheet's edge. Plain pure white background: no ground, no shadow, no lines, no numbers, no text.")
    (d / f'{kind}-prompt.txt').write_text(P); c = CP.gpt(P, [guide, d / 'design.png'], d / f'{kind}-drawn.png', '1536x1024'); print(f'sheet: {d / f"{kind}-drawn.png"}  ${c:.2f}')
    cut(name, kind, height)


# ---- a four-legged walk, posed by a skeleton ------------------------------------------------------------------------------------------
# No 3D model, nothing rendered: the animal's build is read off its design (where its feet stand, its back, its belly), a walk is worked
# out for legs of that length - SpriteCast's animal gait (render_char.html quadPose): the lateral sequence, left hind, left fore, right
# hind, right fore a quarter of a step apart, each paw on the ground for 62% of the step - and each moment is drawn as a stick skeleton.
# The drawing model is shown the sticks and the design, and draws the animal on the sticks.
PHASE = {'LH': 0.0, 'LF': 0.25, 'RH': 0.5, 'RF': 0.75}; STANCE = 0.62; GRID = {4: (4, 1), 6: (3, 2), 8: (4, 2)}; SHEET = (1536, 1024)


def build(name):
    """the design's build in its own picture's px (it faces right; y down): ground, feet, back, belly, joints at rest, bone lengths"""
    m = CL.white_key(Image.open(ART / name / 'design.png').convert('RGB')); ys, xs = np.nonzero(m); x0, x1, y0, y1 = int(xs.min()), int(xs.max()) + 1, int(ys.min()), int(ys.max()) + 1; H = y1 - y0
    foot = m[y1 - max(4, round(H * 0.035)):y1].any(0); runs = []; x = 0
    while x < len(foot):
        if foot[x]:
            s = x
            while x < len(foot) and foot[x]: x += 1
            if runs and s - runs[-1][1] < 6: runs[-1][1] = x
            else: runs.append([s, x])
        x += 1
    c = [(a + b) / 2 for a, b in runs]
    if len(c) < 2: sys.exit(f'build: {len(c)} feet found on the ground in art/{name}/design.png - it must stand on four legs, seen from the side')
    g = max(range(len(c) - 1), key=lambda i: c[i + 1] - c[i]); hx, fx = float(np.mean(c[:g + 1])), float(np.mean(c[g + 1:])); L = fx - hx
    col = np.nonzero(m[:, round((hx + fx) / 2)])[0]; back, belly = float(col.min()), float(col.max()); D = belly - back; G = float(y1); leg = G - belly
    nose = np.array([x1 - 1.0, float(np.nonzero(m[:, x1 - 3])[0].mean())]); hd = m[:, round(fx + 0.12 * L):]; ey = int(np.nonzero(hd.any(1))[0].min()); ear = np.array([fx + 0.12 * L + float(np.nonzero(hd[ey])[0].mean()), float(ey)])
    tl = m[:, :max(x0 + 4, round(hx - 0.12 * L))]; ty = int(np.nonzero(tl.any(1))[0].max()); low = np.array([float(np.nonzero(tl[ty])[0].mean()), float(ty)])      # the tail: behind the hind feet -
    tip = (np.array([x0 + 2.0, float(np.nonzero(m[:, x0 + 2])[0].mean())]) + low) / 2                                       # its end between its rearmost and its lowest point
    lp, lm = 0.30 * leg, 0.44 * leg                                   # the fore pastern with its paw; the hind foot from the hock down
    S = np.array([fx + 0.06 * L, back + 0.55 * D]); E0 = np.array([fx - 0.05 * L, belly - 0.04 * D]); W0 = np.array([fx - lp * np.sin(np.radians(12)), G - lp * np.cos(np.radians(12))])
    P = np.array([hx + 0.16 * L, back + 0.34 * D]); K0 = np.array([hx + 0.27 * L, belly - 0.02 * D]); H0 = np.array([hx - lm * np.sin(np.radians(20)), G - lm * np.cos(np.radians(20))])
    return dict(box=(x0, y0, x1, y1), G=G, hx=hx, fx=fx, L=L, back=back, D=D, leg=leg, lp=lp, lm=lm, S=S, P=P, nose=nose, ear=ear, tip=tip,
                a=float(np.linalg.norm(E0 - S)), b=float(np.linalg.norm(W0 - E0)), f=float(np.linalg.norm(K0 - P)), t=float(np.linalg.norm(H0 - K0)), sweep=0.42 * leg, lift=0.15 * leg)


def two_bone(A, T, la, lb, side):
    """the middle joint of two bones la, lb from A to T, bent to `side` of the line from A to T (+1 or -1); T pulled in if out of reach"""
    d = T - A; n = float(np.linalg.norm(d)); r = min(n, (la + lb) * 0.995)
    if r < n: T = A + d * (r / n); d = T - A
    x = (la * la - lb * lb + r * r) / (2 * r); h = np.sqrt(max(0.0, la * la - x * x)); u = d / r; return A + u * x + np.array([-u[1], u[0]]) * h * side, T


def skeleton(B, ph):
    """the joints at `ph` of the step (0-1): {leg: [points from the body down to the toe]}, and the body's lines"""
    out = {}
    for name, off in PHASE.items():
        t = (ph + off) % 1; fore = name[1] == 'F'; base = B['fx'] if fore else B['hx']
        if t < STANCE: u = t / STANCE; x = base + B['sweep'] * (0.5 - u); y = B['G']; s = 0.0
        else: s = (t - STANCE) / (1 - STANCE); x = base + B['sweep'] * (-0.5 + 0.5 - 0.5 * np.cos(np.pi * s)); y = B['G'] - B['lift'] * np.sin(np.pi * s); u = 1.0
        toe = np.array([x, y]); f = np.sin(np.pi * s)
        if fore:                    # the pastern stands a little forward on the ground and folds back as the paw is carried
            th = np.radians(12 - 62 * f); W = toe + B['lp'] * np.array([-np.sin(th), -np.cos(th)]); E, W = two_bone(B['S'], W, B['a'], B['b'], 1); out[name] = [B['S'], E, W, W + (toe - W)]
        else:                       # the hock behind the toes on the ground, coming over them as the leg leaves it, ahead of them as it is carried
            th = np.radians(20 - 14 * u * (1 - f) - 50 * f); K_, Hk = two_bone(B['P'], toe + B['lm'] * np.array([-np.sin(th), -np.cos(th)]), B['f'], B['t'], -1); out[name] = [B['P'], K_, Hk, Hk + B['lm'] * np.array([np.sin(th), np.cos(th)])]
    bob = np.array([0, 0.012 * B['leg'] * np.cos(4 * np.pi * ph)]); L, D, back = B['L'], B['D'], B['back']
    croup = np.array([B['hx'] + 0.08 * L, back + 0.10 * D]) + bob; withers = np.array([B['fx'] - 0.06 * L, back + 0.10 * D]) + bob; skull = B['nose'] + np.array([-0.36 * L, -0.03 * (B['G'] - B['box'][1])])
    root = croup; v = B['tip'] - root; a = np.radians(3 * np.sin(2 * np.pi * ph)); R = np.array([[np.cos(a), -np.sin(a)], [np.sin(a), np.cos(a)]])
    tail = [root, root + R @ (v * 0.45 + np.array([-0.04 * L, -0.05 * L])), root + R @ R @ v]
    return out, dict(spine=[croup, withers], hip=[croup, B['P'] + bob * 0], shoulder=[withers, B['S']], neck=[withers, skull], head=[skull, B['nose']], ear=[skull, B['ear']], tail=tail)


def cells(n):
    c, r = GRID[n]; cw, ch = SHEET[0] // c, SHEET[1] // r; return [(i % c * cw, i // c * ch, cw, ch) for i in range(n)]


def placing(B, n):
    """design px -> sheet px in a cell: the scale, and where the body's middle and the ground fall in the cell"""
    x0, y0, x1, y1 = B['box']; _, _, cw, ch = cells(n)[0]; k = min((cw - 76) / (x1 - x0), (ch - 80) / (y1 - y0)); mid = (x0 + x1) / 2; return k, mid, ch - 30


def walk_guide(name, n=8):
    from PIL import ImageDraw
    B = build(name); k, mid, gy = placing(B, n); g = Image.new('RGB', SHEET, 'white'); d = ImageDraw.Draw(g); RED, BLUE, BLACK = (214, 40, 40), (40, 110, 220), (20, 20, 20)
    for i, (cx, cy, cw, ch) in enumerate(cells(n)):
        to = lambda p: (cx + cw / 2 + (p[0] - mid) * k, cy + gy + (p[1] - B['G']) * k)
        def bones(pts, col, w=7):
            q = [to(p) for p in pts]; d.line(q, fill=col, width=w, joint='curve')
            for x, y in q: d.ellipse([x - w * 0.9, y - w * 0.9, x + w * 0.9, y + w * 0.9], fill=col)
        legs, body = skeleton(B, i / n)
        for nm in ('LH', 'LF'): bones(legs[nm], BLUE)                 # it faces right: its left legs are the far ones
        for part in body.values(): bones(part, BLACK)
        for nm in ('RH', 'RF'): bones(legs[nm], RED)
    d_ = ART / name; g.save(d_ / 'walk-guide.png'); adv = B['sweep'] / STANCE
    (d_ / 'walk-guide.json').write_text(json.dumps({'n': n, 'by': 'sticks', 'ground': gy, 'advance': adv * k, 'ref': (B['box'][3] - B['box'][1]) * k})); print(f'walk guide: {d_ / "walk-guide.png"}  {n} moments, one step carries it {adv:.0f} px of its design ({adv / (B["box"][3] - B["box"][1]):.2f} of its height)')
    return B


def paw_slide(fr, n):
    """how far ONE whole step carries a mannequin, px: its near fore paw (the red of each frame split into hind leg and fore leg by x; the fore leg's lowest part) goes from
    where it is set down to where it is lifted while it is on the ground - STANCE of the step - so the whole step is that travel / STANCE. (The paw does not slide back evenly,
    it swings on the shoulder: frame-to-frame differences gave 75 px and 161 px for one and the same walk.)"""
    xs = []
    for f in fr:
        a = np.asarray(f.convert('RGBA')).astype(int); ys, xx = np.nonzero((a[..., 3] > 128) & (a[..., 0] > a[..., 2] + 60)); cut = (xx.min() + xx.max()) / 2
        for _ in range(8): cut = (xx[xx < cut].mean() + xx[xx >= cut].mean()) / 2
        ys, xx = ys[xx >= cut], xx[xx >= cut]; xs.append(float(xx[ys > ys.max() - 6].mean()))
    return (max(xs) - min(xs)) / STANCE


def fit(name, mannequin):
    """FREE: a mannequin's walk rendered again with THIS monster's proportions - its legs, the depth of its body and the carriage of its head read off its
    design, each as a ratio to the distance between its fore and hind feet. MANNEQUIN: the mannequin's SpriteCast project (.json - an animal with
    "mannequin": true, its model made) -> <its folder>/fit-NAME/render"""
    import subprocess
    B = build(name); L = B['L']; f = {'leg': round(B['leg'] / L, 3), 'body': round(B['D'] / L, 3), 'nose_up': round((B['back'] - B['nose'][1]) / L, 3), 'nose_out': round((B['nose'][0] - B['fx']) / L, 3)}
    src = Path(mannequin).expanduser().resolve(); s = json.loads(src.read_text()); model = src.parent / s['name'] / 'model/model.glb'
    s.update(name=f'fit-{name}', fit=f, model_glb=str(model), mannequin=True); spec = src.parent / f'fit-{name}.json'; spec.write_text(json.dumps(s, indent=1)); print(f'fit: {name} {f}')
    subprocess.run([sys.executable, os.path.expanduser('~/Desktop/spritecast/skills/spritecast/scripts/charpipe.py'), 'render', str(spec)], check=True)
    return src.parent / f'fit-{name}' / 'render'


def mannequin_guide(name, renders, n=8):
    """the guide from a plain mannequin's walk (SpriteCast: an animal project with "mannequin": true, rendered in the side view) - RENDERS/walk-east-<k>.png"""
    fr = [Image.open(Path(renders) / f'walk-east-{k}.png').convert('RGBA') for k in range(n)]; bb = [f.getbbox() for f in fr]
    x0 = min(b[0] for b in bb); y0 = min(b[1] for b in bb); x1 = max(b[2] for b in bb); y1 = max(b[3] for b in bb); _, _, cw, ch = cells(n)[0]
    k = min((cw - 60) / (x1 - x0), (ch - 80) / (y1 - y0)); gy = ch - 30; g = Image.new('RGB', SHEET, 'white')
    for f, (cx, cy, _, _) in zip(fr, cells(n)):
        c = f.crop((x0, y0, x1, f.getbbox()[3])); c = c.resize((round(c.width * k), round(c.height * k)), Image.LANCZOS); g.paste(c, (cx + (cw - c.width) // 2, cy + gy - c.height), c)     # (each frame's own lowest point on the ground)
    d = ART / name; g.save(d / 'walk-guide.png'); adv = paw_slide(fr, n) * k
    (d / 'walk-guide.json').write_text(json.dumps({'n': n, 'by': 'mannequin', 'fitted': Path(renders).parent.name.startswith('fit-'), 'ground': gy, 'advance': adv, 'ref': None})); print(f'walk guide: {d / "walk-guide.png"}  {n} moments of the mannequin, one step carries it {adv:.0f} px of the sheet')


def walk_cut(name, height, n=8):
    """the drawn walk cut by the guide's cells: every frame keeps its place in its cell (the body does not jump about), its lowest point on the ground"""
    d = ART / name; im = Image.open(d / 'walk-drawn.png').convert('RGB'); info = json.loads((d / 'walk-guide.json').read_text()); gy = info['ground']
    if im.size != SHEET: im = im.resize(SHEET, Image.LANCZOS)
    fr = []
    for cx, cy, cw, ch in cells(n):
        c = im.crop((cx, cy, cx + cw, cy + ch)); m = CR.key(c); lab, cnt = ndimage.label(m)                # (a neighbour's tail or nose come over the cell's edge: only the biggest thing is the frame)
        if cnt > 1: m = lab == 1 + int(np.argmax(ndimage.sum(m, lab, range(1, cnt + 1))))
        f = CL.defringe(Image.fromarray(np.dstack([np.asarray(c), (m * 255).astype(np.uint8)]))); bb = f.getbbox()
        fr.append((f, bb)); print(f'  frame {len(fr)}: stands {bb[3] - gy:+d} px from the guide\'s ground, middle {((bb[0] + bb[2]) / 2 - cw / 2):+.0f} px from the cell\'s, {bb[3] - bb[1]} px tall')
    x0 = min(b[0] for _, b in fr); x1 = max(b[2] for _, b in fr); top = max(b[3] - b[1] for _, b in fr); k = height / (info['ref'] or (fr[0][1][3] - fr[0][1][1])); (d / 'scale.txt').write_text(repr(k))
    cw2, ch2 = round((x1 - x0) * k) + 4, round(top * k) + 4; strip = Image.new('RGBA', (cw2 * n, ch2), (0, 0, 0, 0))
    for i, (f, bb) in enumerate(fr):
        c = f.crop((x0, bb[1], x1, bb[3])); c = c.resize((max(1, round(c.width * k)), max(1, round(c.height * k))), Image.LANCZOS); strip.alpha_composite(c, (i * cw2 + 2, ch2 - 2 - c.height))
    OUT.mkdir(parents=True, exist_ok=True); strip.save(OUT / f'{name}-move.png', optimize=True)
    (OUT / f'{name}-move.json').write_text(json.dumps({'cell': [cw2, ch2], 'n': n, 'align': 'bottom', 'advance': round(info['advance'] * k, 1)}))
    print(f'cut: {OUT / f"{name}-move.png"}  cell {cw2}x{ch2}, {n} frames, one step carries it {info["advance"] * k:.0f} px in the game')


def walk_prompt(n, by, fitted=False):
    c, r = GRID[n]; rows = f"in {r} row{'s' if r > 1 else ''} of {c} - {n} moments of one walking step, read left to right{', top row first' if r > 1 else ''}"
    end = (f"It is the same monster in all {n}: the same colours, the same markings, the same drawing style and line as image 2, the same size - only its legs change, and its tail a little. "
           "{none} Each one whole, none touching another or the sheet's edge. Plain pure white background: no ground, no shadow, no lines, no numbers, no text.")
    if by == 'sticks':
        return (f"Image 1 is a POSE SHEET: the SKELETON of one four-legged animal drawn as sticks {n} times, {rows}. In every skeleton it faces RIGHT: BLACK is its spine, neck, head (the nose "
                "at the right end), one ear and its tail; RED is the two legs on the side nearest the viewer; BLUE is the two legs on the far side, half hidden behind the body. The dots are "
                f"joints: a leg bends only there. Image 2 is a monster of a side-scrolling game. Draw the monster of image 2 {n} times - one on each skeleton, at that skeleton's place and size "
                "on the sheet, in exactly that skeleton's pose: each leg lies along its sticks and bends at its dots, each paw is exactly where its stick ends (a paw that is off the ground in "
                "the skeleton is off the ground by as much), the back lies along the black spine, the head is where the black head is, the tail hangs as the black tail does. The red legs are "
                "drawn in front of the body; the blue legs behind it and a little darker. " + end.format(none="DRAW NONE OF THE STICKS OR DOTS and nothing red or blue: the finished sheet shows only the monsters."))
    return (f"Image 1 is a POSE SHEET: a plain MANNEQUIN of a four-legged animal shown {n} times, {rows}. It has no fur and no face - it shows only the pose. In every one it faces RIGHT. Its two "
            "legs on the side NEAREST the viewer are RED; its two legs on the FAR side are BLUE (half hidden behind the body and the near legs); the rest of it is grey. Image 2 is a monster of "
            f"a side-scrolling game. Draw the monster of image 2 {n} times - one in place of each mannequin, at that mannequin's place and size on the sheet, in exactly that mannequin's pose: "
            "every leg where the mannequin's leg of the same colour is and bent as it is bent, each paw exactly where the mannequin's paw is (a paw that is off the ground in the mannequin is "
            "off the ground by as much), the back, the chest, the neck and the head where the mannequin's are. The legs that are red on the mannequin are drawn in front of the body; those "
            "that are blue behind it and a little darker. "
            + ("The mannequin has been given this monster's own proportions: its legs are exactly as LONG as the mannequin's legs, its body as deep, its back at the same height - "
               "do not make the legs longer or shorter than the mannequin's. " if fitted else "")
            + "It is the monster of image 2 with its own build, its own head and face, its own coat and markings - and its own TAIL, as in image 2, swaying a little from frame to "
            "frame (the mannequin has no tail). "
            + end.format(none="NOTHING of the mannequin shows in the finished sheet: none of its grey, red or blue, none of its smooth bare shape - only the monsters."))


def walk(name, height, n=8, renders=None):
    """PAID (one sheet): the monster drawn on the guide - stick skeletons built from its design, or (renders given) a mannequin's rendered walk"""
    mannequin_guide(name, renders, n) if renders else walk_guide(name, n); d = ART / name
    P = walk_prompt(n, 'mannequin' if renders else 'sticks', json.loads((d / 'walk-guide.json').read_text()).get('fitted', False))
    (d / 'walk-prompt.txt').write_text(P); cost = CP.gpt(P, [d / 'walk-guide.png', d / 'design.png'], d / 'walk-drawn.png', f'{SHEET[0]}x{SHEET[1]}'); print(f'walk: {d / "walk-drawn.png"}  ${cost:.2f}')
    walk_cut(name, height, n)

if __name__ == '__main__':
    a = sys.argv[1:]
    if a[:1] == ['design'] and len(a) == 4: design(a[1], a[2], a[3])
    elif a[:1] == ['sheet'] and len(a) == 5: sheet(a[1], a[2], float(a[3]), a[4])
    elif a[:1] == ['cut'] and len(a) in (4, 5): cut(a[1], a[2], float(a[3]), a[4:] == ['top'])
    elif a[:1] == ['walk-guide'] and len(a) in (2, 3): walk_guide(a[1], int(a[2]) if len(a) > 2 else 8)
    elif a[:1] == ['walk'] and len(a) in (3, 4, 5): walk(a[1], float(a[2]), int(a[3]) if len(a) > 3 else 8, a[4] if len(a) > 4 else None)
    elif a[:1] == ['fit'] and len(a) == 3: print(fit(a[1], a[2]))
    elif a[:1] == ['mannequin-guide'] and len(a) in (3, 4): mannequin_guide(a[1], a[2], int(a[3]) if len(a) > 3 else 8)
    elif a[:1] == ['walk-cut'] and len(a) in (3, 4): walk_cut(a[1], float(a[2]), int(a[3]) if len(a) > 3 else 8)
    else: sys.exit(__doc__)
