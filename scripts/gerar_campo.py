"""Dados do tema Campo e alimentação. Uso: python scripts/gerar_campo.py

Baixa do SIDRA/IBGE (PAM, PPM, Censo Agropecuário 2017, POF 2017-2018, estimativa de população), do webGIS da
Prefeitura (Censo Rural 2025 e reservas legais do CAR) e da IDE-Sisema (imóveis do CAR com área a recompor).
Só grava totais: nada de nome de imóvel, código do CAR, coordenada ou nome de produtor (LGPD).
Os textos com números estão no index.html (#v-campo) e são conferidos por scripts/conferir_textos.py.
"""
import collections, csv, json, pathlib, time, urllib.parse, urllib.request

D = pathlib.Path(__file__).resolve().parent.parent / "dados"
MUN, ANO = "3146107", 2025


def baixar(url):
    for i in range(5):
        try:
            with urllib.request.urlopen(url, timeout=120) as r:
                return json.load(r)
        except Exception:
            if i == 4:
                raise
            time.sleep(4 * (i + 1))


def sidra(caminho):
    time.sleep(1)
    return baixar("https://apisidra.ibge.gov.br/values" + caminho)[1:]


def num(v):
    return {"-": 0.0}.get(v, None if v in ("..", "...", "X") else v) if v in ("-", "..", "...", "X") else float(v)


def wfs(base, camada, filtro=None):
    q = dict(service="WFS", version="2.0.0", request="GetFeature", typeNames=camada, outputFormat="application/json")
    if filtro:
        q["cql_filter"] = filtro
    return [f["properties"] for f in baixar(base + "?" + urllib.parse.urlencode(q))["features"]]


def gravar(nome, cab, linhas):
    with open(D / nome, "w", encoding="utf-8", newline="") as a:
        w = csv.writer(a, lineterminator="\n")
        w.writerow(cab)
        w.writerows(linhas)
    print(nome, len(linhas))


def n(x):
    return "" if x is None else ("%g" % round(x, 3))


# 1. produção, de 2017 (ano do Censo Agropecuário, quando o IBGE refez a base) em diante
per = f"2017-{ANO}"
prod = collections.defaultdict(dict)
for t, cl, vs, grupo in ((1612, "c81", "214,215", "lavoura"), (1613, "c82", "214,215", "lavoura"), (74, "c80", "106,215", "animal")):
    for x in sidra(f"/t/{t}/n6/{MUN}/v/{vs}/p/{per}/{cl}/all"):
        nome = x["D4N"]
        if nome == "Total" or nome.startswith("Café (em grão) A") or nome.startswith("Café (em grão) C"):
            continue
        nome = nome.replace(" (em grão) Total", "").replace(" (em grão)", "").replace(" (cacho)", "").replace("*", "")
        valor = x["D2N"].startswith("Valor")
        r = prod[(nome, grupo, int(x["D3N"]))]
        r["valor" if valor else "qtd"] = num(x["V"])
        if not valor:
            r["un"] = x["MN"]
vivos = {k[0] for k, r in prod.items() if r.get("qtd")}
gravar("campo_producao.csv", ["ano", "produto", "grupo", "quantidade", "unidade", "valor_mil_reais"],
       [[k[2], k[0], k[1], n(r.get("qtd")), r["un"].lower(), n(r.get("valor"))] for k, r in sorted(prod.items(), key=lambda i: (i[0][0], i[0][2])) if k[0] in vivos])

# 2. produção comparada com o que as famílias compram para casa (POF 2017-2018, média de Minas)
pof = {x["D4N"].split(" ", 1)[0]: num(x["V"]) or 0 for x in sidra("/t/2393/n3/31/v/1207/p/2018/c217/all")}
pop = int(sidra(f"/t/6579/n6/{MUN}/v/9324/p/{ANO}")[0]["V"])
P = lambda nome: prod[(nome, "animal" if nome in ("Leite", "Ovos de galinha") else "lavoura", ANO)].get("qtd") or 0
ALIM = [  # nome, toneladas produzidas, itens da POF
    ("Arroz", P("Arroz (em casca)"), "1.1.1 1.1.2"), ("Batata", P("Batata-inglesa"), "2.3.5 2.3.6"), ("Tomate", P("Tomate"), "2.2.12"),
    ("Cebola", P("Cebola"), "2.2.5"), ("Cenoura", P("Cenoura"), "2.3.9"), ("Chuchu", P("Chuchu"), "2.2.6"), ("Repolho", P("Repolho"), "2.1.8"),
    ("Café", P("Café") * .84, "15.3.1"),  # o grão perde cerca de 16% do peso na torra
    ("Banana", P("Banana"), "3.1.4 3.1.5 3.1.6 3.1.7 3.1.8 3.1.9"),
    ("Ovos", P("Ovos de galinha") * 12 * .05, "10.2.1"),  # mil dúzias; ovo de 50 g
    ("Feijão", P("Feijão"), "1.2.1 1.2.2 1.2.3 1.2.4 1.2.5 1.2.6 1.2.7 1.2.8"), ("Laranja", P("Laranja"), "3.1.11 3.1.12 3.1.13 3.1.14 3.1.15"),
    ("Abóbora", P("Abóbora"), "2.2.1"), ("Leite", P("Leite") * 1.03, "11.1.3 11.1.4"), ("Mandioca", P("Mandioca"), "2.3.11"), ("Alface", P("Alface"), "2.1.3")]
lin = []
for nome, t, itens in ALIM:
    kg = sum(pof.get(i, 0) for i in itens.split())
    lin.append([nome, round(t), round(kg, 2), round(kg * pop / 1000), round(100 * t / (kg * pop / 1000))])
gravar("campo_balanco.csv", ["alimento", "producao_t", "compra_kg_pessoa_ano", "compra_estimada_t", "producao_sobre_compra_pct"], lin)
sl = [x for x in lin if x[0] != "Leite"]
print("  no máximo, sem o leite: %.1f%% do peso" % (100 * sum(min(x[1], x[3]) for x in sl) / sum(x[3] for x in sl)), "| população", pop)

# 3. Censo Agropecuário 2017
AG = []
for tab, cl, itens in (("6778", "c829", None), ("6881", "c829", None), ("6881", "c829/46302/c222", None), ("6884", "c829", None), ("6780", "c829/46302/c12567", None)):
    v = {"6778": "183", "6780": "183", "6881": "184", "6884": "185"}[tab]
    for x in sidra(f"/t/{tab}/n6/{MUN}/v/{v}/p/2017/{cl}/all"):
        cat = x["D5N"] if "/" in cl else x["D4N"]
        if num(x["V"]) and "Pronaf" not in cat and "Pronamp" not in cat and "pronafiano" not in cat and not ("/" in cl and cat == "Total"):
            AG.append([x["D2N"], cat, n(num(x["V"])), x["MN"].lower()])
gravar("campo_censo_agro_2017.csv", ["variavel", "categoria", "valor", "unidade"], AG)

# 4. Censo Rural 2025 por distrito. Percentuais só com 15 cadastros ou mais; menos de 5 vira "<5"
OP = "https://webgis.ouropreto.mg.gov.br/geoserver/wfs"
NOME = {"Ouro Preto": "Sede", "Engenheiro Corrêa": "Engenheiro Correia"}
dd = collections.defaultdict(list)
for p in wfs(OP, "pmop:ide_rvpd_op_mzagro_produtores_pmop_2026_pto"):
    d = p["distrito"].split(" - ", 1)[1]
    dd[NOME.get(d, d)].append(p)
dd["Lavras Novas"] = []
tot = [p for v in dd.values() for p in v]


def linha(d, L):
    c = len(L)
    pct = lambda k, *vs: round(100 * sum(p[k] in vs for p in L) / c) if c >= 15 else ""
    return [d, "<5" if 0 < c < 5 else c, pct("descarte_e", "01 - Curso Dágua"), pct("descarte_e", "02 - Fossa"), pct("captacao_a", "06 - Superficial"), pct("descarte_l", "01 - Queima")]


gravar("campo_distritos.csv", ["distrito", "cadastros", "esgoto_em_curso_dagua_pct", "fossa_pct", "agua_superficial_pct", "queima_lixo_pct"],
       [linha(d, L) for d, L in sorted(dd.items(), key=lambda i: -len(i[1]))] + [linha("Ouro Preto (município)", tot)])

# 5. CAR
CAR = []
im = collections.defaultdict(set)
for p in wfs(OP, "pmop:ide_ramb_op_reserva_legal_sicar_2023_pol"):
    if p["ind_status"] != "CA" and p["cod_imovel"].startswith("MG-" + MUN):
        im[p["cod_imovel"]].add(p["des_condic"])
CAR.append(["Imóveis com reserva legal declarada", len(im), "", "2023"])
for k, v in collections.Counter(min(s) for s in im.values()).most_common():
    CAR.append(["Situação do cadastro: " + k.lower(), v, "", "2023"])
IDE = "https://geoserver.meioambiente.mg.gov.br/IDE/wfs"
for cam, k, nome in (("ide_210602_mg_imoveis_recomp_apps_declarado_car_pol", "rec_app_ha", "APP"), ("ide_210602_mg_imoveis_recomp_res_legal_declarado_car_pol", "rec_rl_ha", "Reserva legal")):
    L = list({p["cod_imovel"]: p for p in wfs(IDE, "IDE:" + cam, "municipio='Ouro Preto'")}.values())
    for sub, S in (("todos", L), ("até 4 módulos fiscais (80 ha)", [p for p in L if p["mod_fiscal"] <= 4]), ("mais de 4 módulos fiscais", [p for p in L if p["mod_fiscal"] > 4])):
        CAR.append([f"{nome} a recompor: {sub}", len(S), round(sum(p[k] or 0 for p in S)), "consulta de dezembro de 2026"])
gravar("campo_car.csv", ["item", "imoveis", "hectares", "referencia"], CAR)
