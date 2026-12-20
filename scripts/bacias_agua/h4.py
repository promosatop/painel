import geopandas as gpd, pandas as pd, json
T=gpd.read_file('/tmp/hid/igam_lin.gpkg'); T=T[T.noriocomp.notna()]
C=gpd.read_file('/tmp/hid/caminhos.gpkg'); sidx=T.sindex
out=[]
for _,c in C.iterrows():
    L=c.geometry; seq=[]; 
    for d in range(0,int(L.length),150):
        p=L.interpolate(d); i=list(sidx.nearest(p,max_distance=60,return_all=False)[1])
        if i:
            n=T.iloc[i[0]].noriocomp
            if not seq or seq[-1][0]!=n: seq.append([n,1])
            else: seq[-1][1]+=1
    # remove repetições curtas
    f=[x for i,x in enumerate(seq) if i==0 or x[1]>=6]
    r=[]
    for n,_ in f:
        if not r or r[-1]!=n: r.append(n)
    out.append({'nome':c.nome,'km':round(L.length/1000,1),'rios':r})
json.dump(out,open('/tmp/hid/caminhos.json','w'),ensure_ascii=False)
