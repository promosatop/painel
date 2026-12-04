"""Tendência dos indicadores do PromoSAT-OP (protocolo de indicadores, v1.0).

Para cada indicador com série anual, aplica o teste de Mann-Kendall (bicaudal)
e a inclinação de Sen aos últimos 10 valores disponíveis (mínimo de 6).
Com p < 0,10, a tendência é "melhorando" ou "piorando" conforme o sentido
desejado do indicador; caso contrário, "estavel". Sem série suficiente:
"sem_serie".

Escreve dados/tendencias_indicadores.csv e atualiza as colunas tendencia e
tendencia_texto de dados/indicadores.csv. Roda toda semana, depois da
atualização dos dados (scripts/atualizar_dados.py).
"""
import csv
import math
import pathlib

D = pathlib.Path(__file__).resolve().parent.parent / "dados"
JANELA, MINIMO, ALFA = 10, 6, 0.10


def ler(nome):
    with open(D / nome, encoding="utf-8") as f:
        return list(csv.DictReader(f))


def num(v):
    try:
        return float(str(v).replace(",", "."))
    except (TypeError, ValueError):
        return None


def mann_kendall(y):
    n = len(y)
    s = sum((y[j] > y[i]) - (y[j] < y[i]) for i in range(n) for j in range(i + 1, n))
    # correção para empates
    grupos = {}
    for v in y:
        grupos[v] = grupos.get(v, 0) + 1
    var = (n * (n - 1) * (2 * n + 5) - sum(t * (t - 1) * (2 * t + 5) for t in grupos.values())) / 18
    if s == 0 or var <= 0:
        return 0.0, 1.0
    z = (s - (1 if s > 0 else -1)) / math.sqrt(var)
    return z, math.erfc(abs(z) / math.sqrt(2))


def sen(x, y):
    d = sorted((y[j] - y[i]) / (x[j] - x[i]) for i in range(len(y)) for j in range(i + 1, len(y)) if x[j] != x[i])
    m = len(d)
    return (d[m // 2] if m % 2 else (d[m // 2 - 1] + d[m // 2]) / 2) if m else 0.0


def serie_coluna(nome, col, filtro=None):
    out = []
    for r in ler(nome):
        if filtro and any(r.get(k) != v for k, v in filtro.items()):
            continue
        a, v = num(r.get("ano")), num(r.get(col))
        if a is not None and v is not None:
            out.append((int(a), v))
    return sorted(out)


def serie_iqa():
    por_ano = {}
    for r in ler("qualidade_agua_iqa.csv"):
        a = int(r["ano"])
        por_ano.setdefault(a, []).append(r["classe"].strip().lower() in ("bom", "excelente"))
    return sorted((a, 100 * sum(v) / len(v)) for a, v in por_ano.items() if len(v) >= 4)


def serie_ct():
    por_ano = {}
    for r in ler("contaminacao_toxicos_igam.csv"):
        por_ano.setdefault(int(r["ano"]), []).append(r["ct"].strip().lower() in ("alta", "media", "média"))
    return sorted((a, 100 * sum(v) / len(v)) for a, v in por_ano.items() if len(v) >= 4)


def serie_dependencia_cfem():
    out = []
    for r in ler("financas_publicas.csv"):
        if r["municipio"] != "Ouro Preto":
            continue
        rc, fu, cf = num(r["receita_corrente"]), num(r["deducao_fundeb"]) or 0, num(r["cfem"])
        if rc and cf is not None:
            out.append((int(r["ano"]), 100 * cf / (rc - fu)))
    return sorted(out)


def serie_financas(kind):
    ipca = {int(r["ano"]): float(r["indice_dezembro"]) for r in ler("ipca_dezembro.csv")}
    ref = ipca[max(ipca)]
    out = []
    for r in ler("financas_publicas.csv"):
        if r["municipio"] != "Ouro Preto":
            continue
        a = int(r["ano"])
        if kind == "poupanca":
            rc, fu, dc = num(r["receita_corrente"]), num(r["deducao_fundeb"]), num(r["desp_corrente"])
            if None in (rc, fu, dc):
                continue
            out.append((a, 100 * (rc - fu - dc) / (rc - fu)))
        else:
            iv, pop = num(r["investimentos"]), num(r["populacao"])
            if None in (iv, pop) or a not in ipca:
                continue
            out.append((a, iv / pop * ref / ipca[a]))
    return sorted(out)


# id: (função da série, sentido desejado (+1 = subir é melhor), unidade, casas decimais)
SERIES = {
    "1": (lambda: serie_coluna("fluxos_vegetacao_ouro_preto.csv", "desmatamento_bruto_ha"), -1, "ha", 0),
    "2": (lambda: serie_coluna("area_queimada.csv", "area_queimada_ha", {"municipio": "Ouro Preto"}), -1, "ha", 0),
    "3": (lambda: serie_coluna("uso_solo_ouro_preto.csv", "vegetacao_nativa_ha"), +1, "ha", 0),
    "4": (lambda: serie_coluna("uso_solo_ouro_preto.csv", "campos_ha"), +1, "ha", 0),
    "6": (lambda: serie_coluna("mineracao_fiscalizacoes.csv", "fiscalizacoes"), +1, "ações", 1),
    "7": (lambda: serie_coluna("uso_solo_ouro_preto.csv", "mineracao_ha"), -1, "ha", 0),
    "16": (serie_iqa, +1, "pontos percentuais na fração de estações com IQA bom", 1),
    "19": (lambda: serie_coluna("emprego_industria_extrativa.csv", "pct_pessoal_ocupado", {"municipio": "Ouro Preto"}), -1, "ponto percentual", 2),
    "23": (lambda: serie_financas("poupanca"), +1, "ponto percentual", 1),
    "24": (lambda: serie_financas("investimento"), +1, "R$ por habitante", 0),
    "29": (lambda: serie_coluna("paisagem_mapbiomas_ouro_preto.csv", "conv_campos_pers_ha"), -1, "ha", 0),
    "30": (lambda: serie_coluna("paisagem_mapbiomas_ouro_preto.csv", "nucleo_pct"), +1, "ponto percentual", 2),
    "32": (lambda: serie_coluna("paisagem_mapbiomas_ouro_preto.csv", "mineracao_sobre_nativa_pers_ha"), -1, "ha", 0),
    "34": (lambda: serie_coluna("paisagem_mapbiomas_ouro_preto.csv", "minerada_revegetada_pct"), +1, "ponto percentual", 2),
    "35": (lambda: serie_coluna("paisagem_mapbiomas_ouro_preto.csv", "nova_urbana_decliv20_ha"), -1, "ha", 1),
    "37": (serie_ct, -1, "pontos percentuais na fração de estações com contaminação média ou alta", 1),
    "38": (serie_dependencia_cfem, -1, "ponto percentual", 2),
    "25": (lambda: serie_coluna("financas_municipais.csv", "gasto_gestao_ambiental_rs_hab", {"municipio": "Ouro Preto"}), +1, "R$ por habitante", 1),
}


def fmt(v, casas):
    s = f"{abs(v):,.{casas}f}".replace(",", "X").replace(".", ",").replace("X", ".")
    return ("+" if v > 0 else "−" if v < 0 else "") + s


def avaliar():
    det = {}
    for iid, (fn, sentido, un, casas) in SERIES.items():
        try:
            s = fn()
        except (OSError, KeyError, ValueError):
            s = []
        s = s[-JANELA:]
        if len(s) < MINIMO:
            det[iid] = dict(tendencia="sem_serie", texto="Série curta demais para testar tendência")
            continue
        x, y = [a for a, _ in s], [v for _, v in s]
        z, p = mann_kendall(y)
        b = sen(x, y)
        if p < ALFA and b * sentido > 0:
            t = "melhorando"
        elif p < ALFA and b * sentido < 0:
            t = "piorando"
        else:
            t = "estavel"
        rot = {"melhorando": "Melhorando", "piorando": "Piorando", "estavel": "Sem tendência clara"}[t]
        pv = "< 0,01" if p < 0.005 else "= " + f"{p:.2f}".replace(".", ",")
        texto = f"{rot}: {fmt(b, casas)} {un} por ano em {x[0]}–{x[-1]} (Mann-Kendall, p {pv})"
        det[iid] = dict(tendencia=t, texto=texto, inicio=x[0], fim=x[-1], n=len(s), sen=round(b, 4), p=round(p, 4), sentido=sentido)
    return det


def main():
    det = avaliar()
    with open(D / "tendencias_indicadores.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["id", "tendencia", "ano_inicio", "ano_fim", "n_anos", "inclinacao_sen_por_ano", "p_mann_kendall", "sentido_desejado"])
        for iid in sorted(det, key=int):
            d = det[iid]
            w.writerow([iid, d["tendencia"], d.get("inicio", ""), d.get("fim", ""), d.get("n", ""), d.get("sen", ""), d.get("p", ""), d.get("sentido", "")])
    rows = ler("indicadores.csv")
    campos = list(rows[0].keys())
    for r in rows:
        if r["id"] in det:
            r["tendencia"], r["tendencia_texto"] = det[r["id"]]["tendencia"], det[r["id"]]["texto"]
        elif not r.get("tendencia"):
            r["tendencia"], r["tendencia_texto"] = "sem_serie", "Sem série anual no painel"
    with open(D / "indicadores.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=campos)
        w.writeheader()
        w.writerows(rows)
    return det


if __name__ == "__main__":
    for k, v in main().items():
        print(k, v["tendencia"], v["texto"])
