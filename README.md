# Rain Girl - The Castle Wall

A small side-scrolling hunting game: a castle wall in the rain, and everything the rain has woken to catch - round after round, each stronger than the last.

![the game in play: the rain girl at the foot of the wall, townspeople by the gate, a stone wolf on the wall-walk](docs/play.png)

Made as the side-view example for [SpriteCast](https://github.com/Sunghwan0112/spritecast). The girl is a 3D-guided character set
(`"view": "side"`); the monsters and the townspeople have no 3D model of their own - each is one design, and its walk is drawn on the
poses of a plain mannequin (`creature.py`, specs in [`creatures/`](creatures)); the wall and the country behind it were painted in 2D.

## Play
- **Arrows** move and climb, **X** (or space) jumps, **Z** cuts - **Z** again for the second cut, **Z** in the air for the cut from above.
- **Down + X** drops through a ledge. Under a hanging ladder: jump and hold **up**.
- Catch all twelve inside the round's 100 seconds and the wall wakes again, stronger: more health, a harder touch, quicker, and more of them elite (bigger, gold-framed). No two are alike. Sooner or later she is worn out - how far she got is the score.
- **M**: sound off and on.

Run it yourself: any static web server in this folder (`python3 -m http.server`), then open the page.

## The leaderboard
![the title with this month's board](docs/title.png)

This month's best ten and the best three ever. [`ranking.js`](ranking.js) talks to a Supabase table
([`supabase/schema.sql`](supabase/schema.sql): anyone may read and add, nobody may change; what a score may be is checked by the
database). With no address in [`ranking-config.js`](ranking-config.js), or when the table cannot be reached, the board is kept in
the player's own browser.

## Licence
The code is MIT; the art and the name are not - see [LICENSE](LICENSE).
