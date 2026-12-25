#!/usr/bin/env python3
"""Medidas da estação automática de Ouro Branco (Inmet, WMO 86823) para o tema Clima.

Uso:  python scripts/gerar_clima.py [pasta com os CSV já baixados]
Gera: dados/clima_ouro_branco_hora.csv  média de temperatura e umidade relativa por mês e hora (hora de Brasília)
      dados/clima_ouro_branco_mes.csv   média das mínimas, das máximas e da diferença no mesmo dia, por mês
Fonte: NOAA, Global Hourly (ISD), que republica os dados do Inmet. A umidade é calculada da temperatura e do ponto de orvalho (Magnus).
Só entram dias com 22 horas ou mais de medição. A estação NÃO é da Sede de Ouro Preto: fica a cerca de 30 km, a 1.062 m de altitude.
"""
import csv, datetime as dt, io, math, os, sys, urllib.request
from collections import defaultdict

DADOS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "dados")
URL = "https://noaa-global-hourly-pds.s3.amazonaws.com/{}/86823099999.csv"
ANOS = range(2016, 2026)
BOM = "1459"   # códigos de qualidade aceitos


def linhas(ano):
    if len(sys.argv) > 1:
        return csv.DictReader(open(os.path.join(sys.argv[1], f"{ano}.csv"), encoding="utf-8"))
    return csv.DictReader(io.StringIO(urllib.request.urlopen(URL.format(ano), timeout=120).read().decode("utf-8")))


def valor(txt):
    v, q = txt.split(",")
    return None if v == "+9999" or q not in BOM else int(v) / 10


dias = defaultdict(dict)
for ano in ANOS:
    for r in linhas(ano):
        t, o = valor(r["TMP"]), valor(r["DEW"])
        if t is None or not -5 <= t <= 42:
            continue
        h = dt.datetime.fromisoformat(r["DATE"]) - dt.timedelta(hours=3)
        ur = None if o is None or o > t + .2 else min(100, 100 * math.exp(17.625 * o / (243.04 + o) - 17.625 * t / (243.04 + t)))
        dias[h.date()][h.hour] = (t, ur)
dias = {d: h for d, h in dias.items() if len(h) >= 22}
hora, mes = defaultdict(list), defaultdict(list)
for d, hs in dias.items():
    ts = [t for t, _ in hs.values()]
    mes[d.month].append((min(ts), max(ts), max(ts) - min(ts)))
    for h, x in hs.items():
        hora[d.month, h].append(x)
med = lambda v: sum(v) / len(v)
with open(os.path.join(DADOS, "clima_ouro_branco_hora.csv"), "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f, lineterminator="\n")
    w.writerow(["mes", "hora", "temperatura_c", "umidade_relativa_pct", "medicoes"])
    for (m, h), v in sorted(hora.items()):
        w.writerow([m, h, f"{med([t for t, _ in v]):.2f}", f"{med([u for _, u in v if u is not None]):.1f}", len(v)])
with open(os.path.join(DADOS, "clima_ouro_branco_mes.csv"), "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f, lineterminator="\n")
    w.writerow(["mes", "dias", "minima_media_c", "maxima_media_c", "diferenca_media_c"])
    for m, v in sorted(mes.items()):
        w.writerow([m, len(v)] + [f"{med([x[i] for x in v]):.1f}" for i in range(3)])
print(len(dias), "dias válidos, de", min(dias), "a", max(dias))
