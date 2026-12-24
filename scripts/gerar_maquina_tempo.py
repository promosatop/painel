"""Mapas anuais do MapBiomas para a Máquina do tempo (vista #tempo).

Uso:  python scripts/gerar_maquina_tempo.py [pasta com AAAA.tif já baixados]

Baixa a cobertura da terra de 1985 até o ano mais recente do painel (IDE-Sisema, WCS, 30 m), agrupa nas mesmas nove classes de
dados/uso_solo.json e grava em assets/tempo/:
  t_<linha>_<coluna>.png  blocos de 256 x 256 células, com os anos empilhados de cima para baixo;
  mun.png                 o município inteiro, 1 célula a cada 4 (classe mais comum), anos em 3 colunas;
  indice.json             grade, limites, anos, classes, limite do município e soma das áreas no município por ano.
Tons de cinza: classe = valor / 25. A partir do segundo ano, cada quadro guarda só o que mudou (0 = igual ao ano anterior;
senão, classe nova + 1). Isso deixa os arquivos cerca de dez vezes menores.
"""
import io, json, os, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import atualizar_dados as A

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
SAIDA = os.path.join(RAIZ, "assets", "tempo")
LADO, RED, COLS = 256, 4, 3


def ler(ano, pasta, lut):
    if pasta:
        im = Image.open(os.path.join(pasta, f"{ano}.tif"))
    else:
        im, _ = A._uso_ano(ano)
    a = lut[np.array(im).astype(np.uint8)]
    if a.max() == 0:
        raise ValueError(f"MapBiomas {ano}: grade vazia")
    return a


def diferencas(s):
    d = s.copy()
    d[1:] = np.where(s[1:] == s[:-1], 0, s[1:] + 1)
    return d


def gravar(a, nome):
    im = Image.fromarray((a * 25).astype(np.uint8), "L")
    b = io.BytesIO()
    im.save(b, "PNG", optimize=True)
    with open(os.path.join(SAIDA, nome), "wb") as f:
        f.write(b.getvalue())
    return len(b.getvalue())


def main():
    pasta = sys.argv[1] if len(sys.argv) > 1 else None
    uso = json.load(open(os.path.join(RAIZ, "dados", "uso_solo.json"), encoding="utf-8"))
    anos = list(range(int(uso["inicial"]), int(uso["recente"]) + 1))
    bnd = uso["anos"][uso["recente"]]["bounds"]
    lut = np.zeros(256, np.uint8)
    for i, (_, _, cods) in enumerate(A.USO_GRUPOS, 1):
        for c in cods:
            lut[c] = i
    with ThreadPoolExecutor(4) as ex:
        S = np.stack(list(ex.map(lambda a: ler(a, pasta, lut), anos)))
    n, H, W = S.shape
    (la0, lo0), (la1, lo1) = bnd

    # máscara do município, para as somas e o quadro geral
    lim = json.load(open(os.path.join(RAIZ, "dados", "bacias_agua.json"), encoding="utf-8"))["limite"]
    polis = [lim["coordinates"]] if lim["type"] == "Polygon" else lim["coordinates"]
    m = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(m)
    for p in polis:
        for k, r in enumerate(p):
            d.polygon([((x - lo0) / (lo1 - lo0) * W, (la1 - y) / (la1 - la0) * H) for x, y in r], fill=0 if k else 1)
    mask = np.array(m).astype(bool)

    # hectares por célula, linha a linha (a célula é em graus)
    lat = la1 - (np.arange(H) + .5) * (la1 - la0) / H
    ha = (lo1 - lo0) / W * 111320 * np.cos(np.radians(lat)) * (la1 - la0) / H * 110700 / 1e4
    peso = np.repeat(ha[:, None], W, 1)
    soma = [[round(float(v)) for v in np.bincount(s[mask], weights=peso[mask], minlength=10)[1:]] for s in S]

    os.makedirs(SAIDA, exist_ok=True)
    for f in os.listdir(SAIDA):
        if f.endswith(".png"):
            os.remove(os.path.join(SAIDA, f))
    P = np.zeros((n, -(-H // LADO) * LADO, -(-W // LADO) * LADO), np.uint8)
    P[:, :H, :W] = S
    total = 0
    for j in range(P.shape[1] // LADO):
        for i in range(P.shape[2] // LADO):
            b = P[:, j * LADO:(j + 1) * LADO, i * LADO:(i + 1) * LADO]
            total += gravar(diferencas(b).reshape(n * LADO, LADO), f"t_{j}_{i}.png")

    h, w = H // RED, W // RED
    G = np.zeros((n, h, w), np.uint8)
    for k in range(n):
        q = (S[k] * mask)[:h * RED, :w * RED].reshape(h, RED, w, RED).swapaxes(1, 2).reshape(h, w, -1)
        G[k] = np.stack([(q == c).sum(2) for c in range(10)], 2).argmax(2)
    D = diferencas(G)
    lin = -(-n // COLS)
    folha = np.zeros((lin * h, COLS * w), np.uint8)
    for k in range(n):
        folha[(k % lin) * h:(k % lin + 1) * h, (k // lin) * w:(k // lin + 1) * w] = D[k]
    total += gravar(folha, "mun.png")
    # ponto de cada povoado (o mesmo dos rótulos do 3D): o centro do polígono do distrito costuma cair longe das casas
    from pyproj import Transformer
    tr = Transformer.from_crs(32723, 4326, always_xy=True)
    vilas = {}
    for o in json.load(open(os.path.join(RAIZ, "assets", "maquete3d", "rotulos.json"), encoding="utf-8")):
        if o["k"] in ("sede", "dist"):
            x, y = tr.transform(o["x"], o["y"])
            vilas["Sede" if o["k"] == "sede" else o["n"]] = [round(y, 5), round(x, 5)]
    json.dump({"fonte": uso["fonte"], "anos": anos, "w": W, "h": H, "bounds": bnd, "lado": LADO,
               "mun": {"w": w, "h": h, "linhas": lin, "bounds": [[round(la1 - h * RED * (la1 - la0) / H, 7), lo0], [la1, round(lo0 + w * RED * (lo1 - lo0) / W, 7)]]},
               "classes": uso["classes"], "soma": soma, "vilas": vilas, "limite": [r for p in polis for r in p]},
              open(os.path.join(SAIDA, "indice.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print(f"{n} anos, {W} x {H} células, {total / 1e6:.1f} MB")


if __name__ == "__main__":
    main()
