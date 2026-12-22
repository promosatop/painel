-- PromoSAT-OP · Maiores salários e setor público x privado em Ouro Preto, pela média do ano (RAIS 2025, MTE)
-- Uso: console.cloud.google.com/bigquery > colar > Executar > Salvar resultados > CSV; depois rode
--      scripts/gerar_salarios.py --altos arquivo.csv
-- Fonte: Base dos Dados, tabela basedosdados.br_me_rais.microdados_vinculos
-- População: vínculos ativos em 31/12, com 30 h semanais ou mais e remuneração maior que zero.
-- medida = 'media_ano' (remuneração média mensal no ano) ou 'dezembro' (só para conferência).
-- Regras de sigilo (mínimo de 20 vínculos):
--   total e setor_agregado: quatro faixas, só se todas as células tiverem 20 ou mais.
--   agregado_superior e grupo: só o total de 10 mil ou mais.
--   setor e setor_escolaridade: só n, média e quantis, sem contagem por faixa.
--   setor_escolaridade usa o setor agregado: com Público à parte, as estatais sairiam por subtração.
-- Vínculos sem natureza jurídica informada contam como privados, no grupo da atividade (CNAE).
--   Se uma escolaridade tiver menos de 20 vínculos, todas as do mesmo setor saem.
WITH base AS (
  SELECT
    SAFE_CAST(valor_remuneracao_media AS FLOAT64) AS media_ano,
    SAFE_CAST(valor_remuneracao_dezembro AS FLOAT64) AS dezembro,
    IFNULL(CAST(natureza_juridica AS STRING), '') AS nj,
    SUBSTR(CAST(cnae_2 AS STRING), 1, 2) AS div,
    SAFE_CAST(grau_instrucao_apos_2005 AS INT64) AS instr
  FROM `basedosdados.br_me_rais.microdados_vinculos`
  WHERE sigla_uf = 'MG' AND ano = 2025 AND id_municipio = '3146107'
    AND CAST(vinculo_ativo_3112 AS STRING) = '1'
    AND SAFE_CAST(quantidade_horas_contratadas AS FLOAT64) >= 30
),
g AS (
  SELECT media_ano, dezembro,
    CASE WHEN STARTS_WITH(nj, '1') THEN 'Público' WHEN nj IN ('2011','2038') THEN 'Estatal' ELSE 'Privado' END AS setor,
    CASE WHEN instr >= 9 THEN 'Superior completo ou mais'
         WHEN instr >= 7 THEN 'Médio completo ou superior incompleto'
         WHEN instr >= 1 THEN 'Até médio incompleto'
         ELSE 'Sem informação' END AS escolaridade,
    CASE
      WHEN nj IN ('1015','1040','1074','1104','1139','1163','1252') THEN 'UFOP'
      WHEN nj IN ('1031','1120','1155','1180','1244','1279') THEN 'Prefeitura e autarquias'
      WHEN STARTS_WITH(nj, '1') OR nj IN ('2011','2038') THEN 'Câmara, estatais e outros públicos'
      WHEN NOT STARTS_WITH(nj, '3') AND div BETWEEN '05' AND '09' THEN 'Indústria extrativa'
      WHEN NOT STARTS_WITH(nj, '3') AND div BETWEEN '41' AND '43' THEN 'Construção'
      ELSE 'Demais setores privados'
    END AS grupo
  FROM base
),
m AS (
  SELECT 'media_ano' AS medida, media_ano AS rem, setor, escolaridade, grupo FROM g WHERE media_ano > 0
  UNION ALL
  SELECT 'dezembro' AS medida, dezembro AS rem, setor, escolaridade, grupo FROM g WHERE dezembro > 0
),
r AS (
  SELECT medida, rem, 'total' AS recorte, 'Todos' AS categoria, '' AS subcategoria FROM m
  UNION ALL SELECT medida, rem, 'setor', setor, '' FROM m
  UNION ALL SELECT medida, rem, 'setor_agregado', IF(setor = 'Privado', 'Privado', 'Público e estatais'), '' FROM m
  UNION ALL SELECT medida, rem, 'agregado_superior', IF(setor = 'Privado', 'Privado', 'Público e estatais'),
    IF(escolaridade = 'Superior completo ou mais', 'Com superior completo', 'Sem superior completo') FROM m
  UNION ALL SELECT medida, rem, 'setor_escolaridade', IF(setor = 'Privado', 'Privado', 'Público e estatais'), escolaridade FROM m
  UNION ALL SELECT medida, rem, 'grupo', grupo, '' FROM m
),
a AS (
  SELECT medida, recorte, categoria, subcategoria, COUNT(*) AS n, AVG(rem) AS media,
    APPROX_QUANTILES(rem, 1000) AS q,
    COUNTIF(rem >= 10000) AS n10mais, COUNTIF(rem >= 15000) AS n15mais,
    COUNTIF(rem >= 10000 AND rem < 15000) AS n10, COUNTIF(rem >= 15000 AND rem < 20000) AS n15,
    COUNTIF(rem >= 20000 AND rem < 30000) AS n20, COUNTIF(rem >= 30000) AS n30
  FROM r GROUP BY medida, recorte, categoria, subcategoria
),
b AS (
  SELECT *,
    IF(recorte IN ('agregado_superior', 'setor_escolaridade'), categoria, '') AS familia
  FROM a
),
c AS (
  SELECT *,
    MIN(n) OVER f AS min_n,
    MIN(LEAST(n10mais, n - n10mais)) OVER f AS min_10mais,
    MIN(IF(recorte IN ('total', 'setor_agregado'), LEAST(n10, n15, n20, n30), NULL)) OVER (PARTITION BY medida) AS min_4faixas
  FROM b
  WINDOW f AS (PARTITION BY medida, recorte, familia)
),
d AS (
  SELECT *,
    recorte NOT IN ('setor', 'setor_escolaridade') AND min_10mais >= 20 AS pub1,
    recorte IN ('total', 'setor_agregado') AND min_4faixas >= 20 AS pub4
  FROM c
  WHERE min_n >= 20
)
SELECT medida, recorte, categoria, subcategoria, n, ROUND(media, 2) AS media,
  ROUND(q[OFFSET(250)], 2) AS p25, ROUND(q[OFFSET(500)], 2) AS mediana, ROUND(q[OFFSET(750)], 2) AS p75,
  IF(n >= 200, ROUND(q[OFFSET(900)], 2), NULL) AS p90,
  IF(n >= 1000, ROUND(q[OFFSET(950)], 2), NULL) AS p95,
  IF(n >= 5000, ROUND(q[OFFSET(990)], 2), NULL) AS p99,
  IF(pub1, n10mais, NULL) AS de_10_mil_ou_mais,
  IF(pub4, n10, NULL) AS de_10_a_15_mil,
  IF(pub4, n15mais, NULL) AS de_15_mil_ou_mais,
  IF(pub4, n15, NULL) AS de_15_a_20_mil,
  IF(pub4, n20, NULL) AS de_20_a_30_mil,
  IF(pub4, n30, NULL) AS de_30_mil_ou_mais
FROM d
ORDER BY medida DESC, recorte, categoria, subcategoria;
