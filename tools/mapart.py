"""The castle-wall board's pictures, drawn straight in 2D. PAID (OpenAI, through SpriteCast's charpipe.gpt): about $0.06-0.09 a picture.

    python mapart.py draw NAME          -> art/map/NAME.png  (one of PICTURES below: sky far stone ground tall plank small cap)
    python mapart.py cut                -> assets/map/*.png  (free: every drawn picture cut, cleared of its white and sized for the game)

A picture is a whole background, a texture that fills its frame (stone, ground), or a row of separate things on white - cut apart left
to right like a monster's frames (tools/monster2d.py). Sizes are the game's px (the girl is 144 px tall)."""
import os, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage
sys.path.insert(0, os.path.expanduser('~/Desktop/spritecast/skills/spritecast/scripts')); sys.path.insert(0, str(Path(__file__).resolve().parent))
import charpipe as CP, charlib as CL          # noqa: E402
from monster2d import figures, STYLE        # noqa: E402
G = Path(__file__).resolve().parent.parent; ART = G / 'art/map'; OUT = G / 'assets/map'; GIRL = G / 'art/style-girl.png'
S1 = "Image 1 is the heroine of a side-scrolling game, shown for her DRAWING STYLE only - nothing of her is in the picture. "
BG = ("painted like the background art of an anime film, to stand behind the heroine of image 1: realistic materials in natural soft light, fine painted texture, "
      "clean and detailed, with no dark outlines - not a cartoon, not pixel art, not a photograph")
ROW = (" Each thing whole and separate, with clear white space between them and round them, none touching another or the picture's edge, all seen "
       "straight from the side (a side-scrolling game's flat view, no perspective, not from above). Plain pure white background: no ground, no shadows, no labels, no text.")
THING = ("painted with realistic materials in natural soft overcast light, with fine painted texture and clean edges, in the manner of the background art of an anime film - "
         "not a cartoon, no thick dark outlines, not pixel art, not a photograph")
PICTURES = {
    'sky': ('1536x1024', S1 + f"Paint the SKY behind that game's world, {BG}: a rainy-day sky filling the whole picture from edge to edge - layered rain clouds in soft blue-greys, heavier and "
            "darker toward the top, with paler luminous gaps where the light comes through, and faint veils of far rain slanting down. Only sky and cloud: no land, no horizon, no birds, no sun. "
            "Soft, low in contrast and a little pale, so that characters in front of it stand out."),
    'far': ('1536x1024', S1 + f"Paint the FAR LANDSCAPE behind that game's castle wall, {BG}: a wide view across rainy country, seen level from a height, filling the LOWER HALF of the picture "
            "from the left edge to the right edge and down to the bottom edge. Farthest, a long range of mountains, pale blue-grey in the rain haze; in front of them wooded hills, darker and "
            "greener; on one hill a small walled castle town with slate roofs and a few towers, tiny and far away; nearest, along the bottom, dark wet forest and meadows. Every part of the "
            "land is clearly darker than white - no white mist, no white snow, no white water. ABOVE the skyline of the mountains the picture is plain pure white with nothing in it (the sky is "
            "added later): the skyline is a clean edge against the white. No characters, no text, nothing near the viewer."),
    'stone': ('1536x1024', S1 + f"Paint a flat WALL TEXTURE for that game, {BG}: the face of an old castle wall of large cut grey stone blocks laid in even level rows (about eight rows; "
              "the blocks of a row are of different lengths and the joints of one row do not sit above those of the next), seen exactly square-on, filling the WHOLE picture from edge to edge - "
              "no sky, no ground, no top or bottom of the wall, no windows, no door. Wet from rain under an overcast sky: even soft light, no cast shadows, no bright spots. Cool blue-grey stone, "
              "each block a little different in tone, worn rounded edges, narrow dark mortar joints, fine weathering - faint stains running down, a few hairline cracks, small patches of moss in "
              "some joints. Evenly detailed all over, with no single feature that stands out (it is repeated as a tile). Muted and a little dark: the characters stand in front of it."),
    'ground': ('1536x1024', S1 + f"Paint the GROUND of that game as one long strip seen exactly from the side, {BG}: across the MIDDLE of the picture, from the left edge to the right edge, "
               "a level band of wet meadow grass - natural grass with fine blades of uneven length, darker at the roots, a few small wild flowers and clover leaves in it, wet with rain - growing "
               "on a thick layer of dark wet earth with small stones and fine roots in it, which runs down to the bottom edge of the picture. The grass's top line is level and straight across "
               "the whole width (the blades rise only a little above it). Above the grass: plain pure white, nothing."),
    'tall': ('1536x1024', S1 + f"Paint FOUR separate things for that game's castle map in ONE ROW, {THING}, each standing upright and as tall as it can be in the picture: "
             "FIRST a plain wooden LADDER of weathered timber, tall and narrow, with two straight side rails and twelve evenly spaced rungs - the spaces between the rungs are empty, pure white; "
             "SECOND a thick hanging hemp climbing ROPE, straight, with six knots evenly spaced down it and a frayed end at the bottom; THIRD an arched oak castle DOOR with iron bands and an iron "
             "ring handle, set in a frame of blue-grey stone blocks; FOURTH a long narrow BANNER of heavy cloth hanging from a short wooden pole, deep blue with a yellow raindrop on it, its "
             "bottom end cut in a swallowtail." + ROW),
    'plank': ('1536x1024', S1 + f"Paint ONE thing for that game's castle map, {THING}: a long, straight wooden SCAFFOLD WALKWAY seen exactly from the side, lying level across the picture - "
              "a deck of thick weathered timber planks about fourteen times as long as it is thick, wet from rain, with a rope lashing near each end, held up by three evenly spaced "
              "triangular wooden brackets under it. It reaches almost from the left edge to the right edge." + ROW),
    'small': ('1536x1024', S1 + f"Paint FOUR separate things for that game's castle map in ONE ROW, {THING}: FIRST a square battlement block (a merlon) of weathered blue-grey castle stone, "
              "built of a few cut stones with narrow joints, a little taller than wide, with a flat coping stone on top and a little moss; SECOND a wrought-iron wall LANTERN on a short bracket, "
              "its glass glowing warm yellow; THIRD an old oak BARREL with iron hoops, rain water brimming at its top; FOURTH a low leafy BUSH, wet with rain, with a few small blue flowers." + ROW),
    'cap': ('1536x1024', S1 + f"Paint ONE thing for that game's castle map, {THING}: the stone COPING of a castle wall-walk seen exactly from the side - one long, straight, level course of "
            "flat blue-grey stone slabs laid end to end (about ten slabs, with narrow joints between them), each about four times as long as it is thick, their top face flat and wet with rain, "
            "their front edge a little worn, with a thin line of shadow under the course. It lies level across the middle of the picture and reaches from the left edge to the right edge." + ROW),
}
SIZES = {'ladder': ('w', 54), 'rope': ('h', 350), 'door': ('h', 210), 'banner': ('h', 150), 'plank': ('w', 480), 'cap': ('w', 768), 'merlon': ('h', 56), 'lantern': ('h', 64), 'barrel': ('h', 74), 'bush': ('h', 62)}


def draw(name):
    size, P = PICTURES[name]; ART.mkdir(parents=True, exist_ok=True); (ART / f'{name}-prompt.txt').write_text(P)
    print(f'draw: {ART / (name + ".png")}  ${CP.gpt(P, [GIRL], ART / (name + ".png"), size):.2f}')


def keyed(im, box=None, holes=False):
    """a thing cut out of its white picture: the white joined to the picture's edge goes, and so does the paper SHUT IN by the thing (between a bracket and its deck, a
    ladder's rungs, a lantern's scroll) - paper being white as pure as the sheet's where SpriteCast's AI cut-out sees no thing (so a wet highlight, a pale cloth stay)"""
    if box: im = im.crop(box)
    m = CL.white_key(im); x = np.asarray(im.convert('RGB')).astype(int); paper = (x.min(2) >= 240) & (x.max(2) - x.min(2) < 12)
    seen = ndimage.binary_dilation(CL.ai_key(im), iterations=3) if CL._have_ort() and not holes else np.zeros_like(m)       # (holes: all of it, whatever the cut-out sees - a ladder is mostly gaps)
    hl, hn = ndimage.label(m & paper & ~seen)
    for r in np.nonzero(ndimage.sum(np.ones_like(hl), hl, range(1, hn + 1)) >= 10)[0]: m[hl == r + 1] = False
    a = Image.fromarray(np.dstack([np.asarray(im.convert('RGB')), (m * 255).astype(np.uint8)]))
    return CL.defringe(a.crop(a.getbbox()))


def sized(im, name):
    how, px = SIZES[name]; k = px / (im.width if how == 'w' else im.height); return im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)


def cut():
    OUT.mkdir(parents=True, exist_ok=True); done = []
    def save(im, n): im.save(OUT / f'{n}.png', optimize=True); done.append(f'{n} {im.size[0]}x{im.size[1]}')
    if (ART / 'sky.png').exists(): save(Image.open(ART / 'sky.png').convert('RGB'), 'sky')
    if (ART / 'stone.png').exists():                    # mirrored across and down: a tile that meets itself on every side
        s = Image.open(ART / 'stone.png').convert('RGB').resize((768, 512), Image.LANCZOS); t = Image.new('RGB', (1536, 1024))
        t.paste(s, (0, 0)); t.paste(s.transpose(Image.FLIP_LEFT_RIGHT), (768, 0)); t.paste(s.transpose(Image.FLIP_TOP_BOTTOM), (0, 512)); t.paste(s.transpose(Image.ROTATE_180), (768, 512)); save(t, 'stone')
    if (ART / 'ground.png').exists():                   # the strip from the grass's top down, mirrored across; white above it cleared
        im = Image.open(ART / 'ground.png').convert('RGB'); a = np.asarray(im).astype(int); white = (a.min(2) > 232) & ((a.max(2) - a.min(2)) < 18)
        rows = np.nonzero(white.mean(1) < 0.5)[0]; top = int(rows.min()) if len(rows) else 0; y0 = max(0, top - 60)
        m = ~white; m[top + 40:] = True; g = Image.fromarray(np.dstack([np.asarray(im), (m * 255).astype(np.uint8)])).crop((0, y0, im.width, min(im.height, y0 + 560)))
        g = g.resize((768, round(g.height * 0.5)), Image.LANCZOS); t = Image.new('RGBA', (1536, g.height), (0, 0, 0, 0)); t.paste(g, (0, 0)); t.paste(g.transpose(Image.FLIP_LEFT_RIGHT), (768, 0))
        save(t, 'ground'); print(f'  ground: the grass begins {round((top - y0) * 0.5)} px under the strip\'s top')
    if (ART / 'far.png').exists():                      # the land from its skyline down; the white above it cleared (a soft edge)
        im = Image.open(ART / 'far.png').convert('RGB'); a = np.asarray(im).astype(int); white = (a.min(2) > 238) & ((a.max(2) - a.min(2)) < 12)
        sky = np.cumprod(white, 0).astype(bool); sky[4:] |= sky[:-4]                 # (4 px into the land: the pale rim the white leaves along the skyline goes with the sky)
        al = Image.fromarray(((~sky) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2)); top = int(np.nonzero((~sky).any(1))[0].min())
        g = Image.fromarray(np.dstack([np.asarray(im), np.asarray(al)])).crop((0, max(0, top - 4), im.width, im.height)); save(g, 'far'); print(f'  far: {g.size}, its skyline {top} px down the picture')
    for src, names in (('tall', ['ladder', 'rope', 'door', 'banner']), ('small', ['merlon', 'lantern', 'barrel', 'bush']), ('plank', ['plank']), ('cap', ['cap'])):
        if not (ART / f'{src}.png').exists(): continue
        im = Image.open(ART / f'{src}.png').convert('RGB'); bs, _ = figures(im)
        if len(bs) != len(names): print(f'cut: {src}: {len(bs)} things found, {len(names)} wanted - LOOK at art/map/{src}.png'); continue
        for (x0, x1), n in zip(bs, names): save(sized(keyed(im, (max(0, x0 - 4), 0, min(im.width, x1 + 4), im.height), n in ('ladder', 'lantern')), n), n)
        if src == 'cap':                                # its two ends (their corners, the shadow under them) off: a course that meets itself when laid end to end
            c = Image.open(OUT / 'cap.png'); c.crop((14, 1, c.width - 14, c.height - 2)).save(OUT / 'cap.png', optimize=True)      # (and its top and bottom rows: half clear, pale - a dotted white line under it in the game)
    print('cut:', ', '.join(done))


if __name__ == '__main__':
    a = sys.argv[1:]
    if a[:1] == ['draw'] and len(a) == 2 and a[1] in PICTURES: draw(a[1])
    elif a == ['cut']: cut()
    else: sys.exit(__doc__ + '\n\nPICTURES: ' + ', '.join(PICTURES))
