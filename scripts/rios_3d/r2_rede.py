# Rede de drenagem em trechos (de confluência a confluência), com a área drenada no fim de cada trecho.
# Uso: python3 r2_rede.py LIMIAR_KM2
import numpy as np, rasterio, geopandas as gpd, sys
from shapely.geometry import LineString
D='/tmp/rio/'; T=float(sys.argv[1])
r=rasterio.open(D+'dtm_f.tif'); tr=r.transform; H,W=r.height,r.width
fd=np.load(D+'fd.npy'); acc=np.load(D+'acc.npy')*225/1e6
dmap={64:(-1,0),128:(-1,1),1:(0,1),2:(1,1),4:(1,0),8:(1,-1),16:(0,-1),32:(-1,-1)}
st=acc>=T; I,J=np.nonzero(st)
dn={}
for i,j in zip(I.tolist(),J.tolist()):
    d=dmap.get(int(fd[i,j])); a,b=(i+d[0],j+d[1]) if d else (-1,-1)
    dn[(i,j)]=(a,b) if 0<=a<H and 0<=b<W and st[a,b] else None
indeg={}
for c,d in dn.items():
    if d: indeg[d]=indeg.get(d,0)+1
xy=lambda c:(tr.c+(c[1]+.5)*tr.a, tr.f+(c[0]+.5)*tr.e)
def chaikin(p,n=2):
    for _ in range(n):
        q=[p[0]]
        for a,b in zip(p[:-1],p[1:]): q+=[(.75*a[0]+.25*b[0],.75*a[1]+.25*b[1]),(.25*a[0]+.75*b[0],.25*a[1]+.75*b[1])]
        q.append(p[-1]); p=q
    return p
rows=[]
for c in dn:
    if indeg.get(c,0)==1: continue  # começa em nascente ou logo abaixo de confluência
    cells=[c]
    while True:
        d=dn[cells[-1]]
        if d is None: break
        cells.append(d)
        if indeg.get(d,0)!=1: break
    if len(cells)<2: continue
    L=LineString(chaikin([xy(q) for q in cells])).simplify(6)
    rows.append(dict(km2=float(acc[cells[-2]]),geometry=L))
g=gpd.GeoDataFrame(rows,crs=32723)
print('trechos',len(g),'km',round(g.length.sum()/1000))
g.to_file(D+'rede_%s.gpkg'%T)
