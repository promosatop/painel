import json,urllib.request,urllib.parse,os,re,time
API='https://commons.wikimedia.org/w/api.php';H={'User-Agent':'PromoSAT-OP/1.0 (liga.em@ufop.edu.br)'}
def q(p):
    p.update(format='json');return json.load(urllib.request.urlopen(urllib.request.Request(API+'?'+urllib.parse.urlencode(p),headers=H),timeout=60))
T=set()
cats=['Category:Quality images of Ouro Preto','Category:Featured pictures of Minas Gerais','Category:Quality images of Minas Gerais','Category:Views of Ouro Preto','Category:Panoramics of Ouro Preto','Category:Historic Centre of Ouro Preto','Category:Streets in Ouro Preto','Category:Ouro Preto at night','Category:Aerial photographs of Ouro Preto','Category:Igreja de São Francisco de Assis (Ouro Preto)','Category:Pico do Itacolomi','Category:Images from Wiki Loves Monuments 2019 in Brazil - Ouro Preto']
for c in cats:
    try:
        j=q(dict(action='query',list='categorymembers',cmtitle=c,cmlimit=200,cmtype='file'))
        m=j['query']['categorymembers']; print(c,len(m))
        for x in m: T.add(x['title'])
    except Exception as e: print(c,e)
for s in ['Ouro Preto panorama','Ouro Preto vista','Ouro Preto telhados','Ouro Preto ladeira','Ouro Preto pôr do sol','Ouro Preto neblina','Ouro Preto rua']:
    j=q(dict(action='query',list='search',srsearch=s,srnamespace=6,srlimit=40))
    for x in j['query']['search']: T.add(x['title'])
T=sorted(t for t in T if re.search(r'\.(jpe?g)$',t,re.I))
print('total',len(T))
os.makedirs('tmp_reels/f',exist_ok=True);meta={}
for i in range(0,len(T),40):
    j=q(dict(action='query',titles='|'.join(T[i:i+40]),prop='imageinfo',iiprop='url|extmetadata|size',iiurlwidth=360))
    for pg in j['query']['pages'].values():
        ii=(pg.get('imageinfo') or [{}])[0];m=ii.get('extmetadata',{})
        if not ii or (ii.get('width') or 0)<2000: continue
        lic=re.sub('<[^>]+>','',m.get('LicenseShortName',{}).get('value',''))
        if not re.search(r'CC BY|CC0|Public domain',lic,re.I): continue
        n=len(meta); fn='tmp_reels/f/%03d.jpg'%n
        try: open(fn,'wb').write(urllib.request.urlopen(urllib.request.Request(ii['thumburl'],headers=H),timeout=60).read())
        except Exception as e: continue
        meta[pg['title']]=dict(n=n,lic=lic,autor=re.sub('<[^>]+>','',m.get('Artist',{}).get('value',''))[:120],w=ii['width'],h=ii['height'],page=ii['descriptionurl'])
        time.sleep(0.1)
json.dump(meta,open('tmp_reels/fmeta.json','w'),ensure_ascii=False,indent=0);print('ok',len(meta))
