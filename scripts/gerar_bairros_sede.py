"""Ficha dos Bairros da Sede: gera dados/bairros_sede.json a partir de arquivos que já estão no repositório.

Para cada um dos 40 bairros oficiais da sede (Prefeitura, SMDUH 2021, em dados/mapa_pmop_ficha.json):
- moradores, domicílios, cor ou raça e renda do responsável (Censo 2022, setores censitários), repartidos entre
  bairros pela proporção de endereços do CNEFE 2022 de cada setor que cai no bairro;
- cobertura do solo em 1985 e no ano mais recente (MapBiomas, rasters de dados/uso_solo.json);
- unidades de saúde no bairro e UBS mais próxima (dados/mapa_saude.json);
- perímetros de tombamento, setores do PMRR (contados pelo ponto interno de cada setor) e atrativos naturais;
- indicações da Câmara por tema (dados/indicacoes_bairros.csv) e trabalhos da UFOP (dados/conhecimento_ufop.json).
Também grava a referência da sede (soma dos 40 bairros) para a comparação "bairro x sede". Não há ranking.

Rodar depois de atualizar qualquer uma dessas bases:  python scripts/gerar_bairros_sede.py
Requer: shapely, pyproj, numpy, pillow (não faz parte do workflow automático).
"""
import collections
import csv
import json
import os
import re
import unicodedata
from datetime import date

import numpy as np
from PIL import Image
from pyproj import Transformer
from shapely import contains_xy
from shapely.geometry import Point, shape
from shapely import transform as _tf

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DADOS = os.path.join(RAIZ, "dados")
_UTM = Transformer.from_crs(4326, 31983, always_xy=True)


def utm(g):
    return _tf(g, lambda c: np.column_stack(_UTM.transform(c[:, 0], c[:, 1])))
NOMES = {"ANTONIO DIAS": "Antônio Dias", "MORRO SAO SEBASTIAO": "Morro São Sebastião", "VILA OPERARIA": "Vila Operária",
         "XIII DE MAIO": "XIII de Maio"}


def ler_json(nome):
    with open(os.path.join(DADOS, nome), encoding="utf-8") as f:
        return json.load(f)


def ler_csv(nome):
    with open(os.path.join(DADOS, nome), encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def chave(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    return re.sub(r"\s+", " ", s.upper()).strip()


def nome_bonito(n):
    if n in NOMES:
        return NOMES[n]
    s = " ".join(w.capitalize() for w in n.lower().split())
    for p in ("Da", "De", "Do", "Das", "Dos"):
        s = s.replace(f" {p} ", f" {p.lower()} ")
    return s


def num(x):
    try:
        return float(str(x).replace(",", "."))
    except (TypeError, ValueError):
        return None


def rgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def amostra_raster(g, im, bounds, cores, transp_min=1):
    """Conta pixels do raster (RGBA, em graus) cujo centro cai no polígono, pela cor mais próxima da legenda."""
    (s, w), (n, e) = bounds
    H, W = im.shape[:2]
    minx, miny, maxx, maxy = g.bounds
    c0, c1 = max(int((minx - w) / (e - w) * W), 0), min(int((maxx - w) / (e - w) * W) + 1, W)
    r0, r1 = max(int((n - maxy) / (n - s) * H), 0), min(int((n - miny) / (n - s) * H) + 1, H)
    cc, rr = np.meshgrid(np.arange(c0, c1), np.arange(r0, r1))
    xs, ys = w + (cc + .5) / W * (e - w), n - (rr + .5) / H * (n - s)
    dentro = contains_xy(g, xs, ys)
    px = im[r0:r1, c0:c1][dentro].astype(int)
    total = len(px)
    px = px[px[:, 3] >= transp_min]
    if not total:
        return {}, 0
    paleta = np.array([rgb(c) for c in cores.values()])
    idx = ((px[:, None, :3] - paleta[None]) ** 2).sum(-1).argmin(1)
    cont = collections.Counter(np.array(list(cores))[idx])
    return {k: v / total for k, v in cont.items()}, total


def main():
    pm = ler_json("mapa_pmop_ficha.json")
    bairros = [(b["nome"], shape(b["g"]).buffer(0)) for b in pm["camadas"]["bai"]]

    # endereços do CNEFE (pesos para repartir setores entre bairros)
    cn = ler_json("enderecos_cnefe.json")
    pts = np.array([(p[1] / 1e5 - 43.94, p[2] / 1e5 - 20.64) for _, _, L in cn["ruas"] for p in L])

    censo = {r["CD_SETOR"]: r for r in ler_csv("setores_censo2022_op.csv")}
    setores = []
    for f in ler_json("mapa_setores_censitarios.json")["features"]:
        g = shape(f["geometry"]).buffer(0)
        minx, miny, maxx, maxy = g.bounds
        cand = np.where((pts[:, 0] >= minx) & (pts[:, 0] <= maxx) & (pts[:, 1] >= miny) & (pts[:, 1] <= maxy))[0]
        setores.append((f["properties"]["setor"].rstrip("P"), g, cand[contains_xy(g, pts[cand, 0], pts[cand, 1])]))

    def reparte(bg):
        """[(setor, fração do setor dentro do bairro)], pela proporção de endereços; pela área se o setor tem poucos."""
        out = []
        for cod, g, ins in setores:
            if not g.intersects(bg):
                continue
            inter = g.intersection(bg).area / g.area
            if inter < 1e-4:
                continue
            fr = contains_xy(bg, pts[ins, 0], pts[ins, 1]).sum() / len(ins) if len(ins) >= 5 else inter
            if fr > 0.005:
                out.append((cod, fr))
        return out

    uso = ler_json("uso_solo.json")
    cores_uso = {c["nome"]: c["cor"] for c in uso["classes"]}
    rasters = {}
    for ano in (uso["inicial"], uso["recente"]):
        a = uso["anos"][ano]
        rasters[ano] = (np.array(Image.open(os.path.join(RAIZ, a["png"])).convert("RGBA")), a["bounds"])

    saude = ler_json("mapa_saude.json")["features"]
    # unidades de atenção básica; a clínica odontológica aparece no CNES com tipo de UBS e fica de fora
    ubs = [f for f in saude if f["properties"].get("grupo") == "basica" and "odontol" not in f["properties"]["nome"].lower()]
    atr = ler_json("mapa_atrativos.json")["pontos"]
    pmr = [(p, shape(p["g"]).representative_point()) for p in pm["camadas"]["pmr"]]
    tomb = [(t["nome"], shape(t["g"]).buffer(0)) for k in ("tfe", "tes", "tmu") for t in pm["camadas"].get(k, [])]

    ind, ind_per = collections.defaultdict(collections.Counter), collections.defaultdict(collections.Counter)
    for r in ler_csv("indicacoes_bairros.csv"):
        if r["tipo_local"] == "bairro":
            ind[chave(r["local"])][r["tema"]] += int(r["indicacoes"])
            ind_per[chave(r["local"])][r["periodo"]] += int(r["indicacoes"])

    cu = ler_json("conhecimento_ufop.json")
    lugar_bairro = {k: chave(v[0]) for k, v in cu["locais"].items() if v[1] == "bairro"}
    trabalhos = collections.defaultdict(list)
    for t in cu["t"]:
        for l in (t[9] or "").split():
            if l in lugar_bairro:
                trabalhos[lugar_bairro[l]].append({"ano": t[2], "tipo": t[3], "titulo": t[4], "fonte": t[0], "handle": t[1]})

    def bonito_saude(n):
        return n.replace("Unidade Basica de Saude", "UBS")

    saida, soma, uso_a, uso_b, area_tot = [], collections.Counter(), collections.Counter(), collections.Counter(), 0
    for nome, bg in bairros:
        area = utm(bg).area / 1e6
        o = collections.Counter()
        rep = reparte(bg)
        for cod, fr in rep:
            c = censo.get(cod)
            if not c:
                continue
            v = lambda k: (num(c.get(k)) or 0) * fr
            o["pessoas"] += v("v0001"); o["dom_part"] += v("v0003"); o["dom_ocup"] += v("v0007")
            o["branca"] += v("V01317"); o["preta"] += v("V01318"); o["parda"] += v("V01320")
            rm = num(c.get("V06004"))
            if rm:
                o["renda_x"] += rm * v("V06001"); o["renda_w"] += v("V06001")
        u0, _ = amostra_raster(bg, *rasters[uso["inicial"]], cores_uso)
        u1, _ = amostra_raster(bg, *rasters[uso["recente"]], cores_uso)
        bu = utm(bg)
        no_bairro = [f["properties"] for f in saude if bg.contains(shape(f["geometry"]))]
        prox = min(ubs, key=lambda f: utm(shape(f["geometry"])).distance(bu))
        dprox = utm(shape(prox["geometry"])).distance(bu)
        tb = {n: round(g.intersection(bg).area / bg.area, 3) for n, g in tomb if g.intersects(bg)}
        tb = {n: f for n, f in tb.items() if f >= 0.01}
        pr = collections.Counter(p["r"] for p, pt in pmr if bg.contains(pt))
        c = bg.representative_point()
        simp = bg.simplify(0.00004)
        geo = [[[round(x, 5), round(y, 5)] for x, y in p.exterior.coords] for p in ([simp] if simp.geom_type == "Polygon" else simp.geoms)]
        k = chave(nome)
        saida.append({
            "id": nome, "nome": nome_bonito(nome), "area_km2": round(area, 3), "centro": [round(c.y, 5), round(c.x, 5)],
            "setores": len(rep), "pessoas": round(o["pessoas"]), "dom_part": round(o["dom_part"]), "dom_ocup": round(o["dom_ocup"]),
            "branca": round(o["branca"]), "preta": round(o["preta"]), "parda": round(o["parda"]),
            "renda_resp": round(o["renda_x"] / o["renda_w"]) if o["renda_w"] else None,
            "uso_inicial": {k2: round(v, 3) for k2, v in u0.items()}, "uso_recente": {k2: round(v, 3) for k2, v in u1.items()},
            "saude": [{"nome": bonito_saude(p["nome"]), "tipo": p["tipo"]} for p in no_bairro if "odontol" not in p["nome"].lower()],
            "ubs_proxima": {"nome": bonito_saude(prox["properties"]["nome"]), "dist_m": round(dprox)},
            "tombamento": tb, "pmrr": dict(sorted(pr.items())),
            "atrativos": [{"tipo": a["tipo"], "nome": a["nome"]} for a in atr if bg.contains(Point(a["lon"], a["lat"]))],
            "indicacoes": dict(ind[k].most_common()), "indicacoes_periodo": dict(sorted(ind_per[k].items())),
            "ufop": sorted(trabalhos[k], key=lambda t: t["ano"], reverse=True), "geo": geo})
        for kk in ("pessoas", "dom_part", "dom_ocup", "branca", "preta", "parda", "renda_x", "renda_w"):
            soma[kk] += o[kk]
        for kk, v in u0.items():
            uso_a[kk] += v * area
        for kk, v in u1.items():
            uso_b[kk] += v * area
        area_tot += area
    saida.sort(key=lambda b: chave(b["nome"]))
    sede = {k: round(soma[k]) for k in ("pessoas", "dom_part", "dom_ocup", "branca", "preta", "parda")}
    sede.update(renda_resp=round(soma["renda_x"] / soma["renda_w"]), area_km2=round(area_tot, 2),
                uso_inicial={k: round(v / area_tot, 3) for k, v in uso_a.items()}, uso_recente={k: round(v / area_tot, 3) for k, v in uso_b.items()})
    out = {"gerado": date.today().isoformat(), "ano_uso_inicial": uso["inicial"], "ano_uso_recente": uso["recente"],
           "fontes": {"limites": "Prefeitura de Ouro Preto, SMDUH (2021), via IDE-OP",
                      "censo": "IBGE, Censo Demográfico 2022, agregados por setor censitário; repartição por bairro pelo PromoSAT-OP com o CNEFE 2022",
                      "uso": uso["fonte"]},
           "sede": sede, "bairros": saida}
    with open(os.path.join(DADOS, "bairros_sede.json"), "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    print(f"{len(saida)} bairros; {sede['pessoas']} moradores na soma")


if __name__ == "__main__":
    main()
