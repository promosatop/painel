import asyncio, math, os, sys
from playwright.async_api import async_playwright
OUT='tmp_reels'; os.makedirs(OUT,exist_ok=True)
SITE='https://promosatop.ufop.br/'
W,H,DPR=432,768,2.5
n=[0]
async def shot(pg,tag):
    n[0]+=1; await pg.screenshot(path=f'{OUT}/{tag}_{n[0]:03d}.jpg',type='jpeg',quality=90)
def px(lat,lon,z):
    s=256*2**z; x=s*(lon+180)/360; y=s*(0.5-math.log(math.tan(math.pi/4+math.radians(lat)/2))/(2*math.pi)); return x,y
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    ctx=await b.new_context(viewport={'width':W,'height':H},device_scale_factor=DPR,is_mobile=True,has_touch=True,locale='pt-BR')
    pg=await ctx.new_page(); pg.on('console',lambda m: print('console',m.type,m.text[:200]) if m.type=='error' else None)
    # ---- A: ficha na Rua da Lagoa
    await pg.goto(SITE+'#mapa?c=-20.39850,-43.50000,16&l=lim,bai&b=Sat%C3%A9lite',wait_until='networkidle'); await pg.wait_for_timeout(5000)
    await pg.evaluate("document.querySelectorAll('.cookie,.cc-banner,[id*=cookie]').forEach(e=>e.remove())")
    q=pg.locator('#wgQ'); await q.scroll_into_view_if_needed(); await shot(pg,'a')
    await q.click(); txt='Rua Arthur Versiani Machado'
    for ch in txt:
        await q.type(ch); await pg.wait_for_timeout(60); await shot(pg,'a')
    await q.press('Enter'); await pg.wait_for_timeout(2500); await shot(pg,'a')
    print('res:', await pg.locator('#wgRes').inner_html())
    r=pg.locator('#wgRes button, #wgRes a, #wgRes li').first
    await r.click(); await pg.wait_for_timeout(1500); await shot(pg,'a')
    await pg.wait_for_timeout(12000); await shot(pg,'a')
    await pg.screenshot(path=f'{OUT}/a_full.jpg',type='jpeg',quality=90,full_page=True)
    fx=pg.locator('#wgFicha'); bb=await fx.bounding_box(); print('ficha bbox',bb, await pg.evaluate('document.documentElement.scrollHeight'))
    print('FICHA TEXT', (await fx.inner_text())[:3000])
    # ---- B: área em São Bartolomeu
    n[0]=0; z=13.0
    await pg.goto(SITE+'#inicio'); await pg.wait_for_timeout(500)
    await pg.goto(SITE+'#mapa?c=-20.30500,-43.57650,'+str(z)+'&l=lim,uce,tmu,anm&b=Sat%C3%A9lite',wait_until='networkidle'); await pg.wait_for_timeout(7000)
    mp=pg.locator('#wgMap')
    await pg.evaluate("window.scrollTo(0, document.getElementById('wgMap').getBoundingClientRect().top+window.scrollY-6)"); await pg.wait_for_timeout(1500)
    st=await pg.evaluate("(()=>{var s=document.getElementById('wgStart');var r=s.getBoundingClientRect();return [s.className,r.top,r.height,getComputedStyle(s).position]})()"); print('wgStart',st)
    mb=await mp.bounding_box(); print('map bbox',mb); await shot(pg,'b')
    await pg.evaluate("document.querySelector('[aria-label=\"Medir distância e área\"]').click()"); await pg.wait_for_timeout(800)
    await pg.evaluate("document.querySelector('[data-ms=area]').click()"); await pg.wait_for_timeout(800); await shot(pg,'b')
    mb=await mp.bounding_box()
    cx,cy=px(-20.30500,-43.57650,z)
    V=[(-20.300,-43.605),(-20.275,-43.575),(-20.290,-43.548),(-20.330,-43.555),(-20.335,-43.590)]
    for la,lo in V:
        x,y=px(la,lo,z); X=mb['x']+mb['width']/2+(x-cx); Y=mb['y']+mb['height']/2+(y-cy)
        print('hit', await pg.evaluate(f"(()=>{{var e=document.elementFromPoint({X},{Y});return e.id+' '+e.className+' '+(e.closest('#wgMap')?'MAP':'NO')}})()"))
        await pg.mouse.click(X,Y); await pg.wait_for_timeout(700); await shot(pg,'b'); await shot(pg,'b')
    await pg.evaluate("document.querySelector('[data-ms=fim]').click()"); await pg.wait_for_timeout(1500); await shot(pg,'b')
    await pg.wait_for_timeout(15000); await shot(pg,'b')
    await pg.screenshot(path=f'{OUT}/b_full.jpg',type='jpeg',quality=90,full_page=True)
    ms=pg.locator('.wg-ms'); print('ms bbox', await ms.bounding_box()); print('MS TEXT', (await ms.inner_text())[:3000])
    await b.close()
asyncio.run(main())
