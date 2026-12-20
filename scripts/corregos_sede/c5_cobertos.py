import numpy as np, geopandas as gpd, rasterio
from PIL import Image
from shapely.ops import substring
X0,X1,Y0,Y1=651000,660800,7740800,7748100
im=np.asarray(Image.open('/tmp/cor/cbers2_sede.png')).astype(np.int16)
R,G,B=im[...,0],im[...,1],im[...,2]
exg=2*G-R-B
veg=(exg>12)&(G>R)            # vegetação
bright=im.sum(2)
built=(~veg)&(bright>150)      # telhado/pavimento (claro, sem verde)
dt=rasterio.open('/tmp/cor/dtm.tif'); ds=rasterio.open('/tmp/cor/dsm.tif')
hz=ds.read(1)-dt.read(1); trd=dt.transform
def frac(mask,x,y,r):
    i0=int((Y1-y-r)/2); i1=int((Y1-y+r)/2)+1; j0=int((x-r-X0)/2); j1=int((x+r-X0)/2)+1
    i0=max(i0,0); j0=max(j0,0); m=mask[i0:i1,j0:j1]; return m.mean() if m.size else np.nan
def hgt(x,y):
    r,c=rasterio.transform.rowcol(trd,x,y); return hz[r,c]
U=np.asarray(Image.open('/home/user/painel/assets/maquete3d/uso_2025.png'))
U=U[...,0] if U.ndim==3 else U
print('uso shape',U.shape, np.unique(U)[:20])
def urbano(x,y):
    j=int((x-606000)/30); i=int((7774200-y)/30)
    return (U[max(i-1,0):i+2,max(j-1,0):j+2]==6).any()
O=gpd.read_file('/tmp/cor/pecas_0.1.gpkg')
rows=[]
for k,s in O.iterrows():
    L=s.geometry
    if L.geom_type!='LineString': continue
    n=max(1,int(L.length//30)); cuts=np.linspace(0,L.length,n+1)
    for a,b in zip(cuts[:-1],cuts[1:]):
        seg=substring(L,a,b); m=seg.interpolate(.5,normalized=True); x,y=m.x,m.y
        if not (X0<x<X1 and Y0<y<Y1): continue
        urb=frac(built,x,y,60)
        v10=max(frac(veg,x+dx,y+dy,6) for dx in (-10,0,10) for dy in (-10,0,10))
        bl=frac(built,x,y,8); h=hgt(x,y)
        cls='rural'
        if urbano(x,y):
            cls='aberto' if v10>=0.25 else ('coberto' if (h>=2.5 or bl>=0.7) else 'incerto')
        rows.append(dict(pid=k,nome=s.nome,urb=urb,v10=v10,bl=bl,h=h,cls=cls,geometry=seg))
C=gpd.GeoDataFrame(rows,crs=32723); C['len']=C.length
print(C.groupby('cls').len.sum().div(1000).round(2))
print(C[C.cls!='rural'].groupby([C.nome.fillna('—'),'cls']).len.sum().round().unstack(fill_value=0))
C.to_file('/tmp/cor/canal_chunks.gpkg')
# suavização: moda em janela de 5 trechos (150 m) e trechos cobertos com pelo menos 90 m
from collections import Counter
from shapely.ops import linemerge
cov=[]
for pid,grp in C.groupby('pid',sort=False):
    cl=list(grp.cls); sm=[]
    for i in range(len(cl)):
        w=[c for c in cl[max(0,i-2):i+3] if c!='rural']
        sm.append('rural' if cl[i]=='rural' else Counter(w).most_common(1)[0][0])
    segs=list(grp.geometry); i=0
    while i<len(sm):
        j=i
        while j<len(sm) and sm[j]==sm[i]: j+=1
        if sm[i]=='coberto' and (j-i)*30>=90:
            cov.append(dict(pid=pid,nome=grp.nome.iloc[0],geometry=linemerge(segs[i:j])))
        i=j
K=gpd.GeoDataFrame(cov,crs=32723); K['len']=K.length
print('coberto provável km',K.len.sum()/1000, len(K)); print(K.groupby(K.nome.fillna('—')).len.sum().round())
K.to_file('/tmp/cor/cobertos.gpkg')
