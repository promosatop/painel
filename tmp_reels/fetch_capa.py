import math,io,json,os,urllib.request
from PIL import Image
UA={'User-Agent':'PromoSAT-OP/1.0 (liga.em@ufop.edu.br) capa relatorio'}
def get(u): return urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=60).read()
os.makedirs('tmp_reels/capa',exist_ok=True)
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
    im.save(f'tmp_reels/capa/{name}.jpg',quality=92)
    json.dump({'z':z,'tx0':tx0,'ty0':ty0,'w':im.width,'h':im.height,'layer':layer},open(f'tmp_reels/capa/{name}.json','w'))
    print(name,im.size)
mosaic('s2_sede',-20.305,-43.58,-20.46,-43.455,15)
