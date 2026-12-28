"""Gera dados/condicoes_bem_estar.csv: condições de bem-estar nas seis áreas de ponderação de Ouro Preto,
no município e no Brasil, com os indicadores do IBEU (Observatório das Metrópoles) que o Censo 2022 permite refazer.

Uso: python3 -I scripts/gerar_bem_estar.py PASTA      (requer pandas e openpyxl; só roda à mão, a cada Censo)
PASTA tem os arquivos do Censo 2022 já descompactados, baixados de ftp.ibge.gov.br/Censos/Censo_Demografico_2022:
  Composição das Áreas de Ponderação.xlsx (como composicao.xlsx), tabelas da amostra Tab1_6, Tab1_7 e Tab10_2 (.xlsx),
  agregados por setor: basico, caracteristicas_domicilio1, caracteristicas_domicilio3 e entorno_moradores (.csv).
Sem nota final nem ordenação: a arborização sozinha mudaria a ordem das áreas.
Valores ocultados por sigilo (X) contam como zero no numerador; o setor sem total de moradores fica fora.
"""
import csv, sys
from pathlib import Path
import pandas as pd

P = Path(sys.argv[1]); SAIDA = Path(__file__).resolve().parent.parent / "dados" / "condicoes_bem_estar.csv"
OP = "3146107"
AREAS = {OP + "001": "distritos_norte", OP + "002": "cachoeira_do_campo", OP + "003": "distritos_sul_e_expansao",
         OP + "004": "ufop", OP + "005": "centro", OP + "006": "oeste"}

def setores(padrao, cols):
    arq = next(P.glob(padrao)); h = pd.read_csv(arq, sep=";", nrows=0, encoding="latin1").columns
    chave = next(c for c in h if c.upper() in ("CD_SETOR", "SETOR"))
    d = pd.read_csv(arq, sep=";", usecols=[chave] + cols, dtype=str, encoding="latin1").rename(columns={chave: "setor"})
    d[cols] = d[cols].apply(pd.to_numeric, errors="coerce"); return d

comp = pd.read_excel(P / "composicao.xlsx", dtype=str); comp.columns = ["setor", "mun", "area", "nome"]
s = comp.merge(setores("*setores*domicilio1*.csv", ["V00005"]), how="left") \
        .merge(setores("*setores*domicilio3*.csv", ["V00508", "V00580", "V00581", "V00612", "V00613"]), how="left") \
        .merge(setores("*setores*entorno_moradores*.csv", ["V05206", "V05209", "V05212", "V05221", "V05222", "V05227", "V05231", "V05232", "V05233"]), how="left")

def amostra(tab, colunas):
    d = pd.read_excel(P / f"{tab}.xlsx", header=2).replace("-", 0); cod = pd.to_numeric(d["Área de ponderação"], errors="coerce")
    d = d[cod.notna()].assign(area=cod.dropna().astype("int64").astype(str))
    return pd.DataFrame({"area": d.area, "num": d[colunas].astype(float).sum(axis=1), "den": d["Total"].astype(float)})

mob = amostra("Tab10_2", ["Ate 5 Minutos", "De 6 a 15 minutos", "De 16 a 30 minutos", "De 31 a 60 minutos"])
par = amostra("Tab1_6", ["Alvenaria ou taipa com revestimento", "Madeira para construção"])
dor = amostra("Tab1_7", ["1 Morador", "Mais de 1 morador até 2 moradores"])

def valores(filtro):
    u = s[filtro(s.area)]; m = u[u.V00005.notna()].sum(numeric_only=True); e = u.sum(numeric_only=True); E = e.V05221 + e.V05222
    a = lambda d: (lambda x: x.num.sum() / x.den.sum())(d[filtro(d.area)])
    return [a(mob), a(dor), a(par), m.V00508 / m.V00005, (m.V00580 + m.V00581) / m.V00005, (m.V00612 + m.V00613) / m.V00005,
            e.V05212 / E, e.V05206 / E, e.V05209 / E, e.V05221 / E, e.V05227 / E, (e.V05231 + e.V05232 + e.V05233) / E, E / m.V00005]

LINHAS = [("Mobilidade", "Até 1 hora de casa ao trabalho", "amostra"), ("Moradia", "Até 2 moradores por dormitório", "amostra"),
          ("Moradia", "Paredes com revestimento ou de madeira própria para construção", "amostra"),
          ("Serviços", "Água por rede geral", "universo"), ("Serviços", "Esgoto em rede", "universo"), ("Serviços", "Lixo coletado", "universo"),
          ("Rua", "Iluminação pública", "entorno"), ("Rua", "Via pavimentada", "entorno"), ("Rua", "Bueiro", "entorno"),
          ("Rua", "Calçada", "entorno"), ("Rua", "Rampa para cadeirante", "entorno"), ("Ambiente", "Árvore na via", "entorno"),
          ("Cobertura", "Moradores em ruas pesquisadas", "entorno")]
cols = {nome: valores(lambda x, c=c: x == c) for c, nome in AREAS.items()}
cols["ouro_preto"] = valores(lambda x: x.str.startswith(OP)); cols["brasil"] = valores(lambda x: x.notna())
with open(SAIDA, "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f, lineterminator="\n"); w.writerow(["dimensao", "indicador", "origem", *cols])
    for i, l in enumerate(LINHAS): w.writerow([*l, *(f"{100 * v[i]:.1f}" for v in cols.values())])
