/* Faixa "No Instagram" do Início (#igIni). Lê dados/instagram.json, com os Reels escolhidos pela equipe.
   Mostra só a capa, guardada no próprio painel, e o link: nada é carregado da Meta. O item com "destaque" vem primeiro; os outros, do mais novo ao mais antigo. */
(function(){
var el=document.getElementById('igIni');if(!el)return;
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function item(i){var p=i.data.split('-');
 return '<li class="ig-i"><a class="ig-a" href="'+esc(i.url)+'" target="_blank" rel="noopener" aria-label="Assistir no Instagram: '+esc(i.titulo)+'">'+
  '<span class="ig-capa"><img src="'+esc(i.capa)+'" alt="" width="540" height="960" loading="lazy">'+(i.destaque?'<span class="ig-sel">Destaque</span>':'')+
  '<span class="ig-play" aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg></span></span>'+
  '<b class="ig-t">'+esc(i.titulo)+'</b></a>'+
  '<span class="ig-p"><time datetime="'+esc(i.data)+'">'+p[2]+'/'+p[1]+'</time><button type="button" class="linkbtn lk" data-goto="'+esc(i.destino)+'" aria-label="Ver os dados: '+esc(i.titulo)+'">Ver os dados →</button></span></li>';}
fetch('dados/instagram.json',{cache:'no-cache'}).then(function(r){if(!r.ok)throw 0;return r.json();}).then(function(j){
 var l=(j.itens||[]).slice().sort(function(a,b){return (b.destaque?1:0)-(a.destaque?1:0)||(a.data<b.data?1:-1);}).slice(0,4);if(!l.length)return;
 var cr=l.map(function(i){return i.credito;}).filter(function(c,k,a){return c&&a.indexOf(c)===k;});
 el.innerHTML='<div class="ig-top"><h3>No Instagram</h3><a class="lk" href="https://www.instagram.com/observe.ouropreto/" target="_blank" rel="noopener">Seguir @observe.ouropreto</a></div><ul class="ig-l">'+l.map(item).join('')+'</ul>'+(cr.length?'<p class="ig-cr">Fotos das capas: '+esc(cr.join('; '))+'.</p>':'');
 el.hidden=false;}).catch(function(){});
})();
