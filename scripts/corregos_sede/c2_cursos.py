import numpy as np, rasterio, geopandas as gpd, json, sys
from shapely.geometry import LineString, Point
sys.setrecursionlimit(100000)
T=float(sys.argv[1]) if len(sys.argv)>1 else 0.1
r=rasterio.open('/tmp/cor/dtm_f.tif'); tr=r.transform; H,W=r.height,r.width
fd=np.load('/tmp/cor/fd.npy'); acc=np.load('/tmp/cor/acc.npy')*225/1e6
dmap={64:(-1,0),128:(-1,1),1:(0,1),2:(1,1),4:(1,0),8:(1,-1),16:(0,-1),32:(-1,-1)}
st=acc>=T
down={}
for i,j in zip(*np.nonzero(st)):
    d=dmap.get(int(fd[i,j]))
    if d is None: down[(i,j)]=None; continue
    a,b=i+d[0],j+d[1]
    down[(i,j)]=(a,b) if 0<=a<H and 0<=b<W and st[a,b] else None
up={}
for c,d in down.items():
    if d: up.setdefault(d,[]).append(c)
outlets=[c for c,d in down.items() if d is None]
stems=[]  # each: cells from mouth upward
stack=[(o,None) for o in outlets]
while stack:
    c,mouth=stack.pop(); cells=[c]
    while True:
        u=up.get(cells[-1],[])
        if not u: break
        u=sorted(u,key=lambda q:-acc[q])
        for t in u[1:]: stack.append((t,cells[-1]))
        cells.append(u[0])
    stems.append((cells,mouth))
xy=lambda c:(tr.c+(c[1]+.5)*tr.a, tr.f+(c[0]+.5)*tr.e)
rows=[]
for k,(cells,mouth) in enumerate(stems):
    pts=[xy(c) for c in cells[::-1]]  # source -> mouth
    if mouth: pts.append(xy(mouth))
    if len(pts)<2: continue
    rows.append(dict(sid=k,area_km2=float(acc[cells[0]]),n=len(cells),geometry=LineString(pts)))
g=gpd.GeoDataFrame(rows,crs=32723); g['len']=g.length
sede=gpd.read_file('/tmp/cor/sede.gpkg').geometry.iloc[0]
g=g[g.intersects(sede.buffer(300))].copy()
print('stems',len(g),'km',g.len.sum()/1000)
g.to_file('/tmp/cor/stems_%s.gpkg'%T)
