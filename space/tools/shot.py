import asyncio,sys,json
from playwright.async_api import async_playwright
ids=json.loads(sys.argv[1]);mode=sys.argv[2] if len(sys.argv)>2 else 'pc'
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'])
    vp={'width':1280,'height':720} if mode=='pc' else {'width':390,'height':780}
    ctx=await b.new_context(viewport=vp,is_mobile=mode!='pc');pg=await ctx.new_page();errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
    await pg.route('**/*',lambda r: r.continue_() if 'localhost' in r.request.url else r.fulfill(body='',status=200))
    await pg.goto('http://localhost:8797/');await pg.wait_for_function('window.__sp',timeout=90000);await pg.wait_for_timeout(2500)
    for i in ids:
      js=i[1] if isinstance(i,list) else f"__sp.jump('{i}')"
      name=i[0] if isinstance(i,list) else i
      await pg.evaluate(js);await pg.wait_for_timeout(2500);await pg.screenshot(path=f'/tmp/sp_{name}.jpg',quality=85)
    print('errs',errs[:5])
    await b.close()
asyncio.run(main())
