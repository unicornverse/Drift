# Menus at any size: python look.py OUTDIR [screen,screen] [WxH,WxH]
import asyncio,sys,os
from playwright.async_api import async_playwright
OUT=sys.argv[1]; SC=(sys.argv[2] if len(sys.argv)>2 else 'home,pals,pal,orbs,finds,scores,settings').split(','); SZ=[tuple(map(int,s.split('x'))) for s in (sys.argv[3] if len(sys.argv)>3 else '412x892,320x568,360x640,480x1040,800x1200').split(',')]
SAVE='{"school":true,"taught":true,"runs":9,"orbs":60,"pals":["fire","water"],"pal":"fire","coins":2340,"up":{"fire":[2,2,2]},"finds":{"acorn":1,"shell":1},"scores":{"easy":[],"medium":[{"s":18420,"d":1798000000000}],"hard":[]}}'
async def main():
    os.makedirs(OUT,exist_ok=True)
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        for w,h in SZ:
            pg=await b.new_page(viewport={'width':w,'height':h},device_scale_factor=1.5); pg.on('pageerror',lambda e:print('ERR',e))
            await pg.add_init_script("if(!localStorage['drift.full'])localStorage['drift.full']='%s'"%SAVE)
            await pg.goto('file://'+os.path.abspath('../app/src/main/assets/index.html')); await pg.wait_for_timeout(1200)
            for s in SC: await pg.evaluate(f"__d.UI.go('{s}')"); await pg.wait_for_timeout(1100); await pg.screenshot(path=f'{OUT}/{w}-{s}.png')
        await b.close()
asyncio.run(main())
