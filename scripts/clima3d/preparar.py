#!/usr/bin/env python3
"""Prepara os arquivos da animação da neblina (js/neblina3d.js) em assets/clima3d/. Só precisa rodar de novo se a imagem ou o relevo mudar.

Uso:  python scripts/clima3d/preparar.py        (precisa de numpy, pillow e rasterio, e de internet para o relevo)
Gera: relevo.png   R e G = altitude (0,1 m acima de 800 m); B = altura acima do piso do vale (passo de 2 m)
      chao.webp    imagem CBERS-4A (INPE), montada dos blocos em assets/maquete3d/cbers/
      perfil.json  corte do relevo: da Serra de Ouro Preto ao Centro e do Centro ao Pico do Itacolomi [distância em m, altitude, altura do piso do vale]
      luzes.json   pontos de rua do CNEFE (dados/enderecos_cnefe.json), só em trechos com muitas ruas, em dezenas de metros
Relevo: GEM-15 (CC BY 4.0), 15 m, reamostrado para 30 m. O piso do vale é a menor altitude num raio de 600 m, suavizada.
"""
import json, math, os
from collections import Counter
import numpy as np
import rasterio
from PIL import Image
from rasterio.warp import Resampling, reproject

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
SAIDA, CBERS = os.path.join(RAIZ, "assets/clima3d/"), os.path.join(RAIZ, "assets/maquete3d/cbers/")
DTM = "/vsicurl/https://storage.googleapis.com/climate-and-sustainability/gem-15/m30_m50/wm44sm21/dtm/zall/mosaic.tif"
X0, Y1, W, H, RES = 650400, 7749600, 384, 352, 30   # EPSG:32723


def relevo():
    z = np.full((H, W), np.nan, "float32")
    with rasterio.open(DTM) as r:
        reproject(rasterio.band(r, 1), z, dst_transform=rasterio.Affine(RES, 0, X0, 0, -RES, Y1), dst_crs="EPSG:32723",
                  dst_nodata=np.nan, resampling=Resampling.average)
    while np.isnan(z).any():   # poucos vazios: média dos vizinhos
        p = np.pad(z, 1, constant_values=np.nan)
        viz = np.stack([p[:-2, 1:-1], p[2:, 1:-1], p[1:-1, :-2], p[1:-1, 2:]])
        n = (~np.isnan(viz)).sum(0)
        z = np.where(np.isnan(z) & (n > 0), np.nansum(viz, 0) / np.maximum(n, 1), z)
    return z


def suaviza(a, s):
    r = int(3 * s)
    k = np.exp(-.5 * (np.arange(-r, r + 1) / s) ** 2)
    k /= k.sum()
    for eixo in (0, 1):
        p = np.pad(a, [(r, r) if i == eixo else (0, 0) for i in (0, 1)], mode="edge")
        a = np.apply_along_axis(lambda v: np.convolve(v, k, "valid"), eixo, p)
    return a


def minimo(a, r):
    for eixo in (0, 1):
        p = np.pad(a, [(r, r) if i == eixo else (0, 0) for i in (0, 1)], mode="edge")
        a = np.min(np.stack([np.take(p, range(i, i + a.shape[eixo]), axis=eixo) for i in range(2 * r + 1)]), 0)
    return a


def imagem():
    ind = json.load(open(CBERS + "indice.json"))
    final = None
    for nivel in (8, 4):   # 8 m em tudo; 4 m por cima, onde houver
        t = 512 * nivel
        c0, c1 = int((X0 - ind["x0"]) // t), int((X0 + W * RES - ind["x0"]) // t)
        r0, r1 = int((ind["y1"] - Y1) // t), int((ind["y1"] - Y1 + H * RES) // t)
        im = Image.new("RGB", ((c1 - c0 + 1) * 512, (r1 - r0 + 1) * 512))
        masc = Image.new("L", im.size)
        for c in range(c0, c1 + 1):
            for r in range(r0, r1 + 1):
                f = f"{CBERS}{nivel}/{r}_{c}.webp"
                if os.path.exists(f):
                    b, onde = Image.open(f).convert("RGBA"), ((c - c0) * 512, (r - r0) * 512)
                    im.paste(b.convert("RGB"), onde)
                    masc.paste(b.split()[3], onde)
        ox, oy = (X0 - ind["x0"] - c0 * t) / nivel, (ind["y1"] - Y1 - r0 * t) / nivel
        caixa = tuple(map(round, (ox, oy, ox + W * RES / nivel, oy + H * RES / nivel)))
        a, m = (q.crop(caixa).resize((1792, 1643), Image.LANCZOS) for q in (im, masc))
        final = a if final is None else Image.composite(a, final, m)
    claro = (np.linspace(0, 1, 256) ** .78 * 255).astype("uint8")
    final.point(list(claro) * 3).save(SAIDA + "chao.webp", quality=58, method=6)


def utm(lat, lon):   # WGS84 para UTM 23S
    a, f, k = 6378137, 1 / 298.257223563, .9996
    e2 = f * (2 - f)
    p, l, ep = math.radians(lat), math.radians(lon + 45), e2 / (1 - e2)
    n, t, c, q = a / math.sqrt(1 - e2 * math.sin(p) ** 2), math.tan(p) ** 2, ep * math.cos(p) ** 2, math.cos(p) * l
    m = a * ((1 - e2 / 4 - 3 * e2 ** 2 / 64) * p - (3 * e2 / 8 + 3 * e2 ** 2 / 32) * math.sin(2 * p) + 15 * e2 ** 2 / 256 * math.sin(4 * p))
    return 500000 + k * n * (q + (1 - t + c) * q ** 3 / 6), 1e7 + k * (m + n * math.tan(p) * (q * q / 2 + (5 - t + 9 * c) * q ** 4 / 24))


def luzes():
    ruas = json.load(open(os.path.join(RAIZ, "dados/enderecos_cnefe.json"), encoding="utf-8"))["ruas"]
    pts = set()
    for _, _, ps in ruas:
        for p in ps:
            x, y = utm(p[2] / 1e5 - 20.64, p[1] / 1e5 - 43.94)
            if X0 < x < X0 + W * RES and Y1 - H * RES < y < Y1:
                pts.add((round((x - X0) / 10), round((Y1 - y) / 10)))
    c = Counter((a // 15, b // 15) for a, b in pts)
    densos = sorted(p for p in pts if sum(c[p[0] // 15 + i, p[1] // 15 + j] for i in (-1, 0, 1) for j in (-1, 0, 1)) >= 14)
    ordem = np.random.default_rng(1).permutation(len(densos))[:4200]
    json.dump([int(v) for p in sorted(densos[i] for i in ordem) for v in p], open(SAIDA + "luzes.json", "w"), separators=(",", ":"))


def perfil(z, piso):
    def em(a, x, y):
        u, v = (x - X0) / RES, (Y1 - y) / RES
        i, j, f, g = int(u), int(v), u % 1, v % 1
        return (a[j, i] * (1 - f) + a[j, i + 1] * f) * (1 - g) + (a[j + 1, i] * (1 - f) + a[j + 1, i + 1] * f) * g
    pts, base, saida = [(654300, 7747700), (656163, 7745143), (659130, 7740060)], 0, []
    for (xa, ya), (xb, yb) in zip(pts, pts[1:]):
        d = math.hypot(xb - xa, yb - ya)
        n = int(d // 60)
        saida += [[round(base + d * i / n), round(float(em(z, xa + (xb - xa) * i / n, ya + (yb - ya) * i / n))),
                   round(float(em(piso, xa + (xb - xa) * i / n, ya + (yb - ya) * i / n)))] for i in range(n)]
        base += d
    json.dump({"centro": round(math.hypot(1863, 2557)), "p": saida}, open(SAIDA + "perfil.json", "w"), separators=(",", ":"))


if __name__ == "__main__":
    os.makedirs(SAIDA, exist_ok=True)
    z = relevo()
    piso = suaviza(minimo(suaviza(z, 1.2), 20), 16)
    acima = np.clip(z - piso, 0, 508)
    perfil(z, piso)
    q = np.round((z - 800) * 10).clip(0, 65535).astype(int)
    Image.fromarray(np.dstack([q >> 8, q & 255, np.round(acima / 2).astype(int)]).astype("uint8")).save(SAIDA + "relevo.png")
    imagem()
    luzes()
    for f in sorted(os.listdir(SAIDA)):
        print(f, os.path.getsize(SAIDA + f) // 1024, "KB")
