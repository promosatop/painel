"""Confere os arquivos da pasta dados/ antes de o painel ser publicado.

Uso:  python scripts/validar_dados.py
Sai com código 1 (e lista os problemas) se algo estiver errado.
"""
import csv, sys
from pathlib import Path

DADOS = Path(__file__).resolve().parent.parent / "dados"
MUN = {"Ouro Preto", "Mariana", "Itabirito"}
SITUACOES = {"na_referencia", "proximo", "distante", "sem_dados"}
TENDENCIAS = {"melhorando", "estavel", "piorando", "sem_serie"}
CAMADAS = {"nucleo", "complementar", "em_construcao"}
GRUPOS = {"Pressão", "Estado", "Resposta"}

# arquivo: (colunas obrigatórias, colunas numéricas que não podem ser negativas)
ESPERADO = {
    "uso_solo_ouro_preto.csv": (["ano", "vegetacao_nativa_ha", "formacao_florestal_ha", "campos_ha", "mineracao_ha",
                                 "urbano_ha", "silvicultura_ha", "pastagem_mosaico_ha", "agua_ha"], "todas"),
    "fluxos_vegetacao_ouro_preto.csv": (["ano", "desmatamento_bruto_ha", "recuperacao_secundaria_ha"], "todas"),
    "vizinhos_uso_solo.csv": (["municipio", "ano", "vegetacao_nativa_pct", "mineracao_ha"], ["vegetacao_nativa_pct", "mineracao_ha"]),
    "area_queimada.csv": (["municipio", "ano", "area_queimada_ha", "area_municipio_ha"], ["area_queimada_ha", "area_municipio_ha"]),
    "financas_municipais.csv": (["municipio", "ano", "gasto_gestao_ambiental_rs_hab", "cfem_rs_hab"], ["gasto_gestao_ambiental_rs_hab", "cfem_rs_hab"]),
    "emprego_industria_extrativa.csv": (["municipio", "ano", "pct_pessoal_ocupado"], ["pct_pessoal_ocupado"]),
    "trabalhadores_setores.csv": (["municipio", "ano", "pessoal_ocupado", "assalariados"], ["pessoal_ocupado", "assalariados"]),
    "trabalhadores_censo2022.csv": (["municipio", "moradores_ocupados", "informais"], ["moradores_ocupados", "informais"]),
    "comparacao_municipios.csv": (["populacao_2022", "salario_formal_medio_2024", "renda_trabalho_mediana_2022",
                                   "renda_domiciliar_mediana_2022", "setor_publico_pct_2022", "alojamento_alimentacao_pct_2024"], "todas"),
    "expansao_urbana_zonas_2011_2022_2025.csv": (["zona", "urbanizada_2022_ha", "urbanizada_2025_ha", "ganho_bruto_ha", "perda_bruta_ha"],
                                                 ["urbanizada_2022_ha", "urbanizada_2025_ha", "ganho_bruto_ha", "perda_bruta_ha"]),
    "indicadores.csv": (["id", "cadeia", "indicador", "grupo", "camada", "referencia", "tipo_referencia", "situacao_atual", "situacao",
                         "tendencia", "tendencia_texto", "nota_relevancia", "nota_solidez", "nota_fonte", "nota_serie",
                         "nota_referencia", "nota_total", "fonte"],
                        ["nota_relevancia", "nota_solidez", "nota_fonte", "nota_serie", "nota_referencia", "nota_total"]),
    "fichas_indicadores.csv": (["id", "indicador", "definicao", "formula", "unidade", "sentido", "fonte", "frequencia", "serie",
                                "referencia", "tipo_referencia", "justificativa_referencia", "regra_situacao", "incerteza",
                                "sensibilidade", "justificativa_notas"], []),
    "paisagem_mapbiomas_ouro_preto.csv": (["ano", "nativa_ha", "nucleo_pct", "conv_campos_pers_ha", "mineracao_sobre_nativa_pers_ha",
                                           "minerada_revegetada_pct", "nova_urbana_decliv20_ha"], "todas"),
    "contaminacao_toxicos_igam.csv": (["estacao", "curso", "ano", "ct"], []),
    "cavidades_em_processos.csv": (["data", "cavidades", "em_processos", "em_fase_lavra", "pct_em_fase_lavra"], ["cavidades", "em_processos", "em_fase_lavra"]),
    "cadeias_indicadores.csv": (["cadeia", "pergunta"], []),
    "tendencias_indicadores.csv": (["id", "tendencia", "ano_inicio", "ano_fim", "n_anos", "inclinacao_sen_por_ano",
                                    "p_mann_kendall", "sentido_desejado"], []),
    "comparacao_regional.csv": (["indicador", "Ouro Preto", "Mariana", "Itabirito"], []),
    "mineracao_cfem_substancia.csv": (["ano", "titulos", "cfem_rs"], "todas"),
    "mineracao_processos_anm_fase.csv": (["processos", "area_ha", "pct_municipio"], "todas"),
    "mineracao_processos_anm_substancia.csv": (["processos"], "todas"),
    "mineracao_barragens.csv": (["id_sigibar", "estrutura", "situacao"], []),
    "financas_publicas.csv": (["municipio", "ano", "receita_corrente"], ["receita_corrente", "populacao"]),
    "vab_setores.csv": (["municipio", "ano", "industria"], ["industria", "servicos"]),
    "recomendacoes.csv": (["ator", "recomendacao"], []),
    "qualidade_agua_iqa.csv": (["estacao", "ano", "classe"], []),
    "atualizacoes.csv": (["fonte", "arquivo", "status", "detalhe", "verificado_em"], []),
}

erros = []

def erro(arq, msg):
    erros.append(f"{arq}: {msg}")

for arq, (cols, nao_neg) in ESPERADO.items():
    p = DADOS / arq
    if not p.exists():
        erro(arq, "arquivo não encontrado"); continue
    with open(p, encoding="utf-8-sig", newline="") as f:
        linhas = list(csv.DictReader(f))
    if not linhas:
        erro(arq, "arquivo vazio"); continue
    faltam = [c for c in cols if c not in linhas[0]]
    if faltam:
        erro(arq, f"faltam as colunas {faltam}"); continue
    numericas = [c for c in cols if c not in ("municipio", "zona", "indicador", "grupo", "referencia", "situacao_atual",
                                               "avaliacao", "avaliacao_texto", "fonte", "Ouro Preto", "Mariana", "Itabirito",
                                               "estrutura", "classe", "dano_potencial", "arquivo", "status", "detalhe", "verificado_em",
                                               "ator", "recomendacao", "cadeia", "capitulos", "aba", "aba_nome", "dimensao", "indicador", "leitura", "estacao", "curso_dagua", "bacia", "classe", "iqa", "ano_antes", "ano_agora", "antes", "agora",
                                               "camada", "tipo_referencia", "situacao", "tendencia", "tendencia_texto", "definicao", "formula", "unidade", "sentido",
                                               "frequencia", "serie", "justificativa_referencia", "regra_situacao", "incerteza", "sensibilidade", "justificativa_notas",
                                               "ano_inicio", "ano_fim", "n_anos", "inclinacao_sen_por_ano", "p_mann_kendall", "sentido_desejado", "curso", "ct", "data", "pergunta")]
    checar = numericas if nao_neg == "todas" else nao_neg
    for i, l in enumerate(linhas, start=2):
        for c in numericas:
            v = (l.get(c) or "").strip()
            if v == "":
                continue
            try:
                x = float(v)
            except ValueError:
                erro(arq, f"linha {i}, coluna {c}: '{v}' não é número (use ponto como separador decimal)"); continue
            if c in checar and x < 0:
                erro(arq, f"linha {i}, coluna {c}: valor negativo ({v})")
            if c == "ano" and not (1980 <= x <= 2100):
                erro(arq, f"linha {i}: ano fora do intervalo ({v})")
            if c.endswith("_pct") or c == "pct_pessoal_ocupado":
                if x > 100:
                    erro(arq, f"linha {i}, coluna {c}: porcentagem acima de 100 ({v})")
        if "municipio" in l and l["municipio"] not in MUN:
            erro(arq, f"linha {i}: município desconhecido '{l['municipio']}'")
    if arq == "indicadores.csv":
        for i, l in enumerate(linhas, start=2):
            if l["situacao"] not in SITUACOES:
                erro(arq, f"linha {i}: situação '{l['situacao']}' inválida; use uma de {sorted(SITUACOES)}")
            if l["tendencia"] not in TENDENCIAS:
                erro(arq, f"linha {i}: tendência '{l['tendencia']}' inválida; use uma de {sorted(TENDENCIAS)}")
            if l["camada"] not in CAMADAS:
                erro(arq, f"linha {i}: camada '{l['camada']}' inválida; use uma de {sorted(CAMADAS)}")
            notas = [int(float(l[c])) for c in ("nota_relevancia", "nota_solidez", "nota_fonte", "nota_serie", "nota_referencia")]
            if any(n not in (0, 1, 2) for n in notas) or sum(notas) != int(float(l["nota_total"])):
                erro(arq, f"linha {i}: notas inválidas ou total não confere")
            if l["grupo"] not in GRUPOS:
                erro(arq, f"linha {i}: grupo '{l['grupo']}' inválido; use Pressão, Estado ou Resposta")
        ids = [l["id"] for l in linhas]
        if len(ids) != len(set(ids)):
            erro(arq, "há ids repetidos")
    if "municipio" in linhas[0] and "ano" in linhas[0]:
        vistos = set()
        for i, l in enumerate(linhas, start=2):
            k = (l["municipio"], l["ano"]) + ((l["secao"],) if "secao" in l else ())
            if k in vistos:
                erro(arq, f"linha {i}: município e ano repetidos {k}")
            vistos.add(k)
    elif "ano" in linhas[0] and "substancia" not in linhas[0] and "estacao" not in linhas[0]:
        anos = [l["ano"] for l in linhas]
        if len(anos) != len(set(anos)):
            erro(arq, "há anos repetidos")

# relatos da população (aba Participe): estrutura e proteção de dados pessoais
import re
p = DADOS / "relatos.csv"
if not p.exists():
    erro("relatos.csv", "arquivo não encontrado")
else:
    with open(p, encoding="utf-8-sig", newline="") as f:
        rd = csv.DictReader(f); linhas = list(rd); campos = rd.fieldnames or []
    falt = [c for c in ["protocolo", "mes", "categoria", "distrito", "situacao", "resumo", "lat", "lon"] if c not in campos]
    if falt:
        erro("relatos.csv", f"faltam as colunas {falt}")
    proibidas = [c for c in campos if c.lower() in ("nome", "contato", "email", "telefone", "descricao", "lat_exata", "lon_exata", "foto1", "foto2")]
    if proibidas:
        erro("relatos.csv", f"colunas com dados pessoais não podem ser publicadas: {proibidas}")
    vistos = set()
    for i, l in enumerate(linhas, start=2):
        if l.get("protocolo") in vistos:
            erro("relatos.csv", f"linha {i}: protocolo repetido ({l.get('protocolo')})")
        vistos.add(l.get("protocolo"))
        if l.get("lat") or l.get("lon"):
            try:
                la, lo = float(l["lat"]), float(l["lon"])
                if not (-20.70 <= la <= -20.10 and -44.00 <= lo <= -43.35):
                    erro("relatos.csv", f"linha {i}: coordenada fora de Ouro Preto ({la}, {lo})")
            except ValueError:
                erro("relatos.csv", f"linha {i}: lat/lon não numéricos")
        texto = " ".join(l.get(c, "") for c in ("resumo", "encaminhamento"))
        if re.search(r"[\w.+-]+@[\w-]+\.[\w.]+|\(?\d{2}\)?\s?9?\d{4}-?\d{4}", texto):
            erro("relatos.csv", f"linha {i}: o resumo ou o encaminhamento parece conter e-mail ou telefone")

# notícias do território: só título, veículo, data e link
import json
from datetime import date
TEMAS_NOTICIAS = {"agua", "mineracao", "riscos", "vegetacao", "biodiversidade", "atrativos", "patrimonio", "urbanizacao", "energia", "ar", "economia", "populacao"}
try:
    vistos = set()
    noticias = json.loads((DADOS / "noticias.json").read_text(encoding="utf-8"))
    if date.fromisoformat(noticias["ultima_busca"]) < date.fromisoformat(noticias["atualizado"]):
        erro("noticias.json", "ultima_busca não pode ser anterior a atualizado")
    for i, item in enumerate(noticias["itens"], start=1):
        if item["tema"] not in TEMAS_NOTICIAS:
            erro("noticias.json", f"item {i}: tema desconhecido '{item['tema']}'")
        if not item["noticias"]:
            erro("noticias.json", f"item {i}: sem notícias")
        for n in item["noticias"]:
            if set(n) != {"titulo", "veiculo", "data", "url"} or not all(n.values()):
                erro("noticias.json", f"item {i}: cada notícia deve ter só titulo, veiculo, data e url, todos preenchidos"); continue
            date.fromisoformat(n["data"])
            if not n["url"].startswith("https://"):
                erro("noticias.json", f"item {i}: o link deve começar com https://")
            if n["url"] in vistos:
                erro("noticias.json", f"item {i}: link repetido ({n['url']})")
            vistos.add(n["url"])
except (OSError, ValueError, KeyError, TypeError) as e:
    erro("noticias.json", f"arquivo ausente ou malformado ({e})")

# faixa "No Instagram" do Início: link do Reels, capa guardada no painel e aba de destino
try:
    destaques = 0
    for i, item in enumerate(json.loads((DADOS / "instagram.json").read_text(encoding="utf-8"))["itens"], start=1):
        if set(item) != {"titulo", "url", "data", "capa", "destino", "destaque", "credito"}:
            erro("instagram.json", f"item {i}: campos esperados: titulo, url, data, capa, destino, destaque e credito"); continue
        date.fromisoformat(item["data"])
        if not item["url"].startswith("https://www.instagram.com/"):
            erro("instagram.json", f"item {i}: o link deve ser do Instagram")
        if not (DADOS.parent / item["capa"]).is_file():
            erro("instagram.json", f"item {i}: capa não encontrada ({item['capa']})")
        destaques += bool(item["destaque"])
    if destaques > 1:
        erro("instagram.json", "só um item pode ser o destaque")
except (OSError, ValueError, KeyError, TypeError) as e:
    erro("instagram.json", f"arquivo ausente ou malformado ({e})")

if erros:
    print("Problemas encontrados nos dados:\n")
    print("\n".join(" - " + e for e in erros))
    sys.exit(1)
print(f"Dados conferidos: {len(ESPERADO)} arquivos, nenhum problema encontrado.")
