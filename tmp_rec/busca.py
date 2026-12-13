import json,urllib.request,urllib.parse,re
API='https://commons.wikimedia.org/w/api.php';H={'User-Agent':'PromoSAT-OP/1.0 (liga.em@ufop.edu.br)'}
def q(p):
    p.update(format='json');return json.load(urllib.request.urlopen(urllib.request.Request(API+'?'+urllib.parse.urlencode(p),headers=H),timeout=60))
T=set()
for s in ['TV UFOP','Interprograma Diorama','TV UFOP Ouro Preto','Diorama TV UFOP distrito']:
    j=q(dict(action='query',list='search',srsearch=s+' filetype:video',srnamespace=6,srlimit=100))
    for x in j['query']['search']: T.add(x['title'])
for c in ['Category:Videos by TV UFOP','Category:TV UFOP','Category:Videos of Ouro Preto']:
    try:
        j=q(dict(action='query',list='categorymembers',cmtitle=c,cmlimit=200,cmtype='file'))
        for x in j['query']['categorymembers']: T.add(x['title'])
    except Exception as e: print(c,e)
T=sorted(T);out=[]
for i in range(0,len(T),40):
    j=q(dict(action='query',titles='|'.join(T[i:i+40]),prop='imageinfo',iiprop='url|extmetadata|size',iiurlwidth=320))
    for pg in j['query']['pages'].values():
        ii=(pg.get('imageinfo') or [{}])[0];m=ii.get('extmetadata',{})
        if not ii: continue
        out.append(dict(t=pg['title'],lic=re.sub('<[^>]+>','',m.get('LicenseShortName',{}).get('value','')),autor=re.sub('<[^>]+>','',m.get('Artist',{}).get('value',''))[:60],dur=ii.get('duration'),w=ii.get('width'),h=ii.get('height'),url=ii.get('url'),desc=re.sub('<[^>]+>','',m.get('ImageDescription',{}).get('value',''))[:300]))
for o in out: print(o['t'][5:90],'|',o['lic'],'|',o['autor'][:20],'|',o['dur'],'|',o['w'],'x',o['h'],'|',o['desc'][:200].replace('\n',' '))
