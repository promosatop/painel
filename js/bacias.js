/* Tema Rios e bacias (Temas › Natureza). Dados: dados/bacias_agua.json, gerado por scripts/bacias_agua/.
   Abas: sub-bacias, córregos da Sede (dados/corregos_sede.json, scripts/corregos_sede/), de onde vem a água (captações),
   qualidade da água (IQA), para onde vai a água e serviço de água e esgoto.
   Link direto: #bacias?a=sub|cor|cap|iqa|cam|srv */
(function(){
var D=null,feito=0,tab='sub',sel=0,P=null;
var UC=[['veg','Vegetação nativa','#1f8d49'],['silv','Silvicultura','#7a5900'],['past','Pastagem','#edde8e'],['agri','Agricultura e mosaico','#e974ed'],['urb','Área urbanizada','#d4271e'],['min','Mineração','#9c0027'],['agua','Água','#2532e4'],['outra','Outras sem vegetação','#969696']];
var IC={'Excelente':'#1f6fb2','Bom':'#0e8a6f','Médio':'#e0a21b','Ruim':'#d9622b','Muito ruim':'#b42324'};
var ABAS=[['sub','Sub-bacias'],['cor','Córregos da Sede'],['cap','De onde vem a água'],['iqa','Qualidade da água'],['cam','Para onde vai a água'],['srv','Serviço de água e esgoto']];
function $(i){return document.getElementById(i);}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function f1(v){return v==null?'–':Number(v).toLocaleString('pt-BR',{maximumFractionDigits:1});}
function f0(v){return v==null?'–':Math.round(v).toLocaleString('pt-BR');}
function km2(v){return v<1?Number(v).toLocaleString('pt-BR',{maximumFractionDigits:2}):f1(v);}
function pedido(){var h=location.hash,i=h.indexOf('?');if(h.slice(1).split('?')[0]!=='bacias'||i<0)return '';var m=h.slice(i+1).match(/(?:^|&)a=([^&]+)/);return m?decodeURIComponent(m[1]):'';}
var NS='http://www.w3.org/2000/svg',svg;
function el(t,a,p){var e=document.createElementNS(NS,t);for(var k in a)e.setAttribute(k,a[k]);(p||svg).appendChild(e);return e;}
function bbox(c,a){a=a||[1e9,1e9,-1e9,-1e9];if(typeof c[0]==='number'){a[0]=Math.min(a[0],c[0]);a[1]=Math.min(a[1],c[1]);a[2]=Math.max(a[2],c[0]);a[3]=Math.max(a[3],c[1]);}else c.forEach(function(x){bbox(x,a);});return a;}
function proj(b){var k=Math.cos((b[1]+b[3])/2*Math.PI/180),w=(b[2]-b[0])*k,h=b[3]-b[1],s=Math.min(580/w,520/h),ox=(600-w*s)/2,oy=(540-h*s)/2;
 return function(p){return [ox+(p[0]-b[0])*k*s,oy+(b[3]-p[1])*s];};}
function path(g){function ring(r){return r.map(function(p,i){var q=P(p);return (i?'L':'M')+q[0].toFixed(1)+','+q[1].toFixed(1);}).join('');}
 if(g.type==='Polygon')return g.coordinates.map(function(r){return ring(r)+'Z';}).join('');
 if(g.type==='MultiPolygon')return g.coordinates.map(function(p){return p.map(function(r){return ring(r)+'Z';}).join('');}).join('');
 if(g.type==='LineString')return ring(g.coordinates);
 if(g.type==='MultiLineString')return g.coordinates.map(ring).join('');return '';}
function base(b){svg.innerHTML='';P=proj(b);el('path',{d:path(D.limite),class:'bq-lim'});
 D.rios.forEach(function(r){el('path',{d:path(r.g),class:'bq-rio','stroke-width':Math.max(.6,(r.s-2)*.7)});});}
function usoBars(s){return [1985,2025].map(function(a){return '<div class="bs-bar"><span>'+a+'</span><div class="bs-stk">'+UC.map(function(u){var v=s[u[0]+'_'+a+'_pct']||0;return v>0?'<i style="width:'+v+'%;background:'+u[2]+'" title="'+u[1]+': '+f1(v)+'%"></i>':'';}).join('')+'</div></div>';}).join('')+
 '<div class="bs-leg">'+UC.map(function(u){return '<span style="--c:'+u[2]+'">'+u[1]+'</span>';}).join('')+'</div>';}
function kp(a){return '<div class="bq-kp">'+a.map(function(x){return '<div><b>'+x[0]+'</b><span>'+x[1]+'</span></div>';}).join('')+'</div>';}
function app(s){var d=s.app_veg_2025_pct-s.app_veg_1985_pct;
 return '<h4>Faixas de proteção de rios e nascentes (APP)</h4><p class="sub">Pela Lei 12.651/2012: 30 m de cada margem dos cursos d\'água e 50 m em volta das nascentes. São '+km2(s.app_km2)+' km² aqui.</p>'+
 kp([[f1(s.app_veg_2025_pct)+'%','com vegetação nativa em 2025'],[(d>=0?'+':'−')+f1(Math.abs(d))+(Math.round(Math.abs(d)*10)===10?' ponto':' pontos'),'desde 1985 ('+f1(s.app_veg_1985_pct)+'%)'],[f1(s.app_past_2025_pct+s.app_agri_2025_pct)+'%','com pasto ou lavoura']])+
 ((s.app_urb_2025_pct+s.app_min_2025_pct)>=1?'<p class="sub">Área urbanizada: '+f1(s.app_urb_2025_pct)+'% · mineração: '+f1(s.app_min_2025_pct)+'% · silvicultura: '+f1(s.app_silv_2025_pct)+'%.</p>':'');}
function ver3d(ks,txt){return '<p><button type="button" class="linkbtn lk bq-3d" data-goto="mapa3d" data-ag="'+ks+'">'+txt+' →</button></p>';}
function linhas(){[].forEach.call($('bqLado').querySelectorAll('tr[data-i]'),function(r){r.onclick=function(){sel=+r.dataset.i;render();};r.onkeydown=function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();sel=+r.dataset.i;render();}};});}
function tr(i,cells){return '<tr data-i="'+i+'" tabindex="0" class="'+(i===sel?'on':'')+'">'+cells+'</tr>';}
var FON={pmrr:['Prefeitura (IDE-OP): rios do Plano Municipal de Redução de Risco, 2024','PMRR'],zap:['Prefeitura (IDE-OP): hidrografia do zoneamento ambiental produtivo (UFV), 2024','ZAP'],igam:['IGAM: hidrografia principal (via IDE-OP)','IGAM'],ana:['ANA: base ottocodificada (via IDE-OP), 2024','ANA']};
var CPC='https://revistas.usp.br/cpc/en/article/download/119887/122086/',PET='https://petambiental.ufop.br/curso-corregos-de-ouro-analise-da-qualidade-da-agua-de-corregos-de-ouro-preto',TCC='https://www.monografias.ufop.br/handle/35400000/3338';
var corU=-1;
function linha(g){return g.map(function(p,i){var q=P(p);return (i?'L':'M')+q[0].toFixed(1)+','+q[1].toFixed(1);}).join('');}
var T={
cor:function(){var C=D.cor;if(!C){$('bqLado').innerHTML='<p class="sub">Carregando…</p>';fetch('dados/corregos_sede.json?v=2').then(function(r){return r.json();}).then(function(x){D.cor=x;if(tab==='cor')render();});return;}
 svg.innerHTML='';var b=C.bbox,ck=Math.cos((b[1]+b[3])/2*Math.PI/180),VH=Math.round(600*(b[3]-b[1])/((b[2]-b[0])*ck));svg.setAttribute('viewBox','0 0 600 '+VH);
 P=function(p){return [(p[0]-b[0])/(b[2]-b[0])*600,(b[3]-p[1])/(b[3]-b[1])*VH];};var a=P([b[0],b[3]]),z=P([b[2],b[1]]);
 el('image',{href:'assets/corregos_sede_fundo.jpg?v=1',x:a[0],y:a[1],width:z[0]-a[0],height:z[1]-a[1],preserveAspectRatio:'none'});
 el('path',{d:path(C.sede),class:'bq-sede'});
 var fs=C.f.map(function(f,j){return [f,j];}).sort(function(x,y){return (x[0].i>=0)-(y[0].i>=0);});
 fs.forEach(function(fj){var f=fj[0],on=f.i>=0?f.i===sel&&corU<0:fj[1]===corU;
  var pth=el('path',{d:linha(f.g),class:'bq-cor'+(f.i<0?' sn':'')+(on?' sel':'')});
  pth.onclick=function(){if(f.i>=0){sel=f.i;corU=-1;}else corU=fj[1];render();};
  el('title',{},pth).textContent=f.i>=0?C.c[f.i].n:'Nome a confirmar';});
 C.k.forEach(function(k){el('path',{d:linha(k.g),class:'bq-cob'});});
 C.lab.forEach(function(l){var q=P([l[1],l[2]]),t=el('text',{x:q[0],y:q[1]-5,class:'bq-tx bq-ctx'+(l[0]===sel&&corU<0?' on':''),'text-anchor':'middle'});t.textContent=C.c[l[0]].n.replace(/^C[óo]rrego (d[aeo]s? )?/,'').replace('Ribeirão do ','');});
 $('bqLeg').innerHTML='<span class="bq-ln"></span>com nome nas fontes &nbsp;<span class="bq-ln sn"></span>nome a confirmar &nbsp;<span class="bq-ln cob"></span>provavelmente coberto ou canalizado (estimativa). Clique num córrego. Fundo: CBERS-4A (INPE), julho de 2026, 2 m.';
 var R=C.resumo,h='<h3 class="bq-t">Os córregos que cortam a Sede</h3><p class="sub">Traçados a partir do relevo de 15 m, ajustados às imagens de satélite onde há desenho no OpenStreetMap, e nomeados só com o que as fontes dizem. São '+f1(R.km)+' km de cursos d\'água em volta da Sede; '+f1(R.km_sem_nome)+' km ('+f0(100*R.km_sem_nome/R.km)+'%) não têm nome em nenhuma fonte consultada.</p>'+
 kp([[C.c.length,'córregos e rios com nome e fonte'],[f1(R.km_sem_nome)+' km','com nome a confirmar'],[f1(R.km_cob)+' km','provavelmente cobertos ou canalizados (estimativa)']])+
 '<p><button type="button" class="linkbtn lk" id="bqCor3d" data-goto="mapa3d">Ver os córregos no 3D, sobre a imagem de 2 m →</button><br><a class="linkbtn lk" href="#mapa?c=-20.3900,-43.5050,14&l=lim,cds&b=Sat%C3%A9lite">Ver os córregos no mapa 2D →</a></p>';
 if(corU>=0)h+='<h3 class="bq-t">Nome a confirmar</h3><p class="sub">Nenhuma das fontes consultadas (Prefeitura, IGAM, ANA, nomes históricos, UFOP) dá nome a este curso d\'água. Se você sabe como ele é chamado, conte na aba <button class="linkbtn lk" type="button" data-goto="participe">Participe!</button>.</p>';
 else{var c=C.c[sel];h+='<label for="bqSel" class="sub">Escolha o córrego</label><select id="bqSel">'+C.c.map(function(x,i){return '<option value="'+i+'"'+(i===sel?' selected':'')+'>'+esc(x.n)+'</option>';}).join('')+'</select>'+
  '<h3 class="bq-t">'+esc(c.n)+'</h3>'+kp([[f1(c.km)+' km','traçados em volta da Sede'],[c.cob?f1(c.cob)+' km':'nenhum','provavelmente coberto ou canalizado'],[c.conf+'%','do traçado coincide com a linha da fonte']])+
  '<h4>De onde vem o nome</h4><ul class="bs-l">'+c.f.map(function(k){return '<li>'+esc(FON[k][0])+'</li>';}).join('')+(c.h?'<li>Nome histórico, <a href="'+CPC+'" target="_blank" rel="noopener">segundo o cadastro de 1809 e a planta de 1888</a>: '+esc(c.h)+'</li>':'')+'</ul>'+
  (c.u?'<h4>O que a UFOP já estudou</h4><p class="sub">'+esc(c.u)+' <a href="'+PET+'" target="_blank" rel="noopener">Ver o estudo</a>'+(/TCC/.test(c.u)?' · <a href="'+TCC+'" target="_blank" rel="noopener">ver o TCC</a>':'')+'.</p>':'')+
  (c.conf<50?'<p class="bq-nota">A fonte dá nome a trechos curtos deste curso. No restante do traçado, o nome segue o mesmo curso d\'água, rio acima e rio abaixo, até encontrar outro com nome próprio.</p>':'');}
 h+='<h4>Nomes antigos ainda sem traçado</h4><p class="sub">O cadastro de 1809 e a planta de 1888 citam córregos que ainda não conseguimos ligar a um curso atual:</p><ul class="bs-l">'+C.hist_sem_tracado.map(function(x){return '<li><b>'+esc(x[0])+'</b> ('+x[1]+'): '+esc(x[2])+'</li>';}).join('')+'</ul>'+
 '<p class="bq-nota">Os trechos "provavelmente cobertos" são uma estimativa feita pela imagem de satélite de 2 m e pelo modelo de superfície: neles o traçado passa sob telhados ou ruas, sem faixa de vegetação. Não há cadastro público de galerias para conferir. O traçado pode se afastar algumas dezenas de metros do leito real, sobretudo onde a cidade alterou o terreno.</p>';
 $('bqLado').innerHTML=h;$('bqCor3d').addEventListener('click',function(){window.PSCorregos3D=true;},true);var se=$('bqSel');if(se)se.onchange=function(e){sel=+e.target.value;corU=-1;render();};},
sub:function(){base(bbox(D.limite.coordinates));
 D.sub.forEach(function(s,i){if(!s.g)return;var p=el('path',{d:path(s.g),class:'bq-pol'+(i===sel?' sel':'')});p.onclick=function(){sel=i;render();};el('title',{},p).textContent=s.nome;});
 $('bqLeg').textContent='Clique numa sub-bacia. Ottobacias do IGAM, recortadas no limite do município.';
 var s=D.sub[sel],m=D.sub[D.sub.length-1];
 $('bqLado').innerHTML='<label for="bqSel" class="sub">Escolha a sub-bacia</label><select id="bqSel">'+D.sub.map(function(x,i){return '<option value="'+i+'"'+(i===sel?' selected':'')+'>'+esc(x.nome)+(x.g?' ('+f1(x.km2)+' km²)':'')+'</option>';}).join('')+'</select>'+
 '<h3 class="bq-t">'+esc(s.nome)+'</h3><p class="sub">'+(s.ch?'Unidade de gestão '+esc(s.ch):'Todo o município')+'</p>'+
 kp([[f1(s.km2)+' km²','no município'],[f0(s.alt_min)+'–'+f0(s.alt_max)+' m','altitude'],[f1(s.decl_med_pct)+'%','declividade média'+(s.g?' (município: '+f1(m.decl_med_pct)+'%)':'')]])+
 '<h4>Uso da terra</h4>'+usoBars(s)+app(s)+
 '<h4>Uso da água e nascentes</h4>'+kp([[s.outorgas,'outorgas vigentes ('+s.outorgas_sup+' em rios, '+s.outorgas_sub+' em poços)'],[s.outorgas_abast,'para abastecimento público'],[f0(s.nascentes_car),'nascentes no CAR']]);
 $('bqSel').onchange=function(e){sel=+e.target.value;render();};},
cap:function(){base(bbox(D.limite.coordinates));
 D.cap.forEach(function(c,i){el('path',{d:path(c.g),class:'bq-pol'+(i===sel?' sel':'')});});
 D.cap.forEach(function(c,i){var q=P([c.lon,c.lat]),k=el('circle',{cx:q[0],cy:q[1],r:i===sel?7:5,class:'bq-pt',fill:i===sel?'#C2531B':'#1f6fb2'});k.onclick=function(){sel=i;render();};el('title',{},k).textContent=c.curso+' (perto de '+c.perto+')';});
 $('bqLeg').innerHTML='<span class="bq-dot" style="background:#1f6fb2"></span>Captação em rio ou córrego para abastecimento público (outorga do IGAM). Em cor: a área que drena para ela.';
 var c=D.cap[sel],e=D.extra,t=e.sup_ls+e.pocos_ls+e.nasc_ls,tv=e.sup_mi+e.pocos_mi+e.nasc_mi,pc=function(v){return Math.round(100*v/t)+'%';};
 $('bqLado').innerHTML='<h3 class="bq-t">Captações de abastecimento em rios e córregos</h3><p class="sub">'+D.cap.length+' pontos com outorga vigente. A água que chega a cada um vem só da área desenhada no mapa: o que acontece nela chega à captação.</p>'+
 kp([[f0(t)+' L/s','outorgados para abastecimento público ('+f1(tv)+' milhões de m³ por ano)'],[pc(e.sup_ls),'em rios e córregos ('+f1(e.sup_ls)+' L/s)'],[pc(e.pocos_ls+e.nasc_ls),'em poços ('+pc(e.pocos_ls)+') e nascentes ('+pc(e.nasc_ls)+')']])+
 '<div class="bq-tab"><table><thead><tr><th>Curso d\'água</th><th>Perto de</th><th class="n">Vazão (L/s)</th><th class="n">Área (km²)</th><th class="n">Vegetação</th></tr></thead><tbody>'+
 D.cap.map(function(x,i){return tr(i,'<td>'+esc(x.curso)+'</td><td>'+esc(x.perto)+'</td><td class="n">'+f1(x.q_ls)+'</td><td class="n">'+km2(x.km2)+'</td><td class="n">'+f0(x.veg_2025_pct)+'%</td>');}).join('')+'</tbody></table></div>'+
 '<h3 class="bq-t">'+esc(c.curso)+' · perto de '+esc(c.perto)+'</h3><p class="sub">Operador: '+esc(c.operador)+'. Área de drenagem: '+km2(c.km2)+' km².</p>'+
 kp([[f1(c.q_ls)+' L/s','vazão máxima outorgada'],[f0(c.vol_mil_m3)+' mil m³','volume outorgado por ano'],[esc((c.validade||'–').slice(-4)),'outorga válida até']])+usoBars(c)+app(c)+
 ver3d('cap,sub,eta','Ver as captações e estações de tratamento no 3D')+'<p class="bq-nota">Os '+e.pocos+' poços e as '+e.nasc+' nascentes captadas para abastecimento não estão no mapa: a água deles vem do subsolo, e a área que os recarrega não segue só o relevo. Vazão e volume são os máximos que a outorga permite (IGAM), não o que é de fato retirado.</p>';
 linhas();},
iqa:function(){var b=bbox(D.limite.coordinates);D.iqa.forEach(function(x){bbox(x.g.coordinates,b);});base(b);
 D.iqa.map(function(x,i){return i;}).sort(function(a,c){return D.iqa[c].km2-D.iqa[a].km2;}).forEach(function(i){el('path',{d:path(D.iqa[i].g),class:'bq-pol'+(i===sel?' sel':'')});});
 D.iqa.forEach(function(x,i){var q=P(x.p.coordinates),k=el('circle',{cx:q[0],cy:q[1],r:i===sel?8:6,class:'bq-pt',fill:IC[x.classe]||'#888'});k.onclick=function(){sel=i;render();};var t=el('text',{x:q[0]+9,y:q[1]+4,class:'bq-tx'});t.textContent=x.estacao;});
 $('bqLeg').innerHTML='Estações do IGAM (cor = classe do IQA em 2024). Em cor: a área que drena para a estação selecionada.';
 var x=D.iqa[sel],pior=D.iqa.reduce(function(a,c){return c.iqa<a.iqa?c:a;});
 $('bqLado').innerHTML='<h3 class="bq-t">O que há rio acima de cada estação</h3><p class="sub">O Índice de Qualidade das Águas (IQA) mede a água num ponto. Aqui, ao lado dele, está o uso da terra em toda a área que drena para esse ponto.</p>'+
 '<div class="bq-tab"><table><thead><tr><th>Estação</th><th>Rio</th><th class="n">IQA 2024</th><th class="n">Área (km²)</th><th class="n">Veg.</th><th class="n">Pasto</th><th class="n">Urb.</th><th class="n">Miner.</th></tr></thead><tbody>'+
 D.iqa.map(function(y,i){return tr(i,'<td><span class="bq-dot" style="background:'+(IC[y.classe]||'#888')+'"></span>'+esc(y.estacao)+'</td><td>'+esc(y.curso)+'</td><td class="n">'+f1(y.iqa)+'</td><td class="n">'+f0(y.km2)+'</td><td class="n">'+f0(y.veg_2025_pct)+'%</td><td class="n">'+f0(y.past_2025_pct)+'%</td><td class="n">'+f1(y.urb_2025_pct)+'%</td><td class="n">'+f1(y.min_2025_pct)+'%</td>');}).join('')+'</tbody></table></div>'+
 ver3d('iqa','Ver as estações no 3D')+'<h3 class="bq-t">'+esc(x.estacao)+' · '+esc(x.curso)+'</h3><p class="sub">IQA '+f1(x.iqa)+' ('+esc(x.classe)+') em 2024. Área de drenagem: '+f1(x.km2)+' km², com '+x.outorgas+' outorgas.</p>'+usoBars(x)+app(x)+
 '<p class="bq-nota">São só '+D.iqa.length+' estações, poucas para tirar conclusões. O IQA depende muito do esgoto lançado sem tratamento, que o uso da terra não mostra. Use a tabela para levantar perguntas, não para apontar causas. A estação com o pior índice ('+esc(pior.estacao)+', '+esc(pior.curso)+', '+f1(pior.iqa)+') drena a área com mais pasto e mais área urbanizada da lista.</p>';
 linhas();},
srv:function(){var S=D.srv;if(!S){$('bqLado').innerHTML='<p class="sub">Carregando…</p>';fetch('dados/saneamento_servico.json?v=1').then(function(r){return r.json();}).then(function(x){D.srv=x;if(tab==='srv')render();});return;}
 base(bbox(D.limite.coordinates));var pc=function(a,b){return b?100*a/b:0;},cor=function(v){return v>=10?'#b2182b':v>=3?'#ef8a62':v>0?'#fddbc7':'#4d9a6a';};
 S.sis.forEach(function(x,i){var q=P([x.lon,x.lat]),v=pc(x.turb_fora+x.cor_fora,x.turb_n+x.cor_n),k=el('circle',{cx:q[0],cy:q[1],r:i===sel?9:6.5,class:'bq-pt',fill:cor(v)});k.onclick=function(){sel=i;render();};var dir=q[0]>505||x.n==='Engenheiro Correia',t=el('text',{x:q[0]+(dir?-10:10),y:q[1]+(x.n==='Cachoeira do Campo'?-9:x.n==='Santo Antônio do Leite'?13:4),class:'bq-tx','text-anchor':dir?'end':'start'});t.textContent=x.n.replace(' (Itacolomi e Jardim Botânico)','').replace(' de Ouro Preto','');});
 $('bqLeg').innerHTML='Sistemas de abastecimento da Saneouro. Cor: amostras de água distribuída fora do padrão de cor ou turbidez em 2025 &nbsp;<span class="bq-dot" style="background:#4d9a6a"></span>nenhuma <span class="bq-dot" style="background:#fddbc7"></span>até 3% <span class="bq-dot" style="background:#ef8a62"></span>3 a 10% <span class="bq-dot" style="background:#b2182b"></span>10% ou mais';
 var x=S.sis[sel],F=S.fisc,Y=F.sistema;
 $('bqLado').innerHTML='<h3 class="bq-t">Metas do contrato de concessão ('+S.ind_ano+')</h3><p class="sub">Apuradas pela agência reguladora (Arisb-MG) para a Saneouro, que opera a água e o esgoto do município desde 2020.</p>'+
 '<div class="bq-tab"><table><thead><tr><th>Indicador</th><th class="n">Resultado</th><th class="n">Meta</th><th>Cumpriu?</th></tr></thead><tbody>'+
 S.ind.map(function(r){return '<tr title="'+esc(r[5])+'"><td>'+esc(r[0])+'</td><td class="n"><b>'+f1(r[1])+esc(r[2])+'</b></td><td class="n">'+esc(r[3])+'</td><td>'+(r[4]===true?'Sim':r[4]===false?'Não':'–')+'</td></tr>';}).join('')+'</tbody></table></div>'+
 '<p class="bq-nota">Os prazos destas metas estão suspensos enquanto vigora um plano de ação acordado entre a Prefeitura e a concessionária; a Arisb registra os números como referência, não como infração.</p>'+
 '<h3 class="bq-t">Fiscalização da Arisb ('+esc(F.data)+')</h3><p class="sub">O sistema tem '+Y.cap_sup+' captações em rios e córregos, '+Y.cap_sub+' poços, '+Y.eta+' estações de tratamento de água, '+Y.res+' reservatórios e '+Y.ete+' estações de tratamento de esgoto, para cerca de '+f0(Y.economias)+' economias. Parte das unidades foi vistoriada.</p>'+
 kp([[F.nc,'não conformidades registradas'],[F.tipos[0][1],'em reservatórios'],[F.tipos[1][1]+' e '+F.tipos[2][1],'em captações e em estações de tratamento de água']])+
 '<ul class="bs-l">'+F.notas.map(function(n){return '<li>'+esc(n)+'</li>';}).join('')+'</ul>'+
 '<h3 class="bq-t">Água da torneira em 2025, por sistema</h3><p class="sub">Amostras da água distribuída analisadas pela Saneouro. Nenhuma teve coliformes totais ou E. coli, e o cloro esteve dentro do padrão em todas. Os desvios foram de cor e turbidez.</p>'+
 '<div class="bq-tab"><table><thead><tr><th>Sistema</th><th class="n">Amostras</th><th class="n">Turbidez fora</th><th class="n">Cor fora</th><th class="n">Bactérias</th></tr></thead><tbody>'+
 S.sis.map(function(y,i){return tr(i,'<td><span class="bq-dot" style="background:'+cor(pc(y.turb_fora+y.cor_fora,y.turb_n+y.cor_n))+'"></span>'+esc(y.n)+'</td><td class="n">'+f0(y.amostras)+'</td><td class="n">'+f1(pc(y.turb_fora,y.turb_n))+'%</td><td class="n">'+f1(pc(y.cor_fora,y.cor_n))+'%</td><td class="n">'+(y.colif_fora+y.ecoli_fora?y.colif_fora+y.ecoli_fora:'0')+'</td>');}).join('')+'</tbody></table></div>'+
 '<p class="bq-nota">'+esc(x.n)+': '+x.turb_fora+' de '+x.turb_n+' amostras com turbidez acima de 5 NTU e '+x.cor_fora+' com cor acima de 15 uH. Turbidez e cor altas deixam a água turva ou amarelada; o padrão é da Portaria GM/MS 888/2021.</p>'+
 ver3d('cap,sub,eta,ete','Ver captações, estações de tratamento e ETE no 3D')+'<h4>Fontes</h4><ul class="bs-l">'+S.fontes.map(function(f){return '<li><a href="'+esc(f[1])+'" target="_blank" rel="noopener">'+esc(f[0])+'</a></li>';}).join('')+'</ul>';
 linhas();},
cam:function(){var b=bbox(D.limite.coordinates);D.cam.forEach(function(c){bbox(c.g.coordinates,b);});base(b);
 D.cam.forEach(function(c,i){el('path',{d:path(c.g),class:'bq-cam',stroke:c.bacia==='Doce'?'#0e8a6f':'#1f6fb2','stroke-width':i===sel?4:1.8,opacity:i===sel?1:.55});});
 D.cam.forEach(function(c,i){var q=P(c.g.coordinates[0]),k=el('circle',{cx:q[0],cy:q[1],r:i===sel?7:5,class:'bq-pt',fill:i===sel?'#C2531B':'#2b2824'});k.onclick=function(){sel=i;render();};var t=el('text',{x:q[0]+8,y:q[1]-6,class:'bq-tx'});t.textContent=c.n.replace(' (Sede)','');});
 $('bqLeg').innerHTML='<span class="bq-dot" style="background:#1f6fb2"></span>Rumo ao rio das Velhas e ao São Francisco &nbsp; <span class="bq-dot" style="background:#0e8a6f"></span>Rumo ao rio Doce';
 var c=D.cam[sel],nd=D.cam.filter(function(x){return x.bacia==='Doce';}).length;
 $('bqLado').innerHTML='<h3 class="bq-t">Para onde vai a água de cada lugar</h3><p class="sub">O caminho que a água (e o esgoto) faz a partir da Sede e de cada distrito. '+nd+' dos '+D.cam.length+' lugares escoam para o rio Doce, e os demais para o rio das Velhas e o São Francisco: o divisor de águas atravessa o município.</p>'+
 '<label for="bqSel" class="sub">Escolha o lugar</label><select id="bqSel">'+D.cam.map(function(x,i){return '<option value="'+i+'"'+(i===sel?' selected':'')+'>'+esc(x.n)+'</option>';}).join('')+'</select>'+
 '<h3 class="bq-t">'+esc(c.n)+'</h3><div class="bq-seq">'+c.seq.map(function(s){return '<span>'+esc(s)+'</span>';}).join('<em>›</em>')+'</div><p class="sub" style="margin-top:8px">No mapa: '+f1(c.km)+' km de percurso até a borda do recorte.</p>'+
 '<p class="bq-nota">Menos de 2% do esgoto coletado no município é tratado (SINISA 2026, dados de 2025). O que sai de cada lugar segue este caminho.</p><p><button type="button" class="linkbtn lk" data-gota>Soltar uma gota no 3D e seguir o caminho →</button></p>';
 $('bqSel').onchange=function(e){sel=+e.target.value;render();};}};
function render(){if(svg)svg.setAttribute('viewBox','0 0 600 540');[].forEach.call($('bqAbas').querySelectorAll('button'),function(b){b.setAttribute('aria-pressed',b.dataset.a===tab);});var bm=$('baMed');if(bm)bm.hidden=tab!=='iqa';T[tab]();}
function abrir(a,hist){if(!T[a])a='sub';if(a!==tab){tab=a;sel=0;corU=-1;}render();
 if(hist)try{history.replaceState(null,'','#bacias?a='+a);}catch(e){}}
function init(){svg=$('bqMapa');
 $('bqLado').addEventListener('click',function(e){var b=e.target.closest('.bq-3d');if(b)window.PSAgua3D=b.dataset.ag.split(',');},true);
 $('bqAbas').innerHTML=ABAS.map(function(x){return '<button type="button" data-a="'+x[0]+'" aria-pressed="false">'+x[1]+'</button>';}).join('');
 $('bqAbas').addEventListener('click',function(e){var b=e.target.closest('button');if(b)abrir(b.dataset.a,1);});
 fetch('dados/bacias_agua.json?v=1').then(function(r){return r.json();}).then(function(d){D=d;abrir(pedido()||'sub',0);})
 .catch(function(){$('bqLado').innerHTML='<p class="sub">Não foi possível carregar os dados agora. Tente de novo mais tarde.</p>';});}
function check(){var s=$('v-bacias');if(!s||!s.classList.contains('on'))return;if(!feito){feito=1;init();}else if(D){var p=pedido();if(p&&p!==tab)abrir(p,0);}}
document.addEventListener('click',function(){setTimeout(check,40);});
window.addEventListener('hashchange',function(){setTimeout(check,60);});
window.addEventListener('load',function(){setTimeout(check,200);});
var v=$('v-bacias');if(v&&window.MutationObserver)new MutationObserver(check).observe(v,{attributes:true,attributeFilter:['class']});
})();
