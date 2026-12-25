"""Dados do bloco "Onde vale a proteção, e quem mora ali?" do tema Patrimônio.

Uso:  python scripts/gerar_patrimonio.py     (requer numpy e Pillow)

Lê   dados/mapa_pmop_ficha.json (perímetros da IDE-OP), assets/tempo/ (MapBiomas ano a ano, 30 m),
     dados/mapa_patrimonio_mundial.json (zona núcleo, traçada sobre o mapa da Unesco), dados/mapa_setores_censitarios.json (Censo 2022) e dados/enderecos_cnefe.json (endereços do IBGE).
Grava dados/patrimonio.json e assets/patrimonio/urbano.png (transparente = não urbanizada em 2025; as duas cores
     separam o que já era urbanizado em 1985 do que veio depois).
Moradores: a população de cada setor censitário é repartida pela parte dos endereços que cai dentro do perímetro. O
     segundo cálculo, pela área urbanizada, serve de conferência; os dois precisam ficar a menos de 3% um do outro.
Não faz parte da rotina semanal: rodar quando mudar o perímetro, o MapBiomas ganhar um ano novo ou sair outro Censo.
"""
import json
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

from gerar_urbanizacao import urbano

RAIZ = Path(__file__).resolve().parent.parent
NUCLEO, AMORTECIMENTO = 167.8, 2036.9       # hectares, Unesco (whc.unesco.org/en/list/124)
JANELA = (-43.555, -20.425, -43.462, -20.355)   # oeste, sul, leste, norte
CORES = {1: (122, 72, 52, 255), 2: (240, 112, 44, 255)}


def ler(nome):
    return json.loads((RAIZ / "dados" / nome).read_text(encoding="utf-8"))


def poligonos(g):
    return g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]


def hectares(g):
    total = 0
    for p in poligonos(g):
        r = np.array([c[:2] for c in p[0]], float)
        x = np.radians(r[:, 0]) * 6371008.8 * math.cos(math.radians(r[:, 1].mean()))
        y = np.radians(r[:, 1]) * 6371008.8
        total += abs(np.dot(x, np.roll(y, -1)) - np.dot(y, np.roll(x, -1))) / 2e4
    return total


def dentro(g, pts):
    x, y = pts[:, 0], pts[:, 1]
    r = np.zeros(len(pts), bool)
    for p in poligonos(g):
        for anel in p:
            q = np.array([c[:2] for c in anel], float)
            for a, b in zip(q, np.roll(q, -1, 0)):
                if a[1] != b[1]:
                    r ^= ((a[1] > y) != (b[1] > y)) & (x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0])
    return r


def principal():
    camadas = ler("mapa_pmop_ficha.json")["camadas"]
    fed = camadas["tfe"][0]["g"]
    mun = next(i["g"] for i in camadas["tmu"] if "1931" in i["nome"])
    nuc = ler("mapa_patrimonio_mundial.json")["features"][0]["geometry"]
    indice, urb = urbano()
    (n, o), (s, l) = (indice["bounds"][1][0], indice["bounds"][0][1]), (indice["bounds"][0][0], indice["bounds"][1][1])
    H, W = urb.shape[1:]
    celula = ler("urbanizacao.json")["ha_celula"]
    anos = ler("urbanizacao.json")["anos"]

    def mascara(g, k=4):
        # parte de cada célula de 30 m que fica dentro do polígono
        im = Image.new("L", (W * k, H * k))
        d = ImageDraw.Draw(im)
        for p in poligonos(g):
            d.polygon([((c[0] - o) / (l - o) * W * k, (n - c[1]) / (n - s) * H * k) for c in p[0]], fill=1)
        return np.array(im).reshape(H, k, W, k).mean((1, 3))

    F, M, N = mascara(fed), mascara(mun), mascara(nuc)
    serie = lambda m: {str(a): round(float((urb[anos.index(a)] * m).sum() * celula), 1) for a in (1985, 1995, 2005, 2015, anos[-1])}

    pts = np.array([(q[1] / 1e5 - 43.94, q[2] / 1e5 - 20.64) for r in ler("enderecos_cnefe.json")["ruas"] for q in r[2]])
    u22 = urb[anos.index(2022)]
    areas = {"nucleo": (nuc, N), "federal": (fed, F), "municipal1931": (mun, M)}
    dentro_de = {k: dentro(g, pts) for k, (g, _) in areas.items()}
    porend, porarea = dict.fromkeys(areas, 0.0), dict.fromkeys(areas, 0.0)
    for f in ler("mapa_setores_censitarios.json")["features"]:
        g, pessoas = f["geometry"], f["properties"]["pessoas"] or 0
        v = np.array([c[:2] for p in poligonos(g) for c in p[0]])
        if v[:, 0].max() < JANELA[0] or v[:, 0].min() > JANELA[2] or v[:, 1].max() < JANELA[1] or v[:, 1].min() > JANELA[3]:
            continue
        k = np.where(((pts >= v.min(0)) & (pts <= v.max(0))).all(1))[0]
        k = k[dentro(g, pts[k])] if len(k) else k
        m = mascara(g, 2)
        w = m * u22 if (m * u22).sum() >= .5 else m
        for a, (_, A) in areas.items():
            if len(k):
                porend[a] += pessoas * dentro_de[a][k].mean()
            if w.sum():
                porarea[a] += pessoas * float((w * A).sum() / w.sum())
    print("moradores por endereço", porend, "por área urbanizada", porarea)
    assert abs(porend["federal"] / porarea["federal"] - 1) < .03, (porend, porarea)
    municipio = ler("distritos.json")["municipio"]["pessoas"]

    c0, c1 = int((JANELA[0] - o) / (l - o) * W), int((JANELA[2] - o) / (l - o) * W)
    l0, l1 = int((n - JANELA[3]) / (n - s) * H), int((n - JANELA[1]) / (n - s) * H)
    v = np.where(urb[-1], np.where(urb[0], 1, 2), 0)[l0:l1, c0:c1].astype(np.uint8)
    im = Image.fromarray(v, "P")
    im.putpalette(sum((list(CORES.get(i, (0, 0, 0))[:3]) for i in range(3)), []))
    destino = RAIZ / "assets" / "patrimonio"
    destino.mkdir(parents=True, exist_ok=True)
    im.save(destino / "urbano.png", transparency=0)
    y, x = lambda i: round(n - i * (n - s) / H, 6), lambda j: round(o + j * (l - o) / W, 6)

    contorno = lambda g: [[[round(c[1], 5), round(c[0], 5)] for c in p[0]] for p in poligonos(g)]
    # setores de risco do PMRR com alguma parte dentro do perímetro federal
    risco = {}
    for r in camadas["pmr"]:
        q = np.array([c[:2] for p in poligonos(r["g"]) for c in p[0]])
        t = risco.setdefault(r["r"], [0, 0])
        t[0] += bool(dentro(fed, q).any())
        t[1] += 1
    saida = {
        "anos": [1985, anos[-1]], "bounds": [[y(l1), x(c0)], [y(l0), x(c1)]],
        "amortecimento_ha": AMORTECIMENTO, "risco": risco, "municipio_pessoas": municipio,
        **{k: {"ha": NUCLEO if k == "nucleo" else round(hectares(g)), "urb": serie(A), "pessoas": round(porend[k]),
               "pessoas_conferencia": round(porarea[k]), "geo": contorno(g)} for k, (g, A) in areas.items()},
    }
    (RAIZ / "dados" / "patrimonio.json").write_text(json.dumps(saida, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print({k: ({a: b for a, b in v.items() if a != "geo"} if isinstance(v, dict) else v) for k, v in saida.items()})


if __name__ == "__main__":
    principal()
