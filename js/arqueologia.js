/* Temas Arqueologia e Espeleologia (Temas › Cultura e Sociedade e Temas › Natureza) e quadro de espécies dos estudos em Flora e fauna.
   Dados: dados/arqueologia.json (dist: distrito, contorno, s = sítios do Iphan, c = cavidades do CANIE; sit: nome, distrito, tipo, período, ano do cadastro) e dados/especies_estudos.csv.
   Sítios, cavidades e espécies aparecem só por distrito ou área, nunca com a posição. */
(function(){
var SD='Cadastro sem descrição do tipo',D,ESP,feito={};
var CASOS=[
['Miguel Burnier, Bocaina Negra','Mais de 15 manifestações arqueológicas na área da mina. Canal, complexo minerário, quatro habitações e uma lapa pré-colonial passaram por resgate. O Iphan aprovou o relatório final em 2021.','2581/2020, EIA p. 593 a 596; 3953/2024, EIA parte 1 p. 447'],
['Miguel Burnier, pilha de rejeitos','Um valo de divisa foi resgatado, com relatório de dezembro de 2023. A licença de operação ficou condicionada à anuência do Iphan.','4097/2021, parecer p. 50, 106 e 116'],
['Miguel Burnier, Mina de Fábrica','Resgate feito em 2011 na área das barragens Forquilhas achou uma moeda de 20 réis, de 1823 a 1830. Um abrigo com cerâmica e lasca de quartzo exige aviso ao Iphan.','2695/2022, EIA vol. III p. 161 a 166 e laudo p. 26'],
['Antônio Pereira, Samarco','Duas feições tinham vestígios arqueológicos. O traçado da obra foi refeito para não atingi-las.','3858/2022, parecer p. 188'],
['Glaura, Moradas Casa de Pedra','Sete sítios na área do loteamento, dois deles pré-coloniais. O Iphan exigiu cercar e transformar em espaço de visita a Fazenda Braço Livre e o Reservatório Mãe D\'água.','2822/2024, RAS parte 2 p. 40 a 43'],
['Sede, loteamento Vila Rica','O Iphan consentiu em 2016 com a eliminação do Sítio Arqueológico Histórico da Galeria.','2801/2023, parecer p. 18'],
['Lavras Novas, Fazenda Tesoureiro','O parecer do Estado achou no cadastro o sítio, a 742 m da área pedida, e apontou inconsistência com o que a empresa havia declarado. O pedido não foi adiante.','1687/2023, parecer p. 17']];
var UFOP=[
['Minas antigas da Sede','Inventário de minas, poços e ruínas, mais 20 reservatórios e 9 aquedutos.',['13899','Tese, 2021']],
['Serra do Veloso','45 entradas de galerias e mais de 8 km de aquedutos em 589 hectares, com cinco roteiros de visita propostos.',['9305','Dissertação, 2017']],
['Morro da Queimada','Mostrou as ruínas sendo destruídas pela ocupação já em 2001.',['1152','Artigo, 2001']],
['Morro da Queimada','43% da área do parque arqueológico tem risco alto de incêndio.',['20718','Dissertação, 2025']],
['Morro da Queimada','Drone e medição elétrica do solo aplicados à arqueologia.','Monografia, 2021'],
['Centro histórico','Medição elétrica do solo para localizar túneis arqueológicos.','Monografia, 2022'],
['Cachimbos arqueológicos','Curadoria compartilhada do acervo, com olhar decolonial.','Monografia, 2023'],
['Minas sob casas da Sede','Perigo de abatimento de edificações construídas sobre minas antigas.','Monografia, 2019']];
var CAV=[
['Miguel Burnier, área da pilha de rejeitos','63 cavernas','3 de relevância máxima, 8 alta, 5 média e 47 baixa','30656/2025, prospecção p. 44'],
['Miguel Burnier, expansão da lavra','41 (6 na área da obra e 35 no entorno de 250 m)','O projeto previa suprimir as 6 da área da obra','2581/2020, parecer p. 57 e RIMA p. 74'],
['Mina de Fábrica, expansão em análise','3 com impacto direto','1 de relevância alta e 2 média, com compensação proposta','26255/2026, avaliação de impactos p. 91 e 101'],
['Antônio Pereira, Projeto Macaco Barbado','34 avaliadas','1 com impacto irreversível previsto','3189/2022, avaliação de impactos p. 4 e 5'],
['Samarco, em Mariana e Ouro Preto','428 cavernas','7 destruídas no rompimento de Fundão e 52 com supressão autorizada','3858/2022, parecer p. 188 a 197'],
['Bemil, pedido negado ou arquivado','5 cavidades','Também 2 abrigos e 3 reentrâncias','42055/2025, prospecção p. 97']];
var UFOPE=[['Vale do Ojô','Modelo de como a água e a rocha formam o sistema cárstico na área urbana.','Monografia, 2026'],['Cavidades da Sede','Diagnóstico do patrimônio espeleológico e de sua vulnerabilidade na área urbana.','Monografia, 2023'],['Gruta Kiva','Como a geologia condicionou a formação de cavidades em quartzito.','Monografia, 2018']];
function $(i){return document.getElementById(i);}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return '&#'+c.charCodeAt(0)+';';});}
function cel(c){return Array.isArray(c)?'<a href="https://www.repositorio.ufop.br/handle/123456789/'+c[0]+'" target="_blank" rel="noopener">'+esc(c[1])+'</a>':esc(c);}
function rotula(tb){var t=tb.closest('table'),h=[].map.call(t.tHead.rows[0].cells,function(c){return c.textContent;});[].forEach.call(tb.rows,function(r){[].forEach.call(r.cells,function(c,i){c.setAttribute('data-l',h[i]);});});}
function linhas(id,L){$(id).innerHTML=L.map(function(r){return '<tr>'+r.map(function(c){return '<td>'+cel(c)+'</td>';}).join('')+'</tr>';}).join('');rotula($(id));}
function barras(id,L){var m=Math.max.apply(null,L.map(function(r){return r[1];}));$(id).innerHTML=L.map(function(r){return '<div class="lic-row"><span>'+esc(r[0])+'</span><span class="lic-bar"><i style="width:'+r[1]/m*100+'%"></i></span><span>'+r[1]+'</span></div>';}).join('');}
function conta(i){var o={};D.sit.forEach(function(s){o[s[i]]=(o[s[i]]||0)+1;});return Object.keys(o).map(function(k){return [k,o[k]];});}
function mapa(id,inf,ch,faixas,um,varios,nada,sel,ficha){var m=$(id),w=0;
 m.setAttribute('viewBox','0 0 '+D.W+' '+D.H);
 function forca(n){for(var i=0;i<faixas.length;i++)if(n>faixas[i][0])return faixas[i][1];return 0;}
 function desenha(){if(!m.clientWidth)return;var k=D.W/Math.max(300,m.clientWidth),mini=k>2;
  m.innerHTML=D.dist.map(function(d){var t=esc(d.n)+': '+(d[ch]?d[ch]+' '+(d[ch]>1?varios:um):nada);return '<path'+(d.n===sel?' class="on"':'')+' tabindex="0" role="button" aria-pressed="'+(d.n===sel)+'" aria-label="'+t+'" data-d="'+esc(d.n)+'" d="'+d.path+'" style="fill:color-mix(in srgb,var(--arq) '+forca(d[ch])+'%,var(--lic-land))"><title>'+t+'</title></path>';}).join('')
   +D.dist.map(function(d){var dy={'Santo Antônio do Leite':-14,'Cachoeira do Campo':14,'Engenheiro Correia':20}[d.n]||0;return '<text x="'+d.x+'" y="'+(d.y+dy)+'" font-size="'+(mini?11:13)*k+'">'+(mini?'':esc(d.n))+'<tspan'+(mini?'':' x="'+d.x+'" dy="1.15em"')+' font-weight="700">'+d[ch]+'</tspan></text>';}).join('');
  $(inf).innerHTML='<h4 style="margin:0 0 6px;font-size:17px">'+esc(sel)+'</h4>'+ficha(D.dist.filter(function(d){return d.n===sel;})[0]);}
 function escolhe(e){var n=e.target.getAttribute&&e.target.getAttribute('data-d');if(!n)return;sel=n;desenha();
  if(e.type==='keydown')[].forEach.call(m.querySelectorAll('path'),function(p){if(p.getAttribute('data-d')===n)p.focus();});}
 m.addEventListener('click',escolhe);
 m.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();escolhe(e);}});
 desenha();
 if(window.ResizeObserver)new ResizeObserver(function(){var n=m.clientWidth;if(n&&Math.abs(n-w)>8){w=n;desenha();}}).observe(m.parentNode);}
function arqueologia(){
 linhas('arqCas',CASOS);linhas('arqUf',UFOP);
 barras('arqUso',[['Sem uso',113],['Depósito de lixo ou esgoto',23],['Captação de água',16],['Turismo',12],['Captação de água e turismo',4],['Outro uso',2]]);
 barras('arqTipo',conta(2).sort(function(a,b){return (a[0]===SD)-(b[0]===SD)||b[1]-a[1];}));barras('arqAno',conta(4).sort(function(a,b){return a[0]-b[0];}));
 mapa('arqMapa','arqInfo','s',[[20,85],[5,60],[1,32],[0,16]],'sítio','sítios','nenhum sítio','Miguel Burnier',function(d){
  var L=D.sit.filter(function(s){return s[1]===d.n;}).sort(function(a,b){return a[0].localeCompare(b[0],'pt');});
  return L.length?'<p class="sub">'+L.length+(L.length===1?' sítio cadastrado':' sítios cadastrados')+'</p><ul tabindex="0" aria-label="Sítios">'+L.map(function(s){return '<li>'+esc(s[0])+'<br><span class="sub">'+(s[2]===SD?'Tipo não descrito':esc(s[2]))+'. '+esc(s[3])+'.</span></li>';}).join('')+'</ul>':'<p class="sub">Nenhum sítio no cadastro do Iphan.</p>';});}
function espeleologia(){
 linhas('espEst',CAV);linhas('espUf',UFOPE);barras('espRel',[['Máxima',3],['Alta',8],['Média',5],['Baixa',47]]);
 var tot=D.dist.reduce(function(a,d){return a+d.c;},0);
 mapa('espMapa','espInfo','c',[[200,85],[50,60],[5,32],[0,16]],'cavidade','cavidades','nenhuma cavidade','Antônio Pereira',function(d){
  return '<p>'+(d.c?d.c+(d.c===1?' cavidade cadastrada':' cavidades cadastradas')+', '+(d.c/tot*100).toLocaleString('pt-BR',{maximumFractionDigits:1})+'% do município.':'Nenhuma cavidade no cadastro nacional.')+'</p>';});}
function especies(){var C={CR:'Criticamente em perigo',EN:'Em perigo',VU:'Vulnerável'},O=['CR','EN','VU'],f=$('eeF'),gs=[];
 ESP.forEach(function(e){if(gs.indexOf(e.grupo)<0)gs.push(e.grupo);});
 $('eeN').textContent='São '+ESP.length+' espécies, '+ESP.filter(function(e){return e.nova_no_painel==='sim';}).length+' delas novas no painel.';
 f.innerHTML='<option value="">Todas as espécies</option><option value="*">Só as novas no painel</option>'+gs.map(function(g){return '<option>'+esc(g)+'</option>';}).join('');
 function tab(){var v=f.value;$('eeT').innerHTML=ESP.filter(function(e){return !v||(v==='*'?e.nova_no_painel==='sim':e.grupo===v);}).sort(function(a,b){return O.indexOf(a.categoria)-O.indexOf(b.categoria)||b.n_processos-a.n_processos;}).map(function(e){return '<tr><td>'+(e.nome_popular?esc(e.nome_popular)+'<br>':'')+'<i>'+esc(e.especie)+'</i>'+(e.nova_no_painel==='sim'?' <span class="arq-n">Nova no painel</span>':'')+'</td><td>'+esc(e.grupo)+'</td><td>'+C[e.categoria]+'</td><td class="n">'+esc(e.n_processos)+'</td><td>'+esc(e.fonte)+'</td></tr>';}).join('');rotula($('eeT'));}
 f.addEventListener('change',tab);tab();}
function csv(t){var L=t.trim().split(/\r?\n/).map(function(l){var o=[],m,re=/("([^"]|"")*"|[^,]*)(,|$)/g;while((m=re.exec(l))){o.push(m[1].charAt(0)==='"'?m[1].slice(1,-1).replace(/""/g,'"'):m[1]);if(!m[3])break;}return o;}),h=L.shift();return L.map(function(r){var o={};h.forEach(function(k,i){o[k]=r[i];});return o;});}
function busca(u,tipo){return fetch(u,{cache:'no-cache'}).then(function(r){if(!r.ok)throw new Error(r.status);return r[tipo]();});}
function abre(v,alvo,carrega,monta){var s=$('v-'+v);if(!s)return;
 function ver(){if(!s.classList.contains('on')||feito[v])return;feito[v]=1;carrega().then(monta).catch(function(e){feito[v]=0;console.error(e);$(alvo).innerHTML='<p class="sub">Não foi possível carregar os dados agora. Tente de novo mais tarde.</p>';});}
 if(window.MutationObserver)new MutationObserver(ver).observe(s,{attributes:true,attributeFilter:['class']});
 window.addEventListener('load',function(){setTimeout(ver,200);});}
function base(){return D?Promise.resolve():busca('dados/arqueologia.json','json').then(function(j){D=j;});}
/* Modelos 3D: o visualizador do Sketchfab só é carregado depois do clique e sai da página ao fechar. */
function modelo(id,nome){var d=document.createElement('dialog');d.className='m3-d';d.setAttribute('aria-label','Modelo 3D: '+nome);
 d.innerHTML='<div><b>'+esc(nome)+'</b><span><a href="https://sketchfab.com/3d-models/'+esc(id)+'" target="_blank" rel="noopener">Ver no Sketchfab</a> <button type="button" class="wg-btn">Fechar</button></span></div><iframe title="Modelo 3D: '+esc(nome)+'" src="https://sketchfab.com/models/'+esc(id)+'/embed?autostart=1&amp;dnt=1" allow="autoplay; fullscreen; xr-spatial-tracking" allowfullscreen></iframe>';
 (document.querySelector('.viz-root')||document.body).appendChild(d);d.querySelector('button').addEventListener('click',function(){d.close();});d.addEventListener('click',function(e){if(e.target===d)d.close();});d.addEventListener('close',function(){d.remove();});d.showModal();}
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-m3]');if(b)modelo(b.getAttribute('data-m3'),b.getAttribute('data-n'));});
abre('arqueologia','arqInfo',base,arqueologia);
abre('espeleologia','espInfo',base,espeleologia);
abre('biodiversidade','eeN',function(){return busca('dados/especies_estudos.csv','text').then(function(t){ESP=csv(t);});},especies);
})();
