/* Tema Qualidade do ar: PM2,5 estimado pelo CAMS (Copernicus), via Open-Meteo. */
(function(){
var MES=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
function tile(v,l,r){return '<div class="tile"><div class="v">'+v+'</div><div class="l">'+l+'</div><div class="r">'+r+'</div></div>';}
function ar(){
 fetch('dados/qualidade_ar_pm25_modelo.csv',{cache:'no-cache'}).then(function(r){return r.ok?r.text():'';}).then(function(t){
  if(!t)return;var d=parseCSV(t);
  var anos={};d.forEach(function(r){var a=+r.ano;anos[a]=anos[a]||{dias:0,ac:0,soma:0};anos[a].dias+=+r.dias;anos[a].ac+=+r.dias_acima_15;anos[a].soma+=(+r.pm25_media)*(+r.dias);});
  var tri=[2023,2024,2025].filter(function(a){return anos[a];}),sd=0,ss=0;tri.forEach(function(a){sd+=anos[a].dias;ss+=anos[a].soma;});
  var med=ss/sd,a24=anos[2024]?anos[2024].ac:0,a23=anos[2023]?anos[2023].ac:0,a25=anos[2025]?anos[2025].ac:0;
  var mm={};d.forEach(function(r){var m=+r.mes;mm[m]=mm[m]||[0,0];mm[m][0]+=(+r.pm25_media)*(+r.dias);mm[m][1]+=+r.dias;});
  var pico=1,pv=0;Object.keys(mm).forEach(function(m){var v=mm[m][0]/mm[m][1];if(v>pv){pv=v;pico=+m;}});
  document.getElementById('arTiles').innerHTML=
   tile('1','estação no cadastro do Estado, no Mota (Miguel Burnier), da Vale, segundo estudo da empresa; não encontramos estação pública no município','Semad, rede de qualidade do ar (IDE-Sisema)')+
   tile(nf(med,1)+' µg/m³','de partículas finas (PM2,5) em média em 2023–2025, segundo modelo; a referência anual da OMS é 5 µg/m³','Copernicus (CAMS)')+
   tile(String(a24),'dias acima da referência diária da OMS (15 µg/m³) em 2024, ano de muitas queimadas; foram '+a23+' em 2023 e '+a25+' em 2025','Copernicus (CAMS)')+
   tile(MES[pico-1].replace(/^./,function(c){return c.toUpperCase();}),'é o mês com o ar mais carregado, em média, no fim da estação seca','Copernicus (CAMS)');
  var x=d.map(function(r){return MES[+r.mes-1]+'/'+String(r.ano).slice(2);});
  var ser=[{name:'PM2,5 (média mensal)',color:'--s1',values:d.map(function(r){return +r.pm25_media;})},{name:'Máxima diária no mês',color:'--text-secondary',values:d.map(function(r){return +r.pm25_max_diaria;})}];
  lineChart('cArPm',{x:x,series:ser,zero:true,ref:{v:15,label:'OMS'},yfmt:function(v){return nf(v,0);},tfmt:function(v){return nf(v,1)+' µg/m³';}});
  if(window.seriesTable)seriesTable('cArPm',x,ser,function(v){return v==null?'–':nf(v,1);});
 });
}
var feito=0;
function check(){var s=document.getElementById('v-ar');if(s&&s.classList.contains('on')&&!feito){feito=1;ar();}}
document.addEventListener('click',function(){setTimeout(check,40);});
window.addEventListener('hashchange',function(){setTimeout(check,60);});
window.addEventListener('load',function(){setTimeout(check,200);});
var v=document.getElementById('v-ar');if(v&&window.MutationObserver)new MutationObserver(check).observe(v,{attributes:true,attributeFilter:['class']});
})();
