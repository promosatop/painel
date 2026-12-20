"""Gera dados/agua_3d.json: pontos de água e saneamento para a vista 3D (Mapa › 3D).
Fontes: IDE-OP (Prefeitura de Ouro Preto), camadas da Saneouro (2023) e captações (2024), via WFS;
estações do IQA do IGAM a partir de dados/bacias_agua.json. Rodar na raiz do repositório."""
import json, re, urllib.request, urllib.parse
W='https://webgis.ouropreto.mg.gov.br/geoserver/wfs'
def wfs(t):
    q=urllib.parse.urlencode(dict(service='WFS',version='2.0.0',request='GetFeature',typeNames=t,outputFormat='application/json',srsName='EPSG:4326'))
    return json.load(urllib.request.urlopen(W+'?'+q,timeout=120))['features']
def vaz(v):
    v=(v or '').strip()
    return f'vazão outorgada de {v} L/s' if re.fullmatch(r'[\d.,]+',v) else ''
def pt(f): g=f.get('geometry'); return [round(g['coordinates'][0],5),round(g['coordinates'][1],5)] if g else None
C={k:[] for k in ('cap','sub','eta','res','ete','iqa')}; vistos=set()
def add(k,p,nome,det):
    if not p or (k,nome,tuple(p)) in vistos: return
    vistos.add((k,nome,tuple(p))); C[k].append([p[0],p[1],nome,det])
for f in wfs('pmop:ide_asgr_op_sistema_abast_saneouro_2023_pto'):
    a=f['properties']; ly=a.get('layer') or ''; p=pt(f)
    if ly.startswith('saa_'):
        n=(a.get('Unidades_') or '').strip(); s=a.get('SAA') or ''
        det='; '.join(x for x in ['Sistema '+s if s else '',vaz(a.get('Vaz_o_Out')),'poço tamponado' if a.get('Vaz_o_Out')=='TAMPONADO' else ''] if x)
        if n.startswith('Captação Superficial'): add('cap',p,n.replace('Captação Superficial - ','Captação '),det)
        elif n.startswith('Estação de Tratamento de Água'): add('eta',p,n.replace('Estação de Tratamento de Água - ',''),det)
        elif n.startswith(('Poço','Surgência')): add('sub',p,n,det)
    elif ly=='poco_novo_saneouro_reprojetado':
        add('sub',p,a.get('Unidades') or 'Poço',a.get('Status') or '')
    elif ly=='reservatorio_reprojetado':
        v=(a.get('Volume_re') or '').strip()
        add('res',p,a.get('Reservat_') or 'Reservatório','; '.join(x for x in [a.get('Sistema') or '', f'{v} m³' if v else ''] if x))
for f in wfs('pmop:ide_asgr_op_ete_sb_saneouro_2023_pto'):
    a=f['properties']; add('ete',pt(f),a.get('Unidades_') or 'ETE','Situação: '+(a.get('Status') or '').lower())
B=json.load(open('dados/bacias_agua.json'))
for x in B['iqa']:
    c=x['p']['coordinates']; add('iqa',[c[0],c[1]],f"Estação {x['estacao']} · {x['curso']}",f"IQA {x['iqa']:.1f} ({x['classe']}) em {x['ano']}")
L=[['cap','Captações em rios e córregos','#1f6fb2'],['sub','Poços e surgências (captação subterrânea)','#6a3d9a'],['eta','Estações de tratamento de água (ETA)','#0e8a6f'],
   ['res','Reservatórios de água tratada','#7f8fa6'],['ete','Estações de tratamento de esgoto (ETE)','#b2182b'],['iqa','Estações de qualidade da água (IQA, IGAM)','#e0a21b']]
out=dict(gerado='2026-12-20',fontes='IDE-OP (Prefeitura de Ouro Preto): sistemas de abastecimento da Saneouro (2023) e ETE (2023); IGAM: estações do IQA (2024)',
 camadas=[dict(id=k,nome=n,cor=c,itens=C[k]) for k,n,c in L])
json.dump(out,open('dados/agua_3d.json','w'),ensure_ascii=False,separators=(',',':'))
print({k:len(v) for k,v in C.items()})
