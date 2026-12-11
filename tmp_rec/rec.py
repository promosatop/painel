import asyncio, math, os, sys
from playwright.async_api import async_playwright
OUT='tmp_reels'; os.makedirs(OUT,exist_ok=True)
SITE='https://promosatop.ufop.br/'
W,H,DPR=432,768,2.5
n=[0]
HIDE="(()=>{var m=[...document.querySelectorAll('body *')].filter(e=>e.children.length<8&&(e.textContent||'').indexOf('Alerta do Inmet')>=0).sort((a,b)=>a.textContent.length-b.textContent.length);var e=m[0];if(e){while(e.parentElement&&e.parentElement.textContent.trim().length<e.textContent.trim().length+40&&e.parentElement.id!=='v-mapa')e=e.parentElement;e.remove();}var l=document.getElementById('wgLeg');if(l)l.style.display='none';})()"
async def shot(pg,tag):
    await pg.evaluate(HIDE)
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
    await pg.evaluate("(()=>{var m=[...document.querySelectorAll('div,p,section,aside')].filter(e=>e.textContent.trim().startsWith('Alerta do Inmet'));var o=m.filter(e=>!e.parentElement.textContent.trim().startsWith('Alerta do Inmet'))[0];if(o)o.remove();})()")
    q=pg.locator('#wgQ'); await q.scroll_into_view_if_needed(); await shot(pg,'a')
    await q.click(); txt='Rua Arthur Versiani Machado'
    for ch in txt:
        await q.type(ch); await pg.wait_for_timeout(60); await shot(pg,'a')
    await q.press('Enter'); await pg.wait_for_timeout(2500); await shot(pg,'a')
    print('res:', await pg.locator('#wgRes').inner_html())
    r=pg.locator('#wgRes button[data-i]').filter(has_text='Lagoa').first
    await r.click(); await pg.wait_for_timeout(1500); await shot(pg,'a')
    await pg.wait_for_timeout(12000); await shot(pg,'a')
    top=await pg.evaluate("document.getElementById('wgFicha').getBoundingClientRect().top+window.scrollY-8")
    end=await pg.evaluate("(()=>{var h=[...document.querySelectorAll('#wgFicha h5')].find(e=>/Licen/i.test(e.textContent));return h?h.getBoundingClientRect().top+window.scrollY-700:99999})()")
    print('scroll',top,end)
    y=top
    while y<=end:
        await pg.evaluate(f"window.scrollTo(0,{y})"); await pg.wait_for_timeout(60); await pg.evaluate(HIDE)
        await pg.screenshot(path=f'{OUT}/d_{int(y-top):05d}.jpg',type='jpeg',quality=90); y+=48
    fx=pg.locator('#wgFicha'); bb=await fx.bounding_box(); print('ficha bbox',bb, await pg.evaluate('document.documentElement.scrollHeight'))
    print('FICHA TEXT', (await fx.inner_text())[:3000])
    await b.close()
asyncio.run(main())
