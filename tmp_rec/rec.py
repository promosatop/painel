import asyncio, math, os, sys
from playwright.async_api import async_playwright
OUT='tmp_reels'; os.makedirs(OUT,exist_ok=True)
SITE='https://promosatop.ufop.br/'
W,H,DPR=432,768,2.5
n=[0]
HIDE="(()=>{var m=[...document.querySelectorAll('div,p,section,aside')].filter(e=>e.textContent.trim().startsWith('Alerta do Inmet'));var o=m.filter(e=>!e.parentElement.textContent.trim().startsWith('Alerta do Inmet'))[0];if(o)o.remove();var l=document.getElementById('wgLeg');if(l)l.style.display='none';})()"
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
    # ---- B: área em São Bartolomeu
    n[0]=0; z=12.5
    V=[(-20.300,-43.605),(-20.275,-43.575),(-20.290,-43.548),(-20.330,-43.555),(-20.335,-43.590)]
    s=256*2**z; yt=px(-20.275,0,z)[1]; cyp=yt-20; CLAT=math.degrees(2*math.atan(math.exp((0.5-cyp/s)*2*math.pi))-math.pi/2); CLON=-43.5765; print('center',CLAT)
    await pg.close(); pg=await ctx.new_page()
    await pg.goto(SITE+f'#mapa?c={CLAT:.5f},{CLON},{z}&l=lim&b=Sat%C3%A9lite',wait_until='networkidle'); await pg.wait_for_timeout(7000)
    await pg.evaluate("(()=>{var m=[...document.querySelectorAll('div,p,section,aside')].filter(e=>e.textContent.trim().startsWith('Alerta do Inmet'));var o=m.filter(e=>!e.parentElement.textContent.trim().startsWith('Alerta do Inmet'))[0];if(o)o.remove();})()")

    mp=pg.locator('#wgMap')
    await pg.evaluate("window.scrollTo(0, document.getElementById('wgMap').getBoundingClientRect().top+window.scrollY-6)"); await pg.wait_for_timeout(1500)
    st=await pg.evaluate("(()=>{var s=document.getElementById('wgStart');var r=s.getBoundingClientRect();return [s.className,r.top,r.height,getComputedStyle(s).position]})()"); print('wgStart',st)
    await pg.evaluate("(()=>{var l=document.getElementById('wgLeg');if(l)l.style.display='none';})()")
    mb=await mp.bounding_box(); print('map bbox',mb); await shot(pg,'b')
    await pg.evaluate("document.querySelector('[aria-label=\"Medir distância e área\"]').click()"); await pg.wait_for_timeout(800)
    await pg.evaluate("document.querySelector('[data-ms=area]').click()"); await pg.wait_for_timeout(800); await shot(pg,'b')
    mb=await mp.bounding_box()
    cx,cy=px(CLAT,CLON,z)
    for la,lo in V:
        x,y=px(la,lo,z); X=mb['x']+mb['width']/2+(x-cx); Y=mb['y']+mb['height']/2+(y-cy)
        print('hit', await pg.evaluate(f"(()=>{{var e=document.elementFromPoint({X},{Y});return e.id+' '+e.className+' '+(e.closest('#wgMap')?'MAP':'NO')}})()"))
        await pg.mouse.click(X,Y); await pg.wait_for_timeout(700); await shot(pg,'b'); await shot(pg,'b')
    await pg.evaluate("document.querySelector('[data-ms=fim]').click()"); await pg.wait_for_timeout(1500); await shot(pg,'b')
    await pg.wait_for_timeout(15000); await shot(pg,'b')
    await pg.screenshot(path=f'{OUT}/b_full.jpg',type='jpeg',quality=90,full_page=True)
    info=await pg.evaluate("(()=>{var b=document.querySelector('.wg-ms');var s=b;while(s&&s.scrollHeight<=s.clientHeight+2)s=s.querySelector('*');var all=[...b.querySelectorAll('*')].filter(e=>e.scrollHeight>e.clientHeight+20&&['auto','scroll'].includes(getComputedStyle(e).overflowY));return [b.scrollHeight,b.clientHeight,getComputedStyle(b).overflowY,all.map(e=>e.className+':'+e.scrollHeight+'/'+e.clientHeight)]})()"); print('scrollinfo',info)
    rows=await pg.evaluate("[...document.querySelectorAll('.wg-ms table tr')].map(r=>[...r.cells].map(c=>c.innerText.replace(/\\n/g,' ')).join(' | ')).join('\\n')"); print('ROWS\n'+rows)
    for k in range(1,16):
        await pg.evaluate(f"(()=>{{var b=document.querySelector('.wg-ms');var all=[b,...b.querySelectorAll('*')].filter(e=>e.scrollHeight>e.clientHeight+20&&['auto','scroll'].includes(getComputedStyle(e).overflowY));var s=all[0];if(s)s.scrollTop={k}*90;}})()")
        await pg.wait_for_timeout(120); await pg.screenshot(path=f'{OUT}/c_{k:03d}.jpg',type='jpeg',quality=90)
    ms=pg.locator('.wg-ms'); print('ms bbox', await ms.bounding_box()); print('MS TEXT', (await ms.inner_text())[:3000])
    await b.close()
asyncio.run(main())
