import json,urllib.request,urllib.parse,time,re
API='https://commons.wikimedia.org/w/api.php'
H={'User-Agent':'PromoSAT-OP/1.0 (liga.em@ufop.edu.br)'}
def q(p):
    p.update(format='json');r=urllib.request.Request(API+'?'+urllib.parse.urlencode(p),headers=H)
    return json.load(urllib.request.urlopen(r,timeout=60))
def info(titles):
    if not titles:return {}
    out={}
    for i in range(0,len(titles),40):
        j=q(dict(action='query',titles='|'.join(titles[i:i+40]),prop='imageinfo',iiprop='url|extmetadata|size',iiurlwidth=1200))
        for pg in j['query']['pages'].values():
            ii=(pg.get('imageinfo') or [{}])[0];m=ii.get('extmetadata',{})
            g=lambda k:re.sub('<[^>]+>','',m.get(k,{}).get('value',''))[:200]
            out[pg['title']]=dict(lic=g('LicenseShortName'),autor=g('Artist'),desc=g('ImageDescription'),thumb=ii.get('thumburl'),w=ii.get('width'),h=ii.get('height'),page=ii.get('descriptionurl'),lat=g('GPSLatitude'),lon=g('GPSLongitude'))
    return out
res=[]
for c in json.load(open('tmp_rec/cach.json')):
    t=set()
    try:
        j=q(dict(action='query',list='geosearch',gscoord=f"{c['lat']}|{c['lon']}",gsradius=1000,gsnamespace=6,gslimit=50))
        for x in j['query']['geosearch']: t.add(x['title'])
    except Exception as e: print('geo',e)
    nm=re.sub(r'^(Cachoeira|Cascata)\s+(d[aeo]s?\s+)?','',c['nome'],flags=re.I)
    for s in [f'"{c["nome"]}" Ouro Preto', f'cachoeira {nm} Ouro Preto']:
        try:
            j=q(dict(action='query',list='search',srsearch=s,srnamespace=6,srlimit=20))
            for x in j['query']['search']: t.add(x['title'])
        except Exception as e: print('srch',e)
    c['fotos']=info(sorted(t)); res.append(c); print(c['nome'],len(t)); time.sleep(0.5)
json.dump(res,open('tmp_reels/commons.json','w'),ensure_ascii=False,indent=0)
