/* Tema Atrativos naturais: números e lista de cachoeiras a partir de dados/mapa_atrativos.json */
(function(){
var D=null,AN={aberto:'Visitação conhecida',sem_info:'Sem informação',restrito:'Restrito ou particular'},AC={aberto:'var(--good-ink)',sem_info:'var(--warn-ink)',restrito:'var(--critical-ink)'},TN={cachoeira:'Cachoeira',poco:'Poço ou área de banho'};
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function cap(t){t=String(t||'');return t===t.toUpperCase()?t.toLowerCase().replace(/(^|\s)(\S)/g,function(m,a,b){return a+b.toUpperCase();}).replace(/\b(Das|Dos|Da|Do|De)\b/g,function(w){return w.toLowerCase();}):t;}
function nrm(t){return String(t||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();}
function wk(p){var d=.02;return 'https://pt.wikiloc.com/wikiloc/map.do?sw='+encodeURIComponent((p.lat-d).toFixed(4)+','+(p.lon-d).toFixed(4))+'&ne='+encodeURIComponent((p.lat+d).toFixed(4)+','+(p.lon+d).toFixed(4))+'&page=1';}
function lista(){var tb=document.querySelector('#atTable tbody');if(!tb||!D)return;var q=nrm(document.getElementById('atQ').value),f=document.getElementById('atF').value;
 var ps=D.pontos.filter(function(p){return (p.tipo==='cachoeira'||p.tipo==='poco')&&p.nome&&(!f||p.acesso===f)&&(!q||nrm(p.nome+' '+(p.nome_bal||'')).indexOf(q)>=0);})
  .sort(function(a,b){var o={aberto:0,sem_info:1,restrito:2};return o[a.acesso]-o[b.acesso]||a.nome.localeCompare(b.nome,'pt');});
 tb.innerHTML=ps.length?ps.map(function(p){var bal=p.balneab?'<span style="color:'+(p.balneab==='Imprópria'?'var(--critical-ink)':'var(--good-ink)')+';font-weight:600">'+esc(p.balneab)+'</span>'+(p.condicao&&p.condicao!==p.balneab?' ('+esc(p.condicao.toLowerCase())+')':''):'<span class="sub">não avaliada</span>';
  return '<tr><td><b>'+esc(p.nome)+'</b>'+(p.uc?'<br><span class="sub" style="font-size:11px">'+esc(cap(p.uc))+'</span>':'')+'</td><td>'+TN[p.tipo]+'</td><td style="color:'+AC[p.acesso]+';font-weight:600">'+AN[p.acesso]+'</td><td>'+bal+'</td><td style="white-space:nowrap"><a href="#mapa?c='+p.lat+','+p.lon+',15&l=lim,dis,mask,cac,tri,mir&b=Sat%C3%A9lite">Ver no mapa</a><br><span style="font-size:11.5px">Trilhas por perto: <a href="'+wk(p)+'" target="_blank" rel="noopener">Wikiloc</a> · <a href="https://www.strava.com/maps/global-heatmap?sport=All&style=standard#14/'+(+p.lat).toFixed(4)+'/'+(+p.lon).toFixed(4)+'" target="_blank" rel="noopener">Strava</a></span></td></tr>';}).join(''):'<tr><td colspan="5" class="sub">Nada encontrado com esse filtro.</td></tr>';}
function fill(){if(D)return;fetch('dados/mapa_atrativos.json',{cache:'no-cache'}).then(function(r){if(!r.ok)throw 0;return r.json();}).then(function(d){D=d;
 var ag=d.pontos.filter(function(p){return p.tipo==='cachoeira'||p.tipo==='poco';}),bal=ag.filter(function(p){return p.balneab;}),pr=bal.filter(function(p){return p.balneab==='Própria';});
 document.getElementById('atN').textContent=ag.length;document.getElementById('atB').textContent=bal.length;
 document.getElementById('atBp').textContent=pr.length+' próprios e '+(bal.length-pr.length)+' impróprios para banho';
 document.getElementById('atT').textContent=(d.trilhas||[]).length;
 var imp=bal.filter(function(p){return p.balneab!=='Própria';}).map(function(p){return p.nome_bal||p.nome;});
 if(imp.length)document.getElementById('atImp').textContent='No estudo de 2022, '+(imp.length===1?'um ponto foi classificado como impróprio: ':imp.length+' pontos foram classificados como impróprios: ')+imp.join('; ')+'.';
 lista();}).catch(function(){var tb=document.querySelector('#atTable tbody');if(tb)tb.innerHTML='<tr><td colspan="5" class="sub">Dados ainda não disponíveis.</td></tr>';});}
var AL=false;
function dia(d,h){var m=String(d||'').match(/(\d{4})-(\d{2})-(\d{2})/);return m?m[3]+'/'+m[2]+(h?' às '+h:''):'';}
function alerta(){if(AL)return;AL=true;fetch('https://apiprevmet3.inmet.gov.br/avisos/ativos').then(function(r){return r.json();}).then(function(j){
 var as=[].concat(j.hoje||[],j.futuro||[]).filter(function(a){return (','+a.geocodes+',').indexOf(',3146107,')>=0;});if(!as.length)return;
 var el=document.getElementById('atAlerta');if(!el)return;el.hidden=false;
 el.innerHTML='<b>Alerta do Inmet para Ouro Preto: atenção redobrada em cachoeiras e trilhas</b><ul>'+as.map(function(a){return '<li style="border-left:5px solid '+esc(a.aviso_cor||'#e0b000')+'"><b>'+esc(a.descricao)+'</b> · '+esc(a.severidade)+' · de '+dia(a.data_inicio,a.hora_inicio)+' até '+dia(a.data_fim,a.hora_fim)+'</li>';}).join('')+'</ul><div style="font-size:12.5px">Com chuva forte, os rios podem subir de repente (cabeça d\'água) e as trilhas ficam escorregadias. Adie o passeio ou fique longe dos leitos dos rios. <a href="#mapa?l=lim,dis,mask,cac,chu&c=-20.40000,-43.55000,10.5">Ver a chuva agora no mapa</a>.</div>';
}).catch(function(){AL=false;});}
var CV=0;
function cach(){if(CV)return;CV=1;fetch('dados/cachoeiras_vitrine.csv',{cache:'no-cache'}).then(function(r){return r.ok?r.text():'';}).then(function(tx){var tr=document.getElementById('cachTrilho');if(!tr||!tx)return;var V=parseCSV(tx);
 var cards=V.map(function(r){return '<article class="vit-c"><div class="vit-f"><img src="'+esc(r.foto)+'" alt="Foto da '+esc(r.nome)+(r.detalhe?', '+esc(r.detalhe):'')+'" loading="lazy"></div>'+
  '<div class="vit-b"><b>'+esc(r.nome)+'</b>'+(r.detalhe?'<i>'+esc(r.detalhe)+'</i>':'')+'<span class="vit-d">'+esc(r.lugar)+' · '+esc(r.banho)+'</span>'+
  '<span class="vit-cr">Foto: '+esc(r.autor)+' ('+esc(r.licenca)+')'+(r.pagina?' · <a href="'+esc(r.pagina)+'" target="_blank" rel="noopener">ver no Commons</a>':'')+(r.lat?' · <a class="lk" href="#mapa?c='+(+r.lat).toFixed(5)+','+(+r.lon).toFixed(5)+',16&l=lim,cac,tri,mir">ver no mapa</a>':'')+'</span></div></article>';});
 cards.push('<article class="vit-c"><div class="vit-f"><div class="vit-sem" style="flex-direction:column;gap:8px;font-size:14px"><b style="font-size:17px;color:var(--text-primary)">Tem uma foto de cachoeira de Ouro Preto?</b>Ajude a completar este acervo.</div></div><div class="vit-b"><span class="vit-d" style="margin-top:0">Ainda sem foto aberta: Véu-da-Noiva, Três Pingos, 3 Moinhos, Brás Gomes, Catarina Mendes, São Bartolomeu, Taboões, Namorados, Caboclos e outras.</span><span class="vit-cr">Envie para <a href="mailto:liga.em@ufop.edu.br?subject=Foto%20de%20cachoeira%20para%20o%20PromoSAT-OP">liga.em@ufop.edu.br</a> ou pelo Instagram <a href="https://www.instagram.com/observa.ouropreto/" target="_blank" rel="noopener">@observa.ouropreto</a>, com o nome da cachoeira e autorizando o uso com crédito (licença CC BY).</span></div></article>');
 tr.innerHTML=cards.join('');}).catch(function(){});}
function check(){var s=document.getElementById('v-atrativos');if(s&&s.classList.contains('on')){fill();alerta();cach();}}
document.addEventListener('input',function(e){if(e.target.id==='atQ')lista();});
document.addEventListener('change',function(e){if(e.target.id==='atF')lista();});
document.addEventListener('click',function(e){if(e.target.closest('nav.tabs button, .tm-menu button'))setTimeout(check,40);});
window.addEventListener('hashchange',function(){setTimeout(check,80);});
window.addEventListener('load',function(){setTimeout(check,400);});
setInterval(check,1500);
})();
