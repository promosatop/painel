"""Gera os dados do cartão "Quanto se ganha no trabalho formal" (tema Economia e finanças).

Entradas
  1. RAIS (MTE), já agregada: CSV produzido pela consulta scripts/salarios/rais_ouro_preto.sql
     no BigQuery (Base dos Dados). Caminho passado em --rais.
  2. Portal da Transparência (CGU), servidores do Executivo federal (SIAPE), um mês:
     baixado aqui. Usado só para UFOP e IFMG (campus Ouro Preto).

Saídas (sem nomes, CPF ou matrícula; grupos com menos de 10 pessoas são omitidos)
  dados/salarios_rais.csv     mediana, P25, P75 e média por recorte (RAIS)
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
DOCENTES, TAES = 'Docentes', 'Técnicos-administrativos em educação'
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
    a = p.parse_args()
    if a.rais:
        rais(a.rais)
    if a.siape:
        siape(a.siape)
