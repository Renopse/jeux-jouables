import asyncio
from playwright.async_api import async_playwright
async def play(pg):
    try:
        if await pg.query_selector('[data-a=assistgo]'):
            for c in await pg.query_selector_all('[data-a=asel]'): await c.click(timeout=1500)
            await pg.click('[data-a=assistgo]',timeout=1500); return
        if await pg.query_selector('[data-a=junkopass]'): await pg.click('[data-a=junkopass]',timeout=1500); return
        if not await pg.query_selector('[data-a=ready]'): return
        for k in range(8):
            t=await pg.query_selector('.hand [data-a=add]')
            if not t: break
            await t.click(timeout=1500); await pg.wait_for_timeout(120)
        for k in range(4):
            n=await pg.query_selector('[data-a=pp]')
            if not n: break
            await n.click(timeout=1500); await pg.wait_for_timeout(100); await pg.click('[data-a=ppset][data-c=rl]',timeout=1500); await pg.wait_for_timeout(100)
        await pg.click('[data-a=ready]',timeout=1500)
    except Exception as e: pass
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); ctx=await b.new_context(viewport={'width':1100,'height':900})
        errs=[]
        h=await ctx.new_page(); h.on('pageerror',lambda e:errs.append('H '+str(e)))
        await h.goto('http://localhost:8765/#bctest'); await h.fill('#lname','Renaud'); await h.select_option('#lhero','kim'); await h.click('[data-a=host]'); await h.wait_for_timeout(500)
        code=(await h.inner_text('.code')).strip(); print('code',code)
        g=await ctx.new_page(); g.on('pageerror',lambda e:errs.append('G '+str(e)))
        await g.goto('http://localhost:8765/#bctest'); await g.fill('#lname','Pierrick'); await g.select_option('#lhero','lynn'); await g.fill('#lcode',code); await g.click('[data-a=join]'); await g.wait_for_timeout(800)
        print('lobby host:', await h.inner_text('.lob'))
        await h.select_option('#nbots','1'); await h.click('[data-a=hoststart]'); await h.wait_for_timeout(800)
        print('guest players:', (await g.inner_text('#players')).replace('\n',' | ')[:200])
        for r in range(60):
            if await h.query_selector('.win'): break
            await play(h); await play(g); await h.wait_for_timeout(700)
        print('host:', (await h.inner_text('#main'))[:150].replace('\n',' '))
        print('guest:', (await g.inner_text('#main'))[:150].replace('\n',' '))
        await g.screenshot(path='guest.png')
        print('errs',errs[:5])
        await b.close()
asyncio.run(main())
