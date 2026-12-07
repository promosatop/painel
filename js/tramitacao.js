/* Bloco Em tramitação, no tema Mineração: eventos minerários recentes (ANM) */
(function(){
var D=null;
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function nrm(t){return String(t||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();}
function br(d){var m=String(d||'').match(/(\d{4})-(\d{2})-(\d{2})/);return m?m[3]+'/'+m[2]+'/'+m[1]:esc(d);}
function minLista(){if(!D)return;var q=nrm(document.getElementById('trQ').value),all=document.getElementById('trAll').checked;
 var ls=D.mineracao.filter(function(x){return (all||x.relevante)&&(!q||nrm(x.processo+' '+x.fase+' '+x.subs+' '+x.evento).indexOf(q)>=0);});
 document.querySelector('#trMin tbody').innerHTML=ls.length?ls.map(function(x){return '<tr><td style="white-space:nowrap">'+br(x.data)+'</td><td style="white-space:nowrap">'+esc(x.processo)+'</td><td>'+esc(x.fase)+'</td><td>'+esc(x.subs)+'</td><td>'+esc(x.evento)+'</td><td style="white-space:nowrap"><a href="#mapa?c='+x.lat+','+x.lon+',14&l=lim,dis,mask,anm&f='+x.lat+','+x.lon+'">Ver no mapa</a></td></tr>';}).join(''):'<tr><td colspan="6" class="sub">Nenhum evento com esse filtro.</td></tr>';}
function fill(){if(D)return;D={};fetch('dados/tramitacao.json',{cache:'no-cache'}).then(function(r){if(!r.ok)throw 0;return r.json();}).then(function(d){D=d;
 var rel=d.mineracao.filter(function(x){return x.relevante;}),d90=new Date(Date.now()-90*864e5).toISOString().slice(0,10);
 document.getElementById('trTiles').innerHTML=[[d.mineracao.length,'processos minerários no município com movimento na ANM nos últimos 12 meses'],[rel.filter(function(x){return x.data>=d90;}).length,'eventos relevantes na ANM nos últimos 90 dias'],[d.mineracao.filter(function(x){return x.data>=d90;}).length,'movimentos de qualquer tipo nos últimos 90 dias'],[(function(){var c={};rel.forEach(function(x){c[x.subs]=(c[x.subs]||0)+1;});var k=Object.keys(c).sort(function(a,b){return c[b]-c[a];})[0];return k?esc(k):'–';})(),'substância com mais eventos relevantes em 12 meses']].map(function(x){return '<div class="tile"><div class="v">'+x[0]+'</div><div class="l">'+x[1]+'</div></div>';}).join('');
 minLista();
 }).catch(function(){D=null;var t=document.querySelector('#trMin tbody');if(t)t.innerHTML='<tr><td colspan="6" class="sub">Dados ainda não disponíveis.</td></tr>';});}
function check(){var s=document.getElementById('v-mineracao');if(s&&s.classList.contains('on'))fill();}
document.addEventListener('input',function(e){if(e.target.id==='trQ')minLista();});document.addEventListener('change',function(e){if(e.target.id==='trAll')minLista();});
window.addEventListener('hashchange',function(){setTimeout(check,80);});window.addEventListener('load',function(){setTimeout(check,400);});setInterval(check,1500);
})();
