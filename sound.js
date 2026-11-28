// The game's sounds, made by the game - no sound files. The rain is noise through two filters that never stops; everything else is a
// short burst of that noise (a swing, a splash, feet) or a short falling or rising note. A browser lets a page make sound only after a
// key has been pressed, so `start` is called from the first key. M: sound off and on.
let ctx = null, out = null, noise = null, on = true

export function start() {
  if (ctx) return
  setTimeout(() => want && music(want), 0)          // (the song asked for before there was sound)
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return
  ctx = new AC(); out = ctx.createGain(); out.gain.value = 0.55; out.connect(ctx.destination)
  noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noise.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  for (const [type, f, q, vol] of [['bandpass', 3400, 0.5, 0.05], ['lowpass', 420, 0.3, 0.07]]) {       // the hiss of the rain, and its low rumble on the stone
    const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true
    const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q
    const g = ctx.createGain(); g.gain.value = vol; s.connect(b).connect(g).connect(out); s.start()
  }
}
// MUSIC (assets/music/*.mp3, made with Suno, levelled to -18 LUFS): one song at a time, faded across when it changes. Each loops on its own:
// from its start to LOOP_END - where its fade-out begins (measured: the last half-second within 6 dB of the song's median level) - the end
// laid over the next start for XF seconds, so it never stops and never jumps. title: the boards; field: rounds 1-2; battle: round 3 on;
// theme (the sung one): worn out, the score and the boards.
const LOOP_END = { title: 172.0, field: 172.0, battle: 58.0, theme: 151.5 }, XF = 2.5, MUSIC_VOL = 0.42
let mus = null, musicOut = null, want = null; const bufs = {}
function buffer(name) {
  if (!bufs[name]) bufs[name] = fetch(`assets/music/${name}.mp3`).then((r) => r.arrayBuffer()).then((b) => ctx.decodeAudioData(b)).catch(() => null)
  return bufs[name]
}
export async function music(name) {
  want = name; if (!ctx || (mus && mus.name === name)) return          // (before the first key there is no sound yet: start() plays what is wanted)
  const old = mus, me = mus = { name, stop: false, srcs: [] }
  if (old) { old.stop = true; if (old.gain) old.gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.7); setTimeout(() => old.srcs.forEach((q) => { try { q.stop() } catch (e) { /* stopped */ } }), 4000) }
  const buf = await buffer(name); if (!buf || me.stop) return
  if (!musicOut) { musicOut = ctx.createGain(); musicOut.gain.value = MUSIC_VOL; musicOut.connect(out) }
  me.gain = ctx.createGain(); me.gain.gain.setValueAtTime(0.0001, ctx.currentTime); me.gain.gain.setTargetAtTime(1, ctx.currentTime, old ? 0.8 : 0.3); me.gain.connect(musicOut)
  const end = Math.min(LOOP_END[name] || buf.duration, buf.duration)
  const pass = (t, first) => {          // one time through: from the start to `end`, its last XF seconds fading out while the next fades in
    if (me.stop) return
    const src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = buf; src.connect(g).connect(me.gain)
    if (!first) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(1, t + XF) }
    g.gain.setValueAtTime(1, t + end - XF); g.gain.linearRampToValueAtTime(0.0001, t + end)
    src.start(t, 0, end); me.srcs.push(src); if (me.srcs.length > 3) me.srcs.shift()
    const next = t + end - XF; setTimeout(() => pass(next, false), Math.max(0, (next - ctx.currentTime - 2) * 1000))
  }
  pass(ctx.currentTime + 0.05, true)
}
export function toggle() { on = !on; if (out) out.gain.setTargetAtTime(on ? 0.55 : 0, ctx.currentTime, 0.05); return on }

// noise through a filter whose pitch slides f0 > f1 over dur seconds
function burst(dur, f0, f1, vol, type = 'bandpass', q = 1) {
  if (!ctx) return
  const t = ctx.currentTime, s = ctx.createBufferSource(); s.buffer = noise; s.loop = true
  const b = ctx.createBiquadFilter(); b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + dur)
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.2); g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  s.connect(b).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + dur + 0.02)
}
// a note that slides f0 > f1
function note(dur, f0, f1, vol, wave = 'sine', at = 0) {
  if (!ctx) return
  const t = ctx.currentTime + at, o = ctx.createOscillator(); o.type = wave; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur)
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.02)
}

export const swing = (second) => burst(0.17, second ? 700 : 1100, second ? 3000 : 2600, 0.22, 'bandpass', 1.4)      // the umbrella through the air
export const hit = (big) => { burst(0.16, 2600, 500, big ? 0.55 : 0.42, 'bandpass', 0.7); note(0.13, big ? 150 : 180, 55, 0.5) }   // water struck: a splash on a thump
export const pop = () => { burst(0.3, 1800, 300, 0.4, 'lowpass', 0.5); note(0.16, 420, 760, 0.16, 'triangle') }   // a monster comes apart
export const jump = () => burst(0.11, 500, 1300, 0.12, 'bandpass', 0.9)
export const land = (hard) => burst(0.1, 700, 180, hard ? 0.4 : 0.22, 'lowpass', 0.6)
export const grab = () => note(0.05, 260, 200, 0.14, 'triangle')
export const hurt = () => { note(0.2, 240, 110, 0.22, 'triangle'); burst(0.12, 900, 300, 0.2, 'lowpass', 0.6) }
export const levelUp = () => [523, 659, 784, 1047].forEach((f, i) => note(0.28, f, f, 0.16, 'triangle', i * 0.09))
export const thunder = () => { burst(1.6, 220, 60, 0.55, 'lowpass', 0.4); burst(0.5, 900, 200, 0.25, 'lowpass', 0.5) }      // a long low roll under a short crack
