/* Aba Soluções: recomendações do capítulo 7 do relatório, filtráveis por ator. */
(function(){
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function init(){var lista=document.getElementById('soLista'),fil=document.getElementById('soFiltro');if(!lista)return;
 fetch('dados/recomendacoes.csv',{cache:'no-cache'}).then(function(r){return r.text();}).then(function(t){
  var R=parseCSV(t).filter(function(r){return r.ator;});var atores=[];R.forEach(function(r){if(atores.indexOf(r.ator)<0)atores.push(r.ator);});
  var cur='Todos';
  function draw(){lista.innerHTML=R.filter(function(r){return cur==='Todos'||r.ator===cur;}).map(function(r){
    return '<article class="so-item"><div class="so-ator">'+esc(r.ator)+'</div><p class="so-txt">'+esc(r.recomendacao)+'</p><div class="so-pe"><span>'+(r.capitulos==='Painel'?'Proposta do painel · <button class="linkbtn lk" data-goto="capacidade">detalhes</button>':r.capitulos==='Passivo'?'Proposta do painel · <button class="linkbtn lk" data-goto="passivo">passivo de investimentos</button>':'Relatório, '+(/^\d/.test(r.capitulos)?'seção ':'')+esc(r.capitulos))+'</span>'+(r.aba?'<button class="linkbtn lk" data-goto="'+esc(r.aba)+'">Ver em '+esc(r.aba_nome)+' →</button>':'')+'</div></article>';}).join('');}
  fil.innerHTML=['Todos'].concat(atores).map(function(a){return '<button type="button" aria-pressed="'+(a===cur)+'" data-a="'+esc(a)+'">'+esc(a==='Todos'?'Todos ('+R.length+')':a.replace(/ \(.*\)/,''))+'</button>';}).join('');
  fil.addEventListener('click',function(e){var b=e.target.closest('button[data-a]');if(!b)return;cur=b.getAttribute('data-a');[].forEach.call(fil.children,function(x){x.setAttribute('aria-pressed',String(x===b));});draw();});
  draw();});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
