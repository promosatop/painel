/* Glossário: explica siglas e termos técnicos ao passar o mouse (ou tocar) e monta a lista completa na aba Sobre (#glossario).
   Para incluir um termo, acrescente uma linha em G: [nome exibido, expressão regular, definição]. */
(function(){
var G=[
 ['PER (Pressão–Estado–Resposta)',/\bPER\b|Pressão–Estado–Resposta/,'Modelo da OCDE que organiza os indicadores em três grupos: Pressão (o que transforma o território), Estado (como ele está) e Resposta (o que a sociedade e o poder público fazem).'],
 ['ADA',/\bADAs?\b/,'Área Diretamente Afetada: área que a empresa declara, no pedido de licença, que vai ocupar ou alterar com cavas, pilhas, barragens, estradas e outras estruturas. Há ADAs de pedidos concedidos, em análise e negados, e elas não provam que o terreno já foi ocupado.'],
 ['IQA',/\bIQA\b/,'Índice de Qualidade das Águas, calculado pelo Igam com nove parâmetros (oxigênio, coliformes, nutrientes, turbidez e outros). De 0 a 100: acima de 70 é bom; de 50 a 70, médio.'],
 ['IDHM',/\bIDHM\b/,'Índice de Desenvolvimento Humano Municipal: combina longevidade, educação e renda numa nota de 0 a 1. De 0,700 a 0,799 é desenvolvimento alto. O valor municipal mais recente é de 2010.'],
 ['Índice de envelhecimento',/índice de envelhecimento/i,'Número de pessoas com 65 anos ou mais para cada 100 crianças de até 14 anos.'],
 ['ZPAM',/\bZPAM\b/,'Zona de Proteção Ambiental: zona do zoneamento municipal de 2011 (Lei Complementar nº 93/2011) em que a ocupação é restrita para proteger matas, nascentes e encostas.'],
 ['Antropizado',/antropizad[ao]s?/i,'Área transformada pela ação humana, como agropecuária, silvicultura, mineração e cidades. É o contrário de área natural.'],
 ['Vegetação nativa',/vegetação nativa/i,'Florestas, savanas, campos e afloramentos rochosos naturais, inclusive vegetação em regeneração, segundo as classes do MapBiomas.'],
 ['CFEM',/\bCFEM\b/,'Compensação Financeira pela Exploração Mineral: valor pago pelas mineradoras sobre a venda do minério e repartido entre a União (10%), o estado (15%), o município produtor (60%) e municípios afetados (15%).'],
 ['UC (unidade de conservação)',/\bUCs?\b|unidades? de conservação/i,'Área protegida criada por lei (Lei nº 9.985/2000). Nas de proteção integral só se admite uso indireto, como pesquisa e visitação; nas de uso sustentável, o uso direto é permitido com regras.'],
 ['RPPN',/\bRPPNs?\b/,'Reserva Particular do Patrimônio Natural: unidade de conservação criada em terra privada, por iniciativa do proprietário, em caráter perpétuo.'],
 ['Silvicultura',/silvicultura/i,'Plantio de árvores para produção, sobretudo eucalipto e pinus.'],
 ['Mosaico de usos',/mosaicos? de usos|agricultura e mosaico/i,'Áreas agropecuárias em que o satélite não consegue separar pasto de lavoura.'],
 ['Desmatamento bruto',/desmatamento bruto/i,'Toda vegetação nativa convertida em outro uso no período, sem descontar o que se regenerou.'],
 ['Zoneamento',/zoneamento/i,'Divisão do território municipal em zonas com regras próprias de uso e ocupação do solo. Em Ouro Preto, vale o zoneamento da Lei Complementar nº 93/2011.'],
 ['SLA',/\bSLA\b/,'Sistema de Licenciamento Ambiental de Minas Gerais, em uso desde 2019, onde ficam os pedidos de licença ambiental estadual e os estudos entregues pelas empresas. Licenças mais antigas estão em outros sistemas.'],
 ['ANM',/\bANM\b/,'Agência Nacional de Mineração: órgão federal que concede e fiscaliza os direitos de pesquisa e de lavra de minérios.'],
 ['Lavra',/\blavra\b/i,'Extração do minério. A concessão de lavra é o título da ANM que autoriza extrair.'],
 ['Supressão de vegetação',/supressão de vegetação/i,'Corte de vegetação nativa autorizado pelo órgão ambiental, no caso de Minas Gerais o IEF.'],
 ['Outorga',/outorgas?/i,'Autorização do Igam para usar água de rios ou poços, por exemplo para captação ou barramento.'],
 ['Dano potencial alto',/dano potencial/i,'Classificação de barragens pelo estrago que causariam se rompessem (vidas, ambiente, economia). Não mede a chance de rompimento.'],
 ['Foco de calor',/focos? de calor/i,'Ponto em que um satélite detectou temperatura típica de fogo ativo no momento da passagem. Não equivale à área queimada.'],
 ['MapBiomas',/MapBiomas/,'Rede de universidades, ONGs e empresas que produz mapas anuais de cobertura e uso da terra do Brasil desde 1985, a partir de imagens de satélite.'],
 ['IDE-Sisema',/IDE-Sisema/,'Infraestrutura de Dados Espaciais do Sistema Estadual de Meio Ambiente de Minas Gerais, que publica mapas oficiais como licenças, barragens e unidades de conservação.'],
 ['SINISA',/\bSINISA\b/,'Sistema Nacional de Informações em Saneamento Básico, que substituiu o SNIS.'],
 ['SICONFI',/\bSICONFI\b/,'Sistema do Tesouro Nacional que reúne receitas e despesas declaradas pelos municípios.'],
 ['Mann-Kendall',/Mann-Kendall/,'Teste estatístico que indica se uma série de anos tem tendência de alta ou de queda que não se explica pelo acaso.'],
 ['Inclinação de Sen',/inclinação de Sen/i,'Variação média por ano numa série, calculada de forma pouco sensível a valores extremos.'],
 ['Gini',/\b(índice de )?Gini\b/i,'Medida de desigualdade de renda que vai de 0 (todos ganham igual) a 1 (uma só pessoa concentra toda a renda). O PromoSAT-OP calcula o Gini a partir das faixas de rendimento do Censo 2022.'],
 ['Setor censitário',/setor(es)? censitários?/i,'Menor unidade territorial do Censo do IBGE, com algumas centenas de domicílios, desenhada para ser percorrida por um recenseador. O painel usa os setores de Ouro Preto do Censo 2022.'],
 ['Renda do responsável',/renda (mediana |média )?do responsável/i,'Rendimento mensal da pessoa responsável pelo domicílio, como o IBGE publica por setor censitário. Não é a renda per capita da família.'],
 ['Negros (pretos e pardos)',/\bnegr[oa]s\b/i,'Soma das pessoas que se declaram pretas e pardas no Censo, como fazem o IBGE e o Estatuto da Igualdade Racial.'],
 ['Índice de dissimilaridade',/índice de dissimilaridade/i,'Medida de segregação: a porcentagem de um grupo que precisaria mudar de setor para que dois grupos ficassem distribuídos igualmente pelo território. Vai de 0 (nenhuma segregação) a 100.'],
 ['Mediana',/\bmedianas?\b/i,'Valor do meio de uma lista ordenada: metade dos casos fica acima e metade abaixo. É menos distorcida por valores extremos do que a média.'],
 ['Suscetibilidade a deslizamentos',/suscetibilidade a (deslizamentos|movimentos de massa)/i,'Propensão natural de um terreno a deslizar, pelo relevo, pelo solo e pela geologia, segundo o Serviço Geológico do Brasil. Não é o mesmo que risco: o risco depende também de haver pessoas e construções no local.'],
 ['Zona de autossalvamento (ZAS)',/zonas? de autossalvamento|\bZAS\b/i,'Trecho do vale abaixo de uma barragem onde, se ela rompesse, não haveria tempo para o socorro chegar: a população precisa sair por conta própria, pelas rotas de fuga do PAE.'],
 ['PAE',/\bPAEs?\b/,'Plano de Ação de Emergência: documento obrigatório para todas as barragens de rejeitos de mineração e para outras de dano potencial médio ou alto, com mapas de inundação, rotas de fuga e procedimentos de alerta.'],
 ['Pluviômetro',/pluviômetros?/i,'Aparelho que mede a chuva em milímetros: 1 mm equivale a 1 litro de água por metro quadrado. O Cemaden mantém pluviômetros automáticos em Ouro Preto, que transmitem os dados ao vivo.'],
 ['Autorização de pesquisa',/autorizaç(ão|ões) de pesquisa/i,'Fase de um processo na ANM em que a empresa pode estudar a jazida, mas ainda não pode explorá-la comercialmente.'],
 ['Requerimento (ANM)',/requerimentos? de (pesquisa|lavra)/i,'Pedido protocolado na ANM que ainda aguarda decisão: de pesquisa, para estudar a área, ou de lavra, para explorá-la.'],
 ['Concessão de lavra',/concess(ão|ões) de lavra/i,'Título da ANM que autoriza a exploração comercial de uma jazida. A mina ainda depende do licenciamento ambiental para operar.'],
 ['Cavidade natural',/cavidades? naturais?/i,'Caverna, gruta, abrigo ou lapa formada naturalmente na rocha. É bem da União e tem proteção legal, conforme o grau de relevância.'],
 ['CANIE',/\bCANIE\b/,'Cadastro Nacional de Informações Espeleológicas, mantido pelo CECAV/ICMBio, que reúne as cavidades naturais conhecidas no país.'],
 ['APP',/\bAPPs?\b/,'Área de Preservação Permanente: faixas protegidas pelo Código Florestal, como margens de rios, entorno de nascentes, topos de morro e encostas muito íngremes.'],
 ['Reserva legal',/reservas? lega(l|is)/i,'Parte de cada imóvel rural que deve manter vegetação nativa, pelo Código Florestal. Fora da Amazônia Legal, é 20% do imóvel.'],
 ['CAR',/\bCAR\b/,'Cadastro Ambiental Rural: registro obrigatório e autodeclarado dos imóveis rurais, com APPs, reservas legais e vegetação. Os dados ainda passam por análise do órgão ambiental.'],
 ['Tombamento',/tombamentos?|perímetros? tombados?/i,'Proteção legal de um bem ou conjunto de valor histórico, artístico ou paisagístico. Em Ouro Preto há tombamentos federal (Iphan), estadual (Iepha) e municipal, cada um com seu perímetro.'],
 ['Bem inventariado',/bens? inventariados?/i,'Bem cultural registrado no inventário do patrimônio. Ainda não é tombado, mas tem valor reconhecido e pede cuidado em reformas e demolições.'],
 ['Zonas do zoneamento de 2011',/\bZ(A|AR|PE|DE|IE|IM)\d?\b/,'Zonas da Lei Complementar nº 93/2011: ZA (adensamento), ZAR (adensamento restrito), ZPE (proteção especial), ZPAM (proteção ambiental), ZIE (intervenção especial), ZDE (desenvolvimento educacional) e ZIM (interesse mineral).'],
 ['LOA',/\bLOA\b/,'Lei Orçamentária Anual: o orçamento que a Câmara aprova para o ano seguinte, com as receitas previstas e as despesas autorizadas.'],
 ['Dotação',/dotaç(ão|ões)/i,'Valor autorizado para uma ação no orçamento. A dotação inicial da LOA pode mudar ao longo do ano, com créditos adicionais e remanejamentos.'],
 ['Empenhado, liquidado e pago',/empenhad[oa]s?|empenhos?\b|liquidad[oa]s?/i,'As etapas da despesa pública. Empenhado é o valor reservado para um compromisso; liquidado, o que foi entregue e conferido; pago, o que de fato saiu do caixa.'],
 ['PPA',/\bPPA\b/,'Plano Plurianual: o planejamento de quatro anos dos programas e metas da Prefeitura, aprovado por lei.'],
 ['Indicação',/indicaç(ão|ões)/i,'Pedido formal de um vereador à Prefeitura para uma obra ou um serviço. É uma sugestão: não obriga o Executivo a atender.'],
 ['Cemaden',/\bCemaden\b/,'Centro Nacional de Monitoramento e Alertas de Desastres Naturais, do Ministério da Ciência, Tecnologia e Inovação.'],
 ['CNEFE',/\bCNEFE\b/,'Cadastro Nacional de Endereços para Fins Estatísticos, do IBGE: a lista de endereços visitados no Censo. O painel a usa na busca e para localizar as ruas de cada bairro.'],
 ['IPS',/\bIPS\b/,'Índice de Progresso Social: mede a qualidade de vida com dezenas de indicadores sociais e ambientais, sem usar a renda. O IPS Brasil compara todos os municípios do país.'],
 ['Iphan',/\bIphan\b/,'Instituto do Patrimônio Histórico e Artístico Nacional, responsável pelo tombamento federal de Ouro Preto, Patrimônio Mundial desde 1980.'],
 ['Iepha',/\bIepha\b/,'Instituto Estadual do Patrimônio Histórico e Artístico de Minas Gerais, responsável pelos tombamentos estaduais.'],
 ['Área queimada',/áreas? queimadas?/i,'Área atingida pelo fogo, mapeada em imagens de satélite pelo MapBiomas Fogo. É diferente de foco de calor, que é só um ponto quente detectado num momento.'],
 ['Vegetação secundária',/vegetação secundária|regeneraç(ão|ões)/i,'Vegetação que voltou a crescer numa área já desmatada. Leva décadas para recuperar a estrutura e a biodiversidade da vegetação original.'],
 ['DRSAI',/\bDRSAI\b|doenças ligadas ao saneamento/i,'Doenças relacionadas ao saneamento ambiental inadequado: diarreias, leptospirose, esquistossomose, dengue, helmintíases e outras doenças que se espalham pela falta de esgoto, água tratada, drenagem ou coleta de lixo.'],
 ['DCNT',/\bDCNT\b|doenças crônicas/i,'Doenças crônicas não transmissíveis: doenças do coração e da circulação, cânceres, diabetes e doenças respiratórias crônicas. A morte por elas antes dos 70 anos é chamada de prematura e é meta dos ODS.'],
 ['Crimes violentos',/crimes? violentos?/i,'Indicador oficial da Sejusp-MG que soma 13 naturezas de crime, como homicídios tentados e consumados, roubos, extorsões, sequestros e estupros.'],
 ['SIM e SIH',/\bSIM\b|\bSIH\b/,'Sistemas do SUS: o SIM registra todos os óbitos a partir das declarações de óbito; o SIH registra as internações pagas pelo SUS. Os dados são publicados pelo DATASUS.'],
 ['Geração distribuída',/geração distribuída/i,'Energia produzida perto de onde é consumida, em geral por painéis solares em telhados, ligados à rede da distribuidora. O que sobra vira crédito na conta de luz.'],
 ['CO₂ equivalente',/CO₂ equivalente|CO2e|CO₂e/i,'Unidade que soma todos os gases de efeito estufa (gás carbônico, metano, óxido nitroso e outros) convertidos no efeito de aquecimento equivalente ao do gás carbônico.'],
 ['GBIF',/\bGBIF\b/,'Plataforma internacional que reúne registros de ocorrência de espécies de museus, herbários, pesquisas e aplicativos de observação de cidadãos.'],
 ['IDSC-BR',/\bIDSC-BR\b/,'Índice de Desenvolvimento Sustentável das Cidades, do Instituto Cidades Sustentáveis. Avalia todos os municípios brasileiros com 100 indicadores dos 17 Objetivos de Desenvolvimento Sustentável da ONU, em notas de 0 a 100.'],
 ['Triangulação',/\btriangula(ção|r)\b/i,'Olhar a mesma pergunta por métodos diferentes. Quando métodos com fundamentos distintos chegam à mesma conclusão, ela é mais confiável do que a de um índice único.'],
 ['Endêmica',/\bend[êe]mic[ao]s?\b/i,'Espécie que só existe naturalmente numa região. Uma espécie endêmica de Ouro Preto não é conhecida em nenhum outro lugar do mundo, o que torna sua conservação no município decisiva.'],
 ['Lista Vermelha',/Lista Vermelha|\bIUCN\b|listas? naciona(l|is) de (outubro de )?2026/,'Avaliação do risco de extinção das espécies. A da IUCN é global; o Brasil tem listas oficiais próprias, atualizadas em 2026 pelo Ministério do Meio Ambiente. Categorias de ameaça: criticamente em perigo (CR), em perigo (EN) e vulnerável (VU).'],
 ['Índice de dependência da mineração',/índice de dependência da mineração/i,'Indicador proposto pelo PromoSAT-OP que combina quatro medidas (CFEM na receita da Prefeitura, massa salarial da indústria extrativa, minérios nas exportações e concentração do emprego), de 0 a 100, comparando sete municípios mineradores.'],
 ['Herfindahl',/Herfindahl/i,'Índice de concentração: soma dos quadrados das participações de cada setor no emprego. Vai de perto de 0 (emprego espalhado por muitos setores) a 100 (todo o emprego em um setor só).'],
 ['RAIS',/\bRAIS\b|Relação Anual de Informações Sociais/,'Relação Anual de Informações Sociais: registro do Ministério do Trabalho e Emprego em que os empregadores, públicos e privados, declaram todo ano os seus empregados e quanto pagaram a eles. Conta vínculos, não pessoas: quem tem dois empregos aparece duas vezes. Não inclui trabalho informal, autônomos nem lucros de donos de empresas.'],
 ['Massa salarial',/massa salarial/i,'Soma de todos os salários e remunerações pagos aos trabalhadores formais num período.'],
 ['Balneabilidade',/balneabilidade/i,'Qualidade da água para banho e mergulho, medida pela presença de bactérias fecais. Muda com a chuva: um ponto próprio pode ficar impróprio depois de um temporal.'],
 ['Escherichia coli e coliformes',/\bE\. coli\b|coliformes/i,'Bactérias do intestino de pessoas e animais. A Escherichia coli na água indica contaminação por fezes, em geral por esgoto sem tratamento.'],
 ['Turbidez',/turbidez/i,'Medida de quanto a água está turva, por causa de partículas como argila e areia. Sobe com a chuva, a erosão e o lançamento de sedimentos. A unidade é UNT.'],
 ['Classe do rio',/classe do rio/i,'Categoria de qualidade exigida para cada trecho de rio, conforme os usos previstos para a água, como abastecimento, irrigação e lazer. Cada classe tem limites próprios para poluentes.'],
 ['Sub-bacia',/sub-bacias?/i,'Parte de uma bacia hidrográfica: a área em que toda a chuva escorre para um mesmo rio ou córrego. O painel divide o município em 23.'],
 ['PM2,5, PM10 e PTS',/\bPM2,5|\bPM10\b|\bPTS\b|partículas finas/i,'Medidas de poeira e fumaça no ar, pelo tamanho das partículas. PTS são as partículas totais em suspensão; PM10, as de até 10 micrômetros; PM2,5, as mais finas, que chegam ao fundo dos pulmões e fazem mais mal à saúde.'],
 ['Amplitude térmica',/amplitudes? térmicas?/i,'Diferença entre a temperatura mais alta e a mais baixa do mesmo dia.'],
 ['Umidade relativa do ar',/umidade relativa|umidade do ar/i,'Quanto vapor de água o ar tem, em relação ao máximo que consegue guardar naquela temperatura. Quando chega a 100%, o vapor começa a virar gotas.'],
 ['PMRR e setores de risco',/\bPMRR\b|setores de risco|Plano Municipal de Redução de Riscos?/i,'O Plano Municipal de Redução de Riscos identifica as áreas ocupadas sujeitas a deslizamento e as intervenções necessárias. Cada setor recebe um grau: R1 (baixo), R2 (médio), R3 (alto) ou R4 (muito alto).'],
 ['Situação de emergência',/situação de emergência/i,'Reconhecimento oficial, por decreto, de que um desastre causou danos que a Prefeitura não consegue enfrentar só com os meios normais. Facilita o socorro, as obras urgentes e o pedido de recursos.'],
 ['Nível de emergência da barragem',/níve(l|is) de emergência/i,'Escala da ANM, de 1 a 3. No nível 1 há um problema que pode comprometer a segurança; no 2, as medidas tomadas não o controlaram ou a estabilidade está mais baixa; no 3, a ruptura é inevitável, já está ocorrendo ou a estabilidade está abaixo do mínimo.'],
 ['Barragem a montante',/alteadas? a montante|barragens? a montante/i,'Barragem que cresce em degraus apoiados sobre o próprio rejeito depositado. É o método das barragens que romperam em Mariana (2015) e Brumadinho (2019). Foi proibido em Minas Gerais em 2019 e no Brasil em 2020.'],
 ['Descaracterização',/descaracteriza(ç(ão|ões)|d[ao]s?)/i,'Obras para que uma barragem deixe de funcionar como barragem, com a retirada ou a estabilização do rejeito. É obrigatória para as barragens a montante.'],
 ['Rejeito',/\brejeitos?\b/i,'O que sobra do minério depois do beneficiamento: em geral uma lama ou areia fina, guardada em barragens, em cavas ou, depois de filtrada, em pilhas.'],
 ['PLAMSAB',/\bPLAMSAB\b/,'Revisão do Plano Municipal de Saneamento Básico de Ouro Preto, com metas e custos para água, esgoto, drenagem e resíduos. O plano anterior é de 2013.'],
 ['Estudos do licenciamento (EIA/RIMA e outros)',/\bEIA\b|\bRIMA\b|estudos (do|de) licenciamento/i,'Documentos que a empresa contrata e entrega ao Estado para pedir a licença. Os maiores empreendimentos fazem o Estudo de Impacto Ambiental (EIA) e o seu resumo público, o RIMA; os menores, estudos mais simples, como o Relatório Ambiental Simplificado (RAS).'],
 ['LAS, LAC e LAT',/\bLA[SCT]\b/,'Modalidades da licença ambiental em Minas Gerais. Na simplificada (LAS), há uma etapa só, por cadastro ou por relatório. Na concomitante (LAC), duas ou três licenças saem juntas. Na trifásica (LAT), as licenças prévia, de instalação e de operação saem uma depois da outra.'],
 ['DN Copam 217/2017',/DN Copam (nº )?217/,'Norma do Conselho Estadual de Política Ambiental que define quais atividades precisam de licença estadual em Minas Gerais e em que modalidade. Suas listas, de A a H, agrupam as atividades; a A é a da mineração.'],
 ['Agricultura familiar',/agricultura familiar|agricultores familiares/i,'Produção em terra de até quatro módulos fiscais, com trabalho principalmente da família, que também dirige o negócio e tira dele parte da renda. A definição está na Lei 11.326/2006.'],
  ['Módulo fiscal',/módulos? fisca(l|is)/i,'Medida de terra, em hectares, que muda de um município para outro e serve para classificar o tamanho dos imóveis rurais. Em Ouro Preto, um módulo tem 20 hectares.'],
  ['PAM e PPM',/\bPAM\b|\bPPM\b/,'Produção Agrícola Municipal e Pesquisa da Pecuária Municipal, do IBGE. Estimam todo ano o que cada município produz, com base em técnicos e entidades locais.'],
  ['POF',/\bPOF\b/,'Pesquisa de Orçamentos Familiares, do IBGE. Mostra o que as famílias compram e quanto gastam. A última com resultados usados aqui é a de 2017-2018.'],
  ['Copam',/\bCopam\b/,'Conselho Estadual de Política Ambiental de Minas Gerais. Reúne governo, empresas e sociedade e decide, em câmaras técnicas, os licenciamentos de maior porte e potencial poluidor.'],
 ['Audiência pública',/audiências? públicas?/i,'Reunião aberta em que um projeto é apresentado e a população pode perguntar, criticar e sugerir antes da decisão. O que é dito fica registrado no processo, mas não obriga o órgão a negar a licença.'],
 ['Estudo de Impacto de Vizinhança',/Estudos? de Impacto de Vizinhança/i,'Estudo que mostra os efeitos de um empreendimento no entorno, como trânsito, ruído e paisagem. Em Ouro Preto, é votado pelo Compurb.'],
 ['Quórum',/\bquórum\b/i,'Número mínimo de participantes para uma reunião valer. Sem quórum, o conselho não pode votar.'],
 ['Semad, Feam, IEF e Igam',/\bSemad\b|\bFeam\b|\bIEF\b|\bIgam\b|\bIGAM\b/,'Os órgãos ambientais de Minas Gerais. A Semad é a secretaria; a Feam cuida do licenciamento e do controle da poluição; o IEF, das florestas e das unidades de conservação; e o Igam, das águas.'],
 ['Guia de utilização',/guias? de utilização/i,'Autorização excepcional da ANM para extrair uma quantidade limitada de minério antes da concessão de lavra.'],
 ['Espeleologia',/espeleologia|espeleológic[ao]s?/i,'Estudo das cavernas, grutas, lapas e abrigos naturais. Minas antigas, abertas por pessoas, não são cavernas: ficam no tema Arqueologia.'],
 ['Relevância de uma caverna',/grau de relevância|por relevância|relevância (proposta|máxima)|relevância e impacto/i,'Classificação em máxima, alta, média ou baixa, conforme a importância da caverna para a natureza, a ciência e a cultura. Define se a caverna pode sofrer impacto e que compensação é exigida.'],
 ['Canga',/\bcangas?\b/i,'Crosta dura e rica em ferro que cobre o topo de serras do Quadrilátero Ferrífero. Abriga plantas raras e cavernas e ajuda a água da chuva a se infiltrar. Costuma ficar sobre o minério de ferro.'],
 ['Campo rupestre',/campos? rupestres?/i,'Vegetação baixa que cresce sobre rochas e solos rasos no alto das serras, com muitas espécies que não existem em outro lugar.'],
 ['Quadrilátero Ferrífero',/Quadrilátero Ferrífero/i,'Região do centro de Minas Gerais, rica em ferro e ouro, onde fica Ouro Preto. Concentra parte importante da mineração de ferro do país.'],
 ['Espécie exótica',/\bexótic[ao]s?\b/i,'Espécie que vive fora da sua área natural, em geral trazida por pessoas. Algumas se espalham e prejudicam as nativas: são as exóticas invasoras.'],
 ['PMMA',/\bPMMA\b|Plano Municipal da Mata Atlântica|Plano da Mata Atlântica/,'Plano Municipal de Conservação e Recuperação da Mata Atlântica, aprovado pelo CODEMA em março de 2025. Reúne diagnóstico, áreas prioritárias e ações para conservar e recuperar a vegetação.'],
 ['Plano de manejo',/planos? de manejo/i,'Documento que define as zonas e as regras de uso de uma unidade de conservação. Sem ele, não fica claro o que pode ou não ser feito na área.'],
 ['Sítio arqueológico',/sítios? arqueológicos?/i,'Lugar com vestígios da vida de pessoas no passado, como ruínas, ferramentas, cerâmica ou pinturas. É protegido por lei federal, e a escavação depende de autorização do Iphan.'],
 ['SICG',/\bSICG\b/,'Sistema Integrado de Conhecimento e Gestão, do Iphan, onde estão cadastrados os bens culturais e os sítios arqueológicos do país.'],
 ['Resgate arqueológico',/resgate arqueológico|"Resgate"/i,'Retirada e estudo dos vestígios antes de uma obra, com autorização do Iphan. O material vai para uma instituição de guarda.'],
 ['Pré-colonial',/pré-coloniai?s?/i,'Do período anterior à colonização portuguesa. São os vestígios dos povos que já viviam na região.'],
 ['Sarilho',/sarilhos?/i,'Poço aberto pelos mineradores de ouro, que levava às galerias. O nome vem do cilindro com corda e manivela usado para subir o material.'],
 ['Bem registrado',/bens? registrados?/i,'Bem imaterial reconhecido oficialmente, como festas, saberes e ofícios. É o equivalente do tombamento para o que não é construção nem objeto.'],
 ['Dossiê de tombamento',/dossiês?/i,'Estudo que justifica o tombamento: conta a história do bem, descreve o que deve ser protegido e define o perímetro.'],
 ['Patrimônio Mundial',/Patrimônio Mundial/,'Lista da Unesco com lugares de valor excepcional para a humanidade. Ouro Preto foi o primeiro sítio brasileiro incluído, em 1980.'],
 ['Zona núcleo',/zonas? núcleo/i,'Área principal de um sítio do Patrimônio Mundial, onde estão os bens que justificam o título. Em Ouro Preto, tem 167,8 hectares.'],
 ['Icomos',/\bIcomos\b/,'Conselho Internacional de Monumentos e Sítios, que reúne especialistas e assessora a Unesco na avaliação do patrimônio cultural.'],
 ['ICMS Patrimônio Cultural',/ICMS Patrimônio Cultural/,'Parte do ICMS que Minas Gerais reparte entre os municípios conforme as ações comprovadas de proteção do patrimônio. A pontuação é feita pelo Iepha.'],
 ['Zona de amortecimento',/zonas? de amortecimento/i,'Faixa em volta de uma área protegida, como um sítio do Patrimônio Mundial ou uma unidade de conservação, com regras para que o entorno não a prejudique.'],
 ['IDE-OP',/\bIDE-OP\b|IDE Ouro Preto/,'Infraestrutura de Dados Espaciais de Ouro Preto: o portal de mapas da Prefeitura, com bairros, zoneamento, tombamentos e setores de risco.'],
 ['Carijó',/\bcarijós?\b/i,'Nome dado, nos documentos do século 18, a indígenas escravizados. Era um termo usado pelos colonizadores, e não o nome do povo de cada pessoa.'],
 ['Crioulo (registros históricos)',/\bcrioulos?\b/i,'Nos registros da escravidão, pessoa negra nascida no Brasil. O termo é usado aqui só ao citar esses documentos.'],
 ['Ideb',/\bIdeb\b/i,'Índice de Desenvolvimento da Educação Básica, do Inep. Combina a aprovação dos alunos com as notas em português e matemática, de 0 a 10, a cada dois anos.'],
 ['CNES',/\bCNES\b/,'Cadastro Nacional de Estabelecimentos de Saúde, do Ministério da Saúde: a lista de hospitais, postos, clínicas e consultórios do país.'],
 ['CEMPRE',/\bCEMPRE\b|Cadastro Central de Empresas/,'Cadastro Central de Empresas, do IBGE: conta as empresas e outras organizações com CNPJ, as pessoas ocupadas nelas e os salários. O método mudou em 2022, e a série nova não se compara diretamente com a antiga.'],
 ['Trabalho informal',/\binforma(l|is|lidade)\b/i,'Trabalho sem carteira assinada ou por conta própria sem CNPJ. Não aparece na RAIS nem no Cadastro Central de Empresas; o Censo é a fonte que o mostra por município.'],
 ['PIB',/\bPIB\b/,'Produto Interno Bruto: o valor de tudo o que é produzido num lugar em um ano. O PIB por habitante mede a riqueza gerada no município, não a renda de quem mora nele.'],
 ['Valor adicionado',/valor adicionado/i,'O que cada setor acrescenta à economia: o valor do que produziu menos o que gastou com insumos. Serve para comparar o peso da indústria, dos serviços, do setor público e da agropecuária.'],
 ['IPCA',/\bIPCA\b/,'Índice Nacional de Preços ao Consumidor Amplo, do IBGE: a inflação oficial. O painel o usa para comparar valores de anos diferentes em reais do mesmo ano.'],
 ['Receita corrente',/receita corrente( líquida)?/i,'Dinheiro que entra regularmente na Prefeitura, como impostos, repasses e CFEM, sem contar empréstimos e venda de bens. A receita corrente líquida desconta deduções previstas em lei e serve de base para limites de gasto.'],
 ['FPM',/\bFPM\b/,'Fundo de Participação dos Municípios: parte dos impostos federais repassada às prefeituras, conforme a população.'],
 ['ICMS Ecológico',/ICMS Ecológico/i,'Parte do ICMS que o Estado distribui aos municípios por critérios ambientais, como unidades de conservação, tratamento de esgoto e destinação do lixo.'],
 ['IEGM',/\bIEGM\b/,'Índice de Efetividade da Gestão Municipal, dos tribunais de contas. Avalia áreas como planejamento, saúde, educação e meio ambiente, com faixas de A (a melhor) a C, a partir de questionários respondidos pelas prefeituras.'],
 ['Capag',/\bCapag\b/i,'Capacidade de Pagamento: nota do Tesouro Nacional para a situação fiscal de estados e municípios. Influencia o acesso a empréstimos com garantia da União.'],
 ['CODEMA',/\bCODEMA\b/i,'Conselho Municipal de Desenvolvimento Ambiental: reúne o poder público e a sociedade para decidir e opinar sobre a política ambiental do município.'],
 ['Boxplot, P10 e P90',/boxplots?|\bP10\b|\bP90\b/i,'O boxplot é o gráfico que mostra como os valores de um grupo se espalham. A caixa traz a metade do meio; o traço, a mediana. P10 e P90 são os valores abaixo dos quais estão 10% e 90% do grupo.'],
 ['Amostra do Censo',/resultados da amostra|Censo 2022, amostra|estimativa por amostra/i,'Parte dos domicílios que responde ao questionário mais longo do Censo, com perguntas sobre renda e trabalho. Os resultados são estimativas, com margem de erro maior nos grupos pequenos.'],
 ['SIDRA',/\bSIDRA\b/,'Sistema do IBGE para consultar tabelas de censos e pesquisas. O número da tabela citado no painel permite refazer a consulta.'],
 ['SEEG',/\bSEEG\b/,'Sistema de Estimativas de Emissões e Remoções de Gases de Efeito Estufa, do Observatório do Clima. Estima as emissões por município e por setor.'],
 ['Matriz de convergência',/matriz de convergência/i,'Quadro do PromoSAT-OP que compara, tema por tema, o que cada método de avaliação conclui, e mostra onde eles concordam e onde divergem.'],
 ['Donut (pisos e tetos)',/\bdonut\b/i,'Modelo da economista Kate Raworth: uma cidade é sustentável quando ninguém fica abaixo dos pisos sociais, como saúde e moradia, e o território não passa dos tetos ecológicos, como emissões e desmatamento.'],
 ['GEM-15 (modelo de terreno)',/GEM-15|modelo digital de terreno/i,'Mapa de altitudes do Google com um valor a cada 15 metros, sem prédios nem árvores. O painel o usa na vista 3D, nas bacias e no traçado dos córregos.'],
 ['Fragmentação',/fragmentaç(ão|ões)|fragmentos de vegetação/i,'Divisão da vegetação nativa em manchas menores e isoladas. Quanto mais fragmentos pequenos, menor a capacidade de abrigar espécies e de resistir ao fogo e à seca.']
];
/* tema de cada termo (cor e grupo na lista) e onde ele aparece no painel */
var GR=[['natureza','Natureza e uso da terra','#2E7D32'],['agua','Água, ar e riscos','#B83A1E'],['mineracao','Mineração e licenciamento','#9A5B1E'],['territorio','Território e patrimônio','#6A4C9C'],['sociedade','Sociedade e desigualdade','#A8326E'],['gestao','Economia, orçamento e participação','#C2531B'],['metodos','Fontes e métodos','#5f5b55']];
var META={
 'Amplitude térmica':['agua','clima'],'Umidade relativa do ar':['agua','clima'],
 'Balneabilidade':['agua','atrativos'],'Escherichia coli e coliformes':['agua','bacias'],'Turbidez':['agua','bacias'],'Classe do rio':['agua','bacias'],'Sub-bacia':['agua','bacias'],'PM2,5, PM10 e PTS':['agua','ar'],'PMRR e setores de risco':['agua','riscos'],'Situação de emergência':['agua','riscos'],'Nível de emergência da barragem':['agua','riscos'],'Barragem a montante':['agua','riscos'],'Descaracterização':['agua','riscos'],'PLAMSAB':['agua','saneamento'],
 'Rejeito':['mineracao','mineracao'],'Guia de utilização':['mineracao','mineracao'],'Estudos do licenciamento (EIA/RIMA e outros)':['mineracao','licenciamento'],'LAS, LAC e LAT':['mineracao','licenciamento'],'DN Copam 217/2017':['mineracao','licenciamento'],'Semad, Feam, IEF e Igam':['mineracao','licenciamento'],'Agricultura familiar':['gestao','campo'],'Módulo fiscal':['territorio','campo'],'PAM e PPM':['gestao','campo'],'POF':['gestao','campo'],'Copam':['mineracao','decisoes'],'Audiência pública':['mineracao','decisoes'],'Estudo de Impacto de Vizinhança':['territorio','decisoes'],'Quórum':['territorio','decisoes'],
 'Espeleologia':['natureza','espeleologia'],'Relevância de uma caverna':['natureza','espeleologia'],'Canga':['natureza','biodiversidade'],'Campo rupestre':['natureza','biodiversidade'],'Quadrilátero Ferrífero':['natureza','biodiversidade'],'Espécie exótica':['natureza','biodiversidade'],'PMMA':['natureza','vegetacao'],'Plano de manejo':['natureza','vegetacao'],
 'Sítio arqueológico':['territorio','arqueologia'],'SICG':['territorio','arqueologia'],'Resgate arqueológico':['territorio','arqueologia'],'Pré-colonial':['territorio','arqueologia'],'Sarilho':['territorio','arqueologia'],'Dossiê de tombamento':['territorio','arqueologia'],'Bem registrado':['territorio','patrimonio'],'Patrimônio Mundial':['territorio','patrimonio'],'Zona de amortecimento':['territorio','patrimonio'],'Zona núcleo':['territorio','patrimonio'],'Icomos':['territorio','patrimonio'],'ICMS Patrimônio Cultural':['territorio','patrimonio'],'IDE-OP':['metodos','mapa'],
 'Ideb':['sociedade','qualidade'],'CNES':['sociedade','bairros'],'CEMPRE':['gestao','economia'],'Trabalho informal':['gestao','economia'],'PIB':['gestao','economia'],'Valor adicionado':['gestao','economia'],'IPCA':['gestao','financas'],'Receita corrente':['gestao','financas'],'FPM':['gestao','financas'],'ICMS Ecológico':['gestao','saneamento'],'IEGM':['gestao','financas'],'Capag':['gestao','financas'],'CODEMA':['gestao','vegetacao'],
 'Boxplot, P10 e P90':['metodos','salarios'],'Amostra do Censo':['metodos','economia'],'SIDRA':['metodos','populacao'],'SEEG':['natureza','energia'],'Matriz de convergência':['metodos','avaliacao'],'Donut (pisos e tetos)':['metodos','avaliacao'],'GEM-15 (modelo de terreno)':['metodos','bacias'],
 'Antropizado':['natureza','vegetacao'],'Vegetação nativa':['natureza','vegetacao'],'UC (unidade de conservação)':['natureza','vegetacao'],'RPPN':['natureza','vegetacao'],'Silvicultura':['natureza','vegetacao'],'Mosaico de usos':['natureza','vegetacao'],'Desmatamento bruto':['natureza','vegetacao'],'Supressão de vegetação':['natureza','vegetacao'],'APP':['natureza','vegetacao'],'Reserva legal':['natureza','vegetacao'],'CAR':['natureza','vegetacao'],'Vegetação secundária':['natureza','vegetacao'],'Fragmentação':['natureza','vegetacao'],'Cavidade natural':['natureza','espeleologia'],'CANIE':['natureza','espeleologia'],
 'IQA':['agua','saneamento'],'Outorga':['agua','saneamento'],'SINISA':['agua','saneamento'],'Dano potencial alto':['agua','riscos'],'Foco de calor':['agua','riscos'],'Suscetibilidade a deslizamentos':['agua','riscos'],'Zona de autossalvamento (ZAS)':['agua','riscos'],'PAE':['agua','riscos'],'Pluviômetro':['agua','riscos'],'Cemaden':['agua','riscos'],'Área queimada':['agua','riscos'],
 'ADA':['mineracao','licenciamento'],'CFEM':['mineracao','mineracao'],'SLA':['mineracao','licenciamento'],'ANM':['mineracao','mineracao'],'Lavra':['mineracao','mineracao'],'Autorização de pesquisa':['mineracao','mineracao'],'Requerimento (ANM)':['mineracao','mineracao'],'Concessão de lavra':['mineracao','mineracao'],
 'ZPAM':['territorio','urbanizacao'],'Zoneamento':['territorio','urbanizacao'],'Zonas do zoneamento de 2011':['territorio','urbanizacao'],'Tombamento':['territorio','patrimonio'],'Bem inventariado':['territorio','patrimonio'],'Iphan':['territorio','patrimonio'],'Iepha':['territorio','patrimonio'],
 'IDHM':['sociedade','populacao'],'Carijó':['sociedade','populacao'],'Crioulo (registros históricos)':['sociedade','populacao'],'Índice de envelhecimento':['sociedade','populacao'],'IPS':['sociedade','populacao'],'Índice de dependência da mineração':['gestao','diversificacao'],'Herfindahl':['gestao','diversificacao'],'Massa salarial':['gestao','diversificacao'],'RAIS':['gestao','salarios'],'Geração distribuída':['natureza','energia'],'CO₂ equivalente':['natureza','energia'],'GBIF':['natureza','biodiversidade'],'Lista Vermelha':['natureza','biodiversidade'],'Endêmica':['natureza','biodiversidade'],'IDSC-BR':['metodos','avaliacao'],'Triangulação':['metodos','avaliacao'],'DRSAI':['sociedade','saude'],'DCNT':['sociedade','saude'],'SIM e SIH':['sociedade','saude'],'Crimes violentos':['sociedade','seguranca'],'Gini':['sociedade','desigualdade'],'Setor censitário':['sociedade','desigualdade'],'Renda do responsável':['sociedade','desigualdade'],'Negros (pretos e pardos)':['sociedade','desigualdade'],'Índice de dissimilaridade':['sociedade','desigualdade'],'CNEFE':['sociedade','mapa'],
 'SICONFI':['gestao','financas'],'LOA':['gestao','passivo'],'Dotação':['gestao','passivo'],'Empenhado, liquidado e pago':['gestao','passivo'],'PPA':['gestao','passivo'],'Indicação':['gestao','indCard'],
 'PER (Pressão–Estado–Resposta)':['metodos','indicadores'],'MapBiomas':['metodos','vegetacao'],'IDE-Sisema':['metodos','mapa'],'Mann-Kendall':['metodos','indicadores'],'Inclinação de Sen':['metodos','indicadores'],'Mediana':['metodos','custos']};
var ONDE={campo:'Campo e alimentação',decisoes:'Quem decide sobre o território',educacao:'Educação',clima:'Clima',avaliacao:'Avaliação integrada',diversificacao:'Diversificação econômica',energia:'Energia e emissões',biodiversidade:'Flora e fauna',saude:'Saúde',seguranca:'Segurança pública',vegetacao:'Vegetação',mineracao:'Mineração',saneamento:'Saneamento e qualidade da água',riscos:'Riscos e desastres',ar:'Qualidade do ar',bacias:'Rios e bacias',atrativos:'Atrativos naturais',licenciamento:'Licenciamento ambiental',arqueologia:'Arqueologia',espeleologia:'Espeleologia',qualidade:'Qualidade de vida',bairros:'Bairros da Sede',urbanizacao:'Urbanização',patrimonio:'Patrimônio',populacao:'População',desigualdade:'Desigualdade',mapa:'Mapa interativo',economia:'Economia, trabalho e renda',salarios:'Salários',financas:'Finanças da Prefeitura',passivo:'Soluções: o que já foi orçado',indCard:'Soluções: o que os bairros pedem',indicadores:'Indicadores',custos:'Custos da Câmara e da administração'};
var SKIP={A:1,BUTTON:1,SELECT:1,OPTION:1,INPUT:1,TEXTAREA:1,SCRIPT:1,STYLE:1,SVG:1,H1:1,NAV:1,LABEL:1,CODE:1,VIDEO:1,TH:1};
var tip=null;
function mkTip(){tip=document.createElement('div');tip.className='gl-tip';tip.setAttribute('role','tooltip');tip.id='glTip';tip.hidden=true;document.body.appendChild(tip);}
function show(el){if(!tip)mkTip();var g=G[+el.dataset.gl];tip.innerHTML='<b>'+g[0]+'</b>'+g[2];tip.hidden=false;
 var r=el.getBoundingClientRect(),w=Math.min(320,window.innerWidth-16);tip.style.width=w+'px';
 var x=Math.max(8,Math.min(r.left+r.width/2-w/2,window.innerWidth-w-8)),y=r.bottom+8;
 tip.style.left=x+'px';tip.style.top=y+'px';var th=tip.offsetHeight;if(y+th>window.innerHeight-8)tip.style.top=Math.max(8,r.top-th-8)+'px';el.setAttribute('aria-describedby','glTip');}
function hide(){if(tip)tip.hidden=true;}
function wrap(root){
 var seen={};root.querySelectorAll('.gl').forEach(function(e){seen[e.dataset.gl]=1;});
 var w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:function(n){
   if(!n.nodeValue.trim())return NodeFilter.FILTER_REJECT;
   for(var p=n.parentNode;p&&p!==root;p=p.parentNode){if(SKIP[p.nodeName.toUpperCase()]||(p.classList&&(p.classList.contains('gl')||p.classList.contains('gl-no')||p.id==='wgSide'||p.id==='wgMap'||p.id==='wgLeg'||p.classList.contains('bg-lista')||p.classList.contains('cite'))))return NodeFilter.FILTER_REJECT;}
   return NodeFilter.FILTER_ACCEPT;}});
 var nodes=[];while(w.nextNode())nodes.push(w.currentNode);
 nodes.forEach(function(n){
  for(var i=0;i<G.length;i++){if(seen[i])continue;var m=n.nodeValue.match(G[i][1]);if(!m)continue;
   var a=n.splitText(m.index);a.splitText(m[0].length);var s=document.createElement('span');s.className='gl';s.tabIndex=0;s.dataset.gl=i;s.textContent=a.nodeValue;a.parentNode.replaceChild(s,a);seen[i]=1;n=s.nextSibling;if(!n||n.nodeType!==3)break;}
 });}
function run(){document.querySelectorAll('section.view').forEach(function(sec){if(sec.id!=='v-sobre')wrap(sec);});}
function nrm(t){return t.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();}
function lista(){var box=document.getElementById('glLista');if(!box)return;
 var by={};G.forEach(function(g){var m=META[g[0]]||['metodos',''];(by[m[0]]=by[m[0]]||[]).push([g,m[1]]);});
 var h='<div class="gl-busca"><label class="vh" for="glQ">Buscar no glossário</label><input type="search" id="glQ" placeholder="Buscar termo ou sigla (ex.: APP, Gini, lavra)" autocomplete="off"><span id="glN" class="sub"></span></div><nav class="gl-ix" aria-label="Grupos do glossário">'+
  GR.filter(function(r){return by[r[0]];}).map(function(r){return '<a href="#gl-'+r[0]+'" style="--gc:'+r[2]+'">'+r[1]+' <span>'+by[r[0]].length+'</span></a>';}).join('')+'</nav>';
 GR.forEach(function(r){var L=by[r[0]];if(!L)return;L.sort(function(a,b){return a[0][0].localeCompare(b[0][0],'pt');});
  h+='<section class="gl-grp" id="gl-'+r[0]+'" style="--gc:'+r[2]+'"><h4>'+r[1]+'</h4><dl class="gl-dl">'+L.map(function(x){var g=x[0],go=x[1];
   return '<div class="gl-it" data-q="'+nrm(g[0]+' '+g[2]).replace(/"/g,'')+'"><dt>'+g[0]+'</dt><dd>'+g[2]+(go&&ONDE[go]?' <button type="button" class="linkbtn gl-onde" data-goto="'+go+'">Onde aparece: '+ONDE[go]+' →</button>':'')+'</dd></div>';}).join('')+'</dl></section>';});
 box.innerHTML=h;
 var q=document.getElementById('glQ'),n=document.getElementById('glN');
 q.addEventListener('input',function(){var t=nrm(q.value.trim()),c=0;box.querySelectorAll('.gl-it').forEach(function(it){var ok=!t||it.dataset.q.indexOf(t)>=0;it.hidden=!ok;if(ok)c++;});
  box.querySelectorAll('.gl-grp').forEach(function(sg){sg.hidden=!sg.querySelector('.gl-it:not([hidden])');});n.textContent=t?(c?c+(c===1?' termo':' termos'):'Nenhum termo encontrado'):'';});
 box.addEventListener('click',function(e){var a=e.target.closest('.gl-ix a');if(!a)return;e.preventDefault();var t=document.querySelector(a.getAttribute('href'));if(t)t.scrollIntoView({behavior:'smooth',block:'start'});});}
function init(){lista();run();setTimeout(run,1500);setTimeout(run,4000);
 document.addEventListener('click',function(e){if(e.target.closest('nav.tabs button,[data-goto]'))setTimeout(run,400);var g=e.target.closest('.gl');if(g){show(g);e.stopPropagation();}else hide();},true);
 document.addEventListener('mouseover',function(e){var g=e.target.closest&&e.target.closest('.gl');if(g)show(g);});
 document.addEventListener('mouseout',function(e){var g=e.target.closest&&e.target.closest('.gl');if(g&&!g.contains(e.relatedTarget))hide();});
 document.addEventListener('focusin',function(e){if(e.target.classList&&e.target.classList.contains('gl'))show(e.target);});
 document.addEventListener('focusout',function(e){if(e.target.classList&&e.target.classList.contains('gl'))hide();});
 document.addEventListener('keydown',function(e){if(e.key==='Escape')hide();});
 window.addEventListener('scroll',hide,{passive:true});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
