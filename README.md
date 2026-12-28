# PromoSAT-OP · Painel Socioambiental do Território Ouro-pretano

Painel de indicadores do relatório **O Estado Socioambiental do Território Ouro-pretano (2026)**, do
Programa de Monitoramento Socioambiental do Território Ouro-pretano (PromoSAT-OP), do
Laboratório Interdisciplinar de Gestão Ambiental (LiGA) da Universidade Federal de Ouro Preto.

**Painel:** https://promosatop.ufop.br/
**Relatório completo:** https://liga.ufop.br/promosat

O painel acompanha 38 indicadores de pressão, estado e resposta do município de Ouro Preto (MG), 15 deles no núcleo, escolhidos e avaliados pelo [protocolo de indicadores](METODOLOGIA_INDICADORES.md), com
séries de uso e cobertura da terra de 1985 a 2025, expansão urbana pelas zonas do zoneamento oficial de 2011,
saneamento, finanças municipais e comparação com Mariana e Itabirito.

## Estrutura

| Pasta ou arquivo | O que contém |
|---|---|
| `index.html` | A página do painel |
| `css/`, `js/` | Aparência e funcionamento (gráficos feitos em SVG, sem bibliotecas externas) |
| `dados/` | **Todos os números do painel**, em CSV. Ver o [dicionário de dados](dados/DICIONARIO.md) |
| `assets/` | Logos |
| `scripts/validar_dados.py` | Confere os CSV antes da publicação |
| `.github/workflows/` | Rotina automática que roda a conferência a cada alteração nos dados |

## Como atualizar um número

1. Abra o arquivo em `dados/` no GitHub e clique no ícone de lápis (**Edit this file**).
2. Altere o valor. Use **ponto** como separador decimal (`70.8`, não `70,8`) e não apague as vírgulas que separam as colunas.
3. Clique em **Commit changes**. Em um ou dois minutos o painel publicado mostra o novo valor.
4. A aba **Actions** mostra se a conferência automática passou (✓ verde) ou encontrou um problema (✗ vermelho, com a explicação).

Os indicadores (camada, notas, referência, situação e tendência) estão em `dados/indicadores.csv`; as fichas metodológicas, em `dados/fichas_indicadores.csv`. A tendência é recalculada toda semana por `scripts/avaliar_tendencias.py`. O método está em [METODOLOGIA_INDICADORES.md](METODOLOGIA_INDICADORES.md).
A avaliação usa um destes códigos: `afastando`, `distante`, `proximo`, `na_referencia` ou `sem_dados`.
Os números de destaque do Início e os textos de introdução estão em `index.html`.

## Encontrou um erro?

Abra uma [issue](https://github.com/promosatop/painel/issues) descrevendo o problema e, se possível, a fonte correta.
Os dados e análises podem conter equívocos e pequenas divergências em relação a outras fontes.

## Embutir em outro site

```html
<iframe src="https://promosatop.ufop.br/" title="Painel de dados PromoSAT-OP"
        width="100%" height="950" style="border:0" loading="lazy"></iframe>
```

Para abrir direto numa aba, acrescente ao endereço `#indicadores`, `#vegetacao`, `#urbanizacao`, `#mineracao`, `#licenciamento`, `#arqueologia`, `#espeleologia`, `#saneamento`, `#riscos`, `#municipio`, `#populacao`, `#condicoes` (renda, educação e saúde), `#economia` (economia, trabalho e renda), `#solucoes`, `#mapa` (mapa interativo), `#tempo` (máquina do tempo; `#tempo?c=lat,lon&r=2&a=2025`), `#mapa3d?gota=lat,lon` (siga a gota), `#participe` (relatos da população), `#vizinhos`, `#financas` (finanças da Prefeitura), `#relatorios` ou `#sobre`.

## Fontes

MapBiomas (Coleção 11; Fogo, Coleção 5.1; mapas de 10 m), IBGE, SINISA/SNIS, SICONFI, DataSUS, IDE-Sisema,
IDE Ouro Preto (zoneamento de 2011 e unidades de conservação municipais) e Plano Municipal de Saneamento Básico (PLAMSAB 2025).
A lista completa está em Sobre > Fontes e métodos, no painel (`index.html`, `#sb-fontes`). Ao usar uma fonte nova, acrescente-a ali e os termos técnicos em `js/glossario.js`.
Métodos e limitações estão nos anexos do relatório.

## Licenças e citação

- Dados (`dados/`): [CC BY 4.0](LICENCA-DADOS.md)
- Textos, metodologia, relatório, ilustrações e desenho: [CC BY-NC-SA 4.0](LICENCA-DADOS.md) (uso comercial só com autorização)
- Código: [AGPL-3.0](LICENSE)
- Marcas PromoSAT-OP e LiGA e logotipos da UFOP: não licenciados
- Versões até 4/12/2026: CC BY 4.0 (dados e textos) e MIT (código)
- Relatório 2026 (PDF, versão corrigida de 11/12/2026): DOI [10.5281/zenodo.25094095](https://doi.org/10.5281/zenodo.25094095). A primeira versão (4/12/2026, DOI 10.5281/zenodo.24848451) foi substituída.
- Como citar: veja [CITATION.cff](CITATION.cff) ou o botão **Cite this repository** ao lado.

Coordenação: Alberto Fonseca (LiGA/UFOP). O PromoSAT teve apoio financeiro do CNPq (processo 311990/2021-5).

## Fichas para compartilhar

As pastas `b/` (bairros da Sede) e `d/` (distritos) guardam, para cada ficha, uma página curta com a prévia de link (`.html`), a imagem da prévia (`.jpg`) e o PDF. São geradas por `scripts/gerar_compartilhar.js`; rode o script de novo sempre que mudarem `dados/bairros_sede.json`, `dados/distritos.json`, `js/compartilhar.js` ou `scripts/compartilhar/ficha.html`. As imagens para Instagram são desenhadas no navegador. A fonte Inter (`assets/fontes/`) usa a licença SIL OFL 1.1.

## Atualização automática

Toda segunda-feira, às 6h17 (Brasília), o workflow **Atualizar dados** (`.github/workflows/atualizar-dados.yml`) roda `scripts/atualizar_dados.py`, que consulta:

- IDE-Sisema: barragens e processos minerários dentro do polígono oficial do município;
- SICONFI/DCA (Tesouro Nacional) e estimativas de população do IBGE: gasto em gestão ambiental e CFEM por habitante;
- IBGE, Cadastro Central de Empresas: emprego na indústria extrativa e trabalhadores por setor;
- Igam: Índice de Qualidade das Águas das estações no município; CECAV: cavidades naturais;
- SICONFI/DCA: receitas por fonte e despesas por natureza dos três municípios (tema Diversificação econômica), com IPCA e PIB por setor do IBGE;

- DATASUS, Sejusp-MG, ANEEL, GBIF, CNES, MapBiomas (grade do mapa), IDSC-BR, OpenStreetMap e camadas da Prefeitura;
- Portal da Transparência (UFOP e IFMG), DadosJusBr (juízes do TJMG) e Receita Federal (imposto de renda por município).

**Trava** (`scripts/trava.py`, testada por `scripts/testar_trava.py`): depois de cada fonte, a rotina compara o antes e o depois. Se sumirem linhas, colunas ou itens, se um valor já publicado mudar muito, ficar vazio ou se uma imagem for trocada, os arquivos da fonte voltam ao que estava publicado e ela aparece como `retido`. Edição nova do imposto de renda e dos juízes também fica retida, porque o texto do painel cita os números. Para aceitar depois de conferir: Actions > Atualizar dados > Run workflow, com o nome da função em "aceitar" (ex.: `seguranca`). Se uma fonte falhar no meio, nada dela fica pela metade.

**Bases atualizadas à mão**: `scripts/calendario_fontes.csv` diz qual edição está no painel, quando procurar a próxima, onde e como atualizar. As datas são estimativas pelo mês em que cada fonte costuma sair.

Séries históricas só recebem anos novos; revisões de anos antigos nas fontes ficam registradas em `dados/atualizacoes.csv`, mas não são aplicadas sem conferência. Cada arquivo só é reescrito se a consulta funcionou e passou nas conferências; em seguida roda `scripts/validar_dados.py`. Se alguma fonte falhar ou ficar retida, ou se a rotina parar no meio, o workflow abre (ou comenta) a issue "Atualização automática: fonte com falha"; links externos fora do ar só aparecem no registro. A CFEM por substância (ANM) fica de fora porque o servidor da ANM derruba o download feito pelo GitHub; rode à mão com `python scripts/atualizar_dados.py cfem`. Para rodar na hora: Actions > Atualizar dados > Run workflow. Localmente: `pip install shapely pyproj && python scripts/atualizar_dados.py`.

## A história dos mapas

A página `#mapas-antigos` usa imagens de `assets/historia-mapas/` (cerca de 4 MB) e `dados/mapas_historicos.json`, feitos por `scripts/historia_mapas/gerar.py`. O início do script diz de onde baixar os mapas antigos. A imagem "de hoje" vem do CBERS da maquete 3D: ao trocar essa imagem, rode o script de novo e revise o ano na página.

## Máquina do tempo e Siga a gota

Os mapas anuais da Máquina do tempo ficam em `assets/tempo/` (4 MB) e não entram na rotina semanal. Quando sair um ano novo do MapBiomas e `dados/uso_solo.json` já estiver nele, rode `python scripts/gerar_maquina_tempo.py` (precisa de numpy, pillow e pyproj) e revise as datas nos textos da vista `#tempo`. O mapa pequeno de Siga a gota vem de `scripts/gota/gerar_mar.py`.
