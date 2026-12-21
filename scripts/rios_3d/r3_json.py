# Monta assets/maquete3d/rios.json: trechos em metros inteiros relativos a (x0,y1), coordenadas em diferenças.
# Classes pela área drenada no fim do trecho: 0 <2 km², 1 2–20, 2 20–200, 3 >=200.
import geopandas as gpd, json, sys
D='/tmp/rio/'; T=sys.argv[1]; out=sys.argv[2]
X0,Y1=606000,7774200
g=gpd.read_file(D+'rede_%s.gpkg'%T)
cl=lambda a:0 if a<2 else 1 if a<20 else 2 if a<200 else 3
R=[[],[],[],[]]
for a,L in zip(g.km2,g.geometry):
    L=L.simplify(8 if a<2 else 6); p=[(round(x-X0),round(Y1-y)) for x,y in L.coords]
    v=[p[0][0],p[0][1]]
    for (a0,b0),(a1,b1) in zip(p[:-1],p[1:]): v+= [a1-a0,b1-b0]
    R[cl(a)].append(v)
json.dump({'fonte':'Traçado pelo relevo: GEM-15, modelo digital de terreno de 15 m (Google, CC BY 4.0); direção de fluxo D8; cursos com %s km² ou mais de área drenada'%T.replace('.',','),'x0':X0,'y1':Y1,'limiar_km2':float(T),'classes_km2':[0,2,20,200],'c':R},open(out,'w'),separators=(',',':'))
print([len(r) for r in R])
