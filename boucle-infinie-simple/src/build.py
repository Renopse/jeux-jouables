#!/usr/bin/env python3
"""Assemble ../index.html à partir des sources."""
import json,os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
r=lambda f:open(f,encoding='utf8').read()
pz=r('puzzles.json') if os.path.exists('puzzles.json') else '[]'
extra=r('extra_rules.html').strip() if os.path.exists('extra_rules.html') else ''
esc=lambda x:x.replace('</script','<\\/script')
core=esc('\n'.join([r('cards.js'),r('text.js'),r('engine.js'),r('ai.js'),'const BOOK='+r('book.json')+';']))
js='\n'.join([r('art.js'),'const PUZZLES='+pz+';',r('app.js').replace('__EXTRA__',extra)]).replace('</script','<\\/script')
h=r('shell.html').replace('__CSS__',r('style.css')).replace('__CORE__',core).replace('__JS__',js)
open('../index.html','w',encoding='utf8').write(h);print(len(h)//1024,'Ko')
