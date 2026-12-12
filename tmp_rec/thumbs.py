import json,urllib.request,urllib.parse,os,re,time
API='https://commons.wikimedia.org/w/api.php';H={'User-Agent':'PromoSAT-OP/1.0 (liga.em@ufop.edu.br)'}
def q(p):
    p.update(format='json');return json.load(urllib.request.urlopen(urllib.request.Request(API+'?'+urllib.parse.urlencode(p),headers=H),timeout=60))
titles=set(json.load(open('tmp_rec/cand.json')))
cats=['Category:Waterfalls in Ouro Preto','Category:Cachoeira das Andorinhas','Category:Parque Natural Municipal das Andorinhas','Category:Lavras Novas','Category:Parque Estadual do Itacolomi','Category:Waterfalls in Minas Gerais','Category:São Bartolomeu (Ouro Preto)','Category:Área de Proteção Ambiental Cachoeira das Andorinhas']
for cat in cats:
    try:
        j=q(dict(action='query',list='categorymembers',cmtitle=cat,cmlimit=200))
        mem=j['query']['categorymembers']; print(cat,len(mem))
        for m in mem:
            if m['ns']==6: titles.add(m['title'])
            elif m['ns']==14 and ('Ouro Preto' in m['title'] or 'Andorinhas' in m['title'] or 'Lavras' in m['title'] or 'Itacolomi' in m['title']):
                j2=q(dict(action='query',list='categorymembers',cmtitle=m['title'],cmlimit=200,cmtype='file'))
                print('  sub',m['title'],len(j2['query']['categorymembers']))
                for m2 in j2['query']['categorymembers']: titles.add(m2['title'])
    except Exception as e: print(cat,e)
titles=sorted(t for t in titles if re.search(r'\.(jpe?g|png)$',t,re.I))
os.makedirs('tmp_reels/th',exist_ok=True); meta={}
for i in range(0,len(titles),40):
    j=q(dict(action='query',titles='|'.join(titles[i:i+40]),prop='imageinfo|categories',iiprop='url|extmetadata|size',iiurlwidth=320,cllimit=50))
    for pg in j['query']['pages'].values():
        ii=(pg.get('imageinfo') or [{}])[0];m=ii.get('extmetadata',{})
        g=lambda k:re.sub('<[^>]+>','',m.get(k,{}).get('value',''))[:300]
        meta[pg['title']]=dict(lic=g('LicenseShortName'),autor=g('Artist'),desc=g('ImageDescription'),date=g('DateTimeOriginal'),lat=g('GPSLatitude'),lon=g('GPSLongitude'),w=ii.get('width'),h=ii.get('height'),page=ii.get('descriptionurl'),cats=[c['title'] for c in pg.get('categories',[])])
        u=ii.get('thumburl')
        if u:
            fn='tmp_reels/th/%03d.jpg'%len(meta)
            try: open(fn,'wb').write(urllib.request.urlopen(urllib.request.Request(u,headers=H),timeout=60).read()); meta[pg['title']]['th']=fn
            except Exception as e: print('dl',e)
            time.sleep(0.2)
json.dump(meta,open('tmp_reels/meta.json','w'),ensure_ascii=False,indent=0); print(len(meta))
