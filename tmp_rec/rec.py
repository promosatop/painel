import asyncio, os
from playwright.async_api import async_playwright
OUT='tmp_reels'; os.makedirs(OUT,exist_ok=True)
HIDE="(()=>{var m=[...document.querySelectorAll('body *')].filter(e=>{var x=e.textContent||'';return x.indexOf('ver detalhes')>=0&&(x.indexOf('perigo')>=0||x.indexOf('Inmet')>=0);}).sort((a,b)=>a.textContent.length-b.textContent.length);if(m[0])m[0].remove();})()"
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    ctx=await b.new_context(viewport={'width':432,'height':768},device_scale_factor=2.5,is_mobile=True,has_touch=True,locale='pt-BR')
    pg=await ctx.new_page()
    await pg.goto('https://promosatop.ufop.br/?v=97d8bec#avaliacao',wait_until='networkidle'); await pg.wait_for_timeout(6000)
    await pg.evaluate(HIDE)
    top=await pg.evaluate("document.getElementById('v-avaliacao').getBoundingClientRect().top+window.scrollY-8")
    end=await pg.evaluate("(()=>{var e=document.getElementById('mxBox');return e.getBoundingClientRect().bottom+window.scrollY-700})()")
    print('scroll',top,end)
    y=top;i=0
    while y<=end:
        await pg.evaluate(f"window.scrollTo(0,{y})"); await pg.wait_for_timeout(80); await pg.evaluate(HIDE)
        await pg.screenshot(path=f'{OUT}/m_{i:03d}.jpg',type='jpeg',quality=90); y+=48; i+=1
    print('frames',i)
    # home screen
    await pg.goto('https://promosatop.ufop.br/?v=97d8bec#inicio',wait_until='networkidle'); await pg.wait_for_timeout(5000); await pg.evaluate(HIDE)
    await pg.evaluate("window.scrollTo(0,0)"); await pg.screenshot(path=f'{OUT}/home.jpg',type='jpeg',quality=90)
    await b.close()
asyncio.run(main())
