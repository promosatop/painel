/* Tema Patrimônio, em partes com menu próprio (#pa-titulo, #pa-limites, #pa-regras, #pa-cuidados, #pa-distritos).
   Limites, moradores e risco: dados/patrimonio.json, gerado por scripts/gerar_patrimonio.py.
   Bens dos distritos: dados/patrimonio_bens_distritos.csv (sem vírgula dentro dos campos). Distritos em ordem alfabética: não há ranking. */
(function(){
var V=document.getElementById('v-patrimonio');if(!V)return;
var J=null,D=null,MAPA=null,CAM={},sel='nucleo',feito=0;
var LIM={nucleo:['Zona núcleo da Unesco','#1f5fa8','É a área principal do título: das Cabeças ao Alto da Cruz, com as igrejas, os chafarizes e as ruas do século 18.'],
 federal:['Tombamento federal','#1c1b19','É a área em que o Iphan precisa autorizar qualquer obra. Vai muito além do centro antigo e inclui bairros e encostas.'],
 municipal1931:['Núcleo histórico municipal','#0E7A5F','É o núcleo protegido pela Prefeitura, que começou com o decreto de 1931.']};
var TP={c:['Cultural','#8a3f1c'],n:['Natural','#2a6e48'],m:['Misto','#5b3a8c']};
var BR=[[1980,'Ouro Preto','c'],[1982,'Olinda','c'],[1983,'Missões Jesuíticas','c'],[1985,'Salvador','c'],[1985,'Congonhas','c'],[1986,'Iguaçu','n'],[1987,'Brasília','c'],
 [1991,'Serra da Capivara','c'],[1997,'São Luís','c'],[1999,'Diamantina','c'],[1999,'Costa do Descobrimento','n'],[1999,'Mata Atlântica do Sudeste','n'],
 [2000,'Amazônia Central','n'],[2000,'Pantanal','n'],[2001,'Cidade de Goiás','c'],[2001,'Cerrado: Veadeiros e Emas','n'],[2001,'Fernando de Noronha e Atol das Rocas','n'],
 [2010,'Praça São Francisco, em São Cristóvão','c'],[2012,'Rio de Janeiro','c'],[2016,'Pampulha','c'],[2017,'Cais do Valongo','c'],[2019,'Paraty e Ilha Grande','m'],
 [2021,'Sítio Burle Marx','c'],[2024,'Lençóis Maranhenses','n'],[2025,'Cânion do Peruaçu','n'],[2026,'Teatros da Amazônia','c']];
var ICMS=[[2020,499286.38],[2021,612995.58],[2022,1227249.15]];
var GR={R2:['Médio','#c98a12'],R3:['Alto','#d9660a'],R4:['Muito alto','#c4130b']};
function $(i){return document.getElementById(i);}
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function nf(v,d){return Number(v).toLocaleString('pt-BR',{minimumFractionDigits:d||0,maximumFractionDigits:d||0});}
function mil(v){return nf(Math.round(v/1000))+' mil';}
function carregar(u){return new Promise(function(ok,no){var c=/css$/.test(u),s=document.createElement(c?'link':'script');if(c){s.rel='stylesheet';s.href=u;}else s.src=u;s.onload=ok;s.onerror=no;document.head.appendChild(s);});}
function pega(u,t){return fetch(u,{cache:'no-cache'}).then(function(r){if(!r.ok)throw new Error(u);return t?r.text():r.json();});}

/* ---------- menu do tema: uma parte de cada vez; um link para algo dentro de uma parte abre a parte certa ---------- */
var G=[].slice.call(V.querySelectorAll('.pa-grp')),B=[].slice.call(V.querySelectorAll('[data-pa]'));
function parte(k){G.forEach(function(g){g.hidden=g.id!=='pa-'+k;});
 B.forEach(function(b){var on=b.dataset.pa===k;b.setAttribute('aria-selected',on?'true':'false');b.tabIndex=on?0:-1;});
 if(typeof redrawVisible==='function')redrawVisible();if(MAPA)setTimeout(focar,30);}
function abrirPara(id){if(!id)return;if(id==='patrimonio'){parte('titulo');return;}
 var e=$(id),g=e&&V.contains(e)&&e.closest('.pa-grp');if(g)parte(g.id.slice(3));}
function doHash(){abrirPara(location.hash.slice(1).split('?')[0]);}
B.forEach(function(b,i){
 b.addEventListener('click',function(){parte(b.dataset.pa);
  if(V.querySelector('.pa-nav').getBoundingClientRect().top<=60)$('paTopo').scrollIntoView({block:'start'});
  try{history.replaceState(null,'','#pa-'+b.dataset.pa);}catch(x){}});
 b.addEventListener('keydown',function(e){if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return;e.preventDefault();
  var p=B[(i+(e.key==='ArrowRight'?1:-1)+B.length)%B.length];p.focus();p.click();});});
document.addEventListener('click',function(e){var g=e.target.closest('[data-goto],[data-v]');if(g)abrirPara(g.dataset.goto||g.dataset.v);
 var a=e.target.closest('a[href^="#"]');if(a)abrirPara(a.getAttribute('href').slice(1).split('?')[0]);},true);
window.addEventListener('hashchange',doHash);

/* ---------- limites ---------- */
function mapa(){
 (window.L&&L.map?Promise.resolve():Promise.all([carregar('https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css'),carregar('https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js')])).then(function(){
  MAPA=L.map('paMapa',{zoomSnap:.25,scrollWheelZoom:false}).fitBounds(J.bounds);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,className:'tp-osm',attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(MAPA);
  L.imageOverlay('assets/patrimonio/urbano.png',J.bounds,{className:'tp-cv',opacity:.58,interactive:false,alt:'Área urbanizada em 1985 e em 2025'}).addTo(MAPA);
  ['federal','municipal1931','nucleo'].forEach(function(k){
   var fundo=L.polygon(J[k].geo,{color:'#fff',fill:false,interactive:false}).addTo(MAPA);
   CAM[k]=[fundo,L.polygon(J[k].geo,{color:LIM[k][1],fillColor:LIM[k][1]}).addTo(MAPA).bindTooltip(LIM[k][0],{sticky:true}).on('click',function(){escolher(k);})];});
  pintar();focar();
 }).catch(function(){$('paMapa').innerHTML='<p class="sub" style="padding:16px">Não foi possível carregar o mapa agora. Os números ao lado continuam valendo.</p>';});}
function pintar(){Object.keys(CAM).forEach(function(k){var on=k===sel;
  CAM[k][0].setStyle({weight:on?8:5,opacity:on?.95:.7});CAM[k][1].setStyle({weight:on?4.5:2.5,opacity:1,dashArray:on?null:'7 6',fillOpacity:on?.06:0});});
 if(CAM[sel]){CAM[sel][0].bringToFront();CAM[sel][1].bringToFront();if(sel==='federal')['municipal1931','nucleo'].forEach(function(k){CAM[k][0].bringToFront();CAM[k][1].bringToFront();});}}
// mapa numa parte escondida não tem tamanho: focar() roda de novo quando a parte abre
function focar(){if(!MAPA||!CAM[sel]||!MAPA.getContainer().offsetParent)return;MAPA.invalidateSize();MAPA.fitBounds(CAM[sel][1].getBounds(),{padding:[18,18],animate:false});}
function texto(){var o=J[sel],a=J.anos,x=o.urb[a[0]],y=o.urb[a[1]];
 $('paTxt').innerHTML='<p class="ur-nome">'+LIM[sel][0]+'</p><div class="ur-dois"><div><b>'+mil(o.pessoas)+'</b><span>moradores,<br>aproximadamente</span></div><div><b>+'+nf((y/x-1)*100)+'%</b><span>de área urbanizada<br>de '+a[0]+' a '+a[1]+'</span></div></div>'+
  '<p>'+LIM[sel][2]+'</p><p>Tem '+nf(o.ha)+' hectares. '+(sel==='federal'?'Ali vivem cerca de '+nf(o.pessoas/J.municipio_pessoas*100)+'% dos moradores do município. ':'')+'A área urbanizada passou de '+nf(x)+' para '+nf(y)+' hectares.</p>'+
  (sel==='federal'?'<p>Ou seja, a cidade continuou a crescer dentro da área tombada.</p>':sel==='nucleo'?'<p>Ali já havia pouco espaço livre em '+a[0]+', e por isso o crescimento foi menor.</p>':'')+
  '<p class="sub">O número de moradores é uma estimativa, feita com o Censo 2022 e os endereços do IBGE.</p>';
 V.querySelectorAll('[data-pl]').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.pl===sel);});}
function escolher(k){sel=k;texto();if(MAPA){pintar();focar();}}

/* ---------- desenhos ---------- */
function brasil(){
 $('paBr').innerHTML='<div class="pa-dc">'+[1980,1990,2000,2010,2020].map(function(d){return '<div><ul>'+BR.filter(function(s){return s[0]>=d&&s[0]<d+10;}).map(function(s){return '<li'+(s[0]===1980?' class="op"':'')+' style="--c:'+TP[s[2]][1]+'"><small>'+s[0]+'</small><span>'+s[1]+'</span></li>';}).join('')+'</ul><b>Anos '+d+'</b></div>';}).join('')+'</div>';
 $('paBrL').innerHTML=Object.keys(TP).map(function(k){return '<span><i style="background:'+TP[k][1]+'"></i>'+TP[k][0]+' ('+BR.filter(function(s){return s[2]===k;}).length+')</span>';}).join('');}
function icms(){var mx=Math.max.apply(null,ICMS.map(function(x){return x[1];}));
 $('paIcms').innerHTML=ICMS.map(function(x){return '<div class="pa-ic"><span>'+x[0]+'</span><div><i style="width:'+(x[1]/mx*72).toFixed(1)+'%"></i><b>'+nf(x[1]/1000)+'</b></div></div>';}).join('');}
function risco(){$('paRisco').innerHTML=Object.keys(GR).map(function(g){var r=J.risco[g],q='';for(var i=0;i<r[1];i++)q+='<i'+(i<r[0]?'':' class="f"')+'></i>';
  return '<div class="pa-rs" style="--c:'+GR[g][1]+'"><p><b>'+GR[g][0]+':</b> '+r[0]+' de '+r[1]+'</p><div class="q" aria-hidden="true">'+q+'</div></div>';}).join('')+'<p class="sub" style="margin:0">Cada quadrado é um setor. Os vazados ficam fora da área tombada.</p>';}
function distritos(t){D=t.trim().split(/\r?\n/).slice(1).map(function(l){return l.split(',');});var N=[];D.forEach(function(l){if(N.indexOf(l[0])<0)N.push(l[0]);});
 $('paDs').innerHTML=N.map(function(n){return '<section><h4>'+esc(n)+'</h4><ul>'+D.filter(function(l){return l[0]===n;}).map(function(l){var r=l[2]==='registrado';
  return '<li><i class="'+(r?'pa-rg':'pa-tb')+'" role="img" aria-label="'+(r?'Registrado':'Tombado')+'"></i>'+esc(l[1])+' <small>'+l[3]+(l[4]?', '+l[4]:'')+'</small></li>';}).join('')+'</ul></section>';}).join('');}
function tabelas(){if(typeof TABLES==='undefined')return;
 TABLES.paBr=function(){return tableHTML(['Lugar','Tipo','Ano'],BR.map(function(s){return [s[1],TP[s[2]][0],s[0]];}));};
 TABLES.paIcms=function(){return tableHTML(['Ano','ICMS Patrimônio Cultural (R$)'],ICMS.map(function(x){return [x[0],nf(x[1],2)];}));};
 TABLES.paLim=function(){return tableHTML(['Limite','Área (ha)','Urbanizada em '+J.anos[0]+' (ha)','Em '+J.anos[1]+' (ha)','Moradores (estimativa)'],Object.keys(LIM).map(function(k){var o=J[k];return [LIM[k][0],nf(o.ha),nf(o.urb[J.anos[0]]),nf(o.urb[J.anos[1]]),nf(Math.round(o.pessoas/100)*100)];}));};
 TABLES.paDs=function(){return tableHTML(['Distrito','Bem','Proteção','Esfera','Ano'],(D||[]).map(function(l){return l.slice(0,4).map(esc).concat(l[4]||'–');}));};}

function falha(i){return function(){$(i).innerHTML='<p class="sub">Não foi possível carregar os dados agora. Tente recarregar a página.</p>';};}
function init(){brasil();icms();tabelas();
 pega('dados/patrimonio.json').then(function(j){J=j;texto();risco();mapa();}).catch(function(){falha('paTxt')();falha('paRisco')();});
 pega('dados/patrimonio_bens_distritos.csv',1).then(distritos).catch(falha('paDs'));
 V.querySelectorAll('[data-pl]').forEach(function(b){b.addEventListener('click',function(){if(J)escolher(b.dataset.pl);});});}
function check(){if(!V.classList.contains('on'))return;if(!feito){feito=1;init();}else setTimeout(focar,30);}
doHash();new MutationObserver(check).observe(V,{attributes:true,attributeFilter:['class']});check();
})();
