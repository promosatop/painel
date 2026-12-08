/* Aba Sobre em seções: mostra uma de cada vez e abre a certa quando um link aponta para algo dentro dela
   (por exemplo #limitacoes, #glossario, #correcoes, #privacidade). */
(function(){
function grupos(){return [].slice.call(document.querySelectorAll('#v-sobre .sb-grp'));}
function mostrar(k,foco){var g=grupos();if(!g.length)return;
 g.forEach(function(x){x.hidden=x.dataset.sb!==k;});
 document.querySelectorAll('#v-sobre .sb-nav [data-sb]').forEach(function(b){b.setAttribute('aria-selected',b.dataset.sb===k?'true':'false');});
 if(foco){var n=document.querySelector('#v-sobre .sb-nav');if(n)n.scrollIntoView({behavior:'smooth',block:'start'});}}
function abrirPara(id){if(!id)return false;var el=document.getElementById(id);if(!el)return false;var g=el.closest&&el.closest('#v-sobre .sb-grp');
 if(!g&&id.indexOf('sb-')===0)g=el;if(g){mostrar(g.dataset.sb);return true;}return false;}
function doHash(){var h=location.hash.slice(1).split('?')[0];abrirPara(h);}
document.addEventListener('click',function(e){
 var b=e.target.closest('#v-sobre .sb-nav [data-sb]');if(b){mostrar(b.dataset.sb,true);try{history.replaceState(null,'','#sb-'+b.dataset.sb);}catch(x){}return;}
 var g=e.target.closest('[data-goto]');if(g)abrirPara(g.dataset.goto);
 var a=e.target.closest('a[href^="#"]');if(a)abrirPara(a.getAttribute('href').slice(1).split('?')[0]);},true);
document.addEventListener('keydown',function(e){var b=e.target.closest&&e.target.closest('#v-sobre .sb-nav [data-sb]');if(!b||(e.key!=='ArrowRight'&&e.key!=='ArrowLeft'))return;
 var bs=[].slice.call(document.querySelectorAll('#v-sobre .sb-nav [data-sb]')),i=bs.indexOf(b)+(e.key==='ArrowRight'?1:-1);i=(i+bs.length)%bs.length;bs[i].focus();bs[i].click();e.preventDefault();});
window.addEventListener('hashchange',doHash);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',doHash);else doHash();
})();
