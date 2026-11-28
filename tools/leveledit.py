"""The placement editor's server: the game folder served on 127.0.0.1, and level.json saved when the editor sends it.

    python tools/leveledit.py [--port 8794]     then open http://127.0.0.1:8794/index.html?edit

E in the game switches between editing and playing; the editor's panel says the rest (editor.js). Each save keeps the version before it
in level-backups/ (level-<time>.json). Only level.json and the wall's two masks (assets/map/wall-front-mask.png, wall-holes.png) can be written, only from this computer, and only as a level (checked)."""
import argparse, json, shutil, time
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

GAME = Path(__file__).resolve().parent.parent; LEVEL = GAME / 'level.json'; BACKUPS = GAME / 'level-backups'
KEYS = {'platforms', 'ladders', 'lanterns', 'banners', 'props', 'spawns', 'npcs'}


def check(d):
    """a level, or why not: the editor's own shape, every number a number"""
    if not isinstance(d, dict) or set(d) != KEYS: return 'not a level (keys: %s)' % sorted(d) if isinstance(d, dict) else 'not a level'
    for p in d['platforms']:
        if not all(isinstance(p.get(k), (int, float)) for k in ('x0', 'x1', 'y')) or p.get('kind') not in ('ground', 'walk', 'ledge', 'tower'): return f'a platform: {p}'
    if not any(p['kind'] == 'ground' for p in d['platforms']): return 'no ground'
    for l in d['ladders']:
        if not all(isinstance(l.get(k), (int, float)) for k in ('x', 'top', 'bottom')) or l['top'] >= l['bottom']: return f'a ladder: {l}'
    for s in d['spawns']:
        if not (isinstance(s, list) and len(s) == 3 and isinstance(s[0], str) and isinstance(s[1], int) and 0 <= s[1] < len(d['platforms'])): return f'a monster: {s}'
    return None


class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store'); super().end_headers()          # (the editor reads level.json again after each save)

    def do_POST(self):
        if self.path.split('?')[0] in ('/assets/map/wall-front-mask.png', '/assets/map/wall-holes.png'): return self.save_mask(self.path.split('?')[0].lstrip('/'))
        if self.path.split('?')[0] != '/level.json': return self.send_error(403, 'only level.json and the wall\'s see-through mask')
        try: d = json.loads(self.rfile.read(int(self.headers.get('Content-Length', 0))))
        except Exception as e: return self.send_error(400, f'not JSON: {e}')
        why = check(d)
        if why: return self.send_error(400, why)
        BACKUPS.mkdir(exist_ok=True)
        if LEVEL.exists(): shutil.copy2(LEVEL, BACKUPS / time.strftime('level-%Y%m%d-%H%M%S.json'))
        LEVEL.write_text(json.dumps(d, indent=1, ensure_ascii=False) + '\n'); msg = time.strftime('%H:%M:%S')
        self.send_response(200); self.send_header('Content-Type', 'text/plain; charset=utf-8'); self.end_headers(); self.wfile.write(msg.encode())
        print(f'saved {LEVEL} ({len(d["platforms"])} platforms, {len(d["ladders"])} ladders, {len(d["spawns"])} monsters)', flush=True)


    def save_mask(self, rel):
        """the wall's see-through part or its holes, painted in the editor: a PNG the size of the wall's picture"""
        data = self.rfile.read(int(self.headers.get('Content-Length', 0)))
        if not data.startswith(b'\x89PNG\r\n\x1a\n') or len(data) > 8_000_000: return self.send_error(400, 'not a PNG')
        out = GAME / rel; BACKUPS.mkdir(exist_ok=True)
        if out.exists(): shutil.copy2(out, BACKUPS / time.strftime(out.stem + '-%Y%m%d-%H%M%S.png'))
        out.write_bytes(data); self.send_response(200); self.send_header('Content-Type', 'text/plain'); self.end_headers(); self.wfile.write(b'ok')
        print(f'saved {out} ({len(data) // 1000} KB)', flush=True)

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('--port', type=int, default=8794); a = ap.parse_args()
    srv = ThreadingHTTPServer(('127.0.0.1', a.port), partial(Handler, directory=str(GAME)))
    print(f'level editor: http://127.0.0.1:{a.port}/index.html?edit   (E: edit / play; Ctrl+S: save) - Ctrl+C to stop', flush=True)
    srv.serve_forever()
