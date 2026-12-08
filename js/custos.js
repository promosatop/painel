/* Custos do Legislativo e da Administração, com grupo de comparação (dados/custos_gestao.csv) */
(function(){
var box=document.getElementById('custos');if(!box)return;
var VIZ=['Ouro Preto','Mariana','Itabirito','Congonhas','Itabira','João Monlevade'];
function n(x){return +x||0;}
function brl(v,d){return v.toLocaleString('pt-BR',{minimumFractionDigits:d||0,maximumFractionDigits:d||0});}
function pct(v){return brl(v*100,1)+'%';}
function med(a){a=a.slice().sort(function(x,y){return x-y;});var m=a.length>>1;return a.length%2?a[m]:(a[m-1]+a[m])/2;}
function pos(a,v){return 1+a.filter(function(x){return x>v;}).length;}
function go(){
 if(typeof parseCSV!=='function')return setTimeout(go,150);
 fetch('dados/custos_gestao.csv',{cache:'no-cache'}).then(function(r){if(!r.ok)throw 0;return r.text();}).then(function(t){
  var R=parseCSV(t).filter(function(r){return r.ano;});if(!R.length)throw 0;
  var anos=R.map(function(r){return +r.ano;}).filter(function(a,i,s){return s.indexOf(a)===i;}).sort();
  var ano=anos[anos.length-1];
  var L=R.filter(function(r){return +r.ano===ano;}).map(function(r){var p=n(r.populacao),dt=n(r.despesa_total);
   return {m:r.municipio,leg_h:n(r.legislativo)/p,leg_p:n(r.legislativo)/dt,adm_h:n(r.administracao)/p,adm_p:n(r.administracao)/dt,pop:p};});
  var op=L.filter(function(r){return r.m==='Ouro Preto';})[0];if(!op)throw 0;
  var N=L.length,K=['leg_h','leg_p','adm_h','adm_p'],M={},P={};
  K.forEach(function(k){var a=L.map(function(r){return r[k];});M[k]=med(a);P[k]=pos(a,op[k]);});
  // texto
  function rel(k){var r=op[k]/M[k];return r>=2?brl(r,1)+' vezes a mediana':r>=1.1?brl((r-1)*100)+'% acima da mediana':r<=0.9?brl((1-r)*100)+'% abaixo da mediana':'perto da mediana';}
  document.getElementById('cuLead').innerHTML='Em '+ano+', a Câmara Municipal de Ouro Preto custou <b>R$ '+brl(op.leg_h)+' por habitante</b> ('+pct(op.leg_p)+' da despesa do município), '+rel('leg_h')+' dos '+N+' municípios mineiros de 50 a 150 mil habitantes (R$ '+brl(M.leg_h)+'); é o '+P.leg_h+'.º maior valor do grupo. A função Administração custou <b>R$ '+brl(op.adm_h)+' por habitante</b> ('+pct(op.adm_p)+' da despesa), '+rel('adm_h')+' (R$ '+brl(M.adm_h)+'; '+P.adm_h+'.º de '+N+'). Como parcela da despesa total, que desconta o tamanho do orçamento, Ouro Preto fica em '+P.leg_p+'.º no Legislativo e em '+P.adm_p+'.º na Administração.';
  // faixas de pontos
  var MXG=Math.max.apply(null,L.map(function(r){return Math.max(r.leg_h,r.adm_h);}))*1.04;
  function strip(k,tit,fmt){var mx=MXG;
   var s='<div class="cu-s"><div class="cu-st">'+tit+'</div><div class="cu-tr">';
   L.slice().sort(function(x,y){return VIZ.indexOf(x.m)-VIZ.indexOf(y.m);}).forEach(function(r){var v=VIZ.indexOf(r.m)>=0,o=r.m==='Ouro Preto';
    s+='<i class="'+(o?'cu-op':v?'cu-viz':'')+'" style="left:'+(r[k]/mx*100).toFixed(2)+'%" title="'+r.m+': '+fmt(r[k])+'"></i>';});
   s+='<b class="cu-md" style="left:'+(M[k]/mx*100).toFixed(2)+'%" title="Mediana: '+fmt(M[k])+'"></b></div>';
   s+='<div class="cu-lb"><span>0</span><span>'+fmt(mx)+'</span></div></div>';return s;}
  var hab=function(v){return 'R$ '+brl(v);};
  document.getElementById('cuStrips').innerHTML=strip('leg_h','Legislativo, R$ por habitante',hab)+strip('adm_h','Administração, R$ por habitante',hab)+'<div class="cu-lb" style="margin-top:-6px"><span></span><span>Mesma escala nos dois gráficos</span></div>';
  // tabela
  var rows=VIZ.map(function(m){return L.filter(function(r){return r.m===m;})[0];}).filter(Boolean);
  var h='<table class="data gc-t"><thead><tr><th>Município</th><th>Legislativo<br>R$/hab</th><th>Legislativo<br>% da despesa</th><th>Administração<br>R$/hab</th><th>Administração<br>% da despesa</th></tr></thead><tbody>';
  rows.forEach(function(r){h+='<tr'+(r.m==='Ouro Preto'?' class="gc-op"':'')+'><td>'+r.m+'</td><td>'+brl(r.leg_h)+'</td><td>'+pct(r.leg_p)+'</td><td>'+brl(r.adm_h)+'</td><td>'+pct(r.adm_p)+'</td></tr>';});
  h+='<tr class="gc-med"><td>Mediana dos '+N+' municípios</td><td>'+brl(M.leg_h)+'</td><td>'+pct(M.leg_p)+'</td><td>'+brl(M.adm_h)+'</td><td>'+pct(M.adm_p)+'</td></tr>';
  h+='<tr class="gc-med"><td>Posição de Ouro Preto (1 = mais caro)</td><td>'+P.leg_h+'.º</td><td>'+P.leg_p+'.º</td><td>'+P.adm_h+'.º</td><td>'+P.adm_p+'.º</td></tr></tbody></table>';
  document.getElementById('cuTab').innerHTML=h;
  document.getElementById('cuAno').textContent=ano;
  // série de Ouro Preto
  var s=anos.map(function(a){var r=R.filter(function(x){return +x.ano===a&&x.municipio==='Ouro Preto';})[0];if(!r)return '';var p=n(r.populacao);
   return a+': Legislativo R$ '+brl(n(r.legislativo)/p)+'/hab, Administração R$ '+brl(n(r.administracao)/p)+'/hab';}).filter(Boolean);
  document.getElementById('cuSerie').textContent=s.length>1?'Ouro Preto ano a ano (valores correntes) — '+s.join('; ')+'.':'';
 }).catch(function(){box.style.display='none';});
}
go();
})();
