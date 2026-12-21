# Unidades de conservação para o 3D (assets/maquete3d/ucs.json), a partir das cópias que o painel já usa:
# dados/mapa_restricoes_area.json (IDE-Sisema: estaduais, federais e RPPN, recortadas no município) e
# dados/mapa_ucs_municipais.json (Prefeitura, IDE-OP 2026). Rodar da raiz do repositório.
import json
from pyproj import Transformer
from shapely.geometry import shape, Polygon, MultiPolygon
T=Transformer.from_crs(4326,31983,always_xy=True)
X0,Y1=611417.6557,7770041.8566
def utm(g):
    g=shape(g); polys=list(g.geoms) if isinstance(g,MultiPolygon) else [g]
    return [Polygon([T.transform(x,y) for x,y in p.exterior.coords]) for p in polys]
def grade(a):
    pts=[[a[0],a[1]]]
    for i in range(2,len(a),2): pts.append([pts[-1][0]+a[i],pts[-1][1]+a[i+1]])
    return Polygon([(X0+p[0]/5*25,Y1-p[1]/5*25) for p in pts])
R=json.load(open('dados/mapa_restricoes_area.json')); U=json.load(open('dados/mapa_ucs_municipais.json'))
out=[]
def add(nome,esf,grupo,polys):
    rings=[]
    for p in polys:
        p=p.buffer(0).simplify(10)
        for q in (p.geoms if hasattr(p,'geoms') else [p]):
            if q.area<2000: continue
            rings.append([[round(x),round(y)] for x,y in q.exterior.coords])
    if not rings: return
    c=MultiPolygon([Polygon(r) for r in rings]); pt=c.representative_point() if c.area>0 else c.centroid
    out.append({'n':nome,'e':esf,'gr':grupo or '','ha':round(sum(Polygon(r).area for r in rings)/1e4),'c':[round(pt.x),round(pt.y)],'g':rings})
for k,esf in [('fed','federal'),('est','estadual'),('rppn','RPPN')]:
    for u in R[k]: add(u['nome'],esf,u.get('grupo'),utm(u['g']))
for u in U: add(u['nome'],'municipal','Proteção integral' if 'Integral' in u.get('grupo','') else u.get('grupo',''),[grade(a[0]) for a in u['p']])
json.dump({'fonte':'IDE-Sisema (IEF, ICMBio), recorte no município em 11/12/2026; UCs municipais: Prefeitura de Ouro Preto (IDE-OP, 2026)','ucs':out},open('assets/maquete3d/ucs.json','w'),ensure_ascii=False,separators=(',',':'))
print(len(out),[ (o['n'],o['ha']) for o in out])
