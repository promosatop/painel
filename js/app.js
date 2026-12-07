/* Tema Vegetação: APPs sem vegetação nativa (cruzamento PromoSAT-OP) */
(function(){
var OK=false,COR={'Pastagem':'#e6b422','Mosaico de usos':'#f0cf6a','Silvicultura':'#8e5ea2','Mineração':'#7a4e1d','Área urbanizada':'#d62828','Outras áreas não vegetadas':'#888','Café':'#a0522d','Outras lavouras temporárias':'#c9a227'};
var NAT={3:1,4:1,5:1,6:1,11:1,12:1,13:1,23:1,29:1,32:1,49:1,50:1,33:1};
function n(v,d){return Number(v).toLocaleString('pt-BR',{minimumFractionDigits:d||0,maximumFractionDigits:d||0});}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function fill(){if(OK)return;var el=document.getElementById('appCard');if(!el)return;OK=true;
 fetch('dados/app_vegetacao.json',{cache:'no-cache'}).then(function(r){return r.json();}).then(function(d){var T=d.total,nm=d.nomes_classes;
  var usos=Object.keys(T.classes).filter(function(c){return !NAT[c];}).map(function(c){return [nm[c]||c,T.classes[c]];}).sort(function(a,b){return b[1]-a[1];});
  document.getElementById('appTiles').innerHTML=[[n(T.total_ha),'hectares de APP mapeada no município ('+n(100*T.total_ha/124442,1)+'% do território)'],
   [n(T.pct_antropica,1)+'%',n(T.antropica_ha)+' ha de APP sem vegetação nativa em 2025'],
   [n(d.convertida_pos2008_ha),'hectares de APP que tinham vegetação nativa em 2008 e não têm mais'],
   [n(usos[0][1]),'hectares de '+esc(usos[0][0].toLowerCase())+' em APP, o principal uso']].map(function(x){return '<div class="tile"><div class="v">'+x[0]+'</div><div class="l">'+x[1]+'</div></div>';}).join('');
  var mx=usos[0][1];document.getElementById('appUsos').innerHTML=usos.filter(function(u){return u[1]>=1;}).map(function(u){return '<div style="display:grid;grid-template-columns:150px 1fr 70px;gap:6px;align-items:center;font-size:12.5px;margin:3px 0"><span>'+esc(u[0])+'</span><span style="background:var(--border);border-radius:3px;height:12px"><span style="display:block;height:12px;border-radius:3px;width:'+(100*u[1]/mx)+'%;background:'+(COR[u[0]]||'#999')+'"></span></span><span style="text-align:right">'+n(u[1])+' ha</span></div>';}).join('')+'<div class="sub" style="font-size:11.5px;margin-top:6px">Dos '+n(d.convertida_pos2008_ha)+' ha convertidos depois de 2008: '+Object.keys(d.convertida_pos2008_por_uso).sort(function(a,b){return d.convertida_pos2008_por_uso[b]-d.convertida_pos2008_por_uso[a];}).filter(function(k){return d.convertida_pos2008_por_uso[k]>=10;}).map(function(k){return esc(k.toLowerCase())+' '+n(d.convertida_pos2008_por_uso[k])+' ha';}).join(', ')+'.</div>';
  document.querySelector('#appTipos tbody').innerHTML=d.tipos.map(function(t){var v=d.por_tipo[t];return '<tr><td>'+esc(t)+'</td><td>'+n(v.total_ha)+'</td><td>'+n(v.antropica_ha)+' ha ('+n(v.pct_antropica,1)+'%)</td></tr>';}).join('');
  var ys=Object.keys(d.serie).map(Number).sort(),vs=ys.map(function(y){return d.serie[y].antropica_ha;}),lo=Math.min.apply(null,vs)*0.97,hi=Math.max.apply(null,vs)*1.02,W=640,H=170,px=function(i){return 40+i*(W-50)/(ys.length-1);},py=function(v){return 10+(H-35)*(1-(v-lo)/(hi-lo));};
  var path=vs.map(function(v,i){return (i?'L':'M')+px(i).toFixed(1)+','+py(v).toFixed(1);}).join('');
  var ticks=[lo,(lo+hi)/2,hi].map(function(v){return '<text x="34" y="'+(py(v)+4)+'" text-anchor="end" font-size="10" fill="currentColor">'+n(v)+'</text>';}).join('');
  var xt=ys.filter(function(y){return y%10===5||y===2025;}).map(function(y){var i=ys.indexOf(y);return '<text x="'+px(i)+'" y="'+(H-8)+'" text-anchor="middle" font-size="10" fill="currentColor">'+y+'</text>';}).join('');
  document.getElementById('appSerie').innerHTML='<svg viewBox="0 0 '+W+' '+H+'" style="width:100%;max-width:680px;height:auto;color:var(--text-secondary,#666)" role="img" aria-label="APPs sem vegetação nativa de 1985 a 2025"><line x1="40" x2="'+(W-10)+'" y1="'+py(lo)+'" y2="'+py(lo)+'" stroke="currentColor" stroke-opacity=".3"/>'+ticks+xt+'<path d="'+path+'" fill="none" stroke="#c2531b" stroke-width="2.5"/><circle cx="'+px(ys.length-1)+'" cy="'+py(vs[vs.length-1])+'" r="4" fill="#c2531b"/><text x="'+(px(ys.length-1)-6)+'" y="'+(py(vs[vs.length-1])-8)+'" text-anchor="end" font-size="11" font-weight="600" fill="#c2531b">'+n(vs[vs.length-1])+' ha em 2025</text></svg>';
 }).catch(function(){OK=false;});}
function check(){var s=document.getElementById('v-vegetacao');if(s&&s.classList.contains('on'))fill();}
window.addEventListener('hashchange',function(){setTimeout(check,80);});window.addEventListener('load',function(){setTimeout(check,400);});setInterval(check,1500);
})();
