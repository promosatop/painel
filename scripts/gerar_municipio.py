"""Contornos de Ouro Preto, Belo Horizonte, Rio de Janeiro, Luxemburgo e Hong Kong na mesma escala, para o tema O município.

Uso:  pip install shapely pyproj && python scripts/gerar_municipio.py

Grava dados/municipio_tamanho.json. As áreas escritas no painel são as oficiais, em dados/municipio_tamanho.csv; os
contornos servem só para o desenho e são conferidos com elas (diferença de até 8%, por causa de aterros e
ilhas pequenas em Hong Kong). Em Ouro Preto, grava também a zona núcleo do Patrimônio Mundial.
Fontes dos contornos: Ouro Preto, dados/distritos.json (FJP/IDE-OP, 2023); Belo Horizonte, FJP/IDE-OP (2023); Rio de Janeiro, malha
municipal do IBGE; demais, Natural Earth 1:10 milhões (domínio público), no pacote world-atlas.
"""
import csv
import io
import json
import tarfile
import urllib.parse
import urllib.request
from pathlib import Path

import pyproj
import shapely
from shapely.geometry import shape

DADOS = Path(__file__).resolve().parent.parent / "dados"
WFS = "https://webgis.ouropreto.mg.gov.br/geoserver/wfs?" + urllib.parse.urlencode({
    "service": "WFS", "version": "1.0.0", "request": "GetFeature", "outputFormat": "application/json", "srsName": "EPSG:4674",
    "typeName": "pmop:ide_limt_mg_lim_municipios_fjp_2023_pol", "CQL_FILTER": "geocodigo='3106200'"})
RIO = "https://servicodados.ibge.gov.br/api/v3/malhas/municipios/3304557?formato=application/vnd.geo%2Bjson&qualidade=intermediaria"
ATLAS = "https://registry.npmjs.org/world-atlas/-/world-atlas-2.0.2.tgz"


def baixar(url):
    with urllib.request.urlopen(url, timeout=120) as r:
        return r.read()


def ouro_preto():
    partes = []
    for d in json.loads((DADOS / "distritos.json").read_text(encoding="utf-8"))["distritos"]:
        g = d["geo"]
        partes.append(shape({"type": "Polygon" if isinstance(g[0][0][0], (int, float)) else "MultiPolygon", "coordinates": g}))
    return shapely.union_all([shapely.make_valid(p).buffer(.0005) for p in partes]).buffer(-.0005)   # fecha as frestas entre distritos


def paises(nomes):
    with tarfile.open(fileobj=io.BytesIO(baixar(ATLAS))) as t:
        m = json.load(t.extractfile("package/countries-10m.json"))
    (sx, sy), (tx, ty) = m["transform"]["scale"], m["transform"]["translate"]

    def arco(i):
        x = y = 0
        pontos = []
        for dx, dy in m["arcs"][i if i >= 0 else ~i]:
            x, y = x + dx, y + dy
            pontos.append((x * sx + tx, y * sy + ty))
        return pontos if i >= 0 else pontos[::-1]
    saida = {}
    for g in m["objects"]["countries"]["geometries"]:
        if g["properties"]["name"] in nomes:
            partes = g["arcs"] if g["type"] == "MultiPolygon" else [g["arcs"]]
            saida[g["properties"]["name"]] = shapely.union_all([shapely.make_valid(shapely.Polygon([p for i in aneis[0] for p in arco(i)])) for aneis in partes])
    return saida


def main():
    with open(DADOS / "municipio_tamanho.csv", encoding="utf-8") as f:
        oficial = {r["lugar"]: float(r["area_km2"]) for r in csv.DictReader(f)}
    p = paises({"Luxembourg", "Hong Kong"})
    formas = {"Luxemburgo": p["Luxembourg"], "Hong Kong": p["Hong Kong"], "Rio de Janeiro": shape(json.loads(baixar(RIO))["features"][0]["geometry"]), "Ouro Preto": ouro_preto(), "Belo Horizonte": shape(json.loads(baixar(WFS))["features"][0]["geometry"])}
    saida = {}
    for nome, g in formas.items():
        c = g.centroid
        para = pyproj.Transformer.from_crs(4326, f"+proj=laea +lat_0={c.y} +lon_0={c.x} +ellps=GRS80 +units=km", always_xy=True)
        km = shapely.transform(shapely.make_valid(g), para.transform, interleaved=False)
        assert abs(km.area / oficial[nome] - 1) < .08, f"{nome}: contorno de {km.area:.0f} km², área oficial de {oficial[nome]:.0f}"
        partes = [q for q in getattr(km, "geoms", [km]) if q.area > 1]
        x0, y0, x1, y1 = shapely.total_bounds(partes)
        saida[nome] = {"largura": round(x1 - x0, 1), "altura": round(y1 - y0, 1),
                       "partes": [[[round(x - x0, 1), round(y1 - y, 1)] for x, y in q.simplify(.25).exterior.coords] for q in partes]}
        if nome == "Ouro Preto":
            nucleo = shape(json.loads((DADOS / "mapa_patrimonio_mundial.json").read_text(encoding="utf-8"))["features"][0]["geometry"])
            saida[nome]["nucleo"] = [[round(x - x0, 2), round(y1 - y, 2)] for x, y in shapely.transform(nucleo, para.transform, interleaved=False).simplify(.02).exterior.coords]
        print(nome, round(km.area), "km² no contorno,", saida[nome]["largura"], "x", saida[nome]["altura"], "km")
    (DADOS / "municipio_tamanho.json").write_text(json.dumps(saida, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


if __name__ == "__main__":
    main()
