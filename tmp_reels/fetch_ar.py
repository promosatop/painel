import urllib.request, json, os
os.makedirs('tmp_reels/ar', exist_ok=True)
UA={'User-Agent':'PromoSAT-OP/1.0 (liga.em@ufop.edu.br)'}
def get(u,fn):
    try:
        d=urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=120).read()
        open('tmp_reels/ar/'+fn,'wb').write(d); print(fn,len(d))
    except Exception as e: print('fail',fn,e)
pts={'sede':(-20.3856,-43.5035),'antonio_pereira':(-20.307,-43.479),'cachoeira_do_campo':(-20.346,-43.668),'miguel_burnier':(-20.437,-43.772)}
for k,(la,lo) in pts.items():
    get(f'https://air-quality-api.open-meteo.com/v1/air-quality?latitude={la}&longitude={lo}&hourly=pm2_5,pm10&start_date=2022-08-01&end_date=2026-12-10&timezone=America%2FSao_Paulo',f'om_{k}.json')
base='https://idesisema.meioambiente.mg.gov.br/geoserver/wfs?service=WFS&version=2.0.0&request=GetFeature&outputFormat=application/json&srsName=EPSG:4326&typeNames='
for t in ['ide_2203_mg_rede_qualidade_ar_pto','ide:ide_2203_mg_rede_qualidade_ar_pto']:
    get(base+t,'estacoes_'+t.replace(':','_')+'.json')
