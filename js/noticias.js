/* Notícias do território: chamada no Início (#ntIni) e página #noticias.
   Lê dados/noticias.json, que só recebe notícias aprovadas pela equipe: título, veículo, data e link, sem texto nem foto da matéria.
   Cada item tem um tema e uma ou mais notícias sobre o mesmo assunto. */
(function(){
// tema da notícia -> aba do painel com os dados do assunto
var TEMAS={agua:['saneamento','Água e saneamento'],mineracao:['mineracao','Mineração'],riscos:['riscos','Riscos e desastres'],vegetacao:['vegetacao','Vegetação'],biodiversidade:['biodiversidade','Flora e fauna'],
 atrativos:['atrativos','Atrativos naturais'],patrimonio:['patrimonio','Patrimônio'],urbanizacao:['urbanizacao','Urbanização'],energia:['energia','Energia e emissões'],ar:['ar','Qualidade do ar'],economia:['economia','Economia, trabalho e renda'],populacao:['populacao','População']};
var MES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
var IT=[],FIL='';
function $(i){return document.getElementById(i);}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function dia(s){var p=s.split('-');return new Date(+p[0],p[1]-1,+p[2]);}
function curta(s){var p=s.split('-');return p[2]+'/'+p[1];}
function segunda(s){var d=dia(s);d.setDate(d.getDate()-(d.getDay()+6)%7);return d;}
function semana(a){var b=new Date(a);b.setDate(b.getDate()+6);
 var ma=a.getMonth(),mb=b.getMonth(),ya=a.getFullYear(),yb=b.getFullYear();
 return 'Semana de '+a.getDate()+(ma!==mb?' de '+MES[ma]:'')+(ya!==yb?' de '+ya:'')+' a '+b.getDate()+' de '+MES[mb]+' de '+yb;}
function recente(i){return i.noticias.reduce(function(m,n){return n.data>m?n.data:m;},'');}
function tag(t){return '<span class="nt-tag tc-'+t+'">'+(window.PSAT_TEMAS?window.PSAT_TEMAS.svg(t):'')+esc(TEMAS[t][1])+'</span>';}
function link(n){return '<a class="nt-a" href="'+esc(n.url)+'" target="_blank" rel="noopener">'+esc(n.titulo)+'<span class="vh"> (abre o site do veículo)</span></a><span class="nt-v">'+esc(n.veiculo)+' · '+curta(n.data)+'</span>';}
// as três mais recentes, de temas diferentes quando houver
function tres(){var v={},a=[],b=[];IT.forEach(function(i){if(v[i.tema])b.push(i);else{v[i.tema]=1;a.push(i);}});return a.concat(b).slice(0,3);}
function inicio(){var el=$('ntIni');if(!el||!IT.length)return;
 el.innerHTML='<div class="nt-top"><h3>Notícias do território</h3><button type="button" class="linkbtn lk" data-goto="noticias">Ver todas →</button></div>'+
  '<div class="nt-tres">'+tres().map(function(i){return '<div class="nt-i">'+tag(i.tema)+link(i.noticias[0])+'</div>';}).join('')+'</div>';
 el.hidden=false;}
function filtros(){var c={};IT.forEach(function(i){c[i.tema]=(c[i.tema]||0)+1;});
 $('ntFil').innerHTML='<button type="button" class="chipbtn" data-nt="" aria-pressed="'+(FIL===''?'true':'false')+'">Todos os temas</button>'+
  Object.keys(TEMAS).filter(function(t){return c[t];}).map(function(t){return '<button type="button" class="chipbtn" data-nt="'+t+'" aria-pressed="'+(FIL===t?'true':'false')+'">'+esc(TEMAS[t][1])+' ('+c[t]+')</button>';}).join('');}
function lista(){var g={},ord=[];
 IT.filter(function(i){return !FIL||i.tema===FIL;}).forEach(function(i){var s=segunda(recente(i)),k=+s;if(!g[k]){g[k]=[];ord.push(k);}g[k].push(i);});
 $('ntLista').innerHTML=ord.map(function(k,n){
  return '<details class="card nt-sem"'+(n<2||FIL?' open':'')+'><summary>'+semana(new Date(k))+'</summary>'+g[k].map(function(i){
   return '<div class="nt-lin">'+tag(i.tema)+'<div class="nt-ns">'+i.noticias.map(function(x){return '<div class="nt-i">'+link(x)+'</div>';}).join('')+'</div>'+
    '<button type="button" class="linkbtn lk nt-ir" data-goto="'+TEMAS[i.tema][0]+'" aria-label="Ver os dados do painel sobre '+esc(TEMAS[i.tema][1])+'">Ver os dados →</button></div>';}).join('')+'</details>';}).join('');}
document.addEventListener('click',function(e){var b=e.target.closest('[data-nt]');if(!b)return;FIL=b.dataset.nt;filtros();lista();var f=document.querySelector('#ntFil [data-nt="'+FIL+'"]');if(f)f.focus();});
fetch('dados/noticias.json',{cache:'no-cache'}).then(function(r){if(!r.ok)throw 0;return r.json();}).then(function(d){
 IT=d.itens.filter(function(i){return TEMAS[i.tema]&&i.noticias.length;});
 IT=IT.map(function(i,n){return [i,n];}).sort(function(a,b){var x=recente(a[0]),y=recente(b[0]);return x<y?1:x>y?-1:a[1]-b[1];}).map(function(p){return p[0];});
 inicio();filtros();lista();$('ntAtu').textContent='Atualizado em '+d.atualizado.split('-').reverse().join('/')+'.';
}).catch(function(){var l=$('ntLista');if(l)l.innerHTML='<p class="note">Não foi possível carregar as notícias agora.</p>';});
})();
