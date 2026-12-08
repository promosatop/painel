/* Panorama: busca de endereço no topo e faixa "Agora em Ouro Preto" (dados ao vivo) */
(function(){
function nf(v,d){return Number(v).toLocaleString('pt-BR',{minimumFractionDigits:d||0,maximumFractionDigits:d||0});}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function set(id,v,s){var c=document.getElementById(id);if(!c)return;c.querySelector('.pn-v').innerHTML=v;if(s)c.querySelector('.pn-s').innerHTML=s;}
function falha(id){set(id,'–','Fonte indisponível agora; abra o mapa para tentar de novo');}
function tmo(p,ms){return Promise.race([p,new Promise(function(_,ko){setTimeout(ko,ms);})]);}
var feito=false;
function vivo(){if(feito)return;feito=true;
 // Cemaden (JSONP)
 tmo(new Promise(function(ok,ko){var cb='estacoes',prev=window.estacoes;window.estacoes=function(d){ok(d&&d[0]);if(prev)try{prev(d);}catch(e){}};var sc=document.createElement('script');
  sc.src='https://resources.cemaden.gov.br/dados/311_24.json?callback='+cb+'&_='+Date.now();sc.onerror=ko;document.head.appendChild(sc);}),20000)
 .then(function(d){var est=((d&&d.estacao)||[]).filter(function(x){return /OURO PRETO/i.test(x.cidade||'');}),ok=est.filter(function(x){return x.acumulado!=null;});
  if(!ok.length){set('pnChu','sem dado','Nenhum pluviômetro do município transmitindo agora');return;}
  var mx=ok.reduce(function(a,x){return x.acumulado>a.acumulado?x:a;});try{window.dispatchEvent(new CustomEvent('psat-vivo',{detail:{chuva:+mx.acumulado,est:mx.nomeestacao}}));}catch(e){}
  set('pnChu',nf(mx.acumulado,1)+' mm',mx.acumulado<1?'Sem chuva relevante nos '+ok.length+' pluviômetros do município':'Maior acumulado, em '+esc(mx.nomeestacao)+' ('+ok.length+' pluviômetros)');}).catch(function(){falha('pnChu');});
 // Inmet
 tmo(fetch('https://apiprevmet3.inmet.gov.br/avisos/ativos').then(function(r){return r.json();}),25000).then(function(j){
  var as=[].concat(j.hoje||[],j.futuro||[]).filter(function(a){return (','+a.geocodes+',').indexOf(',3146107,')>=0;});if(!as.length)return;
  var h=document.getElementById('pnInmet');h.innerHTML='<b>⚠️ Alerta do Inmet para Ouro Preto:</b> '+as.map(function(a){return esc(a.descricao)+' ('+esc(a.severidade)+')';}).filter(function(t,i,l){return l.indexOf(t)===i;}).slice(0,3).join('; ')+'. <a href="https://alertas2.inmet.gov.br" target="_blank" rel="noopener">Detalhes no Inmet</a>';h.hidden=false;var sv=as.filter(function(a){return /^(perigo|grande perigo)$/i.test((a.severidade||'').trim());});if(sv.length)try{window.dispatchEvent(new CustomEvent('psat-vivo',{detail:{inmet:sv.map(function(a){return a.descricao+' ('+a.severidade+')';}).filter(function(t,i,l){return l.indexOf(t)===i;}).slice(0,2).join('; ')+'. Acompanhe a chuva e as áreas suscetíveis a deslizamentos no mapa.'}}));}catch(e){}}).catch(function(){});
 // MapBiomas Alerta
 var cql="BBOX(geom,-43.94,-20.64,-43.40,-20.15,'CRS:84') AND (cities='Ouro Preto' OR cities LIKE 'Ouro Preto,%' OR cities LIKE '%,Ouro Preto' OR cities LIKE '%,Ouro Preto,%')";
 tmo(fetch('https://geoserver.alerta.mapbiomas.org/geoserver/wfs?service=WFS&version=2.0.0&request=GetFeature&typeNames=mapbiomas-alertas:dashboard-alert-shapefile&outputFormat=application/json&propertyName=area_ha,detected_at&CQL_FILTER='+encodeURIComponent(cql)).then(function(r){return r.json();}),30000)
 .then(function(j){var lim=new Date();lim.setFullYear(lim.getFullYear()-1);var n=0,ha=0;(j.features||[]).forEach(function(f){var p=f.properties;if(new Date(p.detected_at)>=lim){n++;ha+=+p.area_ha||0;}});
  set('pnAlt',n?nf(n)+(n===1?' alerta':' alertas'):'Nenhum alerta',n?nf(ha,1)+' ha desmatados nos últimos 12 meses (MapBiomas Alerta)':'Nenhum alerta publicado nos últimos 12 meses');}).catch(function(){falha('pnAlt');});
}
function buscar(q){q=(q||'').trim();if(!q){document.getElementById('pnQ').focus();return;}location.hash='#mapa?q='+encodeURIComponent(q);}
document.addEventListener('submit',function(e){if(e.target.id==='pnBusca'){e.preventDefault();buscar(document.getElementById('pnQ').value);}});
document.addEventListener('click',function(e){if(e.target.closest('#pnFicha')){var i=document.getElementById('pnQ');window.scrollTo({top:0,behavior:'smooth'});setTimeout(function(){i.focus();},300);}});
function check(){var s=document.getElementById('v-resumo');if(s&&s.classList.contains('on'))vivo();}
window.addEventListener('load',function(){setTimeout(check,300);});window.addEventListener('hashchange',function(){setTimeout(check,100);});setInterval(check,2000);
})();
