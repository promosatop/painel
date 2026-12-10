"""Exploração temporária (será apagado)."""
import json, urllib.request, urllib.parse, sys
sys.path.insert(0, "scripts")
UA = {"User-Agent": "PromoSAT-OP painel (UFOP; github.com/promosatop/painel)", "Content-Type": "application/json"}
def get(u, data=None, t=180):
    with urllib.request.urlopen(urllib.request.Request(u, data=data, headers=UA), timeout=t) as r: return r.read()
def J(u, data=None): return json.loads(get(u, data))
def tenta(n, f):
    print("=====", n)
    try: f()
    except Exception as e: print("ERRO", repr(e)[:400])
def mun():
    for nome in ["Congonhas", "Ouro Branco", "Nova Lima", "Itabira", "Mariana", "Itabirito", "Ouro Preto"]:
        d = J("https://servicodados.ibge.gov.br/api/v1/localidades/estados/31/municipios")
        print(" ", nome, [x["id"] for x in d if x["nome"] == nome])
tenta("mun", mun)
def dca():
    u = "https://apidatalake.tesouro.gov.br/ords/siconfi/tt/dca?" + urllib.parse.urlencode({"an_exercicio": 2024, "no_anexo": "DCA-Anexo I-C", "id_ente": 3146107})
    it = J(u)["items"]
    for x in it:
        if x["coluna"] == "Receitas Brutas Realizadas" and (str(x["cod_conta"]).startswith("RO1.0") or "1.7.1.2.51" in str(x["cod_conta"]) or "Correntes" in x["conta"] or "1.7.1.3" in str(x["cod_conta"]) or "ICMS" in x["conta"]):
            print("  ", x["cod_conta"], "|", x["conta"][:90], "|", x["valor"])
    print("  colunas", sorted({x["coluna"] for x in it}))
tenta("dca", dca)
def cempre():
    m = J("https://servicodados.ibge.gov.br/api/v3/agregados/6450/metadados")
    print("  ", m["nome"], m["periodicidade"], [ (v["id"], v["nome"]) for v in m["variaveis"]])
    cl = m["classificacoes"][0]; print("  cl", cl["id"], [(c["id"], c["nome"][:30]) for c in cl["categorias"]][:30])
    lista = J("https://servicodados.ibge.gov.br/api/v3/agregados?pesquisa=CL")
    for g in lista:
        for t in g["agregados"]:
            if "CNAE 2.0" in t["nome"] and "seção" in t["nome"].lower(): print("   T", t["id"], t["nome"][:150])
tenta("cempre", cempre)
def comex():
    body = {"flow": "export", "monthDetail": False, "period": {"from": "2022-01", "to": "2024-12"},
            "filters": [{"filter": "city", "values": [3146107]}], "details": ["city", "chapter"], "metrics": ["metricFOB"]}
    for u in ["https://api-comexstat.mdic.gov.br/cities", "https://api-comexstat.mdic.gov.br/general/cities"]:
        try:
            d = J(u, json.dumps(body).encode()); print("  ", u, json.dumps(d, ensure_ascii=False)[:1500])
        except Exception as e:
            print("  ", u, "ERRO", repr(e)[:300])
            try: print(e.read()[:500])
            except Exception: pass
    try:
        d = J("https://api-comexstat.mdic.gov.br/cities/filters"); print("  filtros", json.dumps(d, ensure_ascii=False)[:800])
    except Exception as e: print("  filtros ERRO", repr(e)[:200])
tenta("comex", comex)
