# Ajusta a posição da rede de rios ao OpenStreetMap, onde ele tem o rio desenhado, e suaviza o resto (ver LEIA-ME, passo 5).
# Lê assets/maquete3d/rios.json (rede D8, de r3_json.py) e /tmp/rio/water.parquet (r4_osm.py); grava /tmp/rio/novo.pkl.
# Uso: python3 r5_ajuste.py, na raiz do repositório, sobre o rios.json ainda sem ajuste.
import json, pickle, sys, functools
import numpy as np, shapely, pyarrow.parquet as pq
from pyproj import Transformer
from scipy.ndimage import gaussian_filter1d as g1
from scipy.spatial import cKDTree
X0,Y1=606000,7774200
r=json.load(open('assets/maquete3d/rios.json'));L=[]
for ci,tr_ in enumerate(r['c']):
    for v in tr_:
        x,y=X0+v[0],Y1-v[1];p=[(x,y)]
        for k in range(2,len(v),2):x+=v[k];y-=v[k+1];p.append((x,y))
        L.append((ci,p))
# caminhos: da foz para cima, sempre pelo afluente de maior comprimento a montante
d=r['d'];n=len(d);cl=[c for c,p in L];P=[p for c,p in L];up=[[] for _ in d]
for k,j in enumerate(d):
    if j>=0:up[j].append(k)
ln=[sum(np.hypot(b[0]-a[0],b[1]-a[1]) for a,b in zip(p[:-1],p[1:])) for p in P]
import functools;sys.setrecursionlimit(20000)
@functools.lru_cache(None)
def mont(k):return ln[k]+max([mont(u) for u in up[k]],default=0)
cam=[];pilha=[k for k in range(n) if d[k]<0]
while pilha:
    k=pilha.pop();c=[k]
    while up[k]:
        m=max(up[k],key=lambda u:(cl[u],mont(u)));pilha+=[u for u in up[k] if u!=m];k=m;c.append(k)
    cam.append(c[::-1])
D=d;CAM=cam
T=Transformer.from_crs(4326,31983,always_xy=True);OSM=[]
for _,w in pq.read_table('/tmp/rio/water.parquet').to_pandas().iterrows():
    g=shapely.from_wkb(w.geometry)
    for q in (g.geoms if hasattr(g,'geoms') else [g]):
        if q.geom_type=='LineString':OSM.append((w['class'],shapely.LineString(np.column_stack(T.transform(*np.array(q.coords).T[:2]))),w.names['primary'] if w.names else None))
PS=5  # passo das estações, em metros
def curva(p,s=PS):
    p=np.asarray(p,float);u=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))];n=max(2,int(round(u[-1]/s))+1);t=np.linspace(0,u[-1],n);return np.column_stack([np.interp(t,u,p[:,0]),np.interp(t,u,p[:,1])])
def liso(q,s):  # suaviza com as pontas fixas
    if len(q)<4:return q.copy()
    a=q[0]+(q[-1]-q[0])*np.linspace(0,1,len(q))[:,None];return a+_odd(q-a,s)
def _odd(e,s):
    m=min(len(e)-1,int(4*s));f=np.vstack([-e[m:0:-1],e,-e[-2:-m-2:-1]]);return g1(f,s,axis=0)[m:m+len(e)]
def linha(c):
    q=[P[c[0]][0]]
    for k in c:q+=P[k][1:]
    return q
from shapely.ops import linemerge,substring
from collections import defaultdict
# ---- linhas do OSM: emendadas por nome e, depois, entre si
B=defaultdict(list)
for k,l,n in OSM:
    if k in('river','stream','canal','drain'):B[''].append(l)
OL=[]
for n,ls in B.items():
    m=linemerge(ls) if len(ls)>1 else ls[0];OL+=list(m.geoms) if hasattr(m,'geoms') else [m]
OP=[];OI=[];OM=[];OT=[]
for i,l in enumerate(OL):
    m=np.arange(0,l.length,5);p=shapely.get_coordinates(shapely.line_interpolate_point(l,m));t=np.gradient(p,axis=0) if len(p)>1 else np.zeros((1,2));t/=np.hypot(*t.T)[:,None]+1e-9
    OP.append(p);OI.append(np.full(len(m),i));OM.append(m);OT.append(t)
OP=np.vstack(OP);OI=np.concatenate(OI);OM=np.concatenate(OM);OT=np.vstack(OT);tr=cKDTree(OP);OV=[np.array([l.project(shapely.Point(c)) for c in l.coords]) for l in OL]
def casa(q,cls):
    n=len(q);t=np.gradient(liso(q,4),axis=0);t/=np.hypot(*t.T)[:,None]+1e-9
    dd,ii=tr.query(q,k=6,distance_upper_bound=50);lin=np.full(n,-1);mm=np.zeros(n)
    for j in range(5,-1,-1):  # o mais próximo que tenha direção parecida
        ok=np.isfinite(dd[:,j]);k=ii[ok,j];par=np.abs((t[ok]*OT[k]).sum(1))>.55;w=np.nonzero(ok)[0][par];lin[w]=OI[k[par]];mm[w]=OM[k[par]]
    R=[]
    for i in set(lin.tolist())-{-1}:
        w=np.nonzero(lin==i)[0];cort=np.nonzero(np.diff(w)>40)[0];ini=np.r_[0,cort+1];fim=np.r_[cort,len(w)-1]
        for a,b in zip(ini,fim):
            s0,s1=w[a],w[b]
            if s1-s0<min(30,.5*n):continue
            if s1-s0<12:continue
            m0,m1=mm[s0],mm[s1];g=abs(m1-m0);r=g/((s1-s0)*PS)
            if not .6<r<2:continue
            v=OV[i];nv=((v>min(m0,m1))&(v<max(m0,m1))).sum()+1
            if g/nv>(90 if cls>=2 else 65):continue  # desenho grosseiro no OSM: fica o do relevo
            u=mm[w[a:b+1]];s=1 if m1>m0 else -1
            if (np.diff(u)*s>-6).mean()<.85:continue
            R.append((s1-s0,s0,s1,i,m0,m1,w[a:b+1],u,s))
    R.sort(key=lambda r:-r[0]);livre=np.ones(n,bool);S=[]
    for r in R:
        if livre[r[1]:r[2]+1].all():S.append(r);livre[max(0,r[1]-1):r[2]+2]=False
    return sorted(S,key=lambda r:r[1])
def refaz(q,cls,fim=None):
    n=len(q);S=casa(q,cls);N=q.copy();ex=defaultdict(list);tem=np.zeros(n,bool)
    for _,s0,s1,i,m0,m1,w,u,s in S:
        mi=np.interp(np.arange(s0,s1+1),w,np.maximum.accumulate(u*s))*s;mi=np.clip(mi,min(m0,m1),max(m0,m1));mi[-1]=m1
        N[s0:s1+1]=shapely.get_coordinates(shapely.line_interpolate_point(OL[i],mi));tem[s0:s1+1]=True;co=np.array(OL[i].coords)
        for v,c in zip(OV[i],co):
            if min(m0,m1)<v<max(m0,m1):ex[s0+int(np.searchsorted(mi*s,v*s))].append((v*s,c[0],c[1]))
    ed=[(0,None)]+[(r[1],r[2]) for r in S]
    for a in range(len(S)+1):  # trechos sem OSM: absorvem o desvio das emendas em até 100 m
        i0=S[a-1][2] if a else -1;i1=S[a][1] if a<len(S) else n;g=i1-i0-1
        if g<=0:continue
        x=np.arange(1,g+1);L_=min(20,g+1);d=np.zeros((g,2))
        if a:d+=np.clip(1-x/L_,0,1)[:,None]*(N[i0]-q[i0])
        if a<len(S):d+=np.clip(1-(g+1-x)/L_,0,1)[:,None]*(N[i1]-q[i1])
        N[i0+1:i1]=q[i0+1:i1]+d
    if fim is not None and not tem[-1]:
        k=min(20,n-1);N[-k-1:]+=(np.arange(k+1)/k)[:,None]*(fim-N[-1])
    pts=[];pos=[]
    for i in range(n):
        for v,x,y in sorted(ex.get(i,[])):pts.append((x,y))
        pos.append(len(pts));pts.append(tuple(N[i]))
    pts=np.array(pts);u=np.r_[0,np.cumsum(np.hypot(*np.diff(pts,axis=0).T))];return pts,u[pos],tem
def main():
    onde={};
    for ci,c in enumerate(CAM):
        for j,k in enumerate(c):onde[k]=(ci,j)
    G=[None]*len(CAM);nM=[None]*len(CAM);EST=[None]*len(CAM);cob=[0,0]
    for ci,c in enumerate(CAM):
        raw=linha(c);cm=max(cl[k] for k in c);q0=curva(raw);q=liso(q0,3);jus=D[c[-1]];fim=None
        ul=[0]
        for k in c:ul.append(ul[-1]+sum(np.hypot(b[0]-a[0],b[1]-a[1]) for a,b in zip(P[k][:-1],P[k][1:])))
        if jus>=0:
            pi,pj=onde[jus];assert G[pi] is not None;fim=np.array(G[pi].interpolate(nM[pi][pj]).coords[0])
        pts,u,tem=refaz(q,cm,fim);g=shapely.LineString(pts);cob[0]+=tem.sum();cob[1]+=len(tem)
        m=np.interp(np.array(ul)/ul[-1]*(len(q)-1),np.arange(len(q)),u)
        if jus>=0:
            pai=G[pi];x=shapely.intersection(g,pai);corta=None
            if not x.is_empty:
                cc=[g.project(shapely.Point(a)) for a in shapely.get_coordinates(x)];cc=[a for a in cc if a>g.length-300]
                if cc:corta=min(cc)
            if corta is not None and corta>1:g=substring(g,0,corta);
            e=shapely.Point(g.coords[-1]);dist=pai.distance(e)
            if tem[-1] or corta is not None:
                if dist<60:
                    pm=pai.project(e);lo=nM[pi][pj-1]+2;hi=nM[pi][pj+1]-2
                    if abs(pm-nM[pi][pj])<150 and lo<pm<hi:nM[pi][pj]=pm
            e2=pai.interpolate(nM[pi][pj]);co=list(g.coords)
            if e.distance(e2)>.5:
                if e.distance(e2)<60:co.append(e2.coords[0])
                else:co=co[:-1]+[e2.coords[0]]
            g=shapely.LineString(co);m=np.minimum(m,g.length);m[-1]=g.length
        G[ci]=g;nM[ci]=m;EST[ci]=(q0,u,tem)
    print('estações com OSM %.0f%%'%(100*cob[0]/cob[1]))
    NP=[None]*len(P)
    for ci,c in enumerate(CAM):
        for j,k in enumerate(c):
            a,b=nM[ci][j],nM[ci][j+1]
            a=min(a,G[ci].length-.5);s=substring(G[ci],a,max(b,a+.5));NP[k]=np.array(s.coords)
    # a foz do afluente acompanha a emenda final do rio principal
    aj=[]
    for k,j in enumerate(D):
        if j>=0:
            d=np.hypot(*(NP[k][-1]-NP[j][0]));aj.append(d)
            if d>.2:NP[k]=np.vstack([NP[k],NP[j][0]])
    aj=np.array(aj);print('emendas >1 m',(aj>1).sum(),'max',aj.max())
    pickle.dump((NP,G,EST,nM),open('/tmp/rio/novo.pkl','wb'))
if __name__=='__main__':
    # do rio principal para os afluentes
    main()
