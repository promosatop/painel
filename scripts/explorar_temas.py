"""Exploração temporária de fontes (será apagado)."""
import json, re, urllib.request, urllib.parse, subprocess, os, html
UA = {"User-Agent": "PromoSAT-OP painel (UFOP; github.com/promosatop/painel)"}
def get(u, t=120):
    with urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=t) as r: return r.read()
def J(u): return json.loads(get(u))
def tenta(nome, f):
    print("=====", nome)
    try: f()
    except Exception as e: print("ERRO", repr(e)[:300])
A = "https://dadosabertos.aneel.gov.br/api/3/action/"
def aneel():
    for q in ["geração distribuída", "siga"]:
        d = J(A + "package_search?rows=8&q=" + urllib.parse.quote(q))
        for p in d["result"]["results"]:
            print(" PKG", p["name"], "|", p["title"])
            for r in p["resources"][:12]:
                print("   RES", r["id"], r.get("format"), r.get("datastore_active"), r.get("name"), r.get("url")[:120])
tenta("aneel", aneel)
def aneel_ds():
    d = J(A + "package_search?rows=3&q=" + urllib.parse.quote("empreendimentos geração distribuída"))
    for p in d["result"]["results"]:
        for r in p["resources"]:
            if r.get("datastore_active"):
                x = J(A + "datastore_search?limit=1&resource_id=" + r["id"])
                print(" DS", r["id"], r["name"], "total", x["result"].get("total"), [f["id"] for f in x["result"]["fields"]][:40])
                print("  ex", json.dumps(x["result"]["records"][:1], ensure_ascii=False)[:600])
                for filt in [{"SigUF": "MG", "NomMunicipio": "Ouro Preto"}, {"CodMunicipioIbge": "3146107"}]:
                    try:
                        y = J(A + "datastore_search?limit=1&resource_id=" + r["id"] + "&filters=" + urllib.parse.quote(json.dumps(filt)))
                        print("  filtro", filt, "total", y["result"].get("total"))
                    except Exception as e: print("  filtro", filt, "ERRO", repr(e)[:150])
tenta("aneel_ds", aneel_ds)
def seeg():
    for u in ["https://seeg.eco.br/dados/", "https://seeg.eco.br/?p=3882", "https://seeg.eco.br/en/download/"]:
        try:
            t = get(u).decode("utf-8", "ignore")
            links = sorted(set(re.findall(r'href="([^"]+)"', t)))
            print(" ", u, len(t)); [print("   ", l) for l in links if re.search(r"xlsx|csv|zip|drive|download|municip|dados", l, re.I)][:60]
        except Exception as e: print(" ", u, "ERRO", e)
tenta("seeg", seeg)
def gbif():
    g = J("https://servicodados.ibge.gov.br/api/v3/malhas/municipios/3146107?formato=application/vnd.geo%2Bjson&qualidade=minima")
    geom = g["features"][0]["geometry"]; c = geom["coordinates"]
    ring = c[0][0] if geom["type"] == "MultiPolygon" else c[0]
    print(" pontos", len(ring))
    step = max(1, len(ring) // 150); r = ring[::step]
    if r[0] != r[-1]: r.append(r[0])
    area = sum(r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1] for i in range(len(r) - 1))
    if area < 0: r = r[::-1]
    wkt = "POLYGON((" + ",".join(f"{x:.4f} {y:.4f}" for x, y in r) + "))"
    print(" wkt len", len(wkt))
    q = "https://api.gbif.org/v1/occurrence/search?limit=0&facet=iucnRedListCategory&facet=kingdom&facet=year&facetLimit=60&geometry=" + urllib.parse.quote(wkt)
    d = J(q); print(" count", d["count"])
    for f in d["facets"]: print("  ", f["field"], [(x["name"], x["count"]) for x in f["counts"]][:60])
    d = J("https://api.gbif.org/v1/occurrence/search?limit=0&facet=speciesKey&facetLimit=5&geometry=" + urllib.parse.quote(wkt))
    print(" especies (facet top)", d["facets"][0]["counts"][:5])
    # contar espécies distintas
    tot = 0; off = 0
    while True:
        d = J("https://api.gbif.org/v1/occurrence/search?limit=0&facet=speciesKey&facetLimit=1000&facetOffset=%d&geometry=%s" % (off, urllib.parse.quote(wkt)))
        n = len(d["facets"][0]["counts"]) if d["facets"] else 0; tot += n; off += 1000
        if n < 1000 or off > 20000: break
    print(" especies distintas", tot)
tenta("gbif", gbif)
def portarias():
    for nome, u in [("flora148", "https://www1.icmbio.gov.br/cepsul/images/stories/legislacao/Portaria/2020/P_mma_148_2022_altera_anexos_P_mma_443_444_445_2014_atualiza_especies_ameacadas_extincao.pdf"),
                    ("fauna1704", "https://www.gov.br/icmbio/pt-br/assuntos/biodiversidade/pan/saiba-mais/documentos-e-downloads/10-portaria-mma-no-1-704-de-16-de-junho-de-2026.pdf"),
                    ("peixes1667", "https://www.gov.br/icmbio/pt-br/assuntos/biodiversidade/pan/saiba-mais/documentos-e-downloads/9-portaria-gm_mma-no-1-667-de-27-de-abril-de-2026.pdf"),
                    ("p300", "https://www.icmbio.gov.br/cepsul/images/stories/legislacao/Portaria/2022/P_gm_mma_300_2022_reconhece_lista_nacional_spp_ameacadas_extincao.pdf")]:
        try:
            b = get(u, 180); open(nome + ".pdf", "wb").write(b)
            t = subprocess.run(["pdftotext", "-layout", nome + ".pdf", "-"], capture_output=True, text=True).stdout
            ls = [l for l in t.splitlines() if l.strip()]
            print(" ", nome, len(b), "bytes", len(ls), "linhas")
            for l in ls[40:52] + ls[-6:]: print("    |", l[:160])
        except Exception as e: print(" ", nome, "ERRO", repr(e)[:200])
tenta("portarias", portarias)
