/* Tema Riscos e desastres, em partes com menu próprio (#ri-zonas, #ri-morador, #ri-emergencias, #ri-barragens, #ri-fogo).
   Mapa e contagens: setores do PMRR em dados/mapa_pmop_ficha.json (camada pmr). Bairros e distritos: bairros_sede.json e distritos.json.
   Só repete o mapeamento oficial, com data e fonte. Não emite alerta, não compara bairros e lista os lugares em ordem alfabética. */
(function(){
var V=document.getElementById('v-riscos');if(!V)return;
function $(i){return document.getElementById(i);}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function carregar(u){return new Promise(function(ok,no){var c=/css$/.test(u),s=document.createElement(c?'link':'script');if(c){s.rel='stylesheet';s.href=u;}else s.src=u;s.onload=ok;s.onerror=no;document.head.appendChild(s);});}
function pega(u){return fetch(u,{cache:'no-cache'}).then(function(r){if(!r.ok)throw new Error(u);return r.json();});}

/* ---------- menu do tema ---------- */
var G=[].slice.call(V.querySelectorAll('.ec-grp')),B=[].slice.call(V.querySelectorAll('.ec-nav [data-ec]'));
function mostrar(k){G.forEach(function(g){g.hidden=g.id!=='ri-'+k;});
 B.forEach(function(b){var on=b.dataset.ec===k;b.setAttribute('aria-selected',on?'true':'false');b.tabIndex=on?0:-1;});
 if(typeof redrawVisible==='function')redrawVisible();if(MAPA&&k==='zonas')setTimeout(function(){MAPA.invalidateSize();},30);}
function abrirPara(id){if(!id)return;if(id==='riscos'){mostrar('zonas');return;}
 var e=$(id),g=e&&V.contains(e)&&e.closest('.ec-grp');if(g)mostrar(g.id.slice(3));}
function doHash(){abrirPara(location.hash.slice(1).split('?')[0]);}
B.forEach(function(b,i){
 b.addEventListener('click',function(){mostrar(b.dataset.ec);
  if(V.querySelector('.ec-nav').getBoundingClientRect().top<=60)V.querySelector('.ec-topo').scrollIntoView({block:'start'});
  try{history.replaceState(null,'','#ri-'+b.dataset.ec);}catch(x){}});
 b.addEventListener('keydown',function(e){if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return;e.preventDefault();
  var p=B[(i+(e.key==='ArrowRight'?1:-1)+B.length)%B.length];p.focus();p.click();});});
document.addEventListener('click',function(e){var g=e.target.closest('[data-goto],[data-v]');if(g)abrirPara(g.dataset.goto||g.dataset.v);
 var a=e.target.closest('a[href^="#"]');if(a)abrirPara(a.getAttribute('href').slice(1).split('?')[0]);},true);
window.addEventListener('hashchange',doHash);

/* ---------- setores ---------- */
var MAPA=null,marca=null,S=[],LUG={},feito=0,SEL=null;
var GR={R2:['médio','#ffd27a','Há poucos sinais de instabilidade. A chance de algo grave é menor, mas existe em chuva forte e prolongada.'],
 R3:['alto','#ff8f2e','Há sinais visíveis de instabilidade, como trincas e barranco cedendo. Pede acompanhamento e cuidado.'],
 R4:['muito alto','#f0281e','Há muitos sinais de instabilidade. É a situação mais perigosa e pede medidas urgentes.']};
var CT={R2:'#c98a12',R3:'#d9660a',R4:'#c4130b'}; // contorno: mantém a cor do grau quando o setor aparece pequeno
var TIPO=[['Deslizamento',/desliz|escorreg/i,'Terra que desce a encosta de repente.','<path d="M4 40V8l20 4 16 14 20 6v8z" fill="#b98a5a"/><path d="M22 12c8 0 10 10 18 14l16 8-6 4-20-6-12-12z" fill="#8a4b20"/><path d="M44 14l10 10M54 24v-6M54 24h-6" stroke="#c0261b" stroke-width="2.5" fill="none"/>'],
 ['Queda ou rolamento de pedras',/bloco/i,'Pedras que se soltam e descem o morro.','<path d="M4 40V6h14l8 16 14 8 20 4v6z" fill="#b98a5a"/><circle cx="30" cy="14" r="6" fill="#6b6259"/><circle cx="46" cy="23" r="5" fill="#6b6259"/><circle cx="20" cy="5" r="3" fill="#6b6259"/>'],
 ['Enxurrada',/enxur/i,'Água de chuva que desce com força e arrasta o que encontra.','<path d="M4 40V12l56 18v10z" fill="#b98a5a"/><path d="M4 9c8-2 10 6 18 6s10 6 18 6 12 6 20 6v5L4 15z" fill="#3f7fb5"/>'],
 ['Erosão na margem do córrego',/solap/i,'A água come o pé do barranco, que perde o apoio.','<path d="M4 40V10h30c4 8-6 12-2 22v8z" fill="#b98a5a"/><path d="M32 34c6-4 10 2 16-1s8 0 12-1v8H32z" fill="#3f7fb5"/><path d="M12 10V2h12v8z" fill="#e9e1d3" stroke="#6b6259"/>'],
 ['Rastejo',/rastejo/i,'O terreno se move devagar, entorta postes e abre trincas.','<path d="M4 40V14l56 16v10z" fill="#b98a5a"/><path d="M18 18l6-15M38 24l6-15" stroke="#6b6259" stroke-width="3"/><path d="M8 30l14 4M30 36l12 3" stroke="#c0261b" stroke-width="2.5"/>'],
 ['Ravina',/ravina/i,'Sulco fundo aberto pela água da chuva na encosta.','<path d="M4 40V8l20 2 6 22 6-20 24 8v20z" fill="#b98a5a"/><path d="M24 10l6 22 6-20-6 10z" fill="#5f3315"/>'],
 ['Afundamento do terreno',/subsid|colapso/i,'O chão cede por causa de um vazio embaixo dele.','<path d="M4 40V14h16c4 12 20 12 24 0h16v26z" fill="#b98a5a"/><path d="M32 8v10M28 14l4 4 4-4" stroke="#c0261b" stroke-width="2.5" fill="none"/>']];
function tipos(p){return TIPO.filter(function(t){return t[1].test(p);});}
function data(d){var a=String(d).split('-');return a.length>1?a[1]+'/'+a[0]:a[0];}
function aneis(g){return g.type==='Polygon'?[g.coordinates]:g.coordinates;}
function dentro(la,lo,an){var i=false;for(var a=0,b=an.length-1;a<an.length;b=a++){var p=an[a],q=an[b];if((p[1]>la)!==(q[1]>la)&&lo<(q[0]-p[0])*(la-p[1])/(q[1]-p[1])+p[0])i=!i;}return i;}
// distância em metros de um ponto à borda do setor; zero quando está dentro
function dist(la,lo,s){var mx=104400,my=110700,m=Infinity;
 for(var k=0;k<s.an.length;k++){var P=s.an[k];if(dentro(la,lo,P[0])&&!P.slice(1).some(function(f){return dentro(la,lo,f);}))return 0;
  P.forEach(function(r){for(var i=1;i<r.length;i++){var ax=(r[i-1][0]-lo)*mx,ay=(r[i-1][1]-la)*my,dx=(r[i][0]-r[i-1][0])*mx,dy=(r[i][1]-r[i-1][1])*my,l=dx*dx+dy*dy,t=l?Math.max(0,Math.min(1,-(ax*dx+ay*dy)/l)):0;m=Math.min(m,Math.hypot(ax+t*dx,ay+t*dy));}});}
 return m;}
function conta(L){var c={R2:0,R3:0,R4:0};L.forEach(function(s){c[s.r]++;});return c;}
function lista(c){return '<ul>'+['R4','R3','R2'].filter(function(r){return c[r];}).map(function(r){return '<li><b>'+c[r]+'</b> de risco '+GR[r][0]+'</li>';}).join('')+'</ul>';}
function pl(n){return n+(n===1?' setor':' setores');}
function txt(h){$('riTxt').innerHTML=h;}

function inicio(){var c=conta(S);txt('<h4>'+pl(S.length)+' no município</h4>'+lista(c)+'<p>Um setor é um trecho com casas onde a equipe do plano encontrou o mesmo tipo de perigo. Toque em um deles para ver o grau, o perigo e a data da vistoria.</p>');}
function ficha(s){if(SEL)SEL.setStyle({weight:2});SEL=s.lay;if(SEL){SEL.setStyle({weight:5});SEL.bringToFront();}
 var c=s.an[0][0][0];
 txt('<h4>Setor '+esc(s.nome)+'</h4><p><span class="ri-sel" style="background:'+GR[s.r][1]+(s.r==='R4'?';color:#000':'')+'">Risco '+GR[s.r][0]+' ('+s.r+')</span></p><p>'+GR[s.r][2]+'</p><ul>'+tipos(s.p).map(function(t){return '<li><b>'+t[0]+':</b> '+t[2]+'</li>';}).join('')+'</ul><p class="sub">Vistoria de '+data(s.d)+'. A situação pode ter mudado depois.</p>'+
  '<p><a href="#ris-sinais">Sinais de perigo e o que fazer →</a></p><p><a href="#mapa?c='+c[1].toFixed(5)+','+c[0].toFixed(5)+',17&l=lim,pmr">Abrir no mapa completo →</a></p>');}
function limpar(){if(SEL){SEL.setStyle({weight:2});SEL=null;}if(marca){marca.remove();marca=null;}}
function ponto(x){limpar();$('riOp').innerHTML='';$('riSel').value='';
 if(MAPA){marca=L.circleMarker([x.la,x.lo],{radius:8,color:'#fff',weight:3,fillColor:'#1c1b19',fillOpacity:1}).addTo(MAPA);MAPA.setView([x.la,x.lo],17,{animate:false});}
 var P=S.map(function(s){return {s:s,d:dist(x.la,x.lo,s)};}).filter(function(o){return o.d<=200;}).sort(function(a,b){return a.d-b.d;}),d0=P.filter(function(o){return o.d===0;}),h='<h4>'+esc(x.t)+'</h4>';
 if(P.length){h+='<p>'+(d0.length?'O ponto encontrado fica <b>dentro</b> de um setor de risco mapeado.':'Há <b>'+pl(P.length)+'</b> a até 200 metros do ponto encontrado.')+'</p><ul>'+P.slice(0,5).map(function(o){return '<li>Setor '+esc(o.s.nome)+', risco '+GR[o.s.r][0]+(o.d?', a cerca de '+Math.max(10,Math.round(o.d/10)*10)+' m':'')+'</li>';}).join('')+'</ul>';}
 else h+='<p>O plano não mapeou setor de risco a até 200 metros do ponto encontrado. <b>Isso não garante que o lugar seja seguro.</b></p>';
 h+='<p class="sub">O ponto é aproximado e pode não ser a sua casa. Em ruas compridas, compare com o mapa.</p><p><a href="#ris-sinais">Sinais de perigo e o que fazer →</a></p>';txt(h);}
function lugar(k){limpar();$('riOp').innerHTML='';var o=LUG[k];if(!o){inicio();geral();return;}
 var n=Object.keys(o.c).reduce(function(a,r){return a+o.c[r];},0);
 if(MAPA)MAPA.setView(o.ce,o.z,{animate:false});
 txt('<h4>'+esc(o.n)+'</h4>'+(n?'<p>O plano mapeou <b>'+pl(n)+'</b> '+(o.b?'neste bairro':'neste distrito')+':</p>'+lista(o.c)+(o.b?'<p class="sub">Um setor na divisa pode contar em mais de um bairro.</p>':'')+'<p>Toque em um setor no mapa para ver os detalhes.</p>':
  o.v?'<p>O plano não mapeou setor de risco neste bairro. <b>Isso não garante que todo o bairro seja seguro.</b></p>':'<p>O plano se concentrou na Sede, em Santa Rita, Amarantina e Cachoeira do Campo e não tem setores neste distrito. <b>Isso não quer dizer que não haja risco.</b></p>')+'<p><a href="#ris-sinais">Sinais de perigo e o que fazer →</a></p>');}
function geral(){if(MAPA)MAPA.fitBounds([[-20.408,-43.535],[-20.368,-43.475]],{animate:false});}

function procurar(ev){ev.preventDefault();var q=$('riQ').value.trim(),op=$('riOp');if(!q)return;
 op.innerHTML='<p>Procurando…</p>';
 PSBusca.dados().then(function(d){var r=PSBusca.cadastro(d,q);
  if(!r.length){op.innerHTML='<p>Não encontramos esse endereço no cadastro do IBGE. Confira o nome da rua ou procure direto no mapa.</p>';return;}
  if(r.length===1){ponto(r[0]);return;}
  op.innerHTML='<p>Qual destes?</p>'+r.map(function(x,i){return '<button type="button" data-i="'+i+'">'+esc(x.t)+'<small>'+esc(x.s)+'</small></button>';}).join('');
  op.querySelectorAll('button').forEach(function(b){b.onclick=function(){ponto(r[+b.dataset.i]);};});
 }).catch(function(){op.innerHTML='<p>Não foi possível procurar agora. Tente de novo ou use o mapa.</p>';});}

function mapa(){return (window.L&&L.map?Promise.resolve():Promise.all([carregar('https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css'),carregar('https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js')])).then(function(){
  MAPA=L.map('riMapa',{zoomSnap:.25,scrollWheelZoom:false});
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,className:'tp-osm',attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(MAPA);
  S.forEach(function(s){s.lay=L.polygon(s.an.map(function(p){return p.map(function(r){return r.map(function(c){return [c[1],c[0]];});});}),{color:CT[s.r],weight:2,fillColor:GR[s.r][1],fillOpacity:.75}).addTo(MAPA)
   .bindTooltip('Setor '+esc(s.nome)+', risco '+GR[s.r][0],{sticky:true}).on('click',function(){if(marca){marca.remove();marca=null;}ficha(s);});});
  geral();
 }).catch(function(){$('riMapa').innerHTML='<p class="sub" style="padding:16px">Não foi possível carregar o mapa agora. A busca por rua continua funcionando.</p>';});}

/* ---------- infográficos ---------- */
function graus(){var c=conta(S),o=['R4','R3','R2'];document.querySelectorAll('.riN').forEach(function(e){e.textContent=S.length;});
 $('riGraus').innerHTML='<div class="ri-q" role="img" aria-label="'+o.map(function(r){return c[r]+' de risco '+GR[r][0];}).join('; ')+'">'+o.map(function(r){return new Array(c[r]+1).join('<i style="background:'+GR[r][1]+'"></i>');}).join('')+'</div>'+
  o.map(function(r){return '<div class="ri-g"><b>'+c[r]+'</b><span><i style="background:'+GR[r][1]+'"></i>Risco '+GR[r][0]+'</span><span>'+GR[r][2]+'</span></div>';}).join('');}
function perigos(){var L2=TIPO.map(function(t){return {t:t,n:S.filter(function(s){return t[1].test(s.p);}).length};}).filter(function(x){return x.n;}).sort(function(a,b){return b.n-a.n;});
 $('riTipos').innerHTML=L2.map(function(x){return '<div class="ri-t"><svg viewBox="0 0 64 44" aria-hidden="true">'+x.t[3]+'</svg><p><b>'+x.t[0]+'</b><br>'+x.t[2]+'</p><b>'+x.n+'</b><div aria-hidden="true"><i style="width:'+(x.n/S.length*100).toFixed(1)+'%"></i></div></div>';}).join('');}
// corte da encosta com os sete sinais, na mesma ordem da lista em #ris-sinais
function casa(){function n(i,x,y){return '<g transform="translate('+x+' '+y+')"><circle r="17" fill="#8f1d14" stroke="#fff" stroke-width="3"/><text y="6" text-anchor="middle" fill="#fff" font-size="18" font-weight="700" font-family="inherit">'+i+'</text></g>';}
 $('riCasa').innerHTML='<svg viewBox="0 0 760 470" role="img" aria-label="Corte de uma encosta com casa e barranco, com os sete sinais numerados"><rect width="760" height="470" fill="#dfe7e6"/>'+
 '<g stroke="#8fa9b5" stroke-width="2" opacity=".8">'+[60,150,250,360,470,560,650,720].map(function(x,i){return '<path d="M'+x+' '+(18+i%3*22)+'l-10 30M'+(x-30)+' '+(80+i%2*20)+'l-10 30"/>';}).join('')+'</g>'+
 '<path d="M0 105C70 96 130 110 190 128L262 150 300 322H586V392H760V470H0z" fill="#b98a5a"/><path d="M0 105C70 96 130 110 190 128L262 150 266 166 188 143C130 125 70 112 0 121z" fill="#6f8a4c"/>'+
 '<path d="M0 230C90 240 170 270 262 340S600 412 760 414V470H0z" fill="#9c6c40"/>'+
 // 4: poste e árvore inclinados
 '<path d="M108 108L146 8" stroke="#5b534b" stroke-width="7"/><path d="M128 26l34 13" stroke="#5b534b" stroke-width="5"/><path d="M52 106C58 80 64 66 76 48" stroke="#6b4a2b" stroke-width="8" fill="none"/><ellipse cx="84" cy="38" rx="34" ry="25" fill="#55743c"/>'+
 // 7: degrau no terreno
 '<path d="M196 129l3 26 24 7 3-24z" fill="#5f3315"/>'+
 // 6: pedras e terra caindo
 '<path d="M264 158l28 10-8 22-16-6zM290 205l20 4-4 16-16-4zM296 296l24 0 14 26h-34z" fill="#6b6259"/>'+
 // 5: água no pé do barranco
 '<path d="M298 316c18-8 34 4 52 2s26 4 40 4v8H299z" fill="#3f7fb5"/>'+
 // casa
 '<path d="M410 200h150v122H410z" fill="#f4ecdd" stroke="#6b5a48" stroke-width="3"/><path d="M394 204L485 138 576 204z" fill="#b5532a"/><path d="M500 252h36v70h-36z" fill="#2f6f63"/><path d="M430 232h42v38h-42z" fill="#8fb4c4" stroke="#fff" stroke-width="4"/>'+
 // 1: trincas na parede e no chão
 '<path d="M484 206l-8 22 11 18-9 26 9 20-6 30" stroke="#8f1d14" stroke-width="4" fill="none"/><path d="M440 324l10 16-8 14 12 18" stroke="#3a1408" stroke-width="4" fill="none"/>'+
 // 2: barulhos no chão
 '<g fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"><path d="M350 392a22 22 0 0 1 34 0M340 378a38 38 0 0 1 54 0M330 364a54 54 0 0 1 74 0"/></g>'+
 // 3: muro estufado
 '<path d="M584 392V318h22c18 22 18 50 0 74z" fill="#8d8d88" stroke="#55554f" stroke-width="3"/>'+
 n(1,524,226)+n(2,367,424)+n(3,642,352)+n(4,176,58)+n(5,372,292)+n(6,334,190)+n(7,214,188)+'</svg>';}
function tabela(){if(typeof TABLES==='undefined')return;TABLES.riSet=function(){return tableHTML(['Setor','Lugar','Grau','Perigo registrado','Vistoria'],S.map(function(s){return [esc(s.nome),esc(s.reg.replace(/^Distrito (de )?/,'')),s.r+' ('+GR[s.r][0]+')',esc(s.p),data(s.d)];}));};}

function init(){casa();
 Promise.all([pega('dados/mapa_pmop_ficha.json'),pega('dados/bairros_sede.json'),pega('dados/distritos.json')]).then(function(r){
  S=r[0].camadas.pmr.filter(function(s){return GR[s.r];}).map(function(s){s.an=aneis(s.g);return s;});
  var VIS={};S.forEach(function(s){VIS[s.reg.replace(/^Distrito (de )?/,'')]=1;});
  function op(L0,b){return L0.slice().sort(function(a,z){return a.nome.localeCompare(z.nome,'pt');}).map(function(x){var k=(b?'b:':'d:')+x.nome;LUG[k]={n:x.nome,c:x.pmrr||{},ce:x.centro,z:b?16:13,b:b,v:b||VIS[x.nome]};return '<option value="'+esc(k)+'">'+esc(x.nome)+'</option>';}).join('');}
  var D=r[2].distritos;$('riSel').innerHTML='<option value="">Bairro ou distrito</option><optgroup label="Bairros da Sede">'+op(r[1].bairros,true)+'</optgroup><optgroup label="Distritos">'+op(D.filter(function(d){return !d.sede;}),false)+'</optgroup>';
  // o distrito abre onde estão os setores dele, não no centro do território
  D.forEach(function(d){var o=LUG['d:'+d.nome],P=S.filter(function(s){return s.reg.replace(/^Distrito (de )?/,'')===d.nome;});if(!o||!P.length)return;var x=0,y=0;P.forEach(function(s){x+=s.an[0][0][0][0];y+=s.an[0][0][0][1];});o.ce=[y/P.length,x/P.length];o.z=15;});
  graus();perigos();tabela();inicio();$('riSel').addEventListener('change',function(e){lugar(e.target.value);});$('riForm').addEventListener('submit',procurar);mapa();
 }).catch(function(e){console.error(e);['riTxt','riGraus','riTipos'].forEach(function(i){$(i).innerHTML='<p class="sub">Não foi possível carregar os dados agora. Tente recarregar a página.</p>';});});}
function check(){if(!V.classList.contains('on'))return;if(!feito){feito=1;init();}else if(MAPA)setTimeout(function(){MAPA.invalidateSize();},30);}
new MutationObserver(check).observe(V,{attributes:true,attributeFilter:['class']});check();doHash();
})();
