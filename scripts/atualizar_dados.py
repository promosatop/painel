"""Atualização automática dos dados do painel PromoSAT-OP.

Roda toda semana no GitHub Actions (.github/workflows/atualizar-dados.yml) e também
pode ser rodado à mão:  python scripts/atualizar_dados.py

Cada fonte é tratada de forma independente. Um arquivo da pasta dados/ só é reescrito
quando a consulta deu certo E o resultado passou nas conferências. Séries históricas
curadas (finanças, emprego, CFEM) só recebem anos novos: valores antigos nunca são
substituídos automaticamente; se a fonte revisar um ano antigo, isso fica registrado.
Nas demais fontes, a trava (scripts/trava.py) compara o antes e o depois e segura mudanças suspeitas.

O resultado de cada fonte vai para dados/atualizacoes.csv, que a aba Sobre mostra.
Dependências: shapely e pyproj (pip install shapely pyproj).
"""
import csv, functools, io, json, re, os, signal, socket, sys, time, unicodedata, urllib.error, urllib.parse, urllib.request, zipfile
from collections import Counter, defaultdict
from datetime import datetime, timezone, timedelta

import trava

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DADOS = os.path.join(RAIZ, "dados")
HOJE = datetime.now(timezone(timedelta(hours=-3)))
COD = {"Ouro Preto": "3146107", "Mariana": "3140001", "Itabirito": "3131901"}
WFS = "https://geoserver.meioambiente.mg.gov.br/IDE/wfs"
UA = {"User-Agent": "PromoSAT-OP painel (UFOP; github.com/promosatop/painel)"}
LOG = []


# ---------------------------------------------------------------- utilidades
class TempoEsgotado(BaseException):
    """Limite de tempo da fonte. Não herda de Exception para não ser engolida pelas novas tentativas."""


LIMITE_FONTE = 8 * 60   # segundos por fonte
LIMITE_TOTAL = 45 * 60  # depois disso, as fontes restantes ficam para a semana seguinte
SEM_RESPOSTA = {}       # servidor -> erro; quem não respondeu uma vez não é esperado de novo nesta execução
ALCANCADOS = set()      # servidores que aceitaram conexão nesta execução


def _servidor(url):
    return urllib.parse.urlsplit(url).netloc


def _confere_servidor(url):
    """Na primeira consulta a cada servidor, vê em segundos se ele aceita conexão. Sem isso, um servidor
    fora do ar segura cada fonte por minutos e as seguintes ficam sem tempo."""
    srv = _servidor(url)
    if srv not in SEM_RESPOSTA and srv not in ALCANCADOS:
        u = urllib.parse.urlsplit(url)
        if not urllib.request.getproxies().get(u.scheme):  # atrás de proxy, a conexão direta não vale como teste
            for i in range(3):
                try:
                    socket.create_connection((u.hostname, u.port or (443 if u.scheme == "https" else 80)), timeout=15).close()
                    break
                except OSError as e:
                    if i == 2:
                        SEM_RESPOSTA[srv] = f"não aceitou conexão: {e}"[:80]
                    else:
                        time.sleep(10)
        if srv not in SEM_RESPOSTA:
            ALCANCADOS.add(srv)
    if srv in SEM_RESPOSTA:
        raise ConnectionError(f"{srv} já falhou nesta execução ({SEM_RESPOSTA[srv]})")


def get(url, timeout=180, tentativas=3):
    srv = _servidor(url)
    _confere_servidor(url)
    for i in range(tentativas):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=timeout) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            # recusa (401, 403) e página inexistente (404) não melhoram com insistência
            if e.code in (401, 403, 404, 410) or i == tentativas - 1:
                raise
        except Exception as e:
            if i == tentativas - 1:
                if tentativas > 1 and isinstance(e, (urllib.error.URLError, TimeoutError)):
                    SEM_RESPOSTA[srv] = str(e)[:80]
                raise
        time.sleep(30 * (i + 1))


def get_json(url, **kw):
    return json.loads(get(url, **kw).decode("utf-8"))


def norm(s):
    s = unicodedata.normalize("NFKD", str(s or "")).encode("ascii", "ignore").decode()
    return " ".join(s.lower().replace("_", " ").split())


def ler(arquivo):
    with open(os.path.join(DADOS, arquivo), encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def escrever(arquivo, campos, linhas):
    """Escreve só se o conteúdo mudou. Devolve True se mudou."""
    buf = io.StringIO()
    w = csv.DictWriter(buf, fieldnames=campos, lineterminator="\n")
    w.writeheader()
    w.writerows(linhas)
    novo = buf.getvalue()
    p = os.path.join(DADOS, arquivo)
    velho = open(p, encoding="utf-8").read() if os.path.exists(p) else ""
    if novo.replace("\r\n", "\n") == velho.replace("\r\n", "\n"):
        return False
    with open(p, "w", encoding="utf-8", newline="") as f:
        f.write(novo)
    return True


def registra(fonte, arquivo, status, detalhe):
    LOG.append({"fonte": fonte, "arquivo": arquivo, "status": status, "detalhe": detalhe,
                "verificado_em": HOJE.strftime("%Y-%m-%d %H:%M")})
    print(f"[{status}] {arquivo}: {detalhe}", flush=True)


def wfs(camada, bbox=None, cql=None):
    q = {"service": "WFS", "version": "1.0.0", "request": "GetFeature",
         "typeName": "IDE:" + camada, "outputFormat": "application/json", "srsName": "EPSG:4326"}
    if cql:
        q["CQL_FILTER"] = cql
    elif bbox:
        q["bbox"] = ",".join(map(str, bbox)) + ",EPSG:4326"
    return get_json(WFS + "?" + urllib.parse.urlencode(q), timeout=300)["features"]


_MUN = {}
def municipio():
    """Polígono oficial de Ouro Preto (IDE-Sisema), em graus e em metros (SIRGAS 2000 / UTM 23S)."""
    if not _MUN:
        from shapely.geometry import shape
        import warnings; warnings.filterwarnings('ignore', category=DeprecationWarning)
        from shapely.ops import transform
        from pyproj import Transformer
        f = wfs("ide_1103_mg_municipios_pol", cql="geocodigo='3146107'")
        g = shape(f[0]["geometry"])
        T = Transformer.from_crs(4326, 31983, always_xy=True).transform
        _MUN.update(geo=g, utm=transform(T, g), T=T, bbox=g.bounds)
    return _MUN


# ------------------------------------------------------- 1. barragens (IDE)
EMPRESAS_BAR = {"VALE S.A.": "Vale", "SAMARCO MINERACAO S.A.": "Samarco", "GERDAU ACOMINAS S/A": "Gerdau Açominas",
                "FERRO + MINERACAO S.A.": "Ferro + Mineração", "ACTECH - ALUMINA CHEMICAL TECHNOLOGY LTDA.": "Actech",
                "TOPAZIO IMPERIAL MINERACAO COMERCIO E INDUSTRIA LTDA": "Topázio Imperial"}


def barragens():
    """Cadastro estadual atual (SIGIBAR). Ele não informa classe nem dano potencial: esses dois campos vêm do
    cadastro de 2024 e são mantidos pelo código da barragem; estrutura nova entra com os dois em branco."""
    from shapely.geometry import shape
    M = municipio()
    fs = wfs("ide_1901_mg_barragens_rejeitos_residuos_pto", bbox=M["bbox"])
    if not fs or "id_sigibar" not in fs[0]["properties"]:
        raise ValueError("a camada de barragens mudou de formato: arquivo mantido")
    antigas = ler("mineracao_barragens.csv")
    de2024 = {r["id_sigibar"]: r for r in antigas}
    num = lambda v: (v or "").replace(".", "").replace(",", ".")
    linhas, pontos = [], []
    for f in fs:
        g = shape(f["geometry"])
        if not M["geo"].contains(g):
            continue
        p = f["properties"]
        cod = str(p["id_sigibar"])
        velha = de2024.get(cod, {})
        r = {"id_sigibar": cod, "estrutura": p["nome"].strip(),
             "empreendedor": EMPRESAS_BAR.get(p["razao_soci"], (p["razao_soci"] or "").title()),
             "finalidade": p["finalidade"], "situacao": p["situacao"], "metodo_alteamento": p["metodo_con"],
             "dano_potencial": velha.get("dano_potencial", ""), "classe": velha.get("classe", ""),
             "altura_m": num(p["altura"]), "volume_m3": num(p["volume_res"]), "residuo": p["classif_ab"]}
        linhas.append(r)
        e, n = M["T"](g.x, g.y)  # grade de 25 m do mapa (a mesma origem de gerar_distritos.py)
        pontos.append({"x": round((e - 611417.6557) / 25), "y": round((7770041.8566 - n) / 25), "nome": r["estrutura"],
                       "emp": r["empreendedor"], "sit": r["situacao"], "pda": r["dano_potencial"], "classe": r["classe"],
                       "met": r["metodo_alteamento"], "fin": r["finalidade"]})
    if not 5 <= len(linhas) <= 3 * max(len(antigas), 10):
        raise ValueError(f"{len(linhas)} barragens no município: número fora do esperado, arquivo mantido")
    ordem = sorted(range(len(linhas)), key=lambda k: int(linhas[k]["id_sigibar"]))
    mudou = escrever("mineracao_barragens.csv", list(linhas[0]), [linhas[k] for k in ordem])
    caminho = os.path.join(DADOS, "mapa_mineracao.json")
    with open(caminho, encoding="utf-8") as f:
        mapa = json.load(f)
    if mapa["barragens"] != [pontos[k] for k in ordem]:
        mapa["barragens"] = [pontos[k] for k in ordem]
        with open(caminho, "w", encoding="utf-8", newline="") as f:
            json.dump(mapa, f, ensure_ascii=False, separators=(",", ":"))
        mudou = True
    return mudou, f"{len(linhas)} barragens dentro do município (antes: {len(antigas)}); dano potencial e classe de 2024"


# ------------------------------------------- 2. processos minerários (ANM via IDE)
def processos_anm():
    from shapely.geometry import shape
    from shapely.ops import transform, unary_union
    M = municipio()
    fs = wfs("ide_1706_mg_processos_minerarios_pol", bbox=M["bbox"])
    por_fase, geoms, subs = defaultdict(int), defaultdict(list), Counter()
    for f in fs:
        g = transform(M["T"], shape(f["geometry"]))
        if not g.is_valid:
            g = g.buffer(0)
        if not g.intersects(M["utm"]):
            continue
        i = g.intersection(M["utm"])
        if i.area <= 0:
            continue
        p = f["properties"]
        por_fase[p["fase"]] += 1
        geoms[p["fase"]].append(i)
        subs[p["subs"]] += 1
    total = sum(por_fase.values())
    antigas = ler("mineracao_processos_anm_fase.csv")
    antes = sum(int(r["processos"]) for r in antigas)
    if total < 100 or abs(total - antes) > 0.4 * antes:
        raise ValueError(f"{total} processos (antes {antes}): variação grande demais, arquivo mantido para conferência manual")
    area_mun = M["utm"].area / 1e4
    nome_fase = {norm(r["fase"]): r["fase"] for r in antigas}
    fases = []
    for k, n in sorted(por_fase.items(), key=lambda x: -x[1]):
        a = unary_union(geoms[k]).area / 1e4  # área sem dupla contagem de sobreposições
        fases.append({"fase": nome_fase.get(norm(k), k.capitalize()), "processos": n,
                      "area_ha": round(a), "pct_municipio": round(a / area_mun * 100, 1)})
    fases.sort(key=lambda r: -r["area_ha"])
    m1 = escrever("mineracao_processos_anm_fase.csv", ["fase", "processos", "area_ha", "pct_municipio"], fases)
    # substâncias: "FERRO" e "MINÉRIO DE FERRO" são o mesmo bem no cadastro
    junta = {"ferro": "minerio de ferro", "ouro": "minerio de ouro", "dado nao cadastrado": "nao informado"}
    nome_sub = {norm(r["substancia"]): r["substancia"] for r in ler("mineracao_processos_anm_substancia.csv")}
    agg = Counter()
    for s, n in subs.items():
        agg[junta.get(norm(s), norm(s))] += n
    ordem = list(nome_sub)
    sub = [{"substancia": nome_sub.get(k, k.capitalize()), "processos": n}
           for k, n in sorted(agg.items(), key=lambda x: (-x[1], ordem.index(x[0]) if x[0] in ordem else 999, x[0]))]
    m2 = escrever("mineracao_processos_anm_substancia.csv", ["substancia", "processos"], sub)
    return m1 or m2, f"{total} processos ativos em Ouro Preto (antes: {antes})"


# ------------------------------------------------ 3. finanças (SICONFI + IBGE)
def populacao(ano):
    url = f"https://apisidra.ibge.gov.br/values/t/6579/n6/{','.join(COD.values())}/v/9324/p/{ano}"
    try:
        d = get_json(url)
    except Exception:
        return None
    out = {}
    for r in d[1:]:
        for m, c in COD.items():
            if r.get("D1C") == c and r.get("V") not in (None, "", "...", "-"):
                out[m] = float(r["V"])
    return out if len(out) == 3 else None


def dca(ano, cod, anexo):
    url = ("https://apidatalake.tesouro.gov.br/ords/siconfi/tt/dca?"
           + urllib.parse.urlencode({"an_exercicio": ano, "no_anexo": anexo, "id_ente": cod}))
    return get_json(url).get("items", [])


def financas_ano(ano):
    pop = populacao(ano)
    if not pop:
        return None, "estimativa de população do IBGE ainda não publicada"
    linhas = []
    for m, c in COD.items():
        ie, ic = dca(ano, c, "DCA-Anexo I-E"), dca(ano, c, "DCA-Anexo I-C")
        amb = [x["valor"] for x in ie if x["coluna"] == "Despesas Empenhadas" and str(x["conta"]).startswith("18 - ")]
        cfem = [x["valor"] for x in ic if x["coluna"] == "Receitas Brutas Realizadas" and str(x["cod_conta"]).startswith("RO1.7.1.2.51")]
        if not ie or not ic:
            return None, f"DCA {ano} de {m} ainda não entregue ao Tesouro"
        linhas.append({"municipio": m, "ano": ano,
                       "gasto_gestao_ambiental_rs_hab": round((amb[0] if amb else 0) / pop[m], 1),
                       "cfem_rs_hab": round((cfem[0] if cfem else 0) / pop[m])})
    return linhas, ""


def financas():
    atual = ler("financas_municipais.csv")
    ultimo = max(int(r["ano"]) for r in atual)
    det = []
    # conferência: recalcula o último ano já publicado e compara
    chk, _ = financas_ano(ultimo)
    if chk:
        for r in chk:
            v = next(a for a in atual if a["municipio"] == r["municipio"] and int(a["ano"]) == ultimo)
            for k in ("gasto_gestao_ambiental_rs_hab", "cfem_rs_hab"):
                if abs(float(v[k]) - float(r[k])) > max(1.0, 0.02 * float(v[k])):
                    det.append(f"revisão na fonte: {r['municipio']} {ultimo} {k} {v[k]}→{r[k]} (não aplicada)")
    novos = []
    for ano in range(ultimo + 1, HOJE.year):
        l, motivo = financas_ano(ano)
        if not l:
            det.append(f"{ano}: {motivo}")
            break
        novos += l
    if not novos:
        return False, "; ".join(det) or f"nenhum ano novo depois de {ultimo}"
    linhas = sorted(atual + novos, key=lambda r: (list(COD).index(r["municipio"]), int(r["ano"])))
    escrever("financas_municipais.csv", list(atual[0].keys()), linhas)
    return True, f"acrescentado(s) {sorted({r['ano'] for r in novos})}" + ("; " + "; ".join(det) if det else "")


# --------------------------------------- 4. emprego na indústria extrativa (CEMPRE)
def emprego():
    atual = ler("emprego_industria_extrativa.csv")
    ultimo = max(int(r["ano"]) for r in atual)
    lista = get_json("https://servicodados.ibge.gov.br/api/v3/agregados?pesquisa=CL")
    cands = []
    for grupo in lista:
        for t in grupo.get("agregados", []):
            n = norm(t["nome"])
            if "cnae 2.0" in n and "pessoal ocupado" in n and "secao" in n:
                cands.append(t["id"])
    melhor = None
    for tid in cands:
        meta = get_json(f"https://servicodados.ibge.gov.br/api/v3/agregados/{tid}/metadados")
        if "N6" not in meta.get("nivelTerritorial", {}).get("Administrativo", []):
            continue
        fim = int(meta["periodicidade"]["fim"])
        if melhor is None or fim > melhor[1]:
            melhor = (tid, fim, meta)
    if not melhor:
        raise ValueError("nenhuma tabela do Cadastro Central de Empresas por seção da CNAE com dados municipais")
    tid, fim, meta = melhor
    if fim <= ultimo:
        return False, f"tabela {tid} do IBGE vai até {fim}; nada novo depois de {ultimo}"
    var = next(v["id"] for v in meta["variaveis"] if norm(v["nome"]) == "pessoal ocupado total")
    cl = next(c for c in meta["classificacoes"] if "cnae" in norm(c["nome"]))
    tot = next(c["id"] for c in cl["categorias"] if norm(c["nome"]) == "total")
    ext = next(c["id"] for c in cl["categorias"] if norm(c["nome"]).startswith("b ") and "extrativ" in norm(c["nome"]))
    url = (f"https://servicodados.ibge.gov.br/api/v3/agregados/{tid}/periodos/{ultimo}-{fim}/variaveis/{var}"
           f"?localidades=N6[{','.join(COD.values())}]&classificacao={cl['id']}[{tot},{ext}]")
    res = get_json(url)
    val = defaultdict(dict)  # (municipio, ano) -> {cat: valor}
    for r in res[0]["resultados"]:
        cat = list(r["classificacoes"][0]["categoria"].keys())[0]
        for s in r["series"]:
            m = next(k for k, c in COD.items() if c == s["localidade"]["id"])
            for ano, v in s["serie"].items():
                try:
                    val[(m, int(ano))][cat] = float(v)
                except ValueError:
                    pass
    det = []
    for m in COD:  # conferência com o último ano publicado
        d = val.get((m, ultimo), {})
        if str(tot) in d and str(ext) in d:
            v = round(d[str(ext)] / d[str(tot)] * 100, 2)
            a = float(next(r["pct_pessoal_ocupado"] for r in atual if r["municipio"] == m and int(r["ano"]) == ultimo))
            if abs(v - a) > 0.3:
                det.append(f"revisão na fonte: {m} {ultimo} {a}→{v} (não aplicada)")
    novos = []
    for (m, ano), d in val.items():
        if ano > ultimo and str(tot) in d and str(ext) in d and d[str(tot)] > 0:
            novos.append({"municipio": m, "ano": ano, "pct_pessoal_ocupado": round(d[str(ext)] / d[str(tot)] * 100, 2)})
    anos_ok = sorted({r["ano"] for r in novos if sum(1 for x in novos if x["ano"] == r["ano"]) == 3})
    novos = [r for r in novos if r["ano"] in anos_ok]
    if not novos:
        return False, "; ".join(det) or "sem anos novos completos para os três municípios"
    linhas = sorted(atual + novos, key=lambda r: (list(COD).index(r["municipio"]), int(r["ano"])))
    escrever("emprego_industria_extrativa.csv", list(atual[0].keys()), linhas)
    return True, f"tabela {tid}: acrescentado(s) {anos_ok}" + ("; " + "; ".join(det) if det else "")


# ------------------------------------------------ 5. CFEM por substância (ANM)
CFEM_URL = "https://app.anm.gov.br/dadosabertos/ARRECADACAO/CFEM_Arrecadacao.csv"

def cfem():
    atual = ler("mineracao_cfem_substancia.csv")
    ultimo = max(int(r["ano"]) for r in atual)
    alvo = HOJE.year - 1  # só anos completos
    raw = get(CFEM_URL, timeout=900, tentativas=5)  # o servidor da ANM às vezes derruba downloads grandes
    txt = raw.decode("latin-1")
    sep = ";" if txt[:2000].count(";") > txt[:2000].count(",") else ","
    rd = csv.reader(io.StringIO(txt), delimiter=sep)
    cab = [norm(c) for c in next(rd)]
    def col(*nomes):
        for i, c in enumerate(cab):
            if any(n == c or n in c for n in nomes):
                return i
        raise ValueError(f"coluna {nomes} não encontrada no arquivo da ANM: {cab}")
    i_ano, i_sub, i_mun = col("ano"), col("substancia"), col("municipio")
    i_uf, i_val, i_proc = col("uf"), col("valorrecolhido", "valor recolhido", "valor"), col("processo")
    soma, procs = defaultdict(float), defaultdict(set)
    for r in rd:
        if len(r) <= max(i_ano, i_sub, i_mun, i_uf, i_val, i_proc):
            continue
        if norm(r[i_uf]) != "mg" or norm(r[i_mun]) != "ouro preto":
            continue
        try:
            ano = int(r[i_ano][:4])
            v = float(r[i_val].replace(".", "").replace(",", ".")) if "," in r[i_val] else float(r[i_val])
        except ValueError:
            continue
        k = (ano, norm(r[i_sub]))
        soma[k] += v
        procs[k].add(r[i_proc])
    nome = {norm(r["substancia"]): r["substancia"] for r in atual}
    # conferência com o último ano já publicado
    pub = sum(float(r["cfem_rs"]) for r in atual if int(r["ano"]) == ultimo)
    rec = sum(v for (a, _), v in soma.items() if a == ultimo)
    det = [f"conferência {ultimo}: arquivo R$ {pub:,.0f}, ANM agora R$ {rec:,.0f}"]
    novos = []
    for ano in range(ultimo + 1, alvo + 1):
        ks = sorted([k for k in soma if k[0] == ano], key=lambda k: -soma[k])
        novos += [{"ano": ano, "substancia": nome.get(k[1], k[1].capitalize()), "titulos": len(procs[k]),
                   "cfem_rs": round(soma[k], 2)} for k in ks]
    if not novos:
        return False, f"nenhum ano completo novo depois de {ultimo}; " + det[0]
    escrever("mineracao_cfem_substancia.csv", list(atual[0].keys()), atual + novos)
    return True, f"acrescentado(s) {sorted({r['ano'] for r in novos})}; " + det[0]


# ------------------------------------- 6. links externos e fontes ao vivo do mapa
def status_url(url, timeout=20):
    try:
        req = urllib.request.Request(url, headers={**UA, "User-Agent": "Mozilla/5.0 (PromoSAT-OP link check)"})
        with urllib.request.urlopen(req, timeout=timeout) as r:
            r.read(2048)
            return r.status
    except urllib.error.HTTPError as e:
        return e.code
    except Exception as e:
        return type(e).__name__


def links():
    import re
    html = open(os.path.join(RAIZ, "index.html"), encoding="utf-8").read()
    urls = sorted(set(re.findall(r'href="(https?://[^"]+)"', html)))
    from concurrent.futures import ThreadPoolExecutor
    with ThreadPoolExecutor(12) as ex:
        estados = list(ex.map(status_url, urls))
    quebrados = []
    for u, st in zip(urls, estados):
        # 401, 403 e 429: o site existe mas recusa robôs; não é link quebrado
        if not (isinstance(st, int) and (st < 400 or st in (401, 403, 405, 429))):
            quebrados.append(f"{u} ({st})")
    if len(quebrados) > 0:
        raise ValueError(f"{len(quebrados)} de {len(urls)} links sem resposta: " + "; ".join(quebrados))
    return False, f"{len(urls)} links externos respondendo"


def fontes_ao_vivo():
    hoje = HOJE.year
    testes = {
        "INPE, focos de calor": "https://terrabrasilis.dpi.inpe.br/queimadas/geoserver/wfs?service=WFS&version=2.0.0&request=GetFeature&typeNames=dados_abertos:focos_mesatual_br_satref&outputFormat=application/json&count=1",
        "MapBiomas Alerta": "https://geoserver.alerta.mapbiomas.org/geoserver/wfs?service=WFS&version=1.0.0&request=GetFeature&typeName=mapbiomas-alertas:dashboard-alert-shapefile&maxFeatures=1&outputFormat=application/json",
        "IDE-Sisema (camadas do mapa)": WFS.replace("/wfs", "/wms") + "?service=WMS&request=GetCapabilities&version=1.1.1",
        "Prefeitura, bairros oficiais": "https://webgis.ouropreto.mg.gov.br/geoserver/wms?service=WMS&version=1.1.1&request=GetMap&layers=pmop:ide_limt_op_limite_bairros_smduh_2021_pol&srs=EPSG:4326&bbox=-43.53,-20.41,-43.47,-20.36&width=64&height=64&format=image/png",
    }
    fora = [f"{n} ({st})" for n, u in testes.items() if not (isinstance(st := status_url(u, 90), int) and st < 400)]
    if fora:
        raise ValueError("fora do ar agora: " + "; ".join(fora))
    return False, "todas respondendo: " + ", ".join(testes)


# ------------------------------------- 7. finanças públicas detalhadas (SICONFI/DCA)
RECEITAS = [  # (campo, padrão no nome da conta, normalizado)
    ("impostos_taxas", r"^impostos, taxas e contribuicoes de melhoria$|^receita tributaria$"),
    ("iss", r"servicos de qualquer natureza|issqn"),
    ("iptu", r"propriedade predial"),
    ("itbi", r"inter vivos"),
    ("irrf", r"renda.*retido na fonte"),
    ("transf_correntes", r"^transferencias correntes$"),
    ("fpm", r"fundo de participacao dos? municipios"),
    ("icms", r"cota-parte do icms|cota-parte do imposto sobre operacoes relativas a circulacao"),
    ("ipva", r"cota-parte do ipva|cota-parte do imposto sobre a propriedade de veiculos"),
    ("cfem", r"recursos minerais"),
    ("fundeb", r"fundeb|manutencao e desenvolvimento da educacao basica"),
    ("sus", r"sistema unico de saude"),
    ("receita_capital", r"^receitas de capital$"),
    ("receita_corrente", r"^receitas correntes$"),
]
DESPESAS = [
    ("desp_corrente", r"^despesas correntes$"), ("pessoal", r"^pessoal e encargos sociais$"),
    ("juros", r"^juros e encargos da divida$"), ("desp_capital", r"^despesas de capital$"),
    ("investimentos", r"^investimentos$"), ("amortizacao", r"^amortizacao da divida$"),
]


def _conta(x):
    """('1.7.1.1.51', 'cota-parte do fundo ...') a partir do texto da conta."""
    import re
    t = str(x.get("conta") or "")
    m = re.match(r"\s*([\d.]+)\s*-?\s*(.*)$", t)
    nome = norm(m.group(2) if m else t)
    cc = re.match(r"[A-Z]{2}([\d.]+)$", str(x.get("cod_conta") or ""))
    bruto = cc.group(1) if cc else (m.group(1) if m else "")
    cod = re.sub(r"(\.0+)+$", "", bruto.strip("."))
    return cod, nome


def _soma(itens, coluna, padrao):
    import re
    achados = []
    for x in itens:
        if x.get("coluna") != coluna:
            continue
        cod, nome = _conta(x)
        if not cod or nome.startswith("deducao") or not re.search(padrao, nome):
            continue
        achados.append((cod, float(x["valor"] or 0)))
    # fica só com as contas mais agregadas (descarta as que são subcontas de outra achada)
    cods = {c for c, _ in achados}
    topo = [(c, v) for c, v in achados if not any(c != o and c.startswith(o + ".") for o in cods)]
    vistos, total = set(), 0.0
    for c, v in topo:
        if c not in vistos:
            vistos.add(c)
            total += v
    return round(total, 2) if topo else None


def _populacoes(anos):
    pop = defaultdict(dict)
    try:
        d = get_json(f"https://apisidra.ibge.gov.br/values/t/6579/n6/{','.join(COD.values())}/v/9324/p/all")
        for r in d[1:]:
            m = next((k for k, c in COD.items() if c == r.get("D1C")), None)
            if m and r.get("V") not in (None, "", "...", "-"):
                pop[m][int(r["D3C"])] = float(r["V"])
    except Exception:
        pass
    censo = {"Ouro Preto": 74821, "Mariana": 61387, "Itabirito": 53365}
    for m in COD:
        pop[m][2022] = censo[m]
        conhecidos = sorted(pop[m])
        for a in anos:  # interpola anos sem estimativa
            if a not in pop[m]:
                ant = [k for k in conhecidos if k < a]
                dep = [k for k in conhecidos if k > a]
                if ant and dep:
                    a0, a1 = ant[-1], dep[0]
                    pop[m][a] = pop[m][a0] + (pop[m][a1] - pop[m][a0]) * (a - a0) / (a1 - a0)
                elif ant:
                    pop[m][a] = pop[m][ant[-1]]
    return pop


def financas_publicas():
    anos = list(range(2015, HOJE.year))
    pop = _populacoes(anos)
    linhas = []
    for m, c in COD.items():
        for ano in anos:
            ic, idd = dca(ano, c, "DCA-Anexo I-C"), dca(ano, c, "DCA-Anexo I-D")
            if not ic or not idd:
                continue
            r = {"municipio": m, "ano": ano, "populacao": round(pop[m].get(ano) or 0)}
            r["receita_total"] = next((float(x["valor"]) for x in ic if x["cod_conta"] == "TotalReceitas" and x["coluna"] == "Receitas Brutas Realizadas"), None)
            for campo, pad in RECEITAS:
                r[campo] = _soma(ic, "Receitas Brutas Realizadas", pad)
            ded = [float(x["valor"] or 0) for x in ic if x["coluna"] == "Deduções - FUNDEB" and x["cod_conta"] == "TotalReceitas"]
            ded = ded or [float(x["valor"] or 0) for x in ic if x["coluna"] == "Deduções - FUNDEB" and _conta(x)[1] == "receitas correntes"]
            r["deducao_fundeb"] = round(ded[0], 2) if ded else None
            r["despesa_total"] = next((float(x["valor"]) for x in idd if x["cod_conta"] == "TotalDespesas" and x["coluna"] == "Despesas Liquidadas"), None)
            for campo, pad in DESPESAS:
                r[campo] = _soma(idd, "Despesas Liquidadas", pad)
            linhas.append(r)
    # conferência com valores lidos à mão no SICONFI (Ouro Preto, 2024)
    ref = {"iss": 202416786.75, "icms": 257163625.17, "cfem": 84218236.18, "investimentos": 158414935.37, "pessoal": 260241855.01}
    op = next((r for r in linhas if r["municipio"] == "Ouro Preto" and r["ano"] == 2024), None)
    if not op:
        raise ValueError("Ouro Preto 2024 não veio do SICONFI")
    erros = [f"{k}: {op[k]} ≠ {v}" for k, v in ref.items() if op[k] is None or abs(op[k] - v) > max(1, 0.005 * v)]
    if erros:
        raise ValueError("conferência falhou, arquivo mantido: " + "; ".join(erros))
    campos = ["municipio", "ano", "populacao", "receita_total", "receita_corrente", "deducao_fundeb"] + \
             [c for c, _ in RECEITAS if c != "receita_corrente"] + ["despesa_total"] + [c for c, _ in DESPESAS]
    mudou = escrever("financas_publicas.csv", campos, linhas)
    # IPCA (dezembro de cada ano) para valores reais
    d = get_json("https://apisidra.ibge.gov.br/values/t/1737/n1/all/v/2266/p/all")
    ipca = [{"ano": int(x["D3C"][:4]), "indice_dezembro": float(x["V"])} for x in d[1:] if x["D3C"].endswith("12") and int(x["D3C"][:4]) >= 2010]
    m2 = escrever("ipca_dezembro.csv", ["ano", "indice_dezembro"], ipca)
    # valor adicionado bruto por setor (PIB dos municípios)
    d = get_json(f"https://apisidra.ibge.gov.br/values/t/5938/n6/{','.join(COD.values())}/v/513,517,6575,525/p/all")
    nomes = {"513": "agropecuaria", "517": "industria", "6575": "servicos", "525": "administracao_publica"}
    vab = defaultdict(dict)
    for x in d[1:]:
        mm = next((k for k, cc in COD.items() if cc == x["D1C"]), None)
        if mm and x["V"] not in ("", "...", "-"):
            vab[(mm, int(x["D3C"]))][nomes[x["D2C"]]] = float(x["V"])
    vl = [{"municipio": k[0], "ano": k[1], **{n: v.get(n) for n in nomes.values()}} for k, v in sorted(vab.items(), key=lambda z: (list(COD).index(z[0][0]), z[0][1])) if len(v) == 4]
    m3 = escrever("vab_setores.csv", ["municipio", "ano"] + list(nomes.values()), vl)
    anos_ok = sorted({r["ano"] for r in linhas})
    return (mudou or m2 or m3), f"{len(linhas)} anos-município ({anos_ok[0]}–{anos_ok[-1]}); conferência com 2024 ok; VAB até {max(r['ano'] for r in vl)}"


# ------------------------------------- 8. cavidades (CECAV via IDE-Sisema) e minas históricas (KML)
def cavidades():
    from shapely.geometry import Point
    M = municipio()
    fs = wfs("ide_2001_mg_raio_protecao_cavidades_pol", bbox=M["bbox"])
    out, vistos = [], set()
    for f in fs:
        p = f["properties"]
        try:
            pt = Point(float(p["longitude"]), float(p["latitude"]))
        except (TypeError, ValueError, KeyError):
            continue
        if p.get("num_canie") in vistos or not M["geo"].contains(pt):
            continue
        vistos.add(p.get("num_canie"))
        out.append({"type": "Feature", "properties": {"nome": p.get("nome"), "canie": p.get("num_canie"), "validacao": p.get("nvl_valida")},
                    "geometry": {"type": "Point", "coordinates": [round(pt.x, 5), round(pt.y, 5)]}})
    antes = len(json.load(open(os.path.join(DADOS, "mapa_cavidades.json")))["features"]) if os.path.exists(os.path.join(DADOS, "mapa_cavidades.json")) else 0
    if len(out) < 100 or (antes and len(out) < 0.7 * antes):
        raise ValueError(f"{len(out)} cavidades (antes {antes}): número fora do esperado, arquivo mantido")
    novo = json.dumps({"type": "FeatureCollection", "features": out}, ensure_ascii=False, separators=(",", ":"))
    pth = os.path.join(DADOS, "mapa_cavidades.json")
    mudou = not os.path.exists(pth) or open(pth, encoding="utf-8").read() != novo
    if mudou:
        open(pth, "w", encoding="utf-8").write(novo)
    extra = ""
    try:
        extra = "; " + cavidades_em_lavra(out, M)
    except Exception as e:  # o cruzamento é complementar: não derruba a atualização das cavidades
        extra = f"; cruzamento com processos falhou ({type(e).__name__})"
    return mudou, f"{len(out)} cavidades do CANIE dentro do município (antes: {antes}){extra}"


FASES_LAVRA = {"CONCESSÃO DE LAVRA", "REQUERIMENTO DE LAVRA", "LAVRA GARIMPEIRA", "REQUERIMENTO DE LAVRA GARIMPEIRA",
               "LICENCIAMENTO", "REQUERIMENTO DE LICENCIAMENTO", "DIREITO DE REQUERER A LAVRA"}

def cavidades_em_lavra(cavs, M):
    """Cavidades dentro de processos minerários da ANM, e em fase de lavra; guarda a série em cavidades_em_processos.csv."""
    from shapely.geometry import shape as _shape, Point
    polys = []
    for f in wfs("ide_1706_mg_processos_minerarios_pol", bbox=M["bbox"]):
        try:
            g = _shape(f["geometry"]).buffer(0)
        except Exception:
            continue
        if g.intersects(M["geo"]):
            polys.append((g, str(f["properties"].get("fase") or "").upper()))
    tot = dentro = lavra = 0
    for c in cavs:
        pt = Point(*c["geometry"]["coordinates"])
        tot += 1
        fases = [fz for g, fz in polys if g.contains(pt)]
        dentro += bool(fases)
        lavra += any(fz in FASES_LAVRA for fz in fases)
    pth = os.path.join(DADOS, "cavidades_em_processos.csv")
    campos = ["data", "cavidades", "em_processos", "em_fase_lavra", "pct_em_fase_lavra"]
    linhas = list(csv.DictReader(open(pth, encoding="utf-8"))) if os.path.exists(pth) else []
    nova = {"data": HOJE.strftime("%Y-%m-%d"), "cavidades": tot, "em_processos": dentro, "em_fase_lavra": lavra,
            "pct_em_fase_lavra": round(100 * lavra / tot, 1) if tot else ""}
    if not linhas or any(str(linhas[-1][k]) != str(nova[k]) for k in campos[1:]):
        linhas.append(nova)
        escrever("cavidades_em_processos.csv", campos, linhas)
    return f"{lavra} em áreas com fase de lavra ({nova['pct_em_fase_lavra']}%)"


MINAS_MID = "1U5ggzlsWZH0d0tNrV_oiopm3ctA"

def minas_historicas():
    import re, html as _h
    import xml.etree.ElementTree as ET
    raw = get(f"https://www.google.com/maps/d/kml?mid={MINAS_MID}&forcekml=1", timeout=180)
    if raw[:2] == b"PK":
        raw = zipfile.ZipFile(io.BytesIO(raw)).read("doc.kml")
    root = ET.fromstring(raw)
    ns = {"k": root.tag.split("}")[0].strip("{")} if root.tag.startswith("{") else {"k": ""}
    q = lambda t: f"k:{t}" if ns["k"] else t
    def coords(txt):
        pts = []
        for c in (txt or "").split():
            v = c.split(",")
            if len(v) >= 2:
                pts.append([round(float(v[0]), 6), round(float(v[1]), 6)])
        return pts
    def limpa(t):
        t = re.sub(r"<br\s*/?>", "\n", t or "", flags=re.I)
        t = re.sub(r"<[^>]+>", "", t)
        return _h.unescape(t).strip()[:600]
    feats = []
    def walk(el, pasta):
        for ch in el:
            tag = ch.tag.split("}")[-1]
            if tag in ("Folder", "Document"):
                nm = ch.find(q("name"))
                walk(ch, (nm.text.strip() if nm is not None and nm.text else pasta))
            elif tag == "Placemark":
                nm = ch.find(q("name")); ds = ch.find(q("description"))
                props = {"nome": (nm.text or "").strip() if nm is not None else "", "camada": pasta or "",
                         "descricao": limpa(ds.text if ds is not None else "")}
                geoms = []
                for g in ch.iter():
                    gt = g.tag.split("}")[-1]
                    if gt == "Point":
                        c = coords(g.find(q("coordinates")).text)
                        if c: geoms.append({"type": "Point", "coordinates": c[0]})
                    elif gt == "LineString":
                        c = coords(g.find(q("coordinates")).text)
                        if len(c) > 1: geoms.append({"type": "LineString", "coordinates": c})
                    elif gt == "Polygon":
                        ob = g.find(f"{q('outerBoundaryIs')}/{q('LinearRing')}/{q('coordinates')}")
                        c = coords(ob.text if ob is not None else "")
                        if len(c) > 2: geoms.append({"type": "Polygon", "coordinates": [c]})
                for gm in geoms:
                    feats.append({"type": "Feature", "properties": props, "geometry": gm})
    walk(root, "")
    if len(feats) < 5:
        raise ValueError(f"o mapa trouxe só {len(feats)} feições; arquivo mantido")
    novo = json.dumps({"type": "FeatureCollection", "features": feats}, ensure_ascii=False, separators=(",", ":"))
    pth = os.path.join(DADOS, "mapa_minas_historicas_kml.json")
    mudou = not os.path.exists(pth) or open(pth, encoding="utf-8").read() != novo
    if mudou:
        open(pth, "w", encoding="utf-8").write(novo)
    cam = Counter(f["properties"]["camada"] for f in feats)
    return mudou, f"{len(feats)} feições em {len(cam)} camadas: " + "; ".join(f"{k or 'sem nome'} ({v})" for k, v in cam.most_common())[:300]


# ------------------------------------- 9. qualidade da água (IQA do Igam, via IDE-Sisema)
def iqa():
    from shapely.geometry import shape as _shape
    M = municipio()
    fs = wfs("ide_2201_mg_indice_qualidade_agua_pto", bbox=M["bbox"])
    nomes = {"Medio": "Médio", "Bom": "Bom", "Ruim": "Ruim", "Muito Ruim": "Muito ruim", "Excelente": "Excelente"}
    def cl(x): return "Excelente" if x > 90 else "Bom" if x > 70 else "Médio" if x > 50 else "Ruim" if x > 25 else "Muito ruim"
    rows, pts = [], []
    for f in fs:
        p = f["properties"]; g = _shape(f["geometry"])
        if not M["geo"].contains(g):
            continue
        est = p.get("estação") or p.get("estacao")
        nome = " ".join(t for t in [p.get("nogenerico"), p.get("noligacao"), p.get("noespecif")] if t)
        for a in range(2000, HOJE.year):
            v = p.get(f"iqa{a}")
            if isinstance(v, (int, float)):
                c = nomes.get(p.get(f"iqa_{a}_v") or p.get(f"iqa{a}_fa") or "", "") or cl(v)
                rows.append({"estacao": est, "curso_dagua": nome, "bacia": "Rio das Velhas" if est.startswith(("AV", "BV")) else "Rio Doce", "ano": a, "iqa": v, "classe": c})
            elif v and "Nao" not in str(v) and "Não" not in str(v):
                rows.append({"estacao": est, "curso_dagua": nome, "bacia": "Rio das Velhas" if est.startswith(("AV", "BV")) else "Rio Doce", "ano": a, "iqa": "", "classe": nomes.get(v, v)})
        mine = [r for r in rows if r["estacao"] == est]
        u = max(mine, key=lambda r: r["ano"]) if mine else {}
        pts.append({"type": "Feature", "properties": {"estacao": est, "curso": nome, "ano": u.get("ano"), "iqa": u.get("iqa"), "classe": u.get("classe")}, "geometry": {"type": "Point", "coordinates": [round(g.x, 5), round(g.y, 5)]}})
    if len(pts) < 3:
        raise ValueError(f"só {len(pts)} estações no município; arquivo mantido")
    m1 = escrever("qualidade_agua_iqa.csv", ["estacao", "curso_dagua", "bacia", "ano", "iqa", "classe"], rows)
    novo = json.dumps({"type": "FeatureCollection", "features": pts}, ensure_ascii=False, separators=(",", ":"))
    pth = os.path.join(DADOS, "mapa_estacoes_iqa.json")
    m2 = not os.path.exists(pth) or open(pth, encoding="utf-8").read() != novo
    if m2:
        open(pth, "w", encoding="utf-8").write(novo)
    ult = max(r["ano"] for r in rows)
    return (m1 or m2), f"{len(pts)} estações do Igam no município; último ano com IQA: {ult}"


# --------------------------------- 10. contaminação por tóxicos (CT do Igam, via IDE-Sisema)
def contaminacao_toxicos():
    from shapely.geometry import shape as _shape
    M = municipio()
    rows = []
    for f in wfs("ide_2201_mg_contaminacao_toxicos_pto", bbox=M["bbox"]):
        p = f["properties"]
        if not M["geo"].contains(_shape(f["geometry"])):
            continue
        est = p.get("estação") or p.get("estacao")
        for a in range(2000, HOJE.year):
            v = p.get(f"ct{a}")
            if v and "Nao" not in str(v) and "Não" not in str(v):
                rows.append({"estacao": est, "curso": p.get("noriocomp"), "ano": a, "ct": v})
    if len({r["estacao"] for r in rows}) < 3:
        raise ValueError("menos de 3 estações com CT no município; arquivo mantido")
    rows.sort(key=lambda r: (r["estacao"], r["ano"]))
    m = escrever("contaminacao_toxicos_igam.csv", ["estacao", "curso", "ano", "ct"], rows)
    ult = max(r["ano"] for r in rows)
    altas = sum(1 for r in rows if r["ano"] == ult and r["ct"] in ("Alta", "Media", "Média"))
    return m, f"{len({r['estacao'] for r in rows})} estações; em {ult}, {altas} com contaminação média ou alta"


# ------------------------------------------------------------------- execução

# ------------------------------------------- camadas da Prefeitura para a ficha do lugar
PMOP_WFS = "https://webgis.ouropreto.mg.gov.br/geoserver/wfs"
PMOP_FICHA = {
    "tfe": "pmop:ide_rvpd_lim_tombamento_fed_iphan_2026_pol",
    "tes": "pmop:ide_rvpd_lim_tombamento_est_iepha_2026_pol",
    "tmu": "pmop:ide_rvpd_lim_tombamento_mun_pmop_2026_pol",
    "bai": "pmop:ide_limt_op_limite_bairros_smduh_2021_pol",
    "pmr": "pmop:ide_sgri_op_set_risco_pmrr_2024_pol",  # setores de risco do PMRR 2024
}


def pmop_ficha():
    """Tombamentos e bairros do webGIS da Prefeitura, simplificados, para a ficha do lugar.
    O servidor da Prefeitura não libera consultas do navegador (CORS), então o mapa usa esta cópia."""
    from shapely.geometry import shape, mapping
    import warnings; warnings.filterwarnings("ignore")
    out = {"fonte": "Prefeitura de Ouro Preto (IDE-OP), via WFS", "camadas": {}}
    for k, lyr in PMOP_FICHA.items():
        q = {"service": "WFS", "version": "1.0.0", "request": "GetFeature", "typeName": lyr,
             "outputFormat": "application/json", "srsName": "EPSG:4326"}
        feats = get_json(PMOP_WFS + "?" + urllib.parse.urlencode(q), timeout=300)["features"]
        itens = []
        for f in feats:
            if not f.get("geometry"):
                continue
            g = shape(f["geometry"]).buffer(0).simplify(0.00004, preserve_topology=True)
            pr = f.get("properties") or {}
            nome = next((str(v) for kk, v in pr.items() if v and re.search(r"nome|bairro|denomina|descri|bem", kk, re.I)), "")
            gj = mapping(g)
            def rnd(c):
                return [rnd(x) for x in c] if isinstance(c[0], (list, tuple)) else [round(c[0], 5), round(c[1], 5)]
            it = {"nome": nome.strip()[:120], "g": {"type": gj["type"], "coordinates": rnd(gj["coordinates"])}}
            if k == "pmr":  # só grau, processo e data; sem contagem de moradores por setor
                it.update(nome=str(pr.get("D_SETOR") or "").strip(), r=str(pr.get("G_RISCO") or "").strip().upper(),
                          p=re.sub(r"\bEnxurada\b", "Enxurrada", str(pr.get("PROCESSOS") or "").strip()),
                          d=str(pr.get("DATA") or "")[:7], reg=str(pr.get("REGI_O") or "").strip())
            itens.append(it)
        out["camadas"][k] = itens
    novo = json.dumps(out, ensure_ascii=False, separators=(",", ":"))
    p = os.path.join(DADOS, "mapa_pmop_ficha.json")
    velho = open(p, encoding="utf-8").read() if os.path.exists(p) else ""
    if novo == velho:
        return False, "sem mudança"
    open(p, "w", encoding="utf-8").write(novo)
    return True, ", ".join(f"{k}: {len(v)}" for k, v in out["camadas"].items())


# ------------------------------------------- áreas prioritárias do PMMA 2025 (Prefeitura) para a ficha do lugar
PMMA_CLASSES = ["Muito baixa", "Baixa", "Intermediária 1", "Intermediária 2", "Intermediária 3", "Intermediária 4",
                "Intermediária 5", "Intermediária 6", "Alta", "Muito alta"]
PMMA_CAMADAS = {"conservacao": "pmop:ide_iprt_op_pmmaconser_smmads_2025", "recuperacao": "pmop:ide_iprt_op_pmmarecu_smmads_2025"}


def pmma_prioridades():
    """Rasteriza as áreas prioritárias para conservação e para recuperação do Plano Municipal da Mata Atlântica
    (PMMA 2025), publicadas no webGIS da Prefeitura, numa grade de cerca de 25 m. PNG RGB: vermelho = classe de
    conservação, verde = classe de recuperação (1 = Muito baixa ... 10 = Muito alta; 0 = fora). O mapa mostra a
    camada original ao vivo; este arquivo serve só para a ficha do lugar, porque o servidor não libera CORS."""
    from PIL import Image, ImageDraw
    import numpy as np
    feats = {}
    for k, lyr in PMMA_CAMADAS.items():
        q = {"service": "WFS", "version": "1.0.0", "request": "GetFeature", "typeName": lyr,
             "outputFormat": "application/json", "srsName": "EPSG:4326"}
        feats[k] = [f for f in json.loads(get(PMOP_WFS + "?" + urllib.parse.urlencode(q), timeout=900).decode("utf-8"))["features"] if f.get("geometry")]
    xs, ys = [], []
    for fs in feats.values():
        for f in fs:
            g = f["geometry"]
            for poly in ([g["coordinates"]] if g["type"] == "Polygon" else g["coordinates"]):
                xs += [p[0] for p in poly[0]]; ys += [p[1] for p in poly[0]]
    r = 0.00025
    x0, y0, x1, y1 = min(xs) - r, min(ys) - r, max(xs) + r, max(ys) + r
    W, H = int((x1 - x0) / r) + 1, int((y1 - y0) / r) + 1
    cl = {norm(c): i + 1 for i, c in enumerate(PMMA_CLASSES)}
    canais, areas = [], {}
    for k in ("conservacao", "recuperacao"):
        arr = np.zeros((H, W), dtype=np.uint8); ar = {}
        for f in feats[k]:
            c = cl.get(norm(f["properties"].get("prioridade")))
            if not c:
                continue
            mask = Image.new("L", (W, H), 0)
            g = f["geometry"]
            for poly in ([g["coordinates"]] if g["type"] == "Polygon" else g["coordinates"]):
                sub = Image.new("1", (W, H), 0); ds = ImageDraw.Draw(sub)
                for j, ring in enumerate(poly):
                    pts = [((p[0] - x0) / r, (y1 - p[1]) / r) for p in ring]
                    if len(pts) > 2:
                        ds.polygon(pts, fill=(1 if j == 0 else 0))
                mask.paste(255, mask=sub)
            arr[np.array(mask) > 0] = c
            a = f["properties"].get("area_km2")
            if a is not None:
                ar[PMMA_CLASSES[c - 1]] = round(ar.get(PMMA_CLASSES[c - 1], 0) + float(a), 2)
        canais.append(arr); areas[k] = ar
    rgb = np.dstack([canais[0], canais[1], np.zeros((H, W), dtype=np.uint8)])
    buf = io.BytesIO(); Image.fromarray(rgb, "RGB").save(buf, "PNG", optimize=True)
    novo = buf.getvalue()
    p = os.path.join(DADOS, "pmma_prioridades.png")
    velho = open(p, "rb").read() if os.path.exists(p) else b""
    meta = {"fonte": "Prefeitura de Ouro Preto (SMMADS), Plano Municipal de Conservação e Recuperação da Mata Atlântica (PMMA 2025), via IDE Ouro Preto",
            "bounds": [[round(y0, 6), round(x0, 6)], [round(y1, 6), round(x1, 6)]], "res_graus": r, "w": W, "h": H,
            "canais": {"r": "conservacao", "g": "recuperacao"}, "classes": PMMA_CLASSES, "area_km2": areas}
    json.dump(meta, open(os.path.join(DADOS, "pmma_prioridades.json"), "w", encoding="utf-8"), ensure_ascii=False)
    if novo == velho:
        return False, "sem mudança"
    open(p, "wb").write(novo)
    return True, f"{W}x{H} px, {len(novo)//1024} KB"


# ---------------------------------------------- endereços do Censo 2022 (CNEFE/IBGE) para a busca do mapa
CNEFE = ("https://ftp.ibge.gov.br/Cadastro_Nacional_de_Enderecos_para_Fins_Estatisticos/Censo_Demografico_2022/"
         "Arquivos_CNEFE/CSV/Municipio/31_MG/3146107_OURO_PRETO.zip")


def cnefe():
    """Índice de logradouros e números com coordenadas (CNEFE, Censo 2022) para a busca de endereços do mapa.
    Guarda só logradouro, localidade, número, CEP e coordenada: nenhum nome de pessoa ou estabelecimento."""
    z = zipfile.ZipFile(io.BytesIO(get(CNEFE, timeout=300)))
    nome = next(n for n in z.namelist() if n.lower().endswith(".csv"))
    raw = z.read(nome)
    try:
        txt = raw.decode("utf-8-sig")
    except UnicodeDecodeError:
        txt = raw.decode("latin-1")
    sep = ";" if txt[:2000].count(";") > txt[:2000].count(",") else ","
    rd = csv.DictReader(io.StringIO(txt), delimiter=sep)
    cols = {c.upper(): c for c in rd.fieldnames}
    def col(r, k):
        c = cols.get(k)
        return (r.get(c) or "").strip() if c else ""
    ruas, ceps = {}, defaultdict(list)
    for r in rd:
        try:
            la = float(col(r, "LATITUDE").replace(",", ".")); lo = float(col(r, "LONGITUDE").replace(",", "."))
        except ValueError:
            continue
        nv = col(r, "NV_GEO_COORD") or "9"
        log = " ".join(x for x in (col(r, "NOM_TIPO_SEGLOGR"), col(r, "NOM_TITULO_SEGLOGR"), col(r, "NOM_SEGLOGR")) if x)
        if not log:
            continue
        loc = col(r, "DSC_LOCALIDADE")
        try:
            num = int(re.sub(r"\D", "", col(r, "NUM_ENDERECO")) or 0)
        except ValueError:
            num = 0
        x, y = round((lo + 43.94) * 1e5), round((la + 20.64) * 1e5)
        k = (log.title(), loc.title())
        d = ruas.setdefault(k, {})
        if num not in d or nv < d[num][2]:
            d[num] = (x, y, nv)
        cep = re.sub(r"\D", "", col(r, "CEP"))
        if len(cep) == 8 and nv <= "3":
            ceps[cep].append((x, y))
    out = {"fonte": "IBGE, Cadastro Nacional de Endereços para Fins Estatísticos (CNEFE), Censo 2022",
           "origem": "lon=x/1e5-43.94, lat=y/1e5-20.64", "ruas": [], "ceps": {}}
    for (log, loc), d in sorted(ruas.items()):
        pts = sorted(d.items())
        out["ruas"].append([log, loc, [[n, v[0], v[1]] for n, v in pts]])
    for c, v in ceps.items():
        v.sort()
        out["ceps"][c] = list(v[len(v) // 2])
    novo = json.dumps(out, ensure_ascii=False, separators=(",", ":"))
    p = os.path.join(DADOS, "enderecos_cnefe.json")
    velho = open(p, encoding="utf-8").read() if os.path.exists(p) else ""
    if novo == velho:
        return False, "sem mudança"
    open(p, "w", encoding="utf-8").write(novo)
    return True, f"{len(out['ruas'])} logradouros, {sum(len(r[2]) for r in out['ruas'])} números, {len(out['ceps'])} CEPs"


# ------------------------------------------------ atrativos naturais (OpenStreetMap + balneabilidade UFOP/Prefeitura)
OVERPASS = ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter",
            "https://overpass.private.coffee/api/interpreter"]


def overpass(q, tentativas=7):
    """Consulta o Overpass com espera crescente entre tentativas (os servidores públicos ficam lotados)."""
    erro = None
    for i in range(tentativas):
        for u in OVERPASS:
            try:
                _confere_servidor(u)
                req = urllib.request.Request(u, data=urllib.parse.urlencode({"data": q}).encode(), headers=UA)
                with urllib.request.urlopen(req, timeout=300) as r:
                    t = r.read().decode("utf-8")
                if t.lstrip().startswith("{"):
                    j = json.loads(t)
                    if "remark" in j and not j.get("elements"):
                        erro = j["remark"][:200]; continue
                    return j["elements"]
                erro = re.sub(r"<[^>]+>|\s+", " ", t)[:200]
            except Exception as e:
                erro = e
        time.sleep(min(30 * 2 ** i, 300))
    raise RuntimeError(f"Overpass indisponível: {erro}")


def atrativos():
    """Cachoeiras, poços, mirantes, picos, grutas e trilhas do OpenStreetMap, mais os pontos de banho monitorados
    pela UFOP (balneabilidade 2022, publicada no webGIS da Prefeitura). Só o que fica dentro do município."""
    from shapely.geometry import shape, Point, LineString, mapping
    import warnings; warnings.filterwarnings("ignore")
    M = municipio(); G = M["geo"].buffer(0.002)
    B = "(-20.66,-43.96,-20.14,-43.36)"
    pts = overpass(f"""[out:json][timeout:240];(nwr["natural"="waterfall"]{B};nwr["waterway"="waterfall"]{B};
      nwr["tourism"="viewpoint"]{B};node["natural"="peak"]["name"]{B};nwr["natural"="cave_entrance"]{B};
      nwr["leisure"="swimming_area"]{B};nwr["natural"="spring"]["name"]{B};);out tags center;""")
    lin = overpass(f"""[out:json][timeout:280];(way["highway"~"^(path|footway)$"]["name"]{B};
      way["highway"~"^(path|footway|track)$"]["name"~"[Tt]rilha|[Cc]aminho"]{B};
      relation["route"~"^(hiking|foot)$"]{B};);out tags geom;""")
    feats, nomes = [], set()
    def acesso(t):
        a = (t.get("access") or t.get("foot") or "").lower()
        if a in ("private", "no"):
            return "restrito"
        if t.get("tourism") in ("attraction", "viewpoint") and a not in ("private", "no"):
            return "aberto" if t.get("tourism") == "attraction" else "sem_info"
        return "sem_info"
    TIPO = {"waterfall": "cachoeira", "viewpoint": "mirante", "peak": "pico", "cave_entrance": "gruta",
            "swimming_area": "poco", "spring": "nascente"}
    for e in pts:
        t = e.get("tags", {}); la = e.get("lat") or (e.get("center") or {}).get("lat"); lo = e.get("lon") or (e.get("center") or {}).get("lon")
        if la is None or not G.contains(Point(lo, la)):
            continue
        k = t.get("natural") or t.get("waterway") or t.get("tourism") or t.get("leisure")
        tipo = TIPO.get(k if k != "waterfall" else "waterfall")
        if t.get("tourism") == "viewpoint":
            tipo = "mirante"
        if not tipo:
            continue
        nome = (t.get("name") or "").strip()
        if tipo == "nascente" and not re.search(r"bica|fonte|chafariz|mina d", nome, re.I):
            continue
        if tipo == "pico" and not re.search(r"morro|pico|serra|pedra|alto|monte|ponta|cume|itacolomi", nome, re.I):
            continue
        feats.append({"tipo": tipo, "nome": nome, "acesso": acesso(t), "lat": round(la, 5), "lon": round(lo, 5),
                      "ele": t.get("ele", ""), "osm": f"{e['type']}/{e['id']}", "fonte": "OpenStreetMap"})
    # balneabilidade (UFOP, 2022) no webGIS da Prefeitura
    q = {"service": "WFS", "version": "1.0.0", "request": "GetFeature", "typeName": "pmop:ide_hidr_op_bal_cachoeiras_ufop_2022_pto",
         "outputFormat": "application/json", "srsName": "EPSG:4326"}
    bal = get_json(PMOP_WFS + "?" + urllib.parse.urlencode(q), timeout=200)["features"]
    for f in bal:
        lo, la = f["geometry"]["coordinates"][:2]; pr = f["properties"]
        def pal(t):
            return {w for w in norm(t).split() if len(w) > 3 and w not in ("cachoeira", "cascata", "poco", "ponte", "das", "dos")}
        perto = []
        for x in feats:
            if x["fonte"] != "OpenStreetMap" or x.get("balneab") or x["tipo"] not in ("cachoeira", "poco"):
                continue
            dm = ((x["lat"] - la) ** 2 + ((x["lon"] - lo) * .94) ** 2) ** .5 * 111000
            if dm < 80 or (dm < 400 and pal(x["nome"]) & pal(pr["nome"])) or (dm < 400 and norm(pr["nome"]).replace("3", "tres") in norm(x["nome"])):
                perto.append((dm, x))
        alvo = min(perto, key=lambda z: z[0])[1] if perto else None
        if alvo is None:
            alvo = {"tipo": "cachoeira" if re.search(r"cachoeira|cascata|pingos|moinhos|castelinho", pr["nome"], re.I) else "poco",
                    "nome": "", "acesso": "aberto", "lat": round(la, 5), "lon": round(lo, 5), "ele": "", "osm": "", "fonte": "UFOP/Prefeitura"}
            feats.append(alvo)
        alvo["nome_bal"] = pr["nome"].strip(); alvo["balneab"] = pr.get("balneabili") or ""; alvo["condicao"] = pr.get("condicao") or ""
        alvo["acesso"] = "aberto" if alvo["acesso"] != "restrito" else "restrito"
        if not alvo["nome"]:
            alvo["nome"] = alvo["nome_bal"]
    # pontos dentro de parques abertos à visitação (Itacolomi, estadual; Andorinhas, municipal)
    parques = []
    try:
        for f in wfs("ide_2010_mg_unidades_conservacao_estaduais_pol", bbox=M["bbox"]):
            n = f["properties"].get("nome_uc") or ""
            if re.search(r"itacolomi", n, re.I):
                parques.append((n, shape(f["geometry"]).buffer(0)))
    except Exception:
        pass
    try:
        q = {"service": "WFS", "version": "1.0.0", "request": "GetFeature", "typeName": "pmop:ide_ramb_op_uc_mun_2023_pol",
             "outputFormat": "application/json", "srsName": "EPSG:4326"}
        for f in get_json(PMOP_WFS + "?" + urllib.parse.urlencode(q), timeout=200)["features"]:
            n = next((str(v) for k, v in f["properties"].items() if v and re.search(r"nome|uc|denomin", k, re.I) and re.search(r"[a-z]", str(v), re.I)), "")
            if re.search(r"andorinhas", n, re.I) and re.search(r"parque", n, re.I):
                parques.append((n, shape(f["geometry"]).buffer(0)))
    except Exception:
        pass
    for x in feats:
        for n, g in parques:
            if g.contains(Point(x["lon"], x["lat"])):
                x["uc"] = n
                if x["acesso"] == "sem_info":
                    x["acesso"] = "aberto"
    # trilhas
    trilhas = []
    for e in lin:
        t = e.get("tags", {})
        if e["type"] == "way":
            partes = [[(p["lon"], p["lat"]) for p in e.get("geometry", [])]]
        else:
            partes = [[(p["lon"], p["lat"]) for p in m.get("geometry", [])] for m in e.get("members", []) if m.get("type") == "way" and m.get("geometry")]
        out = []
        for c in partes:
            if len(c) < 2:
                continue
            g = LineString(c)
            if not g.intersects(G):
                continue
            g = g.intersection(G).simplify(0.00005)
            for gg in (g.geoms if hasattr(g, "geoms") else [g]):
                if gg.geom_type == "LineString" and len(gg.coords) > 1:
                    out.append([[round(x, 5), round(y, 5)] for x, y in gg.coords])
        if not out:
            continue
        nome = (t.get("name") or "").strip()
        if re.match(r"(rua|beco|travessa|avenida|escadaria|ladeira|praca|praça)\b", nome, re.I):
            continue
        km = sum(LineString(c).length for c in out) * 104  # graus -> km, aproximado nesta latitude
        if e["type"] == "way" and km < 0.15:
            continue
        ac = acesso(t)
        if ac == "sem_info" and any(g.intersects(LineString(out[0])) for _, g in parques):
            ac = "aberto"
        trilhas.append({"tipo": "rota" if e["type"] == "relation" else "trilha", "nome": nome, "acesso": ac,
                        "sac": t.get("sac_scale", ""), "km": round(km, 1), "linhas": out, "osm": f"{e['type']}/{e['id']}"})
    # junta trechos com o mesmo nome
    jt = {}
    for tr in trilhas:
        k = (tr["tipo"], tr["nome"].lower()) if tr["nome"] else (tr["osm"],)
        if k in jt:
            jt[k]["linhas"] += tr["linhas"]; jt[k]["km"] = round(jt[k]["km"] + tr["km"], 1)
            if tr["acesso"] == "restrito": jt[k]["acesso"] = "restrito"
        else:
            jt[k] = tr
    out = {"fonte": "OpenStreetMap (© colaboradores, ODbL) e balneabilidade de cachoeiras UFOP 2022, via webGIS da Prefeitura de Ouro Preto",
           "pontos": sorted(feats, key=lambda x: (x["tipo"], x["nome"])), "trilhas": list(jt.values())}
    novo = json.dumps(out, ensure_ascii=False, separators=(",", ":"))
    p = os.path.join(DADOS, "mapa_atrativos.json")
    velho = open(p, encoding="utf-8").read() if os.path.exists(p) else ""
    if novo == velho:
        return False, "sem mudança"
    open(p, "w", encoding="utf-8").write(novo)
    from collections import Counter as C
    return True, ", ".join(f"{k}: {v}" for k, v in C(x["tipo"] for x in feats).items()) + f", trilhas e rotas: {len(jt)}; parques: {len(parques)}"


# ------------------------------------- suscetibilidade a deslizamentos (CPRM 2024), em grade, para o mapa e a ficha
def risco_deslizamento():
    """Rasteriza a carta de suscetibilidade a movimentos de massa do SGB/CPRM (2024), publicada no webGIS da Prefeitura,
    numa grade de cerca de 20 m (PNG com paleta: 1 baixa, 2 média, 3 alta). A camada original tem dezenas de MB."""
    from PIL import Image, ImageDraw
    M = municipio(); x0, y0, x1, y1 = M["bbox"]
    x0 -= .005; y0 -= .005; x1 += .005; y1 += .005
    r = 0.0002
    W, H = int((x1 - x0) / r) + 1, int((y1 - y0) / r) + 1
    q = {"service": "WFS", "version": "1.0.0", "request": "GetFeature", "typeName": "pmop:ide_sgri_op_risco_mov_massa_cprm_2024_pol",
         "outputFormat": "application/json", "srsName": "EPSG:4326"}
    feats = json.loads(get(PMOP_WFS + "?" + urllib.parse.urlencode(q), timeout=900).decode("utf-8"))["features"]
    import numpy as np
    CL = {"baixa": 1, "media": 2, "alta": 3}
    n = Counter(); final = np.zeros((H, W), dtype=np.uint8)
    for nivel in (1, 2, 3):
        mask = Image.new("L", (W, H), 0); dr = ImageDraw.Draw(mask)
        for f in feats:
            c = CL.get(norm(f["properties"].get("classe")))
            if c != nivel or not f.get("geometry"):
                continue
            g = f["geometry"]; polys = [g["coordinates"]] if g["type"] == "Polygon" else g["coordinates"]
            for poly in polys:  # cada polígono com seus buracos, desenhado numa camada própria da classe
                sub = Image.new("1", (W, H), 0); ds = ImageDraw.Draw(sub)
                for k, ring in enumerate(poly):
                    pts = [((p[0] - x0) / r, (y1 - p[1]) / r) for p in ring]
                    if len(pts) > 2:
                        ds.polygon(pts, fill=(1 if k == 0 else 0))
                if len(poly) == 1:
                    dr.polygon([((p[0] - x0) / r, (y1 - p[1]) / r) for p in poly[0]], fill=255)
                else:
                    mask.paste(255, mask=sub)
            n[nivel] += 1
        final[np.array(mask) > 0] = nivel
    img = Image.frombytes("P", (W, H), final.tobytes())
    img.putpalette([0, 0, 0, 255, 230, 120, 245, 150, 40, 200, 30, 30] + [0] * (256 * 3 - 12))
    img.info["transparency"] = 0
    buf = io.BytesIO(); img.save(buf, "PNG", optimize=True, transparency=0)
    novo = buf.getvalue()
    p = os.path.join(DADOS, "risco_deslizamento_cprm.png")
    velho = open(p, "rb").read() if os.path.exists(p) else b""
    meta = {"fonte": "Serviço Geológico do Brasil (SGB/CPRM), carta de suscetibilidade a movimentos gravitacionais de massa (2024), via webGIS da Prefeitura de Ouro Preto",
            "bounds": [[round(y0, 6), round(x0, 6)], [round(y1, 6), round(x1, 6)]], "res_graus": r, "w": W, "h": H,
            "classes": {"1": "Baixa", "2": "Média", "3": "Alta"}, "cores": {"1": "#ffe678", "2": "#f59628", "3": "#c81e1e"}}
    json.dump(meta, open(os.path.join(DADOS, "risco_deslizamento_cprm.json"), "w", encoding="utf-8"), ensure_ascii=False)
    if novo == velho:
        return False, "sem mudança"
    open(p, "wb").write(novo)
    return True, f"{W}x{H} px, {len(novo)//1024} KB; polígonos: baixa {n[1]}, média {n[2]}, alta {n[3]}"


# ------------------------------------------- "Em tramitação": eventos minerários recentes (ANM)
ANM_REL = re.compile(r"REQUERIMENTO|ALVAR|OUTORG|CONCESS|PORTARIA|GUIA|LICEN[ÇC]A AMBIENTAL|DISPONIB|\bCESS[ÃA]O|TRANSF|ARREND|"
                     r"RELAT[ÓO]RIO.{0,25}APROV|PLANO DE APROVEITAMENTO|IMISS|LAVRA INICIADA|CADUC|INDEFER|NEGAD|EXTIN|REN[ÚU]NCIA|ARQUIV|AUTORIZA", re.I)


def anm_relevante(ev):
    """Olha só a ação (depois da barra), para não confundir a fase ou "processo" com o evento."""
    a = ev.split("/", 1)[1] if "/" in ev else ev
    return bool(ANM_REL.search(a)) and not re.search(r"TAH|MULTA|COBRAN", a, re.I)


def tramitacao():
    """Últimos eventos dos processos minerários no município (ANM, via IDE-Sisema).
    Nenhum nome de titular ou interessado: só número, fase, substância, evento e data."""
    from shapely.geometry import shape
    import datetime as dt
    import warnings; warnings.filterwarnings("ignore")
    hoje = dt.date.today(); M = municipio(); G = M["geo"]
    feats = wfs("ide_1706_mg_processos_minerarios_pol", bbox=M["bbox"])
    minera = []
    for f in feats:
        pr = f["properties"]; ev = (pr.get("ult_evento") or "").strip()
        m = re.search(r"(\d{2})/(\d{2})/(\d{4})", ev)
        if not m or not f.get("geometry"):
            continue
        d = dt.date(int(m[3]), int(m[2]), int(m[1]))
        if (hoje - d).days > 365:
            continue
        g = shape(f["geometry"]).buffer(0)
        if not g.intersects(G):
            continue
        c = g.representative_point()
        texto = re.sub(r"^\d+\s*-\s*", "", ev)
        num = str(pr.get("processo") or "")
        minera.append({"processo": num, "fase": (pr.get("fase") or "").title(), "subs": (pr.get("subs") or "").capitalize(),
                       "uso": pr.get("uso") or "", "area_ha": round(float(pr.get("area_ha") or 0), 1), "evento": texto.capitalize(),
                       "data": d.isoformat(), "relevante": anm_relevante(texto), "lat": round(c.y, 5), "lon": round(c.x, 5)})
    minera.sort(key=lambda x: (x["data"], x["processo"]), reverse=True)
    out = {"fontes": "ANM (Cadastro Mineiro/SIGMINE), via IDE-Sisema", "mineracao": minera}
    novo = json.dumps(out, ensure_ascii=False, separators=(",", ":"))
    p = os.path.join(DADOS, "tramitacao.json")
    velho = open(p, encoding="utf-8").read() if os.path.exists(p) else ""
    if novo == velho:
        return False, "sem mudança"
    open(p, "w", encoding="utf-8").write(novo)
    return True, f"mineração: {len(minera)} eventos em 12 meses ({sum(x['relevante'] for x in minera)} relevantes)"


def custos_gestao():
    """Despesa liquidada com Legislativo (função 01) e Administração (função 04) por habitante,
    Ouro Preto e os municípios mineiros de 50 a 150 mil habitantes (SICONFI/DCA, Anexo I-E)."""
    d = get_json("https://apisidra.ibge.gov.br/values/t/6579/n6/in%20n3%2031/v/9324/p/all")
    pop = defaultdict(dict)
    nomes = {}
    for r in d[1:]:
        if r.get("V") in (None, "", "...", "-"):
            continue
        pop[r["D1C"]][int(r["D3C"])] = float(r["V"])
        nomes[r["D1C"]] = re.sub(r"\s*-\s*MG$", "", r["D1N"])
    ult = max(max(v) for v in pop.values())
    pares = sorted(c for c, v in pop.items() if 50000 <= v.get(ult, 0) <= 150000)
    if COD["Ouro Preto"] not in pares or len(pares) < 30:
        raise ValueError(f"grupo de comparação estranho ({len(pares)} municípios)")
    anos = list(range(HOJE.year - 3, HOJE.year))  # a DCA do ano anterior sai até abril
    linhas = []
    for a in anos:
        for c in pares:
            try:
                itens = dca(a, c, "DCA-Anexo I-E")
            except Exception:
                continue
            v = {}
            for x in itens:
                if x.get("coluna") != "Despesas Liquidadas":
                    continue
                conta = str(x.get("conta") or "")
                chave = {"Despesas Exceto Intraorçamentárias": "despesa_total", "01 - Legislativa": "legislativo",
                         "04 - Administração": "administracao", "04.122 - Administração Geral": "adm_geral"}.get(conta)
                if chave:
                    v[chave] = float(x["valor"] or 0)
            if not v.get("despesa_total"):
                continue
            hab = pop[c].get(a) or pop[c].get(ult)
            linhas.append({"ano": a, "cod_ibge": c, "municipio": nomes[c], "populacao": int(hab),
                           **{k: round(v.get(k, 0), 2) for k in ("legislativo", "administracao", "adm_geral", "despesa_total")}})
            time.sleep(0.3)
    op = [l for l in linhas if l["cod_ibge"] == COD["Ouro Preto"]]
    if not op:
        raise ValueError("sem dados de Ouro Preto")
    por_ano = Counter(l["ano"] for l in linhas)
    anos_ok = sorted(a for a, n in por_ano.items() if n >= 30)
    linhas = [l for l in linhas if l["ano"] in anos_ok]
    mudou = escrever("custos_gestao.csv", ["ano", "cod_ibge", "municipio", "populacao", "legislativo",
                                           "administracao", "adm_geral", "despesa_total"], linhas)
    return mudou, f"{len(pares)} municípios de 50 a 150 mil hab.; anos {', '.join(map(str, anos_ok))}"


def _agregado(tab, variaveis, classif, locs="N6[3146107,3140001,3131901]|N3[31]|N1[all]"):
    url = (f"https://servicodados.ibge.gov.br/api/v3/agregados/{tab}/periodos/2022/variaveis/{variaveis}?"
           + urllib.parse.urlencode({"localidades": locs, **({"classificacao": classif} if classif else {})}, safe="[]|,"))
    out = []
    for v in get_json(url):
        for r in v["resultados"]:
            cats = {c["id"]: list(c["categoria"].values())[0] for c in r["classificacoes"]}
            for sr in r["series"]:
                val = sr["serie"].get("2022")
                out.append({"tabela": tab, "variavel": v["variavel"][:120], "unidade": v["unidade"], "local": sr["localidade"]["nome"],
                            "cod": sr["localidade"]["id"], "cor_raca": cats.get("86", "Total"), "sexo": cats.get("2", "Total"),
                            "classe": cats.get("386", ""), "valor": "" if val in (None, "-", "...", "X") else val})
    return out


def desigualdade():
    """Censo 2022: distribuição da renda domiciliar per capita por classes de salário mínimo e por cor ou raça,
    renda média e mediana, renda do trabalho por sexo e cor ou raça (Ouro Preto, Mariana, Itabirito, MG, Brasil),
    e agregados por setor censitário de Ouro Preto (cor ou raça e rendimento do responsável)."""
    linhas = []
    linhas += _agregado(10296, "13604", "386[all]|86[95251,2776,2777,2779]|2[6794]")
    linhas += _agregado(10295, "13431|13534|13604", "86[95251,2776,2777,2779]|2[6794]|58[95253]")
    linhas += _agregado(10289, "13536|13537", "86[95251,2776,2777,2779]|2[6794,4,5]")
    linhas += _agregado(10301, "13418", "", "N3[31]|N1[all]")
    if len(linhas) < 300:
        raise ValueError(f"poucas linhas do SIDRA ({len(linhas)})")
    m1 = escrever("desigualdade_renda.csv", ["tabela", "variavel", "unidade", "local", "cod", "cor_raca", "sexo", "classe", "valor"], linhas)
    # agregados por setor (universo)
    base = "https://ftp.ibge.gov.br/Censos/Censo_Demografico_2022/Agregados_por_Setores_Censitarios/Agregados_por_Setor_csv/"
    idx = get(base).decode("latin-1")
    arqs = [base + a for a in sorted(set(re.findall(r'href="(Agregados_por_setores_(?:basico|cor_ou_raca)_BR[^"]*\.zip)"', idx)))]
    base_r = "https://ftp.ibge.gov.br/Censos/Censo_Demografico_2022/Agregados_por_Setores_Censitarios_Rendimento_do_Responsavel/"
    idx_r = get(base_r).decode("latin-1")
    arqs += [base_r + a for a in sorted(set(re.findall(r'href="(Agregados_por_setores_renda_responsavel_BR[^"]*_csv\.zip)"', idx_r)))][-1:]
    setores = defaultdict(dict)
    for a in arqs:
        z = zipfile.ZipFile(io.BytesIO(get(a, timeout=900)))
        for nome in z.namelist():
            if not nome.lower().endswith(".csv"):
                continue
            with z.open(nome) as f:
                txt = io.TextIOWrapper(f, encoding="latin-1", newline="")
                cab = None
                for row in csv.reader(txt, delimiter=";"):
                    if cab is None:
                        cab = row
                        print(a, "colunas:", ", ".join(cab[:80]), flush=True)
                        continue
                    if row and row[0].startswith(COD["Ouro Preto"]):
                        for k, v in zip(cab, row):
                            if "basico" in a or "renda" in a or k == "CD_SETOR" or k in ("V01317", "V01318", "V01319", "V01320", "V01321"):
                                setores[row[0]][k] = v
    if len(setores) < 150:
        raise ValueError(f"poucos setores de Ouro Preto ({len(setores)})")
    campos = sorted({k for d in setores.values() for k in d}, key=lambda k: (k != "CD_SETOR", k))
    m2 = escrever("setores_censo2022_op.csv", campos, [setores[c] for c in sorted(setores)])
    try:  # registra no log o significado das variáveis de rendimento
        import openpyxl
        dic_idx = get("https://ftp.ibge.gov.br/Censos/Censo_Demografico_2022/Agregados_por_Setores_Censitarios/").decode("latin-1")
        dic = re.findall(r'href="(dicionario_de_dados[^"]+\.xlsx)"', dic_idx)
        dic = [("https://ftp.ibge.gov.br/Censos/Censo_Demografico_2022/Agregados_por_Setores_Censitarios/" + d) for d in dic[-1:]]
        dic += [base_r + d for d in re.findall(r'href="(dicionario_de_dados_renda[^"]+\.xlsx)"', idx_r)[-1:]]
        for durl in dic:
            wb = openpyxl.load_workbook(io.BytesIO(get(durl)), read_only=True)
            for ws in wb.worksheets:
                for r in ws.iter_rows(values_only=True):
                    t = " | ".join(str(x) for x in r if x is not None)
                    if re.search(r"\bv000\d\b|V06\d|rendimento|renda", t, re.I):
                        print("DIC:", t[:300], flush=True)
    except Exception as e:
        print("dicionário não lido:", e, flush=True)
    return (m1 or m2), f"{len(linhas)} valores municipais; {len(setores)} setores, {len(campos)} variáveis"


IND_TEMAS = [
    ("Risco, encostas e Defesa Civil", r"conten[cç]|encosta|desliz|arrimo|defesa civil|\brisco|desabament|desmoron|vistoria"),
    ("Drenagem e enchentes", r"boca[s]? de lobo|bueiro|drenag|pluvia|enchente|alagament|galeria|inunda"),
    ("Água e esgoto", r"\b[aá]gua\b|abastecimento|esgoto|saneouro|fossa|hidr[oô]metro|caixa d"),
    ("Iluminação", r"ilumina|l[aâ]mpada|\bposte|lumin[aá]ria|cemig"),
    ("Limpeza, capina e lixo", r"capina|ro[cç]ad|limpeza|\blixo|lixeira|coleta|entulho|varri[cç]|ca[cç]amba"),
    ("Trânsito e transporte", r"[oô]nibus|transporte|sinaliza|faixa[s]? de pedestre|quebra.mola|redutor|tr[aâ]nsito|estacionament|placa|sem[aá]foro|mobilidade"),
    ("Ruas, calçadas e estradas", r"pavimenta|cal[cç]ament|asfalt|buraco|recape|via[s]? p[uú]blica|estrada|passeio|cal[cç]ada|escadari|guarda.corpo|corrim[aã]o|ponte|\brua\b|travessa|beco|meio.fio"),
    ("Saúde", r"sa[uú]de|\bposto\b|\bubs\b|psf|m[eé]dic|hospital|ambul[aâ]ncia|vacina|farm[aá]cia"),
    ("Educação", r"escola|creche|educa[cç]|ensino|alun"),
    ("Esporte, lazer e cultura", r"quadra|\bcampo\b|pra[cç]a|academia|esport|lazer|cultur|festa|evento|parque|playground"),
    ("Meio ambiente e animais", r"[aá]rvore|poda|animal|animais|c[aã]es|gatos|ambiental|nascente|c[oó]rrego|rio\b|zoonose|castra"),
]
IND_BAIRROS_AMBIG = {"CENTRO", "BARRA", "LAGOA", "DORES", "PILAR", "ROSÁRIO", "PIEDADE", "SÃO FRANCISCO", "SANTA CRUZ", "TAVARES", "CABEÇAS", "TAQUARAL", "SARAMENHA", "BAUXITA"}
IND_ALIAS = {"NOSSA SENHORA DA PIEDADE": "PIEDADE", "TREZE DE MAIO": "XIII DE MAIO", "13 DE MAIO": "XIII DE MAIO", "NOSSA SENHORA DAS DORES": "DORES",
             "MORRO SAO SEBASTIAO": "MORRO SAO SEBASTIAO", "SAO JOAO": "MORRO SÃO JOÃO", "MORRO DA QUEIMADA": "MORRO DA QUEIMADA", "VILA ITACOLOMY": "JARDIM ITACOLOMI",
             "VILA ITACOLOMI": "JARDIM ITACOLOMI", "ITACOLOMY": "JARDIM ITACOLOMI", "NOSSA SENHORA DO PILAR": "PILAR", "NOSSA SENHORA DO ROSARIO": "ROSÁRIO", "ANTONIO DIAS": "ANTONIO DIAS"}


def indicacoes():
    """Indicações da Câmara Municipal (SIGLA), desde 2021, agregadas por bairro (sede) ou distrito e por tema.
    Não publica o texto das indicações nem os autores: só contagens."""
    pm = json.load(open(os.path.join(DADOS, "mapa_pmop_ficha.json"), encoding="utf-8"))
    bairros = sorted({b["nome"] for b in pm["camadas"]["bai"]})
    mm = json.load(open(os.path.join(DADOS, "mapa_mineracao.json"), encoding="utf-8"))
    distritos = sorted({d["nome"] for d in mm["distritos"]} - {"Ouro Preto", "Sede"})
    # ruas da sede (CNEFE) -> bairro oficial, pelo ponto mediano dos endereços da rua
    def _aneis(g):
        cs = [g["coordinates"]] if g["type"] == "Polygon" else g["coordinates"]
        return [r for p in cs for r in p]
    def _dentro(an, x, y):
        c = False
        for r in an:
            for i in range(len(r)):
                x1, y1 = r[i][0], r[i][1]; x2, y2 = r[i - 1][0], r[i - 1][1]
                if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
                    c = not c
        return c
    bpol = [(b["nome"], _aneis(b["g"])) for b in pm["camadas"]["bai"]]
    cn = json.load(open(os.path.join(DADOS, "enderecos_cnefe.json"), encoding="utf-8"))
    rua_bairro = {}
    for nome, loc, pts in cn["ruas"]:
        if not pts:
            continue
        cont = Counter()
        for _, x, y in pts:
            lo, la = x / 1e5 - 43.94, y / 1e5 - 20.64
            hit = next((b for b, an in bpol if _dentro(an, lo, la)), None)
            if hit:
                cont[hit] += 1
        if cont:
            b, n = cont.most_common(1)[0]
            if n >= 0.6 * sum(cont.values()):
                rua_bairro[norm(nome)] = b
    ruas_ord = sorted(rua_bairro, key=len, reverse=True)
    print("ruas da sede com bairro:", len(rua_bairro), flush=True)
    pad_b = []
    for b in bairros:
        nb = norm(b)
        rx = (r"\bbairro\s+(d[aeo]s?\s+)?" if b in IND_BAIRROS_AMBIG else r"\b") + re.escape(nb) + r"\b"
        pad_b.append((b, re.compile(rx)))
    for a, b in IND_ALIAS.items():
        pad_b.append((b, re.compile(r"\b" + re.escape(norm(a)) + r"\b")))
    pad_d = [(d, re.compile(r"\b" + re.escape(norm(d)) + r"\b")) for d in distritos]
    pad_d.append(("Santa Rita de Ouro Preto", re.compile(r"\bsanta rita\b")))
    pad_d.append(("Lavras Novas", re.compile(r"\bchapada\b")))
    temas = [(t, re.compile(r, re.I)) for t, r in IND_TEMAS]
    base = "https://sistemasigla.com.br/site/projetos_lei/materias_legislativas.php?tipo=8&numero=&ano=&data_inicial=&data_final=&assunto=&autor=&ordenar=&pag="
    ano0 = 2021
    vistos, linhas = set(), []
    for pag in range(1, 2000):
        html = get(base + str(pag), timeout=60).decode("utf-8", "replace")
        rows = re.findall(r"<tr[^>]*>(.*?)</tr>", html, re.S)
        achou, fim = 0, False
        for r in rows:
            tds = [re.sub(r"<[^>]+>", " ", t) for t in re.findall(r"<td[^>]*>(.*?)</td>", r, re.S)]
            tds = [" ".join(__import__("html").unescape(t).split()) for t in tds]
            if len(tds) < 3 or not re.match(r"\d\d/\d\d/\d{4}$", tds[0]):
                continue
            achou += 1
            ano = int(tds[0][6:])
            if ano < ano0:
                fim = True
                continue
            k = (ano, tds[1])
            if k in vistos:
                continue
            vistos.add(k)
            linhas.append((ano, tds[2]))
        if fim or not achou:
            break
        time.sleep(0.2)
    if len(linhas) < 500:
        raise ValueError(f"poucas indicações ({len(linhas)})")
    agg = Counter()
    sem_local = []
    for ano, txt in linhas:
        t = norm(txt)
        tema = next((nm for nm, rx in temas if rx.search(t)), "Outros")
        local, tipo = None, None
        ds = [d for d, rx in pad_d if rx.search(t)]
        if ds:
            local, tipo = ds[0], "distrito"
        else:
            bs = [b for b, rx in pad_b if rx.search(t)]
            rua = None if bs else next((r for r in ruas_ord if len(r) > 8 and re.search(r"\b" + re.escape(r) + r"\b", t)), None)
            if bs:
                local, tipo = bs[0], "bairro"
            elif rua:
                local, tipo = rua_bairro[rua], "bairro"
            elif re.search(r"\bsede\b|\bdistritos\b|munic[ií]pio|cidade|todos os bairros", t):
                local, tipo = "Município (geral)", "geral"
            else:
                local, tipo = "Local não identificado", "nd"
                sem_local.append(txt)
        agg[(ano, tipo, local, tema)] += 1
    out = [{"ano": a, "tipo_local": tp, "local": l, "tema": tm, "indicacoes": n} for (a, tp, l, tm), n in sorted(agg.items())]
    tot = len(linhas)
    por_tipo = Counter()
    for (a, tp, l, tm), n in agg.items():
        por_tipo[tp] += n
    print("indicações:", tot, dict(por_tipo), flush=True)
    for x in sem_local[:25]:
        print("SEM LOCAL:", x[:160], flush=True)
    mudou = escrever("indicacoes_bairros.csv", ["ano", "tipo_local", "local", "tema", "indicacoes"], out)
    return mudou, f"{tot} indicações desde {ano0}; {por_tipo['bairro'] + por_tipo['distrito']} com bairro ou distrito"


# ------------------------------------------------- saúde (DATASUS) e segurança pública (Sejusp)
TABNET = "http://tabnet.datasus.gov.br/cgi/"
LOCAIS_TN = {"314610": "Ouro Preto", "314000": "Mariana", "313190": "Itabirito"}


def _tn_form(defi):
    t = get(TABNET + "deftohtm.exe?" + defi).decode("latin-1")
    sels = {}
    for m in re.finditer(r'<select[^>]*name="([^"]+)"[^>]*>(.*?)</select>', t, re.S | re.I):
        ops = re.findall(r'<option[^>]*value="([^"]*)"[^>]*>([^<]*)', m.group(2), re.I)
        sels[m.group(1)] = [(v, " ".join(l.split())) for v, l in ops]
    return sels


def _tn_ops(sels, nome, teste):
    """Valores de um filtro cujos rótulos passam no teste (função ou lista de prefixos)."""
    f = teste if callable(teste) else (lambda l: any(l.startswith(p) for p in teste))
    v = [val for val, lab in sels[nome] if val != "TODAS_AS_CATEGORIAS__" and f(lab)]
    if not v:
        raise ValueError(f"TabNet: nenhum valor de {nome} corresponde ao filtro")
    return v


def _tabnet(defi, sels, linha, coluna, incremento, arquivos, filtros):
    """Consulta o TabNet e devolve {codigo_municipio_6: {coluna: valor}} e o Total."""
    campos = [("Linha", linha), ("Coluna", coluna), ("Incremento", incremento)]
    campos += [("Arquivos", a) for a in arquivos]
    for nome in sels:
        if nome.startswith("S"):
            for v in filtros.get(nome, ["TODAS_AS_CATEGORIAS__"]):
                campos.append((nome, v))
    campos += [("formato", "prn"), ("mostre", "Mostra")]
    corpo = urllib.parse.urlencode(campos, encoding="latin-1").encode("ascii")
    _confere_servidor(TABNET)
    for i in range(3):
        try:
            req = urllib.request.Request(TABNET + "tabcgi.exe?" + defi, data=corpo, headers=UA)
            with urllib.request.urlopen(req, timeout=300) as r:
                t = r.read().decode("latin-1")
            break
        except Exception:
            if i == 2:
                raise
            time.sleep(30 * (i + 1))
    pre = re.search(r"<PRE>(.*?)</PRE>", t, re.S | re.I)
    if not pre:
        if "Nenhum registro" in t or "nenhum registro" in t:
            return {}, []
        raise ValueError("TabNet sem tabela: " + re.sub(r"<[^>]+>|\s+", " ", t)[:200])
    linhas = [l for l in pre.group(1).strip().splitlines() if l.strip()]
    cab = [c.strip().strip('"') for c in linhas[0].split(";")]
    out = {}
    for l in linhas[1:]:
        c = [x.strip().strip('"') for x in l.split(";")]
        chave = c[0].split(" ")[0] if c[0][:6].isdigit() else c[0]
        out[chave] = {cab[j]: (int(c[j].replace(".", "")) if c[j].replace(".", "").isdigit() else 0) for j in range(1, len(c))}
    return out, cab[1:]


def _tn_series(res):
    """De um resultado com colunas = anos, devolve {local: {ano: valor}} para os 3 municípios e MG."""
    s = defaultdict(dict)
    for cod, nome in list(LOCAIS_TN.items()) + [("Total", "Minas Gerais")]:
        for col, v in res.get(cod, {}).items():
            if col.isdigit():
                s[nome][int(col)] = v
    return s


def _tn_anual(defi, sels, linha, incremento, arqs_ano, filtros):
    """Uma consulta por ano, sem coluna, para não depender do alinhamento das colunas de ano no TabNet
    (com vários arquivos de uma vez, a última coluna de ano chegou a trazer o total geral)."""
    s = defaultdict(dict)
    for ano, arqs in sorted(arqs_ano.items()):
        res, _ = _tabnet(defi, sels, linha, "--Não-Ativa--", incremento, arqs, filtros)
        for cod, nome in list(LOCAIS_TN.items()) + [("Total", "Minas Gerais")]:
            if cod in res:
                s[nome][ano] = sum(res[cod].values()) if len(res[cod]) == 1 else res[cod].get(next(iter(res[cod])), 0)
            elif res:
                s[nome][ano] = 0
        time.sleep(1)
    return s


def _tn_arqs_sim(sels, ano_atual):
    """Arquivos anuais fechados do SIM (o preliminar mais recente fica de fora)."""
    anos = sorted(int(l) for v, l in sels["Arquivos"] if l.isdigit() and int(l) < ano_atual)
    fech = [a for a in anos if a >= 2012][:-1]
    return {int(l): [v] for v, l in sels["Arquivos"] if l.isdigit() and int(l) in fech}


def _pop_mg(anos):
    pop = {}
    try:
        d = get_json("https://apisidra.ibge.gov.br/values/t/6579/n3/31/v/9324/p/all")
        for r in d[1:]:
            if r.get("V") not in (None, "", "...", "-"):
                pop[int(r["D3C"])] = float(r["V"])
    except Exception:
        pass
    pop[2022] = 20539989
    for a in anos:
        if a not in pop:
            ant = [k for k in pop if k < a]; dep = [k for k in pop if k > a]
            if ant and dep:
                a0, a1 = max(ant), min(dep); pop[a] = pop[a0] + (pop[a1] - pop[a0]) * (a - a0) / (a1 - a0)
            elif ant:
                pop[a] = pop[max(ant)]
    return pop


def _linhas_taxa(tema, ind, serie, pops, por, fonte, situacao=lambda a: "final"):
    out = []
    for local, anos in serie.items():
        for a, v in sorted(anos.items()):
            p = pops.get(local, {}).get(a)
            out.append({"tema": tema, "indicador": ind, "local": local, "ano": a, "valor": v,
                        "populacao": round(p) if p else "", "taxa": round(v / p * por, 2) if p else "",
                        "por": por, "situacao": situacao(a), "fonte": fonte})
    return out


def _pops(anos):
    p = _populacoes(anos)
    p = {k: dict(v) for k, v in p.items()}
    p["Minas Gerais"] = _pop_mg(anos)
    return p


def saude():
    ano_atual = HOJE.year
    out = []
    # 1. Internações por doenças relacionadas ao saneamento ambiental inadequado (DRSAI), SIH por residência
    defi = "sih/cnv/nrmg.def"; sels = _tn_form(defi)
    arqs = [v for v, l in sels["Arquivos"] if int(v[4:6]) >= 15]
    ult = max(int(v[4:6]) for v in arqs) + 2000
    drsai = ["Cólera", "Febres tifóide", "Shiguelose", "Amebíase", "Diarréia e gastroenterite", "Outras doenças infecciosas intestinais",
             "Leptospirose", "Outras formas de leptospirose", "Tracoma", "Febre amarela", "Dengue", "Febre hemorrágica devida ao vírus da dengue",
             "Malária", "Leishmaniose", "Tripanossomíase", "Esquistossomose", "Filariose", "Ancilostomíase", "Outras helmintíases"]
    f = {"SLista_Morb__CID-10": _tn_ops(sels, "SLista_Morb__CID-10", drsai)}
    por_ano = defaultdict(list)
    for v in arqs:
        por_ano[2000 + int(v[4:6])].append(v)
    por_ano = {a: l for a, l in por_ano.items() if a < ult and len(l) == 12}  # só anos com os 12 meses processados
    s = _tn_anual(defi, sels, "Município", "Internações", por_ano, f)
    P = _pops(range(2010, ano_atual + 1))
    out += _linhas_taxa("saude", "internacoes_drsai", s, P, 10000, "DATASUS/SIH, internações no SUS por local de residência e ano de processamento")
    try:
        alc = _tn_ops(sels, "SLista_Morb__CID-10", lambda l: "lcool" in l and l.lower().startswith("transt"))
        print("  álcool (SIH):", [l for v, l in sels["SLista_Morb__CID-10"] if v in alc])
        s = _tn_anual(defi, sels, "Município", "Internações", por_ano, {"SLista_Morb__CID-10": alc})
    except Exception as e:
        print("  aviso: internações por álcool:", e); s = {}
    out += _linhas_taxa("saude", "internacoes_alcool", s, P, 10000, "DATASUS/SIH, internações no SUS por transtornos mentais e comportamentais devidos ao uso de álcool (CID-10 F10), por residência e ano de processamento")
    # 2. Mortalidade prematura (30 a 69 anos) por doenças crônicas não transmissíveis, SIM
    defi = "sim/cnv/obt10mg.def"; sels = _tn_form(defi)
    arqs_sim = _tn_arqs_sim(sels, ano_atual)
    prelim = lambda a: "final"
    idades = _tn_ops(sels, "SFaixa_Etária", ["30 a 39", "40 a 49", "50 a 59", "60 a 69"])
    circ = _tn_ops(sels, "SCapítulo_CID-10", ["IX."])
    grupos = _tn_ops(sels, "SGrupo_CID-10", lambda l: l.startswith("Neoplasias malig") or l.startswith("Neopl malig") or l.startswith("Melanoma")
                     or l == "Diabetes mellitus" or l in ("Outras doenças das vias aéreas superiores", "Doenças crônicas das vias aéreas inferiores",
                     "Doenças pulmonares devidas a agentes externos", "Afecções necróticas e supurat vias aéreas infer", "Outras doenças da pleura",
                     "Outras doenças do aparelho respiratório") or l.startswith("Outras doenças respirat q afetam"))
    s1 = _tn_anual(defi, sels, "Município", "Óbitos_p/Residênc", arqs_sim, {"SFaixa_Etária": idades, "SCapítulo_CID-10": circ})
    s2 = _tn_anual(defi, sels, "Município", "Óbitos_p/Residênc", arqs_sim, {"SFaixa_Etária": idades, "SGrupo_CID-10": grupos})
    dcnt = {k: {a: s1.get(k, {}).get(a, 0) + s2.get(k, {}).get(a, 0) for a in set(s1.get(k, {})) | set(s2.get(k, {}))} for k in set(s1) | set(s2)}
    pi = {r["grupo_idade"]: r for r in ler("populacao_idade_2022.csv")}
    g3069 = [g for g in pi if g.split(" ")[0].isdigit() and 30 <= int(g.split(" ")[0]) <= 65]
    p3069 = {k: sum(float(pi[g][k]) for g in g3069) for k in ["Ouro Preto", "Mariana", "Itabirito", "Minas Gerais"]}
    # denominador: população de 30 a 69 anos do Censo 2022, ajustada pela variação da população total em cada ano
    Pd = {k: {a: p3069[k] * P[k][a] / P[k][2022] for a in P[k] if P[k].get(2022)} for k in p3069}
    out += _linhas_taxa("saude", "mortalidade_prematura_dcnt", dcnt, Pd, 100000,
                        "DATASUS/SIM, óbitos por residência (CID-10 C00-C97, E10-E14, I00-I99, J30-J98, 30 a 69 anos)", prelim)
    # 3. Óbitos atribuíveis ao álcool (todas as idades): F10, K70, X45, Y15
    try:
        catn = next(n for n in sels if n.startswith("SCategoria"))
        alc = _tn_ops(sels, catn, lambda l: re.match(r"(F10|K70|X45|Y15)\b", l) is not None)
        print("  álcool (SIM):", [l for v, l in sels[catn] if v in alc])
        sa = _tn_anual(defi, sels, "Município", "Óbitos_p/Residênc", arqs_sim, {catn: alc})
    except Exception as e:
        print("  aviso: óbitos por álcool:", e); sa = {}
    out += _linhas_taxa("saude", "obitos_alcool", sa, P, 100000,
                        "DATASUS/SIM, óbitos por transtornos devidos ao álcool, doença alcoólica do fígado e intoxicação alcoólica (CID-10 F10, K70, X45, Y15), por residência", prelim)
    # Dengue (SINAN): os totais anuais do TabNet vieram inconsistentes entre arquivos (2024 quase zerado em MG);
    # o indicador fica fora até ser conferido com o painel de arboviroses do Ministério da Saúde.
    if not any(r["local"] == "Ouro Preto" and r["indicador"] == "internacoes_drsai" for r in out):
        raise ValueError("sem dados de Ouro Preto no SIH")
    mudou = escrever("saude.csv", ["tema", "indicador", "local", "ano", "valor", "populacao", "taxa", "por", "situacao", "fonte"], out)
    n = Counter(r["indicador"] for r in out if r["local"] == "Ouro Preto")
    return mudou, "; ".join(f"{k}: {v} anos" for k, v in n.items())


SEJUSP = "https://dados.mg.gov.br/api/3/action/package_show?id="


def _sejusp_csv(url):
    b = get(url, timeout=300)
    for enc in ("utf-8-sig", "latin-1"):
        try:
            t = b.decode(enc); break
        except UnicodeDecodeError:
            continue
    return list(csv.DictReader(io.StringIO(t), delimiter=";"))


def _sejusp_recursos(pkg):
    d = get_json(SEJUSP + pkg)
    return [r for r in d["result"]["resources"] if (r.get("format") or "").upper() == "CSV"]


def seguranca():
    ano_atual = HOJE.year
    out = []
    P = _pops(range(2010, ano_atual + 1))
    cods = {"314610": "Ouro Preto", "314000": "Mariana", "313190": "Itabirito"}
    nomes = {norm(n): n for n in cods.values()}
    # 1. Crimes violentos registrados (Sejusp), por ano
    cv, meses = defaultdict(lambda: defaultdict(int)), defaultdict(set)
    for r in _sejusp_recursos("crimes-violentos"):
        for l in _sejusp_csv(r["url"]):
            try:
                a, v = int(l["ano"]), int(l["registros"] or 0)
            except (ValueError, KeyError):
                continue
            meses[a].add(l.get("mes"))
            cv["Minas Gerais"][a] += v
            # o código já veio com 6 ou 7 dígitos e com casas decimais; o nome do município é a alternativa
            cod = re.sub(r"\D", "", str(l.get("cod_municipio") or "").split(".")[0])[:6]
            m = cods.get(cod) or nomes.get(norm(l.get("municipio")))
            if m:
                cv[m][a] += v
    # ano com total do estado e sem nenhum dos três municípios: a fonte mudou de formato; mantém o que já estava publicado
    sem_mun = [a for a in cv["Minas Gerais"] if not any(cv[m].get(a) for m in cods.values())]
    for a in sem_mun:
        del cv["Minas Gerais"][a]
    antigas = [r for r in ler("seguranca.csv") if r["indicador"] == "crimes_violentos" and int(r["ano"]) in sem_mun]
    if sem_mun:
        print(f"  aviso: crimes violentos sem os municípios em {sem_mun}; mantidas {len(antigas)} linhas anteriores")
    sit = lambda a: "parcial" if len(meses.get(a, ())) < 12 else "final"
    out += _linhas_taxa("seguranca", "crimes_violentos", cv, P, 100000, "Sejusp-MG, registros de crimes violentos (13 naturezas)", sit)
    out += antigas
    # 2. Vítimas de homicídio consumado (Sejusp)
    hv, mh = defaultdict(lambda: defaultdict(int)), defaultdict(set)
    lidos, por_mes = [], defaultdict(int)
    for r in _sejusp_recursos("sejusp_homicidio_consumado"):
        linhas = _sejusp_csv(r["url"])
        lidos.append(f"{r.get('name')}: {len(linhas)} linhas, colunas {list(linhas[0]) if linhas else 'nenhuma'}")
        for l in linhas:
            if not ({"vitimas", "registros"} & set(l)):
                continue
            try:
                a, v = int(l["ano_fato"]), int(l.get("vitimas") or l.get("registros") or 0)  # a coluna mudou de nome em dezembro de 2026
            except (ValueError, KeyError):
                continue
            mh[a].add(l.get("mes"))
            hv["Minas Gerais"][a] += v
            m = cods.get(re.sub(r"\D", "", str(l.get("cod_ibge") or "").split(".")[0])[:6]) or nomes.get(norm(l.get("municipio")))
            if m:
                hv[m][a] += v
                if a == ano_atual:
                    por_mes[m, l.get("mes"), l.get("natureza")] += v
    # no registro da execução, para conferir o ano em curso quando a trava segurar a base
    print(f"  homicídios de {ano_atual}, por mês:", "; ".join(f"{m}, mês {x}, {n}: {v}" for (m, x, n), v in sorted(por_mes.items(), key=str)))
    if not hv:  # sem isto, a série inteira sumiria sem dizer por quê
        raise ValueError("homicídios da Sejusp: nenhuma linha reconhecida; a fonte mudou? " + ("; ".join(lidos) or "nenhum arquivo CSV no conjunto"))
    out += _linhas_taxa("seguranca", "homicidios_sejusp", hv, P, 100000, "Sejusp-MG, vítimas de homicídio consumado (local do fato)",
                        lambda a: "parcial" if len(mh.get(a, ())) < 12 else "final")
    # 3. Violência doméstica e familiar contra a mulher: vítimas registradas (PCMG/Sejusp)
    vd, mv = defaultdict(lambda: defaultdict(int)), defaultdict(set)
    for r in _sejusp_recursos("violencia-contra-mulher"):
        if "feminic" in (r.get("name") or "").lower():
            continue  # números muito pequenos e datados: ficam fora para não identificar vítimas
        for l in _sejusp_csv(r["url"]):
            try:
                a, v = int(l["ano"]), int(l.get("qtde_vitimas") or 1)
            except (ValueError, KeyError):
                continue
            mv[a].add(l.get("mes"))
            vd["Minas Gerais"][a] += v
            if l.get("municipio_cod") in cods:
                vd[cods[l["municipio_cod"]]][a] += v
    out += _linhas_taxa("seguranca", "violencia_domestica_vitimas", vd, P, 100000, "PCMG/Sejusp-MG, vítimas de violência doméstica e familiar contra a mulher (registros)",
                        lambda a: "parcial" if len(mv.get(a, ())) < 12 else "final")
    # 4 e 5. Homicídios (agressões e intervenções legais) e mortes no trânsito, SIM por residência
    defi = "sim/cnv/obt10mg.def"; sels = _tn_form(defi)
    arqs = _tn_arqs_sim(sels, ano_atual)
    prelim = lambda a: "final"
    for ind, labs, fonte in [("homicidios_sim", lambda l: l.startswith(". 110 ") or l.startswith(". 112 "), "DATASUS/SIM, óbitos por agressão e intervenção legal (X85-Y09, Y35-Y36), por residência"),
                             ("mortes_transito", lambda l: l.startswith(". 104 "), "DATASUS/SIM, óbitos por acidentes de transporte (V01-V99), por residência")]:
        rs = _tn_anual(defi, sels, "Município", "Óbitos_p/Residênc", arqs, {"SCausa_-_CID-BR-10": _tn_ops(sels, "SCausa_-_CID-BR-10", labs)})
        out += _linhas_taxa("seguranca", ind, rs, P, 100000, fonte, prelim)
    if not any(r["local"] == "Ouro Preto" and r["indicador"] == "crimes_violentos" for r in out):
        raise ValueError("sem crimes violentos de Ouro Preto")
    mudou = escrever("seguranca.csv", ["tema", "indicador", "local", "ano", "valor", "populacao", "taxa", "por", "situacao", "fonte"], out)
    n = Counter(r["indicador"] for r in out if r["local"] == "Ouro Preto")
    return mudou, "; ".join(f"{k}: {v} anos" for k, v in n.items())



# ------------------------------------------------- energia (ANEEL) e biodiversidade (GBIF)
ANEEL_DS = "https://dadosabertos.aneel.gov.br/dataset/"
GD_PARQUET = ANEEL_DS + "5e0fafd2-21b9-4d5b-b622-40438d40aba2/resource/cd29f6eb-e08d-4db7-b6fb-ed6e3b682d27/download/empreendimento-geracao-distribuida.parquet"
GD_FV_PARQUET = ANEEL_DS + "5e0fafd2-21b9-4d5b-b622-40438d40aba2/resource/703c4cb8-b7e2-4f27-a9bb-7e55324a88a4/download/empreendimento-gd-informacoes-tecnicas-fotovoltaica.parquet"
SIGA_CSV = ANEEL_DS + "6d90b77c-c5f5-4d81-bdec-7bc619494bb9/resource/11ec447d-698d-4ab8-977f-b424d5deee6a/download/siga-empreendimentos-geracao.csv"
MUN_GD = {3146107: "Ouro Preto", 3140001: "Mariana", 3131901: "Itabirito"}


def _num_br(x):
    try:
        return float(str(x).replace(".", "").replace(",", ".")) if isinstance(x, str) else float(x)
    except (TypeError, ValueError):
        return 0.0


def energia():
    """Micro e minigeração distribuída (ANEEL) por ano de conexão, e usinas do SIGA no município.
    Só agregados: o cadastro da ANEEL traz nome e CPF/CNPJ dos titulares, que não são guardados."""
    import pyarrow.parquet as pq
    cols = ["CodEmpreendimento", "CodMunicipioIbge", "DscClasseConsumo", "SigTipoGeracao", "MdaPotenciaInstaladaKW"]
    gd = pq.read_table(io.BytesIO(get(GD_PARQUET, timeout=900)), columns=cols).to_pandas()
    gd["CodMunicipioIbge"] = gd["CodMunicipioIbge"].astype(str).str[:7]
    gd = gd[gd["CodMunicipioIbge"].isin([str(c) for c in MUN_GD])].copy()
    gd["kw"] = gd["MdaPotenciaInstaladaKW"].map(_num_br)
    fv = pq.read_table(io.BytesIO(get(GD_FV_PARQUET, timeout=900)), columns=["CodGeracaoDistribuida", "DatConexao"]).to_pandas()
    fv = fv[fv["CodGeracaoDistribuida"].isin(set(gd["CodEmpreendimento"]))]
    con = dict(zip(fv["CodGeracaoDistribuida"], fv["DatConexao"].astype(str).str[:4]))
    gd["ano"] = gd["CodEmpreendimento"].map(con)
    P = _populacoes(range(2010, HOJE.year + 1))
    out = []
    for cod, nome in MUN_GD.items():
        g = gd[gd["CodMunicipioIbge"] == str(cod)]
        sem = int(g["ano"].isna().sum())
        anos = sorted(int(a) for a in g["ano"].dropna().unique() if str(a).isdigit())
        ac_n = ac_kw = 0
        for a in range(min(anos) if anos else HOJE.year, HOJE.year + 1):
            s = g[g["ano"] == str(a)]
            ac_n += len(s); ac_kw += s["kw"].sum()
            p = P.get(nome, {}).get(a)
            out.append({"local": nome, "ano": a, "novas": len(s), "kw_novos": round(s["kw"].sum(), 1), "instalacoes": ac_n,
                        "kw_total": round(ac_kw, 1), "w_por_hab": round(ac_kw * 1000 / p, 1) if p else "",
                        "situacao": "parcial" if a == HOJE.year else "final"})
        if sem:
            print(f"  aviso: {nome}: {sem} instalações sem data de conexão (não solares ou sem ficha técnica)")
    escrever("energia_gd.csv", ["local", "ano", "novas", "kw_novos", "instalacoes", "kw_total", "w_por_hab", "situacao"], out)
    op = gd[gd["CodMunicipioIbge"] == "3146107"]
    cl = []
    for c, s in op.groupby("DscClasseConsumo"):
        cl.append({"classe": c, "instalacoes": len(s), "kw": round(s["kw"].sum(), 1)})
    for f, s in op.groupby("SigTipoGeracao"):
        cl.append({"classe": "fonte:" + str(f), "instalacoes": len(s), "kw": round(s["kw"].sum(), 1)})
    escrever("energia_gd_classes.csv", ["classe", "instalacoes", "kw"], sorted(cl, key=lambda r: -r["kw"]))
    # usinas do SIGA cujo município inclui Ouro Preto
    t = get(SIGA_CSV, timeout=300).decode("utf-8", "ignore")
    us = []
    for r in csv.DictReader(io.StringIO(t), delimiter=";"):
        if "ouro preto" in (r.get("DscMuninicpios") or "").lower():
            us.append({"usina": r["NomEmpreendimento"], "tipo": r["SigTipoGeracao"], "fase": r["DscFaseUsina"], "fonte": r["DscOrigemCombustivel"],
                       "kw": _num_br(r["MdaPotenciaOutorgadaKw"]), "inicio": r["DatEntradaOperacao"], "municipios": r["DscMuninicpios"],
                       "lat": r["NumCoordNEmpreendimento"].replace(",", "."), "lon": r["NumCoordEEmpreendimento"].replace(",", ".")})
    escrever("energia_usinas.csv", ["usina", "tipo", "fase", "fonte", "kw", "inicio", "municipios", "lat", "lon"], us)
    ult = [r for r in out if r["local"] == "Ouro Preto"][-1]
    return True, f"Ouro Preto: {ult['instalacoes']} instalações de geração distribuída ({ult['kw_total']:.0f} kW); {len(us)} usinas no SIGA"


GBIF = "https://api.gbif.org/v1/"


def _wkt_municipio():
    g = get_json("https://servicodados.ibge.gov.br/api/v3/malhas/municipios/3146107?formato=application/vnd.geo%2Bjson&qualidade=intermediaria")
    geom = g["features"][0]["geometry"]; c = geom["coordinates"]
    ring = max(c, key=lambda p: len(p[0]))[0] if geom["type"] == "MultiPolygon" else c[0]
    step = max(1, len(ring) // 250); r = ring[::step]
    if r[0] != r[-1]:
        r.append(r[0])
    area = sum(r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1] for i in range(len(r) - 1))
    if area < 0:
        r = r[::-1]  # o GBIF exige o anel no sentido anti-horário
    return "POLYGON((" + ",".join(f"{x:.4f} {y:.4f}" for x, y in r) + "))"


# espécies-símbolo da vitrine (escolha editorial, por grupo); as outras 5 são as ameaçadas com mais registros
VITRINE_DESTAQUES = ["Alouatta guariba", "Myrmecophaga tridactyla", "Leopardus tigrinus", "Scytalopus iraiensis", "Arthrocereus glaziovii"]
LIC_ABERTAS = ["CC0_1_0", "CC_BY_4_0"]


FOTO_EVITAR = {"6953339403"}  # chaves de ocorrência do GBIF cujas fotos não devem ir para a vitrine (ex.: animal morto)
MORTO = re.compile(r"atropel|morto|morta|carca|roadkill|dead|road-kill|killed", re.I)


def _foto_especie(key, base):
    """Primeira foto com licença aberta: de preferência de observação na natureza (não exsicata) e feita no município.
    Licenças CC0 e CC BY primeiro; CC BY-NC só se não houver outra (o painel não tem fins comerciais).
    Fotos de animais mortos ou atropelados ficam de fora."""
    tent = []
    for geo in (True, False):
        for lics in (LIC_ABERTAS, ["CC_BY_NC_4_0"]):
            tent.append((geo, lics, "&basisOfRecord=HUMAN_OBSERVATION"))
    for geo in (True, False):
        tent.append((geo, LIC_ABERTAS + ["CC_BY_NC_4_0"], ""))
    for geo, lics, bor in tent:
        u = (base if geo else GBIF + "occurrence/search?limit=0&occurrenceStatus=PRESENT").replace("limit=0", "limit=40")
        u += "&speciesKey=" + str(key) + "&mediaType=StillImage" + bor + "".join("&license=" + l for l in lics)
        for oc in get_json(u).get("results", []):
            if str(oc.get("key")) in FOTO_EVITAR:
                continue
            txt = " ".join(str(oc.get(k, "")) for k in ("occurrenceRemarks", "fieldNotes", "dynamicProperties", "behavior", "vitality", "lifeStage"))
            if MORTO.search(txt) or str(oc.get("vitality", "")).lower() in ("dead", "morto"):
                continue
            for m in oc.get("media", []):
                if m.get("type") == "StillImage" and m.get("identifier"):
                    lic = (m.get("license") or oc.get("license") or "")
                    if not any(l in lic for l in ("publicdomain/zero", "licenses/by/", "licenses/by-sa/", "licenses/by-nc/", "CC0", "CC_BY_4", "CC_BY_NC")):
                        continue
                    return {"url": m["identifier"], "autor": m.get("rightsHolder") or m.get("creator") or oc.get("recordedBy") or "",
                            "licenca": lic, "local": "sim" if geo else "não", "ocorrencia": oc.get("key"),
                            "tipo": "exsicata" if oc.get("basisOfRecord") == "PRESERVED_SPECIMEN" else "natureza"}
    return None


def _lic_curta(l):
    l = l.lower()
    return ("CC0" if "zero" in l or "cc0" in l else "CC BY-NC" if "by-nc" in l or "by_nc" in l else "CC BY-SA" if "by-sa" in l else "CC BY")


def _vitrine(am, base):
    from PIL import Image
    pasta = os.path.join(RAIZ, "assets", "especies")
    os.makedirs(pasta, exist_ok=True)
    top = [r for r in sorted(am, key=lambda r: -r["registros"]) if r["especie"] not in VITRINE_DESTAQUES][:5]
    sel = [(r, "mais registrada") for r in top] + [(r, "espécie-símbolo") for d in VITRINE_DESTAQUES for r in am if r["especie"] == d]
    # foto já publicada (e, portanto, já vista) não é trocada: a escolha automática pode trazer pegada, régua ou coordenada na imagem
    antes = {}
    if os.path.exists(os.path.join(DADOS, "especies_vitrine.csv")):
        antes = {x["especie"]: x for x in ler("especies_vitrine.csv")
                 if x["foto"] and x["ocorrencia_foto"] not in FOTO_EVITAR and os.path.exists(os.path.join(RAIZ, x["foto"]))}
    out = []
    for r, motivo in sel:
        if r["especie"] in antes:
            out.append({**antes[r["especie"]], "nome_popular": r["nome_popular"], "categoria": r["categoria"], "registros": r["registros"],
                        "ultimo_registro": r["ultimo_registro"], "motivo": motivo})
            continue
        f = _foto_especie(r["_key"], base)
        arq = ""
        if f:
            try:
                im = Image.open(io.BytesIO(get(f["url"], timeout=120))).convert("RGB")
                im.thumbnail((900, 900))
                arq = "assets/especies/" + re.sub(r"[^a-z0-9]+", "-", r["especie"].lower()).strip("-") + ".jpg"
                im.save(os.path.join(RAIZ, arq), "JPEG", quality=82)
            except Exception as e:
                print("  aviso: foto de", r["especie"], e); f = None
        out.append({"especie": r["especie"], "nome_popular": r["nome_popular"], "reino": r["reino"], "classe": r["classe"], "categoria": r["categoria"],
                    "registros": r["registros"], "ultimo_registro": r["ultimo_registro"], "motivo": motivo, "foto": arq,
                    "autor": (f or {}).get("autor", ""), "licenca": _lic_curta((f or {}).get("licenca", "")) if f else "",
                    "foto_no_municipio": (f or {}).get("local", ""), "foto_tipo": (f or {}).get("tipo", ""),
                    "ocorrencia_foto": (f or {}).get("ocorrencia", ""), "pagina": "https://www.gbif.org/species/" + str(r["_key"])})
        time.sleep(0.3)
    escrever("especies_vitrine.csv", ["especie", "nome_popular", "reino", "classe", "categoria", "registros", "ultimo_registro", "motivo", "foto", "autor",
                                      "licenca", "foto_no_municipio", "foto_tipo", "ocorrencia_foto", "pagina"], out)


def biodiversidade():
    """Registros de ocorrência no GBIF dentro do limite municipal; espécies ameaçadas segundo a Lista Vermelha da IUCN."""
    wkt = urllib.parse.quote(_wkt_municipio())
    base = GBIF + "occurrence/search?limit=0&hasGeospatialIssue=false&occurrenceStatus=PRESENT&geometry=" + wkt
    tot = get_json(base)["count"]
    # registros por ano e por reino
    anos = {int(x["name"]): x["count"] for x in get_json(base + "&facet=year&facetLimit=300")["facets"][0]["counts"]}
    reg = []
    for a in range(1980, HOJE.year + 1):
        reg.append({"ano": a, "registros": anos.get(a, 0), "situacao": "parcial" if a == HOJE.year else "final"})
    escrever("biodiversidade_registros_ano.csv", ["ano", "registros", "situacao"], reg)

    def n_especies(extra=""):
        n, off = 0, 0
        while True:
            f = get_json(base + extra + "&facet=speciesKey&facetLimit=1000&facetOffset=%d" % off)["facets"]
            k = len(f[0]["counts"]) if f else 0
            n += k; off += 1000
            if k < 1000:
                return n
    grupos = [("Total", ""), ("Plantas", "&kingdomKey=6"), ("Fungos", "&kingdomKey=5"), ("Animais", "&kingdomKey=1"),
              ("Aves", "&classKey=212"), ("Mamíferos", "&classKey=359"), ("Anfíbios", "&classKey=131"),
              ("Répteis", "&classKey=11592253&classKey=11418114"), ("Insetos", "&classKey=216")]
    res = [{"grupo": g, "especies": n_especies(x), "registros": get_json(base + x)["count"]} for g, x in grupos]
    # espécies ameaçadas (IUCN: CR, EN, VU), sem as cultivadas ou exóticas no município (registros de plantas de jardim ou lavoura)
    cultivadas = {"Ginkgo biloba", "Coffea arabica", "Gossypium hirsutum", "Jacaranda mimosifolia", "Araucaria angustifolia"}
    am = []
    for cat in ["CR", "EN", "VU"]:
        f = get_json(base + "&iucnRedListCategory=" + cat + "&facet=speciesKey&facetLimit=500")["facets"]
        for x in (f[0]["counts"] if f else []):
            sp = get_json(GBIF + "species/" + x["name"])
            if (sp.get("species") or sp.get("canonicalName")) in cultivadas:
                continue
            ult = get_json(base + "&speciesKey=" + x["name"] + "&facet=year&facetLimit=200")["facets"]
            ua = max((int(y["name"]) for y in ult[0]["counts"]), default="") if ult else ""
            vn = ""
            try:
                v = get_json(GBIF + "species/" + x["name"] + "/vernacularNames?limit=50")["results"]
                vn = next((y["vernacularName"] for y in v if y.get("language") in ("por", "pt")), "")
            except Exception:
                pass
            am.append({"especie": sp.get("species") or sp.get("canonicalName"), "nome_popular": vn.lower(), "reino": sp.get("kingdom", ""),
                       "classe": sp.get("class", ""), "familia": sp.get("family", ""), "categoria": cat, "registros": x["count"], "ultimo_registro": ua, "_key": x["name"]})
            time.sleep(0.2)
    escrever("biodiversidade_ameacadas_iucn.csv", ["especie", "nome_popular", "reino", "classe", "familia", "categoria", "registros", "ultimo_registro"],
             [{k: v for k, v in r.items() if not k.startswith("_")} for r in am])
    res.append({"grupo": "Ameaçadas (IUCN)", "especies": len(am), "registros": sum(r["registros"] for r in am)})
    escrever("biodiversidade_resumo.csv", ["grupo", "especies", "registros"], res)
    try:
        _vitrine(am, base)
    except Exception as e:
        print("  aviso: vitrine de espécies:", e)
    return True, f"{tot} registros, {res[0]['especies']} espécies, {len(am)} ameaçadas (IUCN)"



# ------------------------------------------------- diversificação econômica: índice de dependência da mineração
MUN_DIV = {"Ouro Preto": "3146107", "Mariana": "3140001", "Itabirito": "3131901", "Congonhas": "3118007",
           "Ouro Branco": "3145901", "Nova Lima": "3144805", "Itabira": "3131703"}
COMEX = "https://api-comexstat.mdic.gov.br/cities"
CAP_MINERAIS = {"25", "26", "71", "72", "76", "81"}  # minerais, minérios, pedras e metais preciosos, ferro e aço, alumínio, outros metais
SH4_MINERAIS = {"2818"}  # alumina


def _cempre_tabelas():
    """Tabelas do Cadastro Central de Empresas por seção da CNAE com dados municipais (série antiga e nova)."""
    lista = get_json("https://servicodados.ibge.gov.br/api/v3/agregados?pesquisa=CL")
    out = []
    for g in lista:
        for t in g.get("agregados", []):
            n = norm(t["nome"])
            if n.startswith("unidades locais, pessoal ocupado total e assalariado, salarios") and "cnae 2.0" in n:
                meta = get_json(f"https://servicodados.ibge.gov.br/api/v3/agregados/{t['id']}/metadados")
                if "N6" in meta.get("nivelTerritorial", {}).get("Administrativo", []):
                    out.append(meta)
    if not out:
        raise ValueError("tabelas do CEMPRE por seção não encontradas")
    return sorted(out, key=lambda m: int(m["periodicidade"]["inicio"]))


@functools.lru_cache(maxsize=1)
def _cempre_secoes():
    """{(municipio, ano): {'po': {secao: v}, 'as': {secao: v}, 'sal': {secao: v}, 'ul': {secao: v}}} com 'Total' entre as seções."""
    dados = defaultdict(lambda: {"po": {}, "as": {}, "sal": {}, "ul": {}})
    for meta in _cempre_tabelas():
        tid = meta["id"]
        var = {}
        for v in meta["variaveis"]:
            n = norm(v["nome"])
            if n == "pessoal ocupado total":
                var["po"] = v["id"]
            elif n == "pessoal ocupado assalariado":
                var["as"] = v["id"]
            elif n.startswith("salarios e outras remuneracoes") and "percentual" not in n:
                var["sal"] = v["id"]
            elif n == "numero de unidades locais":
                var["ul"] = v["id"]
        cl = next(c for c in meta["classificacoes"] if "cnae" in norm(c["nome"]))
        cats = {c["id"]: c["nome"] for c in cl["categorias"] if norm(c["nome"]) == "total" or re.match(r"^[A-U] ", c["nome"])}
        ini, fim = meta["periodicidade"]["inicio"], meta["periodicidade"]["fim"]
        for k, vid in var.items():
            url = (f"https://servicodados.ibge.gov.br/api/v3/agregados/{tid}/periodos/{ini}-{fim}/variaveis/{vid}"
                   f"?localidades=N6[{','.join(MUN_DIV.values())}]&classificacao={cl['id']}[{','.join(str(c) for c in cats)}]")
            res = get_json(url, timeout=300)
            for r in res[0]["resultados"]:
                cid = int(list(r["classificacoes"][0]["categoria"].keys())[0])
                sec = "Total" if norm(cats[cid]) == "total" else cats[cid][0]
                for s in r["series"]:
                    m = next(n for n, c in MUN_DIV.items() if c == s["localidade"]["id"])
                    for ano, v in s["serie"].items():
                        try:
                            dados[(m, int(ano))][k][sec] = float(v)
                        except ValueError:
                            pass
    return dados


def trabalhadores_setores():
    """Pessoal ocupado por seção da CNAE em Ouro Preto. Só a série nova do CEMPRE (2022 em diante), que não é comparável à antiga."""
    arq = "trabalhadores_setores.csv"
    atual = ler(arq)
    nomes = {r["secao"]: r["atividade"] for r in atual}
    ultimo = max(int(r["ano"]) for r in atual)
    novas, det = [], []
    for (m, ano), d in sorted(_cempre_secoes().items()):
        if m != "Ouro Preto" or ano <= ultimo or not d["po"].get("Total"):
            continue
        secs = [s for s in sorted(d["po"]) if s != "Total" and d["po"][s] > 0]
        if sum(d["po"][s] for s in secs) != d["po"]["Total"] or any(s not in nomes or s not in d["as"] for s in secs):
            raise ValueError(f"CEMPRE {ano}: seções não somam o total ou estão sob sigilo; conferir à mão")
        novas += [{"municipio": m, "ano": ano, "secao": s, "atividade": nomes[s], "pessoal_ocupado": int(d["po"][s]),
                   "assalariados": int(d["as"][s])} for s in secs]
        det.append(f"{ano}: {int(d['po']['Total'])} pessoas")
    if not novas:
        return False, f"nada novo depois de {ultimo}"
    return escrever(arq, list(atual[0]), atual + novas), "; ".join(det)


def _comex_minerais():
    """{(municipio, ano): (total_usd, minerais_usd)} das exportações por município do exportador."""
    out = {}
    ini, fim = 2006, HOJE.year - 1
    for nome, cod in MUN_DIV.items():
        body = {"flow": "export", "monthDetail": False, "period": {"from": f"{ini}-01", "to": f"{fim}-12"},
                "filters": [{"filter": "city", "values": [int(cod)]}], "details": ["heading"], "metrics": ["metricFOB"]}
        req = urllib.request.Request(COMEX, data=json.dumps(body).encode(), headers={**UA, "Content-Type": "application/json"})
        with urllib.request.urlopen(req, timeout=300) as r:
            lst = json.loads(r.read())["data"]["list"]
        tot, mi = defaultdict(float), defaultdict(float)
        for x in lst:
            a, v = int(x["year"]), float(x["metricFOB"])
            h = str(x.get("headingCode") or "").zfill(4)
            tot[a] += v
            if h[:2] in CAP_MINERAIS or h in SH4_MINERAIS:
                mi[a] += v
        for a in tot:
            out[(nome, a)] = (tot[a], mi[a])
        time.sleep(2)
    return out


def diversificacao():
    """Índice de dependência da mineração: quatro componentes, cada um normalizado de 0 a 100 entre os
    municípios de comparação no período (min–máx), e o índice como média simples dos quatro."""
    comp = defaultdict(dict)
    # 1. fiscal: CFEM na receita corrente (SICONFI, DCA Anexo I-C, receitas brutas realizadas)
    for ano in range(2013, HOJE.year):
        for m, c in MUN_DIV.items():
            try:
                ic = dca(ano, c, "DCA-Anexo I-C")
            except Exception:
                continue
            br = [x for x in ic if x["coluna"] == "Receitas Brutas Realizadas"]
            rc = [x["valor"] for x in br if str(x["cod_conta"]).startswith("RO1.0.0.0.00")]
            # o código da conta da CFEM mudou em 2022 (1.7.2.2.xx → 1.7.1.2.51); procura pelo nome e fica com o maior nível
            cf = [x["valor"] for x in br if re.search(r"explora[cç][aã]o (de|dos) recursos minerais|\bCFEM\b", norm(x["conta"]).replace("ç", "c"), re.I)
                  or str(x["cod_conta"]).startswith("RO1.7.1.2.51")]
            cf = [max(cf)] if cf else []
            if rc and rc[0] > 0:
                comp[(m, ano)]["fiscal_cfem_pct"] = round((cf[0] if cf else 0) / rc[0] * 100, 2)
        time.sleep(0.5)
    # 2 e 4. renda do trabalho e concentração (CEMPRE)
    for (m, ano), d in _cempre_secoes().items():
        po, sal, ul = d["po"], d["sal"], d["ul"]
        if sal.get("Total") and "B" in sal:
            comp[(m, ano)]["massa_salarial_extrativa_pct"] = round(sal["B"] / sal["Total"] * 100, 2)
        if po.get("Total"):
            if "B" in po:
                comp[(m, ano)]["emprego_extrativo_pct"] = round(po["B"] / po["Total"] * 100, 2)
            secs = [v for k, v in po.items() if k != "Total"]
            cobertura = sum(secs) / po["Total"]
            if cobertura >= 0.9:  # seções sigilosas (X) ficam de fora; exige 90% do emprego identificado
                comp[(m, ano)]["hhi_emprego"] = round(sum((v / po["Total"]) ** 2 for v in secs) * 100, 2)
            comp[(m, ano)]["po_total"] = po["Total"]
            for k, sec in (("po_turismo", "I"), ("po_informacao", "J")):
                if sec in po:
                    comp[(m, ano)][k] = po[sec]
            if ul.get("Total"):
                comp[(m, ano)]["unidades_locais"] = ul["Total"]
            if "J" in ul:
                comp[(m, ano)]["ul_informacao"] = ul["J"]
    # 3. exportações (Comex Stat)
    for (m, ano), (tot, mi) in _comex_minerais().items():
        comp[(m, ano)]["exportacoes_usd"] = round(tot)
        if tot > 0:
            comp[(m, ano)]["exportacoes_minerais_pct"] = round(mi / tot * 100, 2)
    C = ["fiscal_cfem_pct", "massa_salarial_extrativa_pct", "exportacoes_minerais_pct", "hhi_emprego"]
    linhas = []
    for (m, ano), d in sorted(comp.items(), key=lambda x: (list(MUN_DIV).index(x[0][0]), x[0][1])):
        linhas.append({"municipio": m, "ano": ano, **{k: d.get(k, "") for k in C + ["emprego_extrativo_pct", "exportacoes_usd", "po_total",
                       "po_turismo", "po_informacao", "unidades_locais", "ul_informacao"]}})
    escrever("diversificacao_componentes.csv", ["municipio", "ano"] + C + ["emprego_extrativo_pct", "exportacoes_usd", "po_total", "po_turismo",
             "po_informacao", "unidades_locais", "ul_informacao"], linhas)
    # normalização min–máx no painel de comparação, só anos com os quatro componentes para todos os municípios
    anos = sorted({r["ano"] for r in linhas if all(r[k] != "" for k in C)})
    anos = [a for a in anos if sum(1 for r in linhas if r["ano"] == a and all(r[k] != "" for k in C)) == len(MUN_DIV)]
    pan = [r for r in linhas if r["ano"] in anos]
    if not pan:
        raise ValueError("nenhum ano com os quatro componentes para todos os municípios")
    lim = {k: (min(float(r[k]) for r in pan), max(float(r[k]) for r in pan)) for k in C}
    idx = []
    for r in pan:
        nz = {k: (float(r[k]) - lim[k][0]) / (lim[k][1] - lim[k][0]) * 100 if lim[k][1] > lim[k][0] else 0 for k in C}
        idx.append({"municipio": r["municipio"], "ano": r["ano"], "indice": round(sum(nz.values()) / len(C), 1),
                    **{"n_" + k: round(v, 1) for k, v in nz.items()}})
    escrever("diversificacao_indice.csv", ["municipio", "ano", "indice"] + ["n_" + k for k in C], idx)
    op = [r for r in idx if r["municipio"] == "Ouro Preto"]
    rank = sorted([r for r in idx if r["ano"] == anos[-1]], key=lambda r: -r["indice"])
    pos = next(i for i, r in enumerate(rank) if r["municipio"] == "Ouro Preto") + 1
    return True, f"índice {anos[0]}–{anos[-1]}; Ouro Preto {op[-1]['indice']} em {anos[-1]} ({pos}º de {len(rank)} mais dependente)"



# ------------------------------------------------- serviços de saúde no mapa (CNES)
CNES_ZIP = "https://s3.sa-east-1.amazonaws.com/ckan.saude.gov.br/CNES/cnes_estabelecimentos.zip"
CNES_TIPO = {"1": "Posto de saúde", "2": "Unidade Básica de Saúde (UBS)", "4": "Policlínica", "5": "Hospital", "7": "Hospital especializado",
             "15": "Unidade mista", "20": "Pronto-socorro", "21": "Pronto-socorro especializado", "36": "Centro de especialidades",
             "70": "Centro de Atenção Psicossocial (CAPS)", "73": "Pronto atendimento (UPA)", "32": "Unidade móvel fluvial", "40": "Unidade móvel terrestre",
             "71": "Centro de apoio à saúde da família", "74": "Polo Academia da Saúde"}
CNES_GRUPO = {"1": "basica", "2": "basica", "71": "basica", "74": "basica", "5": "urgencia", "7": "urgencia", "15": "urgencia", "20": "urgencia",
              "21": "urgencia", "73": "urgencia", "4": "especializada", "36": "especializada", "70": "especializada"}


SIGLAS_SAUDE = {"CAPS", "AD", "UPA", "CEO", "UBS", "PSF", "ESF", "UBSF", "CAPSI", "SUS", "II", "III", "IJ"}


def _nome_cnes(n):
    n = re.sub(r"^OURO PRETO\s+", "", n.strip().upper())
    out = []
    for i, w in enumerate(n.split()):
        if w in SIGLAS_SAUDE:
            out.append(w)
        elif i and w.lower() in ("de", "da", "do", "das", "dos", "e"):
            out.append(w.lower())
        else:
            out.append(w.capitalize())
    return " ".join(out)


def _coord_generica_cnes(la, lo):
    """O CNES põe muitas unidades de Ouro Preto num ponto padrão da sede (-20.386776, -43.506447) ou nesse ponto
    deslocado 0,1 ou 0,2 grau. Essas coordenadas não indicam o local real; sem correção conferida, a unidade fica fora do mapa."""
    for x, x0 in ((la, -20.386776), (lo, -43.506447)):
        k = (x - x0) / 0.1
        if abs(k - round(k)) > 0.003:
            return False
    return True


def servicos_saude():
    """Estabelecimentos de saúde que atendem pelo SUS em Ouro Preto, com coordenadas do CNES."""
    z = zipfile.ZipFile(io.BytesIO(get(CNES_ZIP, timeout=900)))
    t = z.read(z.namelist()[0]).decode("latin-1")
    feats, sem_coord = [], []
    fix = {}
    pfix = os.path.join(DADOS, "saude_coordenadas.csv")
    if os.path.exists(pfix):
        for x in csv.DictReader(open(pfix, encoding="utf-8")):
            fix[x["cnes"].strip()] = (float(x["lat"]), float(x["lon"]))
    for r in csv.DictReader(io.StringIO(t), delimiter=";"):
        if r.get("CO_IBGE") != "314610" or (r.get("CO_MOTIVO_DESAB") or "").strip():
            continue
        tp = (r.get("TP_UNIDADE") or "").strip()
        if tp not in CNES_GRUPO:
            continue
        if (r.get("CO_AMBULATORIAL_SUS") or "").upper() != "SIM" and CNES_GRUPO[tp] != "urgencia":
            continue
        try:
            la, lo = float(r["NU_LATITUDE"]), float(r["NU_LONGITUDE"])
        except (TypeError, ValueError):
            continue
        if not (-20.75 < la < -20.05 and -43.95 < lo < -43.3):  # coordenada fora do município
            continue
        cn = (r.get("CO_CNES") or "").strip()
        if cn in fix:  # coordenada conferida no CNEFE 2022 (dados/saude_coordenadas.csv)
            la, lo = fix[cn]
        elif _coord_generica_cnes(la, lo):
            sem_coord.append(cn)
            continue
        nome = _nome_cnes(r.get("NO_FANTASIA") or "")
        end = ", ".join(x for x in [(r.get("NO_LOGRADOURO") or "").title(), (r.get("NU_ENDERECO") or "").strip(), (r.get("NO_BAIRRO") or "").title()] if x and x != "S/N")
        feats.append({"type": "Feature", "geometry": {"type": "Point", "coordinates": [round(lo, 6), round(la, 6)]},
                      "properties": {"nome": nome, "tipo": CNES_TIPO.get(tp, tp), "grupo": CNES_GRUPO[tp], "endereco": end,
                                     "turno": (r.get("DS_TURNO_ATENDIMENTO") or "").capitalize(), "cnes": r.get("CO_CNES")}})
    if len(feats) < 10:
        raise ValueError(f"só {len(feats)} estabelecimentos de saúde com coordenadas; arquivo do CNES mudou?")
    feats.sort(key=lambda f: (f["properties"]["grupo"], f["properties"]["nome"]))
    novo = json.dumps({"type": "FeatureCollection", "features": feats}, ensure_ascii=False, separators=(",", ":"))
    caminho = os.path.join(DADOS, "mapa_saude.json")
    antigo = open(caminho, encoding="utf-8").read() if os.path.exists(caminho) else ""
    if novo != antigo:
        open(caminho, "w", encoding="utf-8").write(novo)
    n = Counter(f["properties"]["grupo"] for f in feats)
    aviso = f"; {len(sem_coord)} fora do mapa por coordenada genérica no CNES ({', '.join(sem_coord)})" if sem_coord else ""
    return novo != antigo, f"{len(feats)} estabelecimentos (atenção básica {n['basica']}, urgência e hospitais {n['urgencia']}, especializados {n['especializada']}){aviso}"


# ---------------------------------------------------------------- uso do solo (MapBiomas) para "o que tem dentro" no mapa
USO_GRUPOS = [  # (nome, cor, códigos da legenda do MapBiomas)
    ("Floresta e cerrado", (31, 141, 73), {3, 4, 5, 6, 49}),
    ("Campos e afloramentos rochosos", (214, 188, 116), {11, 12, 13, 29, 32, 50}),
    ("Silvicultura (eucalipto, pinus)", (122, 89, 0), {9}),
    ("Pastagem", (237, 222, 142), {15}),
    ("Agricultura e mosaico de usos", (233, 116, 237), {14, 18, 19, 20, 21, 35, 36, 39, 40, 41, 46, 47, 48, 62}),
    ("Área urbanizada", (212, 39, 30), {24}),
    ("Mineração", (156, 0, 39), {30}),
    ("Água", (37, 50, 228), {26, 31, 33}),
    ("Outras áreas sem vegetação", (150, 150, 150), {22, 23, 25, 75}),
]
USO_BBOX = (-43.94, -20.64, -43.40, -20.15)


def _uso_ano(ano):
    from PIL import Image
    cid = f"IDE__ide_1402_mg_uso_terra_mapbiomas_{ano}"
    u = (WFS.replace("/wfs", "/wcs") + f"?service=WCS&version=2.0.1&request=GetCoverage&coverageId={cid}"
         f"&subset=Long({USO_BBOX[0]},{USO_BBOX[2]})&subset=Lat({USO_BBOX[1]},{USO_BBOX[3]})&format=image/tiff")
    b = get(u, timeout=300, tentativas=1 if ano > 2025 else 3)
    if not b.startswith((b"II*", b"MM\x00*")):
        raise ValueError(f"MapBiomas {ano}: o servidor não devolveu um GeoTIFF")
    im = Image.open(io.BytesIO(b))
    w, h = im.size
    tie = im.tag_v2.get(33922) or getattr(im, "tag", {}).get(33922)
    esc = im.tag_v2.get(33550) or getattr(im, "tag", {}).get(33550)
    if tie and esc:
        x0, y1 = tie[3], tie[4]
        bounds = [[round(y1 - h * esc[1], 7), round(x0, 7)], [round(y1, 7), round(x0 + w * esc[0], 7)]]
    else:  # sem georreferência no arquivo: usa a grade das APPs (mesmo recorte do MapBiomas) ou o recorte pedido
        bounds = [[USO_BBOX[1], USO_BBOX[0]], [USO_BBOX[3], USO_BBOX[2]]]
        try:
            ap = json.load(open(os.path.join(DADOS, "app_vegetacao.json"), encoding="utf-8"))
            if (ap["w"], ap["h"]) == (w, h):
                bounds = ap["bounds"]
        except Exception:
            pass
    return im, bounds


def uso_solo():
    """Cobertura e uso da terra do MapBiomas (via WCS da IDE-Sisema), em grade de 30 m, para o mapa calcular o que há numa área desenhada."""
    import numpy as np
    from PIL import Image
    ultimo, erros = None, []
    for a in range(HOJE.year, HOJE.year - 4, -1):
        try:
            im, bounds = _uso_ano(a)
            ultimo = a
            break
        except Exception as e:
            erros.append(f"{a}: {type(e).__name__}: {e}"[:120])
    if not ultimo:
        raise ValueError("nenhum ano recente do MapBiomas na IDE-Sisema; " + " | ".join(erros))
    lut = np.zeros(256, dtype=np.uint8)
    for i, (_, _, cods) in enumerate(USO_GRUPOS, start=1):
        for c in cods:
            lut[c] = i
    pal = [0, 0, 0] + [v for _, cor, _ in USO_GRUPOS for v in cor]
    pal += [0] * (768 - len(pal))
    arquivos, mudou = {}, False
    for ano, (img, bnd) in ((ultimo, (im, bounds)), (1985, _uso_ano(1985))):
        a = np.array(img)
        if a.ndim != 2 or a.max() == 0:
            raise ValueError(f"MapBiomas {ano}: grade vazia")
        g = Image.fromarray(lut[a.astype(np.uint8)], mode="P")
        g.putpalette(pal)
        buf = io.BytesIO()
        g.save(buf, format="PNG", optimize=True, transparency=0)
        nome = f"uso_solo_{ano}.png"
        caminho = os.path.join(DADOS, nome)
        antigo = open(caminho, "rb").read() if os.path.exists(caminho) else b""
        if buf.getvalue() != antigo:
            open(caminho, "wb").write(buf.getvalue())
            mudou = True
        arquivos[str(ano)] = {"png": "dados/" + nome, "bounds": bnd, "w": img.size[0], "h": img.size[1]}
    meta = {"fonte": "MapBiomas, Coleção mais recente publicada na IDE-Sisema (WCS), 30 m. Classes agrupadas pelo PromoSAT-OP.",
            "classes": [{"nome": n, "cor": "#%02x%02x%02x" % c} for n, c, _ in USO_GRUPOS],
            "anos": arquivos, "recente": str(ultimo), "inicial": "1985"}
    novo = json.dumps(meta, ensure_ascii=False, separators=(",", ":"))
    caminho = os.path.join(DADOS, "uso_solo.json")
    antigo = open(caminho, encoding="utf-8").read() if os.path.exists(caminho) else ""
    if novo != antigo:
        open(caminho, "w", encoding="utf-8").write(novo)
        mudou = True
    return mudou, f"MapBiomas {ultimo} e 1985, {im.size[0]}×{im.size[1]} células"

# ---------------------------------------------------------------- IDSC-BR (Instituto Cidades Sustentáveis / SDSN)
IDSC_URL = "https://idsc.cidadessustentaveis.org.br/"
IDSC_MUN = {3146107: "Ouro Preto", 3140001: "Mariana", 3131901: "Itabirito", 3118007: "Congonhas",
            3145901: "Ouro Branco", 3144805: "Nova Lima", 3131703: "Itabira"}
IDSC_COR = {"g": "meta atingida", "y": "desafios permanecem", "o": "desafios significativos", "r": "grandes desafios"}


def _mediana(v):
    v = sorted(x for x in v if x is not None)
    if not v:
        return None
    n = len(v)
    return v[n // 2] if n % 2 else (v[n // 2 - 1] + v[n // 2]) / 2


def idsc():
    """Índice de Desenvolvimento Sustentável das Cidades (IDSC-BR): pontuação geral, por ODS e indicadores de Ouro Preto,
    com os municípios de comparação e as medianas de Minas Gerais e do Brasil. Os dados vêm embutidos na página do índice."""
    import base64, gzip
    h = get(IDSC_URL, timeout=180).decode("utf-8")
    m = re.search(r'PAYLOAD_B64 = "([^"]+)"', h)
    if not m:
        raise ValueError("a página do IDSC-BR mudou: dados embutidos não encontrados")
    d = json.loads(gzip.decompress(base64.b64decode(m.group(1))))
    b = d["base"]
    ed, anos, cid = b["meta"]["edicao"], b["meta"]["anos"], b["cid"]
    edicoes = b["edicoes"]
    idx = {c[0]: i for i, c in enumerate(cid)}
    faltam = [k for k in IDSC_MUN if k not in idx]
    if faltam or len(cid) < 5000:
        raise ValueError(f"IDSC-BR incompleto: {len(cid)} municípios; faltam {faltam}")
    # pontuação geral por edição
    lin = []
    for code, nome in IDSC_MUN.items():
        i = idx[code]
        for r in d["hist"][i].split(";"):
            if not r:
                continue
            a, v, pos = r.split(",")
            lin.append({"municipio": nome, "edicao": a, "pontuacao": v, "posicao": pos, "total": len(cid)})
    def ods_ed(i):
        return [[(float(x) if x not in ("", None) else None) for x in o.split(",")] for o in d["serOds"][i].split(";")]
    mg = [i for i, c in enumerate(cid) if c[2] == "MG"]
    todas = list(range(len(cid)))
    for nome, grupo in (("Mediana de Minas Gerais", mg), ("Mediana do Brasil", todas)):
        for e in edicoes:
            vals = []
            for i in grupo:
                for r in d["hist"][i].split(";"):
                    if r.startswith(f"{e},"):
                        vals.append(float(r.split(",")[1]))
            md = _mediana(vals)
            if md is not None:
                lin.append({"municipio": nome, "edicao": e, "pontuacao": round(md, 2), "posicao": "", "total": len(vals)})
    m1 = escrever("idsc_geral.csv", ["municipio", "edicao", "pontuacao", "posicao", "total"], lin)
    # por ODS
    lo = []
    cache = {}
    for code, nome in IDSC_MUN.items():
        oe = ods_ed(idx[code])
        for k, serie in enumerate(oe, start=1):
            for j, v in enumerate(serie):
                if v is not None and j < len(edicoes):
                    lo.append({"municipio": nome, "ods": k, "ods_nome": b["ods"][k - 1]["label"], "edicao": edicoes[j], "pontuacao": v})
    for nome, grupo in (("Mediana de Minas Gerais", mg), ("Mediana do Brasil", todas)):
        for k in range(17):
            vals = [cid[i][7][k] for i in grupo if isinstance(cid[i][7], list) and len(cid[i][7]) == 17]
            lo.append({"municipio": nome, "ods": k + 1, "ods_nome": b["ods"][k]["label"], "edicao": ed, "pontuacao": round(_mediana(vals), 2)})
    m2 = escrever("idsc_ods.csv", ["municipio", "ods", "ods_nome", "edicao", "pontuacao"], lo)
    # indicadores de Ouro Preto
    i = idx[3146107]
    vals, norm = d["val"][i].split(";"), d["norm"][i].split(";")
    li = []
    for k, ind in enumerate(b["ind"]):
        v, letra, cor = (vals[k].split("~") + ["", "", ""])[:3] if k < len(vals) else ("", "", "")
        ano = anos[ord(letra) - 65] if letra and 0 <= ord(letra) - 65 < len(anos) else ""
        li.append({"codigo": ind["a"], "ods": ind["ods"], "indicador": ind["n"], "unidade": ind.get("u", ""), "valor": v, "ano": ano,
                   "situacao": IDSC_COR.get(cor, ""), "nota_0a100": norm[k] if k < len(norm) else "", "meta": ind.get("alvo", ""),
                   "fonte": ind.get("f", "")})
    m3 = escrever("idsc_indicadores_ouro_preto.csv", ["codigo", "ods", "indicador", "unidade", "valor", "ano", "situacao", "nota_0a100", "meta", "fonte"], li)
    c = cid[i]
    return (m1 or m2 or m3), f"IDSC-BR {ed}: Ouro Preto {c[4]} pontos, {c[5]}º de {len(cid)}"


FONTES = [
    ("Cadastro estadual de barragens (IDE-Sisema)", "mineracao_barragens.csv", barragens),
    ("Processos minerários da ANM (IDE-Sisema)", "mineracao_processos_anm_fase.csv", processos_anm),
    ("SICONFI/DCA (Tesouro) e estimativas de população (IBGE)", "financas_municipais.csv", financas),
    ("IBGE, Cadastro Central de Empresas", "emprego_industria_extrativa.csv", emprego),
    ("IBGE, Cadastro Central de Empresas: trabalhadores por setor", "trabalhadores_setores.csv", trabalhadores_setores),
    ("SICONFI (receitas e despesas), IBGE (PIB por setor e IPCA)", "financas_publicas.csv", financas_publicas),
    ("CECAV/ICMBio, cavidades naturais (via IDE-Sisema)", "mapa_cavidades.json", cavidades),
    ("Igam, contaminação por tóxicos (via IDE-Sisema)", "contaminacao_toxicos_igam.csv", contaminacao_toxicos),
    ("Igam, Índice de Qualidade das Águas (via IDE-Sisema)", "qualidade_agua_iqa.csv", iqa),
    ("Fontes consultadas ao vivo pelo mapa", "(sem arquivo)", fontes_ao_vivo),
    ("Links externos do painel", "(sem arquivo)", links),
    ("Prefeitura de Ouro Preto, tombamentos, bairros e setores de risco do PMRR (IDE-OP)", "mapa_pmop_ficha.json", pmop_ficha),
    ("Prefeitura de Ouro Preto, áreas prioritárias do PMMA 2025 (IDE-OP)", "pmma_prioridades.png", pmma_prioridades),
    ("IBGE, endereços do Censo 2022 (CNEFE)", "enderecos_cnefe.json", cnefe),
    ("OpenStreetMap e UFOP, atrativos naturais", "mapa_atrativos.json", atrativos),
    ("SGB/CPRM, suscetibilidade a deslizamentos (via Prefeitura)", "risco_deslizamento_cprm.png", risco_deslizamento),
    ("ANM, eventos minerários recentes", "tramitacao.json", tramitacao),
    ("SICONFI/DCA (Tesouro), custos do Legislativo e da Administração", "custos_gestao.csv", custos_gestao),
    ("IBGE, Censo 2022: renda por cor ou raça e agregados por setor", "desigualdade_renda.csv", desigualdade),
    ("DATASUS (SIH, SIM e SINAN, via TabNet): saúde", "saude.csv", saude),
    ("Sejusp-MG e PCMG (dados abertos) e DATASUS/SIM: segurança pública", "seguranca.csv", seguranca),
    ("ANEEL (dados abertos): geração distribuída e usinas", "energia_gd.csv", energia),
    ("GBIF: registros de ocorrência e espécies ameaçadas (IUCN)", "biodiversidade_resumo.csv", biodiversidade),
    ("SICONFI, IBGE (CEMPRE) e Comex Stat: dependência da mineração", "diversificacao_indice.csv", diversificacao),
    ("CNES (Ministério da Saúde): estabelecimentos de saúde no mapa", "mapa_saude.json", servicos_saude),
    ("MapBiomas (via IDE-Sisema): uso do solo em grade para o mapa", "uso_solo.json", uso_solo),
    ("IDSC-BR (Instituto Cidades Sustentáveis): desenvolvimento sustentável por ODS", "idsc_geral.csv", idsc),
]
# ------------------------------------------------- salários e renda (CGU, DadosJusBr, Receita Federal)
def salarios_federais():
    """UFOP e IFMG no Portal da Transparência: baixa o mês mais novo só quando ele ainda não está no painel."""
    import gerar_salarios as gs
    atual = max(r["referencia"] for r in ler("salarios_federais.csv"))
    a, m = map(int, atual.split("-"))
    novo = None
    while (a, m) < (HOJE.year, HOJE.month):
        a, m = (a, m + 1) if m < 12 else (a + 1, 1)
        try:
            urllib.request.urlopen(urllib.request.Request(gs.SIAPE_URL.format(f"{a}{m:02d}"), headers=UA, method="HEAD"), timeout=60).close()
            novo = f"{a}{m:02d}"
        except urllib.error.HTTPError as e:
            if e.code not in (403, 404):
                raise
    if not novo:
        return False, f"nenhum mês novo depois de {atual}"
    gs.siape(novo)
    return True, f"referência {max(r['referencia'] for r in ler('salarios_federais.csv'))} (antes: {atual})"


def salarios_judiciario():
    """Juízes de primeiro grau do TJMG (DadosJusBr): um ano novo, depois de encerrado e com os 12 meses."""
    import gerar_salarios as gs
    prox = max(int(r["ano"]) for r in ler("salarios_judiciario.csv")) + 1
    if prox >= HOJE.year:
        return False, f"o ano de {prox} ainda não terminou"
    meses = gs.tjmg(prox)
    if meses < 12:
        raise ValueError(f"{prox} tem só {meses} meses no DadosJusBr")
    return True, f"ano de {prox}"


IRPF = "https://www.gov.br/receitafederal/pt-br/centrais-de-conteudo/publicacoes/estudos/imposto-de-renda/estudos-por-ano"


def imposto_renda():
    """Grandes Números do IRPF, Tabela 13 (município de residência): lucros e dividendos na renda declarada.
    Heranças e doações ficam fora da renda, porque um único caso distorce o total do município."""
    import openpyxl
    linhas = ler("imposto_renda.csv")
    ult = max(int(r["ano_calendario"]) for r in linhas)
    pag = re.findall(r'href="([^"]*/grandes-numeros-do-irpf-2008-a-\d{4})"', get(IRPF).decode("utf-8", "replace"), re.I)
    if not pag:
        raise ValueError("a página da Receita mudou: índice dos Grandes Números não encontrado")
    achados = {}
    for u, ano in re.findall(r'href="([^"]*ano-calendario-(\d{4})-tabelas[^"/]*)/view"', get(pag[0]).decode("utf-8", "replace")):
        achados[int(ano)] = u
    if not achados:
        raise ValueError("a página da Receita mudou: nenhuma planilha de tabelas encontrada")
    novos = sorted(a for a in achados if a > ult)
    for ano in novos:
        wb = openpyxl.load_workbook(io.BytesIO(get(achados[ano], timeout=300)), read_only=True, data_only=True)
        it = wb["Tab13"].iter_rows(values_only=True)
        if "município de residência" not in str(next(it)[0]):
            raise ValueError(f"a Tabela 13 de {ano} mudou de assunto")
        cab = list(next(it))
        soma = {"Ouro Preto": Counter(), "Minas Gerais": Counter()}
        campos = ["qtde_contribuintes", "rendimento_tributavel_total", "rend_sujeitos_a_tribut_exclusiva", "rend_isentos_e_nao_tributaveis",
                  "rend_isentos_transf_heranca", "rend_isentos_lucros_dividendos", "rend_isentos_socio_me_simples"]
        pos, desc = {c: cab.index(c) for c in campos}, cab.index("descricao")
        for r in it:
            d = str(r[desc])
            if d.endswith(" - MG"):
                for c in campos:
                    soma["Minas Gerais"][c] += r[pos[c]] or 0
                    if d == "Ouro Preto - MG":
                        soma["Ouro Preto"][c] += r[pos[c]] or 0
        for nome, cod in (("Ouro Preto", 3146107), ("Minas Gerais", 31)):
            s = soma[nome]
            if not s["qtde_contribuintes"]:
                raise ValueError(f"{nome} não encontrado na Tabela 13 de {ano}")
            renda = s[campos[1]] + s[campos[2]] + s[campos[3]] - s[campos[4]]
            luc, soc = s[campos[5]], s[campos[6]]
            linhas.append({"cod_ibge": cod, "nome": nome, "ano_calendario": ano, "declarantes": int(s[campos[0]]),
                           "renda_declarada_sem_herancas": round(renda), "lucros_dividendos": round(luc),
                           "rendimento_socio_simples": round(soc), "lucros_pct": round((luc + soc) / renda * 100, 1)})
    escrever("imposto_renda.csv", list(linhas[0]), linhas)
    return bool(novos), f"ano-calendário {max(achados)} é o mais novo da Receita; " + (f"incluído: {novos}" if novos else "nada novo")


FONTES += [
    ("CGU, Portal da Transparência: salários da UFOP e do IFMG", "salarios_federais.csv", salarios_federais),
    ("DadosJusBr (CNJ): salários dos juízes de primeiro grau do TJMG", "salarios_judiciario.csv", salarios_judiciario),
    ("Receita Federal, Grandes Números do IRPF: lucros na renda declarada", "imposto_renda.csv", imposto_renda),
]


def textos_fixos():
    """Números escritos à mão nas páginas: avisa quando deixam de bater com os dados atualizados."""
    import conferir_textos
    n, faltam = conferir_textos.conferir()
    if faltam:
        raise ValueError(f"{len(faltam)} de {n} trechos não batem com os dados: " + "; ".join(faltam))
    return False, f"{n} trechos batem com os dados"


FONTES += [("Números escritos nos textos do painel", "../index.html", textos_fixos)]

# CFEM por substância: o servidor da ANM derruba o download a partir do GitHub Actions
# (conexão reiniciada). A função cfem() fica disponível para rodar à mão:
#   python scripts/atualizar_dados.py cfem
FONTES_MANUAIS = [("ANM, arrecadação da CFEM", "mineracao_cfem_substancia.csv", cfem),
                  ("Câmara Municipal (SIGLA), indicações por bairro e tema; o servidor recusa o GitHub Actions", "indicacoes_bairros.csv", indicacoes),
                  ("Minas históricas (Google My Maps; só à mão, pois o painel usa os shapefiles do PromoSAT)", "mapa_minas_historicas_kml.json", minas_historicas)]


def com_limite(fn, segundos):
    """Roda fn() e interrompe se passar do limite, para uma fonte lenta não derrubar a rotina inteira."""
    def estourou(*_):
        raise TempoEsgotado()
    antes = signal.signal(signal.SIGALRM, estourou)
    signal.alarm(int(segundos))
    try:
        return fn()
    finally:
        signal.alarm(0)
        signal.signal(signal.SIGALRM, antes)


def rodar(fonte, arq, fn, limite=None, aceita=False):
    """Roda uma fonte com a trava: se falhar no meio, nada fica pela metade; se a mudança for suspeita,
    os arquivos voltam ao que estava publicado e a fonte fica "retida" (ver trava.py)."""
    antes = trava.fotografar()
    try:
        _, det = com_limite(fn, limite) if limite else fn()
    except (Exception, SystemExit) as e:
        trava.restaurar(antes, trava.mudancas(antes, trava.fotografar()))
        return registra(fonte, arq, "falhou", f"{type(e).__name__}: {e}"[:400])
    except TempoEsgotado:
        trava.restaurar(antes, trava.mudancas(antes, trava.fotografar()))
        return registra(fonte, arq, "falhou", f"interrompida: passou de {LIMITE_FONTE // 60} minutos")
    depois = trava.fotografar()
    # mesmas linhas em outra ordem não são dado novo
    trava.restaurar(antes, [p for p in trava.mudancas(antes, depois) if p.endswith(".csv") and p in antes and p in depois
                            and trava.so_ordem(antes[p], depois[p])])
    depois = trava.fotografar()
    mudou = trava.mudancas(antes, depois)
    motivos = [] if aceita else trava.conferir(antes, depois)
    if motivos:
        trava.restaurar(antes, mudou)
        nome = fn.__name__
        return registra(fonte, arq, "retido", (f"[{nome}] " + "; ".join(motivos))[:700])
    registra(fonte, arq, "atualizado" if mudou else ("ok" if arq.startswith("(") else "sem novidade"), det)


def tendencias():
    """Tendência dos indicadores (protocolo 1.0), recalculada com os dados da semana."""
    import avaliar_tendencias
    det = avaliar_tendencias.main()
    return True, f"{sum(1 for d in det.values() if d['tendencia'] != 'sem_serie')} indicadores com série testados"


def pendentes():
    """Funções das bases que falharam ou ficaram retidas na última rotina. Links e fontes ao vivo, sem arquivo, não entram."""
    ruins = {l["fonte"] for l in ler("atualizacoes.csv")
             if l["status"] in ("falhou", "retido") and not l["arquivo"].startswith("(")}
    return [fn.__name__ for fonte, _, fn in FONTES if fonte in ruins]


def main():
    """Argumentos: nomes das funções a rodar (vazio = todas). --aceitar nome1 nome2: roda só essas fontes e
    publica o resultado mesmo que a trava o segure; usar depois de conferir o que foi retido.
    --repetir: roda só o que falhou ou ficou retido na última vez (segunda tentativa da semana)."""
    args = sys.argv[1:]
    if "--repetir" in args:
        args = pendentes()
        if not args:
            print("Nada a repetir: todas as fontes responderam na última vez.")
            return
        print("Segunda tentativa:", ", ".join(args))
    corte = args.index("--aceitar") if "--aceitar" in args else len(args)
    aceitas = set(args[corte + 1:])
    so = set(args[:corte]) | aceitas
    conhecidas = {x[2].__name__ for x in FONTES + FONTES_MANUAIS}
    if so - conhecidas:
        sys.exit(f"Função desconhecida: {', '.join(sorted(so - conhecidas))}. Opções: {', '.join(sorted(conhecidas))}")
    inicio = time.monotonic()
    for fonte, arq, fn in FONTES + [x for x in FONTES_MANUAIS if x[2].__name__ in so]:
        if so and fn.__name__ not in so:
            continue
        resta = LIMITE_TOTAL - (time.monotonic() - inicio)
        if not so and resta < 60:
            registra(fonte, arq, "falhou", "não consultada: a rotina chegou ao limite de tempo")
            continue
        rodar(fonte, arq, fn, None if so else min(LIMITE_FONTE, resta), fn.__name__ in aceitas)
    rodar("Tendência dos indicadores (Mann-Kendall)", "tendencias_indicadores.csv", tendencias)
    registro = LOG
    if so:  # execução parcial: troca só as linhas das fontes consultadas agora
        novas = {l["fonte"]: l for l in LOG}
        registro = [novas.pop(l["fonte"], l) for l in ler("atualizacoes.csv")] + list(novas.values())
    escrever("atualizacoes.csv", ["fonte", "arquivo", "status", "detalhe", "verificado_em"], registro)
    # link externo fora do ar aparece no registro, mas não abre aviso: quase sempre volta sozinho
    graves = [l for l in LOG if l["status"] == "retido" or (l["status"] == "falhou" and not l["arquivo"].startswith("("))]
    with open(os.environ.get("GITHUB_OUTPUT", os.devnull), "a") as f:
        f.write(f"graves={len(graves)}\n")
    if graves:
        with open(os.path.join(RAIZ, "aviso.md"), "w", encoding="utf-8") as f:
            f.write("\n".join(f"- **{l['status']}**: {l['fonte']} (`{l['arquivo']}`). {l['detalhe']}" for l in graves) + "\n")


if __name__ == "__main__":
    main()
