/* Quanto se ganha no trabalho formal: setor público e privado (RAIS, MTE, agregada).
   Lê dados/salarios_rais.csv e dados/salarios_federais.csv (IFMG, que declara a RAIS em BH), gerados por scripts/gerar_salarios.py. Sem nomes; grupos com menos de 10 vínculos não aparecem. */
(function(){
var box=document.getElementById('salarios');if(!box)return;
var COR={'Público':'--s3','Privado':'--s1'};
var NOMEPUB={'Público federal':'UFOP','Público municipal: Prefeitura e autarquias':'Prefeitura e autarquias','Público municipal: Câmara':'Câmara Municipal (a conferir)','Público estadual':'Estado','Público: outros':'Outros órgãos públicos','Empresas estatais':'Empresas estatais'};
var SM={2015:788,2016:880,2017:937,2018:954,2019:998,2020:1045,2021:1100,2022:1212,2023:1320,2024:1412,2025:1518,2026:1621};
var ESC=['Até médio incompleto','Médio completo ou superior incompleto','Superior completo ou mais'];
var ESCN={'Até médio incompleto':'Até o médio incompleto','Médio completo ou superior incompleto':'Médio completo','Superior completo ou mais':'Superior completo'};
function rot(g){if(NOMEPUB[g])return NOMEPUB[g];var l=g==='Privado sem fins lucrativos'?'Entidades sem fins lucrativos':g==='Privado: educação'?'Escolas e faculdades privadas':g.replace(/^Privado: /,'');return l.charAt(0).toUpperCase()+l.slice(1);}
function setorDe(g){return /^Privado/.test(g)?'Privado':'Público';}
function brl(v){return 'R$ '+Math.round(v).toLocaleString('pt-BR');}
function mil(v){return 'R$ '+(v/1000).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1})+' mil';}
function int(v){return Math.round(v).toLocaleString('pt-BR');}
function f1(v){return v.toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1});}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function has(r,k){return r[k]!==''&&r[k]!=null&&!isNaN(r[k]);}
function tipHTML(r,tit){return '<b>'+esc(tit)+'</b><br>Mediana: '+brl(r.mediana)+'<br>Metade do meio: '+brl(r.p25)+' a '+brl(r.p75)+
 (has(r,'p10')?'<br>8 em cada 10: '+brl(r.p10)+' a '+brl(r.p90):'')+'<br>Média: '+brl(r.media)+'<br>'+int(r.n)+' vínculos';}
function hover(host,sel,get){Array.prototype.forEach.call(host.querySelectorAll(sel),function(el){var x=get(el);
 el.addEventListener('mousemove',function(e){if(typeof showTip==='function')showTip(tipHTML(x.r,x.tit),e,host);});
 el.addEventListener('mouseleave',function(){if(typeof hideTip==='function')hideTip();});});}
function pct(v,mx){return (Math.min(v,mx)/mx*100).toFixed(2)+'%';}
function span(a,b,mx){return 'left:'+pct(a,mx)+';width:'+((Math.min(b,mx)-Math.min(a,mx))/mx*100).toFixed(2)+'%';}
function eixo(mx){return '<div class="sl-row sl-ax"><div class="sl-lab"></div><div class="sl-tr sl-axt"><span>0</span><span>'+mil(mx/2)+'</span><span>'+mil(mx)+'</span></div><div class="sl-v"></div></div>';}
/* boxplots agrupados: grupos=[{titulo, itens:[{label,setor,r,tit}]}]; bigodes P10–P90, caixa P25–P75, traço na mediana */
function boxplots(id,grupos,ref){
 var h=document.getElementById(id);if(!h)return;var all=[];grupos.forEach(function(g){all=all.concat(g.itens);});
 var mx=Math.max.apply(null,all.map(function(x){return has(x.r,'p90')?x.r.p90:x.r.p75;}).concat(ref?[ref.v]:[]))*1.04,s='',L=[];
 grupos.forEach(function(g){s+='<div class="sl-gt">'+esc(g.titulo)+'</div>';
  g.itens.forEach(function(x){var r=x.r,c='var('+COR[x.setor]+')';
   s+='<div class="sl-row sl-bx" data-i="'+L.length+'"><div class="sl-lab">'+esc(x.label)+'</div><div class="sl-tr">'+
    (ref?'<span class="sl-ref" style="left:'+pct(ref.v,mx)+'"></span>':'')+
    (has(r,'p10')?'<span class="sl-wk" style="'+span(r.p10,r.p90,mx)+'"></span><span class="sl-cap" style="left:'+pct(r.p10,mx)+'"></span><span class="sl-cap" style="left:'+pct(r.p90,mx)+'"></span>':'')+
    '<span class="sl-box" style="'+span(r.p25,r.p75,mx)+';border-color:'+c+';background:color-mix(in srgb,'+c+' 22%,var(--surface-1))"></span>'+
    '<span class="sl-mdl" style="left:'+pct(r.mediana,mx)+';background:'+c+'"></span></div><div class="sl-v">'+mil(r.mediana)+'</div></div>';
   L.push(x);});});
 h.innerHTML=s+eixo(mx)+(ref?'<p class="sub sl-refl"><i></i>'+esc(ref.t)+'</p>':'');
 hover(h,'.sl-bx',function(el){var x=L[+el.dataset.i];return {r:x.r,tit:x.tit||x.label};});
}
/* halteres: pares=[{label,pub,priv}], medianas ligadas por uma linha */
function halteres(id,pares){
 var h=document.getElementById(id);if(!h)return;
 var mx=Math.max.apply(null,pares.map(function(p){return Math.max(p.pub.mediana,p.priv.mediana);}))*1.08,s='';
 pares.forEach(function(p,i){var a=Math.min(p.pub.mediana,p.priv.mediana),b=Math.max(p.pub.mediana,p.priv.mediana);
  s+='<div class="sl-row sl-db"><div class="sl-lab">'+esc(p.label)+'</div><div class="sl-tr">'+
   '<span class="sl-ln" style="'+span(a,b,mx)+'"></span>'+
   '<span class="sl-dot" data-k="'+i+'-priv" style="left:'+pct(p.priv.mediana,mx)+';background:var(--s1)"></span>'+
   '<span class="sl-dot" data-k="'+i+'-pub" style="left:'+pct(p.pub.mediana,mx)+';background:var(--s3)"></span></div>'+
   '<div class="sl-v">×'+f1(p.pub.mediana/p.priv.mediana)+'</div></div>';});
 h.innerHTML=s+eixo(mx);
 hover(h,'.sl-dot',function(el){var k=el.dataset.k.split('-'),p=pares[+k[0]];return k[1]==='pub'?{r:p.pub,tit:p.label+', setor público'}:{r:p.priv,tit:p.label+', setor privado'};});
}
function tabela(id,head,rows){var t=document.getElementById(id);if(!t)return;
 t.innerHTML='<table class="data"><thead><tr>'+head.map(function(c,i){return '<th'+(i?' style="text-align:right"':'')+'>'+c+'</th>';}).join('')+'</tr></thead><tbody>'+
  rows.map(function(r){return '<tr>'+r.map(function(c,i){return '<td'+(i?' class="n"':'')+'>'+c+'</td>';}).join('')+'</tr>';}).join('')+'</tbody></table>';}
function lt(r,lab){return [esc(lab),int(r.n),has(r,'p10')?brl(r.p10):'–',brl(r.p25),brl(r.mediana),brl(r.p75),has(r,'p90')?brl(r.p90):'–',brl(r.media)];}
var HEAD=['Grupo','Vínculos','P10','P25','Mediana','P75','P90','Média'];
function go(){
 if(typeof parseCSV!=='function')return setTimeout(go,150);
 Promise.all([fetch('dados/salarios_rais.csv',{cache:'no-cache'}).then(function(r){if(!r.ok)throw 0;return r.text();}),
   fetch('dados/salarios_federais.csv',{cache:'no-cache'}).then(function(r){return r.ok?r.text():'';}).catch(function(){return '';})]).then(function(a){var txt=a[0];
  var F=a[1]?parseCSV(a[1]).map(function(r){['n','media','p10','p25','mediana','p75','p90'].forEach(function(k){r[k]=r[k]===''?'':+r[k];});return r;}):[];
  var R=parseCSV(txt).map(function(r){['ano','n','media','p10','p25','mediana','p75','p90','mediana_hora'].forEach(function(k){if(k in r)r[k]=r[k]===''?'':+r[k];});return r;});
  var ano=Math.max.apply(null,R.map(function(r){return r.ano;}));
  var OP=R.filter(function(r){return r.municipio==='Ouro Preto'&&r.ano===ano;});
  function q(rec,cat,sub){return OP.filter(function(r){return r.recorte===rec&&(cat==null||r.categoria===cat)&&(sub==null||r.subcategoria===sub);})[0];}
  function qa(rec){return OP.filter(function(r){return r.recorte===rec;});}
  document.querySelectorAll('.sl-ano').forEach(function(e){e.textContent=ano;});
  var tot=q('total'),pub=q('setor','Público'),priv=q('setor','Privado');
  // ---- boxplots: total e por escolaridade
  var G=[];
  if(pub&&priv)G.push({titulo:'Todos os vínculos',itens:[{label:'Público',setor:'Público',r:pub,tit:'Setor público, todos'},{label:'Privado',setor:'Privado',r:priv,tit:'Setor privado, todos'}]});
  ESC.forEach(function(e){var a=q('setor_escolaridade','Público',e),b=q('setor_escolaridade','Privado',e);if(a&&b)G.push({titulo:ESCN[e],itens:[{label:'Público',setor:'Público',r:a,tit:ESCN[e]+', setor público'},{label:'Privado',setor:'Privado',r:b,tit:ESCN[e]+', setor privado'}]});});
  boxplots('slBox',G);
  var tb=[];G.forEach(function(g){g.itens.forEach(function(x){tb.push(lt(x.r,g.titulo+' · '+x.label.toLowerCase()));});});
  tabela('t-slBox',HEAD,tb);
  // ---- mesmo cargo
  var cg={};qa('cargo_setor').forEach(function(r){(cg[r.categoria]=cg[r.categoria]||{})[r.subcategoria]=r;});
  var pares=Object.keys(cg).filter(function(k){return cg[k]['Público']&&cg[k]['Privado'];}).map(function(k){return {label:k,pub:cg[k]['Público'],priv:cg[k]['Privado']};})
   .sort(function(x,y){return y.pub.mediana/y.priv.mediana-x.pub.mediana/x.priv.mediana;});
  halteres('slCargo',pares);
  tabela('t-slCargo',['Cargo','Setor','Vínculos','P25','Mediana','P75'],pares.reduce(function(a,p){[['Público',p.pub],['Privado',p.priv]].forEach(function(z){a.push([esc(p.label),z[0],int(z[1].n),brl(z[1].p25),brl(z[1].mediana),brl(z[1].p75)]);});return a;},[]));
  // ---- por empregador e setor
  var ifmg=F.filter(function(r){return r.orgao==='IFMG, campus Ouro Preto'&&r.cargo==='Todos os cargos';})[0];
  var P=qa('grupo').filter(function(r){return !/^Privado/.test(r.categoria);}).map(function(r){return {label:NOMEPUB[r.categoria]||r.categoria,setor:'Público',r:r,tit:(NOMEPUB[r.categoria]||r.categoria)+' (RAIS, dez/'+ano+')'};});
  if(ifmg)P.push({label:'IFMG, campus Ouro Preto*',setor:'Público',r:ifmg,tit:'IFMG, campus Ouro Preto (Portal da Transparência, '+ifmg.referencia.split('-').reverse().join('/')+')'});
  P.sort(function(x,y){return y.r.mediana-x.r.mediana;});
  var V=qa('grupo').filter(function(r){return /^Privado/.test(r.categoria);}).sort(function(x,y){return y.mediana-x.mediana;}).map(function(r){var l=r.categoria==='Privado sem fins lucrativos'?'Entidades sem fins lucrativos':r.categoria.replace(/^Privado: /,'');l=l.charAt(0).toUpperCase()+l.slice(1);return {label:l,setor:'Privado',r:r,tit:l+' (setor privado)'};});
  boxplots('slEmp',[{titulo:'Setor público',itens:P},{titulo:'Setor privado',itens:V}]);
  tabela('t-slEmp',HEAD,P.concat(V).map(function(x){return lt(x.r,x.label);}).concat(tot?[lt(tot,'Todos os vínculos formais')]:[]));
  // ---- perguntas do debate
  var GO=qa('grupo_ocupacao');
  function porGrupo(rows,ord,k){k=k||'categoria';return rows.filter(function(r){return !/Câmara|outros$/.test(r[k])&&r.n>=20;}).sort(function(x,y){return y.mediana-x.mediana;}).map(function(r){return {label:rot(r[k]),setor:setorDe(r[k]),r:r,tit:rot(r[k])+(ord?', '+ord.toLowerCase():'')};});}
  var qg=document.getElementById('slQGer');
  if(GO.length&&qg){var oc=['Dirigentes e gerentes','Profissionais de nível superior','Produção e operação'],gg=[];
   oc.forEach(function(o){var it=porGrupo(GO.filter(function(r){return r.subcategoria===o;}),o);if(it.length)gg.push({titulo:o,itens:it});});
   boxplots('slQGer',gg);qg.closest('.card').hidden=false;
   tabela('t-slQGer',HEAD,gg.reduce(function(a,g){g.itens.forEach(function(x){a.push(lt(x.r,g.titulo+' · '+x.label));});return a;},[]));
   var ge=GO.filter(function(r){return r.subcategoria==='Dirigentes e gerentes';}),gx=ge.filter(function(r){return r.categoria==='Privado: indústria extrativa';})[0],gp=ge.filter(function(r){return /^Privado/.test(r.categoria)&&r.categoria!=='Privado: indústria extrativa';}).sort(function(x,y){return y.mediana-x.mediana;})[0];
   var tx=document.getElementById('slQGerT');if(tx&&gx)tx.innerHTML='Na indústria extrativa, a mediana de dirigentes e gerentes é de <b>'+mil(gx.mediana)+'</b>, e 1 em cada 10 ganha mais de '+mil(gx.p90)+'.'+(gp?' No setor privado não mineral, o maior valor é o de '+esc(rot(gp.categoria).toLowerCase())+', com '+mil(gp.mediana)+'.':'')+' Compare também os operadores da produção: é aí que se vê se a mineração paga bem para a maioria, e não só no topo.';}
  var PR=qa('professores_40h'),qp=document.getElementById('slQProf');
  if(PR.length&&qp){var tp=['Professor da educação básica','Professor do ensino superior','Outros profissionais com nível superior'],gp2=[];
   var OUT=/Prefeitura|Público federal|indústria extrativa|outros serviços|comércio/;
   tp.forEach(function(o){var it=porGrupo(PR.filter(function(r){return r.categoria===o&&(o!=='Outros profissionais com nível superior'||OUT.test(r.subcategoria));}),o,'subcategoria');if(it.length)gp2.push({titulo:o,itens:it});});
   var PISO={2024:4580.57,2025:4867.77,2026:5130.63};
   boxplots('slQProf',gp2,PISO[ano]?{v:PISO[ano],t:'Piso nacional do magistério em '+ano+' ('+brl(PISO[ano])+' por 40 horas)'}:null);qp.closest('.card').hidden=false;
   tabela('t-slQProf',HEAD,gp2.reduce(function(a,g){g.itens.forEach(function(x){a.push(lt(x.r,g.titulo+' · '+x.label));});return a;},[]));
   var pm=PR.filter(function(r){return r.categoria==='Professor da educação básica'&&/Prefeitura/.test(r.subcategoria);})[0],om=PR.filter(function(r){return r.categoria==='Outros profissionais com nível superior'&&/Prefeitura/.test(r.subcategoria);})[0];
   var viz=['Mariana','Itabirito'].map(function(m){var r=R.filter(function(x){return x.recorte==='professores_40h'&&x.municipio===m&&x.ano===ano&&x.categoria==='Professor da educação básica'&&/Prefeitura/.test(x.subcategoria);})[0];return r?m+', '+mil(r.mediana):null;}).filter(Boolean);
   var tx2=document.getElementById('slQProfT');if(tx2&&pm)tx2.innerHTML='Padronizado para 40 horas, o professor da rede municipal tem mediana de <b>'+mil(pm.mediana)+'</b>'+(PISO[ano]?', '+f1(pm.mediana/PISO[ano])+' vez o piso nacional':'')+'.'+(om?' Os demais servidores municipais com nível superior têm mediana de '+mil(om.mediana)+': o professor recebe o equivalente a '+Math.round(pm.mediana/om.mediana*100)+'% disso. O Plano Nacional de Educação tem como meta igualar essas duas remunerações.':'')+(viz.length?' Nos municípios vizinhos, a mediana do professor municipal é: '+viz.join('; ')+'.':'');}
  // ---- série em salários mínimos
  var anos=R.filter(function(r){return r.recorte==='total'&&r.municipio==='Ouro Preto';}).map(function(r){return r.ano;}).sort();
  var ser=['Ouro Preto','Mariana','Itabirito'].map(function(m,i){return {name:m,color:['--s1','--s2','--s3'][i],values:anos.map(function(y){var r=R.filter(function(x){return x.recorte==='total'&&x.municipio===m&&x.ano===y;})[0];return r&&SM[y]?Math.round(r.mediana/SM[y]*100)/100:null;})};});
  if(typeof lineChart==='function'){lineChart('slSerie',{x:anos,series:ser,directLabels:true,zero:true,yfmt:function(v){return v.toLocaleString('pt-BR',{maximumFractionDigits:1});},tfmt:function(v){return v.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})+' SM';}});
   seriesTable('slSerie',anos,ser,function(v){return v==null?'–':v.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});});}
  // ---- destaques
  var mar=R.filter(function(r){return r.recorte==='total'&&r.ano===ano&&r.municipio==='Mariana';})[0],ita=R.filter(function(r){return r.recorte==='total'&&r.ano===ano&&r.municipio==='Itabirito';})[0];
  var sp=q('setor_escolaridade','Público','Superior completo ou mais'),sv=q('setor_escolaridade','Privado','Superior completo ou mais');
  var T=document.getElementById('slTiles'),t=function(v,l,r){return '<div class="tile"><div class="v">'+v+'</div><div class="l">'+l+'</div><div class="r">'+r+'</div></div>';};
  T.innerHTML=(tot?t(mil(tot.mediana),'é o salário mediano do emprego formal em Ouro Preto ('+ano+'): metade ganha menos que isso'+(mar&&ita?'; em Mariana, '+mil(mar.mediana)+', e em Itabirito, '+mil(ita.mediana):''),'MTE, RAIS'):'')
   +(pub&&priv?t('×'+f1(pub.mediana/priv.mediana),'é quanto a mediana do setor público ('+mil(pub.mediana)+') supera a do privado ('+mil(priv.mediana)+'); '+int(pub.n)+' vínculos públicos e '+int(priv.n)+' privados','MTE, RAIS'):'')
   +(sp&&sv?t('×'+f1(sp.mediana/sv.mediana),'é a mesma comparação só entre quem tem nível superior ('+mil(sp.mediana)+' e '+mil(sv.mediana)+')','MTE, RAIS'):'');
  var maior=pares[0],menor=pares[pares.length-1],L=document.getElementById('slLer');
  if(L&&maior&&menor)L.innerHTML='<li><b>O setor público paga mais, mas a comparação direta exagera a diferença.</b> Ele emprega mais gente com nível superior (professores, médicos, técnicos). A comparação justa é por escolaridade e por cargo, como nos gráficos acima.</li>'+
   '<li><b>A diferença é maior nos cargos de menor escolaridade.</b> Em '+esc(maior.label.toLowerCase())+', o setor público paga '+f1(maior.pub.mediana/maior.priv.mediana)+' vezes o privado; em '+esc(menor.label.toLowerCase())+', '+f1(menor.pub.mediana/menor.priv.mediana)+' vez. É um padrão conhecido no Brasil: o setor público tende a pagar acima do mercado na base e mais perto dele no topo.</li>'+
   '<li><b>A maior parte do emprego formal é privada e ganha pouco.</b> Quem trabalha na informalidade não aparece na RAIS.</li>';
 }).catch(function(){var e=box.querySelector('.sl-erro');if(e)e.hidden=false;});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();
})();
