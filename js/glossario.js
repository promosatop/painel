/* Glossário: explica siglas e termos técnicos ao passar o mouse (ou tocar) e monta a lista completa na aba Sobre (#glossario).
   Para incluir um termo, acrescente uma linha em G: [nome exibido, expressão regular, definição]. */
(function(){
var G=[
 ['PER (Pressão–Estado–Resposta)',/\bPER\b|Pressão–Estado–Resposta/,'Modelo da OCDE que organiza os indicadores em três grupos: Pressão (o que transforma o território), Estado (como ele está) e Resposta (o que a sociedade e o poder público fazem).'],
 ['ADA',/\bADAs?\b/,'Área Diretamente Afetada: área ocupada pelas estruturas de um empreendimento licenciado, como cavas, pilhas de rejeito, barragens, plantas industriais e estradas.'],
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
 ['Mosaico de usos',/mosaico/i,'Áreas agropecuárias em que o satélite não consegue separar pasto de lavoura.'],
 ['Desmatamento bruto',/desmatamento bruto/i,'Toda vegetação nativa convertida em outro uso no período, sem descontar o que se regenerou.'],
 ['Zoneamento',/zoneamento/i,'Divisão do território municipal em zonas com regras próprias de uso e ocupação do solo. Em Ouro Preto, vale o zoneamento da Lei Complementar nº 93/2011.'],
 ['SLA',/\bSLA\b/,'Sistema de Licenciamento Ambiental de Minas Gerais, onde ficam registradas as licenças ambientais estaduais.'],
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
 ['PAE',/\bPAEs?\b/,'Plano de Ação de Emergência: documento obrigatório para barragens com dano potencial alto, com mapas de inundação, rotas de fuga e procedimentos de alerta.'],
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
 ['Lista Vermelha',/Lista Vermelha|\bIUCN\b/,'Avaliação do risco de extinção das espécies. A da IUCN é global; o Brasil tem a sua lista oficial, publicada pelo Ministério do Meio Ambiente. Categorias de ameaça: criticamente em perigo (CR), em perigo (EN) e vulnerável (VU).'],
 ['Índice de dependência da mineração',/índice de dependência da mineração/i,'Indicador proposto pelo PromoSAT-OP que combina quatro medidas (CFEM na receita da Prefeitura, massa salarial da indústria extrativa, minérios nas exportações e concentração do emprego), de 0 a 100, comparando sete municípios mineradores.'],
 ['Herfindahl',/Herfindahl/i,'Índice de concentração: soma dos quadrados das participações de cada setor no emprego. Vai de perto de 0 (emprego espalhado por muitos setores) a 100 (todo o emprego em um setor só).'],
 ['RAIS',/\bRAIS\b|Relação Anual de Informações Sociais/,'Relação Anual de Informações Sociais: registro do Ministério do Trabalho e Emprego em que os empregadores, públicos e privados, declaram todo ano os seus empregados e quanto pagaram a eles. Conta vínculos, não pessoas: quem tem dois empregos aparece duas vezes. Não inclui trabalho informal, autônomos nem lucros de donos de empresas.'],
 ['Massa salarial',/massa salarial/i,'Soma de todos os salários e remunerações pagos aos trabalhadores formais num período.'],
 ['Fragmentação',/fragmentaç(ão|ões)|fragmentos de vegetação/i,'Divisão da vegetação nativa em manchas menores e isoladas. Quanto mais fragmentos pequenos, menor a capacidade de abrigar espécies e de resistir ao fogo e à seca.']
];
/* tema de cada termo (cor e grupo na lista) e onde ele aparece no painel */
var GR=[['natureza','Natureza e uso da terra','#2E7D32'],['agua','Água, clima e riscos','#B83A1E'],['mineracao','Mineração','#9A5B1E'],['territorio','Território e patrimônio','#6A4C9C'],['sociedade','Sociedade e desigualdade','#A8326E'],['gestao','Orçamento e participação','#C2531B'],['metodos','Fontes e métodos','#5f5b55']];
var META={
 'Antropizado':['natureza','vegetacao'],'Vegetação nativa':['natureza','vegetacao'],'UC (unidade de conservação)':['natureza','vegetacao'],'RPPN':['natureza','vegetacao'],'Silvicultura':['natureza','vegetacao'],'Mosaico de usos':['natureza','vegetacao'],'Desmatamento bruto':['natureza','vegetacao'],'Supressão de vegetação':['natureza','vegetacao'],'APP':['natureza','vegetacao'],'Reserva legal':['natureza','vegetacao'],'CAR':['natureza','vegetacao'],'Vegetação secundária':['natureza','vegetacao'],'Fragmentação':['natureza','vegetacao'],'Cavidade natural':['natureza','mineracao'],'CANIE':['natureza','mineracao'],
 'IQA':['agua','saneamento'],'Outorga':['agua','saneamento'],'SINISA':['agua','saneamento'],'Dano potencial alto':['agua','riscos'],'Foco de calor':['agua','riscos'],'Suscetibilidade a deslizamentos':['agua','riscos'],'Zona de autossalvamento (ZAS)':['agua','riscos'],'PAE':['agua','riscos'],'Pluviômetro':['agua','riscos'],'Cemaden':['agua','riscos'],'Área queimada':['agua','riscos'],
 'ADA':['mineracao','mineracao'],'CFEM':['mineracao','mineracao'],'SLA':['mineracao','mineracao'],'ANM':['mineracao','mineracao'],'Lavra':['mineracao','mineracao'],'Autorização de pesquisa':['mineracao','mineracao'],'Requerimento (ANM)':['mineracao','mineracao'],'Concessão de lavra':['mineracao','mineracao'],
 'ZPAM':['territorio','urbanizacao'],'Zoneamento':['territorio','urbanizacao'],'Zonas do zoneamento de 2011':['territorio','urbanizacao'],'Tombamento':['territorio','patrimonio'],'Bem inventariado':['territorio','patrimonio'],'Iphan':['territorio','patrimonio'],'Iepha':['territorio','patrimonio'],
 'IDHM':['sociedade','populacao'],'Índice de envelhecimento':['sociedade','populacao'],'IPS':['sociedade','populacao'],'Índice de dependência da mineração':['gestao','diversificacao'],'Herfindahl':['gestao','diversificacao'],'Massa salarial':['gestao','diversificacao'],'RAIS':['gestao','salarios'],'Geração distribuída':['natureza','energia'],'CO₂ equivalente':['natureza','energia'],'GBIF':['natureza','biodiversidade'],'Lista Vermelha':['natureza','biodiversidade'],'Endêmica':['natureza','biodiversidade'],'IDSC-BR':['metodos','avaliacao'],'Triangulação':['metodos','avaliacao'],'DRSAI':['sociedade','saude'],'DCNT':['sociedade','saude'],'SIM e SIH':['sociedade','saude'],'Crimes violentos':['sociedade','seguranca'],'Gini':['sociedade','desigualdade'],'Setor censitário':['sociedade','desigualdade'],'Renda do responsável':['sociedade','desigualdade'],'Negros (pretos e pardos)':['sociedade','desigualdade'],'Índice de dissimilaridade':['sociedade','desigualdade'],'CNEFE':['sociedade','mapa'],
 'SICONFI':['gestao','financas'],'LOA':['gestao','passivo'],'Dotação':['gestao','passivo'],'Empenhado, liquidado e pago':['gestao','passivo'],'PPA':['gestao','passivo'],'Indicação':['gestao','indCard'],
 'PER (Pressão–Estado–Resposta)':['metodos','indicadores'],'MapBiomas':['metodos','vegetacao'],'IDE-Sisema':['metodos','mapa'],'Mann-Kendall':['metodos','indicadores'],'Inclinação de Sen':['metodos','indicadores'],'Mediana':['metodos','custos']};
var ONDE={avaliacao:'Avaliação integrada',diversificacao:'Diversificação econômica',energia:'Energia e emissões',biodiversidade:'Flora e fauna',saude:'Saúde',seguranca:'Segurança pública',vegetacao:'Vegetação',mineracao:'Mineração',saneamento:'Saneamento e qualidade da água',riscos:'Riscos',urbanizacao:'Urbanização',patrimonio:'Patrimônio',populacao:'População',desigualdade:'Desigualdade',mapa:'Mapa interativo',economia:'Economia, trabalho e renda',salarios:'Salários',financas:'Finanças da Prefeitura',passivo:'Soluções: o que já foi orçado',indCard:'Soluções: o que os bairros pedem',indicadores:'Indicadores',custos:'Custos da Câmara e da administração'};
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
