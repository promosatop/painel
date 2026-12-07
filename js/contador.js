/* Contador de visitas GoatCounter: sem cookies e sem dados pessoais. Conta cada aba visitada (#mapa, #participe...).
   Para ativar, crie a conta gratuita em https://www.goatcounter.com e cole aqui o código escolhido
   (o que vem antes de .goatcounter.com). Enquanto estiver vazio, nada é contado nem carregado. */
(function(){
var GC_CODE='promosatop';
if(!GC_CODE||/^(localhost|127\.)/.test(location.hostname))return;
var last='';
function path(){return location.pathname+(location.hash&&location.hash!=='#'?location.hash.split('?')[0]:'#resumo');}
function count(){var p=path();if(p===last||!window.goatcounter||!window.goatcounter.count)return;last=p;
 window.goatcounter.count({path:p,title:document.title,referrer:last?null:document.referrer});}
window.goatcounter={no_onload:true};
var s=document.createElement('script');s.async=true;s.src='//gc.zgo.at/count.js';
s.setAttribute('data-goatcounter','https://'+GC_CODE+'.goatcounter.com/count');s.onload=function(){setTimeout(count,300);};
document.head.appendChild(s);
var rs=history.replaceState;history.replaceState=function(){var r=rs.apply(this,arguments);setTimeout(count,50);return r;};
window.addEventListener('hashchange',function(){setTimeout(count,50);});
})();
