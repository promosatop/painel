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
    "indicadores.csv": (["id", "indicador", "grupo", "referencia", "situacao_atual", "avaliacao", "avaliacao_texto", "fonte"], []),
    "comparacao_regional.csv": (["indicador", "Ouro Preto", "Mariana", "Itabirito"], []),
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
                                               "avaliacao", "avaliacao_texto", "fonte", "Ouro Preto", "Mariana", "Itabirito")]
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
    elif "ano" in linhas[0]:
        anos = [l["ano"] for l in linhas]
        if len(anos) != len(set(anos)):
            erro(arq, "há anos repetidos")

if erros:
    print("Problemas encontrados nos dados:\n")
    print("\n".join(" - " + e for e in erros))
    sys.exit(1)
print(f"Dados conferidos: {len(ESPERADO)} arquivos, nenhum problema encontrado.")
