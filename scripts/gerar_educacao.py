#!/usr/bin/env python3
"""Dados do tema Educação: escolas, matrículas, estrutura, frequência, escolaridade e rendimento.

Uso:  python scripts/gerar_educacao.py PASTA
PASTA tem, já descompactados, os arquivos do Inep (download.inep.gov.br):
  Tabela_Escola_2025_V2.csv e Tabela_Matricula_2025_V2.csv   dados_abertos/microdados_censo_escolar_2025_.zip
  microdados_ed_basica_2024.csv                              dados_abertos/microdados_censo_escolar_2024.zip
  tx_rend_municipios_2025.xlsx                               informacoes_estatisticas/indicadores_educacionais/2025/
O Censo 2022 vem da API do Sidra (tabelas 10056 e 10061).
Gera: dados/escolas.csv, educacao_matriculas.csv, educacao_estrutura.csv, educacao_frequencia.csv,
      educacao_escolaridade.csv e educacao_rendimento.csv

LUGAR traz o nome por extenso e a posição de cada escola. A posição vem do Cadastro de Endereços do IBGE (CNEFE 2022),
conferida uma a uma pelo nome ou pelo endereço que a escola declarou em 2024. Escola nova: acrescentar aqui.
Por privacidade, o arquivo por escola traz só o total de matrículas e as etapas oferecidas, sem o detalhe por turma, cor ou deficiência.
"""
import csv, json, os, sys, urllib.request

DADOS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "dados")
MUN = "3146107"
REDE = {"1": "Federal", "2": "Estadual", "3": "Municipal", "4": "Privada"}
ETAPAS = [("Creche", "QT_MAT_INF_CRE"), ("Pré-escola", "QT_MAT_INF_PRE"), ("Fundamental, 1º ao 5º ano", "QT_MAT_FUND_AI"),
          ("Fundamental, 6º ao 9º ano", "QT_MAT_FUND_AF"), ("Ensino médio", "QT_MAT_MED"), ("Técnico", "QT_MAT_PROF_TEC"), ("EJA", "QT_MAT_EJA")]
ITENS = [("biblioteca", "IN_BIBLIOTECA_SALA_LEITURA", "Biblioteca ou sala de leitura"), ("quadra", "IN_QUADRA_ESPORTES", "Quadra de esportes"),
         ("lab_informatica", "IN_LABORATORIO_INFORMATICA", "Laboratório de informática"), ("lab_ciencias", "IN_LABORATORIO_CIENCIAS", "Laboratório de ciências"),
         ("internet_ensino", "IN_INTERNET_APRENDIZAGEM", "Internet para ensinar e aprender"), ("banheiro_acessivel", "IN_BANHEIRO_PNE", "Banheiro acessível"),
         ("area_verde", "IN_AREA_VERDE", "Área verde"), ("horta", "IN_AREA_PLANTIO", "Horta ou área de plantio"),
         ("separa_lixo", "IN_TRATAMENTO_LIXO_SEPARACAO", "Separa o lixo"), ("educacao_ambiental", "IN_EDUC_AMBIENTAL", "Ações de educação ambiental")]
LUGAR = {
 "31253227": ("IFMG, Campus Ouro Preto", -20.395897, -43.500627),
 "31106488": ("Escola Estadual de Ouro Preto", -20.402361, -43.510750),
 "31106496": ("Escola Estadual Desembargador Horácio Andrade", -20.388680, -43.493852),
 "31106500": ("Escola Estadual Dom Pedro II", -20.384537, -43.504111),
 "31106470": ("Escola Estadual Dom Velloso", -20.387128, -43.508450),
 "31106526": ("Escola Estadual Marília de Dirceu", -20.387628, -43.499583),
 "31318485": ("Centro Municipal de Educação Infantil Reino da Alegria", -20.385352, -43.485583),
 "31284319": ("Creche Municipal Casulo Dona Hermínia", -20.389423, -43.500002),
 "31335177": ("Creche Municipal Vila Aparecida", -20.393166, -43.502910),
 "31335142": ("Creche Municipal Colmeia", -20.396914, -43.516595),
 "31283312": ("Creche Municipal Naná Sette Câmara", -20.389085, -43.491089),
 "31283321": ("Creche Municipal Noêmia Veloso", -20.375681, -43.517010),
 "31335185": ("Creche Municipal Padre Rocha", -20.393826, -43.493396),
 "31335207": ("Creche Municipal Padre Vaz", -20.404888, -43.496862),
 "31335193": ("Creche Municipal Pedro Aleixo", -20.384613, -43.485329),
 "31335215": ("Creche Municipal Professora Anita Araújo", -20.379149, -43.482734),
 "31227978": ("Escola Municipal Ana Pereira de Lima", -20.273774, -43.706522),
 "31107441": ("Escola Municipal Izaura Mendes", -20.384747, -43.485276),
 "31106534": ("Escola Municipal Monsenhor João Castilho Barbosa", -20.390149, -43.501988),
 "31106518": ("Escola Municipal Padre Carmélio Augusto Teixeira", -20.377528, -43.517647),
 "31268852": ("Escola Municipal Professor Hélio Homem de Faria", -20.391362, -43.487598),
 "31107468": ("Escola Municipal Professora Juventina Drummond", -20.381479, -43.489047),
 "31208191": ("Escola Municipal Professor Adhalmir Santos Maia", -20.405075, -43.495046),
 "31107492": ("Escola Municipal René Giannetti", -20.410161, -43.528234),
 "31106577": ("Escola Municipal São Sebastião", -20.375710, -43.501813),
 "31106585": ("Escola Municipal Simão Lacerda", -20.402705, -43.509860),
 "31106593": ("Escola Municipal Tomás Antônio Gonzaga", -20.397329, -43.517397),
 "31106461": ("Escola Municipal Alfredo Baeta", -20.382159, -43.514857),
 "31107514": ("Pré-Escola Municipal Cirandinha", -20.382085, -43.488449),
 "31257206": ("Apae, Escola de Educação Especial Dr. Hélio Harmendani", -20.400647, -43.511459),
 "31300012": ("Centro Educacional Mundo Mágico", -20.400754, -43.509981),
 "31388955": ("CEL, Centro Educacional Liberdade", None, None),
 "31361259": ("Centro de Educação Cecília Meireles", -20.399519, -43.510904),
 "31354430": ("Centro de Educação Pantera Cor-de-Rosa", -20.387812, -43.493387),
 "31354449": ("Centro Educacional Ciranda Cirandinha", -20.379651, -43.512121),
 "31261041": ("Centro Educacional Ouro Preto", None, None),
 "31250619": ("Centro Educacional Pequeno Mundo", -20.384248, -43.515744),
 "31321532": ("Colégio Sinapse", -20.385327, -43.510545),
 "31108103": ("Colégio Arquidiocesano de Ouro Preto", -20.381605, -43.515862),
 "31339202": ("Colégio Técnico Inconfidente Alvares Maciel", -20.397816, -43.502767),
 "31314722": ("Escola de Arte Rodrigo Melo Franco de Andrade (Faop)", -20.380883, -43.518366),
 "31311006": ("Escola de Ensino Técnico Eurípedes Barsanulfo", -20.379049, -43.515837),
 "31351059": ("Escola Estadual Professora Maria do Carmo Almeida", -20.312560, -43.709770),
 "31335134": ("Creche Municipal Cantinho da Criança", -20.314569, -43.705638),
 "31106623": ("Escola Municipal Major Raimundo Felicíssimo", -20.313819, -43.706736),
 "31107522": ("Escola Municipal Padre Antônio Pedrosa", -20.287300, -43.711703),
 "31106631": ("Escola Estadual Antônio Pereira", -20.308192, -43.481287),
 "31338915": ("Escola Estadual Professora Daura de Carvalho Neto", -20.295434, -43.480311),
 "31335754": ("Escola Municipal Professora Bernardina de Queiroz Carvalho (Dona Zumbi)", -20.309198, -43.481334),
 "31365548": ("Centro Promocional e Educacional Padre Ângelo", -20.297237, -43.482401),
 "31368296": ("Colégio Renascer", -20.293004, -43.474754),
 "31106658": ("Escola Estadual Nossa Senhora Auxiliadora", -20.347872, -43.676909),
 "31106666": ("Escola Estadual Padre Afonso de Lemos", -20.346921, -43.670775),
 "31335010": ("Creche Municipal Zezinho Pedrosa", -20.344640, -43.664848),
 "31107573": ("Escola Municipal Professora Haydée Antunes", -20.365023, -43.676535),
 "31107531": ("Escola Municipal Bonequinha Preta", -20.351586, -43.667893),
 "31299847": ("Centro de Educação Infantil Ursinhos Carinhosos", -20.348494, -43.676064),
 "31354201": ("Centro Educacional Primeiros Passos", -20.347428, -43.667086),
 "31352900": ("Escola O Pequeno Mundo", -20.346141, -43.667850),
 "31106674": ("Escola Municipal José Estevam Braga", -20.350080, -43.770415),
 "31106682": ("Escola Municipal Benedito Xavier", -20.297893, -43.643485),
 "31106615": ("Escola Municipal de Lavras Novas", -20.475883, -43.522332),
 "31106691": ("Escola Municipal Monsenhor Rafael", -20.435120, -43.774080),
 "31107662": ("Escola Municipal Professora Celina de Melo Cruz", -20.441837, -43.828752),
 "31106704": ("Escola Municipal Doutor Alves de Brito", -20.424606, -43.614302),
 "31107557": ("Escola Municipal Nossa Senhora das Graças", -20.382143, -43.618193),
 "31106721": ("Escola Estadual José Leandro", -20.535897, -43.550578),
 "31107743": ("Escola Municipal Francisco Pignataro", -20.575717, -43.491705),
 "31107751": ("Escola Municipal Inácio de Souza", -20.608051, -43.469984),
 "31107735": ("Escola Municipal Maria Leandra (Dona Cota)", -20.532345, -43.550102),
 "31107778": ("Escola Municipal Padre Martins Teixeira", -20.578111, -43.430684),
 "31335150": ("Creche Municipal Criança Feliz", None, None),
 "31106739": ("Escola Municipal Dr. Pedrosa", None, None),
 "31106712": ("Escola Municipal Aleijadinho", -20.497655, -43.457906),
 "31106747": ("Escola Municipal Dr. Washington de Araújo Dias", -20.314797, -43.577859),
}


def le(nome):
    with open(os.path.join(sys.argv[1], nome), encoding="latin1", newline="") as f:
        r = csv.reader(f, delimiter=";")
        cab = next(r)
        cab[0] = cab[0].replace("ï»¿", "")
        for linha in r:
            if len(linha) == len(cab):
                yield dict(zip(cab, linha))


def grava(nome, cab, linhas):
    with open(os.path.join(DADOS, nome), "w", encoding="utf-8", newline="") as f:
        csv.writer(f, lineterminator="\n").writerows([cab] + linhas)
    print(nome, len(linhas))


def num(r, c):
    return int(r.get(c) or 0)


def sidra(caminho):
    d = json.loads(urllib.request.urlopen("https://apisidra.ibge.gov.br/values/" + caminho, timeout=90).read())
    return [{d[0][k]: v for k, v in r.items()} for r in d[1:]]


# estrutura das escolas públicas. Quadra e laboratórios: só escolas com ensino fundamental ou médio, para não cobrar isso de creche e pré-escola
SO_FUND_MED = {"quadra", "lab_informatica", "lab_ciencias"}
est, conta = {}, {}
matr = {r["CO_ENTIDADE"]: r for r in le("Tabela_Matricula_2025_V2.csv") if r["SG_UF"] == "MG"}
ativas = []
for ano, arq in (("2024", "microdados_ed_basica_2024.csv"), ("2025", "Tabela_Escola_2025_V2.csv")):
    for r in le(arq):
        if r["SG_UF"] != "MG" or r["TP_SITUACAO_FUNCIONAMENTO"] != "1":
            continue
        op = r["CO_MUNICIPIO"] == MUN
        if op and ano == "2025":
            ativas.append(r)
        if r["TP_DEPENDENCIA"] not in "123":
            continue
        for loc in ["Minas Gerais"] + (["Ouro Preto"] if op else []):
            m = r if ano == "2024" else matr.get(r["CO_ENTIDADE"], {})
            fm = num(m, "QT_MAT_FUND") + num(m, "QT_MAT_MED") > 0
            for k, c, _ in ITENS:
                if k in SO_FUND_MED and not fm:
                    continue
                conta[loc, ano, k] = conta.get((loc, ano, k), 0) + 1
                est[loc, ano, k] = est.get((loc, ano, k), 0) + (r[c] == "1")
grava("educacao_estrutura.csv", ["item", "nome", "local", "ano", "escolas_consideradas", "com_item"],
      [[k, n, loc, ano, conta[loc, ano, k], est[loc, ano, k]] for k, _, n in ITENS for loc in ("Ouro Preto", "Minas Gerais") for ano in ("2024", "2025")])

mat = {k: r for k, r in matr.items() if r["CO_MUNICIPIO"] == MUN}
faltam = [r["NO_ENTIDADE"] for r in ativas if r["CO_ENTIDADE"] not in LUGAR]
if faltam:
    sys.exit("Escolas sem nome e posição em LUGAR: " + ", ".join(faltam))
# o Censo Escolar põe esta escola, no Maracujá, na Sede; pelos limites do IBGE ela fica em Amarantina
DISTRITO = {"31227978": "Amarantina"}
linhas = []
for r in ativas:
    m, (nome, lat, lon) = mat[r["CO_ENTIDADE"]], LUGAR[r["CO_ENTIDADE"]]
    linhas.append([r["CO_ENTIDADE"], nome, REDE[r["TP_DEPENDENCIA"]], DISTRITO.get(r["CO_ENTIDADE"]) or ("Sede" if r["NO_DISTRITO"] == "Ouro Preto" else r["NO_DISTRITO"]),
                   "rural" if r["TP_LOCALIZACAO"] == "2" else "urbana", num(m, "QT_MAT_BAS"), "; ".join(e for e, c in ETAPAS if num(m, c)),
                   lat or "", lon or ""] + [{"1": "sim", "0": "não"}.get(r[c], "") for _, c, _ in ITENS])
linhas.sort(key=lambda l: (l[3] != "Sede", l[3], l[1]))
grava("escolas.csv", ["codigo_inep", "escola", "rede", "distrito", "localizacao", "matriculas", "etapas", "lat", "lon"] + [k for k, _, _ in ITENS], linhas)

# matrículas por ano escolar e rede
dep = {r["CO_ENTIDADE"]: r["TP_DEPENDENCIA"] for r in ativas}
SERIES = [("Creche", "QT_MAT_INF_CRE"), ("Pré-escola", "QT_MAT_INF_PRE")] + [(f"{i}º ano", f"QT_MAT_FUND_A{'I' if i < 6 else 'F'}_{i}") for i in range(1, 10)] + \
         [(f"{i}ª série do médio", f"QT_MAT_MED_{i}") for i in (1, 2, 3)] + [("Ensino médio, total", "QT_MAT_MED"), ("Técnico", "QT_MAT_PROF_TEC"), ("EJA", "QT_MAT_EJA"), ("Educação especial", "QT_MAT_ESP"),
          ("Usam transporte escolar público", "QT_TRANSP_PUBLICO"), ("Moram na zona rural", "QT_MAT_ZR_RUR"), ("Educação básica, total", "QT_MAT_BAS")]
grava("educacao_matriculas.csv", ["etapa"] + [REDE[d].lower() for d in "1234"] + ["total"],
      [[n] + (v := [sum(num(m, c) for k, m in mat.items() if dep.get(k) == d) for d in "1234"]) + [sum(v)] for n, c in SERIES])

# Censo 2022: frequência por idade e escolaridade
fr = {}
for loc, t in (("Ouro Preto", "n6/" + MUN), ("Minas Gerais", "n3/31")):
    for r in sidra(f"t/10056/{t}/v/all/p/last/c58/all"):
        fr[loc, r["Grupo de idade"]] = r["Valor"]
ID = ["0 a 3 anos", "4 a 5 anos", "6 a 14 anos", "15 a 17 anos", "18 a 24 anos"] + ["0 ano", "1 ano"] + [f"{i} anos" for i in range(2, 25)]
grava("educacao_frequencia.csv", ["idade", "ouro_preto_pct", "minas_gerais_pct"], [[i, fr["Ouro Preto", i], fr["Minas Gerais", i]] for i in ID])
es = []
for loc, t in (("Ouro Preto", "n6/" + MUN), ("Minas Gerais", "n3/31")):
    for rec, cls, usa, col in (("25 anos ou mais", "c58", ["25 anos ou mais"], "Grupo de idade"), ("18 anos ou mais", "c86", ["Branca", "Preta", "Parda"], "Cor ou raça")):
        g = {}
        for r in sidra(f"t/10061/{t}/v/allxp/p/last/c1568/allxt/{cls}/all"):
            if r[col] in usa:
                g.setdefault(r[col], {})[r["Nível de instrução"]] = int(r["Valor"])
        for u in usa:
            es.append([loc, rec, "Total" if u == rec else u] + [g[u][n] for n in ("Sem instrução e fundamental incompleto", "Fundamental completo e médio incompleto", "Médio completo e superior incompleto", "Superior completo")])
grava("educacao_escolaridade.csv", ["local", "idade", "cor_ou_raca", "sem_fundamental_completo", "fundamental_completo", "medio_completo", "superior_completo"], es)

# rendimento em 2025
import openpyxl
ws = openpyxl.load_workbook(os.path.join(sys.argv[1], "tx_rend_municipios_2025.xlsx"), read_only=True).active
cab, rd = None, []
for r in ws.iter_rows(values_only=True):
    if r[0] == "NU_ANO_CENSO":
        cab = r
    elif cab and str(r[3]) == MUN and r[5] == "Total":
        d = dict(zip(cab, r))
        for rot, c in [(f"{i}º ano", f"FUN_0{i}") for i in range(1, 10)] + [(f"{i}ª série do médio", f"MED_0{i}") for i in (1, 2, 3)] + [("Fundamental, 1º ao 5º ano", "FUN_AI"), ("Fundamental, 6º ao 9º ano", "FUN_AF"), ("Ensino médio, total", "MED")]:
            if d["1_CAT_" + c] != "--":
                rd.append([d["NU_ANO_CENSO"], d["NO_DEPENDENCIA"], rot, d["1_CAT_" + c], d["2_CAT_" + c], d["3_CAT_" + c]])
    elif cab and rd and str(r[3]) != MUN:
        break
grava("educacao_rendimento.csv", ["ano", "rede", "etapa", "aprovacao_pct", "reprovacao_pct", "abandono_pct"], rd)
