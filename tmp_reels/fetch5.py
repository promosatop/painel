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
            for k in range(5):
                try: im.paste(Image.open(io.BytesIO(get(u))),((tx-tx0)*256,(ty-ty0)*256));break
                except Exception as e:
                    print('retry',u,e);import time;time.sleep(2)
    im.save(f'tmp_reels/r5/{name}.jpg',quality=90)
    json.dump({'z':z,'tx0':tx0,'ty0':ty0,'w':im.width,'h':im.height,'layer':layer},open(f'tmp_reels/r5/{name}.json','w'))
    print(name,im.size)
mosaic('s2_municipio',-20.15,-43.95,-20.645,-43.39,13)
mosaic('s2_antonio_pereira',-20.16,-43.58,-20.30,-43.40,15)
