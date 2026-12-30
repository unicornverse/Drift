"""Joins the game in ../web with the new characters (dot.js, spirits.js).
Makes game.html (the plain game, for the tests) and play.html (the same with a 1 / 2 / 3 / Max switch on the start screen).
Nothing in ../web is changed. Run it from anywhere: python next/build_preview.py
The changes to the game's own code below are exactly what must be done in web/ when the owner says yes."""
import os, sys
here = os.path.dirname(os.path.abspath(__file__)); web = os.path.join(here, '..', 'web'); out = os.path.join(here, 'game.html')
rd = lambda p: open(p, encoding='utf-8').read()
def wr(p, s): open(p, 'w', encoding='utf-8', newline='\n').write(s)
os.chdir(web); c = rd('build.py'); assert c.count("'pals.js',") == 1
c = c.replace("'pals.js',", "'pals.js', %r, %r," % (os.path.join(here, 'dot.js'), os.path.join(here, 'spirits.js')))
sys.argv = ['build.py', out]; exec(compile(c, 'build.py', 'exec'), {'__name__': '__main__', '__file__': os.path.join(web, 'build.py')})
g = rd(out).replace('\r\n', '\n')
def r(a,b):
    global g
    assert g.count(a)==1,(g.count(a),a[:50]); g=g.replace(a,b)
r("function tail(s, w, c, a, u = 'x', v = 'y') { ","function tail(s, w, c, a, u = 'x', v = 'y') { if (u === 'x') return; ")
i=g.index("    let bk = null; for (const k in g.on) if (g.on[k] > 0 && LOOK[k]) bk = k; const mag"); j=g.index("\n",i); line=g[i:j]; assert line.rstrip().endswith('}'); body=line.rstrip()[:-1]; g=g[:i]+"    }"+g[j:]
r("    Pal.draw(g.pal, p.x, p.y, R / (Pal.BALL || 0.64), { t, run: 1, exact: 1, on: ground(g), bad: L.bad,","    if (!g.over) { "+body.strip()+" }\n    Pal.draw(g.pal, p.x, p.y, R / (Pal.BALL || 0.64), { t, run: 1, exact: 1, on: ground(g), bad: L.bad,")
i=g.index("const PKEYS = Object.keys(PALS);"); g=g[:i]+"for (const k of ['happy', 'angry', 'sad', 'scared']) delete PALS[k]; PALS.steam.name = 'Air'; PALS.wood.name = 'Leaf'; "+g[i:]
wr(out, g)
h = g.replace('<title>Drift</title>', '', 1)
if '<meta name="claude:search"' in h: a = h.index('<meta name="claude:search"'); h = h[:a] + h[h.index('>', a) + 1:]
h = h.replace(',viewport-fit=cover', '', 1); i = h.index('<head>') + 6; h = h[:i] + rd(os.path.join(here, 'head.html')) + h[i:]
j = h.rindex('</body>'); h = h[:j] + rd(os.path.join(here, 'switch.html')) + h[j + 7:]; wr(os.path.join(here, 'play.html'), h); print('made game.html and play.html')
