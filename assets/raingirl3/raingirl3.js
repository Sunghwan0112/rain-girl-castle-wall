// raingirl3, written by SpriteCast's export.py - an ES module for Phaser 3.
//   import * as raingirl3 from './raingirl3.js'
//   preload() { raingirl3.preload(this, 'assets/raingirl3/') }        // the folder this file and the strips are in
//   create()  { raingirl3.create(this); this.girl = raingirl3.add(this, 400, 300) }
//   this.girl.play('walk', 'south-east'); this.girl.setPosition(x, y)   // x, y: the point between the feet
// Facings: south, south-east, east, north-east, north, north-west, west, south-west. A facing the set has no drawing for (a set made
// with "facings": 4 has the diagonals only, "cardinal" the cardinals) shows the nearest one it has; between two as near (east: south-east
// or north-east; south-east: south or east) the one
// shown last stays, so walking straight across does not flicker; with none shown yet, the one turned more toward the viewer.
export const FACINGS = ['south', 'south-east', 'east', 'north-east', 'north', 'north-west', 'west', 'south-west']
export const NAME = "raingirl3"
export const SHADOW_ALPHA = 0.35
export const ANIMS = {
 "walk-east": {
  "png": "walk-east.png",
  "n": 8,
  "cell": [
   146,
   150
  ],
  "anchor": [
   73.0,
   148.0
  ],
  "fps": 8.0,
  "loop": true,
  "shadow": null,
  "effect": null
 },
 "idle-east": {
  "png": "idle-east.png",
  "n": 1,
  "cell": [
   146,
   150
  ],
  "anchor": [
   73.0,
   148.0
  ],
  "fps": 8.0,
  "loop": true,
  "shadow": null,
  "effect": null
 },
 "walk-west": {
  "png": "walk-west.png",
  "n": 8,
  "cell": [
   146,
   150
  ],
  "anchor": [
   73.0,
   148.0
  ],
  "fps": 8.0,
  "loop": true,
  "shadow": null,
  "effect": null
 },
 "idle-west": {
  "png": "idle-west.png",
  "n": 1,
  "cell": [
   146,
   150
  ],
  "anchor": [
   73.0,
   148.0
  ],
  "fps": 8.0,
  "loop": true,
  "shadow": null,
  "effect": null
 },
 "downward-east": {
  "png": "downward-east.png",
  "n": 8,
  "cell": [
   212,
   195
  ],
  "anchor": [
   106.0,
   190.0
  ],
  "fps": 14.3,
  "loop": false,
  "shadow": null,
  "effect": {
   "png": "downward-east-effect.png",
   "cell": [
    630,
    195
   ],
   "offset": [
    -210,
    11
   ],
   "n": 24,
   "per": 3,
   "cols": 3,
   "sheets": [
    {
     "png": "downward-east-effect.png",
     "n": 24,
     "cols": 3
    }
   ]
  }
 },
 "downward-west": {
  "png": "downward-west.png",
  "n": 8,
  "cell": [
   212,
   195
  ],
  "anchor": [
   106.0,
   190.0
  ],
  "fps": 14.3,
  "loop": false,
  "shadow": null,
  "effect": {
   "png": "downward-west-effect.png",
   "cell": [
    630,
    195
   ],
   "offset": [
    -208,
    11
   ],
   "n": 24,
   "per": 3,
   "cols": 3,
   "sheets": [
    {
     "png": "downward-west-effect.png",
     "n": 24,
     "cols": 3
    }
   ]
  }
 },
 "backhand-east": {
  "png": "backhand-east.png",
  "n": 8,
  "cell": [
   170,
   178
  ],
  "anchor": [
   85.0,
   166.0
  ],
  "fps": 14.3,
  "loop": false,
  "shadow": null,
  "effect": {
   "png": "backhand-east-effect.png",
   "cell": [
    462,
    300
   ],
   "offset": [
    -99,
    -136
   ],
   "n": 24,
   "per": 3,
   "cols": 4,
   "sheets": [
    {
     "png": "backhand-east-effect.png",
     "n": 24,
     "cols": 4
    }
   ]
  }
 },
 "backhand-west": {
  "png": "backhand-west.png",
  "n": 8,
  "cell": [
   170,
   178
  ],
  "anchor": [
   85.0,
   166.0
  ],
  "fps": 14.3,
  "loop": false,
  "shadow": null,
  "effect": {
   "png": "backhand-west-effect.png",
   "cell": [
    462,
    300
   ],
   "offset": [
    -193,
    -136
   ],
   "n": 24,
   "per": 3,
   "cols": 4,
   "sheets": [
    {
     "png": "backhand-west-effect.png",
     "n": 24,
     "cols": 4
    }
   ]
  }
 },
 "ready-east": {
  "png": "ready-east.png",
  "n": 3,
  "cell": [
   120,
   149
  ],
  "anchor": [
   60.0,
   148.0
  ],
  "fps": 9,
  "loop": false,
  "shadow": null,
  "effect": null
 },
 "ready-west": {
  "png": "ready-west.png",
  "n": 3,
  "cell": [
   120,
   149
  ],
  "anchor": [
   60.0,
   148.0
  ],
  "fps": 9,
  "loop": false,
  "shadow": null,
  "effect": null
 },
 "recover-east": {
  "png": "recover-east.png",
  "n": 4,
  "cell": [
   148,
   147
  ],
  "anchor": [
   74.0,
   144.0
  ],
  "fps": 9,
  "loop": false,
  "shadow": null,
  "effect": null
 },
 "recover-west": {
  "png": "recover-west.png",
  "n": 4,
  "cell": [
   148,
   147
  ],
  "anchor": [
   74.0,
   144.0
  ],
  "fps": 9,
  "loop": false,
  "shadow": null,
  "effect": null
 },
 "recover1-east": {
  "png": "recover1-east.png",
  "n": 3,
  "cell": [
   176,
   152
  ],
  "anchor": [
   88.0,
   149.0
  ],
  "fps": 9,
  "loop": false,
  "shadow": null,
  "effect": null
 },
 "recover1-west": {
  "png": "recover1-west.png",
  "n": 3,
  "cell": [
   176,
   152
  ],
  "anchor": [
   88.0,
   149.0
  ],
  "fps": 9,
  "loop": false,
  "shadow": null,
  "effect": null
 },
 "jump-east": {
  "png": "jump-east.png",
  "n": 4,
  "cell": [
   138,
   258
  ],
  "anchor": [
   69.0,
   253.0
  ],
  "fps": 9,
  "loop": false,
  "shadow": null,
  "effect": null
 },
 "jump-west": {
  "png": "jump-west.png",
  "n": 4,
  "cell": [
   138,
   258
  ],
  "anchor": [
   69.0,
   253.0
  ],
  "fps": 9,
  "loop": false,
  "shadow": null,
  "effect": null
 },
 "jump_cut-east": {
  "png": "jump_cut-east.png",
  "n": 8,
  "cell": [
   216,
   203
  ],
  "anchor": [
   108.0,
   196.0
  ],
  "fps": 14.3,
  "loop": false,
  "shadow": null,
  "effect": {
   "png": "jump_cut-east-effect.png",
   "cell": [
    428,
    219
   ],
   "offset": [
    5,
    -5
   ],
   "n": 24,
   "per": 3,
   "cols": 4,
   "sheets": [
    {
     "png": "jump_cut-east-effect.png",
     "n": 24,
     "cols": 4
    }
   ]
  }
 },
 "jump_cut-west": {
  "png": "jump_cut-west.png",
  "n": 8,
  "cell": [
   216,
   203
  ],
  "anchor": [
   108.0,
   196.0
  ],
  "fps": 14.3,
  "loop": false,
  "shadow": null,
  "effect": {
   "png": "jump_cut-west-effect.png",
   "cell": [
    428,
    219
   ],
   "offset": [
    -217,
    -5
   ],
   "n": 24,
   "per": 3,
   "cols": 4,
   "sheets": [
    {
     "png": "jump_cut-west-effect.png",
     "n": 24,
     "cols": 4
    }
   ]
  }
 },
 "climb-east": {
  "png": "climb-east.png",
  "n": 8,
  "cell": [
   70,
   150
  ],
  "anchor": [
   35.0,
   143.0
  ],
  "fps": 10,
  "loop": true,
  "shadow": null,
  "effect": null
 },
 "climb-west": {
  "png": "climb-west.png",
  "n": 8,
  "cell": [
   70,
   150
  ],
  "anchor": [
   35.0,
   143.0
  ],
  "fps": 10,
  "loop": true,
  "shadow": null,
  "effect": null
 },
 "grab-east": {
  "png": "grab-east.png",
  "n": 3,
  "cell": [
   106,
   172
  ],
  "anchor": [
   53.0,
   170.0
  ],
  "fps": 12,
  "loop": false,
  "shadow": null,
  "effect": null
 },
 "grab-west": {
  "png": "grab-west.png",
  "n": 3,
  "cell": [
   106,
   172
  ],
  "anchor": [
   53.0,
   170.0
  ],
  "fps": 12,
  "loop": false,
  "shadow": null,
  "effect": null
 }
}

const key = k => NAME + ':' + k

// an effect's sheets (a big one is cut into several, each within the 4096 px a phone's GPU takes): their texture keys, in order
const sheets = (k, a) => (a.effect.sheets || [a.effect]).map((s, j) => [key(k) + ':effect' + (j ? ':' + j : ''), s])

export function preload(scene, base = '') {
  for (const [k, a] of Object.entries(ANIMS)) {
    scene.load.spritesheet(key(k), base + a.png, { frameWidth: a.cell[0], frameHeight: a.cell[1] })
    if (a.shadow) scene.load.spritesheet(key(k) + ':shadow', base + a.shadow.png, { frameWidth: a.shadow.cell[0], frameHeight: a.shadow.cell[1] })
    if (a.effect) for (const [t, s] of sheets(k, a)) scene.load.spritesheet(t, base + s.png, { frameWidth: a.effect.cell[0], frameHeight: a.effect.cell[1] })
  }
}

export function create(scene) {
  for (const [k, a] of Object.entries(ANIMS)) {
    if (!scene.anims.exists(key(k)))
      scene.anims.create({ key: key(k), frames: scene.anims.generateFrameNumbers(key(k), { start: 0, end: a.n - 1 }), frameRate: a.fps, repeat: a.loop ? -1 : 0 })
    if (a.effect && !scene.anims.exists(key(k) + ':effect'))          // a swing's effect: `per` cells to each body frame, so at `per` times the pace; its frames run on from one sheet to the next
      scene.anims.create({ key: key(k) + ':effect', frames: sheets(k, a).flatMap(([t, s]) => scene.anims.generateFrameNumbers(t, { start: 0, end: (s.n ?? a.effect.n) - 1 })), frameRate: a.fps * a.effect.per, repeat: a.loop ? -1 : 0 })
  }
}

// A character on the scene: the body sprite, its shadow under it, and over it the effect of a swing (water, flame, leaves ...: shown
// only in the animations that have one). `depth` is the body's; the shadow is drawn at shadowDepth, the effect at effectDepth.
export function add(scene, x, y, { scale = 1, depth = 0, shadowDepth = -1, effectDepth = depth + 1 } = {}) {
  const shadow = scene.add.sprite(x, y, key("idle-east") + ':shadow', 0).setAlpha(SHADOW_ALPHA).setDepth(shadowDepth)
  const body = scene.add.sprite(x, y, key("idle-east"), 0).setDepth(depth)
  const effect = scene.add.sprite(x, y, key("idle-east"), 0).setDepth(effectDepth).setVisible(false)
  const c = { body, shadow, effect, x, y, scale, current: null, facing: null,
    has(action, facing) { return (action + '-' + facing) in ANIMS },
    // the facing drawn for this action nearest to the one asked for (itself when it is drawn)
    nearest(action, facing) {
      if (c.has(action, facing)) return facing
      const i = FACINGS.indexOf(facing); let best = null, bd = 99
      FACINGS.forEach((f, j) => {
        if (!c.has(action, f)) return
        const dd = Math.min(Math.abs(i - j), 8 - Math.abs(i - j))
        // between two as near: the one shown last, else the one turned more toward the viewer (west: south-west)
        const toViewer = x => { const k = FACINGS.indexOf(x); return Math.min(k, 8 - k) }
        if (dd < bd || (dd === bd && best !== c.facing && (f === c.facing || toViewer(f) < toViewer(best)))) { best = f; bd = dd }
      })
      return best
    },
    play(action, facing, restart = false) {
      const f = c.nearest(action, facing)
      if (!f) return c
      c.facing = f
      const k = action + '-' + f, a = ANIMS[k]
      if (!a || (k === c.current && !restart && (a.loop || body.anims.isPlaying))) return c
      c.current = k
      body.setOrigin(a.anchor[0] / a.cell[0], a.anchor[1] / a.cell[1]).play(key(k), false)
      shadow.setVisible(!!a.shadow)
      if (a.shadow) shadow.setTexture(key(k) + ':shadow', 0).setOrigin((a.anchor[0] - a.shadow.offset[0]) / a.shadow.cell[0], (a.anchor[1] - a.shadow.offset[1]) / a.shadow.cell[1])
      effect.setVisible(!!a.effect)
      if (a.effect) effect.setOrigin((a.anchor[0] - a.effect.offset[0]) / a.effect.cell[0], (a.anchor[1] - a.effect.offset[1]) / a.effect.cell[1]).play(key(k) + ':effect', false)
      else effect.anims.stop()
      return c
    },
    setPosition(nx, ny) { c.x = nx; c.y = ny; body.setPosition(nx, ny); shadow.setPosition(nx, ny); effect.setPosition(nx, ny); return c },
    setScale(s) { c.scale = s; body.setScale(s); shadow.setScale(s); effect.setScale(s); return c },
    setDepth(d, sd = shadowDepth, ed = d + 1) { body.setDepth(d); shadow.setDepth(sd); effect.setDepth(ed); return c },
    destroy() { body.destroy(); shadow.destroy(); effect.destroy() },
  }
  // the shadow shows the body's frame, read every step (a paused or hand-set frame is followed too)
  const follow = () => { const f = body.anims.currentFrame; if (f && shadow.visible && shadow.frame.name !== f.index - 1) shadow.setFrame(f.index - 1) }
  scene.events.on('postupdate', follow)
  body.once('destroy', () => scene.events.off('postupdate', follow))
  return c.setScale(scale).play("idle", "east")
}
