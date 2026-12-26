/* Tema Qualidade de vida: placar, índice território × economia e IPS regional. */
(function(){
function get(u){return fetch(u,{cache:'no-cache'}).then(function(r){return r.text();}).then(parseCSV);}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function f(v){if(v===''||v==null)return '–';v=+v;return v>=1000?nf(v,0):nf(v,v%1?(String(v).split('.')[1]||'').length>1?2:1:0);}
var LEI={melhora:['↗ melhora','--good-ink'],boa:['bom nível','--good-ink'],estavel:['→ estável','--text-secondary'],parado:['→ quase parado','--text-secondary'],piora:['↘ piora','--critical-ink'],distante:['! distante','--critical-ink']};
var CASA={saude:'Saúde',condicoes:'Educação',educacao:'Educação','trabalho-renda':'Trabalho e renda',saneamento:'Saneamento',urbanizacao:'Urbanização',riscos:'Riscos',seguranca:'Segurança pública',energia:'Energia'};
function init(){if(!document.getElementById('v-qualidade'))return;
 get('dados/qualidade_vida.csv').then(function(T){var t=document.getElementById('qvTable');
  t.innerHTML='<table class="data"><thead><tr><th>Dimensão</th><th>Indicador</th><th style="text-align:right">Antes</th><th style="text-align:right">Agora</th><th style="text-align:right">Leitura</th></tr></thead><tbody>'+T.map(function(r){var l=LEI[r.leitura]||[r.leitura,'--text-secondary'];
   return '<tr><td>'+esc(r.dimensao)+'</td><td>'+esc(r.indicador)+'<div class="sub" style="margin:2px 0 0">'+esc(r.fonte)+(r.tema&&CASA[r.tema]?' · <button class="linkbtn lk" data-goto="'+esc(r.tema)+'">ver em '+CASA[r.tema]+' →</button>':'')+'</div></td><td class="n">'+f(r.antes)+(r.ano_antes?' <small style="color:var(--text-secondary)">('+esc(r.ano_antes)+')</small>':'')+'</td><td class="n"><b>'+f(r.agora)+'</b> <small style="color:var(--text-secondary)">('+esc(r.ano_agora)+')</small></td><td class="n"><span style="color:var('+l[1]+');font-weight:600">'+l[0]+'</span></td></tr>';}).join('')+'</tbody></table>';});
 get('dados/ips_2026.csv').then(function(T){hbar('cQvIps',{items:T.map(function(r){return {label:r.municipio,v:+r.ips,color:r.municipio==='Ouro Preto'?'--s1':'--axis'};}),fmt:function(d){return nf(d.v,1);},tip:function(d){var r=T.find(function(x){return x.municipio===d.label;});return '<b>'+d.label+'</b><br>IPS 2026: <b>'+nf(d.v,2)+'</b><br>'+nf(+r.posicao_nacional,0)+'º lugar entre 5.570 municípios';}});});
 Promise.all([get('dados/uso_solo_ouro_preto.csv'),get('dados/vab_setores.csv'),get('dados/ipca_dezembro.csv')]).then(function(a){
  var U={},V={},I={};a[0].forEach(function(r){U[+r.ano]=r;});a[2].forEach(function(r){I[+r.ano]=+r.indice_dezembro;});
  a[1].filter(function(r){return r.municipio==='Ouro Preto';}).forEach(function(r){V[+r.ano]=(+r.agropecuaria)+(+r.industria)+(+r.servicos)+(+r.administracao_publica);});
  var anos=Object.keys(U).map(Number).filter(function(y){return y>=1986;}).sort(); // 1985 parece subestimado na mineração
  function idx(fn){var b=fn(anos[0]);return anos.map(function(y){return Math.round(fn(y)/b*1000)/10;});}
  var s=[{name:'Minerada',color:'--critical',values:idx(function(y){return +U[y].mineracao_ha;})},
         {name:'Urbanizada',color:'--s1',values:idx(function(y){return +U[y].urbano_ha;})},
         {name:'Vegetação',color:'--s2',values:idx(function(y){return +U[y].vegetacao_nativa_ha;})}];
  lineChart('cQvIdx',{x:anos,series:s,directLabels:true,yfmt:function(v){return nf(v,0);},tfmt:function(v){return nf(v,1);}});
  seriesTable('cQvIdx',anos,s,function(v){return v==null?'–':nf(v,1);});});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
