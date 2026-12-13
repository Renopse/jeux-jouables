"""Assemble summit/index.html (page publique, jeu en ligne) et summit/src/artifact.html (artefact Claude).
Usage : python3 build.py   (depuis summit/src)"""
import os
H = os.path.dirname(os.path.abspath(__file__))
r = lambda f: open(os.path.join(H, f), encoding='utf8').read()
eng = r('engine.js').replace('__TILES__', r('tiles_compact.json').strip())
open(os.path.join(H, 'engine.built.js'), 'w', encoding='utf8').write(eng)
sh, app = r('shell.html'), r('app.js')
for out, flag in [('../index.html', 'window.SUMMIT_STANDALONE=true'), ('artifact.html', 'window.SUMMIT_STANDALONE=false')]:
    open(os.path.join(H, out), 'w', encoding='utf8').write(sh.replace('__STANDALONE__', flag).replace('__ENGINE__', eng).replace('__APP__', app))
print('ok')
