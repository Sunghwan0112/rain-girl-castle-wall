# Rain Girl - The Castle Wall

**[한국어](README.ko.md)**

A side-scrolling hunting game whose every picture - the heroine in three looks, five monsters, three townspeople, the wall and the country behind
it - was made with **[SpriteCast](https://github.com/Sunghwan0112/spritecast)** in about a day - an example of what you can build with it.

![play: the rain girl walks past the gate guard and the herbalist, whose name plates open; she cuts a puddle twice with water flying, levels up to 5 and puts on a knight's armour, then walks on and cuts again](docs/play.gif)

**[▶ Play in the browser](https://sunghwan0112.github.io/rain-girl-castle-wall/)** - arrows, **X** jump, **Z** cut. No install, no account: post your score and you are on the board below.

[![The Castle Wall's leaderboard: this month's best ten and the best three ever, redrawn every half hour](leaderboard.svg)](https://sunghwan0112.github.io/rain-girl-castle-wall/)

## The pictures

| | how it was made | pictures |
|---|---|---|
| **The heroine, in three looks** - walk, stand, two cuts with water, the wind-up and the way back, jump, a cut from the air, ladder climb, grab | drawn on SpriteCast's girl mannequin, with no 3D model of her: one set of guides drawn three times - a raincoat and umbrella, a knight (level 5), a grander knight with a longer sword (level 10) | a design, a walk and 9 moves a look |
| ... struck, worn out | sheets of four moments, drawn from each look | 2 sheets a look |
| **Five monsters** - stone wolf, boar, stag, puddle, storm cloud | one design each, a walk drawn on a mannequin's poses, a sheet for being struck | 15 pictures |
| **Three townspeople** - guard, herbalist, boy | one design each, a walk drawn on a bald mannequin's poses | 6 pictures |
| **The board** - the castle wall, sky, far country, ground, ladders, ledges, props | painted in 2D; the wall drawn over its own 3D model (a Tripo model made from words, seen from the side) | 7 pictures |

Nothing that moves has a 3D model of its own - not even the heroine now: the mannequins come with SpriteCast. Only the wall and the
lanterns have theirs (Tripo).

## How

### A monster's walk: one design, a mannequin, eight frames

A plain grey dog comes with SpriteCast - no coat, no face, every leg its own colour: the near ones red (fore) and yellow (hind), the far
ones blue and green. The image model is given the mannequin's walk and one design, and draws the design in each pose. The stone wolf's
eight frames put every leg on the mannequin's leg of its colour, their middles within 8 pixels of the mannequin's.

![the dog mannequin's walk above, the stone wolf drawn on it below](docs/made-wolf.png)

**The mannequin takes the design's build first.** Drawn on the dog as it was, a short-legged boar and a long-legged stag both came out
with a dog's legs. So the design's leg length, body depth and neck are read off its picture and the mannequin is stretched to them
(free) - and each keeps its own shape:

![a boar and a stag: the design, the walk on the dog as it was, the walk on the dog given their proportions](docs/made-fit.png)

![the stone wolf, the boar and the stag walking, each at its own step](docs/made-walks.gif)

In the game a walk's frame is read off the **distance walked**, so paws stay where they are set down at any speed - the boar's
charge included.

### People, the same way

A bald man, woman and child, each arm and leg its own colour. The design is drawn standing as the mannequin stands, then walking on its poses: the guard's cloak,
buckles and keys and the herbalist's braid, satchel and skirt hem stay the same through all eight frames.

![a bald man and woman mannequin walking, and the guard and the herbalist drawn on their poses](docs/made-people.png)

![the guard and the herbalist walking, the rain girl beside them for size](docs/made-people.gif)

### The heroine: on the girl mannequin, in three looks

She was first drawn over a 3D model of her own. Now she is drawn on SpriteCast's girl mannequin like everyone else: its walk, and
Mixamo's moves carried onto it - a downward cut, a backhand, a jump, a ladder - with a magenta stick in its hand for her umbrella or
sword, and the poses between two moves made from them. The drawing follows the mannequin's pose and its proportions, so the same
guides drawn three times give three looks that move exactly alike; she puts on the next at levels 5 and 10. One facing is drawn and
the other is its mirror; the water of a cut is worked out from the stick's own path in 3D, so it leaves the tip where the tip is.

![the plain 3D mannequin walking and cutting, and Rain Girl drawn on it three times - a raincoat, a knight, a grander knight - every move the same](docs/levelup.gif)

Struck and worn out are sheets of four moments, drawn from each look:

![struck and thrown back in four moments; worn out and sitting down in four - in each of her three looks](docs/made-heroine-2d.png)

### Small things that make it a place

- Whoever stands on the ground or the wall-walk stands *in* its top face, not on its far edge; grass blades cross in front of feet.
- The wall is one picture drawn over its own 3D model, seen from the side like everyone on it: the walk runs in front of the battlements, the tower
  rises behind it on its corbels ([`tools/wallguide.py`](tools/wallguide.py)). Drawn over grey blocks it came out flat. The lanterns too
  are drawn over their own 3D model, seen from the front like the wall.
- Up on a tower she is behind its front parapet, which goes see-through while she is there. On a ladder she is in front of it; the rails
  above a ledge are in front of whoever stands on it. A ladder or a barrel stands in the grass as she does, its foot behind the blades.
- The barrels can be stood on. The rope starts with a knot where it is tied, its knots even down to its frayed end.
- Every cut-out goes through an AI cut-out, so no white paper is left between legs, rungs or brackets.
- Lanterns warm whoever passes; lightning; banners that hang as cloth; mist; water dripping from the ledges - all code, no pictures.
- The sound effects are made by the game - no sound files. The four songs (the title, the wall, from round 3 on, and a sung one for
  the end) were made with Suno; each loops on its own, its end laid over its start.

## The game

- **Arrows** move and climb, **X** (or space) jumps, **Z** cuts - **Z** again for the second cut, **Z** in the air for the cut from above.
- **Down + X** drops through a ledge. Under a hanging ladder: jump and hold **up**.
- Catch all twelve inside the round's 100 seconds and the wall wakes again, stronger: more health, a harder touch, quicker, and more
  of them elite (bigger, gold-framed). No two are alike. Sooner or later she is worn out - how far she got is the score.
- **M**: sound off and on.

### The leaderboard

![the title with the boards](docs/title.png)

This month's best ten and the best three ever. [`ranking.js`](ranking.js) talks to Supabase - the same table of scores as
[Rain Girl](https://github.com/Sunghwan0112/rain-girl)'s, each row labelled with its game, this game's board a view of its own rows
([`supabase/schema.sql`](supabase/schema.sql): anyone may read and add, nobody may change; what a score may be is checked by the
database). When the board cannot be reached, it is kept in the player's own browser.

## Run it yourself

Any static web server in this folder (`python3 -m http.server`), then open the page. The specs the monsters and townspeople were made
from are in [`creatures/`](creatures); the tools that painted the board in [`tools/`](tools).

**Laying it out by hand**: `python3 tools/leveledit.py`, then open http://127.0.0.1:8794/index.html?edit. **E** switches between editing
and playing. Drag the platforms (the line feet stand on), ladders, the rope, lanterns, banners, barrels, bushes, where the monsters start
and where the townspeople pace; paint what goes in front of the characters and turns see-through, and cut holes in the wall (the arrow
slits) - a brush, an eraser and polygons, mirrored across the middle. **Ctrl+S** saves `level.json` and the two masks; each save keeps
the version before it in `level-backups/`.

## Licence

The code is MIT; the art and the name are not - see [LICENSE](LICENSE).
