import urllib.request,re,base64,gzip,json
h=urllib.request.urlopen(urllib.request.Request('https://idsc.cidadessustentaveis.org.br/',headers={'User-Agent':'Mozilla/5.0 PromoSAT-OP'}),timeout=120).read().decode('utf-8')
m=re.search(r'PAYLOAD_B64 = "([^"]+)"',h)
d=json.loads(gzip.decompress(base64.b64decode(m.group(1))))
def desc(o,dep=0):
    if dep>3: return type(o).__name__
    if isinstance(o,list): return f'[{len(o)}] '+(desc(o[0],dep+1) if o else '')
    if isinstance(o,dict): return '{'+', '.join(f'{k}:{desc(v,dep+1)}' for k,v in list(o.items())[:12])+(f' ...({len(o)})' if len(o)>12 else '')+'}'
    return type(o).__name__+'='+str(o)[:40]
for k,v in d.items(): print('==',k,desc(v)[:1500])
s=json.dumps(d,ensure_ascii=False)
for code in ['3146107','314610','Ouro Preto']:
    i=s.find(code);print(code,i,s[max(0,i-300):i+600] if i>0 else '')
