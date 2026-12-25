"""Dados dos blocos do tema Urbanização: idade da cidade, moradias e a rua na porta de casa.

Uso:  python scripts/gerar_urbanizacao.py [pasta para guardar os arquivos do IBGE]     (requer numpy e Pillow)

Lê   assets/tempo/ (MapBiomas ano a ano, 30 m), dados/distritos.json (limites) e dados/populacao_distritos.csv;
     baixa do IBGE os domicílios por espécie (SIDRA, tabelas 1310 e 4711), a condição de ocupação (9928) e os agregados do
     Censo 2022 por distrito e município (básico e entorno dos domicílios).
Grava dados/urbanizacao.json e assets/urbanizacao/idade.png (cinza: 0 = não urbanizada em 2025; 1 = já era em 1985; 2 = desde
     1986; ... 41 = desde 2025). O ano é o início do período sem interrupção até 2025.
Não faz parte da rotina semanal: rodar quando o MapBiomas ganhar um ano novo ou quando sair outro Censo.
"""
import csv, io, json, re, sys, urllib.request, zipfile
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

RAIZ = Path(__file__).resolve().parent.parent
CACHE = Path(sys.argv[1]) if len(sys.argv) > 1 else None
FTP = "https://ftp.ibge.gov.br/Censos/Censo_Demografico_2022/"
ENT = FTP + "Agregados_por_Setores_Censitarios_Caracteristicas_urbanisticas_do_entorno_dos_domicilios/"
AGR = FTP + "Agregados_por_Setores_Censitarios/"
OP, URB = "3146107", 6                      # URB: posição da classe "Área urbanizada" em indice.json, a partir de 1


def baixar(url):
    arq = CACHE / re.sub(r"[^A-Za-z0-9._-]", "_", url.split("//")[1])[-150:] if CACHE else None
    if arq and arq.exists():
        return arq.read_bytes()
    b = urllib.request.urlopen(url, timeout=120).read()
    if arq:
        CACHE.mkdir(parents=True, exist_ok=True)
        arq.write_bytes(b)
    return b


def num(v):
    try:
        return float(str(v).replace(",", "."))
    except ValueError:                      # "X" = omitido pelo IBGE; "." e vazio = sem dado
        return 0.0


# ---------- satélite ----------
def urbano():
    pasta = RAIZ / "assets" / "tempo"
    I = json.loads((pasta / "indice.json").read_text(encoding="utf-8"))
    W, H, L, n = I["w"], I["h"], I["lado"], len(I["anos"])
    U = np.zeros((n, H, W), bool)
    for f in pasta.glob("t_*.png"):
        l, c = map(int, re.findall(r"t_(\d+)_(\d+)", f.name)[0])
        a = np.array(Image.open(f))
        a = np.rint(a / 25).astype(np.uint8).reshape(n, a.shape[0] // n, a.shape[1])
        a = a[:, :H - l * L, :W - c * L]
        q = a[0].copy()
        for i in range(n):
            if i:
                q = np.where(a[i] == 0, q, a[i] - 1)
            U[i, l * L:l * L + q.shape[0], c * L:c * L + q.shape[1]] = q == URB
    return I, U


def zonas(I, D):
    """Número do distrito (1 a 13) em cada célula; as células do limite ficam com o último desenhado."""
    (s, w), (n, e) = I["bounds"]
    im = Image.new("L", (I["w"], I["h"]))
    d = ImageDraw.Draw(im)
    for i, x in enumerate(D, 1):
        for anel in x["geo"]:
            d.polygon([((p[0] - w) / (e - w) * I["w"], (n - p[1]) / (n - s) * I["h"]) for p in anel], fill=i)
    return np.array(im)


# ---------- IBGE ----------
def sidra(q):
    return json.loads(baixar("https://apisidra.ibge.gov.br/values/" + q))[1:]


def tabela(url):
    z = zipfile.ZipFile(io.BytesIO(baixar(url)))
    b = z.read(next(n for n in z.namelist() if n.lower().endswith(".csv")))
    try:
        t = b.decode("utf-8-sig")
    except UnicodeDecodeError:
        t = b.decode("latin1")
    L = [{k.upper(): v for k, v in r.items()} for r in csv.DictReader(io.StringIO(t), delimiter=";")]
    k = next(c for c in L[0] if c.startswith("CD_"))
    return {r[k]: r for r in L}


def rua(linhas):
    """Porcentagens entre as moradias com resposta. Variáveis V05001 a V05033 do dicionário do IBGE."""
    v = lambda i: sum(num(r["V05%03d" % i]) for r in linhas)
    if not v(0):
        return None
    p = lambda a, *t: round(100 * sum(v(i) for i in a) / (sum(v(i) for i in t[0]) or 1), 1)
    return {"n": int(v(0)), "calcada": p([21], [21, 22]), "rampa": p([27], [27, 28]), "livre": p([25], [24, 25]),
            "bueiro": p([9], [9, 10]), "pavimento": p([6], [6, 7]), "luz": p([12], [12, 13]), "onibus": p([15], [15, 16]),
            "arvore": p([31, 32, 33], [30, 31, 32, 33]),
            "via": [p([1], [1, 2, 3]), p([2], [1, 2, 3]), p([3], [1, 2, 3])]}


def vista(I, u):
    """Centro [lat, lon] e raio em km do trecho que contém a maior parte da área urbanizada do distrito."""
    (s, w), (n, e) = I["bounds"]
    y, x = np.nonzero(u)
    y0, y1 = np.percentile(y, [4, 96])
    x0, x1 = np.percentile(x, [4, 96])
    km = max((y1 - y0) * (n - s) / I["h"] * 110.7, (x1 - x0) * (e - w) / I["w"] * 104.4) / 2
    return [round(float(n - (y0 + y1) / 2 * (n - s) / I["h"]), 4), round(float(w + (x0 + x1) / 2 * (e - w) / I["w"]), 4),
            round(float(max(km * 1.25, 1.2)), 1)]


def main():
    dist = json.loads((RAIZ / "dados" / "distritos.json").read_text(encoding="utf-8"))["distritos"]
    with open(RAIZ / "dados" / "populacao_distritos.csv", encoding="utf-8-sig") as f:
        pop = {r["distrito"].replace("Ouro Preto (Sede)", "Sede"): r for r in csv.DictReader(f)}
    I, U = urbano()
    Z = zonas(I, dist)
    U &= Z > 0
    (s, w), (n, e) = I["bounds"]
    ha = (e - w) / I["w"] * 111320 * np.cos(np.radians(20.39)) * (n - s) / I["h"] * 110700 / 1e4
    anos = I["anos"]
    desde = np.cumprod(U[::-1], 0, dtype=np.uint8)[::-1].sum(0)            # anos seguidos como urbana, até o último
    idade = np.where(desde > 0, len(anos) + 1 - desde, 0).astype(np.uint8)
    (RAIZ / "assets" / "urbanizacao").mkdir(exist_ok=True)
    Image.fromarray(idade, "L").save(RAIZ / "assets" / "urbanizacao" / "idade.png", optimize=True)

    esp = {}                                                               # moradias por espécie
    for r in sidra(f"t/1310/n10/in%20n6%20{OP}/v/617/p/2000,2010/c3/all/c1/0") + sidra(f"t/1310/n6/{OP}/v/617/p/2000,2010/c3/all/c1/0"):
        nome = r["D4N"].split(" - ")[-1]
        if nome in ("ocupado", "uso ocasional", "vago", "fechado"):
            d = "Município" if r["D1C"] == OP else r["D1C"]
            esp.setdefault(d, {}).setdefault(r["D3N"], {})[nome.replace("uso ", "")] = int(num(r["V"]))
    quarto = {r["D4N"]: int(num(r["V"])) for r in sidra(f"t/4711/n6/{OP}/v/617/p/2022/c3/all")}
    mg = {r["D4N"]: int(num(r["V"])) for r in sidra("t/4711/n3/31/v/617/p/2022/c3/all")}
    oc = {}
    for loc, k in ((f"n6/{OP}", "op"), ("n3/31", "mg")):
        x = {r["D5N"]: num(r["V"]) for r in sidra(f"t/9928/{loc}/v/381/p/2022/c137/0/c63/all/c125/0")}
        oc[k] = {a: round(100 * x[b] / x["Total"], 1) for a, b in (("propria", "Próprio de algum morador"), ("alugada", "Alugado"), ("cedida", "Cedido ou emprestado"))}

    bas = tabela(AGR + "Agregados_por_Distrito_csv/Agregados_por_distritos_basico_BR_20260520.zip")
    ed = tabela(ENT + "Agregados_por_Distrito_csv/Agregados_por_distritos_entorno_domic%c3%adlios_BR.zip")
    em = tabela(ENT + "Agregados_por_Municipio_csv/Agregados_por_municipios_entorno_domic%c3%adlios_BR.zip")

    saida = []
    for i, x in enumerate(dist, 1):
        p = pop[x["nome"]]
        c = p["codigo_ibge"]
        b = bas[c]
        part, ocup = int(num(b["V0003"])), int(num(b["V0007"]))
        m = {a: v for a, v in esp.get(c, {}).items() if v.get("ocupado")}     # sem o ano em que o distrito não existia
        saida.append({"nome": x["nome"], "vista": vista(I, U[-1] & (Z == i)), "geo": x["geo"],
                      "urb": [round(float(v), 1) for v in (U[:, Z == i].sum(1) * ha)],
                      "pop": {a: int(p["pop_" + a]) for a in ("2000", "2010", "2022") if p["pop_" + a]},
                      "mor": {**m, "2022": {"ocupado": ocup, "sem": part - ocup}},
                      "rua": rua([ed[c]]) if c in ed else None})
    M = esp["Município"]
    M["2022"] = {"ocupado": quarto["Particular permanente ocupado"], "ocasional": quarto["Particular permanente não ocupado - uso ocasional"],
                 "vago": quarto["Particular permanente não ocupado - vago"]}
    tot = lambda q: q["Particular permanente"]
    J = {"anos": anos, "ha_celula": round(float(ha), 5), "bounds": I["bounds"],
         "municipio": {"urb": [round(float(v), 1) for v in U.sum((1, 2)) * ha],
                       "pop": {a: sum(d["pop"].get(a, 0) for d in saida) for a in ("2000", "2010", "2022")},
                       "mor": M, "condicao": oc["op"], "rua": rua([em[OP]])},
         "minas": {"ocasional_pct": round(100 * mg["Particular permanente não ocupado - uso ocasional"] / tot(mg), 1),
                   "vago_pct": round(100 * mg["Particular permanente não ocupado - vago"] / tot(mg), 1), "condicao": oc["mg"],
                   "rua": rua([r for k, r in em.items() if k.startswith("31")])},
         "distritos": saida}
    (RAIZ / "dados" / "urbanizacao.json").write_text(json.dumps(J, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print("urbanizada", J["municipio"]["urb"][0], J["municipio"]["urb"][-1], "| moradias", M, "| distritos", len(saida))


if __name__ == "__main__":
    main()
