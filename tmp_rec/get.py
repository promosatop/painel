import json,urllib.request,urllib.parse,os,time
API='https://commons.wikimedia.org/w/api.php';H={'User-Agent':'PromoSAT-OP/1.0 (liga.em@ufop.edu.br)'}
S=json.load(open('tmp_rec/sel.json'));os.makedirs('tmp_reels/hi',exist_ok=True)
S['diorama']='File:Interprograma Diorama – Engenheiro Corrêa.webm'
for n,t in S.items():
    j=json.load(urllib.request.urlopen(urllib.request.Request(API+'?'+urllib.parse.urlencode(dict(action='query',titles=t,prop='imageinfo',iiprop='url',iiurlwidth=2000,format='json')),headers=H),timeout=60))
    ii=list(j['query']['pages'].values())[0]['imageinfo'][0]
    u=ii['url'] if n=='diorama' else ii['thumburl']
    ext='webm' if n=='diorama' else 'jpg'
    open(f'tmp_reels/hi/{n}.{ext}','wb').write(urllib.request.urlopen(urllib.request.Request(u,headers=H),timeout=300).read()); time.sleep(0.3)
print('ok')
