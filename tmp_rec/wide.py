import json,urllib.request,urllib.parse,os,re,time
API='https://commons.wikimedia.org/w/api.php';H={'User-Agent':'PromoSAT-OP/1.0 (liga.em@ufop.edu.br)'}
def q(p,api=API):
    p.update(format='json');return json.load(urllib.request.urlopen(urllib.request.Request(api+'?'+urllib.parse.urlencode(p),headers=H),timeout=60))
seen=set(json.load(open('tmp_rec/seen.json')))
T=set()
for la,lo in [(-20.475,-43.515),(-20.48,-43.565),(-20.455,-43.54)]:
    j=q(dict(action='query',list='geosearch',gscoord=f'{la}|{lo}',gsradius=10000,gsnamespace=6,gslimit=100))
    if 'query' not in j: print('geoerr',j); continue
    print('geo',la,lo,len(j['query']['geosearch']))
    for x in j['query']['geosearch']: T.add(x['title'])
for s in ['cachoeira Lavras Novas','Lavras Novas waterfall','Chapada Ouro Preto','Chapada Lavras Novas','cachoeira Chapada Ouro Preto','Castelinho cachoeira','cachoeira dos Namorados','Três Pingos','cachoeira Ouro Preto','waterfall Ouro Preto','cachoeira Itacolomi','Taboões cachoeira','Ponte do Calixto']:
    j=q(dict(action='query',list='search',srsearch=s,srnamespace=6,srlimit=50))
    print('srch',s,len(j['query']['search']))
    for x in j['query']['search']: T.add(x['title'])
# wikidata: waterfalls (Q34038) located in Ouro Preto (Q213436) with image
sparql='SELECT ?i ?iLabel ?img WHERE { ?i wdt:P31/wdt:P279* wd:Q34038; wdt:P131* wd:Q213436. OPTIONAL{?i wdt:P18 ?img} SERVICE wikibase:label { bd:serviceParam wikibase:language "pt,en". } }'
try:
    r=json.load(urllib.request.urlopen(urllib.request.Request('https://query.wikidata.org/sparql?format=json&query='+urllib.parse.quote(sparql),headers=H),timeout=90))
    for b in r['results']['bindings']:
        print('WD',b['iLabel']['value'],b.get('img',{}).get('value',''))
        if 'img' in b: T.add('File:'+urllib.parse.unquote(b['img']['value'].split('/')[-1]).replace('_',' '))
except Exception as e: print('wd',e)
T=sorted(t for t in T if re.search(r'\.(jpe?g|png)$',t,re.I) and t not in seen)
print('novos',len(T))
os.makedirs('tmp_reels/th2',exist_ok=True);meta={}
for i in range(0,len(T),40):
    j=q(dict(action='query',titles='|'.join(T[i:i+40]),prop='imageinfo|categories',iiprop='url|extmetadata|size',iiurlwidth=300,cllimit=50))
    for pg in j['query']['pages'].values():
        ii=(pg.get('imageinfo') or [{}])[0];m=ii.get('extmetadata',{})
        g=lambda k:re.sub('<[^>]+>','',m.get(k,{}).get('value',''))[:300]
        d=dict(lic=g('LicenseShortName'),autor=g('Artist'),desc=g('ImageDescription'),lat=g('GPSLatitude'),lon=g('GPSLongitude'),page=ii.get('descriptionurl'),cats=[c['title'] for c in pg.get('categories',[])])
        txt=(pg['title']+' '+d['desc']+' '+' '.join(d['cats'])).lower()
        if not re.search(r'cachoeira|cascata|waterfall|queda|falls|poço|cânion|canyon|rio |stream',txt) and not d['lat']: continue
        meta[pg['title']]=d
        if ii.get('thumburl'):
            fn='tmp_reels/th2/%03d.jpg'%len(meta)
            try: open(fn,'wb').write(urllib.request.urlopen(urllib.request.Request(ii['thumburl'],headers=H),timeout=60).read());d['th']=fn
            except Exception as e: print('dl',e)
            time.sleep(0.15)
json.dump(meta,open('tmp_reels/meta2.json','w'),ensure_ascii=False,indent=0);print('baixados',len(meta))
