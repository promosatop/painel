# Monta assets/maquete3d/rios.json: trechos em metros inteiros relativos a (x0,y1), coordenadas em diferenças.
# Classes pela área drenada no fim do trecho: 0 <2 km², 1 2–20, 2 20–200, 3 >=200.
# "d": índice (na ordem de "c", classe a classe) do trecho de jusante, -1 na saída da área.
# "n": nome do curso por trecho, quando uma fonte oficial passa a até 60 m em pelo menos metade do trecho
#      (IGAM rios principais > ANA ottotrechos > IGAM enquadramento; só existem no município).
import geopandas as gpd, json, sys, numpy as np
D='/tmp/rio/'; C='/tmp/cor/'; T=sys.argv[1]; out=sys.argv[2]
X0,Y1=606000,7774200
g=gpd.read_file(D+'rede_%s.gpkg'%T)
cl=lambda a:0 if a<2 else 1 if a<20 else 2 if a<200 else 3
g['cl']=[cl(a) for a in g.km2]
# nomes
F=[('pmop_ide_hidr_op_rios_principais_2022_lin','noriocomp'),('pmop_ide_hidr_op_ottotrechos_do_ana_2024_lin','noriocomp'),('pmop_ide_hidr_op_enquadramento_rios_igam_2024_lin','nooriginal')]
fontes=[]
for f,c in F:
    s=gpd.read_file(C+f+'.json'); s=s[s[c].notna()&(s[c].astype(str).str.strip()!='')][[c,'geometry']].rename(columns={c:'nm'}); fontes.append(s)
nomes=[None]*len(g)
for i,L in enumerate(g.geometry):
    n=max(2,int(L.length/40)); pts=gpd.GeoSeries([L.interpolate(k/n,normalized=True) for k in range(n+1)],crs=32723)
    for s in fontes:
        sub=s.cx[L.bounds[0]-60:L.bounds[2]+60,L.bounds[1]-60:L.bounds[3]+60]
        if sub.empty: continue
        j=gpd.sjoin_nearest(gpd.GeoDataFrame(geometry=pts),sub,max_distance=60,how='left')
        j=j[~j.index.duplicated()]
        v=j.nm.dropna()
        if len(v)>=0.5*len(pts): nomes[i]=v.mode().iloc[0]; break
g['nm']=nomes
order=[i for c in range(4) for i in np.nonzero((g.cl==c).values)[0]]
pos={old:k for k,old in enumerate(order)}
R=[[],[],[],[]]; dj=[]; nm={}
for k,i in enumerate(order):
    a=g.km2.iloc[i]; L=g.geometry.iloc[i].simplify(8 if a<2 else 6); p=[(round(x-X0),round(Y1-y)) for x,y in L.coords]
    v=[p[0][0],p[0][1]]
    for (a0,b0),(a1,b1) in zip(p[:-1],p[1:]): v+= [a1-a0,b1-b0]
    R[g.cl.iloc[i]].append(v); j=g.jus.iloc[i]; dj.append(pos[j] if j>=0 else -1)
    if isinstance(g.nm.iloc[i],str): nm[k]=g.nm.iloc[i]
NL=sorted(set(nm.values()))
json.dump({'fonte':'Traçado pelo relevo: GEM-15, modelo digital de terreno de 15 m (Google, CC BY 4.0); direção de fluxo D8; cursos com %s km² ou mais de área drenada. Nomes: IGAM e ANA, via IDE-OP (Prefeitura)'%T.replace('.',','),
 'x0':X0,'y1':Y1,'limiar_km2':float(T),'classes_km2':[0,2,20,200],'c':R,'d':dj,'nomes':NL,'n':{str(k):NL.index(v) for k,v in nm.items()}},open(out,'w'),separators=(',',':'))
print([len(r) for r in R],'com nome',len(nm),'nomes',len(NL))
