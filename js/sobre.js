/* Aba Sobre: citações (data de acesso e botão copiar) e registro de correções (dados/correcoes.csv). */
(function(){
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
var MES=['jan.','fev.','mar.','abr.','maio','jun.','jul.','ago.','set.','out.','nov.','dez.'];
function hoje(){var d=new Date();return d.getDate()+' '+MES[d.getMonth()]+' '+d.getFullYear();}
function dbr(s){var m=String(s||'').match(/(\d{4})-(\d{2})-(\d{2})/);return m?m[3]+'/'+m[2]+'/'+m[1]:esc(s);}
function init(){
 document.querySelectorAll('.cite-hoje').forEach(function(e){e.textContent=hoje();});
 document.addEventListener('click',function(e){var b=e.target.closest('[data-copy]');if(!b)return;var t=document.getElementById(b.dataset.copy).innerText;
  var ok=function(){var o=b.textContent;b.textContent='copiado!';setTimeout(function(){b.textContent=o;},1600);};
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(ok,function(){fallback(t);ok();});else{fallback(t);ok();}});
 atualizacoes();
 var box=document.getElementById('corTab');if(!box)return;
 fetch('dados/correcoes.csv',{cache:'no-cache'}).then(function(r){return r.text();}).then(function(t){var R=(window.parseCSV?window.parseCSV(t):[]).filter(function(r){return r.data;});
  if(!R.length){box.innerHTML='<p class="sub">Nenhuma correção registrada até o momento.</p>';return;}
  R.sort(function(a,b){return b.data.localeCompare(a.data);});
  box.innerHTML='<table class="data cor"><thead><tr><th>Data</th><th>Onde e o que mudou</th><th>Antes → depois</th></tr></thead><tbody>'+R.map(function(r){
   var tp=r.tipo||'correção';return '<tr><td style="white-space:nowrap">'+dbr(r.data)+'<div class="sub" style="margin-top:3px;font-size:11.5px;text-transform:uppercase;letter-spacing:.03em">'+esc(tp)+'</div></td><td><b>'+esc(r.onde)+'</b><br>'+esc(r.o_que_mudou)+'<div class="sub" style="margin-top:3px">'+esc(r.motivo)+'</div></td><td><span class="cor-antes">'+esc(r.antes)+'</span><br>→ '+esc(r.depois)+'</td></tr>';}).join('')+'</tbody></table>';})
 .catch(function(){box.innerHTML='<p class="sub">Não foi possível carregar o registro. <a href="dados/correcoes.csv">Abrir o CSV</a>.</p>';});}
function atualizacoes(){
 fetch('dados/atualizacoes.csv',{cache:'no-cache'}).then(function(r){return r.ok?r.text():'';}).then(function(t){if(!t||!window.parseCSV)return;
  var R=window.parseCSV(t).filter(function(r){return r.arquivo;});if(!R.length)return;
  var ult=R.map(function(r){return r.verificado_em;}).sort().pop()||'';
  var ft=document.getElementById('ftAtu');if(ft&&ult)ft.textContent='Dados conferidos automaticamente em '+dbr(ult);
  var cor={'ok':'var(--good-ink)','atualizado':'var(--good-ink)','sem novidade':'var(--text-secondary)','retido':'var(--warn-ink)','falhou':'var(--critical-ink)'};
  var box=document.getElementById('atuTab');if(!box)return;
  box.innerHTML='<p class="sub" style="margin:6px 0">Última verificação automática: <b>'+dbr(ult)+(ult.length>10?' às '+esc(ult.slice(11)):'')+'</b></p><table class="data"><thead><tr><th>Fonte</th><th>Resultado</th></tr></thead><tbody>'+R.map(function(r){
   return '<tr><td><b>'+esc(r.fonte)+'</b>'+(r.arquivo.charAt(0)==='('?'':'<div class="sub" style="margin-top:2px"><a href="dados/'+esc(r.arquivo)+'">'+esc(r.arquivo)+'</a></div>')+'</td><td><span style="color:'+(cor[r.status]||'inherit')+';font-weight:600">'+esc(r.status)+'</span><div class="sub" style="margin-top:2px">'+esc(r.detalhe)+'</div></td></tr>';}).join('')+'</tbody></table>';}).catch(function(){});}
function fallback(t){var a=document.createElement('textarea');a.value=t;a.style.position='fixed';a.style.opacity='0';document.body.appendChild(a);a.select();try{document.execCommand('copy');}catch(e){}a.remove();}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
