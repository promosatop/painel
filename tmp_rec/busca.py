import json,urllib.request,urllib.parse,os,re,time
API='https://commons.wikimedia.org/w/api.php';H={'User-Agent':'PromoSAT-OP/1.0 (liga.em@ufop.edu.br)'}
def q(p):
    p.update(format='json');return json.load(urllib.request.urlopen(urllib.request.Request(API+'?'+urllib.parse.urlencode(p),headers=H),timeout=60))
Q={'ufop':['Universidade Federal de Ouro Preto','UFOP campus','Escola de Minas Ouro Preto','Morro do Cruzeiro UFOP'],
 'ifmg':['IFMG Ouro Preto','Instituto Federal Minas Gerais Ouro Preto'],
 'fabrica':['Novelis Ouro Preto','Alcan Ouro Preto','Saramenha','fábrica alumínio Ouro Preto'],
 'mina':['mina Ouro Preto','mineração Ouro Preto','Mina de Fábrica','Miguel Burnier','Mariana mina Samarco','iron ore mine Minas Gerais','Quadrilátero Ferrífero mina'],
 'rio':['Ribeirão do Funil','Rio do Carmo Ouro Preto','córrego Ouro Preto','esgoto rio Minas Gerais','Ribeirão Ouro Preto'],
 'saude':['Santa Casa Ouro Preto','Santa Casa de Misericórdia Ouro Preto','hospital Ouro Preto'],
 'residuos':['lixão Minas Gerais','aterro sanitário Minas Gerais','lixo Ouro Preto','resíduos sólidos Brasil'],
 'veg':['campo rupestre Ouro Preto','Parque Estadual do Itacolomi','Mata Atlântica Ouro Preto','canga Quadrilátero Ferrífero','campo rupestre Minas Gerais'],
 'video':['Ouro Preto filetype:video','Ouro Preto webm','Minas Gerais filetype:video']}
out={}
for k,qs in Q.items():
    T=set()
    for s in qs:
        try:
            j=q(dict(action='query',list='search',srsearch=s,srnamespace=6,srlimit=25))
            for x in j['query']['search']: T.add(x['title'])
        except Exception as e: print(s,e)
    out[k]=sorted(T)
os.makedirs('tmp_reels/b',exist_ok=True);meta={};n=0
for k,T in out.items():
    T=[t for t in T if re.search(r'\.(jpe?g|png|webm|ogv)$',t,re.I)]
    for i in range(0,len(T),40):
        j=q(dict(action='query',titles='|'.join(T[i:i+40]),prop='imageinfo',iiprop='url|extmetadata|size|mediatype',iiurlwidth=320))
        for pg in j['query']['pages'].values():
            ii=(pg.get('imageinfo') or [{}])[0];m=ii.get('extmetadata',{})
            if not ii: continue
            lic=re.sub('<[^>]+>','',m.get('LicenseShortName',{}).get('value',''))
            if not re.search(r'CC BY|CC0|Public domain',lic,re.I): continue
            fn='tmp_reels/b/%03d.jpg'%n
            try: open(fn,'wb').write(urllib.request.urlopen(urllib.request.Request(ii['thumburl'],headers=H),timeout=60).read())
            except Exception: continue
            meta[pg['title']]=dict(n=n,k=k,lic=lic,autor=re.sub('<[^>]+>','',m.get('Artist',{}).get('value',''))[:100],w=ii.get('width'),h=ii.get('height'),desc=re.sub('<[^>]+>','',m.get('ImageDescription',{}).get('value',''))[:150],dur=ii.get('duration'))
            n+=1;time.sleep(0.08)
json.dump(meta,open('tmp_reels/bmeta.json','w'),ensure_ascii=False,indent=0);print('ok',n)
