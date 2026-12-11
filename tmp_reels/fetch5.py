import math,io,json,os,urllib.request,urllib.parse
from PIL import Image
UA={'User-Agent':'PromoSAT-OP/1.0 (liga.em@ufop.edu.br) reels'}
def get(u):
    r=urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=60);return r.read()
os.makedirs('tmp_reels/r5',exist_ok=True)
def tile(lat,lon,z):
    n=2**z;x=(lon+180)/360*n;y=(1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n;return x,y
def mosaic(name,lat0,lon0,lat1,lon1,z,layer='s2cloudless-2024_3857'):
    x0,y0=tile(lat0,lon0,z);x1,y1=tile(lat1,lon1,z)
    tx0,tx1=int(min(x0,x1)),int(max(x0,x1));ty0,ty1=int(min(y0,y1)),int(max(y0,y1))
    im=Image.new('RGB',((tx1-tx0+1)*256,(ty1-ty0+1)*256))
    for tx in range(tx0,tx1+1):
        for ty in range(ty0,ty1+1):
            u=f'https://tiles.maps.eox.at/wmts/1.0.0/{layer}/default/GoogleMapsCompatible/{z}/{ty}/{tx}.jpg'
            try: im.paste(Image.open(io.BytesIO(get(u))),((tx-tx0)*256,(ty-ty0)*256))
            except Exception as e: print('fail',u,e)
    im.save(f'tmp_reels/r5/{name}.jpg',quality=90)
    json.dump({'z':z,'tx0':tx0,'ty0':ty0,'w':im.width,'h':im.height,'layer':layer},open(f'tmp_reels/r5/{name}.json','w'))
    print(name,im.size)
mosaic('s2_municipio',-20.15,-43.95,-20.645,-43.39,13)
mosaic('s2_antonio_pereira',-20.215,-43.575,-20.335,-43.415,15)
# Rugendas via Wikimedia Commons
api='https://commons.wikimedia.org/w/api.php?'
out=[]
for q in ['Rugendas Itacolumi','Rugendas lavage minerai or','Rugendas mineração ouro']:
    p=urllib.parse.urlencode({'action':'query','format':'json','generator':'search','gsrsearch':q,'gsrnamespace':6,'gsrlimit':6,'prop':'imageinfo','iiprop':'url|extmetadata','iiurlwidth':1600})
    try: d=json.loads(get(api+p))
    except Exception as e: print('api fail',e);continue
    for pg in (d.get('query',{}).get('pages',{}) or {}).values():
        ii=pg['imageinfo'][0];md=ii.get('extmetadata',{})
        out.append({'title':pg['title'],'thumb':ii.get('thumburl'),'url':ii.get('descriptionurl'),'license':md.get('LicenseShortName',{}).get('value'),'artist':md.get('Artist',{}).get('value'),'date':md.get('DateTimeOriginal',{}).get('value')})
seen=set();k=0
for o in out:
    if o['title'] in seen or not o['thumb']: continue
    seen.add(o['title'])
    try:
        open(f'tmp_reels/r5/rug_{k}.jpg','wb').write(get(o['thumb']));o['file']=f'rug_{k}.jpg';k+=1
    except Exception as e: print('dl fail',e)
json.dump(out,open('tmp_reels/r5/rugendas.json','w'),ensure_ascii=False,indent=1)
print(k,'rugendas')
