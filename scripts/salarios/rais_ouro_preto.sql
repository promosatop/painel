-- PromoSAT-OP · Salários formais em Ouro Preto, Mariana e Itabirito (RAIS, MTE)
-- Fonte: Base dos Dados, tabela basedosdados.br_me_rais.microdados_vinculos
-- Saída já agregada (sem dados pessoais). Grupos com menos de 10 vínculos são omitidos.
-- Uso: console.cloud.google.com/bigquery > colar > Executar > Salvar resultados > CSV
--      Salvar como rais_salarios_agregado.csv em /10_Painel/salarios/ do projeto.
-- Repositório: scripts/salarios/rais_ouro_preto.sql; depois rode scripts/gerar_salarios.py --rais.
-- Medida: remuneração média mensal no ano (R$ nominais) dos vínculos ativos em 31/12,
--         com 30 h semanais ou mais (jornada comparável). Também por hora.
--         O recorte professores_40h usa todas as jornadas, padronizadas a 40 h.

WITH base AS (
  SELECT
    CAST(ano AS INT64) AS ano,
    CASE id_municipio WHEN '3146107' THEN 'Ouro Preto' WHEN '3140001' THEN 'Mariana' WHEN '3131901' THEN 'Itabirito' END AS municipio,
    SAFE_CAST(valor_remuneracao_media AS FLOAT64) AS rem,
    SAFE_CAST(quantidade_horas_contratadas AS FLOAT64) AS horas,
    IFNULL(CAST(natureza_juridica AS STRING), '') AS nj,
    SUBSTR(CAST(cnae_2 AS STRING), 1, 2) AS div,
    SUBSTR(CAST(cbo_2002 AS STRING), 1, 4) AS cbo4,
    SUBSTR(CAST(cbo_2002 AS STRING), 1, 1) AS cbo1,
    SAFE_CAST(grau_instrucao_apos_2005 AS INT64) AS instr,
    CAST(sexo AS STRING) AS sexo
  FROM `basedosdados.br_me_rais.microdados_vinculos`
  WHERE sigla_uf = 'MG'
    AND ano >= 2015
    AND id_municipio IN ('3146107', '3140001', '3131901')
    AND CAST(vinculo_ativo_3112 AS STRING) = '1'
),
v0 AS (
  SELECT *,
    CASE
      WHEN nj IN ('1015','1040','1074','1104','1139','1163','1252') THEN 'Público federal'
      WHEN nj IN ('1023','1058','1082','1112','1147','1171','1236','1260') THEN 'Público estadual'
      WHEN nj = '1066' THEN 'Público municipal: Câmara'
      WHEN nj IN ('1031','1120','1155','1180','1244','1279') THEN 'Público municipal: Prefeitura e autarquias'
      WHEN STARTS_WITH(nj, '1') THEN 'Público: outros'
      WHEN nj IN ('2011','2038') THEN 'Empresas estatais'
      WHEN STARTS_WITH(nj, '3') THEN 'Privado sem fins lucrativos'
      WHEN div BETWEEN '05' AND '09' THEN 'Privado: indústria extrativa'
      WHEN div BETWEEN '10' AND '33' THEN 'Privado: indústria de transformação'
      WHEN div BETWEEN '41' AND '43' THEN 'Privado: construção'
      WHEN div BETWEEN '45' AND '47' THEN 'Privado: comércio'
      WHEN div IN ('55','56') THEN 'Privado: alojamento e alimentação'
      WHEN div = '85' THEN 'Privado: educação'
      WHEN div BETWEEN '86' AND '88' THEN 'Privado: saúde e assistência'
      ELSE 'Privado: outros serviços'
    END AS grupo,
    CASE WHEN STARTS_WITH(nj, '1') THEN 'Público' WHEN nj IN ('2011','2038') THEN 'Estatal' ELSE 'Privado' END AS setor,
    CASE WHEN instr >= 9 THEN 'Superior completo ou mais'
         WHEN instr >= 7 THEN 'Médio completo ou superior incompleto'
         WHEN instr >= 1 THEN 'Até médio incompleto' END AS escolaridade,
    SAFE_DIVIDE(rem, horas * 4.345) AS rem_hora
  FROM base
  WHERE rem > 0 AND horas > 0
),
-- Todas as jornadas, salário padronizado a 40 h semanais (professores costumam ter jornadas menores)
va AS (
  SELECT municipio, ano, grupo, rem_hora, SAFE_DIVIDE(rem, horas) * 40 AS rem40,
    CASE
      WHEN cbo4 IN ('2311','2312','2313','2321','3311','3312','3313') THEN 'Professor da educação básica'
      WHEN STARTS_WITH(cbo4, '234') THEN 'Professor do ensino superior'
      WHEN escolaridade = 'Superior completo ou mais' AND NOT STARTS_WITH(cbo4, '23') AND NOT STARTS_WITH(cbo4, '33') THEN 'Outros profissionais com nível superior'
    END AS tipo
  FROM v0
),
v AS (SELECT * FROM v0 WHERE horas >= 30),
cargos AS (
  SELECT *, CASE cbo4
      WHEN '2311' THEN 'Professor de educação infantil'
      WHEN '2312' THEN 'Professor do ensino fundamental'
      WHEN '2313' THEN 'Professor do ensino médio'
      WHEN '2235' THEN 'Enfermeiro'
      WHEN '3222' THEN 'Técnico ou auxiliar de enfermagem'
      WHEN '2251' THEN 'Médico clínico'
      WHEN '7823' THEN 'Motorista de carro ou van'
      WHEN '7825' THEN 'Motorista de ônibus ou caminhão'
      WHEN '4110' THEN 'Auxiliar administrativo'
      WHEN '4101' THEN 'Supervisor administrativo'
      WHEN '5143' THEN 'Trabalhador de limpeza'
      WHEN '5173' THEN 'Vigilante ou porteiro'
      WHEN '5135' THEN 'Cozinheiro'
      WHEN '2522' THEN 'Contador'
      WHEN '2124' THEN 'Analista de TI'
    END AS cargo
  FROM v
)
SELECT 'grupo' AS recorte, municipio, ano, grupo AS categoria, '' AS subcategoria,
  COUNT(*) AS n, ROUND(AVG(rem), 2) AS media,
  ROUND(APPROX_QUANTILES(rem, 100)[OFFSET(10)], 2) AS p10,
  ROUND(APPROX_QUANTILES(rem, 100)[OFFSET(25)], 2) AS p25,
  ROUND(APPROX_QUANTILES(rem, 100)[OFFSET(50)], 2) AS mediana,
  ROUND(APPROX_QUANTILES(rem, 100)[OFFSET(75)], 2) AS p75,
  ROUND(APPROX_QUANTILES(rem, 100)[OFFSET(90)], 2) AS p90,
  ROUND(APPROX_QUANTILES(rem_hora, 100)[OFFSET(50)], 2) AS mediana_hora
FROM v GROUP BY municipio, ano, grupo HAVING COUNT(*) >= 10
UNION ALL
SELECT 'setor' AS recorte, municipio, ano, setor AS categoria, '' AS subcategoria,
  COUNT(*) AS n, ROUND(AVG(rem), 2) AS media,
  ROUND(APPROX_QUANTILES(rem, 100)[OFFSET(10)], 2) AS p10,
  ROUND(APPROX_QUANTILES(rem, 100)[OFFSET(25)], 2) AS p25,
  ROUND(APPROX_QUANTILES(rem, 100)[OFFSET(50)], 2) AS mediana,
  ROUND(APPROX_QUANTILES(rem, 100)[OFFSET(75)], 2) AS p75,
  ROUND(APPROX_QUANTILES(rem, 100)[OFFSET(90)], 2) AS p90,
  ROUND(APPROX_QUANTILES(rem_hora, 100)[OFFSET(50)], 2) AS mediana_hora
FROM v GROUP BY municipio, ano, setor HAVING COUNT(*) >= 10
UNION ALL
SELECT 'setor_escolaridade' AS recorte, municipio, ano, setor AS categoria, escolaridade AS subcategoria,
  COUNT(*) AS n, ROUND(AVG(rem), 2) AS media,
  ROUND(APPROX_QUANTILES(rem, 100)[OFFSET(10)], 2) AS p10,
  ROUND(APPROX_QUANTILES(rem, 100)[OFFSET(25)], 2) AS p25,
  ROUND(APPROX_QUANTILES(rem, 100)[OFFSET(50)], 2) AS mediana,
  ROUND(APPROX_QUANTILES(rem, 100)[OFFSET(75)], 2) AS p75,
  ROUND(APPROX_QUANTILES(rem, 100)[OFFSET(90)], 2) AS p90,
  ROUND(APPROX_QUANTILES(rem_hora, 100)[OFFSET(50)], 2) AS mediana_hora
FROM v WHERE escolaridade IS NOT NULL GROUP BY municipio, ano, setor, escolaridade HAVING COUNT(*) >= 10
UNION ALL
SELECT 'setor_sexo' AS recorte, municipio, ano, setor AS categoria, CASE sexo WHEN '1' THEN 'Homens' WHEN '2' THEN 'Mulheres' END AS subcategoria,
  COUNT(*) AS n, ROUND(AVG(rem), 2) AS media,
  ROUND(APPROX_QUANTILES(rem, 100)[OFFSET(10)], 2) AS p10,
  ROUND(APPROX_QUANTILES(rem, 100)[OFFSET(25)], 2) AS p25,
  ROUND(APPROX_QUANTILES(rem, 100)[OFFSET(50)], 2) AS mediana,
  ROUND(APPROX_QUANTILES(rem, 100)[OFFSET(75)], 2) AS p75,
  ROUND(APPROX_QUANTILES(rem, 100)[OFFSET(90)], 2) AS p90,
  ROUND(APPROX_QUANTILES(rem_hora, 100)[OFFSET(50)], 2) AS mediana_hora
FROM v WHERE sexo IN ('1','2') GROUP BY municipio, ano, setor, sexo HAVING COUNT(*) >= 10
UNION ALL
SELECT 'cargo_setor' AS recorte, municipio, ano, cargo AS categoria, setor AS subcategoria,
  COUNT(*) AS n, ROUND(AVG(rem), 2) AS media,
  ROUND(APPROX_QUANTILES(rem, 100)[OFFSET(10)], 2) AS p10,
  ROUND(APPROX_QUANTILES(rem, 100)[OFFSET(25)], 2) AS p25,
  ROUND(APPROX_QUANTILES(rem, 100)[OFFSET(50)], 2) AS mediana,
  ROUND(APPROX_QUANTILES(rem, 100)[OFFSET(75)], 2) AS p75,
  ROUND(APPROX_QUANTILES(rem, 100)[OFFSET(90)], 2) AS p90,
  ROUND(APPROX_QUANTILES(rem_hora, 100)[OFFSET(50)], 2) AS mediana_hora
FROM cargos WHERE cargo IS NOT NULL GROUP BY municipio, ano, cargo, setor HAVING COUNT(*) >= 10
UNION ALL
SELECT 'natureza_publica' AS recorte, municipio, ano, nj AS categoria, grupo AS subcategoria,
  COUNT(*) AS n, ROUND(AVG(rem), 2) AS media,
  ROUND(APPROX_QUANTILES(rem, 100)[OFFSET(10)], 2) AS p10,
  ROUND(APPROX_QUANTILES(rem, 100)[OFFSET(25)], 2) AS p25,
  ROUND(APPROX_QUANTILES(rem, 100)[OFFSET(50)], 2) AS mediana,
  ROUND(APPROX_QUANTILES(rem, 100)[OFFSET(75)], 2) AS p75,
  ROUND(APPROX_QUANTILES(rem, 100)[OFFSET(90)], 2) AS p90,
  ROUND(APPROX_QUANTILES(rem_hora, 100)[OFFSET(50)], 2) AS mediana_hora
FROM v WHERE STARTS_WITH(nj, '1') GROUP BY municipio, ano, nj, grupo HAVING COUNT(*) >= 10
UNION ALL
SELECT 'grupo_ocupacao' AS recorte, municipio, ano, grupo AS categoria,
  CASE cbo1 WHEN '1' THEN 'Dirigentes e gerentes' WHEN '2' THEN 'Profissionais de nível superior'
    WHEN '3' THEN 'Técnicos de nível médio' WHEN '4' THEN 'Trabalhadores administrativos'
    WHEN '5' THEN 'Serviços e comércio' WHEN '6' THEN 'Agropecuária'
    WHEN '7' THEN 'Produção e operação' WHEN '8' THEN 'Produção e operação'
    WHEN '9' THEN 'Manutenção e reparação' ELSE 'Outras' END AS subcategoria,
  COUNT(*) AS n, ROUND(AVG(rem), 2) AS media,
  ROUND(APPROX_QUANTILES(rem, 100)[OFFSET(10)], 2) AS p10,
  ROUND(APPROX_QUANTILES(rem, 100)[OFFSET(25)], 2) AS p25,
  ROUND(APPROX_QUANTILES(rem, 100)[OFFSET(50)], 2) AS mediana,
  ROUND(APPROX_QUANTILES(rem, 100)[OFFSET(75)], 2) AS p75,
  ROUND(APPROX_QUANTILES(rem, 100)[OFFSET(90)], 2) AS p90,
  ROUND(APPROX_QUANTILES(rem_hora, 100)[OFFSET(50)], 2) AS mediana_hora
FROM v GROUP BY municipio, ano, grupo, subcategoria HAVING COUNT(*) >= 10
UNION ALL
SELECT 'professores_40h' AS recorte, municipio, ano, tipo AS categoria, grupo AS subcategoria,
  COUNT(*) AS n, ROUND(AVG(rem40), 2) AS media,
  ROUND(APPROX_QUANTILES(rem40, 100)[OFFSET(10)], 2) AS p10,
  ROUND(APPROX_QUANTILES(rem40, 100)[OFFSET(25)], 2) AS p25,
  ROUND(APPROX_QUANTILES(rem40, 100)[OFFSET(50)], 2) AS mediana,
  ROUND(APPROX_QUANTILES(rem40, 100)[OFFSET(75)], 2) AS p75,
  ROUND(APPROX_QUANTILES(rem40, 100)[OFFSET(90)], 2) AS p90,
  ROUND(APPROX_QUANTILES(rem_hora, 100)[OFFSET(50)], 2) AS mediana_hora
FROM va WHERE tipo IS NOT NULL GROUP BY municipio, ano, tipo, grupo HAVING COUNT(*) >= 10
UNION ALL
SELECT 'total' AS recorte, municipio, ano, 'Todos os vínculos formais' AS categoria, '' AS subcategoria,
  COUNT(*) AS n, ROUND(AVG(rem), 2) AS media,
  ROUND(APPROX_QUANTILES(rem, 100)[OFFSET(10)], 2) AS p10,
  ROUND(APPROX_QUANTILES(rem, 100)[OFFSET(25)], 2) AS p25,
  ROUND(APPROX_QUANTILES(rem, 100)[OFFSET(50)], 2) AS mediana,
  ROUND(APPROX_QUANTILES(rem, 100)[OFFSET(75)], 2) AS p75,
  ROUND(APPROX_QUANTILES(rem, 100)[OFFSET(90)], 2) AS p90,
  ROUND(APPROX_QUANTILES(rem_hora, 100)[OFFSET(50)], 2) AS mediana_hora
FROM v GROUP BY municipio, ano HAVING COUNT(*) >= 10
ORDER BY recorte, municipio, ano, categoria, subcategoria;
