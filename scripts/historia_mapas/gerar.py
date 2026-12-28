"""Mapa > A história dos mapas: encaixa os mapas antigos nas coordenadas de hoje e gera imagens e dados da página.

Uso: python scripts/historia_mapas/gerar.py PASTA      (numpy e pillow)
PASTA precisa ter:
- 1779.jpg: Mappa da Comarca de Villa Rica, a 50% (4768 x 3014), tile.loc.gov, item 2021668330 da Library of Congress;
- 1779-det.png (ou .jpg): recorte de 2400 x 1900 do mesmo mapa a 100%, a partir do pixel 1000, 2900;
- 1888.jpg: Planta da Cidade de Ouro Preto, versão de 3840 px, "Planta da cidade de Ouro Preto 1888.jpg" no Wikimedia Commons;
- apm/153.jpg, 364.jpg, 930.jpg e 189.jpg: Arquivo Público Mineiro, APM-079, SA-047, SVOP-048 e APM-093(29), em
  www.siaapm.cultura.mg.gov.br/acervo/grandes_formatos/<notação>/<número>.jpg;
- bens.json: bens inventariados do Iphan na IDE-OP, WFS pmop:ide_pclt_op_bens_inventariados_fg_2024_pto, em EPSG:4326.
Saída: assets/historia-mapas/*.webp e dados/mapas_historicos.json.

Método: transformação de semelhança (só gira, muda o tamanho e desloca), por mínimos quadrados. O erro é a distância
entre o ponto do mapa antigo, já encaixado, e o ponto de hoje. Os mesmos pontos servem para ajustar e para medir.
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps

RAIZ = Path(__file__).resolve().parents[2]
ENT = Path(sys.argv[1])
SAI = RAIZ / "assets/historia-mapas"
CBERS = RAIZ / "assets/maquete3d/cbers"
Image.MAX_IMAGE_PIXELS = None

# lugar: pixel no mapa de 1779 a 50% (símbolo desenhado)
P1779 = {"Sede": (1158, 1987.7), "Cachoeira do Campo": (930.3, 1946.6), "Glaura": (964.8, 1885.5), "Amarantina": (888.8, 1903.6),
         "São Bartolomeu": (1030.6, 1923.7), "Antônio Pereira": (1158.9, 1871.9), "Lavras Novas": (1226.6, 2096.4)}
SEDE_HOJE = (-20.3856, -43.5035)  # Praça Tiradentes; os distritos usam o centro da área urbana de dados/urbanizacao.json
# prédio ou ponte: pixel na planta de 1888 (versão de 3840 px) e código do bem no Iphan
P1888 = {"São Francisco de Paula": (1680, 1212, "BIED00011"), "São José": (1736, 1400, "BIED00001"), "Rosário": (1520, 1402, "BIED00007"),
         "Carmo": (2093, 1410, "BIED00006"), "São Francisco de Assis": (2235, 1418, "BIED00009"), "Mercês de Cima": (1985, 1193, "BIED00016"),
         "Matriz do Pilar": (1860, 1580, "BIED00015"), "Matriz da Conceição": (2397, 1328, "BIED00013"), "Palácio": (2085, 1245, "BIED00020"),
         "Cadeia": (2138, 1390, "BIED00003"), "Estação": (2044, 1904, "BIED00952"), "Bom Jesus": (993, 1470, "BIED00012"),
         "Santa Efigênia": (2867, 1300, "BIED00008"), "Padre Faria": (3183, 1148, "BIED00023"), "Dores": (2681, 1559, "BIED00022"),
         "Ponte da Barra": (2467, 1725, "BIOE00001")}
QUADRO = (352, 566, 3130, 1518)  # parte desenhada da planta de 1888: x, y, largura, altura


def utm23(lon, lat):
    a, e2, k0 = 6378137, 0.00669438, .9996
    p, ep = np.radians(lat), e2 / (1 - e2)
    n, t, c = a / np.sqrt(1 - e2 * np.sin(p) ** 2), np.tan(p) ** 2, ep * np.cos(p) ** 2
    q = np.radians(lon + 45) * np.cos(p)
    m = a * ((1 - e2 / 4 - 3 * e2 ** 2 / 64) * p - (3 * e2 / 8 + 3 * e2 ** 2 / 32) * np.sin(2 * p) + 15 * e2 ** 2 / 256 * np.sin(4 * p))
    return (k0 * n * (q + (1 - t + c) * q ** 3 / 6) + 5e5) + 1j * (k0 * (m + n * np.tan(p) * (q ** 2 / 2 + (5 - t + 9 * c) * q ** 4 / 24)) + 1e7)


def encaixe(px, hoje):
    """px e hoje são números complexos (x + iy, y para cima). Devolve a função que leva o mapa ao terreno."""
    k = np.vdot(px - px.mean(), hoje - hoje.mean()) / np.vdot(px - px.mean(), px - px.mean())
    return k, hoje.mean() - k * px.mean()


urb = {d["nome"]: d["vista"] for d in json.loads((RAIZ / "dados/urbanizacao.json").read_text(encoding="utf-8"))["distritos"]}
hoje = np.array([utm23(*(SEDE_HOJE if n == "Sede" else urb[n][:2])[::-1]) for n in P1779])
px = np.array([x - 1j * y for x, y in P1779.values()])
k, c = encaixe(px, hoje)
antes, o = k * px + c, hoje.mean()
r = np.abs(antes - hoje)
km = lambda z: [round(float((z - o).real) / 1000, 2), round(float((z - o).imag) / 1000, 2)]
m1779 = {"erro_medio_km": round(float(r.mean()), 0) / 1000, "giro_graus": round(float(-np.degrees(np.angle(k))), 1),
         "lugares": [{"nome": n, "det": [round((2 * x - 1000) / 24, 2), round((2 * y - 2900) / 19, 2)], "hoje": km(hoje[i]), "em1779": km(antes[i]),
                      "erro_km": round(float(r[i]) / 1000, 1)} for i, (n, (x, y)) in enumerate(P1779.items())]}

bens = {f["properties"]["co_iphan"]: np.ravel(f["geometry"]["coordinates"])[:2] for f in json.loads((ENT / "bens.json").read_text(encoding="utf-8"))["features"]}
hoje = np.array([utm23(*bens["MG3146107" + v[2]]) for v in P1888.values()])
px = np.array([v[0] - 1j * v[1] for v in P1888.values()])
k, c = encaixe(px, hoje)
r = np.abs(k * px + c - hoje)
m1888 = {"erro_medio_m": round(float(r.mean())), "metros_por_pixel": round(float(abs(k)), 3), "giro_graus": round(float(-np.degrees(np.angle(k))), 1),
         "pontos": [{"nome": n, "erro_m": round(float(r[i]))} for i, n in enumerate(P1888)]}
(RAIZ / "dados/mapas_historicos.json").write_text(json.dumps({"1779": m1779, "1888": m1888}, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
print("1779:", m1779["erro_medio_km"], "km | 1888:", m1888["erro_medio_m"], "m")

# a cidade de hoje (CBERS-4A, 2 m) no mesmo enquadramento da planta de 1888
SAI.mkdir(exist_ok=True)
qx, qy, qw, qh = QUADRO
W, H, s = 2000, round(qh * 2000 / qw), qw / 2000
yy, xx = np.mgrid[0:H, 0:W]
z = k * ((qx + (xx + .5) * s) - 1j * (qy + (yy + .5) * s)) + c
ix = json.loads((CBERS / "indice.json").read_text())
cx, cy = (z.real - ix["x0"]) / 2 - .5, (ix["y1"] - z.imag) / 2 - .5
ox, oy, ex, ey = int(cx.min()) // 512, int(cy.min()) // 512, int(cx.max()) // 512 + 1, int(cy.max()) // 512 + 1
M = np.zeros(((ey - oy) * 512 + 1, (ex - ox) * 512 + 1, 3), np.uint8)
for i in range(oy, ey):
    for j in range(ox, ex):
        M[(i - oy) * 512:(i - oy + 1) * 512, (j - ox) * 512:(j - ox + 1) * 512] = np.asarray(Image.open(CBERS / f"2/{i}_{j}.webp").convert("RGB"))
cx, cy = cx - ox * 512, cy - oy * 512
a, b = cx.astype(int), cy.astype(int)
u, v = (cx - a)[..., None], (cy - b)[..., None]
M = M[b, a] * (1 - u) * (1 - v) + M[b, a + 1] * u * (1 - v) + M[b + 1, a] * (1 - u) * v + M[b + 1, a + 1] * u * v
M = 255 * (M.clip(0, 255) / 255) ** .8  # clareia um pouco as sombras
Image.fromarray(M.astype(np.uint8)).save(SAI / "hoje.webp", quality=74, method=6)
im = Image.open(ENT / "1888.jpg").convert("RGB").crop((qx, qy, qx + qw, qy + qh))
im.resize((2600, round(qh * 2600 / qw)), Image.LANCZOS).save(SAI / "1888.webp", quality=62, method=6)
im = Image.open(ENT / "1779.jpg").convert("RGB")
im.crop((230, 440, 4480, 2650)).resize((2000, 1040), Image.LANCZOS).save(SAI / "1779-topo.webp", quality=72, method=6)
# Arquivo Público Mineiro: só a parte desenhada de cada mapa (os lugares em js/historia-mapas.js são % deste recorte)
for num, nome, corte, larg, q in ((153, "1800", (60, 50, 3180, 1000), 3120, 60), (364, "1904", (437, 619, 2538, 2735), 1800, 56),
                                  (930, "1939", (133, 187, 3049, 2382), 2400, 38), (189, "1962", (171, 175, 2145, 2134), 1974, 40)):
    im = Image.open(ENT / f"apm/{num}.jpg").convert("RGB").crop(corte)
    if nome == "1939":  # cópia heliográfica muito escura: realça o contraste
        im = Image.blend(im, ImageOps.autocontrast(im.convert("L"), cutoff=(1, 2)).convert("RGB"), .65)
    im.resize((larg, round(im.height * larg / im.width)), Image.LANCZOS).save(SAI / f"{nome}.webp", quality=q, method=6)
det = next(ENT.glob("1779-det.*"))
Image.open(det).convert("RGB").save(SAI / "1779.webp", quality=68, method=6)
