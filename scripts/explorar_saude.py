"""Exploração temporária: testa o acesso às fontes de saúde e segurança (será apagado)."""
import re, json, urllib.request, urllib.parse, html
UA = {"User-Agent": "PromoSAT-OP painel (UFOP; github.com/promosatop/painel)"}
def get(url, data=None, timeout=90):
    with urllib.request.urlopen(urllib.request.Request(url, data=data, headers=UA), timeout=timeout) as r:
        return r.read()
TN = "http://tabnet.datasus.gov.br/cgi/deftohtm.exe?"
def forms(t, full=("Arquivos",)):
    for m in re.finditer(r'<select[^>]*name="([^"]+)"[^>]*>(.*?)</select>', t, re.S | re.I):
        nm = m.group(1); ops = re.findall(r'<option[^>]*value="([^"]*)"[^>]*>([^<]*)', m.group(2), re.I)
        lim = 400 if any(nm.startswith(f) for f in full) else 6
        print(f"  SELECT {nm} ({len(ops)}): " + " | ".join(f"{v}={html.unescape(l).strip()}" for v, l in ops[:lim]))
    for m in re.finditer(r'<input[^>]*name="([^"]+)"[^>]*value="([^"]*)"', t, re.I):
        print("  INPUT", m.group(1), m.group(2)[:60])
    a = re.search(r'<form[^>]*action="([^"]+)"', t, re.I); print("  ACTION", a and a.group(1))
for d in ["sim/cnv/obt10mg.def", "sih/cnv/nrmg.def", "sinannet/cnv/denguebmg.def", "sinasc/cnv/nvmg.def", "pni/cnv/cpnimg.def", "sinannet/cnv/violemg.def"]:
    print("=====", d)
    try:
        t = get(TN + d).decode("latin-1"); forms(t, ("Arquivos", "SGrande", "SCap", "SLista", "SGrupo", "SCausa", "SFaixa", "SCateg", "SDoses", "SImuno"))
        if len(t) < 2000: print(t)
    except Exception as e: print("ERRO", e)
CK = "https://dados.mg.gov.br/api/3/action/"
for q in ["crimes violentos", "homicidio", "violencia domestica"]:
    print("===== CKAN", q)
    try:
        d = json.loads(get(CK + "package_search?rows=20&q=" + urllib.parse.quote(q)))
        for p in d["result"]["results"]:
            print(" PKG", p["name"], "|", p["title"], "|", p.get("organization", {}).get("name"))
            for r in p["resources"][:40]:
                print("   RES", r.get("name"), "|", r.get("format"), "|", r.get("url"))
    except Exception as e: print("ERRO", e)
print("===== egestor")
try:
    t = get("https://egestorab.saude.gov.br/paginas/acessoPublico/relatorios/relHistoricoCoberturaAB.xhtml").decode("utf-8", "ignore")
    print(re.sub(r"\s+", " ", re.sub(r"<script.*?</script>", "", t, flags=re.S))[:3000])
except Exception as e: print("ERRO", e)
