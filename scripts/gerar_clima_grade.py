"""Grade de 1 km da temperatura das tardes no mês mais quente, para o Mapa interativo.

Fonte: CHELSA v2.1 (BIO5, máxima média diária do mês mais quente), na versão de Gonçalves (2025, Zenodo, CC0),
que traz o período 1981 a 2010 e a média de cinco modelos do CMIP6 para o futuro.
Lê só as linhas do município em cada arquivo mundial (0,7 a 0,9 GB), por pedidos parciais.
Uso: python scripts/gerar_clima_grade.py   (1 a 3 min; precisa de numpy, tifffile, imagecodecs, pyproj, requests)
Saída: dados/clima_grade_1km.json
"""
import io, json, os, time
from concurrent.futures import ThreadPoolExecutor
import numpy as np, requests, tifffile
from pyproj import Transformer

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
CAMADAS = {  # id da camada no mapa: (registro do Zenodo, arquivo)
    "tca": (17644815, "CHELSA_bio5_1981-2010_V.2.1_scaled_proj.tif"),
    "tcb": (17651614, "CHELSA_bio5_2041-2070_avg-gcms_ssp126_V.2.1_proj.tif"),
    "tcm": (17654440, "CHELSA_bio5_2041-2070_avg-gcms_ssp370_V.2.1_proj.tif"),
    "tcf": (17655228, "CHELSA_bio5_2071-2100_avg-gcms_ssp370_V.2.1_proj.tif"),
}
IDA = Transformer.from_crs(4326, 6933, always_xy=True)
VOLTA = Transformer.from_crs(6933, 4326, always_xy=True)


class Remoto(io.RawIOBase):
    """Arquivo da web lido por partes, em blocos de 64 KB."""
    B = 1 << 16

    def __init__(self, url):
        self.url, self.s, self.p, self.c = url, requests.Session(), 0, {}
        self.n = int(self.pede(0, 0).headers["content-range"].split("/")[1])

    def pede(self, a, b):
        for k in range(6):
            try:
                r = self.s.get(self.url, headers={"Range": f"bytes={a}-{b}", "Accept-Encoding": "identity"}, timeout=100)
                if r.status_code == 206:
                    return r
            except requests.RequestException:
                pass
            time.sleep(4 * (k + 1))
        raise IOError("Zenodo não respondeu: " + self.url)

    def seekable(self): return True
    def readable(self): return True
    def tell(self): return self.p

    def seek(self, o, w=0):
        self.p = [0, self.p, self.n][w] + o
        return self.p

    def read(self, n=-1):
        fim, out = self.n if n < 0 else min(self.p + n, self.n), []
        while self.p < fim:
            k = m = self.p // self.B
            if k not in self.c:
                while (m + 1) * self.B < fim and m - k < 200:
                    m += 1
                d = self.pede(k * self.B, min((m + 1) * self.B, self.n) - 1).content
                for i in range(k, m + 1):
                    self.c[i] = d[(i - k) * self.B:(i - k + 1) * self.B]
            q = self.c[k][self.p - k * self.B:fim - k * self.B]
            out.append(q)
            self.p += len(q)
        return b"".join(out)

    def readinto(self, b):
        d = self.read(len(b))
        b[:len(d)] = d
        return len(d)


def contorno():
    """Anéis do limite municipal em graus, de dados/mapa_mineracao.json."""
    g = json.load(open(os.path.join(RAIZ, "dados", "mapa_mineracao.json"), encoding="utf-8"))
    t = Transformer.from_crs(31983, 4326, always_xy=True)
    aneis = []
    for anel in g["municipio"]:
        x, y = anel[0], anel[1]
        q = []
        for i in range(2, len(anel) + 1, 2):
            q.append(t.transform(611417.6557 + x * g["u"], 7770041.8566 - y * g["u"]))
            if i < len(anel):
                x += anel[i]; y += anel[i + 1]
        aneis.append(np.array(q))
    return aneis


def dentro(aneis, X, Y):
    """True para os pontos dentro do município (regra par-ímpar)."""
    m = np.zeros(X.shape, bool)
    for a in aneis:
        for (x1, y1), (x2, y2) in zip(a, np.roll(a, -1, 0)):
            if y1 != y2:
                m ^= ((y1 > Y) != (y2 > Y)) & (X < (x2 - x1) * (Y - y1) / (y2 - y1) + x1)
    return m


def recorte(reg, arq, cx):
    f = Remoto(f"https://zenodo.org/api/records/{reg}/files/{arq}/content")
    t = tifffile.TiffFile(f)
    p, g = t.pages[0], t.geotiff_metadata
    s, x0, y0 = g["ModelPixelScale"][0], g["ModelTiepoint"][3], g["ModelTiepoint"][4]
    assert not p.is_tiled and p.rowsperstrip == 1, "formato mudou"
    xa, ya = IDA.transform(cx[0], cx[3]); xb, yb = IDA.transform(cx[2], cx[1])
    c0, c1 = int((xa - x0) / s), int((xb - x0) / s) + 1
    r0, r1 = int((y0 - ya) / s), int((y0 - yb) / s) + 1
    a = p.dataoffsets[r0]
    f.seek(a); f.read(p.dataoffsets[r1 - 1] + p.databytecounts[r1 - 1] - a)
    v = []
    for r in range(r0, r1):
        f.seek(p.dataoffsets[r])
        v.append(np.squeeze(p.decode(f.read(p.databytecounts[r]), r)[0])[c0:c1])
    o, n = VOLTA.transform(x0 + c0 * s, y0 - r0 * s)
    l, b = VOLTA.transform(x0 + c1 * s, y0 - r1 * s)
    return np.array(v), [[round(b, 6), round(o, 6)], [round(n, 6), round(l, 6)]]


def main():
    an = contorno()
    cx = (*np.vstack(an).min(0), *np.vstack(an).max(0))
    print("município:", [round(float(v), 3) for v in cx])
    with ThreadPoolExecutor(4) as e:
        R = dict(zip(CAMADAS, e.map(lambda a: recorte(*a, cx), CAMADAS.values())))
    v0, b0 = R["tca"]
    assert all(v.shape == v0.shape and b == b0 for v, b in R.values()), "grades diferentes"
    assert 15 < v0.min() and v0.max() < 35, "valores fora do esperado"
    h, w = v0.shape
    X = b0[0][1] + (np.arange(w) + .5) / w * (b0[1][1] - b0[0][1])
    Y = b0[1][0] - (np.arange(h) + .5) / h * (b0[1][0] - b0[0][0])
    m = dentro(an, *np.meshgrid(X, Y))
    d = {"fonte": "CHELSA v2.1, BIO5, via Gonçalves (2025), Zenodo, CC0", "unidade": "décimos de °C",
         "bounds": b0, "w": v0.shape[1], "h": v0.shape[0],
         "pct28": {k: round(float((v[m] >= 28).mean()) * 100, 1) for k, (v, _) in R.items()},  # % do município com 28 °C ou mais
         "v": {k: np.round(v * 10).astype(int).ravel().tolist() for k, (v, _) in R.items()}}
    with open(os.path.join(RAIZ, "dados", "clima_grade_1km.json"), "w", encoding="utf-8") as f:
        json.dump(d, f, ensure_ascii=False, separators=(",", ":"))
    print(d["w"], d["h"], int(m.sum()), "quadrados no município", d["pct28"], {k: (round(float(v.min()), 1), round(float(v.max()), 1)) for k, (v, _) in R.items()})


if __name__ == "__main__":
    main()
