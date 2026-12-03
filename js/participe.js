/* Aba Participe: formulário de relatos (KoboToolbox) e tabela de acompanhamento (dados/relatos.csv). */
(function(){
/* Cole aqui o link público do formulário no KoboToolbox (Enketo), por exemplo 'https://ee.kobotoolbox.org/x/AbCdEfGh'.
   Enquanto estiver vazio, a aba mostra que o formulário está em preparação. */
var KOBO_URL='https://ee.kobotoolbox.org/70dbL6a8';

var REL=null;
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function sitCor(s){s=(s||'').toLowerCase();
 if(/respondid|resolvid|incorporad|corrigid/.test(s))return['#1b7f4b','#fff'];
 if(/encaminhad/.test(s))return['#d9822b','#fff'];
 if(/verificad/.test(s)&&!/em verifica/.test(s))return['#1f6f8b','#fff'];
 if(/em verifica|triagem/.test(s))return['#e3b23c','#1c1b19'];
 if(/não confirmad|nao confirmad|arquivad/.test(s))return['#a8a29e','#1c1b19'];
 return['#d6d3cc','#1c1b19'];}
function form(){var h=document.getElementById('ptForm');if(!h)return;
 if(!KOBO_URL){h.innerHTML='<p class="pt-pend"><b>O formulário entra no ar em breve.</b> Enquanto isso, relatos e sugestões podem ser enviados para <a href="mailto:alberto.fonseca@ufop.edu.br?subject=Relato%20ao%20PromoSAT-OP">alberto.fonseca@ufop.edu.br</a>.</p>';return;}
 h.innerHTML='<a class="pt-cta" href="'+esc(KOBO_URL)+'" target="_blank" rel="noopener">Abrir o formulário de relato</a> <button class="linkbtn" id="ptEmb" style="margin-left:10px">ou preencher aqui mesmo</button><div id="ptFrameBox"></div>';
 document.getElementById('ptEmb').addEventListener('click',function(){var b=document.getElementById('ptFrameBox');
  if(b.firstChild){b.innerHTML='';this.textContent='ou preencher aqui mesmo';return;}
  b.innerHTML='<iframe class="pt-frame" src="'+esc(KOBO_URL)+'" title="Formulário de relato ao PromoSAT-OP" allow="geolocation; camera"></iframe>';this.textContent='fechar o formulário';});}
function tabela(){var box=document.getElementById('ptTab');if(!box||!REL)return;
 var q=(document.getElementById('ptBusca').value||'').trim().toLowerCase();
 var rows=REL.filter(function(r){return !q||(r.protocolo||'').toLowerCase().indexOf(q)>=0;});
 var sub=document.getElementById('ptSub');
 if(!REL.length){box.innerHTML='<p class="pt-pend">Ainda não há relatos triados. A tabela é atualizada a cada triagem mensal.</p>';return;}
 sub.textContent=REL.length+(REL.length===1?' relato triado':' relatos triados')+'. Busque pelo seu protocolo ou veja todos.';
 if(!rows.length){box.innerHTML='<p class="pt-pend">Nenhum relato com esse protocolo. Se você enviou o relato depois da última triagem, ele aparecerá na próxima atualização.</p>';return;}
 var h='<table class="data"><thead><tr><th>Protocolo</th><th>Mês</th><th>Assunto</th><th>Distrito</th><th>Situação</th><th>Encaminhamento</th><th>Resumo</th></tr></thead><tbody>';
 rows.forEach(function(r){var c=sitCor(r.situacao);
  h+='<tr><td style="white-space:nowrap">'+esc(r.protocolo)+'</td><td style="white-space:nowrap">'+esc(r.mes)+'</td><td>'+esc(r.categoria||r.tipo)+'</td><td>'+esc(r.distrito)+'</td><td><span class="pt-sit" style="background:'+c[0]+';color:'+c[1]+'">'+esc(r.situacao||'Recebido')+'</span></td><td>'+esc(r.encaminhamento)+'</td><td>'+esc(r.resumo)+'</td></tr>';});
 box.innerHTML=h+'</tbody></table>';}
function load(){if(REL)return tabela();
 fetch('dados/relatos.csv',{cache:'no-cache'}).then(function(r){if(!r.ok)throw new Error(r.status);return r.text();})
 .then(function(t){REL=(window.parseCSV?window.parseCSV(t):[]).filter(function(r){return r.protocolo;});
  REL.sort(function(a,b){return (b.mes||'').localeCompare(a.mes||'')||(b.protocolo||'').localeCompare(a.protocolo||'');});tabela();})
 .catch(function(){var b=document.getElementById('ptTab');if(b)b.innerHTML='<p class="pt-pend">Não foi possível carregar a tabela de relatos. Recarregue a página.</p>';});}
function check(){load();}
document.addEventListener('DOMContentLoaded',function(){form();var i=document.getElementById('ptBusca');if(i)i.addEventListener('input',tabela);check();});
document.addEventListener('click',function(e){if(e.target.closest('nav.tabs button'))setTimeout(check,30);});
window.addEventListener('hashchange',function(){setTimeout(check,60);});
if(document.readyState!=='loading'){form();var i=document.getElementById('ptBusca');if(i)i.addEventListener('input',tabela);setTimeout(check,100);}
})();
