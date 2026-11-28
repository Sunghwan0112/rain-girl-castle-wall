// THE PLACEMENT EDITOR - index.html?edit, served by tools/leveledit.py (which writes level.json; a plain static server cannot save).
// E: editing <-> playing (the game stands still while editing, and plays at once with what was moved). In editing every placed thing
// shows a handle, drawn over the board:
//   platforms (the line feet stand on): drag the line up or down; its ends sideways (a ledge's middle moves the whole ledge)
//   ladders and ropes: drag the top or the bottom end; the middle moves it (ends snap to a platform within 14 px)
//   lanterns, banners, barrels and bushes, the monsters' starting places, the townspeople and the ends of where they pace: drag them
// Moving a platform takes along what stands on it and the ladder ends that met it. Arrow keys or a drag on empty board move the view
// (Shift: faster). Delete removes what is chosen. Ctrl+S saves. The panel at the top left has the chosen thing's numbers to type in.
// Monsters start where they are marked when the page is loaded again (Reload); everything else changes at once.
// PAINTING ("칠하기"), two things: THE HOLES ("구멍") - cut out of the wall, what is behind shows through - and THE SEE-THROUGH PART ("투명 부분"): what is painted red over the wall is drawn in front of the characters and goes
// see-through while she is inside it (the tower's front parapet). Tools: the brush (drag), the eraser, a polygon filled or erased (click the
// corners; the first corner again, a double click or Enter closes it; Backspace takes back a corner, Esc drops it); mirrored across the board's middle
// by default (the wall's right half is its left half mirrored). Saved with the level, as assets/map/wall-front-mask.png.

const COL = { banner: 0x6f9bff, ground: 0x5fd35f, walk: 0x4fd3e6, ledge: 0xffa64d, tower: 0xc58cff, ladder: 0xffe14d, rope: 0xd9a066, lantern: 0xffcf6b, prop: 0x9fb6c8, spawn: 0xff6b6b, npc: 0x8affc1 }
const KIND_KO = { ground: '땅', walk: '성벽 길', ledge: '발판', tower: '망루 지붕' }
const R = 9          // a handle's reach, px (on the board)

export function attach(scene, L) { return new Editor(scene, L) }

class Editor {
  constructor(s, L) {
    this.s = s; this.L = L; this.on = false; this.sel = null; this.drag = null; this.dirty = false; this.hidden = []
    this.g = s.add.graphics().setDepth(2000).setVisible(false)
    this.labels = []          // (a pool of texts for the handles' names, reused every frame)
    this.panel(); this.keys(); this.paintSetup()
    s.input.on('pointerdown', (p) => this.down(p)); s.input.on('pointermove', (p) => this.move(p)); s.input.on('pointerup', () => this.up())
    this.toggle(true)
  }

  // ---- on and off -------------------------------------------------------------------------------------------------------------------
  toggle(on = !this.on) {
    const s = this.s, cam = s.cameras.main; this.on = on; this.g.setVisible(on); this.box.style.display = on ? 'block' : 'none'; if (this.layers) for (const ly of Object.values(this.layers)) ly.im.setVisible(on)
    if (on) {
      this.hidden = s.children.list.filter((o) => o.depth >= 880 && o.depth < 1990 && o.visible);          // (the HUD and the cards - not the editor's own layers, 1999 and up) this.hidden.forEach((o) => o.setVisible(false))   // (the HUD and the cards: out of the way)
      cam.stopFollow(); s.anims.pauseAll()
    } else {
      this.hidden.forEach((o) => o.setVisible(true)); this.hidden = []; this.labels.forEach((t) => t.setVisible(false))
      cam.startFollow(s.camTarget, true, 0.12, 0.12); s.anims.resumeAll()
      if (s.tap) s.tap.jump = s.tap.attack = false          // (keys pressed while editing are not a jump or a cut)
    }
    this.note(on ? '편집 중 - E를 누르면 바로 플레이' : '플레이 중 - E를 누르면 편집')
  }

  keys() {
    const kb = this.s.input.keyboard
    kb.on('keydown-E', (e) => { if (!this.typing(e)) this.toggle() })
    kb.on('keydown-DELETE', (e) => { if (this.on && !this.typing(e)) this.remove() })
    kb.on('keydown-BACKSPACE', (e) => { if (!this.on || this.typing(e)) return; if (this.poly && this.poly.length) { this.poly.pop(); return } this.remove() })
    kb.on('keydown-ENTER', (e) => { if (this.on && !this.typing(e) && this.poly) this.closePoly() })
    kb.on('keydown-ESC', (e) => { if (this.on && this.poly) { this.poly = []; this.note('다각형을 취소했어요') } })
    window.addEventListener('keydown', (e) => { if (e.key === 's' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); this.save() } })
    this.arrows = kb.addKeys({ left: 'LEFT', right: 'RIGHT', up: 'UP', down: 'DOWN', shift: 'SHIFT' })
  }
  typing(e) { return e && e.target && /INPUT|SELECT/.test(e.target.tagName) }

  update(dt) {
    for (const o of this.s.children.list) if (o.depth >= 880 && o.depth < 1990 && o.visible) { o.setVisible(false); this.hidden.push(o) }
    const cam = this.s.cameras.main, a = this.arrows, v = dt * (a.shift.isDown ? 2.4 : 0.8)
    if (!this.typing({ target: document.activeElement })) {
      if (a.left.isDown) cam.scrollX -= v; if (a.right.isDown) cam.scrollX += v; if (a.up.isDown) cam.scrollY -= v; if (a.down.isDown) cam.scrollY += v
    }
    this.draw()
  }

  // ---- what can be taken hold of ------------------------------------------------------------------------------------------------------
  handles() {
    const s = this.s, L = this.L, out = []
    L.PLATFORMS.forEach((p, i) => {
      out.push({ t: 'plat', o: p, i, part: 'x0', x: p.x0, y: p.y }, { t: 'plat', o: p, i, part: 'x1', x: p.x1, y: p.y }, { t: 'plat', o: p, i, part: 'line', x0: p.x0, x1: p.x1, y: p.y })
    })
    L.LADDERS.forEach((l, i) => out.push({ t: 'ladder', o: l, i, part: 'top', x: l.x, y: l.top }, { t: 'ladder', o: l, i, part: 'bottom', x: l.x, y: l.bottom }, { t: 'ladder', o: l, i, part: 'body', x: l.x, y0: l.top, y1: l.bottom }))
    L.LANTERNS.forEach((q, i) => { const im = s.lanternVis[i]?.[0]; if (im) out.push({ t: 'lantern', o: q, i, part: 'box', bx: im.x - 8, by: im.y, bw: im.displayWidth + 16, bh: im.displayHeight }) })
    L.BANNERS.forEach((q, i) => out.push({ t: 'banner', o: q, i, part: 'box', bx: q[0] - 24, by: q[1], bw: 48, bh: 150 }))
    L.PROPS.forEach((q, i) => { const im = s.propVis[i]?.[0]; const w = im ? im.displayWidth : 60, h = im ? im.displayHeight : 60; out.push({ t: 'prop', o: q, i, part: 'box', bx: q[0] - w / 2, by: s.far + 8 - h, bw: w, bh: h }) })
    L.SPAWNS.forEach((q, i) => { const p = L.PLATFORMS[q[1]]; if (p) out.push({ t: 'spawn', o: q, i, part: 'pt', x: q[2], y: p.y - 22 }) })
    s.npcs.forEach((o, i) => out.push({ t: 'npc', o, i, part: 'pt', x: o.x, y: o.y - 40 }, { t: 'npc', o, i, part: 'x0', x: o.x0, y: o.y + 8 }, { t: 'npc', o, i, part: 'x1', x: o.x1, y: o.y + 8 }))
    return out
  }
  hit(h, x, y) {
    if (h.part === 'line') return x >= h.x0 && x <= h.x1 && Math.abs(y - h.y) <= R - 3
    if (h.part === 'body') return Math.abs(x - h.x) <= R + 4 && y >= h.y0 && y <= h.y1
    if (h.part === 'box') return x >= h.bx && x <= h.bx + h.bw && y >= h.by && y <= h.by + h.bh
    return Math.hypot(x - h.x, y - h.y) <= R + 2
  }
  // what is under the pointer: ends and points before lines and bodies, small things before big ones
  pick(x, y) {
    const rank = { x0: 0, x1: 0, top: 0, bottom: 0, pt: 1, box: 2, body: 3, line: 4 }
    return this.handles().filter((h) => this.hit(h, x, y)).sort((a, b) => rank[a.part] - rank[b.part])[0] || null
  }

  // ---- dragging -----------------------------------------------------------------------------------------------------------------------
  down(ptr) {
    if (!this.on || ptr.event?.target?.tagName !== 'CANVAS') return
    if (this.painting && this.tool.startsWith('poly')) {          // a polygon: a corner a click; closed on the first corner, a double click or Enter
      const m = this.maskAt(ptr), P = this.poly, f = P[0]
      if (P.length >= 3 && (Math.hypot(m.x - f.x, m.y - f.y) < 12 || ptr.event.detail >= 2)) return this.closePoly()
      P.push(m); return
    }
    if (this.painting) { const m = this.maskAt(ptr); this.stroke = m; this.dab(m.x, m.y, m.x, m.y); return }
    const w = this.s.cameras.main.getWorldPoint(ptr.x, ptr.y), h = this.pick(w.x, w.y)
    if (h) { this.sel = h; this.drag = { h, x: w.x, y: w.y, start: this.snapshot(h) }; this.fill() }
    else { this.sel = null; this.drag = { pan: true, sx: ptr.x, sy: ptr.y, cx: this.s.cameras.main.scrollX, cy: this.s.cameras.main.scrollY }; this.fill() }
  }
  snapshot(h) { const o = h.o; return Array.isArray(o) ? [...o] : { ...o, vis: undefined } }
  move(ptr) {
    if (this.on && this.painting) this.hover = this.maskAt(ptr)
    if (this.on && this.stroke) { const m = this.maskAt(ptr); this.dab(this.stroke.x, this.stroke.y, m.x, m.y); this.stroke = m; return }
    if (!this.on || !this.drag) return
    const cam = this.s.cameras.main, d = this.drag
    if (d.pan) { cam.scrollX = d.cx - (ptr.x - d.sx); cam.scrollY = d.cy - (ptr.y - d.sy); return }
    const w = cam.getWorldPoint(ptr.x, ptr.y), dx = Math.round(w.x - d.x), dy = Math.round(w.y - d.y), h = d.h, o = h.o, st = d.start
    if (h.t === 'plat') {
      if (h.part === 'x0') o.x0 = Math.min(st.x0 + dx, o.x1 - 20)
      else if (h.part === 'x1') o.x1 = Math.max(st.x1 + dx, o.x0 + 20)
      else { this.platY(o, st.y + dy); if (o.kind === 'ledge') { o.x0 = st.x0 + dx; o.x1 = st.x1 + dx } }
      this.s.buildLedge(o)
    } else if (h.t === 'ladder') {
      if (h.part === 'top') o.top = Math.min(this.snapY(st.top + dy), o.bottom - 20)
      else if (h.part === 'bottom') o.bottom = Math.max(this.snapY(st.bottom + dy), o.top + 20)
      else { o.x = st.x + dx; const top = this.snapY(st.top + dy); o.bottom += top - o.top; o.top = top }
      this.s.buildLadder(o)
    } else if (h.t === 'lantern') { o[0] = st[0] + dx; o[1] = st[1] + dy; this.rebuildLantern(h.i) }
    else if (h.t === 'prop') { o[0] = st[0] + dx; this.rebuildProp(h.i) }
    else if (h.t === 'banner') { o[0] = st[0] + dx; o[1] = st[1] + dy; this.rebuildBanner(h.i) }
    else if (h.t === 'spawn') { o[2] = st[2] + dx; const p = this.platAt(w.x, w.y); if (p >= 0) o[1] = p }
    else if (h.t === 'npc') {
      if (h.part === 'x0') o.x0 = Math.min(st.x0 + dx, o.x1 - 10)
      else if (h.part === 'x1') o.x1 = Math.max(st.x1 + dx, o.x0 + 10)
      else { o.x = o.goal = st.x + dx; o.x0 = st.x0 + dx; o.x1 = st.x1 + dx; const p = this.platAt(w.x, w.y + 40); if (p >= 0) { o.plat = p; o.y = this.L.PLATFORMS[p].y } }
      Object.assign(this.L.NPCS[h.i], { plat: o.plat, x: o.x, x0: o.x0, x1: o.x1 }); o.spr.setPosition(Math.round(o.x), o.y)
    }
    this.dirty = true; this.fill(false)
  }
  up() {
    this.drag = null
    if (this.stroke) { this.stroke = null; this.painted() }          // (the game's pictures made again from the masks)
  }

  // ---- painting: the see-through part and the holes ---------------------------------------------------------------------------------------
  // Two masks over the wall's picture, one painted at a time ("칠할 것"): FRONT - drawn in front of the characters, see-through while she is in
  // it (shown red); HOLES - cut out of the wall, what is behind shows through (shown sky blue while it is painted). Each is a canvas the game
  // reads, and a tinted view of it over the board.
  paintSetup() {
    const s = this.s, wall = s.textures.get('wall').getSourceImage(), W = wall.width, H = wall.height
    const layer = (name, from, col, file) => {
      const mask = document.createElement('canvas'); mask.width = W; mask.height = H; const mx = mask.getContext('2d')
      if (s.textures.exists(from)) mx.drawImage(s.textures.get(from).getSourceImage(), 0, 0, W, H)
      const view = s.textures.createCanvas(name + '-paint', W, H), vx = view.getContext()
      vx.drawImage(mask, 0, 0); vx.globalCompositeOperation = 'source-in'; vx.fillStyle = col; vx.fillRect(0, 0, W, H); vx.globalCompositeOperation = 'source-over'; view.refresh()
      const im = s.add.image(s.wallAt[0], s.wallAt[1], name + '-paint').setOrigin(0).setDepth(1999).setAlpha(name === 'front' ? 0.3 : 0).setVisible(this.on)
      return { name, mask, mx, view, vx, im, col, file, dirty: false }
    }
    this.layers = { front: layer('front', 'wall-front-mask', '#ff3040', 'assets/map/wall-front-mask.png'), holes: layer('holes', 'wall-holes', '#40c8ff', 'assets/map/wall-holes.png') }
    s.frontMask = this.layers.front.mask; s.holeMask = this.layers.holes.mask
    this.target = 'front'; this.painting = false; this.tool = 'brush'; this.poly = []; this.hover = null; this.brush = 24; this.mirror = true
  }
  get lay() { return this.layers[this.target] }
  // after a stroke: the game's pictures made again from the masks - the holes cut out of the wall, then the front patches from that wall
  painted() { const ly = this.lay; ly.dirty = this.dirty = true; if (ly.name === 'holes') this.s.buildWallLive(); this.s.buildFront() }
  maskAt(ptr) { const w = this.s.cameras.main.getWorldPoint(ptr.x, ptr.y); return { x: Math.round(w.x - this.s.wallAt[0]), y: Math.round(w.y - this.s.wallAt[1]) } }
  dab(x0, y0, x1, y1) {
    const ly = this.lay, W = ly.mask.width, lines = [[x0, y0, x1, y1]]; if (this.mirror) lines.push([W - 1 - x0, y0, W - 1 - x1, y1])
    for (const [a, b, c, d] of lines) for (const [ctx, col] of [[ly.mx, '#fff'], [ly.vx, ly.col]]) {
      ctx.globalCompositeOperation = this.tool === 'erase' ? 'destination-out' : 'source-over'; ctx.strokeStyle = col; ctx.lineWidth = this.brush; ctx.lineCap = 'round'
      ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke(); ctx.globalCompositeOperation = 'source-over'
    }
    ly.view.refresh(); if (ly.name === 'holes') this.s.buildWallLive()          // (a hole shows as it is cut)
  }
  // a polygon closed: filled (or cut out) on the mask and its view, mirrored if the mirror is on
  closePoly() {
    const P = this.poly, ly = this.lay; if (P.length < 3) return this.note('꼭짓점이 3개 이상이어야 해요'); this.poly = []
    const W = ly.mask.width, shapes = [P]; if (this.mirror) shapes.push(P.map((q) => ({ x: W - 1 - q.x, y: q.y })))
    for (const S of shapes) for (const [ctx, col] of [[ly.mx, '#fff'], [ly.vx, ly.col]]) {
      ctx.globalCompositeOperation = this.tool === 'polyerase' ? 'destination-out' : 'source-over'; ctx.fillStyle = col
      ctx.beginPath(); S.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.closePath(); ctx.fill(); ctx.globalCompositeOperation = 'source-over'
    }
    ly.view.refresh(); this.painted()
    this.note(this.tool === 'polyerase' ? '다각형만큼 지웠어요' : '다각형을 칠했어요')
  }
  setTool(t) {
    this.tool = t; this.poly = []
    for (const [id, k] of [['#ed-brushtool', 'brush'], ['#ed-erase', 'erase'], ['#ed-polyfill', 'polyfill'], ['#ed-polyerase', 'polyerase']]) this.box.querySelector(id).style.background = t === k ? '#7a2630' : '#232a36'
    this.note({ brush: '붓: 끌어서 칠해요', erase: '지우개: 끌어서 지워요', polyfill: '다각형 칠하기: 꼭짓점을 클릭하고, 첫 점을 다시 클릭(또는 더블클릭·Enter)하면 채워요. Backspace: 점 하나 취소, Esc: 다각형 취소',
      polyerase: '다각형 지우기: 꼭짓점을 클릭하고, 첫 점을 다시 클릭(또는 더블클릭·Enter)하면 그만큼 지워요' }[t])
  }
  setTarget(t) {
    this.target = t; this.poly = []
    for (const [id, k] of [['#ed-tfront', 'front'], ['#ed-tholes', 'holes']]) this.box.querySelector(id).style.background = t === k ? '#7a2630' : '#232a36'
    for (const ly of Object.values(this.layers)) ly.im.setAlpha(ly.name === t ? 0.55 : ly.name === 'front' ? 0.15 : 0)
    this.note(t === 'holes' ? '구멍: 칠한 곳의 성벽이 뚫려 뒤가 보여요 (하늘색 표시는 칠하는 동안만 보여요). 지우개·다각형 지우기로 메워요'
      : '투명 부분: 빨간 곳이 캐릭터 앞에 그려지고, 주인공이 그 안에 들어가면 투명해져요')
  }
  setPainting(on) {
    this.painting = on; this.sel = null; this.poly = []; this.fill()
    if (on) { this.setTool(this.tool); this.setTarget(this.target) } else { this.layers.front.im.setAlpha(0.3); this.layers.holes.im.setAlpha(0) }
    const b = this.box; b.querySelector('#ed-paintopts').style.display = on ? 'inline' : 'none'; b.querySelector('#ed-paint').style.background = on ? '#7a2630' : '#232a36'
    if (!on) this.note('편집 중 - E를 누르면 바로 플레이')
  }

  // a platform's line moved: what stands on it and the ladder ends that met it go with it
  platY(p, y) {
    const old = p.y, s = this.s; if (y === old) return; p.y = y
    for (const l of this.L.LADDERS) {          // (only the ladders at THIS platform: one at another of the same height stays where it is)
      if (l.x < p.x0 - 30 || l.x > p.x1 + 30) continue
      let ch = false; if (Math.abs(l.top - old) < 2) { l.top = y; ch = true } if (Math.abs(l.bottom - old) < 2) { l.bottom = y; ch = true } if (ch) s.buildLadder(l)
    }
    for (const m of s.monsters) if (m.plat === p) { m.base += y - old; m.y += y - old }
    for (const o of s.npcs) if (this.L.PLATFORMS[o.plat] === p) o.y = y
    if (s.p.on === p) s.p.y = y
    for (const o of s.npcs) o.spr.setPosition(Math.round(o.x), o.y)
  }
  snapY(y) { let best = y, d = 15; for (const p of this.L.PLATFORMS) if (Math.abs(p.y - y) < d) { d = Math.abs(p.y - y); best = p.y } return best }
  platAt(x, y) { let best = -1, d = 60; this.L.PLATFORMS.forEach((p, i) => { if (x >= p.x0 && x <= p.x1 && Math.abs(p.y - y) < d) { d = Math.abs(p.y - y); best = i } }); return best }
  rebuildLantern(i) { this.s.unbuild(this.s.lanternVis[i]); this.s.lanternVis[i] = this.s.buildLantern(this.L.LANTERNS[i]) }
  rebuildBanner(i) { this.s.unbuild(this.s.bannerVis[i]); this.s.bannerVis[i] = this.s.buildBanner(this.L.BANNERS[i]) }
  rebuildProp(i) { this.s.unbuild(this.s.propVis[i]); this.s.propVis[i] = this.s.buildProp(this.L.PROPS[i]); this.s.makeBarrelTops() }          // (a barrel's lid goes with it)

  // ---- adding and removing ------------------------------------------------------------------------------------------------------------
  centre() { const c = this.s.cameras.main; return { x: Math.round(c.scrollX + c.width / 2), y: Math.round(c.scrollY + c.height / 2) } }
  add(what) {
    const { x, y } = this.centre(), L = this.L, s = this.s
    if (what === 'ledge') { const p = { x0: x - 200, x1: x + 200, y, kind: 'ledge' }; L.PLATFORMS.push(p); s.buildLedge(p); this.sel = { t: 'plat', o: p, i: L.PLATFORMS.length - 1, part: 'line' } }
    else if (what === 'ladder' || what === 'rope') { const l = { x, top: this.snapY(y - 100), bottom: this.snapY(y + 100) }; if (what === 'rope') l.rope = true; L.LADDERS.push(l); s.buildLadder(l); this.sel = { t: 'ladder', o: l, i: L.LADDERS.length - 1, part: 'body' } }
    else if (what === 'lantern') { L.LANTERNS.push([x, y]); s.lanternVis.push(s.buildLantern(L.LANTERNS.at(-1))); this.sel = { t: 'lantern', o: L.LANTERNS.at(-1), i: L.LANTERNS.length - 1, part: 'box' } }
    else if (what === 'banner') { L.BANNERS.push([x, y - 75]); s.bannerVis.push(s.buildBanner(L.BANNERS.at(-1))); this.sel = { t: 'banner', o: L.BANNERS.at(-1), i: L.BANNERS.length - 1, part: 'box' } }
    else if (what === 'barrel' || what === 'bush') { L.PROPS.push([x, what]); s.propVis.push(s.buildProp(L.PROPS.at(-1))); s.makeBarrelTops(); this.sel = { t: 'prop', o: L.PROPS.at(-1), i: L.PROPS.length - 1, part: 'box' } }
    else if (L.MONSTERS[what]) { const p = Math.max(0, this.platAt(x, y + 200)); L.SPAWNS.push([what, p, x]); this.sel = { t: 'spawn', o: L.SPAWNS.at(-1), i: L.SPAWNS.length - 1, part: 'pt' } }
    this.dirty = true; this.fill()
  }
  remove() {
    const h = this.sel, L = this.L, s = this.s; if (!h) return
    if (h.t === 'plat') {
      if (h.o.kind === 'ground') return this.note('땅은 지울 수 없어요')
      const i = L.PLATFORMS.indexOf(h.o); s.unbuild(h.o.vis); L.PLATFORMS.splice(i, 1)
      for (let k = L.SPAWNS.length - 1; k >= 0; k--) { if (L.SPAWNS[k][1] === i) L.SPAWNS.splice(k, 1); else if (L.SPAWNS[k][1] > i) L.SPAWNS[k][1]-- }          // (what started on it goes too)
      for (const n of [...L.NPCS, ...s.npcs]) { if (n.plat === i) n.plat = 0; else if (n.plat > i) n.plat-- }
    } else if (h.t === 'ladder') { s.unbuild(h.o.vis); L.LADDERS.splice(L.LADDERS.indexOf(h.o), 1) }
    else if (h.t === 'lantern') { const i = L.LANTERNS.indexOf(h.o); s.unbuild(s.lanternVis[i]); L.LANTERNS.splice(i, 1); s.lanternVis.splice(i, 1) }
    else if (h.t === 'banner') { const i = L.BANNERS.indexOf(h.o); s.unbuild(s.bannerVis[i]); L.BANNERS.splice(i, 1); s.bannerVis.splice(i, 1) }
    else if (h.t === 'prop') { const i = L.PROPS.indexOf(h.o); s.unbuild(s.propVis[i]); L.PROPS.splice(i, 1); s.propVis.splice(i, 1); s.makeBarrelTops() }
    else if (h.t === 'spawn') L.SPAWNS.splice(L.SPAWNS.indexOf(h.o), 1)
    else return this.note('마을 사람은 지울 수 없어요 (옮기기만)')
    this.sel = null; this.dirty = true; this.fill()
  }

  // ---- saving -------------------------------------------------------------------------------------------------------------------------
  level() {
    const L = this.L
    return { platforms: L.PLATFORMS.map(({ x0, x1, y, kind }) => ({ x0, x1, y, kind })), ladders: L.LADDERS.map(({ x, top, bottom, rope }) => (rope ? { x, top, bottom, rope: true } : { x, top, bottom })),
      lanterns: L.LANTERNS.map(([x, y]) => [x, y]), banners: L.BANNERS.map(([x, y]) => [x, y]), props: L.PROPS.map(([x, k]) => [x, k]), spawns: L.SPAWNS.map(([t, p, x]) => [t, p, x]),
      npcs: Object.fromEntries(L.NPCS.map((n) => [n.key, { plat: n.plat, x: n.x, x0: n.x0, x1: n.x1 }])) }
  }
  async save() {
    const body = JSON.stringify(this.level(), null, 1)
    try {
      const r = await fetch('level.json', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body })
      if (!r.ok) throw new Error(r.status + ' ' + (await r.text()).slice(0, 80))
      let also = ''
      for (const ly of Object.values(this.layers)) {
        if (!ly.dirty) continue
        const png = await new Promise((ok) => ly.mask.toBlob(ok, 'image/png'))
        const r2 = await fetch(ly.file, { method: 'POST', headers: { 'Content-Type': 'image/png' }, body: png })
        if (!r2.ok) throw new Error(ly.name + ' ' + r2.status); ly.dirty = false; also += ly.name === 'front' ? ' + 투명 부분' : ' + 구멍'
      }
      this.dirty = false; this.note('저장했어요: level.json' + also + ' (' + (await r.text()) + ')')
    } catch (e) {          // (served by a plain static server: no saving there - the file is handed over instead)
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([body], { type: 'application/json' })); a.download = 'level.json'; a.click()
      this.note('이 서버는 저장을 못 해서 level.json을 내려받았어요 - 게임 폴더에 넣으세요 (tools/leveledit.py로 열면 바로 저장돼요)')
    }
  }

  // ---- drawing the handles ------------------------------------------------------------------------------------------------------------
  draw() {
    const g = this.g, s = this.s, L = this.L, sel = this.sel; g.clear(); let n = 0
    const label = (x, y, str, col) => {
      let t = this.labels[n++]; if (!t) { t = s.add.text(0, 0, '', { fontFamily: 'monospace', fontSize: '12px', color: '#fff', backgroundColor: 'rgba(0,0,0,0.6)', padding: { x: 3, y: 1 } }).setDepth(2001); this.labels.push(t) }
      t.setText(str).setPosition(Math.round(x), Math.round(y)).setColor('#' + col.toString(16).padStart(6, '0')).setVisible(true)
    }
    const isSel = (o) => sel && sel.o === o
    L.PLATFORMS.forEach((p) => {
      const c = COL[p.kind] || 0xffffff, w = isSel(p) ? 4 : 2
      g.lineStyle(w, c, 0.95).lineBetween(p.x0, p.y, p.x1, p.y); g.fillStyle(c, 1).fillRect(p.x0 - 5, p.y - 5, 10, 10).fillRect(p.x1 - 5, p.y - 5, 10, 10)
      label(Math.max(p.x0, s.cameras.main.scrollX + 8) + 8, p.y + 4, `${KIND_KO[p.kind] || p.kind} y ${p.y}`, c)
    })
    L.LADDERS.forEach((l) => {
      const c = l.rope ? COL.rope : COL.ladder; g.lineStyle(isSel(l) ? 4 : 2, c, 0.95).lineBetween(l.x, l.top, l.x, l.bottom)
      g.fillStyle(c, 1).fillCircle(l.x, l.top, 6).fillCircle(l.x, l.bottom, 6); label(l.x + 9, l.top + 6, `${l.rope ? '밧줄' : '사다리'} ${l.top}→${l.bottom}`, c)
    })
    L.LANTERNS.forEach((q, i) => { const im = s.lanternVis[i]?.[0]; if (im) g.lineStyle(isSel(q) ? 3 : 1.5, COL.lantern, 0.9).strokeRect(im.x - 8, im.y, im.displayWidth + 16, im.displayHeight) })
    L.BANNERS.forEach((q) => { g.lineStyle(isSel(q) ? 3 : 1.5, COL.banner, 0.9).strokeRect(q[0] - 24, q[1], 48, 150); label(q[0] - 22, q[1] - 16, '깃발', COL.banner) })
    L.PROPS.forEach((q, i) => { const im = s.propVis[i]?.[0]; if (im) g.lineStyle(isSel(q) ? 3 : 1.5, COL.prop, 0.9).strokeRect(q[0] - im.displayWidth / 2, s.far + 8 - im.displayHeight, im.displayWidth, im.displayHeight) })
    L.SPAWNS.forEach((q) => { const p = L.PLATFORMS[q[1]]; if (!p) return; g.fillStyle(COL.spawn, isSel(q) ? 1 : 0.8).fillCircle(q[2], p.y - 22, isSel(q) ? 9 : 7); label(q[2] + 10, p.y - 32, q[0], COL.spawn) })
    s.npcs.forEach((o) => {
      g.lineStyle(isSel(o) ? 3 : 1.5, COL.npc, 0.9).lineBetween(o.x0, o.y + 8, o.x1, o.y + 8); g.fillStyle(COL.npc, 1).fillRect(o.x0 - 4, o.y + 4, 8, 8).fillRect(o.x1 - 4, o.y + 4, 8, 8).fillCircle(o.x, o.y - 40, 7)
      label(o.x + 10, o.y - 50, o.key, COL.npc)
    })
    if (this.painting && this.poly.length) {
      const [ox, oy] = s.wallAt, P = this.poly.map((q) => ({ x: q.x + ox, y: q.y + oy })), col = this.tool === 'polyerase' ? 0x66ccff : 0xff3040
      g.lineStyle(2, col, 1); P.forEach((q, i) => i && g.lineBetween(P[i - 1].x, P[i - 1].y, q.x, q.y))
      if (this.hover) { g.lineStyle(1, col, 0.7).lineBetween(P.at(-1).x, P.at(-1).y, this.hover.x + ox, this.hover.y + oy) }
      g.fillStyle(col, 1); P.forEach((q, i) => g.fillRect(q.x - (i ? 3 : 6), q.y - (i ? 3 : 6), i ? 6 : 12, i ? 6 : 12))
    }
    for (let k = n; k < this.labels.length; k++) this.labels[k].setVisible(false)
  }

  // ---- the panel ------------------------------------------------------------------------------------------------------------------------
  panel() {
    const b = this.box = document.createElement('div')
    b.style.cssText = 'position:fixed;left:8px;top:8px;z-index:20;background:rgba(14,18,26,.92);color:#e8e2d0;font:13px/1.45 system-ui,sans-serif;padding:10px 12px;border:1px solid #d9b45a;border-radius:6px;max-width:330px;user-select:none'
    const monsters = Object.keys(this.L.MONSTERS).map((k) => `<option>${k}</option>`).join('')
    b.innerHTML = `<b style="color:#e6c36a">배치 편집기</b> <span style="opacity:.7">E: 편집/플레이 · Del: 지우기 · Ctrl+S: 저장</span>
      <div style="opacity:.75;margin:4px 0">핸들을 끌어서 옮겨요. 방향키(Shift: 빠르게)나 빈 곳 끌기: 화면 이동</div>
      <div id="ed-sel" style="margin:6px 0;padding:6px;background:rgba(255,255,255,.05);border-radius:4px">아무것도 고르지 않음</div>
      <div style="display:flex;flex-wrap:wrap;gap:4px;margin:6px 0">
        <button data-add="ledge">+ 발판</button><button data-add="ladder">+ 사다리</button><button data-add="rope">+ 밧줄</button>
        <button data-add="lantern">+ 랜턴</button><button data-add="banner">+ 깃발</button><button data-add="barrel">+ 통</button><button data-add="bush">+ 덤불</button>
        <select id="ed-mon">${monsters}</select><button id="ed-addmon">+ 몬스터</button>
      </div>
      <div style="margin:6px 0;border-top:1px solid #334;padding-top:6px"><button id="ed-paint">칠하기 (투명 부분·구멍)</button>
        <span id="ed-paintopts" style="display:none"><br>칠할 것: <button id="ed-tfront">투명 부분</button> <button id="ed-tholes">구멍</button><br><button id="ed-brushtool">붓</button> <button id="ed-erase">지우개</button> <button id="ed-polyfill">다각형 칠하기</button> <button id="ed-polyerase">다각형 지우기</button><br>굵기 <input id="ed-brush" type="range" min="6" max="90" value="24" style="width:70px;vertical-align:middle">
        <label><input id="ed-mirror" type="checkbox" checked> 좌우 대칭</label> <button id="ed-clearmask">다 지우기</button></span></div>
      <div style="display:flex;gap:4px"><button id="ed-save" style="font-weight:bold">저장</button><button id="ed-del">지우기</button><button id="ed-reload">다시 불러오기</button></div>
      <div id="ed-note" style="margin-top:6px;color:#9fd3a8"></div>`
    document.body.appendChild(b)
    for (const btn of b.querySelectorAll('button')) btn.style.cssText = 'background:#232a36;color:#e8e2d0;border:1px solid #556;border-radius:4px;padding:3px 7px;cursor:pointer;font:inherit'
    b.querySelectorAll('[data-add]').forEach((btn) => (btn.onclick = () => this.add(btn.dataset.add)))
    b.querySelector('#ed-addmon').onclick = () => this.add(b.querySelector('#ed-mon').value)
    b.querySelector('#ed-paint').onclick = () => this.setPainting(!this.painting)
    for (const [id, k] of [['#ed-brushtool', 'brush'], ['#ed-erase', 'erase'], ['#ed-polyfill', 'polyfill'], ['#ed-polyerase', 'polyerase']]) b.querySelector(id).onclick = () => this.setTool(k)
    b.querySelector('#ed-tfront').onclick = () => this.setTarget('front'); b.querySelector('#ed-tholes').onclick = () => this.setTarget('holes')
    b.querySelector('#ed-brush').oninput = (ev) => { this.brush = Number(ev.target.value) }
    b.querySelector('#ed-mirror').onchange = (ev) => { this.mirror = ev.target.checked }
    b.querySelector('#ed-clearmask').onclick = () => {
      const ly = this.lay; if (!confirm(ly.name === 'holes' ? '뚫은 구멍을 모두 메울까요?' : '칠한 투명 부분을 모두 지울까요?')) return
      ly.mx.clearRect(0, 0, ly.mask.width, ly.mask.height); ly.vx.clearRect(0, 0, ly.mask.width, ly.mask.height); ly.view.refresh(); this.painted()
    }
    b.querySelector('#ed-save').onclick = () => this.save(); b.querySelector('#ed-del').onclick = () => this.remove()
    b.querySelector('#ed-reload').onclick = () => { if (!this.dirty || confirm('저장하지 않은 변경이 있어요. 그래도 다시 불러올까요?')) location.reload() }
    window.addEventListener('beforeunload', (e) => { if (this.dirty) { e.preventDefault(); e.returnValue = '' } })
  }
  note(str) { const el = this.box && this.box.querySelector('#ed-note'); if (el) el.textContent = str }
  // the chosen thing's numbers, to be typed in
  fill(rebuildInputs = true) {
    const el = this.box.querySelector('#ed-sel'), h = this.sel
    if (!h) { el.textContent = '아무것도 고르지 않음'; return }
    const F = {
      plat: [['y', '발이 서는 높이 y'], ['x0', '왼쪽 끝 x0'], ['x1', '오른쪽 끝 x1']], ladder: [['x', 'x'], ['top', '위 끝'], ['bottom', '아래 끝']],
      lantern: [[0, 'x'], [1, 'y']], banner: [[0, 'x'], [1, '위 끝 y']], prop: [[0, 'x']], spawn: [[2, 'x'], [1, '발판 번호']], npc: [['x', 'x'], ['x0', '걷는 범위 왼쪽'], ['x1', '걷는 범위 오른쪽']] }[h.t]
    const name = { plat: KIND_KO[h.o.kind] || h.o.kind, ladder: h.o.rope ? '밧줄' : '사다리', lantern: '랜턴', banner: '깃발', prop: h.o[1] === 'barrel' ? '통' : '덤불', spawn: '몬스터 ' + h.o[0] + ' (다시 불러오면 적용)', npc: h.o.key }[h.t]
    if (!rebuildInputs) { for (const [k] of F) { const inp = el.querySelector(`[data-k="${k}"]`); if (inp && document.activeElement !== inp) inp.value = h.o[k] } return }
    el.innerHTML = `<b>${name}</b><br>` + F.map(([k, lab]) => `<label style="display:inline-block;margin:2px 6px 2px 0">${lab} <input data-k="${k}" type="number" value="${h.o[k]}" style="width:62px;background:#111;color:#fff;border:1px solid #556;border-radius:3px"></label>`).join('')
    el.querySelectorAll('input').forEach((inp) => (inp.onchange = () => this.set(h, inp.dataset.k, Math.round(Number(inp.value)))))
  }
  set(h, k, v) {
    if (!Number.isFinite(v)) return
    const o = h.o, s = this.s
    if (h.t === 'plat' && k === 'y') this.platY(o, v); else o[k] = v
    if (h.t === 'plat') s.buildLedge(o); else if (h.t === 'ladder') s.buildLadder(o); else if (h.t === 'lantern') this.rebuildLantern(h.i); else if (h.t === 'banner') this.rebuildBanner(h.i); else if (h.t === 'prop') this.rebuildProp(h.i)
    else if (h.t === 'npc') { if (k === 'x') o.goal = v; Object.assign(this.L.NPCS[h.i], { plat: o.plat, x: o.x, x0: o.x0, x1: o.x1 }) }
    this.dirty = true
  }
}
