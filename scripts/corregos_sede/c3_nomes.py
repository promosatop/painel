import pandas as pd, geopandas as gpd, numpy as np, json, re, sys
from shapely.geometry import LineString, Point, MultiLineString
from shapely.ops import substring, linemerge
T=sys.argv[1]
g=gpd.read_file(f'/tmp/cor/stems_{T}.gpkg')
sede=gpd.read_file('/tmp/cor/sede.gpkg').geometry.iloc[0]; A=sede.buffer(400)
def fix(n):
    if not n: return None
    n=n.strip()
    rep={'Corrego':'Córrego','Ribeirao':'Ribeirão','Tripui':'Tripuí','Passa-dez':'Passa-Dez','Chines':'Chinês','Marzagao':'Marzagão','Sao ':'São ','Córrgo':'Córrego'}
    for a,b in rep.items(): n=re.sub(r'\b'+a, b, n)
    return n
SRC=[('pmrr','pmop_ide_sgri_op_rios_pmrr_2024_lin','NOME_RIO'),('zap','pmop_import_ide_hidr_rios_zap_ufv_2024','noriocomp'),('ana','pmop_ide_hidr_op_ottotrechos_do_ana_2024_lin','noriocomp'),('igam','pmop_ide_hidr_op_rios_principais_2022_lin','noriocomp')]
named=[]
for k,f,c in SRC:
    z=gpd.read_file(f'/tmp/cor/{f}.json').set_crs(32723,allow_override=True)
    z=z[z[c].notna()&z.intersects(A.buffer(2000))]
    for _,r in z.iterrows(): named.append((k,fix(r[c]),r.geometry))
N=gpd.GeoDataFrame([dict(src=a,nome=b,geometry=c) for a,b,c in named],crs=32723)
N['buf']=N.buffer(60); sidx=N.set_geometry('buf').sindex
print(N.groupby(['nome']).src.apply(lambda s:sorted(set(s))).to_string())
STEP=60
out=[]
for _,s in g.iterrows():
    L=s.geometry; n=max(1,int(L.length//STEP)); cuts=np.linspace(0,L.length,n+1)
    ch=[]
    for a,b in zip(cuts[:-1],cuts[1:]):
        seg=substring(L,a,b); mid=seg.interpolate(.5,normalized=True)
        hits=[i for i in sidx.query(mid) if N.buf.iloc[i].contains(mid)]
        if L.length-b<130: hits=[i for i in hits if N.src.iloc[i]=='pmrr' and N.geometry.iloc[i].distance(mid)<25]  # perto da foz: a linha do rio que recebe
        nm=None; srcs=set()
        if hits:
            pr={'pmrr':0,'zap':1,'igam':1,'ana':2}
            best=min(hits,key=lambda i:(pr[N.src.iloc[i]]>1, N.geometry.iloc[i].distance(mid)))
            nm=N.nome.iloc[best]
            srcs={N.src.iloc[i] for i in hits if N.nome.iloc[i]==nm}
        ch.append([seg,nm,srcs])
    tot={}
    for c in ch:
        if c[1]: tot[c[1]]=tot.get(c[1],0)+c[0].length
    ok={n for n,v in tot.items() if v>=150 or any('pmrr' in c[2] for c in ch if c[1]==n)}
    for c in ch:
        if c[1] not in ok: c[1]=None; c[2]=set()
    idx=[i for i,c in enumerate(ch) if c[1]]
    for i,c in enumerate(ch):
        if c[1] is None and idx:
            j=min(idx,key=lambda q:abs(q-i)); c.append(ch[j][1])
        else: c.append(c[1])
    # agrupar trechos consecutivos com o mesmo nome final
    runs=[]
    for c in ch:
        if runs and runs[-1]['nome']==c[3]: runs[-1]['segs'].append(c)
        else: runs.append(dict(nome=c[3],segs=[c]))
    for r in runs:
        geom=linemerge([c[0] for c in r['segs']])
        conf=sum(c[0].length for c in r['segs'] if c[1]==r['nome'])
        srcs=set().union(*[c[2] for c in r['segs'] if c[1]==r['nome']]) if r['nome'] else set()
        out.append(dict(sid=s.sid,area=s.area_km2,nome=r['nome'],fontes=','.join(sorted(srcs)),conf=conf/geom.length if r['nome'] else 0,geometry=geom))
O=gpd.GeoDataFrame(out,crs=32723)
O=gpd.GeoDataFrame(pd.concat([O[O.nome.notna()].clip(sede.buffer(700)),O[O.nome.isna()].clip(A)]),crs=32723); O=O[~O.is_empty]; O=O.explode(index_parts=False); O=O[O.length>=80]
O['len']=O.length
UB={n:N[N.nome==n].buffer(60).union_all() for n in N.nome.unique()}
O['conf']=[ (g.intersection(UB[n]).length/g.length if isinstance(n,str) else 0) for g,n in zip(O.geometry,O.nome)]
print(O.groupby(O.nome.fillna('—')).agg(km=('len',lambda x:round(x.sum()/1000,2)),n=('len','size'),conf=('conf','mean'),f=('fontes',lambda x:set(x))).to_string())
print('total km',O.len.sum()/1000,'sem nome km',O[O.nome.isna()].len.sum()/1000)
O.to_file(f'/tmp/cor/pecas_{T}.gpkg')
