# Aba "Córregos da Sede": como `dados/corregos_sede.json` foi gerado (20/12/2026)

Os scripts rodam fora do workflow automático e precisam de rasterio, pysheds, geopandas e Pillow. Os caminhos apontam para /tmp/cor: ajuste antes de rodar de novo.

Dados de entrada:
- GEM-15 (Google, CC BY 4.0), bandas `dtm` e `dsm` de 15 m, lidas direto do bucket público `storage.googleapis.com/climate-and-sustainability/gem-15` (bloco wm44sm21).
- IDE-OP (Prefeitura), WFS `webgis.ouropreto.mg.gov.br/geoserver/wfs`, em EPSG:32723: `pmop:ide_sgri_op_rios_pmrr_2024_lin` (rios do PMRR), `pmop_import:ide_hidr_rios_zap_ufv_2024` (hidrografia ZAP/UFV), `pmop:ide_hidr_op_rios_principais_2022_lin` (IGAM), `pmop:ide_hidr_op_ottotrechos_do_ana_2024_lin` (ANA) e, para as pontes históricas, `pmop:ide_pclt_op_bens_inventariados_fg_2024_pto` (IPHAN).
- Bairros oficiais da Sede (`dados/bairros_sede.json`), imagem CBERS-4A do 3D (`assets/maquete3d/cbers/`) e MapBiomas 2025 do 3D (`assets/maquete3d/uso_2025.png`).

Ordem:
1. `c0_sede_e_nomes.py`: contorno da Sede (união dos 40 bairros) e resumo dos nomes de cada fonte. `c0_baixar_gem15.py`: recorte do DTM e do DSM.
2. `c1_drenagem.py`: preenchimento de depressões, direção de fluxo D8 e acumulação no DTM de 15 m, sem gravar outra hidrografia.
3. `c2_cursos.py 0.1`: cursos com 0,1 km² ou mais de área de drenagem, divididos em "troncos" (de cada foz, sobe pelo afluente de maior área).
4. `c3_nomes.py 0.1`: nome por trechos de 60 m, pela linha mais próxima (até 60 m) das fontes, na ordem PMRR > ZAP/IGAM > ANA. O nome vale para o tronco inteiro; perto da foz, ignora o rio que recebe o córrego. Sem fonte: "a confirmar".
5. `c4_mosaico_cbers.py`: mosaico da imagem de 2 m (com 4 a 16 m onde falta 2 m).
6. `c5_cobertos.py`: em área urbanizada (MapBiomas 2025), trechos de 30 m sem vegetação a até 10 m do traçado e com telhado ou pavimento sobre ele (imagem) ou DSM − DTM ≥ 2,5 m; moda em 150 m; só trechos de 90 m ou mais.
7. `c6_json.py`: monta o JSON (nomes históricos e notas da UFOP estão no próprio script) e `assets/corregos_sede_fundo.jpg`.

Conferência: dentro da Sede (mais 300 m), 78% do traçado fica a menos de 60 m da hidrografia ZAP, e 71% da ZAP fica a menos de 60 m do traçado.
Nomes históricos: Revista CPC (USP, 2016), cadastro de 1809 e planta de 1888. Só são ligados a um curso quando a ponte citada está sobre ele.
