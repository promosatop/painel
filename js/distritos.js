/* Tema Distritos: Ficha do Distrito para os 13 distritos, a sede incluída (dados/distritos.json,
   gerado por scripts/gerar_distritos.py). Compara cada distrito só com o município; não há ranking entre distritos.
   Link direto: #distritos?d=<nome-do-distrito> (a sede é #distritos?d=sede). A sede também tem fichas por bairro (tema Bairros da Sede). */
(function(){
var D=null,feito=0;
var USO=[['Floresta e cerrado','#1f8d49'],['Campos e afloramentos rochosos','#d6bc74'],['Pastagem','#edde8e'],['Agricultura e mosaico de usos','#e974ed'],['Silvicultura (eucalipto, pinus)','#7a5900'],['Área urbanizada','#d4271e'],['Mineração','#9c0027'],['Outras áreas sem vegetação','#969696'],['Água','#2532e4']];
var COR=[['preta','#5b3a29','Pretos'],['parda','#b07a4f','Pardos'],['branca','#e3cdb3','Brancos']];
var TIPO={G:'TCC',E:'TCC de especialização',D:'dissertação',T:'tese'};
var ATR={cachoeiras:'cachoeira',mirantes:'mirante',picos:'pico',poços:'poço',grutas:'gruta'};
function $(i){return document.getElementById(i);}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function nf(v,d){return Number(v).toLocaleString('pt-BR',{minimumFractionDigits:d||0,maximumFractionDigits:d||0});}
function pc(x){return nf(x*100)+'%';}
function slug(s){return s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');}
function urlUfop(f,n){return f==='R'?'https://www.repositorio.ufop.br/handle/123456789/'+n:'https://monografias.ufop.br/handle/35400000/'+n;}
function pedido(){var h=location.hash,i=h.indexOf('?');if(h.slice(1).split('?')[0]!=='distritos'||i<0)return '';var m=h.slice(i+1).match(/(?:^|&)d=([^&]+)/);return m?decodeURIComponent(m[1]):'';}
function stk(u){return '<div class="bs-stk">'+USO.filter(function(c){return (u[c[0]]||0)>0.004;}).map(function(c){return '<i style="width:'+(u[c[0]]*100)+'%;background:'+c[1]+'" title="'+esc(c[0])+': '+pc(u[c[0]])+'"></i>';}).join('')+'</div>';}
function veg(u){return (u['Floresta e cerrado']||0)+(u['Campos e afloramentos rochosos']||0);}
function soma(o){return Object.keys(o).reduce(function(a,k){return a+o[k];},0);}
function pts(x){return nf(Math.abs(x)*100)+(Math.round(Math.abs(x)*100)===1?' ponto':' pontos');}
function mapa(){
 var L=D.distritos.map(function(d){return {s:slug(d.nome),n:d.sede?'Sede':d.nome,g:d.geo};}),x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
 L.forEach(function(b){b.g.forEach(function(r){r.forEach(function(p){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1]);});});});
 var k=Math.cos(-20.39*Math.PI/180),W=600,H=540,sc=Math.min((W-20)/((x1-x0)*k),(H-20)/(y1-y0)),ox=(W-(x1-x0)*k*sc)/2,oy=(H-(y1-y0)*sc)/2;
 $('dsMapa').setAttribute('viewBox','0 0 '+W+' '+H);
 $('dsMapa').innerHTML=L.map(function(b){var d=b.g.map(function(r){return 'M'+r.map(function(p){return ((p[0]-x0)*k*sc+ox).toFixed(1)+','+((y1-p[1])*sc+oy).toFixed(1);}).join('L')+'Z';}).join('');
  return '<path data-d="'+b.s+'" tabindex="0" role="button" aria-label="'+esc(b.n)+'" d="'+d+'"><title>'+esc(b.n)+'</title></path>';}).join('');
 function vai(e){var p=e.target.closest('path[data-d]');if(p)abrir(p.dataset.d,1);}
 $('dsMapa').addEventListener('click',vai);
 $('dsMapa').addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();vai(e);}});
}
function init(){
 fetch('dados/distritos.json',{cache:'no-cache'}).then(function(r){if(!r.ok)throw 0;return r.json();}).then(function(d){
  D=d;$('dsSel').innerHTML=D.distritos.map(function(b){return '<option value="'+slug(b.nome)+'">'+esc(b.sede?'Sede (distrito-sede)':b.nome)+'</option>';}).join('');
  $('dsSel').addEventListener('change',function(e){abrir(e.target.value,1);});
  mapa();abrir(pedido()||'cachoeira-do-campo',0);
 }).catch(function(){$('dsFicha').innerHTML='<p class="sub">Não foi possível carregar as fichas agora. Tente recarregar a página.</p>';});
}
function abrir(s,muda){
 var b=D.distritos.filter(function(x){return slug(x.nome)===s;})[0]||D.distritos[0],M=D.municipio,sl=slug(b.nome);
 $('dsSel').value=sl;
 Array.prototype.forEach.call(document.querySelectorAll('#dsMapa path[data-d]'),function(p){p.classList.toggle('on',p.dataset.d===sl);});
 if(muda){try{history.replaceState(null,'','#distritos?d='+sl);}catch(e){}}
 var neg=(b.preta+b.parda)/b.pessoas,negM=(M.preta+M.parda)/M.pessoas,mor=b.pessoas/b.dom_ocup,morM=M.pessoas/M.dom_ocup,vag=1-b.dom_ocup/b.dom_part,vagM=1-M.dom_ocup/M.dom_part;
 var anos=Object.keys(b.pop).sort(),a0=b.pop_base||anos[0],var0=b.pop['2022']/b.pop[a0]-1,varM=M.pop['2022']/M.pop[a0]-1;
 var mapaUrl='#mapa?c='+b.centro[0]+','+b.centro[1]+',12&l=lim,dis,sau,pmr,ucm&b=Mapa%20claro';
 var nome=b.sede?'Sede de Ouro Preto':b.nome,ond=b.sede?'na sede':'em '+b.nome;
 var h='<div class="cp-l"><h3 class="bs-nome">'+esc(nome)+'</h3>'+COMPARTILHAR.botao()+'</div><p class="sub" style="font-size:14px">'+(b.sede?'Distrito-sede do município, com ':'Distrito de Ouro Preto, com ')+nf(b.area_km2)+' km². '+pc(b.urbana/b.pessoas)+' dos moradores vivem em área urbana, segundo o IBGE.'+(b.sede?' A sede também tem uma ficha para cada bairro: <button class="linkbtn lk" data-goto="bairros" style="font-size:inherit">Bairros da Sede →</button>':'')+(b.pessoas<300?' <span class="bs-aviso">Poucos moradores: leia os números com cautela</span>':'')+'</p>';
 h+='<div class="tiles">'+[
  [nf(b.pessoas),'moradores no Censo 2022',(var0>=0?'+':'')+nf(var0*100)+'% desde '+a0+'; município: '+(varM>=0?'+':'')+nf(varM*100)+'%'],
  [nf(mor,1),'pessoas por domicílio ocupado','Município: '+nf(morM,1)],
  [pc(neg),'se declaram pretos ou pardos','Município: '+pc(negM)],
  [b.renda_resp?'R$ '+nf(b.renda_resp):'–','renda média de quem chefia o domicílio','Município: R$ '+nf(M.renda_resp)+' · valores de 2022']
 ].map(function(t){return '<div class="tile"><div class="v">'+t[0]+'</div><div class="l">'+t[1]+'</div><div class="r">'+t[2]+'</div></div>';}).join('')+'</div>';
 var c=[],mx=Math.max.apply(null,anos.map(function(a){return b.pop[a];}));
 c.push('<div class="card"><h3>Quem mora aqui</h3><p class="sub">Moradores em cada Censo</p>'+
  anos.map(function(a){return '<div class="bs-row"><span>'+a+'</span><div class="bs-trk"><i style="width:'+(b.pop[a]/mx*100)+'%"></i></div><b style="width:auto">'+nf(b.pop[a])+'</b></div>';}).join('')+
  (anos.length<4?'<p class="sub" style="margin:4px 0 0">O distrito foi criado depois de '+(anos[0]==='2010'?'2000':'1991')+'; antes, a população era contada em outro distrito.</p>':'')+
  (b.pop_nota?'<p class="sub" style="margin:4px 0 0">'+esc(b.pop_nota)+'</p>':'')+
  '<p class="sub" style="margin:14px 0 4px">Cor ou raça declarada no Censo 2022</p>'+
  '<div class="bs-bar"><span>Distrito</span><div class="bs-stk">'+COR.map(function(x){return '<i style="width:'+(b[x[0]]/b.pessoas*100)+'%;background:'+x[1]+'" title="'+x[2]+': '+pc(b[x[0]]/b.pessoas)+'"></i>';}).join('')+'</div></div>'+
  '<div class="bs-bar"><span>Município</span><div class="bs-stk">'+COR.map(function(x){return '<i style="width:'+(M[x[0]]/M.pessoas*100)+'%;background:'+x[1]+'" title="'+x[2]+': '+pc(M[x[0]]/M.pessoas)+'"></i>';}).join('')+'</div></div>'+
  '<div class="bs-leg">'+COR.map(function(x){return '<span style="--c:'+x[1]+'">'+x[2]+'</span>';}).join('')+'</div>'+
  '<p style="margin:14px 0 0"><b class="bs-big">'+pc(vag)+'</b> dos domicílios não tinham morador fixo no Censo (vagos ou de uso ocasional, como casas de fim de semana). No município, '+pc(vagM)+'.</p>'+
  '<div class="src"><span>IBGE, Censos Demográficos de 1991 a 2022; Censo 2022 por setor censitário</span><button class="linkbtn lk" data-goto="populacao">Tema População →</button></div></div>');
 var sa=b.saude.length?'<ul class="bs-l">'+b.saude.map(function(u){return '<li>'+esc(u.nome)+(/UBS/.test(u.tipo)?'':' <span class="sub">('+esc(u.tipo)+')</span>')+'</li>';}).join('')+'</ul>':'<p style="margin:0">Nenhuma unidade do SUS aparece no mapa dentro do distrito. Unidades sem posição conferida no cadastro do Ministério da Saúde ficam fora do mapa.</p>';
 c.push('<div class="card"><h3>Serviços de saúde</h3><p class="sub">Unidades do SUS dentro do distrito</p>'+sa+
  '<p class="sub" style="margin:10px 0 0">Escolas e creches estão no <button type="button" class="linkbtn lk" data-goto="ed-escolas">tema Educação</button>. Os CRAS entram numa próxima atualização da ficha.</p>'+
  '<div class="src"><span>Ministério da Saúde, CNES (2026), com posições conferidas no CNEFE 2022</span><a class="linkbtn lk" href="'+mapaUrl+'">Ver no mapa →</a></div></div>');
 var A0=D.ano_uso_inicial,A1=D.ano_uso_recente,ui=b.uso_inicial,ur=b.uso_recente,dv=veg(ur)-veg(ui),ex=[];
 [['Mineração','a mineração'],['Silvicultura (eucalipto, pinus)','o eucalipto e o pinus'],['Área urbanizada','a área urbanizada']].forEach(function(x){var a=ui[x[0]]||0,z=ur[x[0]]||0;if(b.nome==='Miguel Burnier'&&x[0]==='Mineração')return;if(z>=0.01&&z-a>=0.01)ex.push(x[1]+' passou de '+pc(a)+' para '+pc(z));});
 c.push('<div class="card"><h3>Como a cobertura do solo mudou desde '+A0+'</h3><p class="sub" style="font-size:14px">A vegetação nativa (mata, cerrado e campos rupestres) cobre <b>'+pc(veg(ur))+'</b> do distrito em '+A1+', '+(Math.abs(dv)<0.02?'quase o mesmo que':(dv<0?pts(dv)+' a menos que':pts(dv)+' a mais que'))+' em '+A0+'.'+(ex.length?' No mesmo período, '+ex.join('; ')+' do território.':'')+(b.nome==='Miguel Burnier'?' A mineração ocupava cerca de 9% do distrito em 1986 e 12% em 2022; o valor de 1985 parece subestimado. O salto para 17% em 2025 ainda não está confirmado: numa conferência preliminar do PromoSAT-OP com imagens de satélite, menos da metade dos pontos marcados como mina nova era de fato mina nova.':'')+'</p>'+
  '<div class="bs-bar"><span>'+A0+'</span>'+stk(ui)+'</div><div class="bs-bar"><span>'+A1+'</span>'+stk(ur)+'</div><div class="bs-bar"><span>Município, '+A1+'</span>'+stk(M.uso_recente)+'</div>'+
  '<div class="bs-leg">'+USO.filter(function(x){return (ur[x[0]]||0)+(ui[x[0]]||0)+(M.uso_recente[x[0]]||0)>0.01;}).map(function(x){return '<span style="--c:'+x[1]+'">'+esc(x[0])+'</span>';}).join('')+'</div>'+
  '<div class="src"><span>MapBiomas (IDE-Sisema), 30 m; classes agrupadas pelo PromoSAT-OP</span><button class="linkbtn lk" data-goto="vegetacao">Tema Vegetação →</button></div></div>');
 var uc=b.ucs.filter(function(u){return u.frac>=0.005;});
 c.push('<div class="card"><h3>Natureza protegida e patrimônio</h3><p class="sub">Parte do distrito dentro de unidades de conservação</p>'+
  (uc.length?uc.map(function(u){return '<div class="bs-row"><span>'+esc(u.nome)+' <span class="sub">('+esc(u.tipo)+')</span></span><div class="bs-trk"><i style="width:'+(u.frac*100)+'%"></i></div><b>'+pc(u.frac)+'</b></div>';}).join(''):'<p style="margin:0">O distrito não tem unidades de conservação mapeadas em seu território.</p>')+
  (b.tombamento.length?'<p style="margin:12px 0 4px"><b>Bens e conjuntos tombados:</b></p>'+b.tombamento.map(function(n){return '<span class="bs-tag">'+esc(n)+'</span>';}).join(''):'')+
  '<div class="src"><span>IEF, ICMBio e Prefeitura de Ouro Preto (UCs); Iepha e Prefeitura, via IDE-OP (tombamentos)</span><button class="linkbtn lk" data-goto="patrimonio">Tema Patrimônio →</button></div></div>');
 var at=Object.keys(b.atrativos);
 c.push('<div class="card"><h3>Para conhecer</h3><p class="sub">Atrativos naturais mapeados no distrito</p>'+
  (at.length||b.trilhas?'<p style="margin:0">'+at.map(function(k){var n=b.atrativos[k];return '<span class="bs-tag">'+n+' '+(n>1?k:(ATR[k]||k))+'</span>';}).join('')+(b.trilhas?'<span class="bs-tag">'+b.trilhas+' trilha'+(b.trilhas>1?'s':'')+'</span>':'')+'</p>':'<p style="margin:0">Nenhum atrativo natural mapeado ainda. Conhece algum? Conte no Participe!</p>')+
  '<div class="src"><span>OpenStreetMap (© colaboradores) e UFOP, via webGIS da Prefeitura</span><button class="linkbtn lk" data-goto="atrativos">Tema Atrativos naturais →</button></div></div>');
 var ind=Object.keys(b.indicacoes).filter(function(t){return t!=='Outros';}).sort(function(x,y){return b.indicacoes[y]-b.indicacoes[x];}),it=soma(b.indicacoes),im=ind.length?b.indicacoes[ind[0]]:1;
 c.push('<div class="card"><h3>O que o distrito pede</h3><p class="sub" style="font-size:14px">'+(it?nf(it)+' indicações de vereadores à Prefeitura citam o distrito desde 2021. Os temas mais pedidos:':'Nenhuma indicação de vereador cita o distrito desde 2021.')+'</p>'+
  ind.slice(0,6).map(function(t){return '<div class="bs-row"><span>'+esc(t)+'</span><div class="bs-trk"><i style="width:'+(b.indicacoes[t]/im*100)+'%"></i></div><b>'+b.indicacoes[t]+'</b></div>';}).join('')+
  '<div class="src"><span>Câmara Municipal de Ouro Preto (SIGLA), 2021 a 2026; temas classificados pelo PromoSAT-OP; só contagens, sem textos nem autores</span><button class="linkbtn lk" data-goto="indCard">Ver todos os pedidos →</button></div></div>');
 var pr=soma(b.pmrr);
 c.push('<div class="card"><h3>Território</h3><p class="sub">Informação oficial, como publicada pela Prefeitura</p><p style="margin:0">'+(pr?'O Plano Municipal de Redução de Riscos mapeou <b>'+pr+' setor'+(pr>1?'es':'')+'</b> no distrito. O mapeamento orienta obras e o acompanhamento da Defesa Civil; não é uma previsão de acidentes.':'O Plano Municipal de Redução de Riscos não mapeou setores neste distrito. As vistorias do plano cobriram a sede e áreas de Santa Rita, Amarantina e Cachoeira do Campo.')+'</p>'+
  '<div class="src"><span>Prefeitura de Ouro Preto, PMRR (vistorias de 2020 a 2023, publicado em 2024), via IDE-OP</span><a class="linkbtn lk" href="'+mapaUrl+'">Ver no mapa →</a></div></div>');
 c.push('<div class="card bs-full"><h3>O que a UFOP já estudou aqui</h3><p class="sub" style="font-size:14px">'+(b.ufop.length?b.ufop.length+' trabalho'+(b.ufop.length>1?'s':'')+' da UFOP trata'+(b.ufop.length>1?'m':'')+' do distrito ou de lugares dentro dele'+(b.ufop.length>8?'. Os mais recentes:':'.'):'Nenhum trabalho da UFOP cita o distrito pelo nome. Pode ser um bom tema de pesquisa.')+'</p>'+
  (b.ufop.length?'<ul class="bs-l">'+b.ufop.slice(0,8).map(function(t){return '<li><a href="'+urlUfop(t.fonte,t.handle)+'" target="_blank" rel="noopener">'+esc(t.titulo)+'</a> <span class="sub">('+esc(TIPO[t.tipo]||'')+', '+esc(t.ano)+')</span></li>';}).join('')+'</ul>':'')+
  '<div class="src"><span>Repositório Institucional da UFOP e Biblioteca Digital de TCCs; seleção automática pelo PromoSAT-OP</span></div></div>');
 c.push('<div class="card bs-full bs-cta"><h3>Você mora '+esc(ond)+'?</h3><p style="margin:4px 0 12px">Conte o que falta, o que melhorou e o que esta ficha deixou de fora. As mensagens são lidas todo mês pela equipe.</p><button class="pt-cta" type="button" data-goto="participe">'+(b.sede?'O que falta no meu bairro? →':'O que falta no meu distrito? →')+'</button></div>');
 $('dsTopo').innerHTML=h;$('dsFicha').innerHTML='<div class="grid g2 bs-grid">'+c.join('')+'</div>';
 $('dsTopo').querySelector('.cp-btn').onclick=function(){COMPARTILHAR.ficha('d',D,b);};
}
function check(){var s=$('v-distritos');if(!s||!s.classList.contains('on'))return;if(!feito){feito=1;init();}else if(D){var p=pedido();if(p&&p!==$('dsSel').value)abrir(p,0);}}
document.addEventListener('click',function(){setTimeout(check,40);});
window.addEventListener('hashchange',function(){setTimeout(check,60);});
window.addEventListener('load',function(){setTimeout(check,200);});
var v=$('v-distritos');if(v&&window.MutationObserver)new MutationObserver(check).observe(v,{attributes:true,attributeFilter:['class']});
})();
