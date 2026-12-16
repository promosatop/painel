/* Conhecimento da UFOP sobre o território: teses, dissertações e TCCs ligados a lugares de Ouro Preto.
   Usado pela Ficha do lugar e pela camada "O que a UFOP já estudou" (webgis.js) e pelos cartões "Leia mais" dos temas.
   Dados: dados/conhecimento_ufop.json (metadados dos repositórios da UFOP) e dados/conhecimento_resgate.csv (números tirados dos PDFs). */
(function(){
var DADOS='dados/conhecimento_ufop.json?v=2',RESG='dados/conhecimento_resgate.csv?v=1',P=null,D=null,R=[];
var TIPO={T:'Tese',D:'Dissertação',G:'TCC',E:'TCC de especialização'};
var COR='#5b4bb7',ST={tema:'',grupo:null,map:null,onchg:null};
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function nfd(n){return Number(n).toLocaleString('pt-BR');}
function load(){if(P)return P;P=Promise.all([fetch(DADOS).then(function(r){if(!r.ok)throw 0;return r.json();}),fetch(RESG).then(function(r){return r.ok?r.text():'';}).catch(function(){return '';})]).then(function(a){D=a[0];
  D.t=D.t.map(function(x){return {f:x[0],n:x[1],y:x[2],tp:x[3],t:x[4],au:x[5],or:x[6],ab:x[7],tm:x[8]?x[8].split(' '):[],lc:x[9]?x[9].split(' '):[],on:x[10]};});
  D.idx={};D.t.forEach(function(w){D.idx[w.f+w.n]=w;});
  R=(a[1]&&window.parseCSV)?window.parseCSV(a[1]).filter(function(r){return r.id;}):[];
  R.forEach(function(r){r.lc=r.local_id?r.local_id.split(' '):[];});
  return D;});P.catch(function(){P=null;});return P;}
function url(f,n){return f==='R'?'https://www.repositorio.ufop.br/handle/123456789/'+n:'https://monografias.ufop.br/handle/35400000/'+n;}
function nome(a){return String(a||'').split(';').map(function(s){s=s.trim();var p=s.split(',');return p.length===2?(p[1].trim()+' '+p[0].trim()):s;}).filter(Boolean).join(', ');}
function li(w){return '<li><a href="'+url(w.f,w.n)+'" target="_blank" rel="noopener">'+esc(w.t.replace(/\s*\.\s*$/,''))+'</a> <span class="cu-m">'+TIPO[w.tp]+', '+esc(w.y)+' · '+esc(nome(w.au))+(w.or?' (orientação: '+esc(nome(w.or))+')':'')+'</span></li>';}
function lista(ws,n){n=n||6;var h='<ul class="cu-l">'+ws.slice(0,n).map(li).join('')+'</ul>';
 if(ws.length>n)h+='<details class="cu-d"><summary>Ver mais '+nfd(ws.length-n)+'</summary><ul class="cu-l">'+ws.slice(n,n+80).map(li).join('')+'</ul>'+(ws.length>n+80?'<p class="cu-m">Lista cortada em '+nfd(n+80)+' trabalhos.</p>':'')+'</details>';return h;}
function ordena(ws){return ws.slice().sort(function(a,b){var oa=a.on==='t'?0:1,ob=b.on==='t'?0:1;return oa-ob||String(b.y).localeCompare(String(a.y));});}
function resgHtml(rs){if(!rs.length)return '';return '<table class="cu-r"><thead><tr><th>Onde e quando</th><th>O que foi medido</th><th>Resultado</th></tr></thead><tbody>'+rs.map(function(r){var w=D.idx[r.fonte+r.handle.split('/')[1]];
  return '<tr><td>'+esc(r.local)+'<br><span class="cu-m">'+esc(r.periodo==='não informado no resumo'?'publicado em '+r.ano:r.periodo)+'</span></td><td>'+esc(r.parametro)+'</td><td>'+esc(r.resultado)+'<br><span class="cu-m">'+esc(r.referencia)+'. Fonte: <a href="'+url(r.fonte,r.handle.split('/')[1])+'" target="_blank" rel="noopener">'+esc(w?nome(w.au).split(',')[0]:'trabalho')+' ('+esc(r.ano)+')</a>, p. '+esc(r.pagina_pdf)+' do PDF</span></td></tr>';}).join('')+'</tbody></table>';}
function dm(a,b,c,d){var R0=6371000,x=(d-b)*Math.PI/180*Math.cos((a+c)/2*Math.PI/180),y=(c-a)*Math.PI/180;return Math.sqrt(x*x+y*y)*R0;}
var AVISO='<span class="cu-m">Lista montada automaticamente a partir do Repositório Institucional e da Biblioteca Digital de TCCs da UFOP, pelo nome do lugar no título, nos assuntos ou no resumo. Pode ter falhas: <a href="#participe">avise se faltar um trabalho</a>.</span>';

/* ---- Ficha do lugar ---- */
function ficha(la,lo,dis){return load().then(function(){
 var L=D.locais,perto=[];
 Object.keys(L).forEach(function(id){var l=L[id];if(l[1]==='distrito'){if(dis&&dis===l[0])perto.push(id);return;}if(dm(la,lo,l[2],l[3])<=l[4])perto.push(id);});
 if(dis==='Sede'&&perto.indexOf('sede')<0&&dm(la,lo,L.sede[2],L.sede[3])<=6000)perto.push('sede');
 var set={};perto.forEach(function(i){set[i]=1;});
 var SA={agua:1,risco:1,mineracao:1,contaminacao:1,biodiversidade:1,clima:1,residuos:1,patrimonio:1,geologia:1};
 var pr=function(i){if(!set[i])return 9;var t=L[i][1];return (i==='sede'||i==='centro-historico')?4:t==='bacia'?2:0;};
 var rk=function(w){return Math.min.apply(null,w.lc.map(pr))+(w.tm.some(function(t){return SA[t];})?0:1);};
 var ws=ordena(D.t.filter(function(w){return w.lc.some(function(i){return set[i];});}));ws=ws.map(function(w,j){return [rk(w),j,w];}).sort(function(a,b){return a[0]-b[0]||a[1]-b[1];}).map(function(x){return x[2];});
 var rs=R.filter(function(r){return r.lc.some(function(i){return set[i];});});
 var rows=[];
 if(ws.length){var nm=perto.slice().sort(function(a,b){return pr(a)-pr(b);}).map(function(i){return L[i][0];});
  rows.push(['Trabalhos sobre este lugar','<b>'+nfd(ws.length)+'</b> '+(ws.length===1?'trabalho trata':'trabalhos tratam')+' de '+esc(nm.join(', '))+':'+lista(ws,5)]);}
 else rows.push(['Trabalhos sobre este lugar','Nenhum trabalho localizado aqui na base do PromoSAT. Pode ser uma lacuna de pesquisa, ou o lugar aparece nos trabalhos com outro nome.']);
 if(rs.length)rows.push(['Dados medidos em pesquisas',resgHtml(rs)]);
 var lf=lacFicha(dis);if(lf)rows.push(lf);
 rows.push(['',AVISO+' <a href="#mapa?l=ufp">Ver o mapa do conhecimento</a>']);
 return rows;});}

/* ---- camada do mapa ---- */
function contar(){var c={},tm=ST.tema;D.t.forEach(function(w){if(tm&&w.tm.indexOf(tm)<0)return;w.lc.forEach(function(i){(c[i]=c[i]||[]).push(w);});});return c;}
function desenha(){var g=ST.grupo,Lf=window.L;if(!g||!D)return;g.clearLayers();var c=contar(),L=D.locais;
 Object.keys(c).forEach(function(id){var l=L[id];if(!l)return;var ws=ordena(c[id]),rs=R.filter(function(r){return r.lc.indexOf(id)>=0&&(!ST.tema||r.tema===ST.tema||(ST.tema==='clima'&&r.tema==='contaminacao'));});
  var m=Lf.circleMarker([l[2],l[3]],{radius:Math.min(26,5+2.2*Math.sqrt(ws.length)),color:'#fff',weight:1.5,fillColor:COR,fillOpacity:.82,bubblingMouseEvents:false});
  m.bindTooltip(l[0]+': '+ws.length);
  m.bindPopup(function(){return '<div class="wg-pop cu-pop"><h5>'+esc(l[0])+'</h5><div class="cu-m">'+nfd(ws.length)+(ws.length===1?' trabalho':' trabalhos')+(ST.tema?' sobre '+esc(D.temas[ST.tema].toLowerCase()):'')+'</div>'+lista(ws,8)+(rs.length?'<h5 style="margin-top:8px">Dados medidos</h5>'+resgHtml(rs):'')+'<p class="cu-m" style="margin-top:6px">Posição aproximada: o ponto marca o lugar citado, não a área exata de estudo.</p></div>';},{maxWidth:360,maxHeight:380});
  m.addTo(g);});}
function layer(Lc,map,onchg){var g=window.L.featureGroup();ST.grupo=g;ST.map=map;ST.onchg=onchg;load().then(function(){desenha();if(onchg)onchg();}).catch(function(){ST.erro=1;if(onchg)onchg();});return g;}
function legend(){if(ST.erro)return '<b>O que a UFOP já estudou</b><div>Não foi possível carregar os dados agora.</div>';if(!D)return '<b>O que a UFOP já estudou</b><div>Carregando…</div>';
 var c=contar(),nl=Object.keys(c).length,nw={};Object.keys(c).forEach(function(i){c[i].forEach(function(w){nw[w.f+w.n]=1;});});
 var nm=D.t.filter(function(w){return w.on==='m'&&(!ST.tema||w.tm.indexOf(ST.tema)>=0);}).length;
 return '<b>O que a UFOP já estudou</b><label class="cu-sel">Tema <select data-cu-tema><option value="">Todos os temas</option>'+Object.keys(D.temas).map(function(k){return '<option value="'+k+'"'+(ST.tema===k?' selected':'')+'>'+esc(D.temas[k])+'</option>';}).join('')+'</select></label>'+
  '<div><span class="wg-sw" style="background:'+COR+';border-radius:50%"></span>'+nfd(Object.keys(nw).length)+' teses, dissertações e TCCs em '+nfd(nl)+' lugares; círculo maior = mais trabalhos</div>'+
  '<div class="sub" style="font-size:11px">Outros '+nfd(nm)+' tratam do município como um todo e não aparecem no mapa. Trabalhos localizados pelo nome do lugar no título, nos assuntos ou no resumo; posição aproximada. Fonte: Repositório Institucional e Biblioteca Digital de TCCs da UFOP, consulta de '+esc(D.gerado.split('-').reverse().join('/'))+'.</div>';}
document.addEventListener('change',function(e){var s=e.target.closest&&e.target.closest('[data-cu-tema]');if(!s)return;ST.tema=s.value;desenha();if(ST.onchg)ST.onchg();var n=document.querySelector('[data-cu-tema]');if(n)n.focus();});

/* ---- Leia mais nos temas ---- */
var SECS={saneamento:{tm:['agua'],r:['agua'],t:'água e saneamento'},riscos:{tm:['risco'],t:'riscos geológicos'},mineracao:{tm:['mineracao'],t:'mineração'},biodiversidade:{tm:['biodiversidade'],t:'biodiversidade e áreas protegidas'},
 ar:{tm:['clima','contaminacao'],r:['clima','contaminacao'],t:'ar, clima e poluição'},patrimonio:{tm:['patrimonio'],t:'patrimônio e cidade'},atrativos:{tm:['turismo'],t:'turismo e atrativos naturais'}};
function css(){var s=document.createElement('style');s.textContent=[
'.cu-l{margin:6px 0 0;padding-left:18px}.cu-l li{margin:5px 0;line-height:1.35}.cu-m{font-size:11.5px;color:var(--text-secondary,#666)}',
'.cu-d summary{cursor:pointer;color:var(--brand-ink);font-size:12.5px;margin-top:6px}',
'.cu-r{width:100%;border-collapse:collapse;font-size:12.5px;margin-top:6px}.cu-r th{text-align:left;font-weight:600;border-bottom:2px solid var(--border);padding:4px 6px 4px 0}.cu-r td{vertical-align:top;border-bottom:1px dotted var(--border);padding:5px 6px 5px 0;line-height:1.35}',
'.wg-fx .cu-r td:first-child{width:auto;color:inherit}.cu-pop .cu-l{max-height:none}.cu-sel{display:block;margin:4px 0 6px;font-size:12px}.cu-sel select{font:inherit;font-size:12px;margin-left:4px;max-width:180px}',
'.cu-card h3{margin-bottom:4px}.cu-card .cu-int{margin:0 0 8px;color:var(--text-secondary);font-size:13.5px}.cu-card h4{font-size:13px;margin:14px 0 2px;text-transform:uppercase;letter-spacing:.04em;color:var(--brand-ink)}',
'.cu-tw{overflow-x:auto;margin-top:10px}.cu-q{border-collapse:collapse;font-size:12.5px;min-width:760px;width:100%}.cu-q th{font-weight:600;font-size:11.5px;vertical-align:bottom;padding:4px 3px;border-bottom:2px solid var(--border);text-align:center}.cu-q th.cu-qd,.cu-q td.cu-qd{text-align:left;white-space:nowrap;padding-right:8px}',
'.cu-q th.cu-qt{width:58px;line-height:1.15}.cu-q td{padding:2px;border-bottom:1px solid var(--border);text-align:center}.cu-q td.n{font-variant-numeric:tabular-nums}.cu-q td.cu-z{background:rgba(194,83,27,.13);color:#c2531b;font-weight:700}.cu-qm td{border-top:2px solid var(--border);color:var(--text-secondary)}',
'.cu-c{font:inherit;font-size:12px;min-width:34px;padding:3px 4px;border:0;border-radius:4px;cursor:pointer;background:transparent;color:inherit;font-variant-numeric:tabular-nums}.cu-c0{color:var(--brand-ink);text-decoration:underline}.cu-c.on{outline:2px solid #c2531b;outline-offset:1px}.cu-qx{margin-top:10px}.cu-dest li{margin:3px 0}'].join('');document.head.appendChild(s);}
function card(sec,cfg){var el=document.createElement('div');el.className='card cu-card';el.style.marginTop='16px';el.innerHTML='<h3>Leia mais: o que a UFOP já estudou sobre '+esc(cfg.t)+'</h3><p class="cu-m">Carregando…</p>';sec.appendChild(el);
 var go=function(){load().then(function(){var dest=(D.dest[sec.id.slice(2)]||[]).map(function(k){return D.idx[k];}).filter(Boolean);
   var ws=ordena(D.t.filter(function(w){return w.tm.some(function(t){return cfg.tm.indexOf(t)>=0;});}));
   var rs=cfg.r?R.filter(function(r){return cfg.r.indexOf(r.tema)>=0;}):[];
   var h='<h3>Leia mais: o que a UFOP já estudou sobre '+esc(cfg.t)+'</h3><p class="cu-int">Teses, dissertações e trabalhos de conclusão de curso da UFOP sobre Ouro Preto. Muitos trazem medições e diagnósticos que não aparecem em nenhuma outra fonte.</p>';
   if(dest.length)h+='<h4>Para começar</h4><ul class="cu-l">'+dest.map(li).join('')+'</ul>';
   if(rs.length)h+='<h4>Dados medidos em pesquisas</h4>'+resgHtml(rs)+'<p class="cu-m">Números tirados dos PDFs, com a página de origem. São retratos do período de cada estudo e não indicam a situação atual.</p>';
   h+='<h4>Todos os trabalhos do tema ('+nfd(ws.length)+')</h4><details class="cu-d"><summary>Abrir a lista, do mais recente ao mais antigo</summary><ul class="cu-l">'+ws.slice(0,150).map(li).join('')+'</ul></details>';
   h+='<div class="src"><span>'+AVISO+'</span><a class="linkbtn lk" href="#mapa?l=ufp">Ver no mapa →</a></div>';el.innerHTML=h;}).catch(function(){el.innerHTML='<h3>Leia mais</h3><p class="cu-m">Não foi possível carregar a lista agora.</p>';});};
 if('IntersectionObserver' in window){var io=new IntersectionObserver(function(es){if(es.some(function(x){return x.isIntersecting;})){io.disconnect();go();}},{rootMargin:'300px'});io.observe(el);}else go();}
/* ---- Lacunas de pesquisa: quadro distrito x tema ---- */
var GR=[['agua','Água e saneamento',['agua']],['risco','Riscos e geologia',['risco','geologia']],['mineracao','Mineração',['mineracao']],['ambiente','Ar, clima e poluição',['contaminacao','clima']],['bio','Biodiversidade',['biodiversidade']],['residuos','Resíduos',['residuos']],['patrimonio','Patrimônio e história',['patrimonio','historia']],['turismo','Turismo',['turismo']],['saude','Saúde',['saude']],['educacao','Educação',['educacao']],['sociedade','Sociedade e economia',['sociedade']]];
var PRIOR=['agua','risco','mineracao','residuos'],POP=null,QD=null;
function popLoad(){if(POP)return POP;POP=fetch('dados/populacao_distritos.csv?v=1').then(function(r){return r.ok?r.text():'';}).then(function(t){var m={};if(t&&window.parseCSV)window.parseCSV(t).forEach(function(r){var k=/Sede/.test(r.distrito)?'Sede':r.distrito;m[k]=+r.pop_2022||0;});return m;}).catch(function(){return {};});return POP;}
function quadro(){if(QD)return QD;var L=D.locais,dist=D.dist||{},rows={},mun=[];
 Object.keys(L).forEach(function(k){if(L[k][1]==='distrito')rows[k]={id:k,nome:L[k][0],ws:[]};});rows.sede={id:'sede',nome:'Sede',ws:[]};
 D.t.forEach(function(w){if(w.on==='m'){mun.push(w);return;}var s={};w.lc.forEach(function(i){if(dist[i])s[dist[i]]=1;});Object.keys(s).forEach(function(d){if(rows[d])rows[d].ws.push(w);});});
 Object.keys(rows).forEach(function(k){var r=rows[k];r.g={};GR.forEach(function(g){r.g[g[0]]=r.ws.filter(function(w){return w.tm.some(function(t){return g[2].indexOf(t)>=0;});});});});
 var m={id:'municipio',nome:'Município como um todo',ws:mun,g:{}};GR.forEach(function(g){m.g[g[0]]=mun.filter(function(w){return w.tm.some(function(t){return g[2].indexOf(t)>=0;});});});
 QD={rows:rows,mun:m};return QD;}
function distId(dis){if(!dis)return null;if(dis==='Sede')return 'sede';var L=D.locais;for(var k in L)if(L[k][1]==='distrito'&&L[k][0]===dis)return k;return null;}
function lacFicha(dis){var id=distId(dis);if(!id)return null;var r=quadro().rows[id];if(!r)return null;
 var z=GR.filter(function(g){return !r.g[g[0]].length;}).map(function(g){return g[1].toLowerCase();});
 var nm=id==='sede'?'na Sede':'em '+r.nome;
 if(!r.ws.length)return ['Lacunas de pesquisa no distrito','Nenhum tema tem trabalho localizado neste distrito. <a href="#cu-lacunas" data-goto="cu-lacunas">Ver o quadro de lacunas</a>'];
 if(!z.length)return ['Lacunas de pesquisa no distrito','Todos os grandes temas já têm ao menos um trabalho '+esc(nm)+'. <a href="#cu-lacunas" data-goto="cu-lacunas">Ver o quadro de lacunas</a>'];
 return ['Lacunas de pesquisa no distrito','Nenhum trabalho localizado '+esc(nm)+' sobre: '+esc(z.join(', '))+'. <a href="#cu-lacunas" data-goto="cu-lacunas">Ver o quadro de lacunas</a>'];}
function lacCard(sec){var el=document.createElement('div');el.className='card cu-card cu-lac';el.id='cu-lacunas';el.style.marginTop='16px';
 var T='<h3>Agenda de pesquisa: onde a UFOP ainda não estudou</h3>';el.innerHTML=T+'<p class="cu-m">Carregando…</p>';
 var ref=document.getElementById('so-atores');if(ref&&ref.parentNode===sec)sec.insertBefore(el,ref.nextSibling);else sec.appendChild(el);
 var nav=sec.querySelector('.so-nav');if(nav&&!nav.querySelector('[data-goto="cu-lacunas"]')){var b=document.createElement('button');b.type='button';b.dataset.goto='cu-lacunas';b.textContent='Agenda de pesquisa';var ab=nav.querySelector('[data-goto="so-atores"]');if(ab&&ab.nextSibling)nav.insertBefore(b,ab.nextSibling);else nav.appendChild(b);}
 var go=function(){Promise.all([load(),popLoad()]).then(function(a){var pop=a[1],q=quadro(),ids=Object.keys(q.rows);
   ids.sort(function(x,y){var px=pop[q.rows[x].nome]||0,py=pop[q.rows[y].nome]||0;if(x==='sede')return -1;if(y==='sede')return 1;return py-px||q.rows[x].nome.localeCompare(q.rows[y].nome);});
   var pm=function(r){var p=pop[r.nome];return p?r.ws.length/p*1000:null;};
   var zero=ids.filter(function(k){return !q.rows[k].ws.length;}).map(function(k){return q.rows[k].nome;});
   var pouco=ids.filter(function(k){var n=q.rows[k].ws.length;return n>0&&n<=5;}).map(function(k){return q.rows[k].nome;});
   var sd=q.rows.sede,fora=ids.filter(function(k){return k!=='sede';}),nf=0,pf=0;fora.forEach(function(k){nf+=q.rows[k].ws.length;pf+=pop[q.rows[k].nome]||0;});
   var f1=function(x){return x==null?'–':x.toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1});};
   var pri=PRIOR.map(function(g){var gg=GR.filter(function(x){return x[0]===g;})[0];var z=fora.filter(function(k){return !q.rows[k].g[g].length;}).length;return '<li><b>'+esc(gg[1])+'</b>: nenhum trabalho em '+z+' dos '+fora.length+' distritos fora da Sede</li>';}).join('');
   var h=T+'<p class="cu-int">Quantos trabalhos da UFOP (teses, dissertações e TCCs) tratam de cada distrito, por tema. As células vazias são lacunas: lugares e assuntos que ainda esperam pesquisa e podem orientar TCCs, dissertações e projetos de extensão.</p>';
   h+='<ul class="cu-l cu-dest">';
   if(zero.length)h+='<li><b>'+esc(zero.join(', '))+'</b>: nenhum trabalho localizado.</li>';
   if(pouco.length)h+='<li><b>'+esc(pouco.join(', '))+'</b>: de 1 a 5 trabalhos cada.</li>';
   if(pf)h+='<li>A Sede tem '+f1(pm(sd))+' trabalhos por mil habitantes; os demais distritos, juntos, têm '+f1(nf/pf*1000)+'.</li>';
   h+=pri+'</ul>';
   h+='<div class="cu-tw"><table class="cu-q"><thead><tr><th class="cu-qd">Distrito</th><th>Trabalhos</th><th>Por mil hab.</th>'+GR.map(function(g){return '<th class="cu-qt"><span>'+esc(g[1])+'</span></th>';}).join('')+'</tr></thead><tbody>';
   var mx=1;ids.forEach(function(k){GR.forEach(function(g){mx=Math.max(mx,k==='sede'?0:q.rows[k].g[g[0]].length);});});
   var cel=function(r,g){var n=r.g[g[0]].length;if(!n)return '<td class="cu-z" title="Nenhum trabalho localizado: '+esc(r.nome)+', '+esc(g[1].toLowerCase())+'">·</td>';
     var a=Math.min(1,.15+.85*Math.log(1+n)/Math.log(1+Math.max(mx,8)));return '<td><button type="button" class="cu-c" data-cu-q="'+r.id+'|'+g[0]+'" style="background:rgba(91,75,183,'+a.toFixed(2)+');color:'+(a>.55?'#fff':'inherit')+'" title="'+esc(r.nome)+', '+esc(g[1].toLowerCase())+': '+n+'">'+n+'</button></td>';};
   ids.forEach(function(k){var r=q.rows[k];h+='<tr><td class="cu-qd">'+esc(r.nome)+'</td><td class="n">'+(r.ws.length?'<button type="button" class="cu-c cu-c0" data-cu-q="'+r.id+'|">'+r.ws.length+'</button>':'0')+'</td><td class="n">'+f1(pm(r))+'</td>'+GR.map(function(g){return cel(r,g);}).join('')+'</tr>';});
   var m=q.mun;h+='<tr class="cu-qm"><td class="cu-qd">'+esc(m.nome)+'</td><td class="n"><button type="button" class="cu-c cu-c0" data-cu-q="municipio|">'+m.ws.length+'</button></td><td class="n">–</td>'+GR.map(function(g){var n=m.g[g[0]].length;return '<td class="n">'+(n?'<button type="button" class="cu-c cu-c0" data-cu-q="municipio|'+g[0]+'">'+n+'</button>':'·')+'</td>';}).join('')+'</tr>';
   h+='</tbody></table></div><div class="cu-qx" aria-live="polite"><p class="cu-m">Clique num número para ver os trabalhos.</p></div>';
   h+='<p class="cu-m">Um trabalho pode tratar de mais de um tema e de mais de um distrito. Bairros, unidades de conservação e bacias foram somados ao distrito onde ficam; as bacias do rio da Ponte e do ribeirão da Cachoeira, que cruzam distritos, ficaram de fora. Célula vazia quer dizer que não localizamos trabalho da UFOP, não que o tema não importe ali ou que outras instituições não o tenham estudado. População: IBGE, Censo 2022.</p>';
   h+='<div class="src"><span>'+AVISO+'</span><a class="linkbtn lk" href="#mapa?l=ufp">Ver no mapa →</a></div>';el.innerHTML=h;
  }).catch(function(){el.innerHTML=T+'<p class="cu-m">Não foi possível carregar o quadro agora.</p>';});};
 if('IntersectionObserver' in window){var io=new IntersectionObserver(function(es){if(es.some(function(x){return x.isIntersecting;})){io.disconnect();go();}},{rootMargin:'300px'});io.observe(el);}else go();}
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-cu-q]');if(!b||!QD)return;var p=b.dataset.cuQ.split('|'),r=p[0]==='municipio'?QD.mun:QD.rows[p[0]];if(!r)return;
 var g=p[1]?GR.filter(function(x){return x[0]===p[1];})[0]:null,ws=ordena(g?r.g[g[0]]:r.ws),box=b.closest('.cu-lac').querySelector('.cu-qx');
 box.innerHTML='<h4>'+esc(r.nome)+(g?' · '+esc(g[1]):'')+': '+nfd(ws.length)+(ws.length===1?' trabalho':' trabalhos')+'</h4>'+lista(ws,8);
 [].forEach.call(document.querySelectorAll('.cu-c.on'),function(x){x.classList.remove('on');});b.classList.add('on');});
function init(){css();Object.keys(SECS).forEach(function(k){var s=document.getElementById('v-'+k);if(s)card(s,SECS[k]);});var so=document.getElementById('v-solucoes');if(so)lacCard(so);}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
window.CONHEC={load:load,ficha:ficha,layer:layer,legend:legend};
})();
