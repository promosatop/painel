"""Exploração temporária (será apagado)."""
import json, urllib.request, urllib.parse, io, zipfile, csv
UA = {"User-Agent": "PromoSAT-OP painel (UFOP; github.com/promosatop/painel)"}
def get(u, data=None, t=600):
    with urllib.request.urlopen(urllib.request.Request(u, data=data, headers=UA), timeout=t) as r: return r.read()
def tenta(n, f):
    print("=====", n)
    try: f()
    except Exception as e: print("ERRO", repr(e)[:300])
def cnes():
    b = get("https://s3.sa-east-1.amazonaws.com/ckan.saude.gov.br/CNES/cnes_estabelecimentos.zip")
    z = zipfile.ZipFile(io.BytesIO(b)); print(" ", z.namelist(), len(b) // 1e6, "MB")
    nm = z.namelist()[0]; t = z.read(nm).decode("latin-1"); ls = t.splitlines(); print(" cab", ls[0][:900])
    op = [l for l in ls if ";314610;" in l or ";\"314610\";" in l]; print(" OP", len(op)); print("\n".join(op[:3])[:1500])
tenta("cnes", cnes)
def ckan():
    for q in ["escolas", "escolas estaduais", "censo escolar"]:
        d = json.loads(get("https://dados.mg.gov.br/api/3/action/package_search?rows=8&q=" + urllib.parse.quote(q)))
        for p in d["result"]["results"]:
            print(" PKG", p["name"], "|", p["title"][:80], "|", [ (r.get("format"), (r.get("name") or "")[:50]) for r in p["resources"][:5]])
tenta("ckan_mg", ckan)
def opensus():
    d = json.loads(get("https://opendatasus.saude.gov.br/api/3/action/package_search?rows=5&q=cnes"))
    for p in d["result"]["results"]:
        print(" PKG", p["name"], "|", [ (r.get("format"), r.get("url")[:120]) for r in p["resources"][:6]])
tenta("opendatasus", opensus)
