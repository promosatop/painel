#!/usr/bin/env python3
"""Clima passado (estimado) e projeções para a Sede de Ouro Preto, na parte "Mudanças climáticas" do tema Clima.

Uso:  pip install numpy pandas xarray zarr gcsfs s3fs cftime scipy omfiles openpyxl
      python scripts/gerar_clima_mudancas.py            (de 3 a 6 minutos; baixa só o ponto da Sede)
Gera: dados/clima_op_ano.csv         temperatura de cada ano, estimada pela reanálise ERA5-Land
      dados/clima_op_extremos.csv    dias mais quentes e mais frios, em duas reanálises (ERA5-Land e ERA5)
      dados/clima_op_projecoes.csv   mudança projetada por cenário e período: mediana e faixa de 10% a 90% dos modelos

Fontes
- ERA5-Land (1950 em diante) e ERA5 (1940 em diante), Copernicus/ECMWF, na cópia pública da Open-Meteo (s3://openmeteo, CC BY 4.0).
- CMIP6, valores mensais, na cópia pública da Pangeo no Google Cloud (gs://cmip6).
- Resposta de cada modelo ao CO2 (TCR): Hausfather et al. (2022), doi 10.5281/zenodo.6476375.

Método
- Só entram modelos com TCR na faixa provável do IPCC (1,4 a 2,2 °C), para não deixar os "quentes demais" puxarem o resultado.
- Mudança = média do período futuro menos a média de 1995 a 2014 do MESMO modelo. Uma simulação por modelo.
- Dia quente = máxima igual ou acima do limite que só 5% dos dias de 1995 a 2014 passavam (ERA5-Land).
- Dias quentes no futuro = dias de 1995 a 2014 somados à mudança mensal de cada modelo. Não capta mudança na variação de um dia para outro.
São estimativas para um quadrado de cerca de 9 km (ERA5-Land) a 28 km (ERA5), NÃO medições na Sede.
"""
import io, os, urllib.request, warnings
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor
import fsspec, numpy as np, openpyxl, pandas as pd, xarray as xr
from omfiles import OmFileReader

warnings.filterwarnings("ignore")
DADOS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "dados")
LAT, LON = -20.386, -43.504          # Praça Tiradentes, aproximado
BASE = (1995, 2014)
PERIODOS = [(2021, 2040), (2041, 2060), (2081, 2100)]
CENARIOS = ["ssp126", "ssp245", "ssp370", "ssp585"]
VARS = ["tasmax", "tasmin", "tas", "pr"]
TCR = "https://zenodo.org/api/records/6476375/files/Hausfather%20et%20al%20Nature%202022%20supporting%20data.xlsx/content"
CATALOGO = "https://storage.googleapis.com/cmip6/pangeo-cmip6.csv"


def reanalise(conjunto, passo):
    """Série diária (hora de Brasília) de máxima, mínima e média, só com dias completos."""
    fs = fsspec.filesystem("s3", anon=True)
    i, j = round((LAT + 90) / passo), round((LON + 180) / passo)
    pasta = f"openmeteo/data/{conjunto}/temperature_2m/"

    def ler(arq):
        x = np.array(OmFileReader.from_fsspec(fs, arq)[i:i + 1, j:j + 1, :]).ravel()
        nome = os.path.basename(arq)
        ini = pd.Timestamp(nome[5:9] + "-01-01") if nome.startswith("year") else pd.Timestamp(int(nome[6:-3]) * 504 * 3600, unit="s")
        return pd.Series(x, pd.date_range(ini, periods=len(x), freq="h"))

    with ThreadPoolExecutor(8) as p:
        s = pd.concat(list(p.map(ler, fs.ls(pasta)))).dropna()
    s = s[~s.index.duplicated(keep="last")].sort_index()
    s.index -= pd.Timedelta(hours=3)
    d = s.groupby(s.index.normalize()).agg(["max", "min", "mean", "size"])
    return d[d["size"] == 24]


def modelos():
    """Lista (modelo, cenário, variável, endereço): um membro por modelo, só TCR provável."""
    w = openpyxl.load_workbook(io.BytesIO(urllib.request.urlopen(TCR, timeout=60).read()), read_only=True, data_only=True)["ECSTCR"]
    ok = {r[0] for r in w.iter_rows(min_row=3, values_only=True) if r[4] == "Y"}
    c = pd.read_csv(CATALOGO)
    c = c[(c.table_id == "Amon") & c.variable_id.isin(VARS) & c.experiment_id.isin(["historical"] + CENARIOS) & c.source_id.isin(ok)]
    lista = []
    for m, g in c.groupby("source_id"):
        membros = [(h.groupby(["experiment_id", "variable_id"]).ngroups, mem.startswith("r1i1p1"), -int(mem[1:mem.index("i")]), mem)
                   for mem, h in g.groupby("member_id")]
        n, _, _, mem = max(membros)
        if n < 16:
            continue
        h = g[g.member_id == mem].sort_values("version").drop_duplicates(["experiment_id", "variable_id"], keep="last")
        lista += [(m, r.experiment_id, r.variable_id, r.zstore) for r in h.itertuples()]
    return lista


def ponto(item):
    m, e, v, url = item
    ds = xr.open_zarr(fsspec.get_mapper(url, token="anon"), consolidated=True, decode_times=xr.coders.CFDatetimeCoder(use_cftime=True))
    x = ds[v].squeeze(drop=True).interp(lat=LAT, lon=360 + LON).load()
    return [(m, e, v, t.year, t.month, float(y)) for t, y in zip(x.time.values, x.values) if BASE[0] <= t.year <= 2100]


def principal():
    land, era5 = reanalise("copernicus_era5_land", .1), reanalise("copernicus_era5", .25)
    limite = land.loc[str(BASE[0]):str(BASE[1]), "max"].quantile(.95)

    a = land.groupby(land.index.year).agg(media_c=("mean", "mean"), maxima_media_c=("max", "mean"), minima_media_c=("min", "mean"),
                                          maior_maxima_c=("max", "max"), menor_minima_c=("min", "min"),
                                          dias_quentes=("max", lambda v: (v >= limite).sum()), dias=("max", "size"))
    a.round(2).rename_axis("ano").to_csv(os.path.join(DADOS, "clima_op_ano.csv"), lineterminator="\n")

    linhas = []
    for nome, d in (("ERA5-Land", land), ("ERA5", era5)):
        for tipo, s in (("maxima", d["max"].nlargest(5)), ("minima", d["min"].nsmallest(5))):
            linhas += [(nome, tipo, k + 1, i.date(), round(float(v), 1)) for k, (i, v) in enumerate(s.items())]
    pd.DataFrame(linhas, columns=["fonte", "tipo", "posicao", "data", "temperatura_c"]).to_csv(
        os.path.join(DADOS, "clima_op_extremos.csv"), index=False, lineterminator="\n")

    with ProcessPoolExecutor(12) as p:
        c = pd.DataFrame([r for L in p.map(ponto, modelos(), chunksize=4) for r in L], columns=["m", "e", "v", "ano", "mes", "x"])
    base = c[(c.e == "historical") & c.ano.between(*BASE)].groupby(["v", "m", "mes"]).x.mean()
    dia = land.loc[str(BASE[0]):str(BASE[1]), "max"]
    saida = []

    def grava(e, per, ind, un, s):
        s = pd.Series(s).dropna()
        saida.append((e, f"{per[0]}-{per[1]}", ind, un, *(round(float(s.quantile(q)), 2) for q in (.1, .5, .9)), int((s > 0).sum()), len(s)))

    for e in CENARIOS:
        for per in PERIODOS:
            f = c[(c.e == e) & c.ano.between(*per)].groupby(["v", "m", "mes"]).x.mean()
            for v in ("tasmax", "tasmin", "tas"):
                grava(e, per, {"tasmax": "maxima", "tasmin": "minima", "tas": "media"}[v], "°C", (f[v] - base[v]).groupby("m").mean())
            for ind, meses in (("chuva_ano", range(1, 13)), ("chuva_set_out", (9, 10)), ("chuva_nov_mar", (11, 12, 1, 2, 3))):
                k = lambda s: s[s.index.get_level_values("mes").isin(meses)].groupby("m").mean()
                grava(e, per, ind, "%", (k(f["pr"]) / k(base["pr"]) - 1) * 100)
            d = (f["tasmax"] - base["tasmax"]).unstack().dropna()
            grava(e, per, "dias_quentes", "dias por ano",
                  [((dia + dia.index.month.map(d.loc[m]).values) >= limite).sum() / 20 for m in d.index])
    pd.DataFrame(saida, columns=["cenario", "periodo", "indicador", "unidade", "p10", "mediana", "p90", "modelos_com_aumento", "modelos"]).to_csv(
        os.path.join(DADOS, "clima_op_projecoes.csv"), index=False, lineterminator="\n")
    print("limite do dia quente:", round(float(limite), 1), "| dados até", land.index[-1].date(), "| modelos:", ", ".join(sorted(c.m.unique())))


if __name__ == "__main__":
    principal()
