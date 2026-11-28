// THE LEADERBOARD: Supabase's REST API when ranking-config.js has its address, this browser's storage otherwise - and also when the table
// cannot be reached (not made yet, no connection): a score is never lost, it is kept here. Two boards: this month's best ten and the best
// three ever. Names are typed (a guest's); signing in is not part of this game yet.
const Ranking = {
  KEY: 'castle-wall-board', offline: false,
  online() { return !!(RANKING.url && RANKING.key) && !this.offline },
  headers() { return { apikey: RANKING.key, Authorization: `Bearer ${RANKING.key}`, 'Content-Type': 'application/json' } },
  local() { try { return JSON.parse(localStorage.getItem(this.KEY) || '[]') } catch (e) { return [] } },
  keep(entry) { const b = this.local(); b.push({ ...entry, created_at: new Date().toISOString() }); try { localStorage.setItem(this.KEY, JSON.stringify(b.sort((x, y) => y.score - x.score).slice(0, 50))) } catch (e) {} },
  monthStart() { const d = new Date(); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)).toISOString() },
  async top(n = 10, since = null) {
    const mine = () => this.local().filter((e) => !since || (e.created_at || '') >= since).sort((a, b) => b.score - a.score).slice(0, n)
    if (!this.online()) return mine()
    try {
      const q = `select=name,score,caught,level,round,created_at&order=score.desc,created_at.asc&limit=${n}` + (since ? `&created_at=gte.${encodeURIComponent(since)}` : '')
      const r = await fetch(`${RANKING.url}/rest/v1/${RANKING.table}?${q}`, { headers: this.headers() })
      if (r.ok) return await r.json()
    } catch (e) {}
    this.offline = true; return mine()             // (the table is not there, or the line is down: this browser's own board from here on)
  },
  async boards() { const month = await this.top(10, this.monthStart()), ever = await this.top(3); return { month, ever, online: this.online() } },
  async submit(entry) {
    entry = { score: entry.score | 0, caught: entry.caught | 0, level: entry.level | 0, round: entry.round | 0, name: String(entry.name || '').trim().slice(0, 12) || '???' }
    if (this.online()) {
      try {
        const r = await fetch(`${RANKING.url}/rest/v1/${RANKING.table}`, { method: 'POST', headers: { ...this.headers(), Prefer: 'return=minimal' }, body: JSON.stringify(entry) })
        if (r.ok) return { ok: true, online: true }
        if (r.status >= 400 && r.status < 500 && r.status !== 404) return { ok: false, why: ((await r.json().catch(() => ({}))).message || r.status) }     // (turned down by the table's own checks)
      } catch (e) {}
      this.offline = true
    }
    this.keep(entry); return { ok: true, online: false }
  },
}
