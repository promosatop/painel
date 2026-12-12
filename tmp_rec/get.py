import json,urllib.request,urllib.parse,os
API='https://commons.wikimedia.org/w/api.php';H={'User-Agent':'PromoSAT-OP/1.0 (liga.em@ufop.edu.br)'}
T={'andorinhas-gruta':'File:Ouro Preto - State of Minas Gerais, Brazil - panoramio (45).jpg','andorinhas-queda':'File:Cachoeira das Andorinhas vista sob outra perpectiva.JPG','pelados':'File:Cachoeira dos Pelados na APA Cachoeira das Andorinhas por Filipo Tardim (01).jpg','prazeres':'File:Prazeres, cachoeira.jpg'}
os.makedirs('tmp_reels',exist_ok=True);out={}
for k,t in T.items():
    j=json.load(urllib.request.urlopen(urllib.request.Request(API+'?'+urllib.parse.urlencode(dict(action='query',titles=t,prop='imageinfo',iiprop='url|extmetadata',iiurlwidth=1100,format='json')),headers=H),timeout=60))
    ii=list(j['query']['pages'].values())[0]['imageinfo'][0];m=ii['extmetadata']
    out[k]={x:m.get(x,{}).get('value','') for x in ['Artist','LicenseShortName','LicenseUrl','ImageDescription','Credit','DateTimeOriginal']};out[k]['page']=ii['descriptionurl']
    open(f'tmp_reels/{k}.jpg','wb').write(urllib.request.urlopen(urllib.request.Request(ii['thumburl'],headers=H),timeout=60).read())
json.dump(out,open('tmp_reels/meta.json','w'),ensure_ascii=False,indent=1);print(json.dumps(out,ensure_ascii=False,indent=1))
