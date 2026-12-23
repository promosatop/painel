/* Abas Água e saneamento e Riscos e desastres. Usa as funções e os dados carregados por painel.js. */
(function(){
var LUG=['Ouro Preto','Mariana','Itabirito','Minas Gerais','Brasil'];
var COR={'Ouro Preto':'--s1','Mariana':'--s2','Itabirito':'--s3','Minas Gerais':'--muted','Brasil':'--muted'};
function f1(v){return nf(v,1).replace(/,0$/,'')+'%';}
function san(todos){
 var ult=Math.max.apply(null,todos.map(function(r){return +r.ano;})),T=todos.filter(function(r){return +r.ano===ult;}),ant={};
 todos.forEach(function(r){if(+r.ano===ult-1)ant[r.indicador]=r;});
 var by={};T.forEach(function(r){by[r.indicador]=r;});
 function bars(id,ind,tipNote){var r=by[ind];
  hbar(id,{items:LUG.map(function(l){return {label:l,v:+r[l],color:l==='Ouro Preto'?'--s1':'--axis'};}),fmt:function(d){return f1(d.v);},tip:function(d){return '<b>'+d.label+'</b><br>'+ind.replace(' (%)','')+': <b>'+f1(d.v)+'</b>'+(tipNote||'');}});}
 bars('cSanTrat','Esgoto tratado sobre o esgoto coletado (%)');
 bars('cSanPerdas','Perdas totais na distribuição (%)');
 var t=document.getElementById('sanTable');
 t.innerHTML='<thead><tr><th>Indicador ('+ult+')</th>'+LUG.map(function(l){return '<th style="text-align:right">'+l+'</th>';}).join('')+'<th style="text-align:right">Ouro Preto em '+(ult-1)+'</th></tr></thead><tbody>'+T.map(function(r){
  return '<tr><td>'+r.indicador.replace(' (%)','')+'</td>'+LUG.map(function(l){return '<td class="n"'+(l==='Ouro Preto'?' style="font-weight:650"':'')+'>'+f1(+r[l])+'</td>';}).join('')+'<td class="n">'+(ant[r.indicador]?f1(+ant[r.indicador]['Ouro Preto']):'–')+'</td></tr>';}).join('')+'</tbody>';
}
function agua(){if(typeof U==='undefined'||!U)return false;
 lineChart('cSanAgua',{x:U.anos,zero:true,series:[{name:'Rios e lagos',values:U.agua,color:'--s3'}],ref:{v:941,label:'1985–1990: 941 ha'},unit:'ha'});
 seriesTable('cSanAgua',U.anos,[{name:'Rios e lagos (ha)',values:U.agua}]);return true;}
function fogo(){if(typeof D==='undefined'||!D||!D.fogo)return false;
 var a=D.fogo.anos,v=D.fogo['Ouro Preto'];
 lineChart('cRisFogo',{x:a,zero:true,series:[{name:'Área queimada',values:v,color:'--s1'}],ref:{v:3900,label:'Média 1985–2014: 3.900 ha'},unit:'ha'});
 seriesTable('cRisFogo',a,[{name:'Área queimada (ha)',values:v}]);return true;}
function barragens(B){var box=document.getElementById('barResumo');if(!box)return;
 var n=B.length,alto=0,mont=0,rej=0,des=0;B.forEach(function(b){if(/alto/i.test(b.dano_potencial))alto++;if(/montante/i.test(b.metodo_alteamento))mont++;if(/rejeitos de minera/i.test(b.finalidade))rej++;if(/descaracteriza/i.test(b.situacao))des++;});
 box.innerHTML='<table class="data"><tbody><tr><td>Barragens no cadastro estadual atual</td><td class="n"><b>'+n+'</b></td></tr><tr><td>De rejeitos de mineração</td><td class="n">'+rej+'</td></tr><tr><td>Com dano potencial associado alto, na classificação de 2024</td><td class="n">'+alto+'</td></tr><tr><td>Em descaracterização</td><td class="n">'+des+'</td></tr><tr><td>Alteadas a montante, o método das barragens que romperam em Mariana e Brumadinho</td><td class="n">'+mont+'</td></tr></tbody></table>';}
// nível de emergência declarado à ANM, com a data do boletim; é um retrato, não um alerta
function emergencia(E){var box=document.getElementById('barEm');if(!box||!E.length)return;
 var d=E[0].referencia.split('-'),data=(+d[2])+'/'+(+d[1])+'/'+d[0];
 document.getElementById('barEmN').textContent=E.length;document.querySelectorAll('.barEmD').forEach(function(e){e.textContent=data;});
 box.innerHTML='<table class="data"><thead><tr><th>Em nível de emergência em '+data+'</th><th class="n">Nível</th></tr></thead><tbody>'+E.map(function(b){return '<tr><td>'+b.barragem+' ('+b.empresa+')</td><td class="n"><b>'+b.nivel+'</b></td></tr>';}).join('')+'</tbody></table>'+
  '<p class="sub">A escala vai de 1 a 3; no nível 3, a ruptura é iminente ou está ocorrendo. Os níveis mudam ao longo do ano. Em caso de sirene ou ordem de evacuação, siga a Defesa Civil (199).</p>';}
function init(){
 fetch('dados/barragens_emergencia.csv',{cache:'no-cache'}).then(function(r){return r.text();}).then(function(t){emergencia(parseCSV(t));});
 fetch('dados/saneamento.csv',{cache:'no-cache'}).then(function(r){return r.text();}).then(function(t){san(parseCSV(t));});
 fetch('dados/mineracao_barragens.csv',{cache:'no-cache'}).then(function(r){return r.text();}).then(function(t){barragens(parseCSV(t));});
 var tries=0;(function wait(){var ok1=agua(),ok2=fogo();if((!ok1||!ok2)&&tries++<60)setTimeout(wait,250);})();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
