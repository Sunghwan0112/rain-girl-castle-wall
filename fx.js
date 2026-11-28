// The weather, the light and the small things that fly - all made by the game itself, with no picture files: rain behind and in front of
// the characters, drops bouncing off whatever can be stood on, the lanterns' glow, the wall darker under what juts out of it, a shadow
// under everything that walks, the water knocked out of a monster by a cut, and the dark corners of the screen.
const ADD = Phaser.BlendModes.ADD
const rnd = (a, b) => a + Math.random() * (b - a)

function canvas(scene, key, w, h, paint) { const t = scene.textures.createCanvas(key, w, h); paint(t.getContext(), w, h); t.refresh() }
function radial(c, w, h, stops) {
  const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2)
  for (const [at, a] of stops) g.addColorStop(at, `rgba(255,255,255,${a})`)
  c.fillStyle = g; c.fillRect(0, 0, w, h)
}

function textures(scene) {
  canvas(scene, 'fx-dot', 16, 16, (c, w, h) => radial(c, w, h, [[0, 1], [0.55, 0.95], [1, 0]]))
  canvas(scene, 'fx-soft', 64, 64, (c, w, h) => radial(c, w, h, [[0, 0.9], [0.5, 0.45], [1, 0]]))
  canvas(scene, 'fx-glow', 256, 256, (c, w, h) => radial(c, w, h, [[0, 0.9], [0.18, 0.42], [0.5, 0.12], [1, 0]]))
  canvas(scene, 'fx-streak', 4, 40, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,0.95)'); c.fillStyle = g; c.fillRect(1, 0, 2, h) })
  // (60 px, not 64: Phaser repeats a texture whose sides are powers of two, and the dark end showed as a thin line at the clear end)
  const fade = (c, w, h, across) => { const g = across ? c.createLinearGradient(0, 0, w, 0) : c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(8,12,26,0.6)'); g.addColorStop(0.4, 'rgba(8,12,26,0.22)'); g.addColorStop(1, 'rgba(8,12,26,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h) }
  canvas(scene, 'fx-shade', 4, 60, (c, w, h) => fade(c, w, h, false)); canvas(scene, 'fx-side', 60, 4, (c, w, h) => fade(c, w, h, true))
  canvas(scene, 'fx-ring', 128, 128, (c, w, h) => { c.strokeStyle = '#fff'; c.lineWidth = 7; c.beginPath(); c.arc(w / 2, h / 2, w / 2 - 6, 0, Math.PI * 2); c.stroke() })
  canvas(scene, 'fx-vignette', 320, 180, (c, w, h) => {            // clear in the middle, dark toward the corners (an ellipse the screen's shape)
    c.translate(w / 2, h / 2); c.scale(1, h / w); const g = c.createRadialGradient(0, 0, w * 0.33, 0, 0, w * 0.74)
    g.addColorStop(0, 'rgba(6,10,24,0)'); g.addColorStop(1, 'rgba(6,10,24,0.72)'); c.fillStyle = g; c.fillRect(-w, -w, w * 2, w * 2)
  })
}

export class Fx {
  constructor(scene, W, H) {
    this.s = scene; this.W = W; this.H = H; this.t = 0; textures(scene)
    // rain: streaks that fall across the screen (they do not scroll with the board) - many thin ones behind the characters, a few big ones in front
    const rain = (depth, n, every, alpha, size, speed) => scene.add.particles(0, 0, 'fx-streak', {
      x: { min: -60, max: W + 340 }, y: -60, lifespan: 1000 * (H + 140) / speed, speedY: { min: speed * 0.9, max: speed * 1.1 }, speedX: -speed * 0.23, rotate: 13,
      quantity: n, frequency: every, alpha: { min: alpha * 0.45, max: alpha }, scaleX: size, scaleY: { min: size * 0.7, max: size * 1.4 }, tint: 0xdcebff,
    }).setScrollFactor(0).setDepth(depth)
    rain(-3, 3, 18, 0.6, 0.8, 1050); rain(150, 1, 34, 0.75, 1.5, 1500)
    // the drops that bounce where rain lands, and the water a cut knocks out of a monster: to the east, to the west, all round
    this.drops = scene.add.particles(0, 0, 'fx-dot', { emitting: false, lifespan: { min: 170, max: 300 }, speed: { min: 40, max: 115 }, angle: { min: 235, max: 305 }, gravityY: 620,
      scale: { start: 0.28, end: 0.1 }, alpha: { start: 0.75, end: 0 }, tint: 0xe6f1ff }).setDepth(45)
    const water = (a0, a1) => scene.add.particles(0, 0, 'fx-dot', { emitting: false, lifespan: { min: 280, max: 620 }, speed: { min: 110, max: 430 }, angle: { min: a0, max: a1 }, gravityY: 1150,
      scale: { start: 0.8, end: 0.15 }, alpha: { start: 1, end: 0.15 }, tint: [0xbfe4ff, 0x8fd0ff, 0xffffff] }).setDepth(110)
    this.east = water(-75, 20); this.west = water(160, 255); this.round = water(180, 360)
    this.drip = scene.add.particles(0, 0, 'fx-dot', { emitting: false, lifespan: 560, speedY: { min: 20, max: 60 }, gravityY: 1100, scaleX: 0.22, scaleY: { start: 0.3, end: 0.6 }, alpha: { start: 0.85, end: 0.35 }, tint: 0xd8ecff }).setDepth(44)
    this.dt = 0
    this.gold = scene.add.particles(0, 0, 'fx-dot', { emitting: false, lifespan: { min: 500, max: 900 }, speedY: { min: -260, max: -90 }, speedX: { min: -70, max: 70 },
      scale: { start: 0.6, end: 0 }, alpha: { start: 1, end: 0 }, tint: [0xffe27a, 0xfff6c9], blendMode: ADD }).setDepth(111)
    scene.add.image(0, 0, 'fx-vignette').setOrigin(0).setDisplaySize(W, H).setScrollFactor(0).setDepth(890)
    this.red = scene.add.rectangle(W / 2, H / 2, W, H, 0xd8262c, 0).setScrollFactor(0).setDepth(891)
  }

  // a pool of warm light (a lantern): a wide soft one on the wall and a bright small one at the flame, breathing a little
  glow(x, y, tint = 0xffb866) {          // (returns its three pictures: the editor moves a lantern by making them again)
    return [[620, 0.46], [240, 0.4], [110, 0.8]].map(([size, alpha]) => {          // (a wide pool on the wall, a bright one round the lamp, the flame itself)
      const g = this.s.add.image(x, y, 'fx-glow').setBlendMode(ADD).setTint(tint).setAlpha(alpha).setDisplaySize(size, size).setDepth(-7.5)
      this.s.tweens.add({ targets: g, alpha: alpha * 0.74, duration: rnd(700, 1400), yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }); return g
    })
  }
  // the wall darker from y down for h px (up: darker toward y from above it - where a wall meets the ground)
  shade(x, y, w, h, up = false, depth = -9.5) { return this.s.add.image(x, y, 'fx-shade').setOrigin(0, up ? 1 : 0).setFlipY(up).setDisplaySize(w, h).setDepth(depth) }
  // the wall darker beside something that stands out from it (a tower): from x to the right for w px, or (left) to the left
  shadeSide(x, y, w, h, left = false, depth = -9.5) { this.s.add.image(x, y, 'fx-side').setOrigin(left ? 1 : 0, 0).setFlipX(left).setDisplaySize(w, h).setDepth(depth) }
  // a shadow for something that walks; `cast` puts it on the floor under the thing, smaller and fainter the higher the thing is
  shadow() { return this.s.add.image(0, 0, 'fx-soft').setTint(0x070b18).setDepth(38).setVisible(false) }
  cast(sh, x, y, floorY, w, alpha = 1) {
    if (floorY == null || floorY - y > 280 || alpha <= 0) return sh.setVisible(false)
    const k = 1 - (floorY - y) / 340; sh.setVisible(true).setPosition(x, floorY + 2).setDisplaySize(w * k, 15 * k).setAlpha(0.5 * k * alpha)
  }

  // a cut has landed at (x, y), the monster knocked to dir (1 east, -1 west): a flash, and water flying that way
  hit(x, y, dir, big) {
    (dir > 0 ? this.east : this.west).explode(big ? 18 : 11, x, y)
    const f = this.s.add.image(x, y, 'fx-glow').setBlendMode(ADD).setDepth(109).setDisplaySize(50, 50)
    this.s.tweens.add({ targets: f, displayWidth: big ? 210 : 160, displayHeight: big ? 210 : 160, alpha: 0, duration: 150, ease: 'Quad.easeOut', onComplete: () => f.destroy() })
  }
  ring(x, y, tint, size, ms = 420) {
    const r = this.s.add.image(x, y, 'fx-ring').setTint(tint).setDepth(108).setDisplaySize(size * 0.2, size * 0.2)
    this.s.tweens.add({ targets: r, displayWidth: size, displayHeight: size, alpha: 0, duration: ms, ease: 'Cubic.easeOut', onComplete: () => r.destroy() })
  }
  burst(x, y) { this.round.explode(26, x, y); this.ring(x, y, 0xcfeaff, 150) }                       // a monster comes apart
  levelUp(x, y) { this.gold.explode(34, x, y - 40); this.ring(x, y - 70, 0xffe27a, 300, 650); this.ring(x, y - 70, 0xffffff, 190, 500) }
  // feet leaving or meeting wet ground: a little spray and two puffs that slide apart
  puff(x, y, strong) {
    this.drops.explode(strong ? 9 : 5, x, y)
    for (const s of [-1, 1]) {
      const p = this.s.add.image(x + s * 8, y - 4, 'fx-soft').setTint(0xe8eef6).setAlpha(strong ? 0.5 : 0.34).setDepth(49).setDisplaySize(14, 9)
      this.s.tweens.add({ targets: p, x: x + s * (strong ? 40 : 26), y: y - 9, displayWidth: 36, displayHeight: 20, alpha: 0, duration: 300, ease: 'Quad.easeOut', onComplete: () => p.destroy() })
    }
  }
  pain() { this.red.setAlpha(0.3); this.s.tweens.add({ targets: this.red, alpha: 0, duration: 380 }) }

  // every frame: rain bouncing off the parts of the platforms that are on the screen
  update(dt, cam, platforms) {
    this.t += dt; this.dt += dt
    if (this.dt > 170) {                                           // water gathers under the wooden ledges and the wall-walk's edge and falls
      this.dt = 0; const p = platforms[Math.floor(Math.random() * platforms.length)]
      if (p.kind !== 'ground' && p.kind !== 'barrel') { const x0 = Math.max(p.x0, cam.scrollX), x1 = Math.min(p.x1, cam.scrollX + this.W); if (x1 > x0) this.drip.emitParticleAt(rnd(x0, x1), p.y + (p.kind === 'ledge' ? 16 : 30), 1) }
    }
    while (this.t > 22) {
      this.t -= 22; const p = platforms[Math.floor(Math.random() * platforms.length)]
      const x0 = Math.max(p.x0, cam.scrollX), x1 = Math.min(p.x1, cam.scrollX + this.W)
      if (x1 > x0 && p.y > cam.scrollY && p.y < cam.scrollY + this.H) this.drops.emitParticleAt(rnd(x0, x1), p.y, 1)
    }
  }
}
