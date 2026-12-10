"""Exploração temporária: testa o acesso às fontes de saúde e segurança (será apagado)."""
import os, re, json, urllib.request, urllib.parse, traceback
OUT = "out"; os.makedirs(OUT, exist_ok=True)
UA = {"User-Agent": "PromoSAT-OP painel (UFOP; github.com/promosatop/painel)"}
def get(url, data=None, timeout=90):
    req = urllib.request.Request(url, data=data, headers=UA)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()
def salva(nome, b):
    open(os.path.join(OUT, nome), "wb").write(b if isinstance(b, bytes) else b.encode())
def tenta(nome, f):
    try:
        b = f(); salva(nome, b); print("OK", nome, len(b))
    except Exception as e:
        salva(nome + ".erro.txt", traceback.format_exc()); print("ERRO", nome, e)
TN = "http://tabnet.datasus.gov.br/cgi/deftohtm.exe?"
for d in ["sim/cnv/obt10mg.def", "sih/cnv/nrmg.def", "sinannet/cnv/denguebmg.def", "pni/cnv/cpnimg.def", "sinasc/cnv/nvmg.def", "sinannet/cnv/violemg.def"]:
    tenta("def_" + d.replace("/", "_") + ".html", lambda d=d: get(TN + d))
CK = "https://dados.mg.gov.br/api/3/action/"
for q in ["crimes violentos", "homicidio", "ocorrencias policiais", "violencia domestica"]:
    tenta("ckan_" + q.replace(" ", "_") + ".json", lambda q=q: get(CK + "package_search?rows=20&q=" + urllib.parse.quote(q)))
tenta("egestor.html", lambda: get("https://egestorab.saude.gov.br/paginas/acessoPublico/relatorios/relHistoricoCoberturaAB.xhtml"))
tenta("sisab_cobertura.html", lambda: get("https://sisab.saude.gov.br/paginas/acessoRestrito/relatorio/federal/indicadores/indicadorPainel.xsf"))
tenta("pni_cobertura_api.json", lambda: get("https://apidadosabertos.saude.gov.br/vacinacao/cobertura-vacinal?limit=5"))
tenta("api_dados_abertos_root.json", lambda: get("https://apidadosabertos.saude.gov.br/"))
