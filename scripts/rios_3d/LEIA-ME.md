# Rios e córregos do 3D: como `assets/maquete3d/rios.json` foi gerado (21/12/2026)

Substitui a camada raster `o_rios.png` (hidrografia ottocodificada do IGAM), que ficava em média a 60 m (e muitas vezes a mais de 100 m) dos fundos de vale do relevo e da imagem de satélite.

Precisa de rasterio, pysheds, scipy e geopandas. Os caminhos apontam para /tmp/rio.

1. Recorte do GEM-15 (Google, CC BY 4.0), banda `dtm` de 15 m, na área da maquete (x 606000–676800, y 7714500–7774200, EPSG:32723), lido do bucket público `storage.googleapis.com/climate-and-sustainability/gem-15/m30_m50/wm44sm21/dtm/zall/mosaic.tif` (mesmo código de `scripts/corregos_sede/c0_baixar_gem15.py`, com essa caixa), gravado em `/tmp/rio/dtm.tif`.
2. `r1_drenagem.py`: preenche falhas (0,9%, cavas de mineração) pelo vizinho mais próximo, preenche depressões, direção de fluxo D8 e acumulação; repete o preenchimento até 4 vezes para reduzir poços que sobram.
3. `r2_rede.py 0.25`: rede com 0,25 km² ou mais de área drenada, em trechos de confluência a confluência, suavizados (Chaikin, 2 passadas) e simplificados (6 m), com o trecho de jusante de cada um. Poços que ainda interrompem a rede (cavas, represas) são ligados ao trecho mais próximo e mais baixo, até 600 m, que não seja afluente do próprio poço; assim nenhuma saída fica no meio da área.
4. `r3_json.py 0.25 assets/maquete3d/rios.json`: metros inteiros relativos a (x0, y1), em diferenças; 4 classes pela área drenada no fim do trecho (<2, 2–20, 20–200, ≥200 km²); `d` = trecho de jusante (usado em "Para onde vai a água?"); `n` = nome por trecho, quando uma fonte oficial (IGAM rios principais > ANA ottotrechos > IGAM enquadramento, cópias da IDE-OP em /tmp/cor) passa a até 60 m em pelo menos metade do trecho.

5. Ajuste de posição (25/12/2026), sem mudar a rede, a ordem dos trechos nem os nomes. O traçado D8 corta curvas em linha reta. Os rios desenhados por voluntários do OpenStreetMap sobre imagens de satélite são mais fiéis onde existem.
   - `r4_osm.py`: baixa os cursos d'água do OSM pelo tema `base/water` da Overture Maps (GeoParquet público na AWS), só na área da maquete.
   - `r5_ajuste.py`: junta os trechos em rios inteiros, da foz para a cabeceira; onde o OSM acompanha o rio (até 50 m, mesma direção, pelo menos 150 m e vértices a menos de 65 m, ou 90 m nos rios maiores), usa a linha do OSM; no resto, suaviza o D8 e absorve o desvio em até 100 m. Afluentes e confluências acompanham.
   - `r6_grava.py`: grava `rios.json` e aplica o mesmo deslocamento a `dados/corregos_sede.json`.
   - Conferência com uma base independente (FBDS, imagens de 5 m): nos rios com mais de 20 km² drenados, a distância mediana caiu de 12,6 m para 7,9 m, e a parte a mais de 20 m, de 31% para 18%. Nos córregos pequenos quase não muda: poucos estão no OSM, e a mata esconde o leito. Um ajuste automático pela imagem CBERS-4A de 2 m foi testado e quase não melhorou (menos de 1 m), por isso não foi usado.

Conferência (Sede mais 300 m): distância mediana até o traçado pelo relevo de 57 m (IGAM rios principais), 66 m (IGAM enquadramento), 64 m (ANA), contra 18 m (ZAP/UFV 2024) e 22 m (FBDS), as bases mais detalhadas da Prefeitura.
