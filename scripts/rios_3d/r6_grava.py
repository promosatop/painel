# Grava rios.json com a posição ajustada e aplica o mesmo deslocamento aos córregos da Sede. Uso: python3 r6_grava.py, na raiz do repositório.
import os,sys;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from r5_ajuste import *
from pyproj import Transformer
NP,G,EST,nM=pickle.load(open('/tmp/rio/novo.pkl','rb'));R=''
r=json.load(open(R+'assets/maquete3d/rios.json'));k=0;C=[]
for ci,trc in enumerate(r['c']):
    o=[]
    for _ in trc:
        # as pontas arredondam igual nos trechos vizinhos, então a rede continua ligada
        L=shapely.LineString(NP[k]).simplify(5 if ci==0 else 3 if ci==1 else 2);q=[(round(x-X0),round(Y1-y)) for x,y in L.coords];q=[q[0]]+[b for a,b in zip(q[:-1],q[1:]) if a!=b]
        if len(q)<2:q.append((q[0][0]+1,q[0][1]))
        v=list(q[0])
        for a,b in zip(q[:-1],q[1:]):v+=[b[0]-a[0],b[1]-a[1]]
        o.append(v);k+=1
    C.append(o)
r['c']=C
r['fonte']='Rede: traçado pelo relevo GEM-15, modelo digital de terreno de 15 m (Google, CC BY 4.0), direção de fluxo D8, cursos com 0,25 km² ou mais de área drenada. Posição ajustada aos rios que voluntários do OpenStreetMap desenharam sobre imagens de satélite, onde existem (© colaboradores do OpenStreetMap, ODbL 1.0, via Overture Maps, dez/2026). Este arquivo segue a ODbL 1.0. Nomes: IGAM e ANA, via IDE-OP (Prefeitura)'
json.dump(r,open(R+'assets/maquete3d/rios.json','w'),separators=(',',':'),ensure_ascii=False)
# ---- córregos da Sede: o mesmo deslocamento, ponto a ponto
q0=np.vstack([e[0] for e in EST]);nv=np.vstack([shapely.get_coordinates(shapely.line_interpolate_point(g,np.minimum(e[1],g.length))) for e,g in zip(EST,G)]);tq=cKDTree(q0);DL=nv-q0
def leva(p):
    d,i=tq.query(p,k=4);w=1/(d+2)**2;w/=w.sum(1,keepdims=True);return p+(DL[i]*w[...,None]).sum(1)*np.clip((60-d[:,0])/45,0,1)[:,None]
f=Transformer.from_crs(4326,31983,always_xy=True).transform;b=Transformer.from_crs(31983,4326,always_xy=True).transform
c=json.load(open(R+'dados/corregos_sede.json'));dv=[]
for ch in('f','k'):
    for x in c[ch]:
        p=np.column_stack(f(*np.array(x['g']).T));q=curva(p,8);n=liso(q,1.6) if len(q)>6 else q;n[[0,-1]]=q[[0,-1]];n=leva(n);dv.append(np.hypot(*(n-q).T));s=shapely.LineString(n).simplify(2.5);x['g']=[[round(a,5),round(e,5)] for a,e in zip(*b(*np.array(s.coords).T))]
L=c['lab'];p=leva(np.column_stack(f(*np.array([[l[1],l[2]] for l in L]).T)));lo,la=b(*p.T)
for l,a,e in zip(L,lo,la):l[1]=round(a,5);l[2]=round(e,5)
# extensões refeitas sobre o traçado ajustado
KM={}
for ch in('f','k'):
    for x in c[ch]:KM[ch,x['i']]=KM.get((ch,x['i']),0)+shapely.LineString(np.column_stack(f(*np.array(x['g']).T))).length/1000
for i,x in enumerate(c['c']):x['km']=round(KM.get(('f',i),0),2);x['cob']=round(KM.get(('k',i),0),2)
c['resumo']=dict(km=round(sum(v for (h,_),v in KM.items() if h=='f'),1),km_sem_nome=round(KM.get(('f',-1),0),1),km_cob=round(sum(v for (h,_),v in KM.items() if h=='k'),1))
json.dump(c,open(R+'dados/corregos_sede.json','w'),ensure_ascii=False,separators=(',',':'));dv=np.concatenate(dv);print('deslocamento Sede mediana %.0f p90 %.0f max %.0f'%(np.median(dv),np.percentile(dv,90),dv.max()))
