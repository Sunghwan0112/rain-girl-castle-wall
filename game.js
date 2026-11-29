// Rain Girl - The Castle Wall: a side-scrolling hunting game made as an example for SpriteCast's side view ("view": "side").
// The girl is drawn straight in 2D on SpriteCast's girl mannequin (creature.py) - no 3D model of her - in three looks she puts on as she
// levels up: a raincoat and an umbrella, a knight's armour and sword, a grander knight's with a longer sword. One set of guides drawn three
// times, so every look moves the same. Each is SpriteCast's export for Phaser (assets/raingirl*/): walk, stand, the two cuts with their
// water, the wind-up and the way back, jump, the cut in the air, the ladder; struck and worn out drawn as sheets. The monsters (SpriteCast's creature.py - creatures/; the first three with tools/monster2d.py) and the board (tools/mapart.py)
// were drawn straight in 2D, with no 3D model of any of them.
import * as look1 from './assets/raingirl/raingirl.js'
import * as look2 from './assets/raingirl2/raingirl2.js'
import * as look3 from './assets/raingirl3/raingirl3.js'
import { Fx } from './fx.js'                 // rain, light, shadows, the water a cut knocks loose - drawn by the game, no pictures
import * as sound from './sound.js'          // the sounds, made by the game - no sound files
/* global Ranking */                         // the leaderboard (ranking.js, a plain script loaded before this one)

// THE PLACEMENTS - platforms (the line feet stand on), ladders and ropes, lanterns, props, where the monsters and townspeople are - come from
// level.json, laid out by hand in the editor (index.html?edit, served by tools/leveledit.py, which saves it). What is written below is used
// only when level.json cannot be read.
const LEVEL = await fetch('level.json', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).catch(() => null)
const EDIT = /[?&]edit\b/.test(location.search)

const W = 1280, H = 720, WORLD_W = 3200, WORLD_H = 1080
// THE BOARD. Every platform is stood on from above and passed through from below (down + jump drops through all but the ground).
const PLATFORMS = LEVEL?.platforms ?? [
  { x0: 0, x1: WORLD_W, y: 1000, kind: 'ground' },
  { x0: 620, x1: 1040, y: 800, kind: 'ledge' }, { x0: 1420, x1: 1880, y: 800, kind: 'ledge' }, { x0: 2260, x1: 2620, y: 800, kind: 'ledge' },
  { x0: 120, x1: 3080, y: 600, kind: 'walk' },                                         // the walkway along the top of the wall
  { x0: 120, x1: 480, y: 418, kind: 'tower' }, { x0: 2720, x1: 3080, y: 418, kind: 'tower' },          // (the towers' roofs: behind their front parapets)
]
// A ladder goes from `top` (a platform's height: stepped off onto it) down to `bottom`. One that ends above the floor under it is
// reached with a jump: jump, hold up, and she takes hold of it.
const LADDERS = LEVEL?.ladders ?? [
  { x: 700, top: 800, bottom: 1000 }, { x: 1650, top: 800, bottom: 1000 }, { x: 2440, top: 800, bottom: 1000 },
  { x: 980, top: 600, bottom: 744 }, { x: 1500, top: 600, bottom: 744 }, { x: 2540, top: 600, bottom: 744 },
  { x: 1250, top: 600, bottom: 940, rope: true },
  { x: 300, top: 418, bottom: 600 }, { x: 2900, top: 418, bottom: 600 },
]
// TOP_STEP: how far under a ladder's top (the platform's line) her feet point is when her lower foot leaves its top rung - the rung is 6 px
// under the line, and in the climbing frames her lower foot is drawn 4-13 px over the point. From there she steps onto the platform: climbing
// on, she showed the climbing pose with nothing under her feet (the user)
const TOP_STEP = 16
const SPEED = 230, JUMP = -560, GRAV = 1700, CLIMB = 150, BODY_W = 36, BODY_H = 118
const READY_SPEED = 1.8            // the wind-up before the first cut, played faster than it was packed (a game's attack must answer the key)
// A GAME IS ROUNDS. Everything on the wall is to be caught inside ROUND_S seconds; then it all wakes again, stronger - so every game ends, and
// how far she got is what the score says. With each round: more health, a harder touch, a quicker step, a bigger catch (STRONGER, per round
// after the first), and more of them ELITE - bigger, twice the health. No two are alike: each one's health and pace are its own (VARY).
const ROUND_S = 100, STRONGER = { hp: 0.32, touch: 0.2, speed: 0.07, exp: 0.2 }, ELITE = { chance: 0.09, most: 0.55, hp: 2, touch: 1.4, exp: 2.5, size: 1.18 }, VARY = [0.85, 1.2]
const AIR_SPEED = 1.25              // the cut in the air, played this much faster than it was packed
const HITSTOP = 70                 // ms everything holds still when a cut lands
// The cuts: the body frames (from 1) that hurt, the box they reach (px from her feet, x to the front), the damage.
const CUTS = {
  downward: { frames: [5, 6], box: [0, 175, -165, 12], dmg: [10, 14], push: 190 },
  backhand: { frames: [5, 6, 7], box: [-125, 175, -150, 12], dmg: [16, 22], push: 280 },
  jump_cut: { frames: [5, 6], box: [0, 175, -175, 24], dmg: [14, 19], push: 240 },       // the downward cut made in the air (Z during a jump)
}
// The monsters were drawn straight in 2D (tools/monster2d.py): two strips of four frames each - `move`, and `hurt` (struck, dizzy, coming
// apart, what is left). w, h: the body, for what touches it; move, hurt: the strips' cells (from the tool's json); top: a floating
// thing's frames hang from their tops (its rain falls under it), the others stand on their bottoms. n, step: a walk drawn on a mannequin's
// poses (tools/monster2d.py walk) - its frames, and the px one whole step carries it: the frame shown is read off how far it has walked,
// so its paws do not slide.
const MONSTERS = {
  blob: { art: 'puddle', w: 84, h: 50, hp: 30, touch: 6, exp: 5, speed: 70, move: [115, 128], hurt: [105, 80] },                 // a puddle that hops along the ground
  cloud: { art: 'cloud', w: 100, h: 60, hp: 22, touch: 8, exp: 8, speed: 45, move: [126, 117], hurt: [116, 97], top: true },   // a storm cloud that drifts over a ledge
  pup: { art: 'pup', w: 96, h: 84, hp: 60, touch: 12, exp: 15, speed: 34, move: [121, 108], hurt: [113, 104], n: 8, step: 39.2 },  // a wolf of mossy stone: slow, hard
  // drawn with SpriteCast's creature.py (creatures/*.json): the walk on a dog mannequin given each one's own leg length and build
// (the wolf's, the stag's and the boar's walks drawn again 2026-11-28 on the mannequin of four colours - every leg its own - straight from the side)
  boar: { art: 'boar', w: 100, h: 66, hp: 45, touch: 10, exp: 12, speed: 24, move: [121, 86], hurt: [92, 88], n: 8, step: 17.0 },      // a boar of wet leaves: when she comes near on its floor it stops, then runs at her
  stag: { art: 'stag', w: 64, h: 118, hp: 35, touch: 7, exp: 10, speed: 62, move: [110, 146], hurt: [111, 142], n: 8, step: 60.2 },  // a stag of rain mist: long-legged, quick
}
const SPAWNS = LEVEL?.spawns ?? [
  ['blob', 0, 900], ['boar', 0, 1480], ['blob', 0, 2080], ['stag', 0, 2820],
  ['cloud', 1, 830], ['cloud', 2, 1650], ['cloud', 3, 2440],
  ['pup', 4, 820], ['stag', 4, 1560], ['pup', 4, 2300], ['blob', 5, 300], ['blob', 6, 2900],
]
// DEPTH. The ground and the tops of the wall are seen a little from above: their pictures have a top face, and whoever stands on one stands
// ON that face - SINK px under the picture's top edge - not on its far edge. What belongs to the wall (door, battlements) stays at the far edge.
const SINK = { ground: 16, walk: 10, tower: 10, ledge: 6 }          // (ledge: feet stand 6 px into the plank's top face - on its edge they looked perched: the user)
const rnd = (a, b) => a + Math.random() * (b - a)
const FONT = '"Trebuchet MS", "Segoe UI", "Noto Sans", sans-serif', TITLE = 'Georgia, "Times New Roman", serif'
// HER LOOKS: from which level each is worn, its folder, how much further its sword reaches (px: the third's is a third longer), the px one whole
// step of its walk carries her (its frame is read off how far she has walked, as the townspeople's: at SPEED that is ~27 frames a second and her
// feet do not slide - the user chose it over 8 and 12, where they slid), and its
// two sheets of four moments (creature.py, as creatures/girl.json says them) - struck and thrown back; worn out and sitting down - their
// cells. Shown in place of her own frames; they face right.
const LOOKS = [
  { mod: look1, from: 1, dir: 'assets/raingirl/', reach: 0, step: 69.6, name: '', extra: { hurt: [90, 148], down: [68, 148] } },
  { mod: look2, from: 5, dir: 'assets/raingirl2/', reach: 0, step: 68.0, name: "KNIGHT'S ARMOUR", extra: { hurt: [85, 148], down: [77, 148] } },
  { mod: look3, from: 10, dir: 'assets/raingirl3/', reach: 24, step: 68.6, name: 'GRAND KNIGHT', extra: { hurt: [92, 148], down: [81, 148] } },
]
// The townspeople: each a design and a walk drawn on a bald mannequin's poses (creature.py). They pace a little, stand, and when she comes
// near they turn to her and say the next of their lines. cell, step: their walk strips' (the px one whole step carries them).
// (the guard's, the herbalist's and the boy's walks drawn again 2026-11-28 on the mannequin of four colours - every limb its own)
// (the steps measured again 2026-11-27 from the planted foot only - before, guard 83.7, herbalist 82.3, boy 44.2: their feet slid; boar 17, stag 61.1)
const NPCS = [
  { key: 'guard', title: 'ALDRIC  \u00b7  GATE GUARD', cell: [108, 191], step: 90.1, plat: 0, x: 410, x0: 365, x1: 470, speed: 34,
    lines: ['Three days of rain. The wall has woken up.', 'Mind the wolves up on the wall-walk.', 'The boar runs at whoever stands still. So do not.'] },
  { key: 'herbalist', title: 'MAREN  \u00b7  HERBALIST', cell: [101, 185], step: 88.6, plat: 0, x: 560, x0: 505, x1: 640, speed: 40,
    lines: ['Puddles hop. Clouds sulk. Catch them anyway.', 'A stag made of mist. Have you ever?', 'Bring me twenty and I will have rainwater for a year.'] },
  { key: 'boy', title: 'PIP', cell: [62, 125], step: 47.1, plat: 4, x: 230, x0: 170, x1: 420, speed: 52,
    lines: ['I climbed the ladder all by myself!', 'Jump, then hold UP - you can grab the high ladders.', 'Press Z in the air. Go on, try it!'] },
]
// The lights: each lantern's picture hangs from (x, y); its light is 34 px in and 44 px down. Four along the wall, and one each side of the two gates.
const LANTERNS = LEVEL?.lanterns ?? [[860, 700], [1320, 700], [2060, 700], [2640, 700], [196, 800], [356, 800], [2796, 800], [2956, 800]]
// barrels and bushes against the foot of the wall: [x, picture]
// the banners on the towers: [x, top] - each hangs as cloth from its pole at the top
const BANNERS = LEVEL?.banners ?? [[190, 430], [410, 430], [2790, 430], [3010, 430]]
const PROPS = LEVEL?.props ?? [[560, 'barrel'], [1150, 'bush'], [1960, 'bush'], [2180, 'barrel'], [2650, 'bush'], [60, 'bush'], [3140, 'bush']]
if (LEVEL?.npcs) for (const n of NPCS) Object.assign(n, LEVEL.npcs[n.key] || {})          // (where each stands and paces; their words stay here)
const KEYS = [[['\u2190', '\u2192'], 'move'], [['\u2191', '\u2193'], 'ladder'], [['X'], 'jump'], [['Z'], 'cut'], [['Z', 'Z'], 'second cut'], [['X', 'Z'], 'air cut'], [['\u2193', 'X'], 'drop down']]

class Board extends Phaser.Scene {
  constructor() { super('board') }
  preload() {
    for (const l of LOOKS) l.mod.preload(this, l.dir)
    for (const k of ['sky', 'far', 'wall', 'ground', 'ladder', 'rope', 'banner', 'plank', 'lantern', 'barrel', 'bush']) this.load.image(k, `assets/map/${k}.png`)
    this.load.image('wall-front-mask', 'assets/map/wall-front-mask.png'); this.load.image('wall-holes', 'assets/map/wall-holes.png')
    LOOKS.forEach((l, i) => { for (const [k, c] of Object.entries(l.extra)) this.load.spritesheet(`girl${i}-${k}`, `${l.dir}${k}.png`, { frameWidth: c[0], frameHeight: c[1] }) })
    for (const n of NPCS) { this.load.spritesheet(`npc-${n.key}-walk`, `assets/npc/${n.key}-walk.png`, { frameWidth: n.cell[0], frameHeight: n.cell[1] }); this.load.image(`npc-${n.key}-stand`, `assets/npc/${n.key}-stand.png`) }
    for (const d of Object.values(MONSTERS)) for (const s of ['move', 'hurt']) this.load.spritesheet(`m-${d.art}-${s}`, `assets/monsters/${d.art}-${s}.png`, { frameWidth: d[s][0], frameHeight: d[s][1] })
  }

  create() {
    document.getElementById('boot').textContent = ''
    for (const l of LOOKS) l.mod.create(this)
    this.fx = new Fx(this, W, H)
    this.drawBoard()
    this.keys = this.input.keyboard.addKeys({ left: 'LEFT', right: 'RIGHT', up: 'UP', down: 'DOWN' })
    // a tap is taken when the key goes down, not asked for each frame: a quick tap that is down and up inside one frame still counts
    this.tap = { jump: false, attack: false }
    for (const [k, what] of [['X', 'jump'], ['SPACE', 'jump'], ['Z', 'attack'], ['CTRL', 'attack']]) this.input.keyboard.on('keydown-' + k, (e) => { if (!e.repeat) this.tap[what] = true })
    this.p = { x: 240, y: 1000, vx: 0, vy: 0, facing: 'east', state: 'ground', on: PLATFORMS[0], ladder: null, drop: null, noGrab: 0,
      phase: null, queued: false, struck: new Set(), grabbing: false, land: 0, fell: 0, airCut: false, hit: 0, toward: 1, beaten: false, down: 0, hp: 100, maxhp: 100, hurt: 0, safe: 0, lv: 1, exp: 0, kills: 0 }
    // all her looks made at once, only the one she wears shown (this.girl): a level-up changes it between her moves (wear)
    this.girls = LOOKS.map((l) => l.mod.add(this, this.p.x, this.p.y, { depth: 50 })); this.girl = this.girls[0]; this.lookIx = this.wantLook = 0
    for (const g of this.girls.slice(1)) { g.body.setVisible(false); g.effect.setVisible(false); g.shadow.setVisible(false) }
    this.shadow = this.fx.shadow(); this.look = 0
    this.extra = this.rim(this.add.sprite(0, 0, 'girl0-hurt', 0).setDepth(50).setVisible(false)); for (const g of this.girls) this.rim(g.body)
    this.flash = 0; this.storm = rnd(5000, 9000); this.bolt = this.add.graphics().setDepth(-25)                 // (the bolt: in the sky, behind the wall)
    this.sheet = this.add.rectangle(0, 0, W, H, 0xdfeaff, 1).setOrigin(0).setScrollFactor(0).setDepth(880).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0)
    this.npcs = NPCS.map((n) => this.spawnNpc(n))
    this.input.keyboard.once('keydown', () => sound.start()); this.input.keyboard.on('keydown-M', () => sound.toggle())
    for (const g of this.girls) g.body.on('animationcomplete', () => { if (g !== this.girl) return; if (this.p.state === 'climb') this.p.grabbing = false; else this.attackStep() })
    this.monsters = SPAWNS.map(([type, plat, x]) => this.spawn(type, PLATFORMS[plat], x))
    this.camTarget = this.add.zone(this.p.x, this.p.y - 110, 1, 1)
    this.cameras.main.setBounds(0, 0, WORLD_W, WORLD_H).startFollow(this.camTarget, true, 0.12, 0.12)
    if (EDIT) import('./editor.js').then((m) => { this.editor = m.attach(this, { PLATFORMS, LADDERS, LANTERNS, BANNERS, PROPS, SPAWNS, NPCS, MONSTERS, WORLD_W, WORLD_H }) })
    this.buildHud()
    this.freeze = 0; this.mode = 'title'; this.run = { left: ROUND_S * 1000, score: 0, round: 1 }; this.showBoard(); sound.music('title')
    window.GAME = this
  }

  // ---- the board ------------------------------------------------------------------------------------------------------------------
  // Its pictures were drawn straight in 2D (tools/mapart.py): the sky, a stone texture that meets itself on every side, the ground strip,
  // and separate things - ladder, rope, door, banner, walkway, battlement block, lantern, barrel, bush. A ladder shorter than its
  // picture is the picture's top part; a walkway is the one picture made as long as its ledge.
  drawBoard() {
    this.cameras.main.setBackgroundColor('#a9bfd6')
    this.add.image(0, -40, 'sky').setOrigin(0).setScale(1.1).setScrollFactor(0.2, 0.3).setDepth(-30)
    // the country beyond the wall: seen over the battlements and past the wall's two ends, moving slower than the wall as she walks
    this.add.image(0, 1004, 'far').setOrigin(0, 1).setScale(1.25).setScrollFactor(0.3, 1).setDepth(-20).setTint(0xe4ecf4)
    const far = 1000 - SINK.ground + 3, top = SINK.walk                                                            // where the wall meets the ground; how far the copings rise over what is walked on
    // THE WALL IS ONE PICTURE, drawn over its own 3D model: a Tripo model made from words (a curtain wall with a tower set back behind its walk), seen
    // from the walk's side and lit from the upper left, levelled, mirrored, the wall carried on to the board's middle by repeating one battlement
    // period, the door of its other side put under the tower (tools/wallguide.py, art/wall3d/wall5.json); the right half is its mirror. Before:
    // a tile laid twice with a line down the corner, then drawings over grey blocks - from 12 degrees (seen from above beside characters seen from
    // the side), then from 6 (flat: a grey guide gives the image model no light to model the stone by).
    this.wallAt = [26, 278]; this.buildWallLive(); this.add.image(...this.wallAt, 'wall-live').setOrigin(0).setDepth(-10)
    this.buildFront()
    this.fx.shade(480, far, 2240, 170, true)                                                                         // darker where it meets the ground
    for (const tx of [120, 2720]) {
      this.fx.shade(tx, far, 360, 170, true, -8.9)
      // (either side of the tower's ladder; a rope of 9 points down its length: it hangs and stirs. A rope is placed by its MIDDLE: 75 px down, or its pole stood up among the battlements)
    }
    this.far = far; this.lanternVis = LANTERNS.map((q) => this.buildLantern(q)); this.bannerVis = BANNERS.map((q) => this.buildBanner(q)); this.propVis = PROPS.map((q) => this.buildProp(q)); this.makeBarrelTops()          // (against the wall, behind her)
    // the ground: its grass begins 30 px under the strip's top. In front of everyone, the blades of that same grass again, so that feet stand IN it
    this.add.tileSprite(0, 1000 - SINK.ground - 30, WORLD_W, 130, 'ground').setOrigin(0).setDepth(-6)
    // (only the blades' tips - the strip's first 34 rows, the last of them fading out: with the solid grass under them it was a second edge across the field)
    const src = this.textures.get('ground').getSourceImage(), blades = this.textures.createCanvas('ground-front', src.width, 34), c = blades.getContext()
    c.drawImage(src, 0, 0, src.width, 34, 0, 0, src.width, 34); c.globalCompositeOperation = 'destination-in'
    const fade = c.createLinearGradient(0, 0, 0, 34); fade.addColorStop(0, '#000'); fade.addColorStop(0.8, '#000'); fade.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = fade; c.fillRect(0, 0, src.width, 34); blades.refresh()
    this.add.tileSprite(0, 1000 - 27, WORLD_W, 34, 'ground-front').setOrigin(0).setDepth(60).setTilePosition(420, 0)
    for (const p of PLATFORMS) this.buildLedge(p)
    // the world is not still: mist lying over the grass, and the dark leaves of bushes nearer than everything, sliding past faster than the board
    const mist = this.textures.createCanvas('mist', 512, 150), mc = mist.getContext()
    for (let i = 0; i < 26; i++) { const x = rnd(0, 512), y = rnd(50, 120), r = rnd(40, 90), g = mc.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(225,235,245,0.5)'); g.addColorStop(1, 'rgba(225,235,245,0)')
      for (const dx of [-512, 0, 512]) { mc.fillStyle = g; mc.save(); mc.translate(dx, 0); mc.fillRect(x - r, y - r, r * 2, r * 2); mc.restore() } }
    // (four plain pictures a band, laid end to end across the screen and moved by hand: as one long tiled strip that slid, the whole 3200 px strip was
    // painted and sent to the graphics card again every frame - the game stuttered)
    mist.refresh(); this.mist = []
    for (const [y, alpha, depth, v] of [[880, 0.3, 56, 0.014], [500, 0.16, -8.5, -0.008]]) for (let i = 0; i < 4; i++) this.mist.push({ im: this.add.image(0, 0, 'mist').setOrigin(0).setAlpha(alpha).setDepth(depth).setScrollFactor(0), y, v, i, off: 0 })
    for (let x = 140; x < 3900; x += rnd(430, 640)) this.add.image(x, 1282 + rnd(0, 26), 'bush').setOrigin(0.5, 1).setScale(rnd(1.9, 2.5)).setFlipX(Math.random() < 0.5).setTint(0x0a1018).setAlpha(0.95).setScrollFactor(1.35).setDepth(220)
    for (const l of LADDERS) this.buildLadder(l)
  }

  // Each placed thing's pictures are made in one place and kept on it (`vis`), so the editor can move it and make them again.
  unbuild(vis) { for (const o of vis || []) { this.tweens.killTweensOf(o); o.destroy() } }
  // A LADDER'S PICTURE, in pieces drawn at different depths (a rope hangs from where it leads; a ladder's rails rise 12 px above it):
  //  - the rails above the platform it leads onto are IN FRONT of whoever stands there: it leans on that platform's front edge (the user:
  //    "why does she stick out in front of the ladder?");
  //  - where it crosses a painted front patch (a tower's parapet), in front of that patch (the user: "the ladder looks hidden by the wall");
  //  - the rest behind the characters and in front of the ground's picture. One that reaches the ground ends ON its line, where feet do, so the
  //    front blades cover its foot as they cover hers (the user: "the ladder in front of the second layer, as she stands" - it ran on past
  //    the line, its foot over the solid grass; drawn behind the ground's picture instead, it was hidden too much). Its rungs run on across cuts.
  buildLadder(l) {
    this.unbuild(l.vis)
    if (l.rope) return this.buildRope(l)
    const key = 'ladder', w = 54, y0 = l.top - 12, ground = PLATFORMS.find((q) => q.kind === 'ground')
    const y1 = Math.max(y0 + 8, ground && l.bottom >= ground.y - 2 ? ground.y : l.bottom)
    const onto = PLATFORMS.some((q) => Math.abs(q.y - l.top) < 3 && l.x >= q.x0 - 30 && l.x <= q.x1 + 30), cap = onto ? l.top + 4 : y0
    const fronts = (this.fronts || []).filter((f) => l.x + w / 2 > f.x0 && l.x - w / 2 < f.x1 && f.y1 > y0 && f.y0 < y1)
    const cuts = [...new Set([y0, y1, cap, ...fronts.flatMap((f) => [f.y0, f.y1])].filter((y) => y >= y0 && y <= y1))].sort((a, b) => a - b)
    const depth = (a, b) => (a < cap || fronts.some((f) => a >= f.y0 && b <= f.y1) ? 56 : -4)
    l.vis = []
    for (let k = 0; k + 1 < cuts.length; k++) { const a = cuts[k], b = cuts[k + 1]; if (b > a) l.vis.push(this.add.tileSprite(l.x, a, w, b - a, key).setOrigin(0.5, 0).setTilePosition(0, a - y0).setDepth(depth(a, b))) }
  }
  // A ROPE is one picture made for its length (the user: it looked broken in the middle - cut at any row and its frayed end put under it, its
  // twist did not run on): k whole stretches of knots (the source's rows 30-285, a knot every 51 px, from a knot - where it is tied at the
  // top, the user) and then the source's own last part (rows 30-350: five knots, the rope after the last, the frayed end). Every join falls
  // just before a knot, which hides it. It is stretched a little to fit (k chosen so the stretch is least).
  buildRope(l) {
    const ground = PLATFORMS.find((q) => q.kind === 'ground'), y1 = ground && l.bottom >= ground.y - 2 ? ground.y : l.bottom, R = Math.max(40, y1 - l.top)
    const k = Math.max(0, Math.round((R - 320) / 255)), H = 255 * k + 320, key = `rope-${k}`
    if (!this.textures.exists(key)) {
      const rs = this.textures.get('rope').getSourceImage(), c = this.textures.createCanvas(key, rs.width, H), g = c.getContext()
      for (let i = 0; i < k; i++) g.drawImage(rs, 0, 30, rs.width, 255, 0, i * 255, rs.width, 255)
      g.drawImage(rs, 0, 30, rs.width, 320, 0, k * 255, rs.width, 320); c.refresh()
    }
    l.vis = [this.add.image(l.x, l.top, key).setOrigin(0.5, 0).setDisplaySize(21, R).setDepth(-4)]
  }
  buildLedge(p) {           // a ledge is the one walkway picture made as long as it; the wall-walk and the tower roofs are in the wall's picture
    this.unbuild(p.vis); p.vis = []; if (p.kind !== 'ledge') return
    const k = (p.x1 - p.x0) / 480, s = SINK.ledge; p.vis = [this.add.image(p.x0, p.y - 3 * k - s, 'plank').setOrigin(0).setScale(k).setDepth(-5), this.fx.shade(p.x0 + 8, p.y + 14 - s, p.x1 - p.x0 - 16, 56)]
  }
  // a lantern seen from the front (its bracket comes toward us, art/lantern3d/): hung so that its glass is at the light's point, (x + 34, y + 44)
  // of where it is placed (the numbers kept from the side-view lantern before it, so level.json's places still hold)
  buildLantern(q) { const [x, y] = q; return [this.add.image(x + 34 - 12.5, y + 44 - 53, 'lantern').setOrigin(0, 0).setDepth(-8), ...this.fx.glow(x + 34, y + 44)] }
  // a banner is a rope of 9 points down its length, so that it hangs and stirs (updateWorld); a rope is placed by its MIDDLE: 75 px under its top
  buildBanner(q) { const [x, y] = q; return [this.add.rope(x, y + 75, 'banner', null, 9, false).setDepth(-8)] }
  // THE WALL'S FRONT: what stands in front of whoever is up on a tower - its front parapet - painted by hand as a mask over the wall's picture
  // (assets/map/wall-front-mask.png; in the editor, "투명 부분 칠하기"). Each painted patch is the wall's own pixels, drawn over the characters,
  // and goes see-through by itself while she is inside it (updateWorld). The editor hands its mask over as `frontMask` while it paints.
  // THE WALL'S HOLES: what is painted in the editor as "구멍" is cut out of the wall's picture - what is behind shows through (an arrow slit, a
  // breach). assets/map/wall-holes.png; the editor hands its canvas over as `holeMask` while it paints. The wall is drawn from 'wall-live'.
  buildWallLive() {
    const tx = this.textures, wall = tx.get('wall').getSourceImage(), W = wall.width, H = wall.height
    const live = tx.exists('wall-live') ? tx.get('wall-live') : tx.createCanvas('wall-live', W, H), c = live.getContext()
    c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, W, H); c.drawImage(wall, 0, 0)
    const holes = this.holeMask || (tx.exists('wall-holes') && tx.get('wall-holes').getSourceImage())
    if (holes) { c.globalCompositeOperation = 'destination-out'; c.drawImage(holes, 0, 0, W, H); c.globalCompositeOperation = 'source-over' }
    live.refresh()
  }
  buildFront() {
    for (const f of this.fronts || []) f.im.destroy()
    this.fronts = []; const tx = this.textures, mask = this.frontMask || (tx.exists('wall-front-mask') && tx.get('wall-front-mask').getSourceImage()); if (!mask) return
    const wall = tx.get('wall-live').getSourceImage(), W = wall.width, H = wall.height          // (the wall with its holes)
    const live = tx.exists('wall-front-live') ? tx.get('wall-front-live') : tx.createCanvas('wall-front-live', W, H), c = live.getContext()
    c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, W, H); c.drawImage(wall, 0, 0); c.globalCompositeOperation = 'destination-in'; c.drawImage(mask, 0, 0, W, H)
    c.globalCompositeOperation = 'source-over'; live.refresh()
    // the patches: the mask's joined pieces on an 8 px grid, each its own picture (the one texture, cropped) so that each fades alone
    const g = 8, gw = Math.ceil(W / g), gh = Math.ceil(H / g), sc = document.createElement('canvas'); sc.width = gw; sc.height = gh
    const sx = sc.getContext('2d'); sx.drawImage(mask, 0, 0, gw, gh); const a = sx.getImageData(0, 0, gw, gh).data, seen = new Uint8Array(gw * gh)
    for (let k = 0; k < gw * gh; k++) {
      if (seen[k] || a[k * 4 + 3] < 8) continue
      let x0 = gw, y0 = gh, x1 = 0, y1 = 0; const st = [k]; seen[k] = 1
      while (st.length) {
        const q = st.pop(), x = q % gw, y = (q / gw) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y)
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, n = ny * gw + nx; if (nx >= 0 && ny >= 0 && nx < gw && ny < gh && !seen[n] && a[n * 4 + 3] >= 8) { seen[n] = 1; st.push(n) } }
      }
      const bx = x0 * g, by = y0 * g, bw = Math.min(W, (x1 + 1) * g) - bx, bh = Math.min(H, (y1 + 1) * g) - by, [ox, oy] = this.wallAt
      this.fronts.push({ x0: ox + bx, y0: oy + by, x1: ox + bx + bw, y1: oy + by + bh, im: this.add.image(ox, oy, 'wall-front-live').setOrigin(0).setCrop(bx, by, bw, bh).setDepth(55) })
    }
    for (const l of LADDERS) if (l.vis) this.buildLadder(l)          // (the ladders' pieces cut again against the new patches)
  }
  // a barrel or a bush stands IN the grass as she does: in front of the ground's picture (-6), behind the characters, the front blades over its foot
  buildProp(q) { const [x, k] = q; return [this.add.image(x, this.far + 8, k).setOrigin(0.5, 1).setDepth(-5.5)] }

  spawn(type, plat, x) {
    const d = MONSTERS[type], hover = type === 'cloud' ? 60 : 0
    const m = { type, d, plat, home: x, x, y: plat.y - hover, base: plat.y - hover, dir: Math.random() < 0.5 ? -1 : 1, hp: d.hp, hpMax: d.hp, touch: d.touch, speed: d.speed, exp: d.exp, lv: 1, elite: false, t: rnd(0, 3), push: 0, hit: -1, stun: 0, flash: 0, dead: 0, lift: 0, walking: false,
      x0: Math.max(plat.x0 + d.w / 2, x - 260), x1: Math.min(plat.x1 - d.w / 2, x + 260) }
    m.spr = this.rim(this.add.sprite(x, m.y, `m-${d.art}-move`, 0).setDepth(40))
    m.bar = this.add.graphics().setDepth(41); m.shadow = this.fx.shadow(); m.born = 400; m.walked = 0; m.charge = 0
    return this.wake(m, 1)
  }

  // a monster as it wakes in round r: its own health, touch, pace and worth
  wake(m, r) {
    const d = m.d, k = r - 1, own = rnd(...VARY); m.elite = Math.random() < Math.min(ELITE.most, ELITE.chance * k); m.lv = r + (m.elite ? 2 : 0)
    m.hpMax = Math.round(d.hp * (1 + STRONGER.hp * k) * own * (m.elite ? ELITE.hp : 1)); m.touch = Math.round(d.touch * (1 + STRONGER.touch * k) * (m.elite ? ELITE.touch : 1))
    m.speed = d.speed * Math.min(1.9, 1 + STRONGER.speed * k) * (2.05 - own); m.exp = Math.round(d.exp * (1 + STRONGER.exp * k) * (m.elite ? ELITE.exp : 1))      // (the sturdier, the slower)
    Object.assign(m, { dead: 0, hp: m.hpMax, x: m.home, push: 0, stun: 0, flash: 0, lift: 0, born: 0, charge: 0 }); m.spr.setScale(m.elite ? ELITE.size : 1).setAlpha(0); return m
  }

  // ---- the girl -----------------------------------------------------------------------------------------------------------------
  // what can be stood on: the platforms, and the lid of every barrel (made from where the barrels stand: the editor moves them)
  floors() { return this.barrelTops && this.barrelTops.length ? PLATFORMS.concat(this.barrelTops) : PLATFORMS }
  // a barrel's lid is a little platform (the user: "let her stand on the barrels"): its top face is the picture's first 12 rows, the feet in
  // the middle of it (row 7), 22 px either side of its middle
  makeBarrelTops() { const top = this.far + 8 - 74 + 7; this.barrelTops = PROPS.filter((q) => q[1] === 'barrel').map(([x]) => ({ x0: x - 22, x1: x + 22, y: top, kind: 'barrel' })) }
  platformUnder(x, y) { return this.floors().find((p) => Math.abs(p.y - y) < 3 && x >= p.x0 && x <= p.x1) }
  ladderAt(x, y, extra) { return LADDERS.find((l) => Math.abs(l.x - x) < 26 && y > l.top + 4 && y <= l.bottom + extra) }

  startAttack() {
    const p = this.p; p.state = 'attack'; p.phase = 'ready'; p.queued = false; p.struck = new Set(); p.vx = 0; this.posed = null
    this.start('ready'); this.girl.body.anims.timeScale = READY_SPEED
  }
  // one animation of the attack has ended: the next. ready > downward > (the key again: backhand > recover) or recover1 > standing
  attackStep() {
    const p = this.p; if (p.state !== 'attack') return
    const next = { ready: 'downward', downward: p.queued ? 'backhand' : 'recover1', backhand: 'recover', recover: null, recover1: null }[p.phase]
    this.girl.body.anims.timeScale = 1
    if (!next) { p.state = 'ground'; p.phase = null; return }
    if (next === 'backhand') p.queued = false
    p.phase = next; p.struck = new Set(); this.start(next)
    if (CUTS[next]) sound.swing(next === 'backhand')
  }

  updateGirl(dt) {
    const p = this.p, k = this.keys
    const live = this.mode === 'run', left = live && k.left.isDown, right = live && k.right.isDown, up = live && k.up.isDown, down = live && k.down.isDown
    const jump = live && this.tap.jump, attack = live && this.tap.attack, ax = (right ? 1 : 0) - (left ? 1 : 0); this.tap.jump = this.tap.attack = false
    p.noGrab = Math.max(0, p.noGrab - dt); p.safe = Math.max(0, p.safe - dt); p.hurt = Math.max(0, p.hurt - dt); p.hit = Math.max(0, p.hit - dt)
    if (p.state === 'down') return this.wornOut(dt)
    if (!p.hurt && (ax || jump || attack)) p.hit = 0                      // (she is over it as soon as she does something)
    if (this.wantLook !== this.lookIx && p.state !== 'attack' && !p.airCut && !p.grabbing) {          // a new look earned: put on between moves
      this.wear(this.wantLook); this.say(p.x, p.y - 210, LOOKS[this.lookIx].name, '#bfe3ff', 24); this.fx.levelUp(p.x, p.y)
    }
    const py = p.y, an = this.girl.body.anims

    if (p.state === 'attack') {
      if (attack && (p.phase === 'ready' || p.phase === 'downward')) p.queued = true
      else if (p.phase === 'recover' || p.phase === 'recover1') {              // the way back up gives way to any key
        if (attack) return this.startAttack()
        if (ax || jump || up || down) { p.state = 'ground'; p.phase = null; this.girl.body.anims.timeScale = 1 }
      }
      const cut = CUTS[p.phase], f = this.girl.body.anims.currentFrame
      if (cut && f && cut.frames.includes(f.index)) this.strike(cut)
    }
    if (p.state === 'ground') {
      if (ax) p.facing = ax > 0 ? 'east' : 'west'
      p.vx = p.hurt ? p.vx : ax * SPEED; p.x += p.vx * dt / 1000
      const l = up && !p.noGrab && this.ladderAt(p.x, p.y, 24), lt = down && LADDERS.find((q) => Math.abs(q.x - p.x) < 26 && Math.abs(q.top - p.y) < 3)
      if (attack) return this.startAttack()
      if (l) { p.state = 'climb'; p.ladder = l; p.y = Math.min(p.y, l.bottom) }
      else if (lt) { p.state = 'climb'; p.ladder = lt; p.y = lt.top + TOP_STEP + 2 }          // (down from the top: her feet on its top rung at once)
      else if (jump && down && p.on.kind !== 'ground') { p.state = 'air'; p.drop = p.on; p.vy = 80 }
      else if (jump) { p.state = 'air'; p.vy = JUMP; this.fx.puff(p.x, p.y); sound.jump() }
      else if (p.x < p.on.x0 || p.x > p.on.x1) { p.state = 'air'; p.vy = 0 }
    } else if (p.state === 'air') {
      if (!p.hurt) { p.vx = ax * SPEED; if (ax && !p.airCut) p.facing = ax > 0 ? 'east' : 'west' }
      if (attack && !p.airCut && !p.hurt) {                                  // Z in the air: the downward cut, her legs hanging - played a quarter faster than it was packed (she lands soon)
        p.airCut = true; p.struck = new Set(); this.start('jump_cut'); sound.swing(); an.timeScale = this.girl.effect.anims.timeScale = AIR_SPEED
      } else if (p.airCut) {
        const f = an.currentFrame; if (f && CUTS.jump_cut.frames.includes(f.index)) this.strike(CUTS.jump_cut)
        if (!an.isPlaying) this.endAirCut()
      }
      p.vy += GRAV * dt / 1000; p.x += p.vx * dt / 1000; p.y += p.vy * dt / 1000
      if (p.drop && p.y > p.drop.y + 24) p.drop = null
      const l = up && !p.noGrab && !p.hurt && this.ladderAt(p.x, p.y, 24)          // in the air under a ladder, up held: she takes hold of it
      if (l) { p.state = 'climb'; p.ladder = l; p.y = Math.min(p.y, l.bottom); p.vx = p.vy = 0; p.grabbing = true; this.endAirCut(); this.start('grab'); sound.grab() }
      else if (p.vy >= 0) {
        const land = this.floors().find((q) => q !== p.drop && py <= q.y && p.y >= q.y && p.x >= q.x0 && p.x <= q.x1)
        if (land) {                                                              // (a long fall: she stays down a moment longer)
          const hard = p.vy > 700; this.fx.puff(p.x, land.y, hard); sound.land(hard)
          p.land = hard ? 260 : 90; p.y = land.y; p.vy = 0; p.on = land; p.state = 'ground'; p.drop = null; this.endAirCut()
          if (p.beaten) { p.state = 'down'; p.down = 0; p.vx = 0 }                // her strength gone: she sits down where she lands
        }
      }
    } else if (p.state === 'climb') {
      const l = p.ladder, cy = p.grabbing ? 0 : (down ? 1 : 0) - (up ? 1 : 0); p.x = l.x; p.vx = 0; p.y += cy * CLIMB * dt / 1000; p.climbing = cy
      if (jump && ax) { p.state = 'air'; p.vx = ax * SPEED; p.vy = JUMP * 0.75; p.facing = ax > 0 ? 'east' : 'west'; p.noGrab = 300 }
      else if (p.y <= l.top + TOP_STEP) {          // her feet past its top rung: onto the platform it leads to; a top that meets none keeps her on its top rung
        const f = this.platformUnder(p.x, l.top); if (f) { p.y = l.top; p.on = f; p.state = 'ground' } else p.y = l.top + TOP_STEP
      }
      else if (cy > 0 && p.y >= l.bottom) { const f = this.platformUnder(p.x, l.bottom); p.y = l.bottom; if (f) { p.on = f; p.state = 'ground' } else { p.state = 'air'; p.vy = 0; p.noGrab = 300 } }
    }
    p.x = Phaser.Math.Clamp(p.x, 20, WORLD_W - 20)
    if (p.y > WORLD_H + 200) { p.x = 240; p.y = 1000; p.state = 'ground'; p.on = PLATFORMS[0] }
    // what she shows
    p.land = Math.max(0, p.land - dt); let breath = 0
    if (p.state === 'ground') {
      if (p.vx && !p.hurt) { p.land = 0; p.walked = (p.walked || 0) + Math.abs(p.vx) * dt / 1000; this.pose('walk', Math.floor(p.walked / LOOKS[this.lookIx].step * 8) % 8) }
      else if (p.land > 0) this.pose('jump', p.land > 120 ? 3 : 2)              // just landed: the crouch (deeper after a long fall)
      else { this.show('idle'); breath = 0.5 + 0.5 * Math.sin(this.time.now / 520) }   // standing: one picture, made to breathe (a hair taller and back)
    } else if (p.state === 'air') { if (!p.airCut) this.pose('jump', p.vy < 120 ? 0 : 1) }       // going up: the arms thrown up; coming down: the knees bending
    else if (p.state === 'climb' && !p.grabbing) {                          // her back to us on the ladder; the cycle runs while she moves
      this.show('climb'); if (p.climbing) { if (an.isPaused) an.resume() } else if (!an.isPaused) an.pause()
    }
    this.girl.body.setScale(1, 1 + 0.013 * breath)
    // struck: the four drawn moments in place of her own frames - the flinch, thrown back while she is off the ground, the stagger, up again
    if (p.hit > 0 && p.state !== 'attack' && p.state !== 'climb' && !p.airCut) this.showExtra('hurt', p.hit > 540 ? 0 : p.state === 'air' ? 1 : p.hit > 140 ? 2 : 3)
    else this.hideExtra()
    const tint = this.lit(p.x, p.y); this.girl.body.setTint(tint); this.extra.setTint(tint)
    this.girl.setPosition(Math.round(p.x), Math.round(p.y))
    const blink = p.safe && !p.beaten && Math.floor(p.safe / 80) % 2 ? 0.45 : 1; this.girl.body.setAlpha(blink); this.extra.setAlpha(blink)
    // her shadow on whatever is under her (none on a ladder); the camera a little ahead of the way she faces
    const under = p.state === 'climb' ? null : this.floorUnder(p.x, p.y)
    this.fx.cast(this.shadow, p.x, p.y, under && under.y, 78)
    this.look += ((p.facing === 'east' ? 80 : -80) - this.look) * Math.min(1, dt / 450)
    this.camTarget.setPosition(p.x + this.look, p.y - 110)
  }
  // put on look i: the one worn hidden, this one shown where she is, made to start again whatever she shows next
  wear(i) {
    const old = this.girl, g = this.girls[i]; this.lookIx = this.wantLook = i; if (g === old) return
    old.body.setVisible(false); old.effect.setVisible(false).anims.stop(); old.shadow.setVisible(false)
    g.setPosition(old.x, old.y); g.body.setVisible(true).setDepth(old.body.depth); g.effect.setDepth(old.effect.depth); g.current = null
    g.body.anims.timeScale = g.effect.anims.timeScale = 1; this.girl = g; this.posed = null
  }
  endAirCut() { this.p.airCut = false; this.girl.body.anims.timeScale = this.girl.effect.anims.timeScale = 1 }
  // one of her drawn-in-2D moments where she is (they face right: she is turned toward what struck her, and thrown the other way)
  showExtra(kind, i) {
    const p = this.p, ch = LOOKS[this.lookIx].extra[kind][1]; this.extra.setTexture(`girl${this.lookIx}-${kind}`, i).setOrigin(0.5, (ch - 2) / ch).setFlipX(p.toward < 0).setPosition(Math.round(p.x), Math.round(p.y)).setVisible(true)
    this.girl.body.setVisible(false); this.girl.effect.setVisible(false)
  }
  hideExtra() { if (this.extra.visible) { this.extra.setVisible(false); this.girl.body.setVisible(true) } }
  // worn out: she sways, sinks to her knees, sits; then the picture fades and she is back at the gate, rested
  wornOut(dt) {
    const p = this.p; p.down += dt; this.showExtra('down', Math.min(3, Math.floor(p.down / 280))); this.extra.setTint(this.lit(p.x, p.y)).setAlpha(1)
    this.fx.cast(this.shadow, p.x, p.y, p.on.y, 78, this.extra.alpha); this.camTarget.setPosition(p.x + this.look, p.y - 110)
    if (p.down > 1700) this.endRun()
  }
  // THE DARK STAYS IN THE PICTURE, NOT ON THE PLAYERS: the board is a dark rainy day, but whoever moves on it keeps their own colours (they were greyed
  // to match it once, and sank into it) - only warmed near a lantern, and lit white for the instant of a lightning flash
  lit(x, y) {
    let w = 0; for (const [lx, ly] of LANTERNS) w = Math.max(w, 1 - Math.hypot(x - lx - 34, y - 70 - ly - 44) / 300)
    w = Math.max(0, w) ** 1.3 * (1 - this.flash); const mix = (a, b) => Math.round(a + (b - a) * w)
    return (mix(0xf6, 0xff) << 16) | (mix(0xf7, 0xec) << 8) | mix(0xfb, 0xc8)
  }
  // (a thin pale edge of light round the figures was tried and taken out again: the user found the bright edge odd)
  rim(spr) { return spr }
  // lightning: now and then the whole sky goes white for a moment - twice, the second fainter - and thunder follows
  lightning(dt) {
    this.storm -= dt
    if (this.storm <= 0) {
      this.storm = rnd(9000, 21000); const g = this.bolt.clear(), cam = this.cameras.main; let x = cam.scrollX + rnd(200, W - 200), y = cam.scrollY - 20
      g.lineStyle(3, 0xf2f6ff, 0.95); g.beginPath(); g.moveTo(x, y)
      for (let i = 0; i < 9; i++) { x += rnd(-46, 46); y += rnd(22, 46); g.lineTo(x, y) } g.strokePath(); g.setAlpha(1)
      this.tweens.add({ targets: g, alpha: 0, duration: 260, delay: 60 })
      this.tweens.chain({ targets: this, tweens: [{ flash: 0.85, duration: 50 }, { flash: 0.15, duration: 110 }, { flash: 0.6, duration: 50 }, { flash: 0, duration: 420 }] })
      this.time.delayedCall(rnd(350, 1100), () => sound.thunder())
    }
    this.sheet.setAlpha(this.flash * 0.5)
  }
  floorUnder(x, y) { let f = null; for (const q of this.floors()) if (q.y >= y - 2 && x >= q.x0 && x <= q.x1 && (!f || q.y < f.y)) f = q; return f }

  // an animation played as it is (and let run again if a pose had stopped it); one frame of an animation held still
  show(action) { const g = this.girl; if (g.current !== action + '-' + this.p.facing || this.posed) this.start(action) }
  start(action) { const g = this.girl, a = g.body.anims; this.posed = null; g.play(action, this.p.facing, true); if (a.isPaused) a.resume() }
  pose(action, i) {
    const g = this.girl, k = action + '-' + this.p.facing + ':' + i; if (this.posed === k) return
    g.play(action, this.p.facing, true); const a = g.body.anims; a.pause(a.currentAnim.frames[i]); this.posed = k
  }

  strike(cut) {
    const p = this.p, s = p.facing === 'east' ? 1 : -1, r = LOOKS[this.lookIx].reach          // (a longer sword: further ahead, behind for the backhand, higher)
    const [bx0, bx1, by0, by1] = [cut.box[0] < 0 ? cut.box[0] - r : cut.box[0], cut.box[1] + r, cut.box[2] - r / 2, cut.box[3]]
    const x0 = p.x + Math.min(bx0 * s, bx1 * s), x1 = p.x + Math.max(bx0 * s, bx1 * s), y0 = p.y + by0, y1 = p.y + by1
    let hit = false
    for (const m of this.monsters) {
      if (m.dead || p.struck.has(m) || m.x + m.d.w / 2 < x0 || m.x - m.d.w / 2 > x1 || m.y < y0 || m.y - m.d.h > y1) continue
      p.struck.add(m); hit = true
      const dmg = Math.round(rnd(cut.dmg[0], cut.dmg[1]) + (p.lv - 1) * 2)
      m.hp -= dmg; m.flash = 110; m.stun = 420; m.hit = m.x >= p.x ? 1 : -1; m.push = m.hit * cut.push
      const big = cut === CUTS.backhand
      this.say(m.x, m.y - m.d.h - 8, String(dmg), big ? '#ffb84d' : '#ffe66b', big ? 26 : 21)
      this.fx.hit(m.x, m.y - m.d.h / 2, m.hit, big)
      if (m.hp <= 0) this.kill(m)
    }
    if (hit) { this.freeze = HITSTOP; this.cameras.main.shake(90, cut === CUTS.backhand ? 0.006 : 0.004); sound.hit(cut === CUTS.backhand) }
  }

  kill(m) {
    const p = this.p; m.dead = 1; p.kills++; p.exp += m.exp; this.run.score += m.exp * 10
    this.say(m.x, m.y - m.d.h - 38, '+' + m.exp * 10, m.elite ? '#ffe27a' : '#9fe8a0', m.elite ? 22 : 17); this.fx.burst(m.x, m.y - m.d.h / 2); sound.pop()
    while (p.exp >= 20 + 15 * (p.lv - 1)) {
      p.exp -= 20 + 15 * (p.lv - 1); p.lv++; p.maxhp += 10; p.hp = p.maxhp
      this.say(p.x, p.y - 180, 'LEVEL UP', '#ffe27a', 30); this.fx.levelUp(p.x, p.y); sound.levelUp()
    }
    this.wantLook = LOOKS.reduce((k, l, i) => (p.lv >= l.from ? i : k), 0)
  }

  // a number or a word that jumps out where something happened, rises and fades
  say(x, y, text, color, size = 20) {
    const t = this.add.text(x + rnd(-10, 10), y, text, { fontFamily: FONT, fontSize: size + 'px', fontStyle: 'bold', color, stroke: '#141a26', strokeThickness: 5 }).setOrigin(0.5).setDepth(120).setScale(1.7)
    this.tweens.add({ targets: t, scale: 1, duration: 140, ease: 'Back.easeOut' })
    this.tweens.add({ targets: t, y: y - 54, duration: 850, ease: 'Cubic.easeOut' })
    this.tweens.add({ targets: t, alpha: 0, delay: 520, duration: 330, onComplete: () => t.destroy() })
  }

  // ---- the monsters -------------------------------------------------------------------------------------------------------------
  // one frame of a monster's strip where the monster is. The strips face right; the hurt frames are struck from the right, so one
  // knocked to the right is shown in the mirror
  put(m, sheet, frame, flip) {
    const ch = m.d[sheet][1]
    m.spr.setTexture(`m-${m.d.art}-${sheet}`, frame).setOrigin(0.5, m.d.top ? 2 / ch : (ch - 2) / ch).setFlipX(flip)
      .setPosition(Math.round(m.x), Math.round(m.d.top ? m.y - m.d.h : m.y))
  }

  updateMonsters(dt) {
    const p = this.p, s = dt / 1000
    for (const m of this.monsters) {
      if (m.dead) {                                                   // it comes apart and what is left fades; it wakes again with the next round
        m.dead += dt; m.bar.clear(); m.spr.setTint(this.lit(m.x, m.y)); this.put(m, 'hurt', m.dead < 220 ? 2 : 3, m.hit > 0)
        m.spr.setAlpha(Phaser.Math.Clamp(1 - (m.dead - 900) / 600, 0, 1)); this.fx.cast(m.shadow, m.x, m.y, m.plat.y, m.d.w, m.spr.alpha)
        continue
      }
      m.t += s; m.flash = Math.max(0, m.flash - dt); m.stun = Math.max(0, m.stun - dt)
      m.x += m.push * s; m.push *= Math.pow(0.002, s)
      let frame = 0
      if (!m.stun) {
        if (m.type === 'blob') {                                      // rests, gathers itself, springs, lands
          const ph = m.t % 1.5, up = ph >= 0.7 && ph < 1.25
          m.lift = 0; if (up) m.x += m.dir * m.speed * 1.8 * s                // (its third frame is the leap itself, drawn: stretched up off its ring)
          frame = ph < 0.5 ? 0 : ph < 0.7 ? 1 : up ? 2 : 3
        } else if (m.type === 'cloud') { m.lift = Math.sin(m.t * 2.2) * 10; m.x += m.dir * m.speed * s; frame = Math.floor(m.t * 4) % 4 }
        else {                                                        // the walkers (wolf, boar, stag) walk, then stand a while; the frame is read off how far each has walked
          let v = (m.t % 4) < 2.8 ? m.speed : 0, stride = m.d.step
          if (m.type === 'boar') {                                      // (a run covers three walking steps' ground in one step's frames: its paws slide a little, too fast to see)
            const near = !p.safe && Math.abs(p.y - m.base) < 40 && Math.abs(p.x - m.x) < 300 && p.x > m.x0 - 40 && p.x < m.x1 + 40
            m.charge = near ? m.charge + dt : 0
            if (near) { m.dir = p.x > m.x ? 1 : -1; v = m.charge < 450 ? 0 : 150 * m.speed / m.d.speed; stride = m.d.step * 3 }
          }
          m.x += m.dir * v * s; m.walked += v * s * m.d.step / stride; frame = Math.floor(m.walked / m.d.step * m.d.n) % m.d.n
        }
      } else m.lift = 0
      if (m.x < m.x0) { m.x = m.x0; m.dir = 1 } else if (m.x > m.x1) { m.x = m.x1; m.dir = -1 }
      m.y = m.base - (m.lift || 0)
      if (m.stun) this.put(m, 'hurt', m.stun > 210 ? 0 : 1, m.hit > 0); else this.put(m, 'move', frame, m.dir < 0)
      if (m.flash) m.spr.setTintFill(0xffffff); else m.spr.setTint(this.lit(m.x, m.y))
      m.born = Math.min(400, m.born + dt); m.spr.setAlpha(m.born / 400); this.fx.cast(m.shadow, m.x, m.y, m.plat.y, m.d.w, m.born / 400)
      m.bar.clear()
      if (m.hp < m.hpMax || m.elite) {                                // its health over its head once it is hurt - an elite's always, in a gold frame
        const by = m.y - m.d.h * (m.elite ? ELITE.size : 1) - 14; m.bar.fillStyle(m.elite ? 0xd9b45a : 0x1b2230); m.bar.fillRect(m.x - 26, by, 52, 7); m.bar.fillStyle(0x1b2230); m.bar.fillRect(m.x - 25, by + 1, 50, 5)
        m.bar.fillStyle(0xe2574c); m.bar.fillRect(m.x - 25, by + 1, 50 * m.hp / m.hpMax, 5)
      }
      // touching her hurts her and throws her back
      if (!p.safe && Math.abs(m.x - p.x) < (m.d.w + BODY_W) / 2 - 6 && m.y > p.y - BODY_H && m.y - m.d.h < p.y) {
        p.hp -= m.touch; p.safe = 1200; p.hurt = 320; p.hit = 640; this.endAirCut(); p.toward = m.x >= p.x ? 1 : -1; p.facing = p.toward > 0 ? 'east' : 'west'; p.vx = -p.toward * 260; p.vy = -330; p.state = 'air'; p.phase = null; p.ladder = null; p.grabbing = false
        this.girl.body.anims.timeScale = 1; this.say(p.x, p.y - 150, '-' + m.touch, '#ff8a80'); this.fx.pain(); sound.hurt(); this.cameras.main.shake(120, 0.005)
        if (p.hp <= 0) { p.hp = 0; p.beaten = true; p.hurt = p.safe = 1e9 }          // (she is thrown back once more, lands, and sits down: wornOut)
      }
    }
  }

  // ---- the townspeople ------------------------------------------------------------------------------------------------------------
  spawnNpc(n) {
    const o = { ...n, y: PLATFORMS[n.plat].y, dir: 1, wait: rnd(600, 2200), goal: n.x, walked: 0, line: 0, near: false }
    o.spr = this.rim(this.add.sprite(n.x, o.y, `npc-${n.key}-stand`).setDepth(45)); o.shadow = this.fx.shadow()
    // what they say: a dark plate with a fine gold edge like the rest of the screen's furniture, the speaker's name set into its top edge, the words written out
    o.words = this.add.text(0, 0, '', { fontFamily: TITLE, fontSize: '15px', color: '#efe6d2', lineSpacing: 5, wordWrap: { width: 300 } })
    o.name = this.add.text(0, 0, n.title, { fontFamily: FONT, fontSize: '10px', fontStyle: 'bold', color: '#e6c36a', letterSpacing: 2 }).setOrigin(0.5)
    o.box = this.add.graphics(); o.bubble = this.add.container(0, 0, [o.box, o.words, o.name]).setDepth(130).setAlpha(0); o.full = ''; o.typed = 0
    return o
  }
  updateNpcs(dt) {
    const p = this.p, s = dt / 1000
    // one speaks at a time: whoever she is nearest to (two plates open side by side lay over each other)
    const by = this.npcs.filter((o) => p.state !== 'down' && Math.abs(p.x - o.x) < 135 && Math.abs(p.y - o.y) < 70).sort((a, b) => Math.abs(p.x - a.x) - Math.abs(p.x - b.x))[0]
    for (const o of this.npcs) {
      const near = o === by; let walking = false
      if (near) {
        o.dir = p.x >= o.x ? 1 : -1
        if (!o.near) {                                              // she has come up: the next line, on a plate over the head
          const w = o.words.setText(o.lines[o.line % o.lines.length]); o.full = w.getWrappedText().join('\n'); o.typed = 0
          const bw = Math.max(w.width, o.name.width + 34) + 38, bh = w.height + 32, x0 = -bw / 2, y0 = -bh - 13, g = o.box, GOLD = 0xd9b45a, INK = 0x0f141d
          g.clear(); g.fillStyle(0x000000, 0.34); g.fillRoundedRect(x0 + 2, y0 + 5, bw, bh, 5)                    // its shadow
          g.fillStyle(INK, 0.93); g.fillRoundedRect(x0, y0, bw, bh, 5); g.fillTriangle(-9, -13.5, 9, -13.5, 0, -1)
          g.lineStyle(1.3, GOLD, 0.95); g.strokeRoundedRect(x0, y0, bw, bh, 5); g.lineStyle(2.2, INK, 1); g.lineBetween(-7.5, -13, 7.5, -13)     // (the edge opened where the tail leaves it)
          g.lineStyle(1.3, GOLD, 0.95); g.lineBetween(-9, -13, 0, -1); g.lineBetween(9, -13, 0, -1)
          g.lineStyle(1, GOLD, 0.2); g.strokeRoundedRect(x0 + 4, y0 + 4, bw - 8, bh - 8, 3)                        // a hairline inside the edge
          const nw = o.name.width + 20; g.fillStyle(INK, 1); g.fillRect(-nw / 2, y0 - 8, nw, 16); g.lineStyle(1, GOLD, 0.75); g.strokeRect(-nw / 2, y0 - 8, nw, 16)      // the name's plate, set into the top edge
          g.fillStyle(GOLD, 0.9); for (const s of [-1, 1]) g.fillTriangle(s * (nw / 2 + 7), y0 - 3, s * (nw / 2 + 10), y0, s * (nw / 2 + 7), y0 + 3), g.fillTriangle(s * (nw / 2 + 7), y0 - 3, s * (nw / 2 + 4), y0, s * (nw / 2 + 7), y0 + 3)   // a small diamond either side of it
          o.name.setPosition(0, y0); w.setPosition(x0 + 19, y0 + 18).setText('')
          this.tweens.add({ targets: o.bubble, alpha: 1, duration: 200 })
        }
        if (o.typed < o.full.length) { o.typed = Math.min(o.full.length, o.typed + dt * 0.042); o.words.setText(o.full.slice(0, Math.floor(o.typed))) }      // written out, about forty letters a second
      } else {
        if (o.near) { o.line++; this.tweens.add({ targets: o.bubble, alpha: 0, duration: 220 }) }
        if (o.wait > 0) { o.wait -= dt; if (o.wait <= 0) o.goal = rnd(o.x0, o.x1) }
        else if (Math.abs(o.goal - o.x) < 3) o.wait = rnd(1800, 4600)
        else { o.dir = o.goal > o.x ? 1 : -1; o.x += o.dir * o.speed * s; o.walked += o.speed * s; walking = true }
      }
      o.near = near; const ch = o.cell[1]
      if (walking) o.spr.setTexture(`npc-${o.key}-walk`, Math.floor(o.walked / o.step * 8) % 8).setOrigin(0.5, (ch - 2) / ch)        // (the frame read off the distance walked: the feet do not slide)
      else o.spr.setTexture(`npc-${o.key}-stand`).setOrigin(0.5, 1)
      o.spr.setFlipX(o.dir < 0).setPosition(Math.round(o.x), o.y).setTint(this.lit(o.x, o.y)); o.bubble.setPosition(Math.round(o.x), o.y - ch + 6)
      this.fx.cast(o.shadow, o.x, o.y, o.y, o.cell[0] * 0.62)
    }
  }
  // what stirs: the banners hang as cloth and move, the mist drifts
  updateWorld(dt) {
    const t = this.time.now
    this.bannerVis.forEach(([b], k) => { const n = b.points.length; b.points.forEach((q, i) => { q.x = Math.sin(t * 0.0023 + i * 0.75 + k * 1.9) * (i / (n - 1)) ** 1.4 * 6 }); b.setDirty() })
    const cam = this.cameras.main; for (const q of this.mist) { q.off += dt * q.v; q.im.setPosition(Math.round(q.i * 512 - ((cam.scrollX + q.off) % 512 + 512) % 512), Math.round(q.y - cam.scrollY)) }
    // on a ladder she is in front of it (and of the parapet a tower's ladder leans on); anywhere else at her own depth - on a roof, behind the parapet
    const p = this.p, gd = p.state === 'climb' ? 57 : 50; if (this.girl.body.depth !== gd) { this.girl.body.setDepth(gd); if (this.girl.effect) this.girl.effect.setDepth(gd + 1) }
    // a painted front patch goes see-through while she is inside it (her middle, 60 px over her feet, within it or just round it), and comes back
    const my = p.y - 60
    for (const f of this.fronts) {
      const inside = p.x > f.x0 - 20 && p.x < f.x1 + 20 && my > f.y0 - 40 && my < f.y1 + 40
      const want = inside ? 0.25 : 1; f.im.alpha += (want - f.im.alpha) * Math.min(1, dt / 110)
    }
  }

  // ---- what lies over the board: her level and health, what she has caught, the keys, the game's name as it opens -------------------
  buildHud() {
    const st = { fontFamily: FONT, fontSize: '13px', fontStyle: 'bold', color: '#ffffff', stroke: '#141a26', strokeThickness: 4 }
    const put = (x, y, s, o = {}) => this.add.text(x, y, s, { ...st, ...o }).setScrollFactor(0).setDepth(902)
    this.hud = this.add.graphics().setScrollFactor(0).setDepth(900); this.hpShown = this.p.hp
    this.hudLv = put(56, 53, '1', { fontSize: '26px' }).setOrigin(0.5); put(56, 30, 'LV', { fontSize: '10px', color: '#ffe27a', strokeThickness: 3 }).setOrigin(0.5)
    put(98, 20, 'RAIN GIRL', { color: '#ffe27a', letterSpacing: 2 }); this.hudHp = put(208, 52, '', { fontSize: '12px', strokeThickness: 3 }).setOrigin(0.5)
    this.hudExp = put(98, 66, '', { fontSize: '11px', color: '#cfd8e6', strokeThickness: 3 })
    this.hudKills = put(W - 34, 39, '0', { fontSize: '20px' }).setOrigin(1, 0.5)
    // the keys along the bottom, as key caps; they go pale once the game has been played a little
    const g = this.add.graphics(), parts = [g]; let x = 0
    for (const [caps, word] of KEYS) {
      for (const c of caps) {
        g.fillStyle(0x10151f, 0.82); g.fillRoundedRect(x, 0, 26, 26, 6); g.lineStyle(1.5, 0x8fa0bd, 0.9); g.strokeRoundedRect(x, 0, 26, 26, 6)
        parts.push(this.add.text(x + 13, 13, c, { ...st, fontSize: '14px', strokeThickness: 0 }).setOrigin(0.5)); x += 30
      }
      const w = this.add.text(x + 2, 13, word, { ...st, fontSize: '13px', color: '#e6edf7' }).setOrigin(0, 0.5); parts.push(w); x += w.width + 22
    }
    this.hints = this.add.container(Math.round((W - x + 22) / 2), H - 40, parts).setScrollFactor(0).setDepth(901)
    this.tweens.add({ targets: this.hints, alpha: 0.38, delay: 14000, duration: 1500 })
    // the name, as the game opens
    const name = this.add.text(W / 2, 176, 'RAIN GIRL', { fontFamily: TITLE, fontSize: '64px', fontStyle: 'bold', color: '#ffe27a', stroke: '#141a26', strokeThickness: 8, letterSpacing: 10 }).setOrigin(0.5)
    const sub = this.add.text(W / 2, 232, 'The Castle Wall', { fontFamily: TITLE, fontSize: '24px', fontStyle: 'italic', color: '#f1f5fb', stroke: '#141a26', strokeThickness: 5, letterSpacing: 3 }).setOrigin(0.5)
    const how = this.add.text(W / 2, 286, 'Catch all the wall has woken before the round runs out. Then it wakes again, stronger.', { fontFamily: TITLE, fontSize: '17px', color: '#dfe6f2', stroke: '#141a26', strokeThickness: 4 }).setOrigin(0.5)
    this.press = this.add.text(W / 2, 330, 'PRESS  X  TO BEGIN', { ...st, fontSize: '14px', color: '#ffe27a', letterSpacing: 3 }).setOrigin(0.5)
    this.tweens.add({ targets: this.press, alpha: 0.35, duration: 700, yoyo: true, repeat: -1 })
    this.card = this.add.container(0, 0, [name, sub, how, this.press]).setScrollFactor(0).setDepth(950)
    this.hudTime = put(W / 2, 42, '', { fontFamily: TITLE, fontSize: '30px', strokeThickness: 5 }).setOrigin(0.5); this.hudRound = put(W / 2, 16, '', { fontSize: '11px', color: '#ffe27a', letterSpacing: 3, strokeThickness: 3 }).setOrigin(0.5)
    // the boards (this month's ten, the three best ever): a plate at the right, shown before a game and after one
    const plate = this.add.graphics(), bx = W - 318, by = 96, bw = 290, bh = 372, GOLD = 0xd9b45a
    plate.fillStyle(0x000000, 0.3); plate.fillRoundedRect(bx + 2, by + 5, bw, bh, 6); plate.fillStyle(0x0f141d, 0.9); plate.fillRoundedRect(bx, by, bw, bh, 6)
    plate.lineStyle(1.3, GOLD, 0.9); plate.strokeRoundedRect(bx, by, bw, bh, 6); plate.lineStyle(1, GOLD, 0.2); plate.strokeRoundedRect(bx + 4, by + 4, bw - 8, bh - 8, 4)
    const bt = (x, y, o = {}) => this.add.text(x, y, '', { fontFamily: TITLE, fontSize: '15px', color: '#efe6d2', lineSpacing: 6, ...o })
    this.boardHead = this.add.text(bx + bw / 2, by + 22, 'THIS MONTH', { fontFamily: FONT, fontSize: '11px', fontStyle: 'bold', color: '#e6c36a', letterSpacing: 3 }).setOrigin(0.5)
    this.boardNames = bt(bx + 22, by + 42); this.boardScores = bt(bx + bw - 22, by + 42, { align: 'right' }).setOrigin(1, 0)
    this.boardHead2 = this.add.text(bx + bw / 2, by + 284, 'BEST EVER', { fontFamily: FONT, fontSize: '11px', fontStyle: 'bold', color: '#e6c36a', letterSpacing: 3 }).setOrigin(0.5)
    this.boardNames2 = bt(bx + 22, by + 302); this.boardScores2 = bt(bx + bw - 22, by + 302, { align: 'right' }).setOrigin(1, 0)
    this.board = this.add.container(0, 0, [plate, this.boardHead, this.boardNames, this.boardScores, this.boardHead2, this.boardNames2, this.boardScores2]).setScrollFactor(0).setDepth(940)
    // how a game ended
    const rp = this.add.graphics(), rx = W / 2 - 190, ry = 130; rp.fillStyle(0x000000, 0.3); rp.fillRoundedRect(rx + 2, ry + 5, 380, 190, 6); rp.fillStyle(0x0f141d, 0.92); rp.fillRoundedRect(rx, ry, 380, 190, 6)
    rp.lineStyle(1.3, GOLD, 0.9); rp.strokeRoundedRect(rx, ry, 380, 190, 6); rp.lineStyle(1, GOLD, 0.2); rp.strokeRoundedRect(rx + 4, ry + 4, 372, 182, 4)
    this.endHead = this.add.text(W / 2, ry + 30, '', { fontFamily: FONT, fontSize: '12px', fontStyle: 'bold', color: '#e6c36a', letterSpacing: 4 }).setOrigin(0.5)
    this.endScore = this.add.text(W / 2, ry + 82, '', { fontFamily: TITLE, fontSize: '54px', fontStyle: 'bold', color: '#ffe27a' }).setOrigin(0.5)
    this.endLine = this.add.text(W / 2, ry + 134, '', { fontFamily: TITLE, fontSize: '16px', color: '#efe6d2' }).setOrigin(0.5)
    this.endAgain = this.add.text(W / 2, ry + 164, '', { fontFamily: FONT, fontSize: '11px', fontStyle: 'bold', color: '#aab4c4', letterSpacing: 2 }).setOrigin(0.5)
    this.endBox = this.add.container(0, 0, [rp, this.endHead, this.endScore, this.endLine, this.endAgain]).setScrollFactor(0).setDepth(945).setVisible(false)
  }

  // ---- a game: begun from the title, three minutes long or until she is worn out; then the score, a name, the boards ---------------
  async showBoard() {
    const { month, ever, online } = await Ranking.boards(), row = (e, i) => `${i + 1}.  ${e.name}`, sc = (e) => `R${e.round || 1}    ${e.score}`, none = '\u2014'
    this.boardHead.setText(online ? 'THIS MONTH' : 'THIS MONTH  \u00b7  ON THIS DEVICE')
    this.boardNames.setText(month.length ? month.map(row).join('\n') : none); this.boardScores.setText(month.map(sc).join('\n'))
    this.boardNames2.setText(ever.length ? ever.map(row).join('\n') : none); this.boardScores2.setText(ever.map(sc).join('\n'))
  }
  startRun() {
    this.mode = 'run'; this.run = { left: ROUND_S * 1000, score: 0, round: 1 }; sound.start(); sound.music('field')
    this.tweens.add({ targets: [this.card, this.board], alpha: 0, duration: 400 }); this.banner('ROUND 1')
  }
  // all caught: the seconds left and the round itself are worth something, she gets her breath back, and everything wakes again one round stronger
  nextRound() {
    const p = this.p, r = this.run, bonus = r.round * 200 + Math.ceil(r.left / 1000) * 5; r.score += bonus; r.round++; r.left = ROUND_S * 1000
    p.hp = Math.min(p.maxhp, p.hp + Math.round(p.maxhp * 0.25)); this.say(p.x, p.y - 190, '+' + bonus, '#ffe27a', 26); sound.levelUp()
    for (const m of this.monsters) this.wake(m, r.round); this.banner('ROUND ' + r.round); if (r.round >= 3) sound.music('battle')          // (from round 3 the music hurries)
  }
  banner(words) {
    const b = this.add.text(W / 2, 150, words, { fontFamily: TITLE, fontSize: '46px', fontStyle: 'bold', color: '#ffe27a', stroke: '#141a26', strokeThickness: 7, letterSpacing: 8 }).setOrigin(0.5).setScrollFactor(0).setDepth(946).setAlpha(0)
    this.tweens.add({ targets: b, alpha: 1, y: 164, duration: 350, hold: 1100, yoyo: true, onComplete: () => b.destroy() })
  }
  // the round's time is up with something still uncaught: the storm has her - she sits down where she is (in the air: where she lands)
  timeUp() {
    const p = this.p; if (p.beaten || p.state === 'down') return
    p.hp = 0; p.beaten = true; p.hurt = p.safe = 1e9; p.phase = null; this.endAirCut(); this.girl.body.anims.timeScale = 1
    if (p.state === 'ground' || p.state === 'attack') { p.state = 'down'; p.down = 0; p.vx = 0 } else { p.state = 'air'; p.ladder = null; p.grabbing = false }
  }
  endRun() {
    if (this.mode !== 'run') return
    const p = this.p, r = this.run; this.mode = 'over'; this.canAgain = false; sound.music('theme')
    this.result = { score: r.score, caught: p.kills, level: p.lv, round: r.round }
    this.endHead.setText('WORN OUT  \u00b7  ROUND ' + r.round); this.endScore.setText(String(r.score))
    this.endLine.setText(`${p.kills} caught   \u00b7   level ${p.lv}`); this.endAgain.setText('')
    this.endBox.setVisible(true).setAlpha(0); this.tweens.add({ targets: this.endBox, alpha: 1, duration: 350 })
    this.time.delayedCall(1100, () => this.askName())
  }
  // the name box is the page's own (index.html): while it is open the game lets the keys through to it
  askName() {
    const box = document.getElementById('nb'), input = document.getElementById('nb-name'), msg = document.getElementById('nb-msg'), kb = this.input.keyboard
    let last = ''; try { last = localStorage.getItem('castle-wall-name') || '' } catch (e) {}
    input.value = last; msg.textContent = ''; box.style.display = 'block'; kb.enabled = false; kb.disableGlobalCapture(); setTimeout(() => input.focus(), 30)
    const close = () => {
      box.onsubmit = null; document.getElementById('nb-skip').onclick = null; box.style.display = 'none'; kb.enabled = true; kb.enableGlobalCapture(); this.tap.jump = this.tap.attack = false
      this.board.setAlpha(0); this.tweens.add({ targets: this.board, alpha: 1, duration: 300 }); this.showBoard(); this.endAgain.setText('PRESS  X  TO PLAY AGAIN'); this.time.delayedCall(400, () => { this.canAgain = true })
    }
    box.onsubmit = async (ev) => {
      ev.preventDefault(); const name = input.value.trim(); if (!name) return input.focus()
      try { localStorage.setItem('castle-wall-name', name) } catch (e) {}
      msg.textContent = '...'; const r = await Ranking.submit({ ...this.result, name })
      if (!r.ok) { msg.textContent = 'not taken: ' + r.why; return }
      close()
    }
    document.getElementById('nb-skip').onclick = close
  }
  // everything back as it was at the gate, the title up again
  resetRun() {
    const p = this.p
    Object.assign(p, { x: 240, y: 1000, vx: 0, vy: 0, facing: 'east', state: 'ground', on: PLATFORMS[0], ladder: null, drop: null, noGrab: 0, phase: null, queued: false, grabbing: false,
      land: 0, airCut: false, hit: 0, toward: 1, beaten: false, down: 0, hp: 100, maxhp: 100, hurt: 0, safe: 0, lv: 1, exp: 0, kills: 0 })
    this.endAirCut(); this.wear(0); this.extra.setAlpha(1); this.hideExtra(); this.hpShown = 100
    for (const m of this.monsters) this.wake(m, 1)
    sound.music('title'); this.mode = 'title'; this.run = { left: ROUND_S * 1000, score: 0, round: 1 }; this.endBox.setVisible(false); this.card.setAlpha(1); this.board.setAlpha(1); this.cameras.main.fadeIn(400, 10, 14, 22)
  }

  drawHud(dt) {
    const p = this.p, g = this.hud, need = 20 + 15 * (p.lv - 1), hp = Math.max(0, p.hp), x = 98, w = 220
    this.hpShown = Math.max(hp, this.hpShown + (hp - this.hpShown) * Math.min(1, dt / 260))          // what was just lost stays pale for a moment
    const bar = (y, h, part, colour) => { const bw = w * Phaser.Math.Clamp(part, 0, 1); if (bw >= 1) { g.fillStyle(colour); g.fillRoundedRect(x, y, bw, h, Math.min(h / 2, bw / 2)) } }
    const say = (text, v) => { v = String(v); if (text.text !== v) text.setText(v) }
    const now = [Math.round(this.hpShown), hp, p.maxhp, p.exp, p.lv].join(); const same = now === this.hudWas; this.hudWas = now
    if (!same) {
    g.clear(); g.fillStyle(0x10151f, 0.74); g.fillRoundedRect(16, 12, 322, 78, 16); g.lineStyle(1.5, 0x8fa0bd, 0.35); g.strokeRoundedRect(16, 12, 322, 78, 16)
    // her level in a ring that fills as she gains experience
    g.fillStyle(0x10151f); g.fillCircle(56, 51, 30); g.lineStyle(5, 0x3b4458); g.strokeCircle(56, 51, 28)
    g.lineStyle(5, 0xf2c21b); g.beginPath(); g.arc(56, 51, 28, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.001, p.exp / need)); g.strokePath()
    g.fillStyle(0x2a1c24); g.fillRoundedRect(x - 2, 42, w + 4, 20, 10)
    bar(44, 16, this.hpShown / p.maxhp, 0xf3dcc0); bar(44, 16, hp / p.maxhp, 0xe5484d); bar(46, 4, hp / p.maxhp - 0.03, 0xff8f8a)
    say(this.hudLv, p.lv); say(this.hudHp, `${hp} / ${p.maxhp}`); say(this.hudExp, `EXP  ${p.exp} / ${need}`)
    // what she has caught: a raindrop and a number
    g.fillStyle(0x10151f, 0.74); g.fillRoundedRect(W - 148, 18, 132, 42, 21); g.lineStyle(1.5, 0x8fa0bd, 0.35); g.strokeRoundedRect(W - 148, 18, 132, 42, 21)
    g.fillStyle(0x7cc8ff); g.fillCircle(W - 122, 43, 8); g.fillTriangle(W - 129, 39, W - 115, 39, W - 122, 25); g.fillStyle(0xe6f5ff); g.fillCircle(W - 125, 44, 2.5)
    }
    say(this.hudKills, this.run.score)
    const s = Math.max(0, Math.ceil(this.run.left / 1000)), late = s <= 15; say(this.hudTime, this.mode === 'run' ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : ''); say(this.hudRound, this.mode === 'run' ? 'ROUND ' + this.run.round : '')
    if (this.late !== late) { this.late = late; this.hudTime.setColor(late ? '#ff8a80' : '#ffffff') }
  }

  update(time, delta) {
    const dt = Math.min(delta, 50)
    if (this.editor?.on) { this.editor.update(dt); return }          // (the editor: everything holds while things are moved)
    if (this.freeze > 0) {                                   // a cut has landed: everything holds for a moment
      if (!this.held) { this.held = true; this.anims.pauseAll() }
      this.freeze -= dt; return
    }
    if (this.held) { this.held = false; this.anims.resumeAll() }
    if (this.mode === 'title' && (this.tap.jump || this.tap.attack)) this.startRun()
    else if (this.mode === 'over' && this.canAgain && (this.tap.jump || this.tap.attack)) this.resetRun()
    if (this.mode !== 'run') this.tap.jump = this.tap.attack = false
    else if (this.monsters.every((m) => m.dead > 900)) this.nextRound()
    else if ((this.run.left -= dt) <= 0) this.timeUp()
    this.lightning(dt); this.updateGirl(dt); this.updateMonsters(dt); this.updateNpcs(dt); this.updateWorld(dt); this.drawHud(dt); this.fx.update(dt, this.cameras.main, this.floors())
  }
}

new Phaser.Game({ type: Phaser.AUTO, width: W, height: H, backgroundColor: '#11151c', parent: document.body, scene: Board,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH } })
