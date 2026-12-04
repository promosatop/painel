# Protocolo de seleção e avaliação dos indicadores do PromoSAT-OP

Versão 1.0, dezembro de 2026. Laboratório Interdisciplinar de Gestão Ambiental (LiGA), Universidade Federal de Ouro Preto.

Como citar: Fonseca, A. (coord.). *Protocolo de seleção e avaliação dos indicadores do PromoSAT-OP*, versão 1.0. Ouro Preto: LiGA/UFOP, 2026. Disponível em https://promosatop.github.io/painel.

Este protocolo diz como os indicadores do painel são escolhidos, classificados e avaliados. Ele é provisório: as notas foram atribuídas pela equipe do PromoSAT-OP e ainda serão submetidas a validação externa (especialistas e atores locais) depois do lançamento.

## 1. Estrutura

Os indicadores estão organizados em seis cadeias de causa e efeito no modelo pressão-estado-resposta (PER): vegetação e biodiversidade; mineração; território urbano; água e saneamento; economia, finanças e bem-estar; patrimônio cultural. Em cada cadeia, a pressão mostra o que transforma o território, o estado mostra como ele está e a resposta mostra o que se faz a respeito.

## 2. Critérios de seleção

Cada indicador recebe uma nota de 0 a 2 em cinco critérios (total de 0 a 10).

| Critério | 2 | 1 | 0 |
|---|---|---|---|
| C1. Relevância para decisões locais | Ligado a um instrumento ou decisão municipal, ou a uma meta legal aplicável ao município | Relevante, mas decidido sobretudo por outras esferas | Apenas contexto |
| C2. Solidez conceitual | Direção inequívoca (mais é pior, ou mais é melhor) e ligação clara com a cadeia | Uma ressalva: direção ambígua, ou mede insumo e não resultado | Direção ambígua e ligação fraca |
| C3. Qualidade da fonte | Fonte oficial ou científica, com método documentado, na escala municipal | Fonte oficial com incerteza alta, fonte secundária ou cálculo próprio ainda não validado | Dado não publicado |
| C4. Série e atualização | Série anual de 8 anos ou mais, com atualização regular | Série curta, um só ano ou atualização irregular | Sem série nem atualização prevista |
| C5. Força da referência | Meta legal ou de plano oficial | Referência técnica ou comparação com vizinhos | Linha de base escolhida pelo painel, ou nenhuma |

## 3. Camadas

- **Núcleo**: nota total de 7 ou mais, solidez conceitual 2, fonte e série com pelo menos 1. São os indicadores que resumem o estado do território.
- **Complementar**: tem dados, mas não cumpre alguma das condições do núcleo. Aparece no painel, com a mesma avaliação, mas não entra no resumo.
- **Em construção**: o dado ainda não existe ou não está no painel. Fica visível, como agenda, e não entra na avaliação.
- **Redundância**: quando dois indicadores do núcleo medem a mesma pressão, fica no núcleo o de dados mais sólidos (maior soma de C3 e C4); o outro passa a complementar.

## 4. Avaliação em duas dimensões

**Situação diante da referência.** A referência segue esta hierarquia: meta legal, meta de plano oficial, referência técnica, vizinho com melhor desempenho e, por último, linha de base histórica. As categorias são:

- **Na referência**: cumpre a referência.
- **Próximo**: não cumpre, mas está a até 10% dela.
- **Distante**: está a mais de 10% da referência.
- **Sem dados**.

Quando a referência é zero (desmatamento zero, nenhuma família em risco), qualquer valor que não seja residual conta como distante. Em séries fiscais voláteis, usa-se a média dos três últimos anos.

**Tendência.** Para cada indicador com série anual, aplica-se o teste de Mann-Kendall (bicaudal) e a inclinação de Sen aos últimos 10 valores disponíveis (mínimo de 6). Com p < 0,10, a tendência é **melhorando** ou **piorando**, conforme o sentido desejado do indicador. Caso contrário, **sem tendência clara**. Sem série suficiente, **sem série**. A tendência é recalculada toda semana pelo script `scripts/avaliar_tendencias.py`, depois da atualização automática dos dados. A situação é revista a cada edição do relatório.

## 5. Fichas metodológicas

Cada indicador tem uma ficha em `dados/fichas_indicadores.csv`, com definição, fórmula, unidade, sentido desejado, fonte, frequência, série disponível, referência e sua justificativa, regra de situação, incerteza, o que muda se a referência mudar e a justificativa das notas.

## 6. Arquivos

- `dados/indicadores.csv`: indicadores, camadas, notas, situação e tendência.
- `dados/fichas_indicadores.csv`: fichas metodológicas.
- `dados/tendencias_indicadores.csv`: estatísticas do teste de tendência.
- `dados/indicadores_correspondencia.csv`: correspondência com o conjunto do relatório de 2022.

## 7. Limitações conhecidas

- As notas são um juízo da equipe, ainda sem validação externa.
- Oito indicadores do núcleo ainda não têm série anual no painel, sobretudo os de saneamento (falta incorporar a série do antigo SNIS) e os de risco.
- A coluna Resposta é a mais fraca: três das cinco cadeias não têm resposta no núcleo.
- A cadeia do patrimônio cultural ainda não tem indicador no núcleo. O indicador de pressão usa a Zona de Proteção Especial como aproximação do perímetro tombado. A pontuação no ICMS Patrimônio Cultural deve entrar assim que a série for extraída.

## Histórico

- 1.0 (dezembro de 2026): primeira versão. 28 indicadores em seis cadeias: 15 no núcleo, 8 complementares e 5 em construção.
