/* Mapa 2D e 3D em tela cheia, com o menu de cima visível: mede a altura do menu, trava a rolagem da página
   enquanto um dos mapas está aberto e cria a aba que recolhe o painel de camadas. Estilo em css/mapa-cheio.css. */
(function(){
var B=document.body,R=document.documentElement,V=['v-mapa','v-mapa3d'].map(function(i){return document.getElementById(i);}),H=document.querySelector('header.top'),K='ps-mapa-painel';
if(!H||!V[0]||!V[1])return;
function redesenha(){window.dispatchEvent(new Event('resize'));}
function topo(){R.style.setProperty('--topo',H.offsetHeight+'px');}
topo();if(window.ResizeObserver)new ResizeObserver(topo).observe(H);
var abas=V.map(function(v){var b=document.createElement('button');b.type='button';b.className='mc-aba';b.innerHTML='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
 b.addEventListener('click',function(){var r=!B.classList.contains('mc-rec');recolhe(r);try{localStorage.setItem(K,r?'0':'1');}catch(e){}});v.appendChild(b);return b;});
function recolhe(r){B.classList.toggle('mc-rec',r);abas.forEach(function(b){b.title=r?'Mostrar o painel de camadas':'Recolher o painel de camadas';b.setAttribute('aria-label',b.title);b.setAttribute('aria-expanded',!r);});redesenha();}
var g=null;try{g=localStorage.getItem(K);}catch(e){}
recolhe(g==='0');
/* o painel, os atalhos, a legenda, a linha do tempo e o botão Camadas são os mesmos nas duas vistas: vão para a que está aberta */
function leva(){var d3=V[1].classList.contains('on'),s=d3?V[1]:V[0];if(!d3&&!V[0].classList.contains('on'))return;B.classList.toggle('mp-em3d',d3);
 var p=document.getElementById('mpP'),w=d3?document.getElementById('m3View'):V[0].querySelector('.wg-mapw');if(p.parentNode!==s)s.insertBefore(p,s.firstChild);
 ['wgHelp'].forEach(function(i){var e=document.getElementById(i);if(e&&e.parentNode!==s)p.after(e);});
 ['wgAt','wgLeg','wgTmp','wgFab'].forEach(function(i){var e=document.getElementById(i);if(e&&e.parentNode!==w)w.appendChild(e);});
 document.getElementById('mp2d').setAttribute('aria-pressed',!d3);document.getElementById('mp3d').setAttribute('aria-pressed',d3);
 document.getElementById('mpRol').classList.remove('open');document.dispatchEvent(new Event('pscamadas'));}
document.addEventListener('psmapa',leva);
function sync(){leva();var on=V.some(function(v){return v.classList.contains('on');});if(on===B.classList.contains('mc-aberto'))return;B.classList.toggle('mc-aberto',on);if(on)window.scrollTo(0,0);}
V.forEach(function(v){new MutationObserver(sync).observe(v,{attributes:true,attributeFilter:['class']});});sync();
})();
