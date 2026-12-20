# Monta dados/corregos_sede.json e a imagem de fundo da aba
import geopandas as gpd, json, numpy as np
from PIL import Image
from shapely.geometry import Point
O=gpd.read_file('/tmp/cor/pecas_0.1.gpkg'); K=gpd.read_file('/tmp/cor/cobertos.gpkg')
O=O[(O.nome.notna())|(O.length>=150)].copy()
O['g']=O.geometry.simplify(5)
HIST={ # nome atual -> (nome histórico, ponte de referência, ano)
 'Córrego Caquende':'1809: "córrego do Caquende", que passa sob a "ponte do Rosário ou ponte do Caquende".',
 'Córrego da Sobreira':'1809: "córrego do Antônio Dias", ligado à ponte de Antônio Dias. A ponte de Antônio Dias fica sobre este curso.',
 'Córrego Passa-Dez':'1809: "córrego do Passa Dez"; planta de 1888: "Ribeirão do Passa-Dez".',
 'Córrego Olaria':'1809: "córrego da Olaria".',
 'Ribeirão do Funil':'Planta de 1888: "Rio Funil e Barra", na parte mais baixa da cidade, onde foi implantado o ramal férreo.'}
UFOP={
 'Córrego Caquende':'PET Engenharia Ambiental da UFOP (2023): ponto "Córrego da Ponte do Rosário", IQA 26 (ruim). O ponto "Córrego da Água Limpa", no bairro Água Limpa (IQA 19, muito ruim), também fica nesta bacia, mas o estudo não diz em qual curso.',
 'Córrego da Sobreira':'PET Engenharia Ambiental da UFOP (2023): ponto no bairro Antônio Dias, IQA 23 (muito ruim), com muito resíduo sólido.',
 'Ribeirão do Funil':'PET Engenharia Ambiental da UFOP (2023): ponto no bairro Barra, IQA 42 (ruim). Há também um TCC da UFOP sobre a bacia do Córrego do Funil.',
 'Córrego dos Contos':'PET Engenharia Ambiental da UFOP (2023): o ponto "Córrego do Horto", no Pilar, perto da Prefeitura (IQA 26, ruim), pode ser este curso; o estudo não traz o mapa do ponto.'}
FOR={'pmrr':'PMRR','zap':'ZAP','igam':'IGAM','ana':'ANA'}
nomes=sorted(O.nome.dropna().unique(),key=lambda n:-O[O.nome==n].length.sum())
c=[]
for n in nomes:
    s=O[O.nome==n]; k=K[K.nome==n]
    fs=set(); [fs.update(x.split(',')) for x in s.fontes if x]
    fs=[f for f in ['pmrr','zap','igam','ana'] if f in fs]
    conf=float((s.conf*s.length).sum()/s.length.sum())
    c.append(dict(n=n,f=fs,km=round(s.length.sum()/1000,2),cob=round(k.length.sum()/1000,2),conf=round(100*conf),h=HIST.get(n,''),u=UFOP.get(n,'')))
idx={x['n']:i for i,x in enumerate(c)}
def coords(g): 
    g=gpd.GeoSeries([g],crs=32723).to_crs(4326).iloc[0]
    parts=[g] if g.geom_type=='LineString' else list(g.geoms)
    return [[[round(x,5),round(y,5)] for x,y in p.coords] for p in parts]
f=[]
for _,r in O.iterrows():
    for p in coords(r.g): f.append({'i':idx.get(r.nome,-1),'g':p})
k=[]
for _,r in K.iterrows():
    for p in coords(r.geometry.simplify(4)): k.append({'i':idx.get(r.nome,-1),'g':p})
# rótulo: ponto do meio da peça mais longa de cada nome
lab=[]
for n in nomes:
    s=O[O.nome==n]; g=s.geometry.iloc[int(np.argmax(s.length))]; p=gpd.GeoSeries([g.interpolate(.5,normalized=True)],crs=32723).to_crs(4326).iloc[0]
    lab.append([idx[n],round(p.x,5),round(p.y,5)])
sede=gpd.read_file('/tmp/cor/sede.gpkg').to_crs(4326).geometry.iloc[0].simplify(0.0002)
tot=O.length.sum()/1000; sem=O[O.nome.isna()].length.sum()/1000
b4=O.to_crs(4326).total_bounds; D=dict(gerado='2026-12-20',bbox=[round(b4[0]-.002,4),round(b4[1]-.002,4),round(b4[2]+.002,4),round(b4[3]+.002,4)],
 resumo=dict(km=round(tot,1),km_sem_nome=round(sem,1),km_cob=round(K.length.sum()/1000,1)),
 c=c,f=f,k=k,lab=lab,sede=json.loads(gpd.GeoSeries([sede]).to_json())['features'][0]['geometry'],
 hist_sem_tracado=[
  ['Córrego do Palácio Velho','1809','ligado à "ponte do Palácio Velho"'],
  ['Córrego do Ouro Preto','1809','ligado à "ponte do Ouro Preto", onde começava a rua Direita'],
  ['Córrego da Capela das Almas','1809','perto da Capela das Almas'],
  ['Córrego do Chafariz','1809','sem localização no texto'],
  ['Córrego do Pellucia','1888','desce da Serra de Ouro Preto em direção aos fundos do Rosário']])
json.dump(D,open('/home/user/painel/dados/corregos_sede.json','w'),ensure_ascii=False,separators=(',',':'))
print(json.dumps(D['resumo']),len(f),len(k)); [print(x['n'],x['f'],x['km'],x['cob'],x['conf']) for x in c]
# fundo: recorte da imagem CBERS-4A de 2 m na caixa bbox (em lat/lon, reprojetada), ~6 m por pixel
import rasterio
from rasterio.warp import reproject, Resampling
X0,X1,Y0,Y1=651000,660800,7740800,7748100
im=np.asarray(Image.open('/tmp/cor/cbers2_sede.png'))
b=D['bbox']; Wd=1400; Hd=int(Wd*(b[3]-b[1])/((b[2]-b[0])*np.cos(np.radians((b[1]+b[3])/2))))
out=np.zeros((3,Hd,Wd),np.uint8)
for i in range(3):
    reproject(im[...,i],out[i],src_transform=rasterio.Affine(2,0,X0,0,-2,Y1),src_crs='EPSG:32723',dst_transform=rasterio.transform.from_bounds(*b,Wd,Hd),dst_crs='EPSG:4326',resampling=Resampling.average)
Image.fromarray(out.transpose(1,2,0)).save('/home/user/painel/assets/corregos_sede_fundo.jpg',quality=68,optimize=True)
print('fundo',Wd,Hd)
