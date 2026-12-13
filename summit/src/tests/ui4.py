import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1100,'height':900})
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('file://' + __import__('os').path.abspath(__import__('os').path.join(__import__('os').path.dirname(__file__), '../../index.html')) + ''); await pg.select_option('#lhero','junko'); await pg.click('[data-a=solo]'); await pg.wait_for_timeout(800)
        seen=0
        for r in range(40):
            if await pg.query_selector('.win'): break
            try:
                if await pg.query_selector('[data-a=junkogo]'):
                    seen+=1
                    if seen==1: await pg.screenshot(path='junko.png')
                    await pg.click('[data-a=jsel]',timeout=1500); await pg.click('[data-a=junkogo]',timeout=1500); await pg.wait_for_timeout(500); continue
                if await pg.query_selector('[data-a=assistgo]'):
                    for c in await pg.query_selector_all('[data-a=asel]'): await c.click(timeout=1500)
                    await pg.click('[data-a=assistgo]',timeout=1500); continue
                for k in range(8):
                    t=await pg.query_selector('.hand [data-a=add]')
                    if not t: break
                    await t.click(timeout=1500); await pg.wait_for_timeout(60)
                for k in range(3):
                    n=await pg.query_selector('[data-a=pp]')
                    if not n: break
                    await n.click(timeout=1500); await pg.click('[data-a=ppset][data-c=rl]',timeout=1500)
                await pg.click('[data-a=ready]',timeout=1500)
            except Exception: pass
            await pg.wait_for_timeout(900)
        print('junko prompts',seen,'win',bool(await pg.query_selector('.win')),'errs',errs[:3])
        print((await pg.inner_text('#logbox'))[:600])
        await b.close()
asyncio.run(main())
