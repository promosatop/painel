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
 ['Inclinação de Sen',/inclinação de Sen/i,'Variação média por ano numa série, calculada de forma pouco sensível a valores extremos.']
];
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
   for(var p=n.parentNode;p&&p!==root;p=p.parentNode){if(SKIP[p.nodeName.toUpperCase()]||(p.classList&&(p.classList.contains('gl')||p.classList.contains('gl-no')||p.id==='wgSide'||p.id==='wgMap'||p.id==='wgLeg'||p.classList.contains('cite'))))return NodeFilter.FILTER_REJECT;}
   return NodeFilter.FILTER_ACCEPT;}});
 var nodes=[];while(w.nextNode())nodes.push(w.currentNode);
 nodes.forEach(function(n){
  for(var i=0;i<G.length;i++){if(seen[i])continue;var m=n.nodeValue.match(G[i][1]);if(!m)continue;
   var a=n.splitText(m.index);a.splitText(m[0].length);var s=document.createElement('span');s.className='gl';s.tabIndex=0;s.dataset.gl=i;s.textContent=a.nodeValue;a.parentNode.replaceChild(s,a);seen[i]=1;n=s.nextSibling;if(!n||n.nodeType!==3)break;}
 });}
function run(){document.querySelectorAll('section.view').forEach(function(sec){if(sec.id!=='v-sobre')wrap(sec);});}
function lista(){var box=document.getElementById('glLista');if(!box)return;
 var o=G.map(function(g){return g;}).sort(function(a,b){return a[0].localeCompare(b[0],'pt');});
 box.innerHTML=o.map(function(g){return '<div><dt>'+g[0]+'</dt><dd>'+g[2]+'</dd></div>';}).join('');}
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
