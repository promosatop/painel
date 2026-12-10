"""Exploração temporária (será apagado)."""
import json, urllib.request, urllib.parse
UA = {"User-Agent": "PromoSAT-OP painel (UFOP; github.com/promosatop/painel)"}
def get(u, data=None, t=180):
    with urllib.request.urlopen(urllib.request.Request(u, data=data, headers=UA), timeout=t) as r: return r.read()
def tenta(n, f):
    print("=====", n)
    try: f()
    except Exception as e: print("ERRO", repr(e)[:300])
def cnes():
    d = json.loads(get("https://apidadosabertos.saude.gov.br/cnes/estabelecimentos?codigo_municipio=314610&limit=20&offset=0"))
    k = list(d.keys()); print(" chaves", k)
    est = d.get("estabelecimentos") or d.get("items") or []
    print(" n", len(est)); print(json.dumps(est[:1], ensure_ascii=False)[:1500])
    n, off = 0, 0
    while True:
        e = json.loads(get(f"https://apidadosabertos.saude.gov.br/cnes/estabelecimentos?codigo_municipio=314610&limit=20&offset={off}")).get("estabelecimentos", [])
        n += len(e); off += 20
        if len(e) < 20 or off > 2000: break
    print(" total", n)
tenta("cnes", cnes)
def tipos():
    d = json.loads(get("https://apidadosabertos.saude.gov.br/cnes/tipounidades")); print(json.dumps(d, ensure_ascii=False)[:1500])
tenta("tipos", tipos)
def osm():
    q = '[out:json][timeout:120];area["IBGE:GEOCODIGO"="3146107"]->.a;(node["amenity"~"school|kindergarten|college|university"](area.a);way["amenity"~"school|kindergarten|college|university"](area.a););out center tags;'
    d = json.loads(get("https://overpass-api.de/api/interpreter", data=urllib.parse.urlencode({"data": q}).encode(), t=200))
    el = d["elements"]; print(" escolas OSM", len(el)); print([ (e["tags"].get("name"), e["tags"].get("amenity")) for e in el[:15]])
tenta("osm", osm)
def inep():
    for u in ["https://inepdata.inep.gov.br/analytics/saw.dll?Portal", "https://www.gov.br/inep/pt-br/acesso-a-informacao/dados-abertos/inep-data/catalogo-de-escolas"]:
        try: t = get(u).decode("utf-8", "ignore"); print(" ", u, len(t)); import re; print("   ", [l for l in set(re.findall(r'href="([^"]+)"', t)) if "catalog" in l.lower() or ".csv" in l or "escola" in l.lower()][:15])
        except Exception as e: print(" ", u, "ERRO", e)
tenta("inep", inep)
