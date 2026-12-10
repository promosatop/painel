"""Exploração temporária de fontes (será apagado)."""
import json, re, urllib.request, urllib.parse, os, io, csv, time
UA = {"User-Agent": "PromoSAT-OP painel (UFOP; github.com/promosatop/painel)"}
def get(u, t=300):
    with urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=t) as r: return r.read()
def J(u): return json.loads(get(u))
def tenta(nome, f):
    print("=====", nome)
    try: f()
    except Exception as e: print("ERRO", repr(e)[:300])
def gbif_ds():
    for q in ["ameaçadas de extinção", "lista nacional espécies ameaçadas", "threatened species Brazil", "CNCFlora", "Flora e Funga do Brasil", "Lista Vermelha Minas Gerais"]:
        d = J("https://api.gbif.org/v1/dataset/search?limit=8&q=" + urllib.parse.quote(q))
        for x in d["results"]: print(" ", q, "|", x["key"], x["type"], "|", x["title"][:110], "|", x.get("publishingOrganizationTitle", "")[:50])
tenta("gbif_ds", gbif_ds)
def siga():
    b = get("https://dadosabertos.aneel.gov.br/dataset/6d90b77c-c5f5-4d81-bdec-7bc619494bb9/resource/11ec447d-698d-4ab8-977f-b424d5deee6a/download/siga-empreendimentos-geracao.csv")
    t = b.decode("latin-1"); ls = t.splitlines(); print(" linhas", len(ls)); print(" ", ls[0][:500])
    for l in ls:
        if "Ouro Preto" in l or "OURO PRETO" in l: print("  OP:", l[:400])
tenta("siga", siga)
def gd():
    for u in ["https://dadosabertos.aneel.gov.br/dataset/5e0fafd2-21b9-4d5b-b622-40438d40aba2/resource/cd29f6eb-e08d-4db7-b6fb-ed6e3b682d27/download/empreendimento-geracao-distribuida.parquet"]:
        t0 = time.time(); b = get(u, 900); print(" baixado", len(b) // 1e6, "MB em", round(time.time() - t0), "s")
        import pyarrow.parquet as pq
        tb = pq.read_table(io.BytesIO(b)); print(" colunas", tb.column_names); print(" linhas", tb.num_rows)
        df = tb.to_pandas()
        col = [c for c in df.columns if "Munic" in c]; print(" cols munic", col)
        for c in col:
            sub = df[df[c].astype(str).str.contains("Ouro Preto|3146107", case=False, regex=True)]
            print("  ", c, len(sub))
            if len(sub): print(sub.head(3).to_dict("records"))
tenta("gd", gd)
def gbif_sp():
    g = J("https://servicodados.ibge.gov.br/api/v3/malhas/municipios/3146107?formato=application/vnd.geo%2Bjson&qualidade=intermediaria")
    geom = g["features"][0]["geometry"]; c = geom["coordinates"]; ring = c[0][0] if geom["type"] == "MultiPolygon" else c[0]
    print(" pontos", len(ring))
