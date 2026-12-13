import asyncio,sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        for w,h,name in [(1200,900,'d'),(390,844,'m')]:
            pg=await b.new_page(viewport={'width':w,'height':h})
            errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m: m.type=='error' and errs.append(m.text))
            await pg.goto('file://' + __import__('os').path.abspath(__import__('os').path.join(__import__('os').path.dirname(__file__), '../../index.html')) + '')
            await pg.wait_for_timeout(500)
            await pg.screenshot(path=f'lobby_{name}.png')
            await pg.fill('#lname','Renaud'); await pg.select_option('#lhero','sami')
            await pg.click('[data-a=solo]'); await pg.wait_for_timeout(1200)
            # add first 4 hand tiles
            for k in range(4):
                t=await pg.query_selector('.hand [data-a=add]')
                if t: await t.click(); await pg.wait_for_timeout(150)
            await pg.screenshot(path=f'game_{name}.png',full_page=True)
            await pg.click('[data-a=ready]'); await pg.wait_for_timeout(1500)
            await pg.screenshot(path=f'after_{name}.png',full_page=True)
            # play rounds
            for r in range(25):
                if await pg.query_selector('.win'): break
                if await pg.query_selector('[data-a=assistgo]'):
                    for c in await pg.query_selector_all('[data-a=asel]'): await c.click()
                    await pg.click('[data-a=assistgo]'); await pg.wait_for_timeout(300); continue
                if await pg.query_selector('[data-a=junkopass]'):
                    await pg.click('[data-a=junkopass]'); await pg.wait_for_timeout(300); continue
                for k in range(8):
                    t=await pg.query_selector('.hand [data-a=add]')
                    if not t: break
                    try: await t.click(timeout=2000)
                    except Exception: pass
                    await pg.wait_for_timeout(80)
                    if await pg.query_selector('#toast:not([hidden])'): break
                # resolve poly choices
                for k in range(4):
                    n=await pg.query_selector('[data-a=pp]')
                    if not n: break
                    try:
                        await n.click(timeout=2000); await pg.wait_for_timeout(80); await pg.click('[data-a=ppset][data-c=rl]',timeout=2000); await pg.wait_for_timeout(80)
                    except Exception as e: pass
                rb=await pg.query_selector('[data-a=ready]')
                if rb:
                    try: await rb.click(timeout=2000)
                    except Exception: pass
                await pg.wait_for_timeout(1300)
            await pg.screenshot(path=f'end_{name}.png',full_page=True)
            print(name,'errors',errs[:5], 'win' if await pg.query_selector('.win') else 'no win')
        await b.close()
asyncio.run(main())
