"""Confere os arquivos da pasta dados/ antes de o painel ser publicado.

Uso:  python scripts/validar_dados.py
Sai com código 1 (e lista os problemas) se algo estiver errado.
"""
import csv, sys
from pathlib import Path

DADOS = Path(__file__).resolve().parent.parent / "dados"
MUN = {"Ouro Preto", "Mariana", "Itabirito"}
AVALIACOES = {"afastando", "distante", "proximo", "na_referencia", "sem_dados"}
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
    "expansao_urbana_zonas_2011_2022_2025.csv": (["zona", "urbanizada_2022_ha", "urbanizada_2025_ha", "ganho_bruto_ha", "perda_bruta_ha"],
                                                 ["urbanizada_2022_ha", "urbanizada_2025_ha", "ganho_bruto_ha", "perda_bruta_ha"]),
    "indicadores.csv": (["id", "cadeia", "indicador", "grupo", "referencia", "situacao_atual", "avaliacao", "avaliacao_texto", "fonte"], []),
    "comparacao_regional.csv": (["indicador", "Ouro Preto", "Mariana", "Itabirito"], []),
    "mineracao_cfem_substancia.csv": (["ano", "titulos", "cfem_rs"], "todas"),
    "mineracao_processos_anm_fase.csv": (["processos", "area_ha", "pct_municipio"], "todas"),
    "mineracao_processos_anm_substancia.csv": (["processos"], "todas"),
    "mineracao_barragens.csv": (["estrutura", "classe", "dano_potencial"], []),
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
                                               "ator", "recomendacao", "cadeia", "capitulos", "aba", "aba_nome", "dimensao", "indicador", "leitura", "estacao", "curso_dagua", "bacia", "classe", "iqa", "ano_antes", "ano_agora", "antes", "agora")]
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
            if l["avaliacao"] not in AVALIACOES:
                erro(arq, f"linha {i}: avaliação '{l['avaliacao']}' inválida; use uma de {sorted(AVALIACOES)}")
            if l["grupo"] not in GRUPOS:
                erro(arq, f"linha {i}: grupo '{l['grupo']}' inválido; use Pressão, Estado ou Resposta")
        ids = [l["id"] for l in linhas]
        if len(ids) != len(set(ids)):
            erro(arq, "há ids repetidos")
    if "municipio" in linhas[0] and "ano" in linhas[0]:
        vistos = set()
        for i, l in enumerate(linhas, start=2):
            k = (l["municipio"], l["ano"])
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

if erros:
    print("Problemas encontrados nos dados:\n")
    print("\n".join(" - " + e for e in erros))
    sys.exit(1)
print(f"Dados conferidos: {len(ESPERADO)} arquivos, nenhum problema encontrado.")
