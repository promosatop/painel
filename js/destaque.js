/* Destaque do dia: um achado por dia na página inicial, escolhido pela data (todos veem o mesmo no mesmo dia).
   Chuva forte ou alerta do Inmet passam à frente (evento 'psat-vivo', disparado por panorama.js).
   Números conferidos com os arquivos de dados/ (ver a fonte de cada item). */
(function(){
var M='#mapa?c=-20.39673,-43.66753,10.75&b=Mapa%20claro&l=lim,dis,mask,';
var OR='#C2531B',VE='#2E7D32',AZ='#1F6FB2',MI='#9A5B1E',RI='#B83A1E',PA='#8E2B4A',PO='#A8326E',UR='#6A4C9C',EC='#946000',AT='#0A787A';
var D=[
 {t:'vegetacao',h:'Ouro Preto perdeu 6,3 mil hectares de vegetação nativa em 40 anos',p:'Equivale a uns 9 mil campos de futebol. A queda acelerou: 2,2 mil hectares sumiram só entre 2020 e 2025.',
  v:{k:'line',u:'mil ha',d:[[1985,94.5],[1990,93.4],[1995,92.5],[2000,92.1],[2005,92.2],[2010,91.6],[2015,92.0],[2020,90.3],[2025,88.1]],c:VE},f:'MapBiomas, 1985–2025',go:'vegetacao'},
 {t:'mineracao',h:'A área de mineração mais que dobrou desde 1985',p:'Eram 2.385 hectares em 1985 e são 5.587 em 2025. Só entre 2022 e 2025, a área cresceu 25%.',
  v:{k:'line',u:'mil ha',d:[[1985,2.4],[1990,3.7],[1995,4.2],[2000,4.4],[2005,4.2],[2010,4.4],[2015,4.1],[2020,4.3],[2025,5.6]],c:MI},f:'MapBiomas, 1985–2025',go:'mineracao'},
 {t:'vegetacao',h:'A silvicultura (eucalipto e pinus) quadruplicou',p:'De 1.347 hectares em 1985 para 5.494 em 2025. O salto maior foi entre 2005 e 2015.',
  v:{k:'line',u:'mil ha',d:[[1985,1.3],[1990,1.4],[1995,1.6],[2000,1.8],[2005,2.1],[2010,3.6],[2015,5.0],[2020,5.5],[2025,5.5]],c:VE},f:'MapBiomas, 1985–2025',go:'vegetacao'},
 {t:'urbanizacao',h:'A mancha urbana dobrou desde 1985',p:'De 965 para 2.018 hectares. Entre 2010 e 2022, a cidade consumiu solo três vezes mais depressa do que a população cresceu.',
  v:{k:'line',u:'mil ha',d:[[1985,0.97],[1990,1.03],[1995,1.19],[2000,1.30],[2005,1.44],[2010,1.57],[2015,1.71],[2020,1.83],[2025,2.02]],c:UR},f:'MapBiomas e IBGE',go:'urbanizacao'},
 {t:'agua',h:'A superfície de água visível por satélite encolheu 42%',p:'Rios, lagos e represas mapeados ocupavam 1.004 hectares em 1985 e 586 em 2025.',
  v:{k:'line',u:'ha',d:[[1985,1004],[1990,865],[1995,895],[2000,652],[2005,705],[2010,645],[2015,669],[2020,563],[2025,586]],c:AZ},f:'MapBiomas, 1985–2025',href:M+'hid,iqa'},
 {t:'vegetacao',h:'A vegetação nativa está cada vez mais picotada',p:'O número de fragmentos passou de 527 em 1985 para 778 em 2025. Fragmentos pequenos e isolados abrigam menos espécies e são mais frágeis.',
  v:{k:'line',u:'fragmentos',d:[[1985,527],[1990,534],[1995,523],[2000,558],[2005,575],[2010,560],[2015,571],[2020,646],[2025,778]],c:VE},f:'MapBiomas, análise de paisagem do PromoSAT-OP',go:'vegetacao'},
 {t:'vegetacao',h:'Regenerar não compensa desmatar',p:'De 1987 a 2024, foram 15.923 hectares desmatados e 15.520 regenerados. Parece empate, mas a mata jovem não tem a biodiversidade da que foi perdida.',
  v:{k:'bars',u:'ha',d:[['Desmatado',15923,RI],['Regenerado',15520,VE]]},f:'MapBiomas, 1987–2024',go:'vegetacao'},
 {t:'vegetacao',h:'As florestas recuaram 10% desde 1985',p:'A formação florestal caiu de 60.984 para 54.535 hectares, uma perda de 6,4 mil hectares.',
  v:{k:'line',u:'mil ha',d:[[1985,61.0],[1990,60.4],[1995,59.3],[2000,58.3],[2005,57.4],[2010,56.4],[2015,55.9],[2020,55.0],[2025,54.5]],c:VE},f:'MapBiomas, 1985–2025',href:M+'mb.2025'},
 {t:'riscos',h:'2024 teve a maior área queimada desde pelo menos 2010',p:'Foram 7,6 mil hectares, um dos piores anos da série iniciada em 1985. Em 2025, a área caiu para 2 mil hectares.',
  v:{k:'cols',u:'mil ha',d:[[2010,5.5],[2011,6.6],[2012,2.1],[2013,1.8],[2014,3.1],[2015,1.8],[2016,2.1],[2017,5.9],[2018,1.3],[2019,3.1],[2020,3.1],[2021,4.7],[2022,3.3],[2023,1.6],[2024,7.6],[2025,2.0]],c:RI,hl:2024},f:'MapBiomas Fogo',href:M+'fog'},
 {t:'mineracao',h:'A CFEM recolhida pelas mineradoras em Ouro Preto chegou a R$ 174 milhões em 2025',p:'É quase quatro vezes o valor de 2015 (R$ 45 milhões, em valores da época). A CFEM é a compensação paga pela exploração mineral; a parte que coube à Prefeitura em 2025 foi de R$ 93 milhões.',
  v:{k:'cols',u:'R$ mi',d:[[2015,45],[2016,51],[2017,21],[2018,38],[2019,30],[2020,30],[2021,68],[2022,86],[2023,108],[2024,144],[2025,174]],c:MI,hl:2025},f:'ANM, valores nominais',go:'mineracao'},
 {t:'mineracao',h:'Ouro Preto tem 20 barragens cadastradas, 12 com dano potencial alto',p:'Dano potencial alto não quer dizer risco de romper: indica o tamanho do estrago se rompessem. Veja no mapa as zonas de autossalvamento.',
  v:{k:'bars',u:'barragens',d:[['Dano alto',12,RI],['Médio',5,MI],['Baixo',3,'#8a8378']]},f:'Feam, cadastro de barragens 2024',href:M+'bar,zas'},
 {t:'mineracao',h:'São 573 processos minerários abertos na ANM',p:'Só as autorizações de pesquisa cobrem 44% do território do município.',
  v:{k:'bars',u:'processos',d:[['Autorização de pesquisa',206,MI],['Requerimento de pesquisa',126,MI],['Requerimento de lavra',89,MI],['Concessão de lavra',82,MI],['Outras fases',70,'#8a8378']]},f:'ANM (SIGMINE)',href:M+'anm'},
 {t:'mineracao',h:'Em Miguel Burnier, 13% do distrito é área afetada por mineração',p:'É o distrito mais ocupado por empreendimentos licenciados de mineração, seguido de Antônio Pereira (7%).',
  v:{k:'bars',u:'% do distrito',d:[['Miguel Burnier',12.7,MI],['Antônio Pereira',6.9,MI],['Sede',0.9,MI],['Amarantina',0.8,MI],['Lavras Novas',0.5,MI]]},f:'SLA/Semad, áreas diretamente afetadas',href:M+'ada'},
 {t:'mineracao',h:'Processos minerários avançam sobre unidades de conservação',p:'Pedidos e títulos da ANM incidem sobre 2.308 hectares de unidades de proteção integral e 18 mil hectares de uso sustentável.',
  v:{k:'bars',u:'ha',d:[['UCs de uso sustentável',18086,AT],['UCs de proteção integral',2308,VE]]},f:'ANM e IDE-Sisema',href:M+'anm,uce,ucf,ucm'},
 {t:'economia',h:'1 em cada 6 pessoas ocupadas em empresas trabalha na indústria extrativa',p:'Em 2006, eram 4% do pessoal ocupado nas empresas formais do município. Em 2024, 17%. A economia depende cada vez mais da mineração.',
  v:{k:'line',u:'%',d:[[2006,4.0],[2008,4.7],[2010,7.2],[2012,16.7],[2014,18.0],[2016,17.0],[2018,16.9],[2020,18.6],[2022,16.9],[2024,17.5]],c:EC},f:'IBGE, Cadastro Central de Empresas',go:'economia'},
 {t:'populacao',h:'Pessoas negras ganham R$ 65 para cada R$ 100 de pessoas brancas',p:'É a renda domiciliar por pessoa, pelo Censo 2022: moradores brancos tinham em média R$ 2.136 por mês; pretos, R$ 1.359; pardos, R$ 1.405.',
  v:{k:'bars',u:'R$',d:[['Pessoas brancas',100,'#8a8378'],['Pessoas negras',65,PO]]},f:'IBGE, Censo 2022',go:'desigualdade'},
 {t:'populacao',h:'Mulheres pretas: R$ 47 para cada R$ 100 de homens brancos',p:'É a renda média do trabalho, pelo Censo 2022. Quando se cruzam cor e sexo, a diferença em Ouro Preto fica ainda maior.',
  v:{k:'bars',u:'R$',d:[['Homens brancos',100,'#8a8378'],['Mulheres pretas',47,PO]]},f:'IBGE, Censo 2022',go:'desigualdade'},
 {t:'populacao',h:'A renda em Ouro Preto é mais concentrada que nos vizinhos',p:'O índice de Gini estimado é 0,47, contra 0,45 em Mariana e 0,40 em Itabirito, mas abaixo da média de Minas Gerais (0,50). Quanto mais perto de 1, mais desigual.',
  v:{k:'bars',u:'Gini',dec:2,d:[['Ouro Preto',0.47,PO],['Mariana',0.45,'#8a8378'],['Itabirito',0.40,'#8a8378'],['Minas Gerais',0.50,'#b9b2a8']]},f:'IBGE, Censo 2022 (cálculo do PromoSAT-OP)',go:'desigualdade'},
 {t:'populacao',h:'Nas áreas mais suscetíveis a deslizamentos, 76% dos moradores são negros',p:'São os setores com metade ou mais da área em alta suscetibilidade. No restante do município, são 66%. A renda mediana também é menor nessas áreas: R$ 1.350, contra R$ 1.800.',
  v:{k:'bars',u:'% negros',d:[['Alta suscetibilidade',76,RI],['Restante',66,'#8a8378']]},f:'IBGE, Censo 2022, e SGB/CPRM',go:'desigualdade'},
 {t:'populacao',h:'Renda e cor da pele desenham o mesmo mapa',p:'Onde há mais pessoas negras, a renda é menor. Compare os dois mapas lado a lado, setor por setor.',
  v:{k:'img',src:'assets/destaques/ladoalado.jpg',alt:'Dois mapas de Ouro Preto lado a lado: renda mediana e porcentagem de pessoas pretas e pardas por setor censitário'},f:'IBGE, Censo 2022',href:'#mapa?c=-20.39300,-43.51500,13&l=lim,dis,ren&b=Mapa%20claro&cmp=1'},
 {t:'populacao',h:'7 em cada 10 moradores de Ouro Preto se declaram pretos ou pardos',p:'São 70,6% da população no Censo 2022. O número de pessoas que se declaram pretas cresceu 44% desde 2010: de 10.138 para 14.552.',
  v:{k:'bars',u:'pessoas',d:[['Pretas, 2010',10138,'#c98aa9'],['Pretas, 2022',14552,PO]]},f:'IBGE, Censos 2010 e 2022',go:'populacao'},
 {t:'participacao',h:'Os distritos pedem mais à Prefeitura do que a sede',p:'Das indicações da Câmara desde 2021, 920 são de distritos e 809 de bairros da sede. Veja o que cada lugar pede.',
  v:{k:'img',src:'assets/destaques/bairros.jpg',alt:'Mapa de Ouro Preto com círculos proporcionais ao número de pedidos por bairro e distrito'},f:'Câmara Municipal (SIGLA), 2021–2026',href:M.replace('10.75','11.3')+'ind'},
 {t:'participacao',h:'1 em cada 4 pedidos à Prefeitura é sobre ruas e estradas',p:'São 717 de 2.706 indicações. Risco, encostas e drenagem somam só 203.',
  v:{k:'bars',u:'pedidos',d:[['Ruas, calçadas e estradas',717,OR],['Trânsito e transporte',292,OR],['Limpeza, capina e lixo',221,OR],['Drenagem e enchentes',125,AZ],['Risco e encostas',78,RI]]},f:'Câmara Municipal (SIGLA), 2021–2026',go:'indCard'},
 {t:'participacao',h:'A Câmara custa R$ 399 por habitante por ano',p:'É 3,2 vezes a mediana de 55 municípios mineiros de porte parecido. A administração geral custa R$ 1.803 por habitante, 3,3 vezes a mediana.',
  v:{k:'bars',u:'R$ por habitante',d:[['Ouro Preto',399,OR],['Mediana dos 55 municípios',123,'#8a8378']]},f:'Tesouro (SICONFI) e IBGE, 2025',go:'custos'},
 {t:'riscos',h:'Plano de Redução de Riscos: R$ 430 mil previstos e nada empenhado em 2025',p:'A dotação da ação foi remanejada ao longo do ano, enquanto a pavimentação passou de R$ 19 milhões previstos para R$ 61 milhões. Obras de contenção também podem ser pagas por outras ações e com recursos estaduais e federais, como a do Morro da Forca.',
  v:{k:'bars',u:'R$ mil empenhados',d:[['Redução de riscos (previsto)',430,'#c9a59a'],['Redução de riscos (empenhado)',0,RI]]},f:'Prefeitura de Ouro Preto, execução orçamentária 2025',go:'passivo'},
 {t:'atrativos',h:'21 cachoeiras, 24 mirantes e 19 trilhas no mapa',p:'Veja onde ficam, como chegar e quais têm balneabilidade monitorada.',
  v:{k:'img',src:'assets/destaques/cachoeiras.jpg',alt:'Mapa de satélite com cachoeiras, mirantes e trilhas de Ouro Preto'},f:'OpenStreetMap e PromoSAT-OP',href:'#mapa?l=lim,dis,mask,cac,tri,mir&b=Sat%C3%A9lite'},
 {t:'patrimonio',h:'9 em cada 10 cavernas de Ouro Preto estão em áreas de processos minerários',p:'Das 474 cavidades naturais cadastradas, 430 ficam dentro de processos da ANM, e 329 em áreas já em fase de lavra.',
  v:{k:'bars',u:'cavidades',d:[['Cadastradas',474,'#8a8378'],['Em processos da ANM',430,MI],['Em fase de lavra',329,RI]]},f:'CECAV/ICMBio (CANIE) e ANM, cruzamento do PromoSAT-OP',href:M+'cav,anm'},
 {t:'patrimonio',h:'244 minas e estruturas históricas da mineração',p:'Bocas de mina, galerias e outras marcas de três séculos de mineração do ouro, várias delas dentro da área urbana. Algumas viraram atração turística.',
  v:{k:'big',n:'244',s:'minas e estruturas históricas'},f:'Levantamento de Cota (2014)',href:M.replace('10.75','13').replace('-20.39673,-43.66753','-20.3856,-43.5045')+'min'},
 {t:'patrimonio',h:'Veja o que é tombado perto de você',p:'Os perímetros de tombamento do Iphan, do Iepha e do município, sobre a imagem de satélite.',
  v:{k:'img',src:'assets/destaques/patrimonio.jpg',alt:'Imagem de satélite do centro de Ouro Preto com os perímetros de tombamento'},f:'Prefeitura (IDE-OP), Iphan e Iepha',href:'#mapa?c=-20.3860,-43.5040,14.3&l=lim,dis,mask,tfe,tes,tmu&b=Sat%C3%A9lite'},
 {t:'mineracao',h:'Antônio Pereira, 2014 e 2026',p:'Compare imagens de satélite de 12 anos atrás com as de hoje, em qualquer ponto do município.',
  v:{k:'img',src:'assets/destaques/antes_depois.jpg',alt:'Imagens de satélite de Antônio Pereira em 2014 e em 2026, lado a lado'},f:'Esri, Maxar (World Imagery Wayback)',href:'#mapa?c=-20.312,-43.494,14&l=lim,mask&b=Sat%C3%A9lite&s=e2014-2026'},
 {t:'agua',h:'5 de 7 estações de qualidade da água estão em nível Médio',p:'Só o Rio Mainart e um trecho do Rio das Velhas têm qualidade Boa. O Rio Maracujá tem o pior índice (53,5).',
  v:{k:'bars',u:'IQA',d:[['Rio Mainart',79.3,AZ],['Rio das Velhas (BV001)',78.4,AZ],['Córrego Tripuí',70,'#6f9fcf'],['Ribeirão Funil',58.6,'#6f9fcf'],['Rio Maracujá',53.5,'#6f9fcf']]},f:'Igam, último ano disponível',href:M+'iqa,hid'},
 {t:'populacao',h:'A mortalidade infantil caiu um terço',p:'De 15,0 por mil nascidos vivos (2018–2020) para 10,2 (2023–2025). É uma das melhoras mais claras nas condições de vida.',
  v:{k:'bars',u:'por mil',dec:1,d:[['2018–2020',15.0,'#8a8378'],['2023–2025',10.2,VE]]},f:'DataSUS',go:'populacao'},
 {t:'urbanizacao',h:'A ocupação urbana na zona de proteção cresceu 20% em três anos',p:'A área urbanizada dentro da ZPAM, zona de proteção do zoneamento de 2011, passou de 123 para 148 hectares entre 2022 e 2025.',
  v:{k:'bars',u:'ha',d:[['ZPAM, 2022',123.4,'#a99ac4'],['ZPAM, 2025',148.1,UR]]},f:'MapBiomas e zoneamento de 2011 (cálculo do PromoSAT-OP)',href:M.replace('10.75','12')+'zon'}
];
var NOMES={vegetacao:'Vegetação',mineracao:'Mineração',urbanizacao:'Urbanização',agua:'Água',riscos:'Riscos',economia:'Economia',populacao:'Sociedade',participacao:'Participação',atrativos:'Atrativos naturais',patrimonio:'Patrimônio'};
function nf(v,d){return (+v).toLocaleString('pt-BR',{minimumFractionDigits:d||0,maximumFractionDigits:d||0});}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function cor(t){var T=window.PSAT_TEMAS&&window.PSAT_TEMAS.T;return (T&&T[t]&&(T[t].c||T[t].cor))||OR;}
function svgLine(v){var W=320,H=150,p={l:8,r:44,t:14,b:22},d=v.d,xs=d.map(function(a){return a[0];}),ys=d.map(function(a){return a[1];});
 var x0=Math.min.apply(0,xs),x1=Math.max.apply(0,xs),y0=Math.min.apply(0,ys),y1=Math.max.apply(0,ys),pad=(y1-y0)*.15||1;y0-=pad;y1+=pad;
 var X=function(x){return p.l+(x-x0)/(x1-x0)*(W-p.l-p.r);},Y=function(y){return H-p.b-(y-y0)/(y1-y0)*(H-p.t-p.b);};
 var pts=d.map(function(a){return X(a[0]).toFixed(1)+','+Y(a[1]).toFixed(1);}).join(' '),f=d[0],l=d[d.length-1],dec=Math.abs(l[1])<20&&l[1]%1?1:0;
 return '<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Série de '+f[0]+' a '+l[0]+': de '+nf(f[1],dec)+' para '+nf(l[1],dec)+' '+esc(v.u)+'">'+
  '<polygon points="'+X(f[0])+','+(H-p.b)+' '+pts+' '+X(l[0])+','+(H-p.b)+'" fill="'+v.c+'" opacity=".12"/>'+
  '<polyline points="'+pts+'" fill="none" stroke="'+v.c+'" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>'+
  '<text x="'+(X(f[0])+8)+'" y="'+(Y(f[1])+(Y(f[1])<H/2?16:-8))+'" class="dq-n s">'+nf(f[1],dec)+'</text><circle cx="'+X(f[0])+'" cy="'+Y(f[1])+'" r="4" fill="'+v.c+'"/><circle cx="'+X(l[0])+'" cy="'+Y(l[1])+'" r="5" fill="'+v.c+'"/>'+
  '<text x="'+(X(l[0])+8)+'" y="'+(Y(l[1])+4)+'" class="dq-n">'+nf(l[1],dec)+'</text>'+
  '<text x="'+X(f[0])+'" y="'+(H-5)+'" class="dq-ax">'+f[0]+'</text><text x="'+X(l[0])+'" y="'+(H-5)+'" class="dq-ax" text-anchor="end">'+l[0]+'</text>'+
  '<text x="'+(W-2)+'" y="'+(H-5)+'" class="dq-ax" text-anchor="end">'+esc(v.u)+'</text></svg>';}
function svgCols(v){var W=320,H=150,b=22,t=18,d=v.d,mx=Math.max.apply(0,d.map(function(a){return a[1];})),bw=(W-8)/d.length;
 var s='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Série anual em '+esc(v.u)+', de '+d[0][0]+' a '+d[d.length-1][0]+'">';
 d.forEach(function(a,i){var h=(H-b-t)*a[1]/mx,x=4+i*bw,hl=a[0]===v.hl;s+='<rect x="'+(x+1.5).toFixed(1)+'" y="'+(H-b-h).toFixed(1)+'" width="'+(bw-3).toFixed(1)+'" height="'+h.toFixed(1)+'" rx="2" fill="'+v.c+'" opacity="'+(hl?1:.4)+'"/>';
  if(hl)s+='<text x="'+(x+bw/2)+'" y="'+(H-b-h-5)+'" class="dq-n" text-anchor="middle">'+nf(a[1],a[1]%1?1:0)+'</text>';});
 s+='<text x="4" y="'+(H-5)+'" class="dq-ax">'+d[0][0]+'</text><text x="'+(W-4)+'" y="'+(H-5)+'" class="dq-ax" text-anchor="end">'+d[d.length-1][0]+' · '+esc(v.u)+'</text></svg>';return s;}
function bars(v){var mx=Math.max.apply(0,v.d.map(function(a){return a[1];}))||1;
 return '<div class="dq-bars" role="list">'+v.d.map(function(a){return '<div class="dq-bar" role="listitem"><span class="dq-bl">'+esc(a[0])+'</span><span class="dq-bt"><i style="width:'+Math.max(a[1]/mx*100,a[1]?1.5:0).toFixed(1)+'%;background:'+(a[2]||OR)+'"></i></span><b>'+nf(a[1],v.dec||(a[1]%1?1:0))+'</b></div>';}).join('')+'<div class="dq-bu">'+esc(v.u)+'</div></div>';}
function visual(v){if(v.k==='line')return svgLine(v);if(v.k==='cols')return svgCols(v);if(v.k==='bars')return bars(v);
 if(v.k==='img')return '<img src="'+v.src+'" alt="'+esc(v.alt)+'" loading="lazy" width="720" height="420">';
 if(v.k==='big')return '<div class="dq-big"><b>'+esc(v.n)+'</b><span>'+esc(v.s)+'</span></div>';return '';}
function hoje(){var n=new Date();return new Date(n.getFullYear(),n.getMonth(),n.getDate());}
function idx(){var a=hoje(),o=new Date(2026,0,1);return ((Math.round((a-o)/864e5))%D.length+D.length)%D.length;}
var VIVO=null;
function html(it,vivo){var dt=hoje().toLocaleDateString('pt-BR',{day:'numeric',month:'long'});
 var link=it.href?'<a class="pn-btn dq-go" href="'+it.href+'">'+(it.href.indexOf('#mapa')===0?'Abrir no mapa →':'Ver no painel →')+'</a>':'<button type="button" class="pn-btn dq-go" data-goto="'+it.go+'">Ver no painel →</button>';
 return '<div class="dq-top"><span class="dq-tag">'+(vivo?'⚠️ Agora em Ouro Preto':'✨ Destaque do dia · '+dt)+'</span><span class="dq-tema">'+esc(NOMES[it.t]||'')+'</span></div>'+
  '<div class="dq-body"><div class="dq-vis'+(it.v.k==='img'?' img':'')+'">'+visual(it.v)+'</div><div class="dq-txt"><h4>'+esc(it.h)+'</h4><p>'+esc(it.p)+'</p><div class="dq-src">Fonte: '+esc(it.f)+'</div>'+
  '<div class="dq-acts">'+link+'<button type="button" class="dq-sh" id="dqSh">Compartilhar</button></div></div></div>';}
function render(){var el=document.getElementById('destaque');if(!el)return;var it=VIVO||D[idx()];el.style.setProperty('--dq',cor(it.t));el.innerHTML=html(it,!!VIVO);}
document.addEventListener('click',function(e){if(!e.target.closest('#dqSh'))return;var it=VIVO||D[idx()],txt=it.h+' — PromoSAT-OP',url='https://promosatop.ufop.br/'+(it.href||('#'+it.go));
 if(navigator.share){navigator.share({title:'PromoSAT-OP',text:txt,url:url}).catch(function(){});}
 else{var b=e.target.closest('#dqSh');(navigator.clipboard?navigator.clipboard.writeText(txt+' '+url):Promise.reject()).then(function(){b.textContent='Link copiado ✓';setTimeout(function(){b.textContent='Compartilhar';},2500);}).catch(function(){window.open('https://wa.me/?text='+encodeURIComponent(txt+' '+url),'_blank','noopener');});}});
/* dado ao vivo passa à frente: chuva forte (>= 30 mm em 24 h) ou alerta do Inmet */
window.addEventListener('psat-vivo',function(e){var x=e.detail||{};
 if(x.inmet){VIVO={t:'riscos',h:'Alerta do Inmet para Ouro Preto',p:x.inmet,v:{k:'big',n:'⚠️',s:'alerta meteorológico ativo'},f:'Inmet, avisos ativos',href:M+'chu,des'};}
 else if(x.chuva>=30&&!VIVO){VIVO={t:'riscos',h:nf(x.chuva,1)+' mm de chuva nas últimas 24 horas',p:'Maior acumulado em '+x.est+'. Com chuva forte, encostas ficam mais instáveis: acompanhe os alertas e a suscetibilidade a deslizamentos no mapa.',v:{k:'big',n:nf(x.chuva,0)+' mm',s:'em 24 horas'},f:'Cemaden, pluviômetros do município',href:M+'chu,des'};}
 else return;render();});
window.PSAT_DESTAQUES={D:D,html:html,cor:cor};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',render);else render();
})();
