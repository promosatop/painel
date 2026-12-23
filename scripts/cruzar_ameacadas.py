"""Cruza a flora e a fauna de Ouro Preto com as listas nacionais de espécies ameaçadas do MMA.

Uso:  python scripts/cruzar_ameacadas.py flora.csv fauna.csv peixes.csv
Arquivos em https://dados.mma.gov.br/dataset/especies-ameacadas (listas de 2026: Portarias GM/MMA nº 1.783 e nº 1.704).
O cruzamento é feito pelo nome científico. Espécie que mudou de nome entre uma lista e outra pode não ser achada:
ao trocar de edição, conferir à mão as que saíram e registrar as equivalências em GRAFIAS.
"""
import csv
import re
import sys
import unicodedata
from pathlib import Path

DADOS = Path(__file__).resolve().parent.parent / "dados"
COL = "categoria_mma2026"
ORDEM = {"CR": 0, "EN": 1, "VU": 2}
GRAFIAS = {"stevia riedelli": "stevia riedelii"}  # nome no levantamento -> nome na lista nacional


def norm(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()
    s = re.sub(r"\s+", " ", s).strip()
    return GRAFIAS.get(s, s)


def lista(caminho, col_nome, col_cat):
    with open(caminho, encoding="latin1", newline="") as f:
        linhas = list(csv.reader(f, delimiter=";"))[1:]
    return {norm(r[col_nome]): r[col_cat].strip()[:2] for r in linhas if len(r) > col_cat and r[col_nome].strip()}


def ler(nome):
    with open(DADOS / nome, encoding="utf-8-sig", newline="") as f:
        r = csv.DictReader(f)
        return list(r), list(r.fieldnames)


def gravar(nome, campos, linhas):
    with open(DADOS / nome, "w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, campos, lineterminator="\n", extrasaction="ignore")
        w.writeheader()
        w.writerows(linhas)


def marcar(nome, cats, depois_de):
    linhas, campos = ler(nome)
    if COL not in campos:
        campos.insert(campos.index(depois_de) + 1, COL)
    for r in linhas:
        r[COL] = cats.get(norm(r["especie"]), "")
    gravar(nome, campos, linhas)
    return linhas


def main(flora, fauna, peixes):
    cf = lista(flora, 3, 4)
    L = marcar("flora_levantamento_lista.csv", cf, "categoria_mma2022")
    marcar("flora_levantamento_endemicas_op.csv", cf, "categoria_mma2022")
    am = sorted((r for r in L if r[COL]), key=lambda r: (ORDEM[r[COL]], r["especie"]))
    gravar("flora_levantamento_ameacadas.csv",
           ["familia", "especie", "autor", "categoria_mma2022", COL, "endemica_ouro_preto"], am)
    F = marcar("pmma_fauna.csv", {**lista(fauna, 6, 7), **lista(peixes, 6, 7)}, "categoria_iucn")
    print(f"Flora: {len(am)} ameaçadas;", {c: sum(r[COL] == c for r in am) for c in ORDEM})
    print("Saíram:", [r["especie"] for r in L if r["categoria_mma2022"] and not r[COL]])
    print("Entraram:", sum(1 for r in am if not r["categoria_mma2022"]))
    print("Fauna:", [(r["nome_popular"] or r["especie"], r[COL]) for r in F if r[COL]])


if __name__ == "__main__":
    main(*sys.argv[1:4])
