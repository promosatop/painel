import urllib.request,re,base64,gzip,json
h=urllib.request.urlopen(urllib.request.Request('https://idsc.cidadessustentaveis.org.br/',headers={'User-Agent':'Mozilla/5.0 PromoSAT-OP'}),timeout=120).read().decode('utf-8')
m=re.search(r'PAYLOAD_B64 = "([^"]+)"',h)
d=json.loads(gzip.decompress(base64.b64decode(m.group(1))))
b=d['base'];print('base keys',list(b.keys()));print('ind0',json.dumps(b['ind'][0],ensure_ascii=False)[:900]);print('meta',b['meta'],'edicoes',b['edicoes'])
print('ind18',b['ind18']);print('ods18',str(b['ods18'])[:300])
cid=b['cid'];idx={c[0]:i for i,c in enumerate(cid)}
for code in [3146107,3140001,3131901,3118007,3145901,3144805,3131703]:
    i=idx[code];c=cid[i];print('\n##',c[:7],c[8:])
    for k in ['ser','hist','serOds','pan']: print(k,d[k][i][:400])
    if code==3146107:
        print('val',d['val'][i][:1500]);print('norm',d['norm'][i][:800])
# js that decodes: find usage of cid fields
js=h[m.end():m.end()+400000]
for kw in ['cid[','.cid','ser.','serOds','hist','pan']:
    for mm in list(re.finditer(re.escape(kw),js))[:2]: print('JS',kw,js[max(0,mm.start()-200):mm.start()+300].replace('\n',' '))
