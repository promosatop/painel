"""Confere os números escritos à mão nos textos do painel com os arquivos de dados/.

Uso:  python scripts/conferir_textos.py
Cada teste monta, a partir dos dados, o trecho que deveria estar no texto e procura esse trecho na página.
Se um dado mudar, ou se o mesmo número aparecer diferente em outra página, o trecho deixa de ser encontrado.
Ao reescrever uma frase conferida aqui, ajuste também o teste. Sai com código 1 se houver diferença.
"""
import csv
import html
import json
import re
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent


def ler(nome):
    with open(RAIZ / "dados" / f"{nome}.csv", encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def texto(arquivo):
    t = (RAIZ / arquivo).read_text(encoding="utf-8")
    if arquivo.endswith(".html"):
        t = html.unescape(re.sub(r"<[^>]+>", "", t))
    return re.sub(r"\s+", " ", t)


def br(v, casas=0):
    """1234.5 -> '1.234,5' (arredonda o meio para cima, como nos textos)."""
    v = float(v)
    v = int(abs(v) * 10 ** casas + 0.5 + 1e-9) / 10 ** casas * (1 if v >= 0 else -1)
    return f"{v:,.{casas}f}".translate(str.maketrans(",.", ".,"))


def testes():
    """Lista de (tema, arquivo, trecho esperado)."""
    I, D = "index.html", "js/destaque.js"
    T = []

    def t(tema, arquivo, *trechos):
        T.extend((tema, arquivo, x) for x in trechos)

    op = lambda linhas, campo="municipio": [r for r in linhas if r[campo] == "Ouro Preto"]

    # uso do solo
    uso = {int(r["ano"]): {k: float(v) for k, v in r.items() if v} for r in ler("uso_solo_ouro_preto")}
    ini, fim = min(uso), max(uso)
    nat = "vegetacao_nativa_ha"
    perda = uso[ini][nat] - uso[fim][nat]
    t("Vegetação", I, f"{br(perda)} ha perdidos desde {ini}", f"{br(perda)} hade vegetação nativa perdidos desde {ini}")
    t("Vegetação", D, f"perdeu {br(perda / 1000, 1)} mil hectares de vegetação nativa",
      f"De {br(uso[ini]['silvicultura_ha'])} hectares em {ini} para {br(uso[fim]['silvicultura_ha'])} em {fim}",
      f"caiu de {br(uso[ini]['formacao_florestal_ha'])} para {br(uso[fim]['formacao_florestal_ha'])} hectares")
    t("Mineração", I, f"de cerca de {br(round(uso[1986]['mineracao_ha'], -2))} ha em 1986 para cerca de {br(round(uso[2022]['mineracao_ha'], -2))} ha em 2022")
    t("Mineração", D, f"Eram {br(uso[1986]['mineracao_ha'])} hectares em 1986 e {br(uso[2022]['mineracao_ha'])} em 2022")
    # áreas do licenciamento (ADAs)
    lic = json.loads((RAIZ / "dados/licenciamento.json").read_text(encoding="utf-8"))
    ada = {r["distrito"]: r for r in ler("mineracao_ada_distritos")}
    mb, ap = (float(ada[d]["pct_ada_mineracao"]) for d in ("Miguel Burnier", "Antônio Pereira"))
    t("Mineração", I, f"({br(lic['un']['min'])} ha, 66 processos, 2019–2026)", f"{br(mb, 1)}%do distrito de Miguel Burnier em ADAs de mineração ({br(ap, 1)}% de Antônio Pereira)")
    t("Mineração", D, f"['Miguel Burnier',{mb},MI],['Antônio Pereira',{ap},MI]")
    t("Licenciamento", I, f"são {len(lic['proc'])} processos do SLA", f"em {sum(p['s'] == '?' for p in lic['proc'])} processos não encontramos a decisão")
    t("Urbanização", D, f"De {br(uso[ini]['urbano_ha'])} para {br(uso[fim]['urbano_ha'])} hectares")
    t("Água", D, f"ocupavam {br(uso[ini]['agua_ha'])} hectares em {ini} e {br(uso[fim]['agua_ha'])} em {fim}")
    zonas = {r["zona"]: float(r["ganho_bruto_ha"]) for r in ler("expansao_urbana_zonas_2011_2022_2025")}
    total = sum(zonas.values())
    fz = br((zonas["Fora do zoneamento"] + zonas["ZPAM"]) / total * 100)
    t("Urbanização", I, f"total: {br(total, 1)} ha", f"{br((zonas['ZA1'] + zonas['ZA2']) / total * 100)}% do crescimento ficou nas zonas de adensamento e {fz}%, fora do zoneamento")
    ur = json.loads((RAIZ / "dados/urbanizacao.json").read_text(encoding="utf-8"))
    um, mg = ur["municipio"], ur["minas"]
    m0, m1 = um["mor"]["2010"], um["mor"]["2022"]
    n0, n1, p0, p1 = sum(m0.values()), sum(m1.values()), um["pop"]["2010"], um["pop"]["2022"]
    sede = next(d for d in ur["distritos"] if d["nome"] == "Sede")
    t("Urbanização", I, f"As moradias aumentaram {br((n1 / n0 - 1) * 100)}%, e os moradores, {br((p1 / p0 - 1) * 100)}%",
      f"de {br(n0)} para {br(n1)} moradias e de {br(p0)} para {br(p1)} moradores",
      f"São {br(m1['ocasional'] / n1 * 100)}% das moradias em Ouro Preto e {br(mg['ocasional_pct'])}% em Minas Gerais",
      f"eram cerca de {br(p0 / m0['ocupado'], 1)} moradores por moradia ocupada em 2010 e são {br(p1 / m1['ocupado'], 1)} em 2022",
      f"{br(um['condicao']['propria'])}% das moradias ocupadas são próprias e {br(um['condicao']['alugada'])}% são alugadas",
      f"({br(mg['condicao']['propria'])}% e {br(mg['condicao']['alugada'])}%)",
      f"Em cada 10 moradias da área urbana, {br((100 - um['rua']['calcada']) / 10)} ficam em rua sem calçada",
      f"Na Sede, {br(sede['rua']['via'][1] + sede['rua']['via'][2])}% das moradias ficam em rua onde não passa caminhão nem ônibus")
    on = {z[0]: z[2] for z in ur["onde"]["zonas"]}
    z0, z1 = ur["onde"]["zpam"]
    t("Início", I, f"{br((on['Fora'] + on['ZPAM']) / sum(on.values()) * 100)}% da nova área urbanizada de 2011 a {ur['anos'][-1]}",
      f"e só {br((on['ZA1'] + on['ZA2']) / sum(on.values()) * 100)}% nas zonas que a lei indica")
    t("Urbanização", D, f"cresceu {br((z1 / z0 - 1) * 100)}% desde 2011", f"passou de {br(z0)} para {br(z1)} hectares até {ur['anos'][-1]}")
    tr, tm = um["trabalho"], mg["trabalho"]
    demora = lambda q: br(q["tempo"][2] + q["tempo"][3])
    t("Urbanização", I, f"só {br((on['ZA1'] + on['ZA2']) / sum(on.values()) * 100)}% da nova área urbanizada ficou nas zonas de adensamento",
      f"{demora(tr)}% levam mais de meia hora para chegar ao trabalho. Em Minas Gerais, são {demora(tm)}%",
      f"{br(tr['meio']['A pé'])}% vão a pé",
      f"{br(tr['outro_municipio'])}% dos trabalhadores de Ouro Preto trabalham em outro município, e outros {br(tr['casa'])}% trabalham em casa")
    t("Urbanização", I, "Um em cada três trabalhadores vai de ônibus" if 31 <= tr["meio"]["Ônibus"] <= 35
      else f"(novo título: {br(tr['meio']['Ônibus'])}% dos trabalhadores vão de ônibus)")
    fogo = {int(r["ano"]): float(r["area_queimada_ha"]) for r in op(ler("area_queimada"))}
    rec = [v for a, v in fogo.items() if a >= 2015]
    t("Riscos", I, f"Média de {br(sum(rec) / len(rec))} ha por ano desde 2015", f"2024 teve {br(fogo[2024])} ha queimados")

    # mineração e riscos
    bar = ler("mineracao_barragens")
    altas = sum(r["dano_potencial"].lower().startswith("alto") for r in bar)
    t("Mineração", D, f"tem {len(bar)} barragens cadastradas, {altas} com dano potencial alto")
    t("Mineração", I, f"{len(bar)}barragens no município, {altas} com dano potencial associado alto")
    t("Mineração", "dados/indicadores.csv", f"{altas} das {len(bar)} barragens do município têm dano potencial alto")
    fases = ler("mineracao_processos_anm_fase")
    t("Mineração", D, f"São {sum(int(r['processos']) for r in fases)} processos minerários abertos na ANM")
    cfem = {}
    for r in ler("mineracao_cfem_substancia"):
        cfem[int(r["ano"])] = cfem.get(int(r["ano"]), 0) + float(r["cfem_rs"])
    t("Mineração", D, f"R$ {br(cfem[max(cfem)] / 1e6)} milhões em {max(cfem)}")
    cav = ler("cavidades_em_processos")[-1]
    t("Patrimônio", D, f"Das {cav['cavidades']} cavidades naturais cadastradas, {cav['em_processos']} ficam dentro de processos da ANM, "
                       f"e {cav['em_fase_lavra']} em áreas")
    t("Patrimônio", I, f"{cav['cavidades']} cavidades naturais registradas pelo CECAV")
    fis = {int(r["ano"]): int(r["fiscalizacoes"]) for r in ler("mineracao_fiscalizacoes")}
    med = lambda a, b: br(sum(fis[x] for x in range(a, b + 1)) / (b - a + 1))
    t("Vegetação", I, f"de {med(2016, 2018)} para {med(2022, 2024)} ações do Estado por ano (médias de 2016–2018 e 2022–2024)")
    ind = {r["id"]: r for r in ler("indicadores")}
    pessoas = re.match(r"[\d.]+", ind["12"]["situacao_atual"]).group()
    t("Riscos", I, f"{pessoas} pessoas vivem em setores de risco", f"{pessoas}pessoas em 129 setores de risco geológico alto ou muito alto",
      f"{pessoas}pessoas vivem em setores de risco geológico alto ou muito alto", f"ainda atinge {pessoas} pessoas")

    # economia e finanças
    emp = {int(r["ano"]): float(r["pct_pessoal_ocupado"]) for r in op(ler("emprego_industria_extrativa"))}
    t("Economia", I, f"{br(emp[max(emp)], 1)}% do emprego, sem tendência de queda")
    qv = {r["indicador"]: r for r in ler("qualidade_vida")}
    sal = next(r for k, r in qv.items() if k.startswith("Salário médio"))
    s0, s1 = br(sal["antes"], 1), br(sal["agora"], 1)
    t("Economia", I, f"{s0} → {s1}salário médio formal", f"de {s0} para {s1} salários mínimos",
      f"{s1} SMde salário médio no emprego formal em {sal['ano_agora']}, menos que os {s0} de {sal['ano_antes']}")
    fin = {(r["municipio"], int(r["ano"])): r for r in ler("financas_publicas")}
    a = max(k[1] for k in fin)
    f = {k: float(v) for k, v in fin["Ouro Preto", a].items() if k not in ("municipio", "ano") and v}
    cf = lambda m: br(float(fin[m, a]["cfem"]) / float(fin[m, a]["receita_corrente"]) * 100, 1)
    t("Finanças", "js/destaque.js", f"a parte que coube à Prefeitura em {a} foi de R$ {br(f['cfem'] / 1e6)} milhões")
    t("Finanças", I, f"CFEM recebida em {a}R$ {br(f['cfem'] / 1e6)} mi")
    t("Finanças", "dados/recomendacoes.csv", f"A CFEM de {a} (R$ {br(f['cfem'] / 1e6)} milhões)")
    cus = {r["municipio"]: r for r in ler("custos_gestao") if r["ano"] == str(a)}["Ouro Preto"]
    hab = lambda c: br(float(cus[c]) / float(cus["populacao"]))
    t("Finanças", D, f"A Câmara custa R$ {hab('legislativo')} por habitante", f"A administração geral custa R$ {hab('administracao')} por habitante")
    comp = [r for r in ler("comparacao_municipios") if r["cod_ibge"] != "31"]
    pos = lambda c: 1 + sum(float(r[c] or 0) > float(op(comp, "nome")[0][c]) for r in comp)
    t("Economia", I, f"{br(op(comp, 'nome')[0]['setor_publico_pct_2022'], 1)}% trabalham no setor público",
      f"É a {pos('setor_publico_pct_2022')}ª maior proporção")

    # sociedade
    seg = {(r["indicador"], r["local"], r["ano"]): r for r in ler("seguranca")}
    n = lambda i, y: br(seg[i, "Ouro Preto", y]["valor"])
    ult = max(k[2] for k, r in seg.items() if k[0] == "crimes_violentos" and k[1] == "Ouro Preto" and r["situacao"] == "final")
    t("Segurança", I, f"de {n('crimes_violentos', '2019')} em 2019 para {n('crimes_violentos', ult)} em {ult}")

    def media(linhas, ind_, a0, a1):
        x = [r for r in linhas if r["indicador"] == ind_ and r["local"] == "Ouro Preto" and a0 <= int(r["ano"]) <= a1]
        return sum(float(r["valor"]) for r in x) / sum(float(r["populacao"]) for r in x) * 1e5
    S, H = ler("seguranca"), ler("saude")
    t("Segurança", I, f"de {br(media(S, 'homicidios_sejusp', 2012, 2014), 1)} para {br(media(S, 'homicidios_sejusp', 2023, 2025), 1)} por 100 mil habitantes",
      f"de {br(media(S, 'mortes_transito', 2012, 2014), 1)} para {br(media(S, 'mortes_transito', 2022, 2024), 1)} por 100 mil habitantes",
      f"{br(media(S, 'violencia_domestica_vitimas', 2014, 2016))} vítimas registradas por 100 mil habitantes em 2014–16 e "
      f"{br(media(S, 'violencia_domestica_vitimas', 2023, 2025))} em 2023–25")
    t("Saúde", I, f"de {br(media(H, 'mortalidade_prematura_dcnt', 2013, 2015))} para {br(media(H, 'mortalidade_prematura_dcnt', 2022, 2024))} por 100 mil pessoas")
    dist = ler("populacao_distritos")
    sede = next(r for r in dist if "Sede" in r["distrito"])
    t("População", I, f"A Sede cresceu {br((int(sede['pop_2022']) / int(sede['pop_2010']) - 1) * 100, 1)}%")
    ips = next(r for r in ler("ips_2026") if r["municipio"] == "Ouro Preto")
    t("Qualidade de vida", I, f"{br(ips['ips'], 1)}pontos no Índice de Progresso Social (0 a 100): {ips['posicao_nacional']}º lugar")

    # saneamento
    san = {r["indicador"]: r for r in ler("saneamento") if r.get("ano", "2025") == max(x.get("ano", "2025") for x in ler("saneamento"))} \
        if "Ouro Preto" in ler("saneamento")[0] else {}
    for chave, trecho in (("Esgoto tratado sobre o esgoto coletado", "{}%do esgoto coletado é tratado"),
                          ("População total com rede coletora de esgoto", "{}%da população tem coleta de esgoto"),
                          ("Perdas totais na distribuição", "{}%da água tratada se perde na distribuição")):
        r = next((v for k, v in san.items() if k.startswith(chave)), None)
        if r:
            t("Saneamento", I, trecho.format(br(r["Ouro Preto"], 1)))

    lx = {r["indicador"]: float(r["valor"]) for r in ler("residuos")}
    total, rec = lx["Lixo coletado"], lx["Material reciclável recuperado"]
    t("Saneamento", I, f"{br(total / 365)} toneladas por dia", f"recolheu {br(lx['Coleta seletiva'])} toneladas, e {br(rec, 1)} foram recuperadas",
      f"De cada 100 quilos de lixo, menos de {int(rec / total * 100) + 1} são reciclados")
    er = {r["grupo"]: r for r in ler("saneamento_cor_renda")}
    pc = lambda g, c: br(int(er[g][c]) / int(er[g]["domicilios"]) * 100)
    t("Desigualdade", I, f"{pc('1', 'esgoto_rede')}% das moradias têm rede de esgoto ou de chuva, e {pc('1', 'esgoto_vala_ou_rio')}% lançam",
      f"Nos de maior renda, são {pc('5', 'esgoto_rede')}% e {pc('5', 'esgoto_vala_ou_rio')}%")

    # indicações e biodiversidade
    ic = ler("indicacoes_bairros")
    t("Soluções", D, f"de {br(sum(int(r['indicacoes']) for r in ic))} indicações.")
    am = len(ler("flora_levantamento_ameacadas"))
    t("Flora e fauna", I, f"encontra {am} espécies ameaçadas")
    op26 = [r["populacao"] for r in ler("seguranca") if r["local"] == "Ouro Preto" and r["ano"] == "2026"]
    if op26:
        t("População", I, f"A estimativa para 2026 é de {br(op26[0])}")
    # setores de risco do PMRR (camada da Prefeitura, atualizada pela rotina semanal)
    pmr = [s["r"] for s in json.loads((RAIZ / "dados/mapa_pmop_ficha.json").read_text(encoding="utf-8"))["camadas"]["pmr"]]
    altos = sum(r in ("R3", "R4") for r in pmr)
    t("Riscos", I, f"pessoas em {altos} setores de risco geológico alto ou muito alto", f"{len(pmr)}setores de risco médio a muito alto",
      f"Em {br(10 * altos / len(pmr))} de cada 10 setores, o risco é alto ou muito alto")
    # patrimônio
    pa = json.loads((RAIZ / "dados/patrimonio.json").read_text(encoding="utf-8"))
    dentro, total = (sum(v[i] for v in pa["risco"].values()) for i in (0, 1))
    quatro = ["", "um", "dois", "três", "quatro", "cinco", "seis"][round(10 * pa["federal"]["pessoas"] / pa["municipio_pessoas"])]
    t("Patrimônio", I, f"{dentro} dos {total} setores de risco estão na área tombada", f"Um dos {dentro} setores está só em parte",
      f"A Unesco informa {br(pa['amortecimento_ha'], 1)} hectares", f"cerca de {quatro} em cada dez moradores do município vivem na área tombada")
    reg = sum(r["protecao"] == "registrado" for r in ler("patrimonio_bens_distritos"))
    t("Patrimônio", I, f"estes dois últimos e os {['', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito'][reg]} dos distritos")
    # população: partes históricas
    ph = {int(r["ano"]): float(r["moradores"]) for r in ler("populacao_historica")}
    es = {int(r["ano"]): float(r["pessoas"]) for r in ler("populacao_escravizados")}
    im = {int(r["ano"]): float(r["imoveis"]) for r in ler("populacao_imposto_predial")}
    og = {r["grupo"]: r for r in ler("populacao_origens")}
    pog = lambda g, a: br(100 * float(og[g][f"n_{a}"]) / sum(float(r[f"n_{a}"]) for r in og.values()))
    tr = {r["municipio_moradia"]: float(r["pessoas"]) for r in ler("populacao_trabalho_2010")}
    t("População", I, f"O município passa de {br(ph[1960])} para {br(ph[1980])} moradores", f"tem {br(ph[1872])} moradores",
      f"A queda de {br(ph[1920] / 1000)} mil moradores em 1920 para {br(ph[1940] / 1000)} mil em 1940",
      f"O Censo conta {br(ph[2022])} moradores", "Desde 1960, a população mais que dobrou" if ph[2022] > 2 * ph[1960] else "(rever a comparação com 1960)",
      f"Eram {br(es[1716])} pessoas em 1716 e {br(es[1743])} em 1743",
      f"Em 1718, {pog('África Ocidental', 1718)}% tinham registro da África Ocidental",
      f"Em 1804, esse grupo era de {pog('África Ocidental', 1804)}%, e {pog('Nascidos no Brasil', 1804)}% tinham nascido no Brasil",
      f"não indica a origem de {pog('Sem indicação', 1804)}% das pessoas",
      f"Eram {br(im[1896])} imóveis em 1896, um ano antes da mudança da capital, e {br(im[1933])} em 1933: queda de {br(100 - 100 * im[1933] / im[1896])}%",
      f"Eram cerca de {br(sum(tr.values()) / 1000, 1)} mil pessoas, e sete em cada dez voltavam")
    # população: território
    ar = {int(r["ano"]): float(r["area_km2"]) for r in ler("territorio_historico")}
    antiga = float(ler("territorio_historico")[0]["area_malha_antiga_ibge_km2"])
    td = ler("territorio_distritos")
    mor = sum(int(r["moradores_2022"]) for r in td)
    saiu = {a: sum(float(r["area_km2"]) for r in td if r["ano_saida"] == a) for a in ("1923", "1938", "1953")}
    so = {int(r["ano"]): {k: float(v) for k, v in r.items() if k != "ano"} for r in ler("territorio_populacao")}
    com = {a: sum(r.values()) for a, r in so.items()}
    sem = {a: com[a] - r["congonhas"] for a, r in so.items()}
    primeiro = lambda s: min(a for a in s if s[a] >= 1e5)
    t("População", I, "O município perdeu metade do território" if .48 < 1 - ar[1991] / ar[1900] < .53 else "(rever a perda de território)",
      f"de {br(ph[1900] / ar[1900])} para {br(ph[2022] / ar[1991])} moradores por km²",
      f"tinha cerca de {br(int(ar[1900] / 50) * 50)} km², quase a área de Luxemburgo. Hoje tem {br(ar[1991])}",
      *(f"Saíram cerca de {br(round(s, -1))} km²" for s in saiu.values()), f"dá uma área menor em 1900, {br(antiga)} km²",
      f"vivem hoje cerca de {br(mor / 1000)} mil pessoas", f"são {br(mor / 1000)} mil moradores em 2022", "duas em cada três estão na parte que saiu" if round((1 - ph[2022] / mor) * 3) == 2 else "(rever os moradores da parte que saiu)", f"Os {br(ph[1900] / 1000)} mil moradores de 1900",
      f"só chegaram a 100 mil entre {primeiro(com)} e {primeiro(sem)}",
      f"é o de 2022, com {br(ph[2022])} moradores" if ph[2022] == max(ph.values()) else "(rever: o maior Censo não é o de 2022)")
    # o município
    tm = {r["lugar"]: float(r["area_km2"]) for r in ler("municipio_tamanho")}
    d20 = ler("distritos_1920")
    foram = sum(r["municipio_atual"] != "Ouro Preto" for r in d20)
    ds = json.loads((RAIZ / "dados/distritos.json").read_text(encoding="utf-8"))
    sede, uso = ds["distritos"][0], ds["municipio"]["uso_recente"]
    nativa = uso["Floresta e cerrado"] + uso["Campos e afloramentos rochosos"]
    nuc = json.loads((RAIZ / "dados/mapa_patrimonio_mundial.json").read_text(encoding="utf-8"))["features"][0]["properties"]["area_ha_unesco"]
    bh, lux = tm["Ouro Preto"] / tm["Belo Horizonte"], tm["Ouro Preto"] / tm["Luxemburgo"]
    t("O município", I, *(("Maior que a cidade do Rio de Janeiro, quase metade de Luxemburgo", "quase quatro vezes o tamanho de Belo Horizonte") if 3.7 <= bh < 4 and .45 <= lux < .5 and tm["Ouro Preto"] > tm["Rio de Janeiro"] else ("(rever a comparação de tamanho)",)),
      f"eram {br(ph[2022])} pessoas, e {br(100 - 100 * sede['pessoas'] / ds['municipio']['pessoas'])}% delas viviam fora do distrito-sede",
      f"O Patrimônio Mundial ocupa {br(nuc / tm['Ouro Preto'], 1)}% do município", f"tem cerca de {br(nuc / 100, 1)} km²",
      f"para atender {br(ph[2022] / tm['Ouro Preto'])} moradores por km²",
      f"ocupa {br(100 * sede['area_km2'] / tm['Ouro Preto'])}% do território e tem {br(100 * sede['pessoas'] / ds['municipio']['pessoas'])}% dos moradores",
      f"Dos {len(d20)} distritos de 1920, dez hoje são de outros municípios" if foram == 10 else "(rever o destino dos distritos)",
      "Sete em cada dez hectares têm vegetação nativa" if round(nativa * 10) == 7 else "(rever a vegetação nativa)",
      "também é maior que Hong Kong" if tm["Ouro Preto"] > tm["Hong Kong"] else "(rever Hong Kong)",
      f"A extração ocupa {br(100 * uso['Mineração'], 1)}% do território", f"{br(float(ler('uso_solo_ouro_preto')[-1]['vegetacao_nativa_ha']) / 1000)} mil hectares")
    # quem decide
    au, re_ = ler("audiencias_licenciamento"), ler("conselhos_reunioes")
    t("Quem decide", I, f"Em {sum(r['situacao'] == 'Sem pedido' for r in au)} de {len(au)} projetos, ninguém pediu audiência pública",
      f"por isso são \"ao menos\" {len(au)}", f"Desde 2024, {sum(r['situacao'] == 'sem quórum' for r in re_)} reuniões não aconteceram por falta de quórum")
    # campo e alimentação
    ba = [r for r in ler("campo_balanco") if r["alimento"] != "Leite"]
    mx = sum(min(float(r["producao_t"]), float(r["compra_estimada_t"])) for r in ba) / sum(float(r["compra_estimada_t"]) for r in ba)
    zeros = {r["alimento"] for r in ba if float(r["producao_t"]) == 0}
    t("Campo", I, f"no máximo cerca de {br(100 * mx)}% do peso de {len(ba)} alimentos",
      "Arroz, batata, tomate e cebola: nenhuma produção registrada aqui" if {"Arroz", "Batata", "Tomate", "Cebola"} <= zeros else "REVER o título da produção zerada")
    pr = [r for r in ler("campo_producao") if r["ano"] == "2025"]
    t("Campo", I, f"R$ {br(sum(float(r['valor_mil_reais'] or 0) for r in pr) / 1000, 1)} milhões, sem contar carnes")
    cd = {r["distrito"]: r for r in ler("campo_distritos")}
    mu, sr = cd["Ouro Preto (município)"], cd["Santa Rita de Ouro Preto"]
    t("Campo", I, f"O cadastro tem {br(mu['cadastros'])} registros", f"{mu['esgoto_em_curso_dagua_pct']}% dos produtores",
      f"Em Santa Rita, são {sr['esgoto_em_curso_dagua_pct']}%. No mesmo distrito, {sr['agua_superficial_pct']}% usam água superficial")
    ca = {r["item"]: r for r in ler("campo_car")}
    ap, rl = ca["APP a recompor: todos"], ca["Reserva legal a recompor: todos"]
    t("Campo", I, f"{br(ap['hectares'])} hectares em margens de rios", f"em {ap['imoveis']} imóveis, e {br(rl['hectares'])} hectares de reserva legal, em {rl['imoveis']}")
    # história dos mapas
    mh = json.loads((RAIZ / "dados/mapas_historicos.json").read_text(encoding="utf-8"))
    er = {l["nome"]: br(l["erro_km"], 1) for l in mh["1779"]["lugares"]}
    t("História dos mapas", I, f"O erro médio é de {br(mh['1779']['erro_medio_km'], 1)} km", f"Glaura ficou a {er['Glaura']} km do lugar certo. Lavras Novas, a {er['Lavras Novas']} km",
      f"O erro médio é de cerca de {mh['1888']['erro_medio_m']} metros", f"Conferimos {len(mh['1888']['pontos'])} igrejas")
    # educação
    es = ler("escolas")
    pub, sede = sum(r["rede"] != "Privada" for r in es), sum(r["distrito"] == "Sede" for r in es)
    t("Educação", I, f"Ouro Preto tem {len(es)} escolas em atividade", f"escolas em atividade: {pub} públicas e {len(es) - pub} privadas",
      f"{sede} na Sede e {len(es) - sede} nos outros distritos", f"{br(sum(int(r['matriculas']) for r in es))}matrículas da creche ao ensino técnico")
    amb = {(r["local"], r["ano"]): r for r in ler("educacao_estrutura") if r["item"] == "educacao_ambiental"}
    mg = [br(100 * int(amb["Minas Gerais", a]["com_item"]) / int(amb["Minas Gerais", a]["escolas_consideradas"])) for a in ("2024", "2025")]
    t("Educação", I, f"caíram de {amb['Ouro Preto', '2024']['com_item']} para {amb['Ouro Preto', '2025']['com_item']} escolas", f"em Minas, de {mg[0]}% para {mg[1]}%")
    dz = next(r for r in ler("educacao_frequencia") if r["idade"] == "17 anos")
    t("Educação", I, f"Aos 17 anos, {br(float(dz['ouro_preto_pct']), 1)}% estudavam em Ouro Preto e {br(float(dz['minas_gerais_pct']), 1)}% em Minas")
    esc = next(r for r in ler("educacao_escolaridade") if r["local"] == "Ouro Preto" and r["cor_ou_raca"] == "Total")
    sem = 100 * int(esc["sem_fundamental_completo"]) / sum(int(v) for k, v in esc.items() if k.endswith("_completo"))
    t("Educação", I, "Um em cada três adultos não terminou o ensino fundamental" if 31 <= sem <= 36 else f"(novo título: {br(sem)}% dos adultos não terminaram o ensino fundamental)")
    bh = next(r for r in ler("educacao_estrutura") if r["item"] == "banheiro_acessivel" and r["local"] == "Ouro Preto" and r["ano"] == "2025")
    t("Educação", I, "Metade das escolas públicas não declara banheiro acessível" if 0.45 <= int(bh["com_item"]) / int(bh["escolas_consideradas"]) <= 0.55
      else f"(novo título: {bh['com_item']} de {bh['escolas_consideradas']} escolas declaram banheiro acessível)")
    tot = {r["etapa"]: int(r["total"]) for r in ler("educacao_matriculas")}
    trp = tot["Usam transporte escolar público"]
    t("Educação", I, f"{br(trp)}matrículas com transporte escolar público", f"{br(100 * trp / tot['Educação básica, total'])}% do total")
    # clima: os três meses com maior diferença entre a madrugada e a tarde
    maiores = sorted(ler("clima_ouro_branco_mes"), key=lambda r: -float(r["diferenca_media_c"]))[:3]
    t("Clima", I, "A diferença entre madrugada e tarde é maior de julho a setembro" if {r["mes"] for r in maiores} == {"7", "8", "9"}
      else "(rever: mudaram os três meses de maior diferença térmica)")
    nomes = "janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro".split()
    frio = min(ler("clima_ouro_preto_estimativa"), key=lambda r: float(r["minima_media_c"]))["mes"]
    quente = max(ler("clima_ouro_preto_estimativa"), key=lambda r: float(r["maxima_media_c"]))["mes"]
    t("Clima", I, f"{nomes[int(frio) - 1].capitalize()} tem as madrugadas mais frias; {nomes[int(quente) - 1]}, as tardes mais quentes")
    # clima: mudanças climáticas
    an = {int(r["ano"]): r for r in ler("clima_op_ano") if int(r["dias"]) >= 365}
    med = lambda c, a, b: sum(float(an[y][c]) for y in range(a, b + 1)) / (b - a + 1)
    pj = {(r["cenario"], r["periodo"], r["indicador"]): r for r in ler("clima_op_projecoes")}["ssp245", "2041-2060", "dias_quentes"]
    t("Clima", I, f"cerca de {br(med('media_c', 2016, 2025) - med('media_c', 1961, 1990), 1)} °C acima da média de 1961 a 1990",
      f"eram {br(med('dias_quentes', 1961, 1990))} por ano e passaram a {br(med('dias_quentes', 2016, 2025))}",
      f"{max(an, key=lambda y: float(an[y]['media_c']))} foi o ano mais quente desde 1950",
      f"de {br(med('dias_quentes', 1995, 2014))} por ano (1995 a 2014) para {br(pj['mediana'])} em meados do século, com faixa de {br(pj['p10'])} a {br(pj['p90'])}")
    p28 = json.loads((RAIZ / "dados" / "clima_grade_1km.json").read_text(encoding="utf-8"))["pct28"]
    if p28["tca"] == 0:
        t("Clima", I, f"nenhum quadrado do município chegava a 28 °C. Entre 2041 e 2070, se o mundo emitir muito, seriam cerca de {br(p28['tcm'])}% deles; no fim do século, {br(p28['tcf'])}%")
    else:
        t("Clima", I, "rever o cartão do mapa: já há quadrados com 28 °C de 1981 a 2010")
    return T


def conferir():
    paginas, faltam, T = {}, [], testes()
    for tema, arquivo, trecho in T:
        if arquivo not in paginas:
            paginas[arquivo] = texto(arquivo)
        if trecho not in paginas[arquivo]:
            faltam.append(f"{tema} ({arquivo}): os dados pedem \"{trecho}\"")
    return len(T), faltam


if __name__ == "__main__":
    n, faltam = conferir()
    if faltam:
        print(f"{len(faltam)} de {n} trechos não batem com os dados:")
        print("\n".join("- " + x for x in faltam))
        sys.exit(1)
    print(f"Textos conferidos: {n} trechos batem com os dados.")
