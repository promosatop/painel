"""Ficha dos Distritos: gera dados/distritos.json a partir de arquivos que já estão no repositório.

Para cada um dos 13 distritos, a sede incluída (limites de dados/mapa_mineracao.json):
- população de 1991 a 2022 (dados/populacao_distritos.csv) e, do Censo 2022 por setor censitário (setores
  inteiros do distrito, sem repartição): domicílios, cor ou raça, renda do responsável e parte urbana;
- cobertura do solo em 1985 e no ano mais recente (MapBiomas), inclusive mineração;
- unidades de saúde do SUS, unidades de conservação, perímetros de tombamento, atrativos naturais,
  setores do PMRR, indicações da Câmara por tema e trabalhos da UFOP sobre o distrito.
Também grava a referência do município (todos os distritos) para a comparação "distrito x município". Não há ranking.

Rodar depois de atualizar qualquer uma dessas bases:  python scripts/gerar_distritos.py
Requer: shapely, pyproj, numpy, pillow (não faz parte do workflow automático).
"""
import collections
import csv
import json
import os
import sys
from datetime import date

import numpy as np
from PIL import Image
from pyproj import Transformer
from shapely.geometry import MultiPolygon, Point, Polygon, shape
from shapely.ops import unary_union

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gerar_bairros_sede import DADOS, RAIZ, amostra_raster, chave, ler_csv, ler_json, num, utm  # noqa: E402

X0, Y1 = 611417.6557, 7770041.8566  # origem da grade de 25 m usada em mapa_mineracao.json e mapa_ucs_municipais.json
_GEO = Transformer.from_crs(31983, 4326, always_xy=True)
TIPO_ATR = {"cachoeira": "cachoeiras", "mirante": "mirantes", "pico": "picos", "poco": "poços", "gruta": "grutas"}


def grade(anel, fator=1):
    """Decodifica um anel em deltas da grade de 25 m (fator 5: grade de 5 m) para lon/lat."""
    pts = [[anel[0], anel[1]]]
    for i in range(2, len(anel), 2):
        pts.append([pts[-1][0] + anel[i], pts[-1][1] + anel[i + 1]])
    xs = [X0 + p[0] / fator * 25 for p in pts]
    ys = [Y1 - p[1] / fator * 25 for p in pts]
    lon, lat = _GEO.transform(xs, ys)
    return list(zip(lon, lat))


def poligono(aneis, fator=1):
    return Polygon(grade(aneis[0], fator), [grade(a, fator) for a in aneis[1:]]).buffer(0)


def nomes_tomb(nomes):
    """Nomes legíveis dos perímetros de tombamento, sem os de entorno; as poligonais por grau viram uma só."""
    out = set()
    for n in nomes:
        if "entorno" in n.lower():
            continue
        if n == "Perímetro de Tombamento IPHAN":
            out.add("Conjunto arquitetônico e urbanístico de Ouro Preto (Iphan)")
            continue
        if n.lower().startswith("poligonal de tombamento"):
            out.add("Conjunto urbano tombado do distrito")
            continue
        for pre in ("Perímetro de Tombamento ", "Perímetro Tombamento ", "Perímetro Tombado ", "Perímetro ", "Parímetro "):
            if n.startswith(pre):
                n = n[len(pre):]
                break
        out.add("Núcleo histórico (Prefeitura, 1931)" if n == "PMOP Núcleo Histórico 1931" else n)
    return sorted(out)


def main():
    mm = ler_json("mapa_mineracao.json")
    dist = {}
    for d in mm["distritos"]:
        partes = [Polygon(grade(a)) for a in d["p"]]
        dist[d["nome"]] = unary_union([q.buffer(0) for q in partes])
    nomes = ["Sede"] + sorted(n for n in dist if n != "Sede")
    # a sede aparece com outro nome em cada base
    NOME_SEDE, POP_SEDE, CENSO_SEDE = "Sede", "Ouro Preto (Sede)", "Ouro Preto"

    pop = {r["distrito"]: r for r in ler_csv("populacao_distritos.csv")}
    censo = ler_csv("setores_censo2022_op.csv")
    cen = collections.defaultdict(collections.Counter)
    for c in censo:
        nm = c["NM_DIST"]
        o = cen[nm]
        v = lambda k: num(c.get(k)) or 0
        o["pessoas"] += v("v0001"); o["dom_part"] += v("v0003"); o["dom_ocup"] += v("v0007")
        o["branca"] += v("V01317"); o["preta"] += v("V01318"); o["parda"] += v("V01320")
        if c.get("SITUACAO") == "Urbana":
            o["urbana"] += v("v0001")
        rm = num(c.get("V06004"))
        if rm:
            o["renda_x"] += rm * v("V06001"); o["renda_w"] += v("V06001")

    uso = ler_json("uso_solo.json")
    cores = {c["nome"]: c["cor"] for c in uso["classes"]}
    rasters = {}
    for ano in (uso["inicial"], uso["recente"]):
        a = uso["anos"][ano]
        rasters[ano] = (np.array(Image.open(os.path.join(RAIZ, a["png"])).convert("RGBA")), a["bounds"])

    saude = ler_json("mapa_saude.json")["features"]
    atr = ler_json("mapa_atrativos.json")
    rest = ler_json("mapa_restricoes_area.json")
    ucs = [(u["nome"], "municipal", unary_union([poligono(p, 5) for p in u["p"]])) for u in ler_json("mapa_ucs_municipais.json")]
    ucs += [(u["nome"], {"est": "estadual", "fed": "federal", "rppn": "RPPN"}[k], shape(u["g"]).buffer(0)) for k in ("est", "fed", "rppn") for u in rest[k]]
    pm = ler_json("mapa_pmop_ficha.json")
    tomb = [(t["nome"], shape(t["g"]).buffer(0)) for k in ("tfe", "tes", "tmu") for t in pm["camadas"].get(k, [])]
    pmr = pm["camadas"]["pmr"]

    ind, ind_per = collections.defaultdict(collections.Counter), collections.defaultdict(collections.Counter)
    for r in ler_csv("indicacoes_bairros.csv"):
        if r["tipo_local"] in ("distrito", "bairro"):
            loc = chave(r["local"]) if r["tipo_local"] == "distrito" else "SEDE"  # bairros da Câmara são todos da sede
            ind[loc][r["tema"]] += int(r["indicacoes"])
            ind_per[loc][r["periodo"]] += int(r["indicacoes"])

    cu = ler_json("conhecimento_ufop.json")
    slug_nome = {k: chave(v[0]) for k, v in cu["locais"].items() if v[1] == "distrito"}
    slug_nome["sede"] = "SEDE"
    trab = collections.defaultdict(list)
    for t in cu["t"]:
        ds = {cu["dist"].get(l) for l in (t[9] or "").split()} - {None}
        for d in ds:
            if d in slug_nome and t[10] != "m":
                trab[slug_nome[d]].append({"ano": t[2], "tipo": t[3], "titulo": t[4], "fonte": t[0], "handle": t[1]})

    # Distritos que perderam território para um distrito novo: a variação da população parte do primeiro Censo já
    # com os limites atuais. Lavras Novas saiu da Sede (Cruz, UFMG, 2013); Santo Antônio do Salto, de Santa Rita (IFMG).
    desmembrados = {NOME_SEDE: ("Lavras Novas", "2010"), "Santa Rita de Ouro Preto": ("Santo Antônio do Salto", "2000")}
    mil = lambda v: f"{v:,}".replace(",", ".")
    saida = []
    tot = collections.Counter()
    for o in cen.values():
        for k, v in o.items():
            tot[k] += v
    for nome in nomes:
        g = dist[nome]
        k = chave(nome)
        o = cen[CENSO_SEDE if nome == NOME_SEDE else nome]
        p = pop[POP_SEDE if nome == NOME_SEDE else nome]
        area = utm(g).area / 1e6
        u0, _ = amostra_raster(g, *rasters[uso["inicial"]], cores)
        u1, _ = amostra_raster(g, *rasters[uso["recente"]], cores)
        uc = []
        for n, tipo, ug in ucs:
            if ug.intersects(g):
                f = ug.intersection(g).area / g.area
                if f >= 0.001:
                    uc.append({"nome": n, "tipo": tipo, "frac": round(f, 3)})
        uc.sort(key=lambda x: -x["frac"])
        base = {}
        if nome in desmembrados:
            novo, ano = desmembrados[nome]
            q = pop[novo]
            ini, fim = int(p["pop_1991"]), int(p["pop_2022"]) + int(q["pop_2022"])
            ate = "Em 1991" if ano == "2000" else "Em 1991 e 2000"
            base = {"pop_base": ano, "pop_nota": f"{ate}, o número inclui os moradores de {novo}, que depois virou distrito. Por isso, a variação "
                    f"é contada desde {ano}. Somados os dois distritos, eram {mil(ini)} moradores em 1991 e {mil(fim)} em 2022 "
                    f"({'+' if fim > ini else '−'}{abs(fim / ini - 1) * 100:.0f}%)."}
        simp = g.simplify(0.0004)
        geo = [[[round(x, 4), round(y, 4)] for x, y in q.exterior.coords] for q in ([simp] if simp.geom_type == "Polygon" else simp.geoms)]
        c = g.representative_point()
        saida.append({
            "nome": "Sede" if nome == NOME_SEDE else nome, "sede": nome == NOME_SEDE, "area_km2": round(area, 1), "centro": [round(c.y, 5), round(c.x, 5)],
            "pop": {a: int(p[f"pop_{a}"]) for a in ("1991", "2000", "2010", "2022") if p[f"pop_{a}"]},  # distritos criados depois ficam sem os anos anteriores
            **base,
            "pessoas": round(o["pessoas"]), "urbana": round(o["urbana"]), "dom_part": round(o["dom_part"]), "dom_ocup": round(o["dom_ocup"]),
            "branca": round(o["branca"]), "preta": round(o["preta"]), "parda": round(o["parda"]),
            "renda_resp": round(o["renda_x"] / o["renda_w"]) if o["renda_w"] else None,
            "uso_inicial": {kk: round(v, 3) for kk, v in u0.items()}, "uso_recente": {kk: round(v, 3) for kk, v in u1.items()},
            "saude": [{"nome": f["properties"]["nome"].replace("Unidade Basica de Saude", "UBS"), "tipo": f["properties"]["tipo"]}
                      for f in saude if g.contains(shape(f["geometry"])) and "odontol" not in f["properties"]["nome"].lower()],
            "ucs": uc, "tombamento": nomes_tomb(n for n, tg in tomb if tg.intersects(g)),
            "atrativos": dict(collections.Counter(TIPO_ATR.get(a["tipo"], a["tipo"]) for a in atr["pontos"] if g.contains(Point(a["lon"], a["lat"])))),
            "trilhas": sum(1 for t in atr["trilhas"] if any(g.contains(Point(*pt)) for ln in t["linhas"] for pt in ln[:1])),
            "pmrr": dict(sorted(collections.Counter(s["r"] for s in pmr if chave(s.get("reg", "")).endswith(k)).items())),
            "indicacoes": dict(ind[k].most_common()), "indicacoes_periodo": dict(sorted(ind_per[k].items())),
            "ufop": sorted(trab[k], key=lambda t: t["ano"], reverse=True), "geo": geo})
    mun = {kk: round(tot[kk]) for kk in ("pessoas", "urbana", "dom_part", "dom_ocup", "branca", "preta", "parda")}
    mun["renda_resp"] = round(tot["renda_x"] / tot["renda_w"])
    pm_ = {a: sum(int(r[f"pop_{a}"] or 0) for r in pop.values()) for a in ("1991", "2000", "2010", "2022")}
    mun["pop"] = pm_
    gm = unary_union(list(dist.values()))
    u1, _ = amostra_raster(gm, *rasters[uso["recente"]], cores)
    mun["uso_recente"] = {kk: round(v, 3) for kk, v in u1.items()}
    out = {"gerado": date.today().isoformat(), "ano_uso_inicial": uso["inicial"], "ano_uso_recente": uso["recente"], "municipio": mun,
           "distritos": saida}
    with open(os.path.join(DADOS, "distritos.json"), "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    print(f"{len(saida)} distritos; município {mun['pessoas']} moradores no Censo 2022")


if __name__ == "__main__":
    main()
