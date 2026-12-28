"""Território do município de Ouro Preto desde 1872 e população que vive hoje nas mesmas terras.

Uso:  pip install shapely pyproj pyshp && python scripts/gerar_territorio.py

Reconstitui o município somando os distritos que o Censo de 1920 conta em Ouro Preto (dados/distritos_1920.csv), desenhados
com os limites distritais de 2022. Grava:
  dados/territorio_distritos.csv    cada distrito atual que ocupa essas terras: área, moradores em 2022 e ano em que saiu
  dados/territorio_historico.csv    área do município em cada ano, pela soma dos distritos e pela malha antiga do IBGE
  dados/territorio_populacao.csv    moradores, de 1970 a 2022, dos municípios atuais que ocupam as terras de 1900
  dados/territorio_historico.json   contorno de cada parte, em quilômetros, para o desenho do painel

É uma aproximação: os limites dos distritos podem ter mudado desde 1920. A malha antiga do IBGE fica no arquivo como
conferência. Ela foi montada juntando municípios de 1991, não registra trocas de distritos entre vizinhos e, por isso, deixa
de fora Congonhas do Campo, Lobo Leite, Aranha e São José do Paraopeba, embora o Censo de 1920 os conte em Ouro Preto.
"""
import concurrent.futures as cf
import csv
import io
import json
import tempfile
import time
import urllib.request
import zipfile
from pathlib import Path

import pyproj
import shapefile
import shapely

DADOS = Path(__file__).resolve().parent.parent / "dados"
IBGE = ("https://geoftp.ibge.gov.br/organizacao_do_territorio/estrutura_territorial/evolucao_da_divisao_territorial_do_brasil/"
        "evolucao_da_divisao_territorial_do_brasil_1872_2010/municipios_1872_1991/divisao_territorial_1872_1991/")
ANOS = [1872, 1900, 1911, 1920, 1933, 1940, 1950, 1960, 1970, 1980, 1991]
OURO_PRETO = 3146107
PARTES = {OURO_PRETO: "Ouro Preto", 3131901: "Itabirito", 3142304: "Moeda", 3145901: "Ouro Branco", 3118007: "Congonhas"}   # população por município
CENSO = "https://geoftp.ibge.gov.br/organizacao_do_territorio/malhas_territoriais/malhas_de_setores_censitarios__divisoes_intramunicipais/censo_2022/distritos/shp/UF/MG_distritos_CD2022.zip"
AGREGADOS = "https://ftp.ibge.gov.br/Censos/Censo_Demografico_2022/Agregados_por_Setores_Censitarios/Agregados_por_Distrito_csv/Agregados_por_distritos_basico_BR_20260520.zip"
# partes que saem juntas no desenho: chave: (nome, município atual, distritos atuais, ano em que deixou Ouro Preto).
# Coco foi criado depois, em terras de Moeda. Alto Maranhão, hoje em Congonhas, veio de Conselheiro Lafaiete.
SAIU = {"ita": ("Itabirito", "Itabirito", ["Itabirito", "Bação"], 1923), "moe": ("Moeda", "Moeda", ["Moeda", "Coco"], 1923),
        "bru": ("Brumadinho", "Brumadinho", ["Aranha", "São José do Paraopeba"], 1923), "con": ("Congonhas", "Congonhas", ["Congonhas"], 1923),
        "acu": ("Acuruí", "Itabirito", ["Acuruí"], 1938), "sgm": ("São Gonçalo do Monte", "Itabirito", ["São Gonçalo do Monte"], 1938),
        "lob": ("Lobo Leite", "Congonhas", ["Lobo Leite"], 1938), "ob": ("Ouro Branco", "Ouro Branco", ["Ouro Branco"], 1953)}
PLANA = "+proj=laea +lat_0=-20.4 +lon_0=-43.7 +ellps=GRS80 +units=km"


def baixar(url):
    for tentativa in range(4):   # o servidor do IBGE às vezes derruba a conexão
        try:
            with urllib.request.urlopen(url, timeout=60) as r:
                return r.read()
        except OSError:
            if tentativa == 3:
                raise
            time.sleep(2)


def malha(ano, codigos):
    """Polígonos dos municípios pedidos, em km, numa projeção de área igual centrada em Ouro Preto."""
    nome = f"05{'-' if ano == 1920 else '_'}malha_municipal_{ano}.zip"
    with tempfile.TemporaryDirectory() as d:
        zipfile.ZipFile(io.BytesIO(baixar(f"{IBGE}{ano}/{nome}"))).extractall(d)
        shp = next(Path(d).rglob("*.shp"))
        para = pyproj.Transformer.from_crs(pyproj.CRS.from_wkt(shp.with_suffix(".prj").read_text()), PLANA, always_xy=True)
        with shapefile.Reader(str(shp), encoding="latin1") as leitor:   # o código é sempre o primeiro campo
            return {int(s.record[0]): shapely.make_valid(shapely.transform(shapely.geometry.shape(s.shape.__geo_interface__), para.transform, interleaved=False))
                    for s in leitor.iterShapeRecords() if s.shape.points and int(s.record[0] or 0) in codigos}


def distritos():
    """(município, distrito) -> (polígono em km, moradores em 2022), nos municípios que hoje ocupam as terras de 1920."""
    nomes = {"Ouro Preto"} | {m for _, m, _, _ in SAIU.values()}
    with zipfile.ZipFile(io.BytesIO(baixar(AGREGADOS))) as z, z.open(z.namelist()[0]) as f:
        pop = {r["CD_DIST"]: int(r["v0001"]) for r in csv.DictReader(io.TextIOWrapper(f, encoding="latin1"), delimiter=";") if r["CD_UF"] == "31"}
    with tempfile.TemporaryDirectory() as d:
        zipfile.ZipFile(io.BytesIO(baixar(CENSO))).extractall(d)
        shp = next(Path(d).rglob("*.shp"))
        para = pyproj.Transformer.from_crs(4674, PLANA, always_xy=True)
        with shapefile.Reader(str(shp), encoding="utf-8") as leitor:
            return {(s.record["NM_MUN"], s.record["NM_DIST"]): (shapely.make_valid(shapely.transform(shapely.geometry.shape(s.shape.__geo_interface__), para.transform, interleaved=False)), pop[s.record["CD_DIST"]])
                    for s in leitor.iterShapeRecords() if s.record["NM_MUN"] in nomes}


def sidra(tabela, periodos, classes=""):
    locais = ",".join(map(str, PARTES))
    dados = json.loads(baixar(f"https://servicodados.ibge.gov.br/api/v3/agregados/{tabela}/periodos/{periodos}/variaveis/93?localidades=N6[{locais}]{classes}"))
    return {(int(s["localidade"]["id"]), int(a)): int(v) for s in dados[0]["resultados"][0]["series"] for a, v in s["serie"].items()}


def gravar(nome, campos, linhas):
    with open(DADOS / nome, "w", encoding="utf-8", newline="") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(campos)
        w.writerows(linhas)


def main():
    with cf.ThreadPoolExecutor(4) as ex:
        dis = ex.submit(distritos)
        mapas = dict(zip(ANOS, ex.map(lambda a: malha(a, [OURO_PRETO]), ANOS)))
    D = dis.result()
    grupos = {"op": ("Ouro Preto", "Ouro Preto", [d for m, d in D if m == "Ouro Preto"], ""), **SAIU}
    gravar("territorio_distritos.csv", ["distrito", "municipio_atual", "area_km2", "moradores_2022", "ano_saida"],
           [[d, m, round(D[m, d][0].area, 1), D[m, d][1], ano] for _, m, ds, ano in grupos.values() for d in sorted(ds)])
    area = {k: sum(D[m, d][0].area for d in ds) for k, (_, m, ds, _) in grupos.items()}

    linhas = []
    for a in ANOS:
        tem = [k for k, g in grupos.items() if not g[3] or a < g[3]]
        munis = []
        for k in tem:
            m = grupos[k][1]
            if m not in munis:
                munis.append(m)
        todos = {m: {d for x, d in D if x == m} == {d for k in tem if grupos[k][1] == m for d in grupos[k][2]} for m in munis}
        linhas.append([a, round(sum(area[k] for k in tem)), round(mapas[a][OURO_PRETO].area), "; ".join(m + ("" if todos[m] else " (parte)") for m in munis)])
    gravar("territorio_historico.csv", ["ano", "area_km2", "area_malha_antiga_ibge_km2", "municipios_atuais_dentro_do_limite"], linhas)

    pop = {**sidra(202, "1970|1980|1991|2000|2010", "&classificacao=1[0]|2[0]"), **sidra(4714, "2022")}
    gravar("territorio_populacao.csv", ["ano"] + [n.lower().replace(" ", "_") for n in PARTES.values()],
           [[a] + [pop[c, a] for c in PARTES] for a in (1970, 1980, 1991, 2000, 2010, 2022)])

    # simplifica as partes juntas, para que as divisas continuem coincidindo; y cresce para baixo, como no SVG
    chaves = list(grupos)
    unidas = [shapely.union_all([D[grupos[k][1], d][0].buffer(.01) for d in grupos[k][2]]).buffer(-.01) for k in chaves]
    simples = shapely.coverage_simplify(shapely.set_precision(unidas, .02), .45)
    x0, _, _, y1 = shapely.total_bounds(simples)
    partes = {}
    for k, g in zip(chaves, simples):
        maior = max(getattr(g, "geoms", [g]), key=lambda p: p.area)
        p = maior.representative_point()
        partes[k] = {"nome": grupos[k][0], "area_km2": round(area[k]), "saiu": grupos[k][3] or None, "meio": [round(p.x - x0, 1), round(y1 - p.y, 1)],
                     "contorno": [[round(x - x0, 1), round(y1 - y, 1)] for x, y in maior.exterior.coords]}
    with open(DADOS / "territorio_historico.json", "w", encoding="utf-8") as f:
        json.dump(partes, f, ensure_ascii=False, separators=(",", ":"))


if __name__ == "__main__":
    main()
