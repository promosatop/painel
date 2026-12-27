/* Tema Clima: animação da neblina (js/neblina3d.js, só carrega quando aparece), corte do relevo (assets/clima3d/perfil.json)
   e medidas de Ouro Branco (dados/clima_ouro_branco_*.csv, de scripts/gerar_clima.py);
   temperaturas de Ouro Preto estimadas por modelo (dados/clima_ouro_preto_estimativa.csv, copiadas à mão). */
(function(){
var V=document.getElementById('v-clima');if(!V)return;
var MES=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'],feito={};
function $(i){return document.getElementById(i);}
function get(f){return fetch('dados/'+f,{cache:'no-cache'}).then(function(r){if(!r.ok)throw new Error(f);return r.text();}).then(parseCSV);}
function falha(id){return function(e){console.error(e);$(id).innerHTML='<p class="sub">Não foi possível carregar agora. Tente recarregar a página.</p>';};}

function animacao(){var h=$('nb3d');import('./neblina3d.js?v=1').then(function(m){return m.iniciar(h);}).catch(function(e){console.error(e);h.classList.add('sem');});}

/* corte: eixo horizontal em metros; a neblina enche até 110 m acima do piso do vale, só como desenho */
function corte(){fetch('assets/clima3d/perfil.json?v=1').then(function(r){return r.json();}).then(function(D){
 var P=D.p,W=1000,H=330,y0=950,y1=1800,X=function(d){return d/P[P.length-1][0]*W;},Y=function(a){return H-(a-y0)/(y1-y0)*(H-24);};
 function ln(f){return P.map(function(p,i){return (i?'L':'M')+X(p[0]).toFixed(1)+','+f(p).toFixed(1);}).join('');}
 var c=P.reduce(function(a,b){return Math.abs(b[0]-D.centro)<Math.abs(a[0]-D.centro)?b:a;}),alto=P.slice(0,30).reduce(function(a,b){return b[1]>a[1]?b:a;}),pico=P.reduce(function(a,b){return b[1]>a[1]?b:a;}),
  fundo=P.filter(function(p){return p[0]>D.centro&&p[0]<D.centro+2500;}).reduce(function(a,b){return b[1]<a[1]?b:a;}),meia=P.reduce(function(a,b){return b[0]<D.centro&&Math.abs(b[1]-1330)<Math.abs(a[1]-1330)?b:a;},[0,0]);
 function nome(p,t,a){return '<span class="cl-n" style="left:'+(X(p[0])/W*100).toFixed(1)+'%;top:'+(Y(p[1])/H*100).toFixed(1)+'%'+(a?';transform:translate('+a+',-100%)':'')+'">'+t+'</span>';}
 function num(p,n){return '<span class="cl-i" style="left:'+(X(p[0])/W*100).toFixed(1)+'%;top:'+(Y(p[1])/H*100).toFixed(1)+'%">'+n+'</span>';}
 $('clCorte').innerHTML='<svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none" role="img" aria-label="Corte do relevo. A neblina aparece no fundo do vale, entre a Serra de Ouro Preto e o Pico do Itacolomi, com o Centro na parte baixa da encosta.">'+
  '<path class="cl-ne" d="'+ln(function(p){return Y(p[2]+110);})+'L'+W+','+H+'L0,'+H+'Z"/><path class="cl-ne" d="'+ln(function(p){return Y(p[2]+65);})+'L'+W+','+H+'L0,'+H+'Z"/>'+
  '<path class="cl-te" d="'+ln(function(p){return Y(p[1]);})+'L'+W+','+H+'L0,'+H+'Z"/></svg>'+
  nome(alto,'Serra de Ouro Preto','0')+nome(c,'Centro','-50%')+nome(pico,'Pico do Itacolomi','-100%')+num(fundo,1)+num(meia,2)+num(alto,3);
}).catch(falha('clCorte'));}

function graficos(){
 get('clima_ouro_branco_hora.csv').then(function(T){
  var hs=[];for(var i=0;i<24;i++)hs.push(i);
  function serie(ms,c){return hs.map(function(h){var L=T.filter(function(r){return +r.hora===h&&ms.indexOf(+r.mes)>=0;}),n=L.reduce(function(a,r){return a+ +r.medicoes;},0);return Math.round(L.reduce(function(a,r){return a+r[c]*r.medicoes;},0)/n*10)/10;});}
  var S=[{name:'Dezembro a fevereiro',lab:'Verão',color:'--s1',values:serie([12,1,2],'umidade_relativa_pct')},{name:'Julho a setembro',lab:'Seca',color:'--s2',values:serie([7,8,9],'umidade_relativa_pct')}];
  lineChart('clUr',{x:hs.map(function(h){return h+'h';}),series:S,directLabels:true,ylw:40,yfmt:function(v){return nf(v,0);},tfmt:function(v){return nf(v,0)+'%';}});
  TABLES.clUr=function(){return tableHTML(['Hora'].concat(S.map(function(s){return s.name+' (%)';})),hs.map(function(h){return [h+'h'].concat(S.map(function(s){return nf(s.values[h],0);}));}));};
 }).catch(falha('clUr'));
 get('clima_ouro_branco_mes.csv').then(function(T){
  hbar('clAmp',{items:T.map(function(r){return {label:MES[r.mes-1],v:+r.diferenca_media_c,color:+r.mes>=7&&+r.mes<=9?'--s1':'--axis',r:r};}),fmt:function(d){return nf(d.v,1);},tip:function(d){return '<b>'+d.label+'</b><br>de '+nf(+d.r.minima_media_c,1)+' a '+nf(+d.r.maxima_media_c,1)+' °C';}});
  TABLES.clAmp=function(){return tableHTML(['Mês','Mínima média (°C)','Máxima média (°C)','Diferença (°C)','Dias medidos'],T.map(function(r){return [MES[r.mes-1],nf(+r.minima_media_c,1),nf(+r.maxima_media_c,1),nf(+r.diferenca_media_c,1),r.dias];}));};
 }).catch(falha('clAmp'));
 get('clima_ouro_preto_estimativa.csv').then(function(T){
  var mx=Math.max.apply(null,T.map(function(r){return +r.maxima_media_c;})),C=[['maxima_media_c','b-barro'],['minima_media_c','b-azul']];
  $('clTemp').innerHTML='<div class="legend b1-lg"><span><i class="b-barro"></i>Média das máximas</span><span><i class="b-azul"></i>Média das mínimas</span></div><div class="cl-tp" role="img" aria-label="'+T.map(function(r){return MES[r.mes-1]+': máxima '+nf(+r.maxima_media_c,1)+', mínima '+nf(+r.minima_media_c,1);}).join('; ')+'">'+T.map(function(r){
   return '<div class="m"><div class="p">'+C.map(function(c){return '<span class="b" style="--v:'+(r[c[0]]/mx).toFixed(4)+'"><i class="'+c[1]+'"></i><em>'+nf(+r[c[0]],1)+'</em></span>';}).join('')+'</div><b>'+MES[r.mes-1]+'</b></div>';}).join('')+'</div>';
  TABLES.clTemp=function(){return tableHTML(['Mês','Mínima média (°C)','Máxima média (°C)'],T.map(function(r){return [MES[r.mes-1],nf(+r.minima_media_c,1),nf(+r.maxima_media_c,1)];}));};
 }).catch(falha('clTemp'));}

/* parte Mudanças climáticas: dados/clima_op_*.csv, de scripts/gerar_clima_mudancas.py */
function mudanca(){
 get('clima_op_ano.csv').then(function(T){
  T=T.filter(function(r){return +r.dias>=365;});
  function med(L,c){return L.reduce(function(a,r){return a+ +r[c];},0)/L.length;}
  function entre(a,b){return T.filter(function(r){return +r.ano>=a&&+r.ano<=b;});}
  lineChart('clAno',{x:T.map(function(r){return +r.ano;}),series:[{name:'Temperatura média',color:'--s1',values:T.map(function(r){return +r.media_c;})}],ref:{v:med(entre(1961,1990),'media_c'),label:''},ylw:44,yfmt:function(v){return nf(v,1);},tfmt:function(v){return nf(v,1)+' °C';}});
  TABLES.clAno=function(){return tableHTML(['Ano','Média (°C)','Média das máximas (°C)','Média das mínimas (°C)','Dias quentes'],T.map(function(r){return [r.ano,nf(+r.media_c,1),nf(+r.maxima_media_c,1),nf(+r.minima_media_c,1),r.dias_quentes];}));};
  var D=[[1956,1965],[1966,1975],[1976,1985],[1986,1995],[1996,2005],[2006,2015],[2016,2025]].map(function(d,i,a){return {label:d[0]+' a '+d[1],v:med(entre(d[0],d[1]),'dias_quentes'),color:i===a.length-1?'--s1':'--axis'};});
  hbar('clQuentes',{items:D,fmt:function(d){return nf(d.v,0);},tip:function(d){return '<b>'+d.label+'</b><br>'+nf(d.v,0)+' dias por ano, em média';}});
  TABLES.clQuentes=function(){return tableHTML(['Década','Dias quentes por ano'],D.map(function(d){return [d.label,nf(d.v,1)];}));};
 }).catch(falha('clAno'));
 get('clima_op_extremos.csv').then(function(T){
  function dt(s){var p=s.split('-');return +p[2]+' '+MES[p[1]-1]+'. '+p[0];}
  function um(f,t){var r=T.filter(function(r){return r.fonte===f&&r.tipo===t&&+r.posicao===1;})[0];return '<td><b>'+nf(+r.temperatura_c,1)+' °C</b><span>'+dt(r.data)+'</span></td>';}
  $('clExtremos').innerHTML=['ERA5-Land','ERA5'].map(function(f){return '<tr><th scope="row">Ouro Preto<span>Estimativa '+f+'</span></th>'+um(f,'maxima')+um(f,'minima')+'</tr>';}).join('')+
   '<tr><th scope="row">Ouro Branco<span>Medição do Inmet, só 2016 a 2025</span></th><td><b>35,7 °C</b><span>7 out. 2020</span></td><td><b>5,2 °C</b><span>30 jul. 2021</span></td></tr>';
 }).catch(function(e){console.error(e);$('clExtremos').innerHTML='<tr><td colspan="3">Não foi possível carregar agora. Tente recarregar a página.</td></tr>';});
 var EM=[[2018,586069],[2019,337308],[2020,243736],[2021,276816],[2022,290995],[2023,259913]]; /* ICLEI, 2026, p. 52 */
 hbar('clEmis',{items:EM.map(function(e){return {label:String(e[0]),v:e[1]/1000,color:e[0]===2023?'--s1':'--axis'};}),fmt:function(d){return nf(d.v,0);},tip:function(d){return '<b>'+d.label+'</b><br>'+nf(d.v,0)+' mil toneladas';}});
 TABLES.clEmis=function(){return tableHTML(['Ano','Emissões líquidas (toneladas de CO₂ equivalente)'],EM.map(function(e){return [e[0],nf(e[1],0)];}));};
 get('clima_op_projecoes.csv').then(function(T){
  var C=[['ssp126','Emissões baixas'],['ssp245','Emissões intermediárias'],['ssp370','Emissões altas']],P=[['2021-2040','2021 a 2040'],['2041-2060','2041 a 2060'],['2081-2100','2081 a 2100']],MX=5;
  function v(c,p){return T.filter(function(r){return r.cenario===c&&r.periodo===p&&r.indicador==='maxima';})[0];}
  $('clProj').innerHTML=P.map(function(p){return '<div class="g"><h4>'+p[1]+'</h4>'+C.map(function(c,i){var r=v(c[0],p[0]),f=nf(+r.p10,1)+' a '+nf(+r.p90,1);
   return '<div class="l"><span class="n">'+c[1]+'</span><div class="t" role="img" aria-label="'+p[1]+', '+c[1].toLowerCase()+': mais '+nf(+r.mediana,1)+' °C, faixa de '+f+'"><i class="c'+i+'" style="left:'+(r.p10/MX*100)+'%;width:'+((r.p90-r.p10)/MX*100)+'%"></i><b class="c'+i+'" style="left:'+(r.mediana/MX*100)+'%"></b></div><span class="v"><b>+'+nf(+r.mediana,1)+'</b> ('+f+')</span></div>';}).join('')+'</div>';}).join('')+
   '<div class="e" aria-hidden="true"><div>'+[0,1,2,3,4,5].map(function(x){return '<span style="left:'+x/MX*100+'%">'+(x?'+'+x:'0')+'</span>';}).join('')+'</div></div>';
  var N={ssp126:'Baixas (SSP1-2.6)',ssp245:'Intermediárias (SSP2-4.5)',ssp370:'Altas (SSP3-7.0)',ssp585:'Muito altas (SSP5-8.5)'},I={maxima:'Temperatura máxima',minima:'Temperatura mínima',media:'Temperatura média',chuva_ano:'Chuva no ano',chuva_set_out:'Chuva em setembro e outubro',chuva_nov_mar:'Chuva de novembro a março',dias_quentes:'Dias quentes'};
  TABLES.clProj=function(){return tableHTML(['Emissões','Período','Indicador','Unidade','Modelo do meio','10%','90%','Modelos'],T.map(function(r){return [N[r.cenario],r.periodo.replace('-',' a '),I[r.indicador],r.unidade,nf(+r.mediana,1),nf(+r.p10,1),nf(+r.p90,1),r.modelos];}));};
 }).catch(falha('clProj'));}

var PARTES={'cl-neblina':animacao,'cl-casa':corte,'cl-numeros':graficos,'cl-mudanca':mudanca};
function ver(){if(!V.classList.contains('on'))return;Object.keys(PARTES).forEach(function(id){if(!feito[id]&&!$(id).hidden){feito[id]=1;PARTES[id]();}});}
new MutationObserver(ver).observe(V,{attributes:true,attributeFilter:['class']});
Object.keys(PARTES).forEach(function(id){$(id).addEventListener('parte',ver);});ver();
})();
