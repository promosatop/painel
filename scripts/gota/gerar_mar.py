"""Mapa pequeno do fim da viagem em "Siga a gota" (Mapa > 3D): costa, estados e os caminhos de Ouro Preto até o mar.

Uso:  python scripts/gota/gerar_mar.py <pasta com os GeoJSON do Natural Earth>
Precisa de ne_10m_rivers_lake_centerlines.json, ne_50m_admin_1_states_provinces.json (Natural Earth, domínio público;
https://github.com/nvkelso/natural-earth-vector). Grava assets/maquete3d/gota_mar.json. Traçados simplificados, só para orientação.
"""
import json, os, sys
from shapely.geometry import LineString, box, shape
from shapely.ops import unary_union

P = sys.argv[1]
SAI = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "maquete3d", "gota_mar.json")
JAN = box(-47.6, -22.6, -34.4, -7.6)
OP = (-43.5, -20.39)


def ler(n):
    return json.load(open(os.path.join(P, n), encoding="utf-8"))["features"]


rios = {}
for f in ler("ne_10m_rivers_lake_centerlines.json"):
    if not f["geometry"]:
        continue
    g = shape(f["geometry"])
    if g.is_empty or not JAN.contains(g):
        continue
    rios.setdefault((f["properties"].get("name") or "") + "|" + f["properties"]["featurecla"], []).append(
        [list(l.coords) for l in getattr(g, "geoms", [g])])


def linhas(nome):
    return [l for g in rios.get(nome, []) for l in g]


SF = linhas("São  Francisco|River") + linhas("São  Francisco|Lake Centerline")
VELHAS = [l for l in linhas("Velhas|River")]
SEMNOME = linhas("|River") + linhas("|Lake Centerline")
PARAOPEBA = [l for l in SEMNOME if min(abs(p[0] + 44.0) + abs(p[1] + 20.449) for p in l) < .01 or min(abs(p[0] + 44.861) + abs(p[1] + 18.84) for p in l) < .01]
DOCE = linhas("Doce|River")
d2 = lambda a, b: (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2


def caminho(ini, partes, fim):
    """Encadeia os trechos: a cada passo pega o trecho mais próximo da ponta e segue nele no sentido do mar."""
    out, resto = [ini], [list(l) for l in partes]
    while resto:
        l = min(resto, key=lambda q: min(d2(p, out[-1]) for p in q))
        resto.remove(l)
        k = min(range(len(l)), key=lambda i: d2(l[i], out[-1]))
        # segue para a ponta mais perto da foz; na confluência, só uma das pontas avança
        a, b = l[k:], l[:k + 1][::-1]
        seg = min((a, b), key=lambda q: d2(q[-1], fim) if len(q) > 1 else 1e9)
        out += seg
        if d2(out[-1], fim) < .01:
            break
    return LineString(out).simplify(.03)


foz_sf, foz_doce = (-36.41, -10.5), (-39.807, -19.636)
foz_sf = min((p for l in SF for p in l), key=lambda p: -p[0])
C = {"vel": caminho(OP, VELHAS + SF, foz_sf), "par": caminho(OP, PARAOPEBA + SF, foz_sf), "doce": caminho((-43.1, -20.36), DOCE, foz_doce)}
C["doce"] = LineString([OP] + list(C["doce"].coords))
ufs = [shape(f["geometry"]).intersection(JAN) for f in ler("ne_50m_admin_1_states_provinces.json") if f["properties"].get("adm0_a3") == "BRA"]
an = lambda g: [[[round(x, 2), round(y, 2)] for x, y in p.exterior.coords] for p in getattr(g, "geoms", [g]) if p.geom_type == "Polygon" and p.area > .02]
json.dump({"fonte": "Natural Earth (domínio público), traçado simplificado", "bbox": JAN.bounds,
           "uf": [r for g in ufs if not g.is_empty for r in an(g.simplify(.04))],
           "rotas": {k: [[round(x, 3), round(y, 3)] for x, y in v.coords] for k, v in C.items()}},
          open(SAI, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print({k: (len(v.coords), v.coords[-1]) for k, v in C.items()}, os.path.getsize(SAI))
