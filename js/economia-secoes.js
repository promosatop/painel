/* Tema Economia, trabalho e renda em seções: mostra uma de cada vez e abre a certa quando um link aponta
   para algo dentro dela (por exemplo #salarios, #trabalho-renda, #slAltos). Usa o mesmo menu da aba Sobre. */
(function(){
var V=document.getElementById('v-economia');if(!V)return;
var G=[].slice.call(V.querySelectorAll('.ec-grp')),B=[].slice.call(V.querySelectorAll('.ec-nav [data-ec]'));
function mostrar(k){G.forEach(function(g){g.hidden=g.id!=='ec-'+k;});
 B.forEach(function(b){var on=b.dataset.ec===k;b.setAttribute('aria-selected',on?'true':'false');b.tabIndex=on?0:-1;});
 if(typeof redrawVisible==='function')redrawVisible();}
function abrirPara(id){if(!id)return;if(id==='economia'){mostrar('geral');return;}
 var el=document.getElementById(id),g=el&&el.closest('.ec-grp');if(g)mostrar(g.id.slice(3));}
function doHash(){abrirPara(location.hash.slice(1).split('?')[0]);}
B.forEach(function(b,i){
 b.addEventListener('click',function(){mostrar(b.dataset.ec);
  var n=V.querySelector('.ec-nav');if(n.getBoundingClientRect().top<=60)V.querySelector('.ec-topo').scrollIntoView({block:'start'});
  try{history.replaceState(null,'','#ec-'+b.dataset.ec);}catch(x){}});
 b.addEventListener('keydown',function(e){if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return;e.preventDefault();
  var p=B[(i+(e.key==='ArrowRight'?1:-1)+B.length)%B.length];p.focus();p.click();});});
// antes do painel.js rolar até o alvo, a seção dele precisa estar visível
document.addEventListener('click',function(e){var g=e.target.closest('[data-goto],[data-v]');if(g)abrirPara(g.dataset.goto||g.dataset.v);
 var a=e.target.closest('a[href^="#"]');if(a)abrirPara(a.getAttribute('href').slice(1).split('?')[0]);},true);
window.addEventListener('hashchange',doHash);
doHash();
})();
/* Ouro Preto comparada: posição entre os municípios mineiros com 50 mil habitantes ou mais (IBGE) e peso do
   setor público no emprego formal (RAIS). Dados: comparacao_municipios.csv e salarios_rais.csv. */
(function(){
var h=document.getElementById('cmpPos');if(!h)return;
var IND=[['salario_formal_medio_2024','Salário médio de quem trabalha no município, emprego formal, 2024',1],
 ['renda_trabalho_mediana_2022','Renda mediana do trabalho de quem mora no município, 2022',1],
 ['renda_domiciliar_mediana_2022','Renda domiciliar mediana por pessoa, 2022',1],
 ['setor_publico_pct_2022','Moradores ocupados que trabalham no setor público, 2022',0]];
var DEST=[['Itabirito','--s3'],['Mariana','--s2'],['Ouro Preto','--s1']];
function get(u){return fetch(u,{cache:'no-cache'}).then(function(r){if(!r.ok)throw new Error(u);return r.text();}).then(parseCSV);}
function fmt(v,rs){return rs?'R$ '+nf(v,0):nf(v,1)+'%';}
function mediana(a){a=a.slice().sort(function(x,y){return x-y;});var m=a.length>>1;return a.length%2?a[m]:(a[m-1]+a[m])/2;}
function posicoes(L){
 var C=L.filter(function(r){return r.cod_ibge!=='31';}),MG=L.find(function(r){return r.cod_ibge==='31';}),T=[],s='';
 IND.forEach(function(d){var k=d[0],vs=C.map(function(r){return +r[k];}),mn=Math.min.apply(null,vs),mx=Math.max.apply(null,vs),md=mediana(vs);
  function x(v){return ((v-mn)/(mx-mn)*100).toFixed(2)+'%';}
  function de(n){return +C.find(function(r){return r.nome===n;})[k];}
  var op=de('Ouro Preto'),pos=vs.filter(function(v){return v>op;}).length+1;
  s+='<div class="cp-i"><div class="cp-t"><span>'+d[1]+'</span><b>'+fmt(op,d[2])+' · '+pos+'º de '+C.length+'</b></div><div class="cp-tr" role="img" aria-label="'+d[1]+': Ouro Preto, '+fmt(op,d[2])+', '+pos+'º maior valor entre '+C.length+' municípios; mediana, '+fmt(md,d[2])+'">'+
   '<span class="cp-md" style="left:'+x(md)+'"></span>'+C.map(function(r){return '<i class="cp-d" style="left:'+x(+r[k])+'" title="'+r.nome+': '+fmt(+r[k],d[2])+'"></i>';}).join('')+
   DEST.map(function(m){return '<i class="cp-d cp-x" style="left:'+x(de(m[0]))+';background:var('+m[1]+')" title="'+m[0]+': '+fmt(de(m[0]),d[2])+'"></i>';}).join('')+
   '</div><div class="cp-ax"><span>'+fmt(mn,d[2])+'</span><span>'+fmt(mx,d[2])+'</span></div></div>';
  T.push([d[1],fmt(op,d[2]),fmt(de('Mariana'),d[2]),fmt(de('Itabirito'),d[2]),fmt(md,d[2]),MG[k]?fmt(+MG[k],d[2]):'–',pos+'º']);});
 h.innerHTML=s;
 TABLES.cmpPos=function(){return '<table><thead><tr><th>Indicador</th><th>Ouro Preto</th><th>Mariana</th><th>Itabirito</th><th>Mediana dos '+C.length+'</th><th>Minas Gerais</th><th>Posição de Ouro Preto</th></tr></thead><tbody>'+T.map(function(r){return '<tr><td>'+r.join('</td><td>')+'</td></tr>';}).join('')+'</tbody></table>';};}
function publico(R){
 var P=R.filter(function(r){return r.recorte==='setor';}),ano=Math.max.apply(null,P.map(function(r){return +r.ano;}));
 var t=document.getElementById('cmpPub');if(!t)return;
 t.innerHTML='<table><thead><tr><th>Município</th><th>Parte dos vínculos</th><th>Parte da massa salarial</th></tr></thead><tbody>'+['Ouro Preto','Mariana','Itabirito'].map(function(m){
  var l=P.filter(function(r){return r.municipio===m&&+r.ano===ano;}),p=l.find(function(r){return r.categoria==='Público';});
  function som(f){return l.reduce(function(a,r){return a+f(r);},0);}
  var n=function(r){return +r.n;},w=function(r){return r.n*r.media;};
  return '<tr><td>'+m+'</td><td>'+nf(n(p)/som(n)*100,1)+'%</td><td>'+nf(w(p)/som(w)*100,1)+'%</td></tr>';}).join('')+'</tbody></table>';
 document.querySelectorAll('.cp-ano').forEach(function(e){e.textContent=ano;});}
function erro(id){return function(){document.getElementById(id).innerHTML='<p class="sub">Não foi possível carregar estes dados.</p>';};}
get('dados/comparacao_municipios.csv').then(posicoes).catch(erro('cmpPos'));
get('dados/salarios_rais.csv').then(publico).catch(erro('cmpPub'));
})();
