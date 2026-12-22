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
function tipHTML(r,tit,un){return '<b>'+esc(tit)+'</b><br>Mediana: '+brl(r.mediana)+'<br>Metade do meio: '+brl(r.p25)+' a '+brl(r.p75)+
 (has(r,'p10')?'<br>8 em cada 10: '+brl(r.p10)+' a '+brl(r.p90):'')+'<br>Média: '+brl(r.media)+'<br>'+int(r.n)+' '+(un||'vínculos');}
function hover(host,sel,get){Array.prototype.forEach.call(host.querySelectorAll(sel),function(el){var x=get(el);
 el.addEventListener('mousemove',function(e){if(typeof showTip==='function')showTip(tipHTML(x.r,x.tit,x.un),e,host);});
 el.addEventListener('mouseleave',function(){if(typeof hideTip==='function')hideTip();});});}
function pct(v,mx){return (Math.min(v,mx)/mx*100).toFixed(2)+'%';}
function span(a,b,mx){return 'left:'+pct(a,mx)+';width:'+((Math.min(b,mx)-Math.min(a,mx))/mx*100).toFixed(2)+'%';}
function eixo(mx){return '<div class="sl-row sl-ax"><div class="sl-lab"></div><div class="sl-tr sl-axt"><span>0</span><span>'+mil(mx/2)+'</span><span>'+mil(mx)+'</span></div><div class="sl-v"></div></div>';}
/* boxplots agrupados: grupos=[{titulo, itens:[{label,setor,r,tit}]}]; bigodes P10–P90, caixa P25–P75, traço na mediana */
function boxplots(id,grupos,ref){
 var h=document.getElementById(id);if(!h)return;var all=[];grupos.forEach(function(g){all=all.concat(g.itens);});
 var mx=Math.max.apply(null,all.map(function(x){return has(x.r,'p90')?x.r.p90:x.r.p75;}).concat(ref?[ref.v]:[],all.reduce(function(m,x){return m.concat((x.marcas||[]).map(function(k){return k.v;}));},[])))*1.04,s='',L=[];
 grupos.forEach(function(g){s+='<div class="sl-gt">'+esc(g.titulo)+'</div>';
  g.itens.forEach(function(x){var r=x.r,c='var('+COR[x.setor]+')';
   s+='<div class="sl-row sl-bx" data-i="'+L.length+'"><div class="sl-lab">'+esc(x.label)+'</div><div class="sl-tr">'+
    (ref?'<span class="sl-ref" style="left:'+pct(ref.v,mx)+'"></span>':'')+
    (has(r,'p10')?'<span class="sl-wk" style="'+span(r.p10,r.p90,mx)+'"></span><span class="sl-cap" style="left:'+pct(r.p10,mx)+'"></span><span class="sl-cap" style="left:'+pct(r.p90,mx)+'"></span>':'')+
    '<span class="sl-box" style="'+span(r.p25,r.p75,mx)+';border-color:'+c+';background:color-mix(in srgb,'+c+' 22%,var(--surface-1))"></span>'+
    '<span class="sl-mdl" style="left:'+pct(r.mediana,mx)+';background:'+c+'"></span>'+
    (x.marcas||[]).map(function(k){return '<span class="sl-mk" style="left:'+pct(k.v,mx)+'"></span>';}).join('')+'</div><div class="sl-v">'+mil(r.mediana)+'</div></div>';
   L.push(x);});});
 h.innerHTML=s+eixo(mx)+(ref?'<p class="sub sl-refl"><i></i>'+esc(ref.t)+'</p>':'');
 hover(h,'.sl-bx',function(el){var x=L[+el.dataset.i];return {r:x.r,tit:x.tit||x.label,un:x.un};});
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
   '<div class="sl-v"></div></div>';});
 h.innerHTML=s+eixo(mx);
 hover(h,'.sl-dot',function(el){var k=el.dataset.k.split('-'),p=pares[+k[0]];return k[1]==='pub'?{r:p.pub,tit:p.label+', setor público'}:{r:p.priv,tit:p.label+', setor privado'};});
}
function tabela(id,head,rows){var t=document.getElementById(id);if(!t)return;
 t.innerHTML='<table class="data"><thead><tr>'+head.map(function(c,i){return '<th'+(i?' style="text-align:right"':'')+'>'+c+'</th>';}).join('')+'</tr></thead><tbody>'+
  rows.map(function(r){return '<tr>'+r.map(function(c,i){return '<td'+(i?' class="n"':'')+'>'+c+'</td>';}).join('')+'</tr>';}).join('')+'</tbody></table>';}
function lt(r,lab){return [esc(lab),int(r.n),has(r,'p10')?brl(r.p10):'–',brl(r.p25),brl(r.mediana),brl(r.p75),has(r,'p90')?brl(r.p90):'–',brl(r.media)];}
var HEAD=['Grupo','Vínculos','P10','P25','Mediana','P75','P90','Média'];
function opc(u){return fetch(u,{cache:'no-cache'}).then(function(r){return r.ok?r.text():'';}).catch(function(){return '';});}
/* Salários mais altos: percentis e vínculos por faixa e setor; célula vazia = menos de 20 vínculos */
function altos(A){
 var c=document.getElementById('slAltos');if(!c||!A.length)return;
 var FX=['10 a 15 mil','15 a 20 mil','20 a 30 mil','30 mil ou mais'],v=function(r,cat,f){return A.filter(function(x){return x.recorte===r&&x.categoria===cat&&(f==null||x.faixa===f);})[0];};
 var t=[['P90','10%'],['P95','5%'],['P99','1%']].map(function(p){var x=v('percentil',p[0]);return x?'<div class="tile"><div class="v">'+mil(+x.valor)+'</div><div class="l">ou mais: os '+p[1]+' mais altos</div><div class="r">MTE, RAIS '+x.ano+'</div></div>':'';}).join('');
 var g=[];A.forEach(function(x){if(x.recorte==='faixa'&&g.indexOf(x.categoria)<0)g.push(x.categoria);});
 var n=function(k,f){var x=v('faixa',k,f);return x&&x.valor!==''&&x.valor!=null?+x.valor:null;};
 var soma=function(k){return FX.reduce(function(s,f){return s+(n(k,f)||0);},0);};
 g=g.filter(function(k){return soma(k)>0;}).sort(function(a,b){return soma(b)-soma(a);});
 var mx=Math.max.apply(null,g.map(function(k){return Math.max.apply(null,FX.map(function(f){return n(k,f)||0;}));}));
 c.querySelector('.tiles').innerHTML=t;
 c.querySelector('.sl-fx').innerHTML='<table class="data"><thead><tr><th>Vínculos por faixa (R$ por mês)</th>'+FX.map(function(f){return '<th style="text-align:right">'+f+'</th>';}).join('')+'</tr></thead><tbody>'+
  g.map(function(k){return '<tr><td>'+esc(k)+'</td>'+FX.map(function(f){var x=n(k,f);return '<td class="n" style="background:color-mix(in srgb,var(--s1) '+(x?Math.round(6+30*x/mx):0)+'%,transparent)">'+(x==null?'<span class="sub">menos de 20</span>':int(x))+'</td>';}).join('')+'</tr>';}).join('')+'</tbody></table>';
 c.hidden=false;
}
function go(){
 if(typeof parseCSV!=='function')return setTimeout(go,150);
 Promise.all([fetch('dados/salarios_rais.csv',{cache:'no-cache'}).then(function(r){if(!r.ok)throw 0;return r.text();}),
   fetch('dados/salarios_federais.csv',{cache:'no-cache'}).then(function(r){return r.ok?r.text():'';}).catch(function(){return '';}),opc('dados/subsidios_municipais.csv'),opc('dados/salarios_altos.csv'),opc('dados/salarios_judiciario.csv')]).then(function(a){var txt=a[0];
  var S=a[2]?parseCSV(a[2]).map(function(r){r.subsidio_lei=+r.subsidio_lei;return r;}):[];
  if(a[3])altos(parseCSV(a[3]));
  if(a[4]){var J=parseCSV(a[4]).map(function(r){['n','media','p10','p25','mediana','p75','p90'].forEach(function(k){r[k]=+r[k];});return r;});
   document.getElementById('slJudCard').hidden=false;
   boxplots('slJud',[{titulo:'Juízes de primeiro grau do TJMG, todo o estado, '+J[0].ano,itens:J.map(function(r){return {label:r.medida,setor:'Público',r:r,tit:'Juízes do TJMG: '+r.medida.toLowerCase(),un:'juízes'};})}]);
   tabela('t-slJud',['Medida','Juízes'].concat(HEAD.slice(2)),J.map(function(r){return lt(r,r.medida);}));}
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
   .sort(function(x,y){return x.label.localeCompare(y.label,'pt-BR');});
  halteres('slCargo',pares);
  tabela('t-slCargo',['Cargo','Setor','Vínculos','P25','Mediana','P75'],pares.reduce(function(a,p){[['Público',p.pub],['Privado',p.priv]].forEach(function(z){a.push([esc(p.label),z[0],int(z[1].n),brl(z[1].p25),brl(z[1].mediana),brl(z[1].p75)]);});return a;},[]));
  // ---- por empregador e setor
  var ifmg=F.filter(function(r){return r.orgao==='IFMG, campus Ouro Preto'&&r.cargo==='Todos os cargos';})[0];
  var P=qa('grupo').filter(function(r){return !/^Privado/.test(r.categoria)&&!/Câmara|outros$/.test(r.categoria);}).map(function(r){return {label:NOMEPUB[r.categoria]||r.categoria,setor:'Público',r:r,tit:(NOMEPUB[r.categoria]||r.categoria)+' (RAIS, dez/'+ano+')'};});
  if(ifmg)P.push({label:'IFMG, campus Ouro Preto*',setor:'Público',r:ifmg,tit:'IFMG, campus Ouro Preto (Portal da Transparência, '+ifmg.referencia.split('-').reverse().join('/')+')'});
  P.sort(function(x,y){return y.r.mediana-x.r.mediana;});
  var V=qa('grupo').filter(function(r){return /^Privado/.test(r.categoria);}).sort(function(x,y){return y.mediana-x.mediana;}).map(function(r){var l=r.categoria==='Privado sem fins lucrativos'?'Entidades sem fins lucrativos':r.categoria.replace(/^Privado: /,'');l=l.charAt(0).toUpperCase()+l.slice(1);return {label:l,setor:'Privado',r:r,tit:l+' (setor privado)'};});
  // UFOP e IFMG por carreira: as quatro linhas vêm da mesma fonte e do mesmo mês (Portal da Transparência)
  var CR=[];[['UFOP (todos os campi)','UFOP'],['IFMG, campus Ouro Preto','IFMG']].forEach(function(o){[['Docentes','docentes'],['Técnicos-administrativos em educação','TAEs']].forEach(function(c){
   var r=F.filter(function(x){return x.orgao===o[0]&&x.cargo===c[0];})[0];
   if(r)CR.push({label:o[1]+', '+c[1]+'*',setor:'Público',r:r,tit:o[0]+', '+c[0].toLowerCase()+' (Portal da Transparência, '+r.referencia.split('-').reverse().join('/')+')'});});});
  // Subsídios fixados em lei (eleitos não entram na RAIS): marcas na linha da Prefeitura, por cargo e sem nomes
  P.forEach(function(x){if(x.label==='Prefeitura e autarquias'&&S.length)x.marcas=S.map(function(s){return {v:s.subsidio_lei};});});
  var sg=document.getElementById('slSub');if(sg&&S.length){sg.hidden=false;sg.querySelector('.sl-subv').textContent=S.map(function(s){return s.cargo.toLowerCase()+', '+brl(s.subsidio_lei);}).join('; ');}
  var GE=[{titulo:'Setor público',itens:P}];if(CR.length)GE.push({titulo:'UFOP e IFMG por carreira*',itens:CR});GE.push({titulo:'Setor privado',itens:V});
  boxplots('slEmp',GE);
  var CAM=qa('grupo').filter(function(r){return /Câmara/.test(r.categoria);}).map(function(r){return {label:'Câmara Municipal (a conferir)',r:r};});
  tabela('t-slEmp',HEAD,P.concat(CR).concat(V).concat(CAM).map(function(x){return lt(x.r,x.label);}).concat(tot?[lt(tot,'Todos os vínculos formais')]:[]));
  // ---- série em salários mínimos
  var anos=R.filter(function(r){return r.recorte==='total'&&r.municipio==='Ouro Preto';}).map(function(r){return r.ano;}).sort();
  var ser=['Ouro Preto','Mariana','Itabirito'].map(function(m,i){return {name:m,color:['--s1','--s2','--s3'][i],values:anos.map(function(y){var r=R.filter(function(x){return x.recorte==='total'&&x.municipio===m&&x.ano===y;})[0];return r&&SM[y]?Math.round(r.mediana/SM[y]*100)/100:null;})};});
  if(typeof lineChart==='function'){lineChart('slSerie',{x:anos,series:ser,directLabels:true,zero:true,yfmt:function(v){return v.toLocaleString('pt-BR',{maximumFractionDigits:1});},tfmt:function(v){return v.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})+' SM';}});
   seriesTable('slSerie',anos,ser,function(v){return v==null?'–':v.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});});}
  // ---- destaques
  var mar=R.filter(function(r){return r.recorte==='total'&&r.ano===ano&&r.municipio==='Mariana';})[0],ita=R.filter(function(r){return r.recorte==='total'&&r.ano===ano&&r.municipio==='Itabirito';})[0];
  var sp=q('setor_escolaridade','Público','Superior completo ou mais'),sv=q('setor_escolaridade','Privado','Superior completo ou mais');
  var T=document.getElementById('slTiles'),t=function(v,l,r){return '<div class="tile"><div class="v">'+v+'</div><div class="l">'+l+'</div><div class="r">'+r+'</div></div>';};
  T.innerHTML=(tot?t(mil(tot.mediana),'salário mediano do emprego formal em Ouro Preto ('+ano+')'+(mar&&ita?'; Mariana, '+mil(mar.mediana)+'; Itabirito, '+mil(ita.mediana):''),'MTE, RAIS'):'')
   +(pub?t(mil(pub.mediana),'salário mediano no setor público ('+int(pub.n)+' vínculos)','MTE, RAIS'):'')
   +(priv?t(mil(priv.mediana),'salário mediano no setor privado ('+int(priv.n)+' vínculos)','MTE, RAIS'):'');
 }).catch(function(){var e=box.querySelector('.sl-erro');if(e)e.hidden=false;});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();
})();
