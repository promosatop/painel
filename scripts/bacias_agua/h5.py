import geopandas as gpd, pandas as pd, json, numpy as np
from shapely.geometry import shape, mapping
lim=gpd.read_file('/tmp/bho/ide_limt_op_lim_ouro_preto_fjp_2023_pol.json').to_crs(32723)
L=lim.union_all()
def gj(geom,tol=40,nd=4):
    g=gpd.GeoSeries([geom.simplify(tol)],crs=32723).to_crs(4326).iloc[0]
    m=mapping(g)
    def rnd(x):
        if isinstance(x,(list,tuple)):
            if len(x) and isinstance(x[0],(int,float)): return [round(x[0],nd),round(x[1],nd)]
            return [rnd(y) for y in x]
        return x
    return {'type':m['type'],'coordinates':rnd(m['coordinates'])}
rot=json.load(open('/home/user/maquete/rotulos.json'))
loc=[(p['n'].replace(' (Sede)',''),p['x'],p['y']) for p in rot if p['k'] in('sede','dist')]
def perto(x,y):
    d=[(np.hypot(x-a,y-b),n) for n,a,b in loc]; d.sort(); return d[0][1],round(d[0][0]/1000,1)
def clean(d): return {k:(None if (isinstance(v,float) and np.isnan(v)) else (v if k in ('lat','lon') else round(v,2) if isinstance(v,float) else v)) for k,v in d.items()}
O={}
O['limite']=gj(L,60)
T=gpd.read_file('/tmp/hid/igam_lin.gpkg'); T=T[(T.nustrahler>=3)&T.intersects(L.buffer(8000))]
O['rios']=[{'n':r.noriocomp if isinstance(r.noriocomp,str) else '','s':int(r.nustrahler),'g':gj(r.geometry,30)} for r in T.itertuples()]
S=pd.read_csv('/tmp/hid/subbacias_stats.csv'); SB=json.load(open('/home/user/painel/dados/mapa_subbacias.json'))['features']
O['sub']=[]
for f,(i,s) in zip(SB+[None],S.iterrows()):
    d=clean(s.to_dict())
    if f is not None:
        g=gpd.GeoSeries([shape(f['geometry'])],crs=4326).to_crs(32723).iloc[0].intersection(L); d['g']=gj(g,40)
    O['sub'].append(d)
B=gpd.read_file('/tmp/hid/bacias_iqa.gpkg'); S=pd.read_csv('/tmp/hid/iqa_stats.csv')
O['iqa']=[{**clean(s.drop(['px','py']).to_dict()),'g':gj(b.geometry,40),'p':gj(gpd.points_from_xy([b.px],[b.py])[0],1,5)} for (_,b),(_,s) in zip(B.iterrows(),S.iterrows())]
B=gpd.read_file('/tmp/hid/bacias_captacao.gpkg'); S=pd.read_csv('/tmp/hid/cap_stats.csv')
seen=set(); O['cap']=[]
from pyproj import Transformer; t=Transformer.from_crs(4326,32723,always_xy=True)
for (_,b),(_,s) in zip(B.iterrows(),S.iterrows()):
    k=(round(s.lat,3),round(s.lon,3))
    if k in seen: continue
    seen.add(k); x,y=t.transform(s.lon,s.lat); n,dk=perto(x,y)
    d=clean(s.to_dict()); d['perto']=n; d['perto_km']=dk
    if s.curso=='Córrego do Riacho': d['operador']='Saneouro e Semae'
    d['g']=gj(b.geometry,20); O['cap'].append(d)
C=gpd.read_file('/tmp/hid/caminhos.gpkg'); CJ=json.load(open('/tmp/hid/caminhos.json'))
FIM={'Rio do Carmo':['Rio do Carmo','Rio Doce','Oceano Atlântico (ES)'],'Rio Gualaxo do Sul':['Rio Gualaxo do Sul','Rio do Carmo','Rio Doce','Oceano Atlântico (ES)'],'Rio Gualaxo do Norte':['Rio Gualaxo do Norte','Rio do Carmo','Rio Doce','Oceano Atlântico (ES)'],'Rio das Velhas':['Rio das Velhas','Rio São Francisco','Oceano Atlântico (AL/SE)']}
for c in O['cap']:
    c['perto']='Sede' if c['perto']=='Ouro Preto' else c['perto']
O['cap'].sort(key=lambda c:-c['km2'])
O['cam']=[]
for (_,c),j in zip(C.iterrows(),CJ):
    s=j['rios']; ch=True
    while ch:
        ch=False
        for i in range(1,len(s)-1):
            if s[i-1]==s[i+1]: s=s[:i]+s[i+2:]; ch=True; break
    fim=FIM.get(s[-1],[s[-1]])
    seq=s[:-1]+fim
    O['cam'].append({'n':j['nome'],'km':j['km'],'seq':seq,'bacia':'Doce' if 'Rio Doce' in fim else 'São Francisco','g':gj(c.geometry,30)})
    print(j['nome'],' > '.join(seq))
json.dump(O,open('/home/user/agua/agua.json','w'),ensure_ascii=False,separators=(',',':'))
import os; print(os.path.getsize('/tmp/hid/agua.json')//1024,'KB')
