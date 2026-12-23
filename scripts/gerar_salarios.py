"""Gera os dados do cartão "Quanto se ganha no trabalho formal" (tema Economia e finanças).

Entradas
  1. RAIS (MTE), já agregada: CSV produzido pela consulta scripts/salarios/rais_ouro_preto.sql
     no BigQuery (Base dos Dados). Caminho passado em --rais.
  2. Portal da Transparência (CGU), servidores do Executivo federal (SIAPE), um mês:
     baixado aqui. Usado só para UFOP e IFMG (campus Ouro Preto).

Saídas (sem nomes, CPF ou matrícula; grupos com menos de 10 pessoas são omitidos)
  dados/salarios_rais.csv     mediana, P25, P75 e média por recorte (RAIS, remuneração média mensal no ano)
  dados/salarios_altos.csv    percentis 90, 95 e 99 e vínculos de R$ 10 mil ou mais por grupo (RAIS,
                              consulta scripts/salarios/rais_altos_ouro_preto.sql, em --altos)
  dados/salarios_judiciario.csv juízes de primeiro grau do TJMG em todo o estado (DadosJusBr, em --tjmg)
  dados/salarios_federais.csv P10, P25, mediana, P75, P90 e média por carreira (docentes e
                              técnicos-administrativos) e por cargo (UFOP e IFMG)

Os arquivos individuais da CGU são lidos em memória e apagados ao final; nada com
identificação pessoal é gravado no repositório.

Uso: python scripts/gerar_salarios.py --rais rais_salarios_agregado.csv --siape 202610
"""
import argparse, io, os, shutil, tempfile, urllib.request, zipfile
import pandas as pd

AQUI = os.path.dirname(os.path.abspath(__file__))
DADOS = os.path.join(AQUI, '..', 'dados')
N_MIN = 10
ANO_ALTOS = 2025  # o mesmo ano do filtro em rais_altos_ouro_preto.sql
DOCENTES, TAES = 'Docentes', 'Técnicos-administrativos em educação'
TJMG_URL = 'https://dadosjusbr-public.s3.amazonaws.com/tjmg/datapackage/tjmg-{}.zip'
SIAPE_URL = 'https://dadosabertos-download.cgu.gov.br/PortalDaTransparencia/saida/servidores/{}_Servidores_SIAPE.zip'


def rais(caminho):
    t = pd.read_csv(caminho, dtype={'subcategoria': str})
    t['subcategoria'] = t['subcategoria'].fillna('')
    t = t[t.n >= N_MIN]
    # Recortes calculados pela consulta mas não publicados (decisão de 21/12/2026)
    t = t[~t.recorte.isin(['grupo_ocupacao', 'professores_40h'])]
    t = t.sort_values(['recorte', 'municipio', 'ano', 'categoria', 'subcategoria'])
    t.to_csv(os.path.join(DADOS, 'salarios_rais.csv'), index=False)
    print('salarios_rais.csv:', len(t), 'linhas; anos', t.ano.min(), '-', t.ano.max())


def altos(caminho):
    t = pd.read_csv(caminho)
    t = t[t.medida.eq('media_ano') & t.recorte.isin(['total', 'grupo'])]
    # A consulta já omite as contagens pequenas; aqui só se confere antes de gravar
    if (t[['n', 'de_10_mil_ou_mais']].min() < 20).any():
        raise SystemExit('Há contagem abaixo de 20 vínculos: não publicar.')
    t.insert(1, 'ano', ANO_ALTOS)
    t = t[['recorte', 'ano', 'categoria', 'n', 'mediana', 'p90', 'p95', 'p99', 'de_10_mil_ou_mais']]
    t['de_10_mil_ou_mais'] = t.de_10_mil_ou_mais.astype('Int64')
    t.to_csv(os.path.join(DADOS, 'salarios_altos.csv'), index=False)
    print('salarios_altos.csv:', len(t), 'linhas')


def tjmg(ano):
    """Juízes de primeiro grau do TJMG, todo o estado, média mensal de cada juiz no ano.
    DadosJusBr (Transparência Brasil, CC BY 4.0), a partir do Painel de Remuneração do CNJ.
    O pacote é lido só em memória; o nome serve apenas para juntar os meses de cada juiz."""
    with urllib.request.urlopen(TJMG_URL.format(ano), timeout=120) as r:
        z = zipfile.ZipFile(io.BytesIO(r.read()))
    c = pd.read_csv(z.open('contracheque.csv'), sep=';', dtype=str,
                    usecols=['id_contracheque', 'mes', 'nome', 'funcao', 'salario', 'beneficios'])
    i = pd.read_csv(z.open('remuneracao.csv'), sep=';', dtype=str,
                    usecols=['id_contracheque', 'mes', 'valor', 'desambiguacao_micro'])
    # 13.º fora, como na RAIS e no Portal da Transparência
    i = i[i.desambiguacao_micro.eq('grat-natalina')]
    d13 = pd.to_numeric(i.valor.str.replace(',', '.')).groupby([i.id_contracheque, i.mes]).sum().rename('d13')
    c = c[c.funcao.str.startswith('JUIZ')].join(d13, on=['id_contracheque', 'mes'])
    if not c.d13.gt(0).any():
        raise SystemExit('13.º não encontrado no pacote do DadosJusBr: conferir os nomes das rubricas.')
    c['base'] = pd.to_numeric(c.salario.str.replace(',', '.'))
    c['total'] = c.base + pd.to_numeric(c.beneficios.str.replace(',', '.')) - c.d13.fillna(0)
    m = c.groupby('nome')[['base', 'total']].mean()
    L = []
    for k, rot in [('base', 'Salário-base'), ('total', 'Total bruto, com indenizações e outras verbas')]:
        s = m[k]
        L.append({'ano': ano, 'orgao': 'TJMG (todo o estado)', 'grupo': 'Juízes de primeiro grau', 'medida': rot,
                  'n': len(s), 'media': s.mean(), **{q: s.quantile(v) for q, v in
                  [('p10', .10), ('p25', .25), ('mediana', .50), ('p75', .75), ('p90', .90)]}})
    pd.DataFrame(L).round(2).to_csv(os.path.join(DADOS, 'salarios_judiciario.csv'), index=False)
    print('salarios_judiciario.csv:', len(m), 'juízes;', c.mes.nunique(), 'meses de', ano, '; 13.º em', int(c.d13.gt(0).sum()), 'contracheques')
    return c.mes.nunique()


def num(s):
    return pd.to_numeric(s.str.replace('.', '', regex=False).str.replace(',', '.'), errors='coerce')


def siape(ym):
    tmp = tempfile.mkdtemp()
    try:
        z = os.path.join(tmp, 's.zip')
        urllib.request.urlretrieve(SIAPE_URL.format(ym), z)
        with zipfile.ZipFile(z) as f:
            f.extract(f'{ym}_Cadastro.csv', tmp)
            f.extract(f'{ym}_Remuneracao.csv', tmp)
        c = pd.read_csv(os.path.join(tmp, f'{ym}_Cadastro.csv'), sep=';', encoding='latin1', dtype=str,
                        usecols=['Id_SERVIDOR_PORTAL', 'DESCRICAO_CARGO', 'UORG_LOTACAO', 'ORG_LOTACAO',
                                 'TIPO_VINCULO', 'SITUACAO_VINCULO'])
        ufop = c.ORG_LOTACAO.eq('Fundação Universidade Federal de Ouro Preto')
        ifmg = c.ORG_LOTACAO.eq('Instituto Federal de Minas Gerais') & c.UORG_LOTACAO.eq('CAMPUS OURO PRETO')
        c = c[(ufop | ifmg) & c.TIPO_VINCULO.eq('Cargo') & c.SITUACAO_VINCULO.eq('ATIVO PERMANENTE')].copy()
        c['orgao'] = c.ORG_LOTACAO.map({'Fundação Universidade Federal de Ouro Preto': 'UFOP (todos os campi)',
                                        'Instituto Federal de Minas Gerais': 'IFMG, campus Ouro Preto'})
        r = pd.read_csv(os.path.join(tmp, f'{ym}_Remuneracao.csv'), sep=';', encoding='latin1', dtype=str,
                        usecols=lambda x: x in ('ANO', 'MES', 'Id_SERVIDOR_PORTAL') or '(R$)' in x)
        r = r[r.Id_SERVIDOR_PORTAL.isin(c.Id_SERVIDOR_PORTAL)].copy()
        for k in r.columns[3:]:
            r[k] = num(r[k]).fillna(0)
        # Remuneração básica bruta (vencimento e gratificações permanentes), já com o abate-teto;
        # sem 13º, férias, eventuais e verbas indenizatórias (estas à parte).
        r['bruta'] = r['REMUNERAÇÃO BÁSICA BRUTA (R$)'] + r['ABATE-TETO (R$)']
        r['indeniz'] = r['TOTAL DE VERBAS INDENIZATÓRIAS (R$)(*)']
        m = c.merge(r[['Id_SERVIDOR_PORTAL', 'ANO', 'MES', 'bruta', 'indeniz']], on='Id_SERVIDOR_PORTAL')
        m = m[m.bruta > 0]
        ref = f'{m.ANO.iloc[0]}-{m.MES.iloc[0]}'

        def ag(g):
            return pd.Series({'n': len(g), 'media': g.bruta.mean(), 'p10': g.bruta.quantile(.10),
                              'p25': g.bruta.quantile(.25), 'mediana': g.bruta.median(),
                              'p75': g.bruta.quantile(.75), 'p90': g.bruta.quantile(.90),
                              'mediana_indenizatorias': g.indeniz.median()}).round(2)
        a = m.groupby('orgao')[['bruta', 'indeniz']].apply(ag).reset_index().assign(cargo='Todos os cargos')
        b = m.groupby(['orgao', 'DESCRICAO_CARGO'])[['bruta', 'indeniz']].apply(ag).reset_index() \
             .rename(columns={'DESCRICAO_CARGO': 'cargo'})
        # Carreira: cargos de professor (magistério superior e EBTT) e todos os demais cargos efetivos (TAE)
        m['cargo'] = m.DESCRICAO_CARGO.str.startswith('PROFESSOR').map({True: DOCENTES, False: TAES})
        print(m[m.cargo.eq(TAES)].groupby('orgao').DESCRICAO_CARGO.unique().map(sorted).to_dict())
        d = m.groupby(['orgao', 'cargo'])[['bruta', 'indeniz']].apply(ag).reset_index()
        t = pd.concat([a, d, b])
        t = t[t.n >= N_MIN].copy()
        t['n'] = t.n.astype(int)
        t.insert(0, 'referencia', ref)
        t = t.sort_values(['orgao', 'n'], ascending=[True, False], kind='stable')
        t[['referencia', 'orgao', 'cargo', 'n', 'media', 'p10', 'p25', 'mediana', 'p75', 'p90', 'mediana_indenizatorias']] \
            .to_csv(os.path.join(DADOS, 'salarios_federais.csv'), index=False)
        print('salarios_federais.csv:', len(t), 'linhas; referência', ref)
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('--rais')
    p.add_argument('--siape', help='mês AAAAMM do arquivo de servidores da CGU')
    p.add_argument('--altos', help='CSV da consulta rais_altos_ouro_preto.sql')
    p.add_argument('--tjmg', help='ano dos contracheques do TJMG no DadosJusBr')
    a = p.parse_args()
    if a.tjmg:
        tjmg(a.tjmg)
    if a.altos:
        altos(a.altos)
    if a.rais:
        rais(a.rais)
    if a.siape:
        siape(a.siape)
