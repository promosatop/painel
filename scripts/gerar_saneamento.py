"""Dados dos temas Saneamento, Saúde (dengue), População e Desigualdade que não entram na rotina semanal.

Uso:  python scripts/gerar_saneamento.py [agua] [censo] [dengue]     (sem argumento, faz os três)

agua    dados/agua_vigilancia.csv         Ministério da Saúde, Sisagua, vigilância da qualidade da água.
        O arquivo original traz nomes e endereços de moradores: só os totais por sistema e ano são gravados,
        e as fontes individuais (bicas, poços e nascentes) entram somadas, sem local.
censo   dados/censo_distritos.csv         IBGE, Censo 2022, agregados por distrito e por município.
        dados/saneamento_cor_renda.csv    esgoto por cor ou raça do responsável e por faixa de renda do setor.
dengue  dados/dengue.csv                  Ministério da Saúde, Sinan, casos prováveis por município de residência.
"""
import csv
import datetime
import io
import sys
import tempfile
import urllib.request
import zipfile
from collections import Counter, defaultdict
from pathlib import Path

DADOS = Path(__file__).resolve().parent.parent / "dados"
SAUDE = "https://s3.sa-east-1.amazonaws.com/ckan.saude.gov.br/"
IBGE = "https://ftp.ibge.gov.br/Censos/Censo_Demografico_2022/Agregados_por_Setores_Censitarios/"
# nome do sistema no Sisagua (muda de um ano para outro) -> nome no painel
SISTEMAS = {"ITACOLOMI": "Itacolomi (Sede)", "JARDIM BOTANICO": "Jardim Botânico (Sede)", "CACHOEIRA DO CAMPO": "Cachoeira do Campo",
            "AMARANTINA": "Amarantina", "ANTONIO PEREIRA": "Antônio Pereira", "ENGENHEIRO CORREA": "Engenheiro Correia",
            "LAVRAS NOVAS": "Lavras Novas", "MIGUEL BURNIER": "Miguel Burnier", "RODRIGO SILVA": "Rodrigo Silva",
            "SANTA RITA": "Santa Rita de Ouro Preto", "SALTO": "Santo Antônio do Salto", "SAO BARTOLOMEU": "São Bartolomeu",
            "BOCAINA": "Bocaina", "CHAPADA": "Chapada", "MOTA": "Mota", "SOARES": "Soares", "SIQUEIRA": "Serra do Siqueira"}
MUNICIPIOS = {"314610": "Ouro Preto", "314000": "Mariana", "313190": "Itabirito"}


def linhas(url):
    """Lê, linha a linha, o CSV (separado por ; ou ,) que está dentro de um zip na internet."""
    with tempfile.TemporaryFile() as tmp:
        with urllib.request.urlopen(url, timeout=600) as r:
            while bloco := r.read(1 << 20):
                tmp.write(bloco)
        with zipfile.ZipFile(tmp) as z:
            nome = next(n for n in z.namelist() if n.lower().endswith(".csv"))
            with z.open(nome) as f:
                txt = io.TextIOWrapper(f, encoding="latin-1", newline="")
                topo = txt.readline()
                sep = ";" if topo.count(";") > topo.count(",") else ","
                yield from csv.DictReader(txt, fieldnames=next(csv.reader([topo], delimiter=sep)), delimiter=sep)


def gravar(nome, campos, regs):
    with open(DADOS / nome, "w", encoding="utf-8", newline="") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(campos)
        w.writerows(regs)
    print(nome, len(regs), "linhas")


def agua():
    T = defaultdict(Counter)
    for ano in range(2023, datetime.date.today().year + 1):
        for r in linhas(f"{SAUDE}SISAGUA/vigilancia_parametros_basicos_{ano}_csv.zip"):
            if r["CO_MUNICIPIO_IBGE"] != "314610" or "CAPTA" in r["TP_PROCEDENCIA_COLETA"]:
                continue
            if r["TP_ABASTECIMENTO"] == "SAA":
                nome = r["NO_SOLUCAO_ABASTECIMENTO"]
                k = (ano, "rede", next(v for c, v in SISTEMAS.items() if c in nome))
            elif r["TP_ABASTECIMENTO"] == "SAI":
                k = (ano, "fonte individual", "")
            else:
                continue
            p, v = r["PARAMETRO"], r["RESULTADO"].strip()
            if p == "Escherichia coli" and v in ("PRESENTE", "AUSENTE"):
                T[k]["n"] += 1
                T[k]["ecoli"] += v == "PRESENTE"
            elif p.startswith(("Cloro residual livre", "Turbidez")) and v:
                q, x = ("cloro" if p[0] == "C" else "turb"), float(v.replace(".", "").replace(",", "."))
                T[k][q] += 1
                T[k][q + "_fora"] += x < 0.2 if q == "cloro" else x > 5
    cs = ("n", "ecoli", "cloro", "cloro_fora", "turb", "turb_fora")
    gravar("agua_vigilancia.csv", ["ano", "tipo", "sistema", "amostras_ecoli", "com_ecoli", "analises_cloro", "cloro_abaixo_0_2",
                                   "analises_turbidez", "turbidez_acima_5"], [[*k, *(T[k][c] for c in cs)] for k in sorted(T)])


def censo():
    def ler(nivel, arq, chave, ok):
        pasta, prefixo = {"d": ("Distrito", "distritos"), "m": ("Municipio", "municipios"), "s": ("Setor", "setores")}[nivel]
        return {r[chave(r)]: r for r in linhas(f"{IBGE}Agregados_por_{pasta}_csv/Agregados_por_{prefixo}_{arq}.zip") if ok(r[chave(r)])}

    def num(r, *vs):
        return sum(int(r[f"V{v:05d}"]) for v in vs)

    primeira = lambda r: next(iter(r))
    dom2, dem, par = "caracteristicas_domicilio2_BR_20250417", "demografia_BR", "parentesco_BR"
    A, B, C = ({**ler("d", a, primeira, lambda c: c.startswith("3146107") or c[:7] == "3146107"),
                **ler("m", a, primeira, lambda c: c == "3146107")} for a in (dom2, dem, par))
    regs = []
    for cod in sorted(A, key=lambda c: (len(c) == 7, c)):
        a, b, c = A[cod], B[cod], C[cod]
        nome = "Município" if len(cod) == 7 else "Sede" if cod.endswith("05") else a["NM_DIST"]
        regs.append([nome, num(a, *range(111, 119)), num(a, 111), num(a, 112, 113), num(a, 114),
                     num(a, 309, 310), num(a, 311), num(a, 312), num(a, 313, 314), num(a, 315, 316),
                     num(a, 397, 398), num(a, 399, 400), num(a, 401, 402),
                     num(b, 1006), num(b, 1031, 1032, 1033), num(b, 1040, 1041), num(b, 1041),
                     num(c, 1209), num(c, 1191), num(c, 1192, 1193), num(c, 1194), num(c, 1195)])
    gravar("censo_distritos.csv", ["distrito", "domicilios", "agua_rede", "agua_poco", "agua_nascente", "esgoto_rede", "esgoto_fossa_septica",
                                   "esgoto_fossa_rudimentar", "esgoto_vala_ou_rio", "esgoto_outro", "lixo_coletado", "lixo_queimado_enterrado",
                                   "lixo_jogado_outro", "pessoas", "ate_14", "mais_60", "mais_70", "mora_sozinho", "casal_sem_filhos",
                                   "casal_com_filhos", "um_adulto_com_filhos", "outra_composicao"], regs)
    m, regs = A["3146107"], []
    for i, cor in ((0, "branca"), (1, "preta"), (3, "parda")):
        v = [num(m, 341 + i + 5 * k) for k in range(8)]      # oito destinos do esgoto, na ordem do dicionário do IBGE
        regs.append(["cor", cor, sum(v), v[0] + v[1], v[4] + v[5]])
    S = ler("s", dom2, primeira, lambda c: c.startswith("3146107"))
    renda = []
    with open(DADOS / "desigualdade_setores.csv", encoding="utf-8-sig", newline="") as f:
        for r in csv.DictReader(f):
            s = S.get(r["setor"])
            if s and r["renda_mediana_resp"]:
                q = [0 if s[f"V{v:05d}"] in ("X", "") else int(s[f"V{v:05d}"]) for v in range(309, 317)]   # X: sigilo, menos de 3 casas
                renda.append((float(r["renda_mediana_resp"]), sum(q), q[0] + q[1], q[4] + q[5]))
    renda.sort()
    total, soma, faixas = sum(r[1] for r in renda), 0, defaultdict(Counter)
    for _, n, rede, rio in renda:
        f = min(int((soma + n / 2) / total * 5), 4) + 1
        soma += n
        faixas[f].update(n=n, rede=rede, rio=rio)
    regs += [["renda", f, c["n"], c["rede"], c["rio"]] for f, c in sorted(faixas.items())]
    gravar("saneamento_cor_renda.csv", ["recorte", "grupo", "domicilios", "esgoto_rede", "esgoto_vala_ou_rio"], regs)


def dengue():
    pop = {}
    with open(DADOS / "saude.csv", encoding="utf-8-sig", newline="") as f:
        for r in csv.DictReader(f):
            if r["indicador"] == "internacoes_drsai" and r["populacao"]:
                pop[int(r["ano"]), r["local"]] = r["populacao"]
    regs = []
    for ano in range(2014, datetime.date.today().year + 1):
        n = Counter()
        for r in linhas(f"{SAUDE}SINAN/Dengue/csv/DENGBR{ano % 100}.csv.zip"):
            m = (r["ID_MN_RESI"] or "")[:6]
            if m.startswith("31") and r["CLASSI_FIN"] != "5":      # 5 = descartado
                n["Minas Gerais"] += 1
                if m in MUNICIPIOS:
                    n[MUNICIPIOS[m]] += 1
        parcial = "parcial" if ano == datetime.date.today().year else ""
        regs += [[ano, l, n[l], pop.get((ano, l), ""), parcial] for l in ("Ouro Preto", "Mariana", "Itabirito", "Minas Gerais")]
    gravar("dengue.csv", ["ano", "local", "casos_provaveis", "populacao", "situacao"], regs)


if __name__ == "__main__":
    for nome in sys.argv[1:] or ("agua", "censo", "dengue"):
        {"agua": agua, "censo": censo, "dengue": dengue}[nome]()
