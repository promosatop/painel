import json, geopandas as gpd
from shapely.ops import unary_union
from shapely.geometry import shape
d=json.load(open('/home/user/painel/dados/bairros_sede.json'))
polys=[]
for b in d['bairros']:
    g=b['geo']; 
    try: polys.append(shape({'type':'Polygon','coordinates':g}))
    except Exception: polys.append(shape({'type':'MultiPolygon','coordinates':g}))
S=gpd.GeoSeries([unary_union(polys).buffer(0)],crs=4326).to_crs(32723)
S.to_file('/tmp/cor/sede.gpkg'); print('sede km2',S.area.iloc[0]/1e6, S.total_bounds)
A=S.buffer(1500).iloc[0]
for f,col in [('pmop_ide_sgri_op_rios_pmrr_2024_lin','NOME_RIO'),('pmop_import_ide_hidr_rios_zap_ufv_2024','noriocomp'),('pmop_ide_hidr_op_rios_principais_2022_lin','noriocomp'),('pmop_ide_hidr_op_rios_simples_fbds_2023_lin','nome_princ'),('pmop_ide_hidr_op_ottotrechos_do_ana_2024_lin','noriocomp')]:
    g=gpd.read_file(f'/tmp/cor/{f}.json')
    if g.crs is None or g.crs.to_epsg()!=32723: g=g.set_crs(32723,allow_override=True)
    g=g[g.intersects(A)]
    if col not in g: print(f,'cols',list(g.columns)); continue
    g['km']=g.length/1000
    print('\n==',f,len(g), 'km tot %.1f'%g.km.sum(), 'km nomeado %.1f'%g[g[col].notna()].km.sum())
    print(g.groupby(col).km.sum().round(2).to_string())
