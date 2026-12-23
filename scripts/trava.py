"""Trava da atualização automática: compara o antes e o depois de cada fonte e segura mudanças suspeitas.

Usada por atualizar_dados.py. Mudança normal (ano novo, revisão pequena) passa. Se sumirem dados, se um valor
já publicado mudar muito ou se uma imagem for trocada, os arquivos daquela fonte voltam ao que estava
publicado e a fonte fica "retida" até alguém conferir. Para aceitar depois de conferir:
Actions > Atualizar dados > Run workflow, com o nome da função em "aceitar" (ex.: seguranca).
"""
import csv, io, json, os
from datetime import datetime, timezone, timedelta

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PASTAS = ("dados", os.path.join("assets", "especies"))
FORA = {"atualizacoes.csv"}

# colunas que identificam a linha; arquivo fora da lista só tem a contagem de linhas conferida
CHAVES = {
    "biodiversidade_ameacadas_iucn.csv": ["especie"],
    "biodiversidade_registros_ano.csv": ["ano"],
    "biodiversidade_resumo.csv": ["grupo"],
    "cavidades_em_processos.csv": ["data"],
    "contaminacao_toxicos_igam.csv": ["estacao", "ano"],
    "custos_gestao.csv": ["cod_ibge", "ano"],
    "diversificacao_componentes.csv": ["municipio", "ano"],
    "diversificacao_indice.csv": ["municipio", "ano"],
    "emprego_industria_extrativa.csv": ["municipio", "ano"],
    "energia_gd.csv": ["local", "ano"],
    "energia_gd_classes.csv": ["classe"],
    "energia_usinas.csv": ["usina"],
    "especies_vitrine.csv": ["especie"],
    "financas_municipais.csv": ["municipio", "ano"],
    "financas_publicas.csv": ["municipio", "ano"],
    "idsc_geral.csv": ["municipio", "edicao"],
    "idsc_ods.csv": ["municipio", "ods", "edicao"],
    "idsc_indicadores_ouro_preto.csv": ["codigo"],
    "imposto_renda.csv": ["cod_ibge", "ano_calendario"],
    "indicacoes_bairros.csv": ["periodo", "tipo_local", "local", "tema"],
    "indicadores.csv": ["id"],
    "ipca_dezembro.csv": ["ano"],
    "mineracao_barragens.csv": ["estrutura"],
    "mineracao_cfem_substancia.csv": ["ano", "substancia"],
    "mineracao_processos_anm_fase.csv": ["fase"],
    "mineracao_processos_anm_substancia.csv": ["substancia"],
    "qualidade_agua_iqa.csv": ["estacao", "ano"],
    "salarios_federais.csv": ["orgao", "cargo"],
    "salarios_judiciario.csv": ["ano", "medida"],
    "saude.csv": ["indicador", "local", "ano"],
    "seguranca.csv": ["indicador", "local", "ano"],
    "tendencias_indicadores.csv": ["id"],
    "trabalhadores_setores.csv": ["municipio", "ano", "secao"],
    "vab_setores.csv": ["municipio", "ano"],
}
# listas em que a saída de um único item já precisa ser vista por alguém
RIGIDAS = {"mineracao_barragens.csv", "biodiversidade_resumo.csv", "indicadores.csv", "tendencias_indicadores.csv"}
# o texto do painel cita os números destes arquivos: edição nova só entra junto com o texto revisto
CITADOS_NO_TEXTO = {"imposto_renda.csv": "ano_calendario", "salarios_judiciario.csv": "ano"}
# colunas numéricas que não são medidas: posições mudam sem que haja erro, códigos e estatísticas de teste também
NAO_MEDIDAS = {"ano", "edicao", "posicao", "ultimo_registro", "ocorrencia_foto", "p_mann_kendall", "inclinacao_sen_por_ano",
               "ano_inicio", "ano_fim", "lat", "lon", "n_anos"}
ANO = {"ano", "ano_calendario", "edicao"}

MUDA_ANTIGO = 0.25   # valor de ano encerrado: mudança maior que 25% é suspeita
MUDA_LISTA = 0.50    # valor de lista sem ano (situação atual): 50%
CAI_PARCIAL = 0.10   # ano em andamento só acumula: queda maior que 10% é suspeita
SOBE_PARCIAL = 3.0   # e mais que triplicar em uma semana também
PEQUENO = 10         # valores abaixo de 10 oscilam muito em termos relativos: só o sumiço conta
SOME_LISTA = 0.10    # parte dos itens que pode sair de uma lista sem aviso


def fotografar():
    """{caminho relativo: conteúdo} dos arquivos que a rotina pode mudar."""
    f = {}
    for pasta in PASTAS:
        for raiz, _, nomes in os.walk(os.path.join(RAIZ, pasta)):
            for n in nomes:
                if n not in FORA:
                    p = os.path.join(raiz, n)
                    with open(p, "rb") as h:
                        f[os.path.relpath(p, RAIZ).replace(os.sep, "/")] = h.read()
    return f


def mudancas(antes, depois):
    return sorted(p for p in set(antes) | set(depois) if antes.get(p) != depois.get(p))


def restaurar(antes, arquivos):
    for p in arquivos:
        destino = os.path.join(RAIZ, p)
        if p in antes:
            with open(destino, "wb") as h:
                h.write(antes[p])
        elif os.path.exists(destino):
            os.remove(destino)


def _linhas(b):
    return list(csv.DictReader(io.StringIO(b.decode("utf-8-sig"))))


def _num(v):
    try:
        return float(v)
    except (TypeError, ValueError):
        return None


def so_ordem(velho, novo):
    """True se o CSV tem as mesmas linhas em outra ordem."""
    return sorted(velho.decode("utf-8").splitlines()) == sorted(novo.decode("utf-8").splitlines())


def _lista(itens, n=3):
    itens = list(itens)
    return ", ".join(itens[:n]) + (f" e mais {len(itens) - n}" if len(itens) > n else "")


def _csv(nome, velho, novo, ano_atual):
    A, B = _linhas(velho), _linhas(novo)
    if not A:
        return []
    if not B:
        return ["o arquivo ficou vazio"]
    m = []
    faltam = [c for c in A[0] if c not in B[0]]
    if faltam:
        m.append("sumiram colunas: " + _lista(faltam))
    ch = CHAVES.get(nome)
    if not ch or any(c not in A[0] or c not in B[0] for c in ch):
        if len(B) < len(A) * (1 - SOME_LISTA):
            m.append(f"de {len(A)} para {len(B)} linhas")
        return m
    k = lambda r: tuple(r[c] for c in ch)
    a, b = {k(r): r for r in A}, {k(r): r for r in B}
    serie = any(c in ANO for c in ch)
    somem = [x for x in a if x not in b]
    if somem and (serie or nome in RIGIDAS or (len(somem) >= 2 and len(somem) > SOME_LISTA * len(a))):
        m.append(f"sumiram {len(somem)} de {len(a)} linhas: " + _lista(" ".join(x) for x in somem))
    cit = CITADOS_NO_TEXTO.get(nome)
    if cit:
        novos = sorted({r[cit] for r in B} - {r[cit] for r in A})
        if novos:
            m.append(f"edição nova ({', '.join(novos)}): o texto do painel cita os números da anterior e precisa mudar junto")
    vazios, saltos = [], []
    for x in a:
        if x not in b:
            continue
        r, s = a[x], b[x]
        ano = next((_num(r[c]) for c in ch if c in ANO), None)
        parcial = str(r.get("situacao", "")).lower().startswith(("parcial", "prelim")) or (ano is not None and ano >= ano_atual)
        for c in r:
            if c in ch or c in NAO_MEDIDAS or c not in s:
                continue
            v, w = _num(r[c]), _num(s[c])
            if v is None:
                continue
            onde = f"{' '.join(x)}, {c}: de {r[c]} para {s[c] or 'vazio'}"
            if w is None or (v != 0 and w == 0):
                vazios.append(onde)
            elif max(abs(v), abs(w)) >= PEQUENO and v != 0:
                d = (w - v) / abs(v)
                if (serie and parcial and (d < -CAI_PARCIAL or d > SOBE_PARCIAL - 1)) or \
                   (serie and not parcial and abs(d) > MUDA_ANTIGO) or (not serie and abs(d) > MUDA_LISTA):
                    saltos.append(onde)
    if vazios:
        m.append(f"{len(vazios)} valor(es) publicados ficaram vazios ou zerados ({_lista(vazios, 2)})")
    if saltos:
        m.append(f"{len(saltos)} valor(es) publicados mudaram muito ({_lista(saltos, 2)})")
    return m


def _json(velho, novo):
    try:
        a, b = json.loads(velho), json.loads(novo)
    except ValueError:
        return ["o arquivo ficou ilegível"]
    m = []

    def anda(x, y, onde, nivel):
        if type(x) is not type(y):
            if isinstance(x, (list, dict)):
                m.append(f"{onde or 'o arquivo'} mudou de formato")
            return
        if isinstance(x, (list, dict)):
            falta = len(x) - len(y)
            if (x and not y) or (falta >= 2 and falta > SOME_LISTA * len(x)):
                m.append(f"{onde or 'o arquivo'}: de {len(x)} para {len(y)} itens")
        if isinstance(x, dict) and nivel < 3:
            somem = [k for k in x if k not in y]
            if nivel == 0 and somem:
                m.append("sumiram: " + _lista(somem))
            for k in x:
                if k in y:
                    anda(x[k], y[k], f"{onde}.{k}" if onde else k, nivel + 1)
    anda(a, b, "", 0)
    if not m and len(novo) < 0.7 * len(velho):
        m.append(f"o arquivo encolheu {round(100 - 100 * len(novo) / len(velho))}%")
    return m


def conferir(antes, depois, ano_atual=None):
    """Lista de motivos para segurar a mudança; vazia quando ela pode entrar."""
    ano_atual = ano_atual or datetime.now(timezone(timedelta(hours=-3))).year
    motivos = []
    for p in mudancas(antes, depois):
        nome = os.path.basename(p)
        if p not in antes:
            continue
        if p not in depois:
            m = ["o arquivo sumiu"]
        elif nome.lower().endswith((".png", ".jpg", ".jpeg", ".webp")):
            m = ["a imagem publicada foi trocada"]
        elif nome.endswith(".csv"):
            m = _csv(nome, antes[p], depois[p], ano_atual)
        elif nome.endswith((".json", ".geojson")):
            m = _json(antes[p], depois[p])
        else:
            m = []
        motivos += [f"{nome}: {x}" for x in m]
    return motivos
