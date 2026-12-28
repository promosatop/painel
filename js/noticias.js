/* Notícias do território: chamada no Início (#ntIni) e página #noticias.
   Lê dados/noticias.json, que guarda só título, veículo, data e link, sem texto nem foto da matéria.
   "ultima_busca" muda a cada busca, mesmo sem notícia nova; "atualizado" só muda quando a lista muda.
   Cada item tem um tema e uma ou mais notícias sobre o mesmo assunto. */
(function(){
// tema da notícia -> aba do painel com os dados do assunto
var TEMAS={agua:['saneamento','Saneamento e qualidade da água'],mineracao:['mineracao','Mineração'],riscos:['riscos','Riscos e desastres'],vegetacao:['vegetacao','Vegetação'],biodiversidade:['biodiversidade','Flora e fauna'],
 atrativos:['atrativos','Atrativos naturais'],patrimonio:['patrimonio','Patrimônio'],urbanizacao:['urbanizacao','Urbanização'],energia:['energia','Energia e emissões'],ar:['ar','Qualidade do ar'],economia:['economia','Economia, trabalho e renda'],populacao:['populacao','População']};
var MES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
var IT=[],FIL='';
function $(i){return document.getElementById(i);}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function dia(s){var p=s.split('-');return new Date(+p[0],p[1]-1,+p[2]);}
function inteira(s){return s.split('-').reverse().join('/');}
function curta(s){var p=s.split('-');return p[2]+'/'+p[1];}
function segunda(s){var d=dia(s);d.setDate(d.getDate()-(d.getDay()+6)%7);return d;}
function semana(a){var b=new Date(a);b.setDate(b.getDate()+6);
 var ma=a.getMonth(),mb=b.getMonth(),ya=a.getFullYear(),yb=b.getFullYear();
 return 'Semana de '+a.getDate()+(ma!==mb?' de '+MES[ma]:'')+(ya!==yb?' de '+ya:'')+' a '+b.getDate()+' de '+MES[mb]+' de '+yb;}
function recente(i){return i.noticias.reduce(function(m,n){return n.data>m?n.data:m;},'');}
function tag(t){return '<span class="nt-tag tc-'+t+'">'+(window.PSAT_TEMAS?window.PSAT_TEMAS.svg(t):'')+esc(TEMAS[t][1])+'</span>';}
function link(n){return '<a class="nt-a" href="'+esc(n.url)+'" target="_blank" rel="noopener">'+esc(n.titulo)+'<span class="vh"> (abre o site do veículo)</span></a><span class="nt-v">'+esc(n.veiculo)+' · '+curta(n.data)+'</span>';}
// até nove notícias recentes, começando por uma de cada tema
function chamada(){var v={},a=[],b=[];IT.forEach(function(i){if(v[i.tema])b.push(i);else{v[i.tema]=1;a.push(i);}});return a.concat(b).slice(0,9);}
function inicio(){var el=$('ntIni');if(!el||!IT.length)return;
 el.innerHTML='<div class="nt-top"><h3>Notícias do território</h3><div class="nt-ctl"><button type="button" class="nt-b" id="ntPausa"></button><button type="button" class="nt-b nt-seta" data-ntm="-1" aria-label="Notícia anterior">‹</button><button type="button" class="nt-b nt-seta" data-ntm="1" aria-label="Próxima notícia">›</button><button type="button" class="linkbtn lk" data-goto="noticias">Ver todas →</button></div></div>'+
  '<div class="nt-trilho" id="ntTrilho">'+chamada().map(function(i){return '<div class="nt-i">'+tag(i.tema)+link(i.noticias[0])+'</div>';}).join('')+'</div>';
 el.hidden=false;carrossel(el,$('ntTrilho'),$('ntPausa'));}
/* Carrossel do Início: avança uma notícia a cada 6 s e dá a volta sem fim (o cartão que sai pela esquerda vai para o fim da fila).
   Para com o mouse em cima, com o foco do teclado, com o toque, fora da tela e no botão Pausar. Quem pede menos movimento no aparelho já o encontra pausado. */
function carrossel(el,tr,bt){
 var calmo=window.matchMedia('(prefers-reduced-motion: reduce)').matches,parado=calmo,sobre=false,foco=false,visivel=false,toque=0;
 function passo(){var c=tr.children;return c.length>1?c[1].offsetLeft-c[0].offsetLeft:0;}
 function sobra(){return tr.scrollWidth-tr.clientWidth>4;}
 function rotulo(){bt.innerHTML='<svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">'+(parado?'<path d="M2.5 1v10l8-5z"/>':'<path d="M2 1h3v10H2zM7 1h3v10H7z"/>')+'</svg>';bt.setAttribute('aria-label',parado?'Passar as notícias automaticamente':'Pausar as notícias');bt.title=parado?'Continuar':'Pausar';}
 function mover(d){var w=passo();if(!w||!sobra())return;tr.classList.remove('toque');
  while(d>0&&tr.scrollLeft>=w-2){var x=tr.scrollLeft;tr.appendChild(tr.firstElementChild);tr.scrollLeft=x-w;}
  if(d<0&&tr.scrollLeft<w-2){var y=tr.scrollLeft;tr.insertBefore(tr.lastElementChild,tr.firstElementChild);tr.scrollLeft=y+w;}
  tr.scrollTo({left:(Math.round(tr.scrollLeft/w)+d)*w,behavior:calmo?'auto':'smooth'});}
 el.querySelectorAll('[data-ntm]').forEach(function(b){b.addEventListener('click',function(){mover(+b.dataset.ntm);});});
 bt.addEventListener('click',function(){parado=!parado;rotulo();});
 el.addEventListener('pointerenter',function(e){sobre=e.pointerType==='mouse';});el.addEventListener('pointerleave',function(){sobre=false;});
 el.addEventListener('focusin',function(e){foco=e.target.matches(':focus-visible');});el.addEventListener('focusout',function(){foco=false;});
 tr.addEventListener('touchstart',function(){toque=Date.now();tr.classList.add('toque');},{passive:true});
 if('IntersectionObserver' in window)new IntersectionObserver(function(e){visivel=e[e.length-1].isIntersecting;},{threshold:.4}).observe(el);else visivel=true;
 rotulo();
 setInterval(function(){if(!parado&&!sobre&&!foco&&visivel&&!document.hidden&&Date.now()-toque>12000)mover(1);},6000);}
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
 inicio();filtros();lista();
 $('ntBusca').textContent='Última busca: '+inteira(d.ultima_busca||d.atualizado)+(IT.length?'. Notícia mais recente: '+inteira(recente(IT[0])):'')+'.';
}).catch(function(){var l=$('ntLista');if(l)l.innerHTML='<p class="note">Não foi possível carregar as notícias agora.</p>';});
})();
