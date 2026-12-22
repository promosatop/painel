"""Ouro Preto e os municípios mineiros com 50 mil habitantes ou mais: salário formal, renda e setor público.

Uso:  python scripts/gerar_comparacao_municipios.py

Lê a API do SIDRA (IBGE) e grava dados/comparacao_municipios.csv:
  tabela 4709   população, Censo 2022
  tabela 10262  moradores ocupados por posição na ocupação, Censo 2022
  tabela 10289  rendimento mediano do trabalho, Censo 2022
  tabela 10295  rendimento domiciliar mediano por pessoa, Censo 2022
  tabela 9528   Cadastro Central de Empresas, 2024: salários, assalariados e pessoal ocupado

Setor público = empregados do setor público + militares e servidores estatutários; exclui empresas estatais.
Salário formal médio = salários do ano / assalariados em 31/12 / 13.
A linha "Minas Gerais" traz só as medidas do Censo.
"""
import concurrent.futures as cf
import csv
import json
import os
import urllib.request

DADOS = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'dados')
POP_MIN = 50000
ANO_CEMPRE = 2024
MG = 'n3/31/n6/in%20n3%2031'
CONSULTAS = {
    'pop': f't/4709/{MG}/v/93/p/2022',
    'pos': f't/10262/{MG}/v/4090/p/2022/c11913/all',
    'trab': f't/10289/{MG}/v/all/p/2022',
    'dom': f't/10295/{MG}/v/all/p/2022',
    'cem': f't/9528/n6/in%20n3%2031/v/707,708,662/p/{ANO_CEMPRE}',
    'aloj': f't/9528/n6/in%20n3%2031/v/707/p/{ANO_CEMPRE}/c12762/117543',
}


def sidra(consulta):
    with urllib.request.urlopen('https://apisidra.ibge.gov.br/values/' + consulta, timeout=90) as r:
        return json.load(r)[1:]


def num(v):
    try:
        return float(v)
    except ValueError:
        return None          # "X", "..", "-": sem valor publicado


def por_municipio(linhas, filtro=lambda r: True):
    return {r['D1C']: num(r['V']) for r in linhas if filtro(r)}


def main():
    with cf.ThreadPoolExecutor(6) as ex:
        t = dict(zip(CONSULTAS, ex.map(sidra, CONSULTAS.values())))
    nomes = {r['D1C']: r['D1N'].replace(' - MG', '').replace(' (MG)', '') for r in t['pop']}
    pop = por_municipio(t['pop'])
    total = por_municipio(t['pos'], lambda r: r['D4N'] == 'Total')
    publico = por_municipio(t['pos'], lambda r: r['D4N'] == 'Empregado no setor público')
    militar = por_municipio(t['pos'], lambda r: r['D4N'].startswith('Militar'))
    trab = por_municipio(t['trab'], lambda r: 'mediano' in r['D2N'])
    dom = por_municipio(t['dom'], lambda r: 'nominal mediano' in r['D2N'])
    cem = {v: por_municipio(t['cem'], lambda r, v=v: r['D2C'] == v) for v in ('707', '708', '662')}
    aloj = por_municipio(t['aloj'])

    saida = []
    for c in sorted(pop, key=lambda c: (c != '31', nomes[c])):
        if c != '31' and pop[c] < POP_MIN:
            continue
        linha = {'cod_ibge': c, 'nome': nomes[c], 'populacao_2022': int(pop[c]),
                 'setor_publico_pct_2022': round(((publico[c] or 0) + (militar[c] or 0)) / total[c] * 100, 2),
                 'renda_trabalho_mediana_2022': trab[c], 'renda_domiciliar_mediana_2022': dom[c]}
        if c != '31':
            linha['salario_formal_medio_2024'] = round(cem['662'][c] * 1000 / cem['708'][c] / 13, 2)
            linha['alojamento_alimentacao_pct_2024'] = None if aloj.get(c) is None else round(aloj[c] / cem['707'][c] * 100, 2)
        saida.append(linha)

    campos = ['cod_ibge', 'nome', 'populacao_2022', 'salario_formal_medio_2024', 'renda_trabalho_mediana_2022',
              'renda_domiciliar_mediana_2022', 'setor_publico_pct_2022', 'alojamento_alimentacao_pct_2024']
    with open(os.path.join(DADOS, 'comparacao_municipios.csv'), 'w', newline='', encoding='utf-8') as f:
        w = csv.DictWriter(f, campos, lineterminator='\n')
        w.writeheader()
        w.writerows(saida)
    print('comparacao_municipios.csv:', len(saida) - 1, 'municípios + Minas Gerais')


if __name__ == '__main__':
    main()
