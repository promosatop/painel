# Tema "Bacias e água": como `dados/bacias_agua.json` foi gerado (20/12/2026)

Os scripts rodam fora do workflow automático. Eles precisam de pysheds, geopandas, rasterio e de arquivos baixados à parte:
- GEM-15 (MDT 15 m, Google, CC BY 4.0) e Copernicus GLO-30.
- A base ottocodificada do IGAM (WFS da IDE-Sisema).
- As outorgas e as nascentes do CAR (WFS da IDE-Sisema).
- O MapBiomas (WCS da IDE-Sisema).

Ordem de execução:
1. `h1.py`: relevo a 30 m, com os rios do IGAM gravados (−15 m). Depois, preenchimento de depressões, direção de fluxo D8 e acumulação.
2. `h2.py`: áreas de drenagem das estações do IQA e das captações superficiais de abastecimento público, e caminhos a jusante da Sede e dos distritos.
3. `h3.py`: estatísticas por polígono (relevo, MapBiomas 1985/2025, APP pela Lei 12.651/2012 art. 4º, outorgas, nascentes do CAR).
4. `h4.py`: nomes dos rios ao longo de cada caminho.
5. `h5.py`: monta o JSON.
6. `vol2.py`: acrescenta a vazão e o volume outorgados. Usa o `vol.py`.

Conferência: as áreas de drenagem calculadas batem com o `nuareamont` do IGAM (Funil 39,8 × 40,3 km²; Velhas AV010 318 × 315 km²; Mainart 290 × 290 km²).
Os caminhos nos scripts apontam para /tmp e para /home/user: ajuste antes de rodar de novo.
