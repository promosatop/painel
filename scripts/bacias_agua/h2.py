import numpy as np, json, rasterio, geopandas as gpd, pandas as pd
from rasterio.features import rasterize, shapes
from shapely.geometry import shape, Point, LineString
from shapely.ops import unary_union
from pyproj import Transformer
import warnings; warnings.filterwarnings('ignore')
res=30; x0,y1=600000,7780000; tr=rasterio.Affine(res,0,x0,0,-res,y1)
fd=np.load('/tmp/hid/fd.npy'); acc=np.load('/tmp/hid/acc.npy'); H,W=fd.shape
T84=Transformer.from_crs(4326,32723,always_xy=True)
# D8 (pysheds dirmap N,NE,E,SE,S,SW,W,NW = 64,128,1,2,4,8,16,32)
D={64:(-1,0),128:(-1,1),1:(0,1),2:(1,1),4:(1,0),8:(1,-1),16:(0,-1),32:(-1,-1)}
def rc(x,y): return int((y1-y)//res), int((x-x0)//res)
def snap(x,y,rad):
    r,c=rc(x,y); k=int(rad//res)
    win=acc[max(r-k,0):r+k+1,max(c-k,0):c+k+1]; i=np.unravel_index(np.argmax(win),win.shape)
    return max(r-k,0)+i[0], max(c-k,0)+i[1]
# upstream mask via reverse graph (BFS)
up_of={}
dr=np.zeros((H,W),'int64'); dc=np.zeros((H,W),'int64')
for k,(a,b) in D.items(): m=fd==k; dr[m]=a; dc[m]=b
tgt_r=np.arange(H)[:,None]+dr; tgt_c=np.arange(W)[None,:]+dc
valid=(dr!=0)|(dc!=0)
tid=np.where(valid,tgt_r*W+tgt_c,-1).ravel()
order=np.argsort(tid,kind='stable'); st=np.searchsorted(tid[order],np.arange(H*W)); en=np.searchsorted(tid[order],np.arange(H*W),side='right')
def catchment(r,c):
    m=np.zeros(H*W,bool); q=[r*W+c]; m[q[0]]=True
    while q:
        nq=[]
        for i in q:
            for j in order[st[i]:en[i]]:
                if not m[j]: m[j]=True; nq.append(j)
        q=nq
    return m.reshape(H,W)
def poly(m):
    return unary_union([shape(g) for g,v in shapes(m.astype('uint8'),mask=m,transform=tr)])
def trace(r,c,maxn=20000):
    pts=[]
    for _ in range(maxn):
        pts.append((x0+(c+.5)*res,y1-(r+.5)*res))
        k=fd[r,c]
        if k not in D: break
        r+=D[k][0]; c+=D[k][1]
        if not(0<=r<H and 0<=c<W): break
    return LineString(pts)
out={}
# IQA
iqa=json.load(open('/home/user/painel/dados/mapa_estacoes_iqa.json'))['features']
rows=[]
for f in iqa:
    x,y=T84.transform(*f['geometry']['coordinates']); r,c=snap(x,y,300); m=catchment(r,c)
    rows.append({**f['properties'],'tipo':'iqa','geometry':poly(m),'km2':m.sum()*900/1e6,'px':x0+(c+.5)*res,'py':y1-(r+.5)*res})
    print(f['properties']['estacao'],round(m.sum()*900/1e6,1),'km2',flush=True)
gpd.GeoDataFrame(rows,crs=32723).to_file('/tmp/hid/bacias_iqa.gpkg')
# captações superficiais de abastecimento público em OP
F=json.load(open('/tmp/hid/ide_2103_mg_outorgas_uso_recursos_hidricos_pto.json'))['features']
cap={}
for f in F:
    p=f['properties']
    if 'Abastecimento P' not in str(p['finalidade']) or p['muninterve']!='Ouro Preto' or p['tipouso']!='Superficial': continue
    if p['captacaoem']=='Surgência (Nascente)': continue
    k=(round(float(p['latitude']),4),round(float(p['longitude']),4))
    nm=str(p['corpohidri']).replace("Curso D'água:","").strip()
    op='Saneouro' if 'OURO PRETO SERV' in p['requerente'] else ('Semae' if 'MUNICIPAL' in p['requerente'] or 'AUTONOMO' in p['requerente'] else 'Outro')
    e=cap.setdefault(k,{'curso':'','operador':op,'modos':set()}); e['modos'].add(p['captacaoem']); e['curso']=e['curso'] or nm
rows=[]
for (la,lo),e in cap.items():
    x,y=T84.transform(lo,la); r,c=snap(x,y,90); m=catchment(r,c)
    rows.append({'curso':e['curso'] or 'sem nome no cadastro','operador':e['operador'],'lat':la,'lon':lo,'tipo':'captacao','geometry':poly(m),'km2':m.sum()*900/1e6})
    print('cap',la,lo,e['curso'],round(m.sum()*900/1e6,2),flush=True)
gpd.GeoDataFrame(rows,crs=32723).to_file('/tmp/hid/bacias_captacao.gpkg')
# caminhos a jusante
rot=json.load(open('/home/user/maquete/rotulos.json'))
rows=[]
for p in rot:
    if p['k'] not in ('sede','dist'): continue
    r,c=snap(p['x'],p['y'],300); rows.append({'nome':p['n'],'geometry':trace(r,c)})
gpd.GeoDataFrame(rows,crs=32723).to_file('/tmp/hid/caminhos.gpkg')
print('fim')
