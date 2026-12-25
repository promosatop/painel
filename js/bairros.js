/* Tema Bairros da Sede: Ficha do Bairro para os 40 bairros oficiais da sede (dados/bairros_sede.json,
   gerado por scripts/gerar_bairros_sede.py). Compara cada bairro só com a sede; não há ranking entre bairros.
   Link direto: #bairros?b=<nome-do-bairro>. */
(function(){
var D=null,feito=0;
var USO=[['Floresta e cerrado','#1f8d49'],['Campos e afloramentos rochosos','#d6bc74'],['Pastagem','#edde8e'],['Agricultura e mosaico de usos','#e974ed'],['Silvicultura (eucalipto, pinus)','#7a5900'],['Área urbanizada','#d4271e'],['Mineração','#9c0027'],['Outras áreas sem vegetação','#969696'],['Água','#2532e4']];
var COR=[['preta','#5b3a29','Pretos'],['parda','#b07a4f','Pardos'],['branca','#e3cdb3','Brancos']];
var TIPO={G:'TCC',E:'TCC de especialização',D:'dissertação',T:'tese'};
function $(i){return document.getElementById(i);}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function nf(v,d){return Number(v).toLocaleString('pt-BR',{minimumFractionDigits:d||0,maximumFractionDigits:d||0});}
function pc(x){return nf(x*100)+'%';}
function slug(s){return s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');}
function urlUfop(f,n){return f==='R'?'https://www.repositorio.ufop.br/handle/123456789/'+n:'https://monografias.ufop.br/handle/35400000/'+n;}
function pedido(){var h=location.hash,i=h.indexOf('?');if(h.slice(1).split('?')[0]!=='bairros'||i<0)return '';var m=h.slice(i+1).match(/(?:^|&)b=([^&]+)/);return m?decodeURIComponent(m[1]):'';}
function stk(u){return '<div class="bs-stk">'+USO.filter(function(c){return (u[c[0]]||0)>0.004;}).map(function(c){return '<i style="width:'+(u[c[0]]*100)+'%;background:'+c[1]+'" title="'+esc(c[0])+': '+pc(u[c[0]])+'"></i>';}).join('')+'</div>';}
function veg(u){return (u['Floresta e cerrado']||0)+(u['Campos e afloramentos rochosos']||0);}
// atrativos sem nome no mapa: só a contagem por tipo
function semNome(L){var n={};L.forEach(function(a){if(!a.nome)n[a.tipo]=(n[a.tipo]||0)+1;});return Object.keys(n).map(function(k){return '<span class="bs-tag">'+n[k]+' '+esc(k)+(n[k]>1?'s':'')+' sem nome no mapa</span>';}).join('');}
function soma(o){return Object.keys(o).reduce(function(a,k){return a+o[k];},0);}
function mapa(){
 var B=D.bairros,x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
 B.forEach(function(b){b.geo.forEach(function(r){r.forEach(function(p){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1]);});});});
 var k=Math.cos(-20.39*Math.PI/180),W=600,H=380,sc=Math.min((W-20)/((x1-x0)*k),(H-20)/(y1-y0)),ox=(W-(x1-x0)*k*sc)/2,oy=(H-(y1-y0)*sc)/2;
 $('bsMapa').innerHTML=B.map(function(b){return '<path data-b="'+slug(b.nome)+'" tabindex="0" role="button" aria-label="'+esc(b.nome)+'" d="'+b.geo.map(function(r){return 'M'+r.map(function(p){return ((p[0]-x0)*k*sc+ox).toFixed(1)+','+((y1-p[1])*sc+oy).toFixed(1);}).join('L')+'Z';}).join('')+'"><title>'+esc(b.nome)+'</title></path>';}).join('');
 function vai(e){var p=e.target.closest('path[data-b]');if(p)abrir(p.dataset.b,1);}
 $('bsMapa').addEventListener('click',vai);
 $('bsMapa').addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();vai(e);}});
}
function init(){
 fetch('dados/bairros_sede.json',{cache:'no-cache'}).then(function(r){if(!r.ok)throw 0;return r.json();}).then(function(d){
  D=d;$('bsSel').innerHTML=D.bairros.map(function(b){return '<option value="'+slug(b.nome)+'">'+esc(b.nome)+'</option>';}).join('');
  $('bsSel').addEventListener('change',function(e){abrir(e.target.value,1);});
  mapa();abrir(pedido()||'centro',0);
 }).catch(function(){$('bsFicha').innerHTML='<p class="sub">Não foi possível carregar as fichas agora. Tente recarregar a página.</p>';});
}
function abrir(s,muda){
 var b=D.bairros.filter(function(x){return slug(x.nome)===s;})[0]||D.bairros[0],S=D.sede,sl=slug(b.nome);
 $('bsSel').value=sl;
 Array.prototype.forEach.call(document.querySelectorAll('#bsMapa path'),function(p){p.classList.toggle('on',p.dataset.b===sl);});
 if(muda){try{history.replaceState(null,'','#bairros?b='+sl);}catch(e){}}
 var neg=(b.preta+b.parda)/b.pessoas,negS=(S.preta+S.parda)/S.pessoas,mor=b.pessoas/b.dom_ocup,morS=S.pessoas/S.dom_ocup,vag=1-b.dom_ocup/b.dom_part,vagS=1-S.dom_ocup/S.dom_part,low=b.pessoas<300;
 var mapaUrl='#mapa?c='+b.centro[0]+','+b.centro[1]+',15&l=lim,bai,pmr,sau&b=Mapa%20claro';
 var h='<div class="cp-l"><h3 class="bs-nome">'+esc(b.nome)+'</h3>'+COMPARTILHAR.botao()+'</div><p class="sub" style="font-size:14px">Bairro oficial da Prefeitura (2021), com '+nf(b.area_km2,2)+' km².'+(low?' <span class="bs-aviso">Poucos moradores: estimativas com baixa precisão</span>':'')+'</p>';
 h+='<div class="tiles">'+[
  [nf(b.pessoas),'moradores no Censo 2022',(b.pessoas/S.pessoas<0.005?'menos de 1%':pc(b.pessoas/S.pessoas))+' da população da sede'],
  [nf(mor,1),'pessoas por domicílio ocupado','Sede: '+nf(morS,1)],
  [pc(neg),'se declaram pretos ou pardos','Sede: '+pc(negS)],
  [b.renda_resp?'R$ '+nf(b.renda_resp):'–','renda média de quem chefia o domicílio','Sede: R$ '+nf(S.renda_resp)+' · valores de 2022']
 ].map(function(t){return '<div class="tile"><div class="v">'+t[0]+'</div><div class="l">'+t[1]+'</div><div class="r">'+t[2]+'</div></div>';}).join('')+'</div>';
 var c=[];
 c.push('<div class="card"><h3>Quem mora aqui</h3><p class="sub">Cor ou raça declarada no Censo 2022</p>'+
  '<div class="bs-bar"><span>'+esc(b.nome)+'</span><div class="bs-stk">'+COR.map(function(x){return '<i style="width:'+(b[x[0]]/b.pessoas*100)+'%;background:'+x[1]+'" title="'+x[2]+': '+pc(b[x[0]]/b.pessoas)+'"></i>';}).join('')+'</div></div>'+
  '<div class="bs-bar"><span>Sede</span><div class="bs-stk">'+COR.map(function(x){return '<i style="width:'+(S[x[0]]/S.pessoas*100)+'%;background:'+x[1]+'" title="'+x[2]+': '+pc(S[x[0]]/S.pessoas)+'"></i>';}).join('')+'</div></div>'+
  '<div class="bs-leg">'+COR.map(function(x){return '<span style="--c:'+x[1]+'">'+x[2]+'</span>';}).join('')+'</div>'+
  '<p style="margin:14px 0 0"><b class="bs-big">'+pc(vag)+'</b> dos domicílios não tinham morador fixo no Censo (vagos ou de uso ocasional). Na sede, '+pc(vagS)+'.</p>'+
  '<p class="sub" style="margin:6px 0 0">'+nf(b.dom_ocup)+' domicílios ocupados de '+nf(b.dom_part)+' recenseados · estimativa a partir de '+b.setores+' setor'+(b.setores>1?'es':'')+' censitário'+(b.setores>1?'s':'')+'</p>'+
  '<div class="src"><span>IBGE, Censo Demográfico 2022 (agregados por setor censitário); repartição por bairro: PromoSAT-OP, com o CNEFE 2022</span></div></div>');
 var sa=b.saude.length?'<ul class="bs-l">'+b.saude.map(function(u){return '<li>'+esc(u.nome)+(/UBS/.test(u.tipo)?'':' <span class="sub">('+esc(u.tipo)+')</span>')+'</li>';}).join('')+'</ul>':'<p style="margin:0">Nenhuma unidade de saúde do SUS dentro do bairro. A UBS mais próxima é a <b>'+esc(b.ubs_proxima.nome)+'</b>, a cerca de '+nf(Math.max(50,Math.round(b.ubs_proxima.dist_m/50)*50))+' m do limite do bairro.</p>';
 c.push('<div class="card"><h3>Serviços de saúde</h3><p class="sub">Unidades do SUS dentro do bairro ou a mais próxima</p>'+sa+
  '<p class="sub" style="margin:10px 0 0">Escolas e creches estão no <button type="button" class="linkbtn lk" data-goto="ed-escolas">tema Educação</button>. Os CRAS entram numa próxima atualização da ficha.</p>'+
  '<div class="src"><span>Ministério da Saúde, CNES (2026), com posições conferidas no CNEFE 2022</span><a class="linkbtn lk" href="'+mapaUrl+'">Ver no mapa →</a></div></div>');
 var a0=D.ano_uso_inicial,a1=D.ano_uso_recente,dv=veg(b.uso_recente)-veg(b.uso_inicial),pts=nf(Math.abs(dv)*100);
 c.push('<div class="card"><h3>Como a cobertura do solo mudou desde '+a0+'</h3><p class="sub" style="font-size:14px">A vegetação nativa (mata, cerrado e campos rupestres) cobre <b>'+pc(veg(b.uso_recente))+'</b> do bairro em '+a1+', '+(Math.abs(dv)<0.02?'quase o mesmo que':(dv<0?pts+' pontos a menos que':pts+' pontos a mais que'))+' em '+a0+'. Na sede, '+pc(veg(S.uso_recente))+'.</p>'+
  '<div class="bs-bar"><span>'+a0+'</span>'+stk(b.uso_inicial)+'</div><div class="bs-bar"><span>'+a1+'</span>'+stk(b.uso_recente)+'</div><div class="bs-bar"><span>Sede, '+a1+'</span>'+stk(S.uso_recente)+'</div>'+
  '<div class="bs-leg">'+USO.filter(function(x){return (b.uso_recente[x[0]]||0)+(b.uso_inicial[x[0]]||0)+(S.uso_recente[x[0]]||0)>0.01;}).map(function(x){return '<span style="--c:'+x[1]+'">'+esc(x[0])+'</span>';}).join('')+'</div>'+
  '<div class="src"><span>MapBiomas (IDE-Sisema), 30 m; classes agrupadas pelo PromoSAT-OP. Em bairros pequenos, leia a tendência, não a casa decimal</span><button class="linkbtn lk" data-goto="vegetacao">Tema Vegetação →</button></div></div>');
 var tb=Object.keys(b.tombamento).sort(function(x,y){return b.tombamento[y]-b.tombamento[x];});
 c.push('<div class="card"><h3>Patrimônio e paisagem</h3><p class="sub">Parte do bairro dentro de perímetros de tombamento</p>'+
  (tb.length?tb.map(function(n){var f=b.tombamento[n];return '<div class="bs-row"><span>'+esc(n.replace('Perímetro de Tombamento ','').replace(/^IPHAN$/,'Conjunto tombado pelo Iphan'))+'</span><div class="bs-trk"><i style="width:'+(f*100)+'%"></i></div><b>'+pc(f)+'</b></div>';}).join(''):'<p style="margin:0">O bairro não está dentro dos perímetros de tombamento mapeados.</p>')+
  (b.atrativos.length?'<p style="margin:12px 0 0">Atrativos naturais no bairro: '+b.atrativos.filter(function(a){return a.nome;}).map(function(a){return '<span class="bs-tag">'+esc(a.nome)+'</span>';}).join('')+semNome(b.atrativos)+'</p>':'')+
  '<div class="src"><span>Iphan e Prefeitura de Ouro Preto, via IDE-OP (2026)</span><button class="linkbtn lk" data-goto="patrimonio">Tema Patrimônio →</button></div></div>');
 var ind=Object.keys(b.indicacoes).filter(function(t){return t!=='Outros';}).sort(function(x,y){return b.indicacoes[y]-b.indicacoes[x];}),it=soma(b.indicacoes),mx=ind.length?b.indicacoes[ind[0]]:1;
 c.push('<div class="card"><h3>O que o bairro pede</h3><p class="sub" style="font-size:14px">'+(it?nf(it)+' indicações de vereadores à Prefeitura citam o bairro desde 2021. Os temas mais pedidos:':'Nenhuma indicação de vereador cita o bairro pelo nome desde 2021.')+'</p>'+
  ind.slice(0,6).map(function(t){return '<div class="bs-row"><span>'+esc(t)+'</span><div class="bs-trk"><i style="width:'+(b.indicacoes[t]/mx*100)+'%"></i></div><b>'+b.indicacoes[t]+'</b></div>';}).join('')+
  '<div class="src"><span>Câmara Municipal de Ouro Preto (SIGLA), 2021 a 2026; temas classificados pelo PromoSAT-OP; só contagens, sem textos nem autores</span><button class="linkbtn lk" data-goto="indCard">Ver todos os pedidos →</button></div></div>');
 var pr=soma(b.pmrr);
 c.push('<div class="card"><h3>Território</h3><p class="sub">Informação oficial, como publicada pela Prefeitura</p><p style="margin:0">'+(pr?'O Plano Municipal de Redução de Riscos mapeou <b>'+pr+' setor'+(pr>1?'es':'')+'</b> dentro deste bairro. O mapeamento orienta obras e o acompanhamento da Defesa Civil; não é uma previsão de acidentes.':'O Plano Municipal de Redução de Riscos não mapeou setores dentro deste bairro.')+'</p>'+
  '<div class="src"><span>Prefeitura de Ouro Preto, PMRR (vistorias de 2020 a 2023, publicado em 2024), via IDE-OP</span><a class="linkbtn lk" href="'+mapaUrl+'">Ver os setores no mapa →</a></div></div>');
 c.push('<div class="card bs-full"><h3>O que a UFOP já estudou aqui</h3><p class="sub" style="font-size:14px">'+(b.ufop.length?b.ufop.length+' trabalho'+(b.ufop.length>1?'s':'')+' da UFOP cita'+(b.ufop.length>1?'m':'')+' o bairro no título ou nos assuntos.':'Nenhum trabalho da UFOP cita o bairro pelo nome no título ou nos assuntos. Pode ser um bom tema de pesquisa.')+'</p>'+
  (b.ufop.length?'<ul class="bs-l">'+b.ufop.slice(0,8).map(function(t){return '<li><a href="'+urlUfop(t.fonte,t.handle)+'" target="_blank" rel="noopener">'+esc(t.titulo)+'</a> <span class="sub">('+esc(TIPO[t.tipo]||'')+', '+esc(t.ano)+')</span></li>';}).join('')+'</ul>':'')+
  '<div class="src"><span>Repositório Institucional da UFOP e Biblioteca Digital de TCCs; seleção automática pelo PromoSAT-OP</span></div></div>');
 c.push('<div class="card bs-full bs-cta"><h3>Você mora em '+esc(b.nome)+'?</h3><p style="margin:4px 0 12px">Conte o que falta, o que melhorou e o que esta ficha deixou de fora. As mensagens são lidas todo mês pela equipe.</p><button class="pt-cta" type="button" data-goto="participe">O que falta no meu bairro? →</button></div>');
 $('bsTopo').innerHTML=h;$('bsFicha').innerHTML='<div class="grid g2 bs-grid">'+c.join('')+'</div>';
 $('bsTopo').querySelector('.cp-btn').onclick=function(){COMPARTILHAR.ficha('b',D,b);};
}
function check(){var s=$('v-bairros');if(!s||!s.classList.contains('on'))return;if(!feito){feito=1;init();}else if(D){var p=pedido();if(p&&p!==$('bsSel').value)abrir(p,0);}}
document.addEventListener('click',function(){setTimeout(check,40);});
window.addEventListener('hashchange',function(){setTimeout(check,60);});
window.addEventListener('load',function(){setTimeout(check,200);});
var v=$('v-bairros');if(v&&window.MutationObserver)new MutationObserver(check).observe(v,{attributes:true,attributeFilter:['class']});
})();
