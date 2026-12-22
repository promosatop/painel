-- PromoSAT-OP · Como se distribuem os salários mais altos em Ouro Preto (RAIS, MTE)
-- Fonte: Base dos Dados, tabela basedosdados.br_me_rais.microdados_vinculos
-- Mesma população de rais_ouro_preto.sql: vínculos ativos em 31/12, 30 h semanais ou mais,
-- remuneração de dezembro em R$ nominais. A saída só tem percentis e contagens por faixa:
-- sem valor máximo, cargo ou órgão, e contagens de 0 a 19 saem como vazio ("menos de 20").
-- Uso: console.cloud.google.com/bigquery > colar > Executar > Salvar resultados > CSV
--      Salvar como rais_salarios_altos.csv; depois rode scripts/gerar_salarios.py --altos.

WITH v AS (
  SELECT
    CAST(ano AS INT64) AS ano,
    SAFE_CAST(valor_remuneracao_dezembro AS FLOAT64) AS rem,
    CAST(natureza_juridica AS STRING) AS nj,
    SUBSTR(CAST(cnae_2 AS STRING), 1, 2) AS div
  FROM `basedosdados.br_me_rais.microdados_vinculos`
  WHERE sigla_uf = 'MG' AND ano = 2025 AND id_municipio = '3146107'
    AND CAST(vinculo_ativo_3112 AS STRING) = '1'
    AND SAFE_CAST(quantidade_horas_contratadas AS FLOAT64) >= 30
    AND SAFE_CAST(valor_remuneracao_dezembro AS FLOAT64) > 0
),
g AS (
  SELECT ano, rem,
    CASE
      WHEN nj IN ('1015','1040','1074','1104','1139','1163','1252') THEN 'UFOP'
      WHEN nj IN ('1031','1120','1155','1180','1244','1279') THEN 'Prefeitura e autarquias'
      WHEN STARTS_WITH(nj, '1') OR nj IN ('2011','2038') THEN 'Câmara, estatais e outros públicos'
      WHEN STARTS_WITH(nj, '3') THEN 'Entidades sem fins lucrativos'
      WHEN div BETWEEN '05' AND '09' THEN 'Indústria extrativa'
      WHEN div BETWEEN '10' AND '33' THEN 'Indústria de transformação'
      WHEN div BETWEEN '41' AND '43' THEN 'Construção'
      ELSE 'Comércio e serviços privados'
    END AS grupo
  FROM v
),
faixas AS (
  SELECT faixa, minimo, maximo FROM UNNEST([
    STRUCT('10 a 15 mil' AS faixa, 10000.0 AS minimo, 15000.0 AS maximo),
    ('15 a 20 mil', 15000.0, 20000.0), ('20 a 30 mil', 20000.0, 30000.0), ('30 mil ou mais', 30000.0, 1e12)])
),
grupos AS (SELECT DISTINCT ano, grupo FROM g),
contagem AS (
  SELECT s.ano, s.grupo, f.faixa, f.minimo, COUNTIF(g.rem >= f.minimo AND g.rem < f.maximo) AS n
  FROM grupos s CROSS JOIN faixas f JOIN g ON g.ano = s.ano AND g.grupo = s.grupo
  GROUP BY s.ano, s.grupo, f.faixa, f.minimo
)
SELECT 'percentil' AS recorte, ano, p AS categoria, '' AS faixa,
  ROUND(CASE p WHEN 'P90' THEN q[OFFSET(900)] WHEN 'P95' THEN q[OFFSET(950)] ELSE q[OFFSET(990)] END, 2) AS valor
FROM (SELECT ano, APPROX_QUANTILES(rem, 1000) AS q FROM g GROUP BY ano), UNNEST(['P90', 'P95', 'P99']) AS p
UNION ALL
SELECT 'faixa', ano, grupo, faixa, IF(n >= 20, CAST(n AS FLOAT64), NULL) FROM contagem
ORDER BY recorte DESC, ano, categoria, faixa;
