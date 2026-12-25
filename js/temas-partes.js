/* Menu dentro de um tema: uma parte de cada vez. Serve a qualquer tema que tenha, no index.html, .mt-topo, .mt-nav com
   botões [data-mt="id do grupo"] e grupos .mt-grp com esse id. Um link para algo dentro de uma parte abre a parte certa.
   Quando uma parte abre, o grupo recebe o evento "parte" (os mapas usam para acertar o tamanho).
   Também traz barras100(), as barras de 100% por distrito usadas em Saneamento, População e Desigualdade. */
(function(){
[].forEach.call(document.querySelectorAll('section.view'),function(V){
 var N=V.querySelector('.mt-nav');if(!N)return;
 var G=[].slice.call(V.querySelectorAll('.mt-grp')),B=[].slice.call(N.querySelectorAll('[data-mt]'));
 function parte(id){G.forEach(function(g){g.hidden=g.id!==id;});
  B.forEach(function(b){var on=b.dataset.mt===id;b.setAttribute('aria-selected',on?'true':'false');b.tabIndex=on?0:-1;});
  if(typeof redrawVisible==='function')redrawVisible();
  document.getElementById(id).dispatchEvent(new Event('parte'));}
 function abrirPara(id){if(!id)return;if('v-'+id===V.id){parte(G[0].id);return;}
  var e=document.getElementById(id),g=e&&V.contains(e)&&e.closest('.mt-grp');if(g)parte(g.id);}
 function doHash(){abrirPara(location.hash.slice(1).split('?')[0]);}
 B.forEach(function(b,i){
  b.addEventListener('click',function(){parte(b.dataset.mt);
   if(N.getBoundingClientRect().top<=60)V.querySelector('.mt-topo').scrollIntoView({block:'start'});
   try{history.replaceState(null,'','#'+b.dataset.mt);}catch(x){}});
  b.addEventListener('keydown',function(e){if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return;e.preventDefault();
   var p=B[(i+(e.key==='ArrowRight'?1:-1)+B.length)%B.length];p.focus();p.click();});});
 document.addEventListener('click',function(e){var g=e.target.closest('[data-goto],[data-v]');if(g)abrirPara(g.dataset.goto||g.dataset.v);
  var a=e.target.closest('a[href^="#"]');if(a)abrirPara(a.getAttribute('href').slice(1).split('?')[0]);},true);
 window.addEventListener('hashchange',doHash);doHash();
});

/* C: [nome, classe de cor]; L: [{nome, v: [valores], forte}]. Mostra a parte de cada categoria, em %. */
window.barras100=function(id,C,L,cab){var h=document.getElementById(id);if(!h)return;
 function pct(l,i){var t=l.v.reduce(function(a,b){return a+b;},0);return t?l.v[i]/t*100:0;}
 h.innerHTML='<div class="legend b1-lg">'+C.map(function(c){return '<span><i class="'+c[1]+'"></i>'+c[0]+'</span>';}).join('')+'</div>'+L.map(function(l){
  return '<div class="b1'+(l.forte?' b1-f':'')+'"><span class="b1-n">'+l.nome+'</span><div class="b1-b" role="img" aria-label="'+l.nome+': '+C.map(function(c,i){return c[0].toLowerCase()+', '+nf(pct(l,i),0)+'%';}).join('; ')+'">'+
   C.map(function(c,i){var p=pct(l,i);return p?'<span class="'+c[1]+'" style="width:'+p.toFixed(2)+'%" title="'+c[0]+': '+nf(p,1)+'%">'+(p>=8?nf(p,0)+'%':'')+'</span>':'';}).join('')+'</div></div>';}).join('');
 TABLES[id]=function(){return tableHTML([cab].concat(C.map(function(c){return c[0]+' (%)';})),L.map(function(l){return [l.nome].concat(C.map(function(c,i){return nf(pct(l,i),1);}));}));};};
})();
