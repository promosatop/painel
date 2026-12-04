# Dicionário de dados

Todos os arquivos estão em CSV (UTF-8, separados por vírgula, ponto como separador decimal).
Áreas em hectares (ha). Valores financeiros em reais correntes por habitante.

| Arquivo | Colunas | Fonte |
|---|---|---|
| `uso_solo_ouro_preto.csv` | `ano`; áreas de `vegetacao_nativa_ha` (formação florestal + savânica + campestre + afloramentos rochosos), `formacao_florestal_ha`, `campos_ha` (formação campestre + afloramentos rochosos), `mineracao_ha`, `urbano_ha`, `silvicultura_ha`, `pastagem_mosaico_ha` (pastagem + mosaico de usos), `agua_ha` (rios e lagos) | MapBiomas, Coleção 11 |
| `fluxos_vegetacao_ouro_preto.csv` | `ano`; `desmatamento_bruto_ha` (perda de vegetação primária + secundária no ano); `recuperacao_secundaria_ha` (ganho de vegetação secundária) | MapBiomas, Coleção 11 |
| `vizinhos_uso_solo.csv` | `municipio`, `ano`; `vegetacao_nativa_pct` (% da área do município); `mineracao_ha` | MapBiomas, Coleção 11 |
| `area_queimada.csv` | `municipio`, `ano`; `area_queimada_ha`; `area_municipio_ha` (para calcular a porcentagem) | MapBiomas Fogo, Coleção 5.1 |
| `financas_municipais.csv` | `municipio`, `ano`; `gasto_gestao_ambiental_rs_hab` (despesa na função Gestão Ambiental por habitante); `cfem_rs_hab` (receita de CFEM por habitante) | SICONFI (Declaração de Contas Anuais); IBGE (população) |
| `emprego_industria_extrativa.csv` | `municipio`, `ano`; `pct_pessoal_ocupado` (% do pessoal ocupado em indústrias extrativas) | IBGE, Cadastro Central de Empresas |
| `expansao_urbana_zonas_2011_2022_2025.csv` | `zona` do zoneamento oficial de 2011 (ou "Fora do zoneamento"); `urbanizada_2022_ha`, `urbanizada_2025_ha`; `ganho_bruto_ha` e `perda_bruta_ha` entre 2022 e 2025 | Cálculos do PromoSAT com mapas do MapBiomas de 10 m e o zoneamento de 2011 (IDE Ouro Preto). Uma quadrícula de cerca de 523 ha perto de Cachoeira do Campo ficou sem leitura em 2025 e foi excluída dos dois anos. |
| `indicadores.csv` | `id`, `cadeia`, `indicador`, `grupo` (Pressão, Estado ou Resposta), `camada` (`nucleo`, `complementar`, `em_construcao`), `referencia`, `tipo_referencia` (`legal`, `plano`, `tecnica`, `vizinhos`, `linha_de_base`, `nenhuma`), `situacao_atual`, `situacao` (`distante`, `proximo`, `na_referencia`, `sem_dados`), `tendencia` (`piorando`, `estavel`, `melhorando`, `sem_serie`), `tendencia_texto`, notas de 0 a 2 em `nota_relevancia`, `nota_solidez`, `nota_fonte`, `nota_serie`, `nota_referencia`, e `nota_total`, `fonte` | Protocolo de indicadores 1.0 (METODOLOGIA_INDICADORES.md) |
| `fichas_indicadores.csv` | Ficha metodológica de cada indicador: `definicao`, `formula`, `unidade`, `sentido`, `fonte`, `frequencia`, `serie`, `referencia`, `tipo_referencia`, `justificativa_referencia`, `regra_situacao`, `incerteza`, `sensibilidade`, `justificativa_notas` | PromoSAT-OP |
| `tendencias_indicadores.csv` | Teste de tendência dos indicadores com série: `tendencia`, `ano_inicio`, `ano_fim`, `n_anos`, `inclinacao_sen_por_ano`, `p_mann_kendall`, `sentido_desejado` (+1: subir é melhor) | Cálculo semanal, `scripts/avaliar_tendencias.py` |
| `cadeias_indicadores.csv` | `cadeia`, `pergunta` (pergunta-chave de cada cadeia, protocolo 2.0) | PromoSAT-OP |
| `paisagem_mapbiomas_ouro_preto.csv` | `ano`; vegetação nativa, área núcleo (a mais de 90 m da borda) e fragmentos; conversão persistente de campos (`conv_campos_pers_ha`) e de vegetação nativa em mineração (`mineracao_sobre_nativa_pers_ha`); área já minerada e a parte com vegetação nativa; nova área urbana total e em declividade acima de 20% e 45% | PromoSAT com MapBiomas Coleção 11 e TOPODATA |
| `contaminacao_toxicos_igam.csv` | `estacao`, `curso`, `ano`, `ct` (classe de contaminação por tóxicos) | Igam, via IDE-Sisema (atualização semanal) |
| `cavidades_em_processos.csv` | `data`, `cavidades`, `em_processos`, `em_fase_lavra`, `pct_em_fase_lavra` | CANIE/CECAV e ANM, cruzamento semanal do PromoSAT |
| `comparacao_regional.csv` | `indicador` e o valor já formatado para cada município | PromoSAT-OP 2026, com MapBiomas e IBGE |

| `atualizacoes.csv` | `fonte`, `arquivo`, `status` (`atualizado`, `sem novidade` ou `falhou`), `detalhe`, `verificado_em` (horário de Brasília) | Gerado toda semana por `scripts/atualizar_dados.py` (GitHub Actions, workflow "Atualizar dados") |
