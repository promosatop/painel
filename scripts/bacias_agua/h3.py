import numpy as np, json, rasterio, geopandas as gpd, pandas as pd
from rasterio.warp import reproject, Resampling
from rasterio.features import rasterize
from shapely.geometry import shape
import warnings; warnings.filterwarnings('ignore')
x0,y1=600000,7780000
lim=gpd.read_file('/tmp/bho/ide_limt_op_lim_ouro_preto_fjp_2023_pol.json').to_crs(32723).union_all()
G=[("veg",{3,4,5,6,49,11,12,13,29,32,50}),("silv",{9}),("past",{15}),("agri",{14,18,19,20,21,35,36,39,40,41,46,47,48,62}),("urb",{24}),("min",{30}),("agua",{26,31,33}),("outra",{22,23,25,75})]
def grid(res):
    W=82000//res; H=74000//res; return rasterio.Affine(res,0,x0,0,-res,y1),W,H
def mb(res,rs):
    tr,W,H=grid(res); out={}
    for a in [1985,2025]:
        d=np.zeros((H,W),'uint8')
        with rasterio.open(f'/tmp/mb/mb_{a}.tif') as r: reproject(rasterio.band(r,1),d,dst_transform=tr,dst_crs='EPSG:32723',resampling=rs)
        lut=np.zeros(256,'uint8')
        for i,(_,cs) in enumerate(G,1):
            for c in cs: lut[c]=i
        out[a]=lut[d]
    return out
tr30,W30,H30=grid(30); tr10,W10,H10=grid(10)
M30=mb(30,Resampling.mode); M10=mb(10,Resampling.nearest)
z=np.load('/tmp/hid/z30.npy'); gy,gx=np.gradient(z,30); decl=np.hypot(gx,gy)*100
# APP (Lei 12.651/2012, art. 4º): 30 m dos cursos d'água (<10 m de largura) e raio de 50 m das nascentes
T=gpd.read_file('/tmp/hid/igam_lin.gpkg')
N=gpd.read_file('/tmp/hid/ide_210604_mg_analise_car_nasc_pto.json').to_crs(32723)
reg=lim.buffer(3000)
T=T[T.intersects(reg)]; N=N[N.within(reg)]
app=rasterize([(g.buffer(30),1) for g in T.geometry]+[(g.buffer(50),1) for g in N.geometry],out_shape=(H10,W10),transform=tr10).astype(bool)
O=gpd.read_file('/tmp/hid/ide_2103_mg_outorgas_uso_recursos_hidricos_pto.json').to_crs(32723)
def stats(geom):
    m30=rasterize([(geom,1)],out_shape=(H30,W30),transform=tr30).astype(bool)
    m10=rasterize([(geom,1)],out_shape=(H10,W10),transform=tr10).astype(bool)
    s={'km2':round(m30.sum()*900/1e6,1),'alt_min':int(z[m30].min()),'alt_med':int(z[m30].mean()),'alt_max':int(z[m30].max()),'decl_med_pct':round(float(decl[m30].mean()),1)}
    for a in [1985,2025]:
        g=M30[a][m30]; n=(g>0).sum()
        for i,(k,_) in enumerate(G,1): s[f'{k}_{a}_pct']=round(100*(g==i).sum()/max(n,1),1)
    am=app&m10; s['app_km2']=round(am.sum()*100/1e6,2)
    for a in [1985,2025]:
        g=M10[a][am]; n=((g>0)&(g!=7)).sum()
        s[f'app_veg_{a}_pct']=round(100*(g==1).sum()/max(n,1),1)
        for k,i in [('urb',5),('min',6),('past',3),('silv',2),('agri',4)]: s[f'app_{k}_{a}_pct']=round(100*(g==i).sum()/max(n,1),1)
    inn=O[O.within(geom)]
    s['outorgas']=len(inn); s['outorgas_sup']=int((inn.tipouso=='Superficial').sum()); s['outorgas_sub']=int((inn.tipouso=='Subterrâneo').sum())
    s['outorgas_abast']=int(inn.finalidade.astype(str).str.contains('Abastecimento P').sum())
    s['outorgas_min']=int(inn.finalidade.astype(str).str.contains('Mineração').sum())
    s['nascentes_car']=int(N.within(geom).sum())
    return s
res={}
SB=json.load(open('/home/user/painel/dados/mapa_subbacias.json'))
rows=[]
for f in SB['features']:
    g=gpd.GeoSeries([shape(f['geometry'])],crs=4326).to_crs(32723).iloc[0].intersection(lim)
    s=stats(g); rows.append({**f['properties'],**s}); print(f['properties']['nome'],s['km2'],s['app_veg_2025_pct'],flush=True)
mun=stats(lim); rows.append({'nome':'Município de Ouro Preto','otto':'','ch':'',**mun})
pd.DataFrame(rows).to_csv('/tmp/hid/subbacias_stats.csv',index=False)
for f,key in [('/tmp/hid/bacias_iqa.gpkg','iqa'),('/tmp/hid/bacias_captacao.gpkg','cap')]:
    B=gpd.read_file(f); r=[]
    for _,b in B.iterrows(): r.append({**b.drop('geometry').to_dict(),**stats(b.geometry)})
    pd.DataFrame(r).to_csv(f'/tmp/hid/{key}_stats.csv',index=False); print(key,'ok')
print('mun',mun)
