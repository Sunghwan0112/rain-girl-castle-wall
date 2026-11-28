"""The wall's 3D model, from its own drawing (Tripo). PAID: about 30 Tripo credits (40 if it comes back uncoloured and is coloured again).

    python tools/wall3d.py views          -> art/wall3d/tripo/front.png, back.png  (free: the drawn wall on white, and its mirror for the back)
    python tools/wall3d.py model [--yes]  -> art/wall3d/tripo/wall.glb             (PAID)

The wall was first drawn over a guide of blocks at the game's sizes (art/wall3d/wall3.json, seen from the side like the characters) - but a flat grey
guide gives the image model no light to model the stone by, and the drawing came out flat: no relief, no cast shadows. So that drawing is made
a 3D model (the same proportions, since it is the same silhouette), and the MODEL - lit, its tops lighter than its faces - is the guide
the wall is drawn over the second time (art/wall3d/wall4.json, isoprop.py render / draw / finish)."""
import os, sys, argparse, urllib.request
from pathlib import Path
from PIL import Image, ImageOps
sys.path.insert(0, os.path.expanduser('~/Desktop/spritecast/skills/spritecast/scripts'))
import charpipe as CP          # noqa: E402
G = Path(__file__).resolve().parent.parent; A = G / 'art/wall3d'; T = A / 'tripo'
ap = argparse.ArgumentParser(); ap.add_argument('step', choices=['views', 'model']); ap.add_argument('--yes', action='store_true'); args = ap.parse_args()
T.mkdir(exist_ok=True)
if args.step == 'views':
    s = Image.open(A / 'wall3/sprite.png').convert('RGBA'); side = max(s.size) + 160          # (the drawing seen from the side, 6 degrees from above: the one whose proportions the game's platforms follow)
    f = Image.new('RGBA', (side, side), (255, 255, 255, 255)); f.alpha_composite(s, ((side - s.width) // 2, (side - s.height) // 2)); f = f.convert('RGB')
    f.save(T / 'front.png'); ImageOps.mirror(f).save(T / 'back.png'); print('views:', T / 'front.png', f.size, '- and back.png, its mirror')
else:
    if not args.yes: sys.exit('model: Tripo multiview-to-model from front.png and back.png, about 30 Tripo credits (40 if it has to be coloured again) - not spent; --yes to make it')
    tok = {v: CP.upload(T / f'{v}.png', f'{v}.png', 'image/png') for v in ('front', 'back')}
    tid, t = CP.tripo_run('/generation/multiview-to-model', {'inputs': [{v: k} for v, k in tok.items()], 'model': 'v3.1-20260211', 'texture': True, 'pbr': False, 'face_limit': 80000})
    (T / 'task.txt').write_text(tid)
    for k, u in (t.get('output') or {}).items():
        if isinstance(u, str) and u.startswith('http'):
            (T / ('wall.glb' if 'model' in k else f'thumb-{k}.png')).write_bytes(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=600).read())
    print('model:', T / 'wall.glb', t.get('credits_consumed'), 'credits; grey:', CP.grey_texture(T / 'wall.glb'))
