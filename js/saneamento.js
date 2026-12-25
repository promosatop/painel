/* Tema Saneamento: água de beber (dados/agua_vigilancia.csv), serviços por distrito (dados/censo_distritos.csv), lixo (dados/residuos.csv)
   e mapa das estações do Igam. Os dois primeiros arquivos vêm de scripts/gerar_saneamento.py.
   Distritos e sistemas em ordem alfabética, com a Sede primeiro: não há ranking. Também desenha as partes do Censo em População e Desigualdade. */
(function(){
var feito={};
function $(i){return document.getElementById(i);}
function get(f){return fetch('dados/'+f,{cache:'no-cache'}).then(function(r){if(!r.ok)throw new Error(f);return r.text();}).then(parseCSV);}
function falha(ids){return function(){ids.forEach(function(i){var e=$(i);if(e)e.innerHTML='<p class="sub">Não foi possível carregar os dados agora. Tente recarregar a página.</p>';});};}
function soma(L,c){return L.reduce(function(a,r){return a+ +r[c];},0);}
function carregar(u){return new Promise(function(ok,no){var c=/css$/.test(u),s=document.createElement(c?'link':'script');if(c){s.rel='stylesheet';s.href=u;}else s.src=u;s.onload=ok;s.onerror=no;document.head.appendChild(s);});}
var CENSO;function censo(){return CENSO||(CENSO=get('censo_distritos.csv'));}
function porDistrito(T,cols){return T.map(function(r){return {nome:r.distrito,forte:r.distrito==='Município',v:cols.map(function(c){return [].concat(c).reduce(function(a,k){return a+ +r[k];},0);})};});}

function gotas(n,t){var p=Math.round(n/t*100),s='';for(var i=0;i<100;i++)s+='<i'+(i<p?' class="x"':'')+'></i>';return '<div class="g" role="img" aria-label="'+p+' em cada 100 amostras com E. coli">'+s+'</div>';}
function agua(T){
 var R=T.filter(function(r){return r.tipo==='rede';}),F=T.filter(function(r){return r.tipo!=='rede';}),a=T.map(function(r){return +r.ano;}),fim=Math.max.apply(null,a);
 function bloco(t,L,tx){var n=soma(L,'com_ecoli'),q=soma(L,'amostras_ecoli');return '<div><h4>'+t+'</h4><p>'+tx+' em <b>'+nf(n,0)+' de '+nf(q,0)+'</b> amostras, de '+Math.min.apply(null,L.map(function(r){return +r.ano;}))+' a '+fim+'.</p>'+gotas(n,q)+'</div>';}
 $('snGotas').innerHTML=bloco('Água da rede pública',R,'A bactéria apareceu')+bloco('Bicas, poços e nascentes',F,'A bactéria apareceu');
 var S={};R.forEach(function(r){(S[r.sistema]=S[r.sistema]||[]).push(r);});
 var K=Object.keys(S).sort(function(x,y){return (/Sede/.test(y)-/Sede/.test(x))||x.localeCompare(y,'pt-BR');});
 function de(L,c,t){return nf(soma(L,c),0)+' de '+nf(soma(L,t),0);}
 function linha(n,L){return [n,de(L,'com_ecoli','amostras_ecoli'),de(L,'cloro_abaixo_0_2','analises_cloro'),de(L,'turbidez_acima_5','analises_turbidez')];}
 $('snSis').innerHTML=tableHTML(['Sistema','Com E. coli','Cloro abaixo do mínimo','Turbidez acima do limite'],K.map(function(k){return linha(k,S[k]);}).concat([linha('<b>Toda a rede</b>',R)]));}

function lixo(T){var v={};T.forEach(function(r){v[r.indicador]=+r.valor;});
 var t=v['Lixo coletado'],s=Math.round(v['Coleta seletiva']/t*100),r=Math.round(v['Material reciclável recuperado']/t*100),q='';
 for(var i=0;i<100;i++)q+='<i'+(i<r?' class="b-verde"':i<s?' class="b-ocre"':'')+'></i>';$('snQ').innerHTML=q;}

var MAPA=null,LIM=null;
function mapa(){var COR={'Excelente':'#1f6fb2','Bom':'#0e8a6f','Médio':'#e0a21b','Ruim':'#d9622b','Muito ruim':'#b42324'};
 Promise.all([fetch('dados/mapa_estacoes_iqa.json').then(function(r){return r.json();}),fetch('dados/bacias_agua.json').then(function(r){return r.json();}),
  window.L&&L.map?0:Promise.all([carregar('https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css'),carregar('https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js')])]).then(function(x){
  var anos=x[0].features.map(function(f){return f.properties.ano;});
  LIM=L.geoJSON(x[1].limite,{interactive:false,style:{color:'#1c1b19',weight:2,fill:false}});
  MAPA=L.map('snMapa',{zoomSnap:.25,scrollWheelZoom:false}).fitBounds(LIM.getBounds());LIM.addTo(MAPA);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,className:'tp-osm',attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(MAPA);
  x[0].features.forEach(function(f){var p=f.properties,c=f.geometry.coordinates;
   L.circleMarker([c[1],c[0]],{radius:11,color:'#fff',weight:2.5,fillColor:COR[p.classe]||'#777',fillOpacity:1}).addTo(MAPA)
    .bindTooltip('<b>'+p.curso+'</b><br>'+p.classe+' (IQA '+nf(p.iqa,1)+'), '+p.ano,{direction:'top'});});
  $('snMapaAno').textContent=Math.max.apply(null,anos);
  $('snMapaLg').innerHTML=Object.keys(COR).filter(function(k){return x[0].features.some(function(f){return f.properties.classe===k;});}).map(function(k){return '<span><i style="background:'+COR[k]+'"></i>'+k+'</span>';}).join('');
  focar();
 }).catch(function(e){console.error(e);$('snMapa').innerHTML='<p class="sub" style="padding:16px">Não foi possível carregar o mapa agora. A tabela abaixo continua valendo.</p>';});}
function focar(){if(!MAPA||!MAPA.getContainer().offsetParent)return;MAPA.invalidateSize();MAPA.fitBounds(LIM.getBounds(),{padding:[12,12],animate:false});}

var TEMAS={
 'v-saneamento':function(){
  get('agua_vigilancia.csv').then(agua).catch(falha(['snGotas','snSis']));
  get('residuos.csv').then(lixo).catch(falha(['snQ']));
  censo().then(function(T){
   barras100('snAguaD',[['Rede','b-azul'],['Poço','b-ocre'],['Fonte, nascente ou mina','b-verde'],['Outra','b-cinza']],T.map(function(r){var x=[+r.agua_rede,+r.agua_poco,+r.agua_nascente];return {nome:r.distrito,forte:r.distrito==='Município',v:x.concat(Math.max(0,r.domicilios-x[0]-x[1]-x[2]))};}),'Distrito');
   barras100('snEsgD',[['Rede de esgoto ou de chuva','b-azul'],['Fossa séptica','b-verde'],['Fossa rudimentar','b-ocre'],['Vala, rio ou córrego','b-barro'],['Outra','b-cinza']],porDistrito(T,['esgoto_rede','esgoto_fossa_septica','esgoto_fossa_rudimentar','esgoto_vala_ou_rio','esgoto_outro']),'Distrito');
   barras100('snLixoD',[['Coletado em casa ou na caçamba','b-azul'],['Queimado ou enterrado no terreno','b-barro'],['Outro destino','b-cinza']],porDistrito(T,['lixo_coletado','lixo_queimado_enterrado','lixo_jogado_outro']),'Distrito');
  }).catch(falha(['snAguaD','snEsgD','snLixoD']));
  var g=$('sn-rios');g.addEventListener('parte',function(){if(MAPA)setTimeout(focar,30);else if(!feito.mapa){feito.mapa=1;mapa();}});
  if(!g.hidden){feito.mapa=1;mapa();}},
 'v-populacao':function(){censo().then(function(T){
  barras100('popIdD',[['Até 14 anos','b-ocre'],['De 15 a 59 anos','b-cinza'],['60 anos ou mais','b-roxo']],T.map(function(r){return {nome:r.distrito,forte:r.distrito==='Município',v:[+r.ate_14,r.pessoas-r.ate_14-r.mais_60,+r.mais_60]};}),'Distrito');
  barras100('popFam',[['Casal com filhos','b-azul'],['Um adulto com filhos','b-roxo'],['Casal sem filhos','b-verde'],['Mora sozinho','b-ocre'],['Outros arranjos','b-cinza']],T.map(function(r){return {nome:r.distrito,forte:r.distrito==='Município',v:[+r.casal_com_filhos,+r.um_adulto_com_filhos,+r.casal_sem_filhos,+r.mora_sozinho,r.outra_composicao-r.mora_sozinho]};}),'Distrito');
 }).catch(falha(['popIdD','popFam']));},
 'v-desigualdade':function(){get('saneamento_cor_renda.csv').then(function(T){
  var C=[['Rede de esgoto ou de chuva','b-azul'],['Fossa ou outra','b-ocre'],['Vala, rio ou córrego','b-barro']];
  var N={branca:'Branca',preta:'Preta',parda:'Parda',1:'Menor renda',2:'2ª faixa',3:'3ª faixa',4:'4ª faixa',5:'Maior renda'};
  [['cor','desEsgC','Cor ou raça'],['renda','desEsgR','Renda do setor']].forEach(function(k){barras100(k[1],C,T.filter(function(r){return r.recorte===k[0];}).map(function(r){return {nome:N[r.grupo],v:[+r.esgoto_rede,r.domicilios-r.esgoto_rede-r.esgoto_vala_ou_rio,+r.esgoto_vala_ou_rio]};}),k[2]);});
 }).catch(falha(['desEsgC','desEsgR']));}};
Object.keys(TEMAS).forEach(function(id){var V=$(id);if(!V)return;
 function check(){if(V.classList.contains('on')&&!feito[id]){feito[id]=1;TEMAS[id]();}else if(id==='v-saneamento')setTimeout(focar,30);}
 new MutationObserver(check).observe(V,{attributes:true,attributeFilter:['class']});check();});
})();
