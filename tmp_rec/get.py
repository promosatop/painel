import json,urllib.request,urllib.parse,os
API='https://commons.wikimedia.org/w/api.php';H={'User-Agent':'PromoSAT-OP/1.0 (liga.em@ufop.edu.br)'}
t='File:Ouro Preto - State of Minas Gerais, Brazil - panoramio (6).jpg'
os.makedirs('tmp_reels',exist_ok=True)
j=json.load(urllib.request.urlopen(urllib.request.Request(API+'?'+urllib.parse.urlencode(dict(action='query',titles=t,prop='imageinfo',iiprop='url|extmetadata',iiurlwidth=1100,format='json')),headers=H),timeout=60))
ii=list(j['query']['pages'].values())[0]['imageinfo'][0];m=ii['extmetadata']
print('META',m.get('LicenseShortName',{}).get('value'),ii['descriptionurl'])
open('tmp_reels/castelinho.jpg','wb').write(urllib.request.urlopen(urllib.request.Request(ii['thumburl'],headers=H),timeout=60).read())
