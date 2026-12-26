/* Tema Educação: escolas no mapa (dados/escolas.csv), estrutura (educacao_estrutura.csv), matrículas, frequência, reprovação e escolaridade.
   Os arquivos vêm de scripts/gerar_educacao.py. Escolas sempre em ordem alfabética: não há ranking nem nota por escola.
   A ficha mostra só o que a escola declarou ter. A tabela do Ideb é desenhada por js/temas3.js. */
(function(){
var V=document.getElementById('v-educacao');if(!V)return;
var feito={},COR={Municipal:'#2b6a94',Estadual:'#b04a22',Federal:'#6f4f8c',Privada:'#c98a12'};
var TEM=[['biblioteca','biblioteca ou sala de leitura'],['quadra','quadra de esportes'],['lab_informatica','laboratório de informática'],['lab_ciencias','laboratório de ciências'],['internet_ensino','internet para ensinar e aprender'],['banheiro_acessivel','banheiro acessível'],['area_verde','área verde'],['horta','horta ou área de plantio'],['separa_lixo','separação do lixo']];
function $(i){return document.getElementById(i);}
function get(f){return fetch('dados/'+f,{cache:'no-cache'}).then(function(r){if(!r.ok)throw new Error(f);return r.text();}).then(parseCSV);}
function falha(){var ids=[].slice.call(arguments);return function(e){console.error(e);ids.forEach(function(id){$(id).innerHTML='<p class="sub">Não foi possível carregar agora. Tente recarregar a página.</p>';});};}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function simples(s){return s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();}
function carregar(u){return new Promise(function(ok,no){var c=/css$/.test(u),s=document.createElement(c?'link':'script');if(c){s.rel='stylesheet';s.href=u;}else s.src=u;s.onload=ok;s.onerror=no;document.head.appendChild(s);});}

/* ---------- as escolas ---------- */
var E=[],MAPA=null,PT={};
function ficha(r){var t=TEM.filter(function(x){return r[x[0]]==='sim';}).map(function(x){return x[1];});
 return '<details class="ed-e" data-c="'+r.codigo_inep+'"><summary><i style="background:'+COR[r.rede]+'"></i><span>'+esc(r.escola)+'<small>'+r.rede+' · '+esc(r.distrito)+(r.localizacao==='rural'?' · zona rural':'')+'</small></span></summary>'+
  '<div><p><b>'+nf(+r.matriculas,0)+'</b> matrículas em 2025</p><p>'+esc(r.etapas)+'</p>'+(t.length?'<p>Declarou ter: '+t.join(', ')+'.</p>':'')+(r.lat?'':'<p class="sub">Posição ainda não localizada no mapa.</p>')+'</div></details>';}
function filtrar(){var d=$('edD').value,e=$('edT').value,q=simples($('edQ').value.trim()),L=E.filter(function(r){return (!d||r.distrito===d)&&(!e||r.etapas.indexOf(e)>=0)&&(!q||simples(r.escola+' '+r.distrito).indexOf(q)>=0);});
 $('edL').innerHTML=L.map(ficha).join('')||'<p class="sub">Nenhuma escola com esses filtros.</p>';$('edN').textContent=L.length===1?'1 escola':L.length+' escolas';
 if(!MAPA)return;var b=[];Object.keys(PT).forEach(function(c){MAPA.removeLayer(PT[c]);});L.forEach(function(r){if(PT[r.codigo_inep]){PT[r.codigo_inep].addTo(MAPA);b.push([+r.lat,+r.lon]);}});enquadrar(b);}
function enquadrar(b){if(!b.length||!MAPA.getContainer().offsetParent)return;MAPA.invalidateSize();MAPA.fitBounds(b,{padding:[26,26],maxZoom:15,animate:false});}
function abrir(c){var x=$('edL').querySelector('[data-c="'+c+'"]');if(!x)return;x.open=true;var l=$('edL');l.scrollTop=x.offsetTop-l.offsetTop;}
function realce(c){Object.keys(PT).forEach(function(k){PT[k].setStyle({radius:k===c?12:8,weight:k===c?4:2});});if(PT[c])PT[c].bringToFront();}
function escolas(){get('escolas.csv').then(function(T){E=T.sort(function(a,b){return a.escola.localeCompare(b.escola,'pt-BR');});
  var D=Object.keys(T.reduce(function(a,r){a[r.distrito]=1;return a;},{})).sort(function(a,b){return (b==='Sede')-(a==='Sede')||a.localeCompare(b,'pt-BR');});
  $('edD').innerHTML='<option value="">Todos os distritos</option>'+D.map(function(d){return '<option>'+esc(d)+'</option>';}).join('');
  ['edD','edT'].forEach(function(i){$(i).addEventListener('change',filtrar);});$('edQ').addEventListener('input',filtrar);
  // "toggle" não sobe na árvore: escuta na captura. Abrir uma ficha fecha a anterior
  $('edL').addEventListener('toggle',function(ev){var x=ev.target;if(!x.open)return;[].forEach.call($('edL').querySelectorAll('details[open]'),function(o){if(o!==x)o.open=false;});realce(x.dataset.c);
   var p=PT[x.dataset.c];if(p&&MAPA)MAPA.setView(p.getLatLng(),Math.max(MAPA.getZoom(),14),{animate:false});},true);
  filtrar();mapa();
 }).catch(falha('edL'));}
function mapa(){(window.L&&L.map?Promise.resolve():Promise.all([carregar('https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css'),carregar('https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js')])).then(function(){
  MAPA=L.map('edMapa',{zoomSnap:.25,scrollWheelZoom:false}).setView([-20.4,-43.6],11);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,className:'tp-osm',attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(MAPA);
  E.forEach(function(r){if(!r.lat)return;PT[r.codigo_inep]=L.circleMarker([+r.lat,+r.lon],{radius:8,color:'#fff',weight:2,fillColor:COR[r.rede],fillOpacity:1}).bindTooltip(esc(r.escola),{direction:'top'}).on('click',function(){abrir(r.codigo_inep);});});
  filtrar();
 }).catch(function(e){console.error(e);$('edMapa').innerHTML='<p class="sub" style="padding:16px">Não foi possível carregar o mapa agora. A lista das escolas continua valendo.</p>';});}

/* ---------- estrutura: barra = Ouro Preto, traço = Minas Gerais ---------- */
function estrutura(){get('educacao_estrutura.csv').then(function(T){
 function v(i,l,a){var r=T.find(function(x){return x.item===i&&x.local===l&&x.ano===a;});return {n:+r.com_item,t:+r.escolas_consideradas,p:r.com_item/r.escolas_consideradas*100,nome:r.nome};}
 function bloco(id,I,c){$(id).innerHTML=I.map(function(i){var o=v(i,'Ouro Preto','2025'),m=v(i,'Minas Gerais','2025'),a=v(i,'Ouro Preto','2024');
   return '<div class="ed-b"><div><b>'+o.nome+'</b><span>'+o.n+' de '+o.t+' escolas <small>(em 2024, '+a.n+')</small></span></div><div class="ed-t" role="img" aria-label="Ouro Preto, '+nf(o.p,0)+'%; Minas Gerais, '+nf(m.p,0)+'%"><i class="'+c+'" style="width:'+o.p.toFixed(1)+'%"></i><u style="left:'+m.p.toFixed(1)+'%"></u></div></div>';}).join('');
  TABLES[id]=function(){return tableHTML(['Item','Ouro Preto, 2024','Ouro Preto, 2025','Minas Gerais, 2024','Minas Gerais, 2025'],I.map(function(i){return [v(i,'Ouro Preto','2025').nome].concat([['Ouro Preto','2024'],['Ouro Preto','2025'],['Minas Gerais','2024'],['Minas Gerais','2025']].map(function(k){var x=v(i,k[0],k[1]);return nf(x.n,0)+' de '+nf(x.t,0)+' ('+nf(x.p,0)+'%)';}));}));};}
 bloco('edEns',['biblioteca','quadra','lab_informatica','lab_ciencias','internet_ensino','banheiro_acessivel'],'b-azul');
 bloco('edAmb',['area_verde','horta','separa_lixo','educacao_ambiental'],'b-verde');
}).catch(falha('edEns','edAmb'));}

/* ---------- quem estuda ---------- */
function estuda(){
 get('educacao_frequencia.csv').then(function(T){var F=['0 a 3 anos','4 a 5 anos','6 a 14 anos','15 a 17 anos'].map(function(i){return T.find(function(r){return r.idade===i;});});
  $('edFreq').innerHTML=F.map(function(r){return '<div class="ed-b"><div><b>'+r.idade+'</b><span>'+nf(+r.ouro_preto_pct,1)+'% <small>(Minas, '+nf(+r.minas_gerais_pct,1)+'%)</small></span></div><div class="ed-t" role="img" aria-label="Ouro Preto, '+nf(+r.ouro_preto_pct,1)+'%; Minas Gerais, '+nf(+r.minas_gerais_pct,1)+'%"><i class="b-azul" style="width:'+r.ouro_preto_pct+'%"></i><u style="left:'+r.minas_gerais_pct+'%"></u></div></div>';}).join('');
  TABLES.edFreq=function(){return tableHTML(['Idade','Ouro Preto (%)','Minas Gerais (%)'],T.map(function(r){return [r.idade,nf(+r.ouro_preto_pct,1),nf(+r.minas_gerais_pct,1)];}));};
 }).catch(falha('edFreq'));
 get('educacao_matriculas.csv').then(function(T){var A=T.filter(function(r){return /^\dº ano$|série do médio$/.test(r.etapa);}),R=[['municipal','Municipal','--b-azul'],['estadual','Estadual','--b-barro'],['federal','Federal','--b-roxo'],['privada','Privada','--b-ocre']];
  $('edMatLg').innerHTML=R.map(function(x){return '<span><i style="background:var('+x[2]+')"></i>'+x[1]+'</span>';}).join('');
  hbar('edMat',{items:A.map(function(r){return {label:r.etapa,v:+r.total,r:r,parts:R.map(function(x){return {v:+r[x[0]],color:x[2]};})};}),fmt:function(d){return nf(d.v,0);},tip:function(d){return '<b>'+d.label+'</b>'+R.filter(function(x){return +d.r[x[0]];}).map(function(x){return '<br>'+x[1]+': '+nf(+d.r[x[0]],0);}).join('');}});
  TABLES.edMat=function(){return tableHTML(['Etapa','Municipal','Estadual','Federal','Privada','Total'],T.map(function(r){return [r.etapa].concat(['municipal','estadual','federal','privada','total'].map(function(k){return nf(+r[k],0);}));}));};
 }).catch(falha('edMat'));
 get('educacao_rendimento.csv').then(function(T){var A=T.filter(function(r){return r.rede==='Total'&&/^\dº ano$|série do médio$/.test(r.etapa);});
  hbar('edRep',{items:A.map(function(r){return {label:r.etapa,v:+r.reprovacao_pct,color:+r.reprovacao_pct>=5?'--b-barro':'--b-ocre',r:r};}),fmt:function(d){return nf(d.v,1)+'%';},tip:function(d){return '<b>'+d.label+'</b><br>Aprovação: '+nf(+d.r.aprovacao_pct,1)+'%<br>Reprovação: '+nf(+d.r.reprovacao_pct,1)+'%<br>Abandono: '+nf(+d.r.abandono_pct,1)+'%';}});
  TABLES.edRep=function(){return tableHTML(['Etapa','Aprovação (%)','Reprovação (%)','Abandono (%)'],A.map(function(r){return [r.etapa,nf(+r.aprovacao_pct,1),nf(+r.reprovacao_pct,1),nf(+r.abandono_pct,1)];}));};
 }).catch(falha('edRep'));
 get('educacao_escolaridade.csv').then(function(T){var C=[['Sem fundamental completo','b-barro'],['Fundamental completo','b-ocre'],['Médio completo','b-azul'],['Superior completo','b-roxo']];
  function l(n,r,f){return {nome:n,forte:f,v:['sem_fundamental_completo','fundamental_completo','medio_completo','superior_completo'].map(function(k){return +r[k];})};}
  function a(loc,id,cor){return T.find(function(r){return r.local===loc&&r.idade===id&&r.cor_ou_raca===cor;});}
  barras100('edEsc',C,['Ouro Preto','Minas Gerais'].map(function(x){return l(x,a(x,'25 anos ou mais','Total'));}),'Local');
  barras100('edCor',C,[['Brancas','Branca'],['Pardas','Parda'],['Pretas','Preta']].map(function(x){return l(x[0],a('Ouro Preto','18 anos ou mais',x[1]));}),'Cor ou raça');
 }).catch(falha('edEsc','edCor'));}

var PARTES={'ed-escolas':escolas,'ed-estrutura':estrutura,'ed-caminho':estuda};
function ver(){if(!V.classList.contains('on'))return;Object.keys(PARTES).forEach(function(id){if($(id).hidden)return;if(!feito[id]){feito[id]=1;PARTES[id]();}else if(id==='ed-escolas'&&MAPA)setTimeout(function(){MAPA.invalidateSize();},30);});}
new MutationObserver(ver).observe(V,{attributes:true,attributeFilter:['class']});
Object.keys(PARTES).forEach(function(id){$(id).addEventListener('parte',ver);});ver();
})();
