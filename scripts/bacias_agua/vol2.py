import sys; sys.path.insert(0,'/tmp/hs')
from vol import ab, vol
import json
d=json.load(open('/home/user/agua/agua.json'))
op=lambda p:'Saneouro' if 'OURO PRETO SERV' in p['requerente'] else ('Semae' if ('MUNICIPAL' in p['requerente'] or 'AUTONOMO' in p['requerente']) else ('Copasa' if 'COMPANHIA DE SANEAMENTO' in p['requerente'] else 'Outro'))
sup=[p for p in ab if p['modouso'].startswith('I.')]
for c in d['cap']:
    m=[p for p in sup if abs(float(p['latitude'])-c['lat'])<2e-4 and abs(float(p['longitude'])-c['lon'])<2e-4]
    V=sum(vol(p)[0] for p in m); Q=sum(vol(p)[1] for p in m)
    c['vol_mil_m3']=round(V/1000,1); c['q_ls']=round(Q,1); c['operador']=' e '.join(sorted({op(p) for p in m})) or c['operador']
    c['validade']=max(p['datavalid'] for p in m) if m else None
    print(c['curso'],c['perto'],c['q_ls'],c['vol_mil_m3'],c['operador'])
sub=[p for p in ab if p['modouso'].startswith('II.')]
tot=lambda L:(round(sum(vol(p)[0] for p in L)/1e6,2),round(sum(vol(p)[1] for p in L),1))
po=[p for p in sub if 'Poço' in p['captacaoem']]; na=[p for p in sub if 'Surg' in p['captacaoem']]
d['extra']={'pocos':len(po),'nasc':len(na),'sup_mi':tot(sup)[0],'sup_ls':tot(sup)[1],'pocos_mi':tot(po)[0],'pocos_ls':tot(po)[1],'nasc_mi':tot(na)[0],'nasc_ls':tot(na)[1]}
print(d['extra'])
json.dump(d,open('/home/user/agua/agua.json','w'),ensure_ascii=False,separators=(',',':'))
