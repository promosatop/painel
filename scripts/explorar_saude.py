"""Exploração temporária (será apagado)."""
import re, json, urllib.request, urllib.parse, html, csv, io
UA = {"User-Agent": "PromoSAT-OP painel (UFOP; github.com/promosatop/painel)"}
def get(url, data=None, timeout=120):
    with urllib.request.urlopen(urllib.request.Request(url, data=data, headers=UA), timeout=timeout) as r:
        return r.read()
TN = "http://tabnet.datasus.gov.br/cgi/"
def sel(t, nome):
    m = re.search(r'<select[^>]*name="' + re.escape(nome) + r'"[^>]*>(.*?)</select>', t, re.S | re.I)
    return [(v, html.unescape(l).strip()) for v, l in re.findall(r'<option[^>]*value="([^"]*)"[^>]*>([^<]*)', m.group(1), re.I)] if m else []
for d, nomes in [("sim/cnv/obt10mg.def", ["Coluna", "SCausa_-_CID-BR-10", "SGrupo_CID-10"]), ("sih/cnv/nrmg.def", ["Coluna", "SLista_Morb__CID-10"]), ("sinannet/cnv/denguebmg.def", ["Linha", "Coluna"])]:
    t = get(TN + "deftohtm.exe?" + d).decode("latin-1")
    print("=====", d)
    for n in nomes:
        print(" ##", n); print("  " + " | ".join(f"{v}={l}" for v, l in sel(t, n)))
    for n in ["SMunicípio", "SMunicípio_de_residência"]:
        print(" OP em", n, [x for x in sel(t, n) if "OURO PRETO" in x[1]])
for nome, url in [("cv2025", "https://dados.mg.gov.br/dataset/29d89d80-8aaf-438b-a80f-70bb64d10f6f/resource/d23fed6e-c59a-488e-a1da-72c5091edb30/download/crimes_violentos_2025.csv"),
                  ("hom", "https://dados.mg.gov.br/dataset/7f3c4268-2392-4768-b09b-c009e07527e1/resource/f4926b7e-2125-4905-a140-a3f8b6260485/download/homicidio_consumado.csv"),
                  ("vd2025", "https://dados.mg.gov.br/dataset/1575edab-b294-41fc-bdbc-bcd16891e0cf/resource/b339e530-586f-4128-81d0-7a327ff20b7e/download/violencia_domestica_2025.csv"),
                  ("fem2025", "https://dados.mg.gov.br/dataset/1575edab-b294-41fc-bdbc-bcd16891e0cf/resource/1afc4e40-3e53-49ce-96a1-f0df6a625459/download/feminicidio_2025.csv")]:
    print("=====", nome)
    try:
        b = get(url, timeout=300)
        for enc in ("utf-8-sig", "latin-1"):
            try: t = b.decode(enc); break
            except Exception: pass
        ls = t.splitlines(); print(" linhas", len(ls)); print("\n".join("  " + l for l in ls[:4]))
        op = [l for l in ls if "OURO PRETO" in l.upper()]; print(" OP:", len(op)); print("\n".join("  " + l for l in op[:6]))
    except Exception as e: print("ERRO", e)
