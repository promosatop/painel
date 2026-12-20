import json,collections
F=json.load(open('/tmp/hid/ide_2103_mg_outorgas_uso_recursos_hidricos_pto.json'))['features']
ab=[f['properties'] for f in F if 'Abastecimento P' in str(f['properties']['finalidade']) and f['properties']['muninterve']=='Ouro Preto']
def num(x):
    if x is None or x=='': return 0.0
    x=str(x)
    if ':' in x: h,m=x.split(':')[:2]; return float(h)+float(m)/60
    return float(x.replace(',','.'))
def vol(p):
    u=p['unidvazao']; f=3600 if u=='m³/s' else (1 if u=='m³/h' else None)
    if f is None: return None,None
    V=0;Q=0
    for m in range(1,13):
        q=num(p.get(f'vazao_{m}'));h=num(p.get(f'horadia_{m}'));d=num(p.get(f'diames_{m}'))
        V+=q*f*h*d;Q=max(Q,q*f/3.6)
    return V,Q
if __name__=='__main__':
    for p in ab:
        V,Q=vol(p);print(p['modouso'][:12],'|',p['captacaoem'][:14],'|',round(float(p['latitude']),4),round(float(p['longitude']),4),'|',p['unidvazao'],'| V',None if V is None else round(V),'| Qmax L/s',None if Q is None else round(Q,1))
