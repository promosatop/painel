# Protocolo de seleção e avaliação dos indicadores do PromoSAT-OP

Versão 2.0, dezembro de 2026. Laboratório Interdisciplinar de Gestão Ambiental (LiGA), Universidade Federal de Ouro Preto.

Como citar: Fonseca, A. (coord.). *Protocolo de seleção e avaliação dos indicadores do PromoSAT-OP*, versão 2.0. Ouro Preto: LiGA/UFOP, 2026. Disponível em https://promosatop.ufop.br.

Este protocolo diz como os indicadores do painel são escolhidos, classificados e avaliados. Ele é provisório: as notas foram atribuídas pela equipe do PromoSAT-OP e ainda não passaram por validação externa. O painel foi lançado em 15 de dezembro de 2026, e a validação com especialistas e atores locais já está em articulação.

## 1. Estrutura

Os indicadores estão organizados em seis cadeias de causa e efeito no modelo pressão-estado-resposta (PER). Em cada cadeia, a pressão mostra o que transforma o território, o estado mostra como ele está e a resposta mostra o que se faz a respeito. Desde a versão 2.0, cada cadeia parte de uma pergunta-chave sobre Ouro Preto, e os indicadores são escolhidos para respondê-la, não por estarem disponíveis:

| Cadeia | Pergunta-chave |
|---|---|
| Vegetação e biodiversidade | Estamos perdendo ecossistemas únicos, e o controle funciona? |
| Mineração | Sobre o que a mineração avança, e os passivos estão sendo resolvidos? |
| Território urbano | A cidade cresce onde deveria e protege quem mora em risco? |
| Água e saneamento | Os rios estão melhorando, e o saneamento avança no ritmo da lei? |
| Economia, finanças e bem-estar | A renda mineral vira bem-estar e capacidade futura, ou só dependência? |
| Patrimônio cultural | O conjunto protegido está sendo conservado, e a política funciona? |

Planos e programas sem meta mensurável publicada (planos de mobilidade e de habitação, revisão do plano de saneamento, Plano de Apoio à Diversificação Econômica) são acompanhados como contexto e só entram como indicador quando publicarem metas com prazo e linha de base. O cumprimento do prazo legal de revisão do Plano Diretor, que é mensurável, já é indicador.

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

- **Núcleo**: nota total de 8 ou mais, solidez conceitual 2, fonte e série com pelo menos 1. São os indicadores que resumem o estado do território.
- **Complementar**: tem dados, mas não cumpre alguma das condições do núcleo. Aparece no painel, com a mesma avaliação, mas não entra no resumo.
- **Em construção**: o dado ainda não existe ou não está no painel. Fica visível, como agenda, e não entra na avaliação.
- **Redundância**: quando dois ou mais indicadores do núcleo medem a mesma pressão, fica no núcleo o de maior nota total e, no empate, o de dados mais sólidos (maior soma de C3 e C4); os outros passam a complementares. Grupos atuais: área urbanizada, expansão por zona e nova área urbana em encostas; área minerada e mineração sobre vegetação nativa; desmatamento bruto e conversão de campos rupestres.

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
- `dados/cadeias_indicadores.csv`: perguntas-chave das cadeias.
- `dados/paisagem_mapbiomas_ouro_preto.csv`: fragmentação, conversões, revegetação de áreas mineradas e expansão urbana em encostas, calculadas pelo PromoSAT sobre o MapBiomas (Coleção 11) e o TOPODATA.
- `dados/indicadores_correspondencia.csv`: correspondência com o conjunto do relatório de 2022.

## 7. Limitações conhecidas

- As notas são um juízo da equipe, ainda sem validação externa.
- Sete indicadores do núcleo ainda não têm série anual no painel, sobretudo os de saneamento (falta incorporar a série do antigo SNIS) e os de risco.
- A coluna Resposta continua a mais fraca: vegetação, mineração, água e patrimônio não têm resposta no núcleo. O indicador mais esperado, a parte da supressão de vegetação que tem autorização, depende de as autorizações concedidas no licenciamento serem publicadas como polígonos.
- Vários indicadores novos (conversão de campos, área núcleo, mineração sobre vegetação nativa, áreas mineradas revegetadas, encostas) são cálculos do PromoSAT sobre o MapBiomas, ainda não validados em campo.
- A cadeia do patrimônio cultural ainda não tem indicador no núcleo. O indicador de pressão usa a Zona de Proteção Especial como aproximação do perímetro tombado. A pontuação no ICMS Patrimônio Cultural deve entrar assim que a série for extraída.

## Histórico

- 1.0 (dezembro de 2026): primeira versão. 28 indicadores em seis cadeias: 15 no núcleo, 8 complementares e 5 em construção.
- 2.0 (dezembro de 2026): perguntas-chave por cadeia; 10 indicadores novos (conversão de campos rupestres, área núcleo da vegetação, supressão autorizada, mineração sobre vegetação nativa, cavidades em áreas de lavra, áreas mineradas revegetadas, nova área urbana em encostas, revisão do Plano Diretor, contaminação por tóxicos, dependência fiscal da CFEM); núcleo a partir de 8 pontos; regra de redundância por grupos. 38 indicadores: 15 no núcleo, 17 complementares e 6 em construção.
