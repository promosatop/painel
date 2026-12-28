"""Território do município de Ouro Preto desde 1872 e população que vive hoje nas mesmas terras.

Uso:  pip install shapely pyproj pyshp && python scripts/gerar_territorio.py

Lê as malhas municipais históricas do IBGE (Evolução da divisão territorial do Brasil, 1872 a 1991) e o SIDRA. Grava:
  dados/territorio_historico.csv    área do município em cada ano da malha
  dados/territorio_populacao.csv    moradores, de 1970 a 2022, dos municípios atuais que ocupam as terras de 1872
  dados/territorio_historico.json   contorno de cada parte, em quilômetros, para o desenho do painel

O IBGE montou as malhas antigas juntando municípios de 1991, da mais recente para a mais antiga. Por isso, elas são
aproximadas: não registram trocas de distritos entre municípios vizinhos. Congonhas do Campo, distrito de Ouro Preto até
1923, e São José do Paraopeba, hoje em Brumadinho, ficam fora do limite antigo, embora o Censo de 1920 os conte aqui.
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
# código: (nome, chave, ano em que deixou Ouro Preto)
PARTES = {OURO_PRETO: ("Ouro Preto", "op", ""), 3131901: ("Itabirito", "ita", 1923), 3142304: ("Moeda", "moe", 1923),
          3145901: ("Ouro Branco", "ob", 1953), 3118007: ("Congonhas", "con", 1923)}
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
        mapas = dict(zip(ANOS, ex.map(lambda a: malha(a, PARTES if a == 1991 else [OURO_PRETO]), ANOS)))
    atuais = mapas[1991]
    linhas = []
    for a in ANOS:
        g = mapas[a][OURO_PRETO]
        dentro = [PARTES[c][0] for c, p in atuais.items() if p.intersection(g).area > .5 * p.area]
        linhas.append([a, round(g.area), "; ".join(sorted(dentro, key=lambda n: (n != "Ouro Preto", n)))])
    gravar("territorio_historico.csv", ["ano", "area_km2", "municipios_atuais_dentro_do_limite"], linhas)

    pop = {**sidra(202, "1970|1980|1991|2000|2010", "&classificacao=1[0]|2[0]"), **sidra(4714, "2022")}
    gravar("territorio_populacao.csv", ["ano"] + [n.lower().replace(" ", "_") for n, _, _ in PARTES.values()],
           [[a] + [pop[c, a] for c in PARTES] for a in (1970, 1980, 1991, 2000, 2010, 2022)])

    # simplifica as partes juntas, para que as divisas continuem coincidindo; y cresce para baixo, como no SVG
    codigos = list(PARTES)
    simples = shapely.coverage_simplify([atuais[c] for c in codigos], .5)
    x0, _, _, y1 = shapely.total_bounds(simples)
    partes = {}
    for c, g in zip(codigos, simples):
        maior = max(getattr(g, "geoms", [g]), key=lambda p: p.area)
        partes[PARTES[c][1]] = {"nome": PARTES[c][0], "area_km2": round(atuais[c].area),
                                "contorno": [[round(x - x0, 1), round(y1 - y, 1)] for x, y in maior.exterior.coords]}
    with open(DADOS / "territorio_historico.json", "w", encoding="utf-8") as f:
        json.dump(partes, f, ensure_ascii=False, separators=(",", ":"))


if __name__ == "__main__":
    main()
