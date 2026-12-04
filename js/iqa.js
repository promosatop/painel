/* Qualidade da água (IQA do Igam): grade estação × ano no tema Água e saneamento. */
(function(){
var COR={'Excelente':'#1f6fb2','Bom':'#0e8a6f','Médio':'#e0a21b','Ruim':'#d9622b','Muito ruim':'#b42324'};
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function init(){var box=document.getElementById('iqaGrid');if(!box)return;
 fetch('dados/qualidade_agua_iqa.csv',{cache:'no-cache'}).then(function(r){return r.text();}).then(function(t){var R=parseCSV(t);if(!R.length)return;
  var anos=[...new Set(R.map(function(r){return +r.ano;}))].sort(),est=[];R.forEach(function(r){if(!est.find(function(e){return e.id===r.estacao;}))est.push({id:r.estacao,curso:r.curso_dagua,bacia:r.bacia});});
  est.sort(function(a,b){return a.bacia.localeCompare(b.bacia)||a.curso.localeCompare(b.curso);});
  var by={};R.forEach(function(r){by[r.estacao+'|'+r.ano]=r;});
  var h='<table class="iqa-grid"><thead><tr><th>Estação</th>'+anos.map(function(a){return '<th>'+(a%5===0||a===anos[anos.length-1]?a:'')+'</th>';}).join('')+'</tr></thead><tbody>'+
   est.map(function(e){return '<tr><th scope="row"><b>'+esc(e.curso)+'</b><span>'+esc(e.id)+' · bacia do '+esc(e.bacia)+'</span></th>'+anos.map(function(a){var r=by[e.id+'|'+a];if(!r)return '<td class="vz" title="'+a+': sem coleta"></td>';var lab=a+': '+r.classe+(r.iqa?' (IQA '+nf(+r.iqa,1)+')':'');return '<td style="background:'+(COR[r.classe]||'#999')+'" title="'+esc(lab)+'" aria-label="'+esc(lab)+'"></td>';}).join('')+'</tr>';}).join('')+'</tbody></table>'+
   '<div class="iqa-leg">'+Object.keys(COR).map(function(k){return '<span><i style="background:'+COR[k]+'"></i>'+k+'</span>';}).join('')+'<span><i class="vz"></i>Sem coleta</span></div>';
  box.innerHTML=h;
  [].forEach.call(box.querySelectorAll('td[title]'),function(td){td.addEventListener('mousemove',function(ev){showTip(esc(td.getAttribute('title')),ev,box);});td.addEventListener('mouseleave',hideTip);});
 });}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
