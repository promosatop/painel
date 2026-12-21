# Declividade de 15 m dentro do município para o 3D (assets/maquete3d/f_declividade15.webp).
# Entrada: /tmp/rio/dtm_f.tif (GEM-15 de 15 m da área da maquete, ver scripts/rios_3d) e assets/maquete3d/limite.json.
# Mesmas classes e cores da declividade de 30 m (Embrapa), com sombreamento do relevo; transparente fora do município.
import numpy as np, rasterio, json, sys
from rasterio import features
from rasterio.transform import from_origin
from shapely.geometry import Polygon, MultiPolygon
from PIL import Image
A='/home/user/painel/assets/maquete3d/'
r=rasterio.open('/tmp/rio/dtm_f.tif'); z=r.read(1).astype('float64'); tr=r.transform
L=json.load(open(A+'limite.json')); poly=MultiPolygon([Polygon(x) for x in L])
x0,y0,x1,y1=poly.bounds; x0=np.floor(x0/15)*15-15; x1=np.ceil(x1/15)*15+15; y0=np.floor(y0/15)*15-15; y1=np.ceil(y1/15)*15+15
c0=int(round((x0-tr.c)/15)); r0=int(round((tr.f-y1)/15)); W=int((x1-x0)/15); H=int((y1-y0)/15)
zz=z[r0-1:r0+H+1,c0-1:c0+W+1]
gy,gx=np.gradient(zz,15); gy=-gy
s=np.hypot(gx,gy)*100; s=s[1:-1,1:-1]
az,alt=np.radians(315),np.radians(45); asp=np.arctan2(-gx,gy)
sl=np.arctan(np.hypot(gx,gy))
hs=(np.sin(alt)*np.cos(sl)+np.cos(alt)*np.sin(sl)*np.cos(az-asp))[1:-1,1:-1]; hs=np.clip(hs,0,1)
cores=np.array([[0xed,0xf8,0xe9],[0xc7,0xe9,0xc0],[0xff,0xed,0xa0],[0xfd,0xae,0x61],[0xd7,0x30,0x27],[0x67,0x00,0x0d]],float)
k=np.digitize(s,[3,8,20,45,75]); rgb=cores[k]
a,b=float(sys.argv[1]) if len(sys.argv)>1 else 0.55, float(sys.argv[2]) if len(sys.argv)>2 else 0.55
rgb=np.clip(rgb*(a+b*hs[...,None]),0,255).astype('uint8')
m=features.rasterize([(poly.buffer(30),255)],out_shape=(H,W),transform=from_origin(x0,y1,15,15),dtype='uint8')
rgb[m==0]=0; im=Image.fromarray(np.dstack([rgb,m]),'RGBA'); im.save(A+'f_declividade15.webp',quality=75,method=6)
json.dump({'x0':x0,'y0':y0,'x1':x1,'y1':y1,'res':15,'W':W,'H':H},open(A+'f_declividade15.json','w'))
print(W,H,x0,y0,x1,y1)
