/* Quanto se ganha no trabalho formal: RAIS (MTE) agregada por setor, cargo, escolaridade e sexo,
   mais UFOP e IFMG pelo Portal da Transparência. Lê dados/salarios_rais.csv e dados/salarios_federais.csv.
   Sem nomes; grupos com menos de 10 vínculos não aparecem. */
(function(){
var box=document.getElementById('salarios');if(!box)return;
var COR={'Público':'--s3','Privado':'--s1','Estatal':'--s2'};
var SM={2015:788,2016:880,2017:937,2018:954,2019:998,2020:1045,2021:1100,2022:1212,2023:1320,2024:1412,2025:1518,2026:1621};
function brl(v){return 'R$ '+Math.round(v).toLocaleString('pt-BR');}
function mil(v){return 'R$ '+(v/1000).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1})+' mil';}
function int(v){return Math.round(v).toLocaleString('pt-BR');}
function setorDe(g){return /^Público/.test(g)?'Público':/^Empresas estatais/.test(g)?'Estatal':'Privado';}
function nome(g){return g.replace(/^Privado: /,'').replace(/^Público municipal: /,'Municipal: ').replace(/^Público /,'Público ');}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function tipHTML(r,tit){return '<b>'+esc(tit)+'</b><br>Mediana: '+brl(r.mediana)+'<br>Metade ganha entre '+brl(r.p25)+' e '+brl(r.p75)+'<br>Média: '+brl(r.media)+'<br>'+int(r.n)+' vínculos';}
/* faixa P25–P75 com a mediana: rows=[{label,r,setor,tit}] */
function faixas(id,rows,mx){
 var h=document.getElementById(id);if(!h)return;
 mx=mx||Math.max.apply(null,rows.map(function(x){return x.r.p75;}))*1.05;
 var s='';
 rows.forEach(function(x,i){var r=x.r,a=r.p25/mx*100,b=r.p75/mx*100,m=r.mediana/mx*100;
  s+='<div class="sl-row" data-i="'+i+'"><div class="sl-lab">'+esc(x.label)+'</div><div class="sl-tr">'+
   '<span class="sl-band" style="left:'+a.toFixed(2)+'%;width:'+Math.max(b-a,.6).toFixed(2)+'%;background:var('+COR[x.setor]+')"></span>'+
   '<span class="sl-med" style="left:'+m.toFixed(2)+'%;border-color:var('+COR[x.setor]+')"></span></div>'+
   '<div class="sl-v">'+mil(r.mediana)+'</div></div>';});
 s+='<div class="sl-row sl-ax"><div class="sl-lab"></div><div class="sl-tr sl-axt"><span>0</span><span>'+mil(mx/2)+'</span><span>'+mil(mx)+'</span></div><div class="sl-v"></div></div>';
 h.innerHTML=s;
 Array.prototype.forEach.call(h.querySelectorAll('.sl-row[data-i]'),function(el){var x=rows[+el.dataset.i];
  el.addEventListener('mousemove',function(e){if(typeof showTip==='function')showTip(tipHTML(x.r,x.tit||x.label),e,h);});
  el.addEventListener('mouseleave',function(){if(typeof hideTip==='function')hideTip();});});
}
function tabela(id,head,rows){var t=document.getElementById(id);if(!t)return;
 t.innerHTML='<table class="data"><thead><tr>'+head.map(function(c,i){return '<th'+(i?' style="text-align:right"':'')+'>'+c+'</th>';}).join('')+'</tr></thead><tbody>'+
  rows.map(function(r){return '<tr>'+r.map(function(c,i){return '<td'+(i?' class="n"':'')+'>'+c+'</td>';}).join('')+'</tr>';}).join('')+'</tbody></table>';}
function linhaTab(r,lab){return [esc(lab),int(r.n),brl(r.p25),brl(r.mediana),brl(r.p75),brl(r.media)];}
var HEAD=['Grupo','Vínculos','P25','Mediana','P75','Média'];
function go(){
 if(typeof parseCSV!=='function')return setTimeout(go,150);
 Promise.all([fetch('dados/salarios_rais.csv',{cache:'no-cache'}).then(function(r){return r.text();}),
              fetch('dados/salarios_federais.csv',{cache:'no-cache'}).then(function(r){return r.text();})]).then(function(a){
  var R=parseCSV(a[0]).map(function(r){['ano','n','media','p25','mediana','p75','mediana_hora'].forEach(function(k){r[k]=+r[k];});return r;});
  var F=parseCSV(a[1]).map(function(r){['n','media','p25','mediana','p75','mediana_indenizatorias'].forEach(function(k){r[k]=+r[k];});return r;});
  var ano=Math.max.apply(null,R.map(function(r){return r.ano;}));
  var OP=R.filter(function(r){return r.municipio==='Ouro Preto'&&r.ano===ano;});
  function q(rec,cat,sub){return OP.filter(function(r){return r.recorte===rec&&(cat==null||r.categoria===cat)&&(sub==null||r.subcategoria===sub);});}
  var tot=q('total')[0];
  document.querySelectorAll('.sl-ano').forEach(function(e){e.textContent=ano;});
  // ---- 1. por setor
  var GT=q('grupo').sort(function(x,y){return y.mediana-x.mediana;});
  // Câmara fica fora do gráfico até a conferência com o portal da Câmara (ver nota)
  var G=GT.filter(function(r){return !/outros$/.test(r.categoria)&&!/Câmara/.test(r.categoria);});
  var mxAll=Math.max.apply(null,G.map(function(r){return r.p75;}))*1.05;
  faixas('slGrupo',G.map(function(r){return {label:nome(r.categoria),r:r,setor:setorDe(r.categoria),tit:r.categoria};}),mxAll);
  tabela('t-slGrupo',HEAD,GT.map(function(r){return linhaTab(r,r.categoria);}).concat([linhaTab(tot,'Todos os vínculos formais')]));
  // ---- 2. mesmo cargo
  var C=q('cargo_setor'),cargos={};C.forEach(function(r){(cargos[r.categoria]=cargos[r.categoria]||{})[r.subcategoria]=r;});
  var pares=Object.keys(cargos).filter(function(k){return cargos[k]['Público']&&cargos[k]['Privado'];})
   .sort(function(x,y){return cargos[y]['Público'].mediana/cargos[y]['Privado'].mediana-cargos[x]['Público'].mediana/cargos[x]['Privado'].mediana;});
  var rows=[];pares.forEach(function(k){['Público','Privado'].forEach(function(s){rows.push({label:(s==='Público'?k+' · público':'privado'),r:cargos[k][s],setor:s,tit:k+', setor '+s.toLowerCase()});});});
  faixas('slCargo',rows);
  tabela('t-slCargo',['Cargo','Setor','Vínculos','P25','Mediana','P75'],pares.reduce(function(acc,k){['Público','Privado'].forEach(function(s){var r=cargos[k][s];acc.push([esc(k),s,int(r.n),brl(r.p25),brl(r.mediana),brl(r.p75)]);});return acc;},[]));
  // ---- 3. escolaridade
  var EO=['Até médio incompleto','Médio completo ou superior incompleto','Superior completo ou mais'],er=[];
  EO.forEach(function(e){['Público','Privado'].forEach(function(s){var r=q('setor_escolaridade',s,e)[0];if(r)er.push({label:e+' · '+s.toLowerCase(),r:r,setor:s,tit:e+', setor '+s.toLowerCase()});});});
  faixas('slEsc',er);
  tabela('t-slEsc',['Escolaridade e setor','Vínculos','P25','Mediana','P75','Média'],er.map(function(x){return linhaTab(x.r,x.label);}));
  // ---- 4. sexo
  var sr=[];['Público','Privado'].forEach(function(s){['Mulheres','Homens'].forEach(function(g){var r=q('setor_sexo',s,g)[0];if(r)sr.push({label:g+' · '+s.toLowerCase(),r:r,setor:s});});});
  faixas('slSexo',sr);
  // ---- 5. série (salários mínimos)
  var anos=R.filter(function(r){return r.recorte==='total'&&r.municipio==='Ouro Preto';}).map(function(r){return r.ano;}).sort();
  var ser=['Ouro Preto','Mariana','Itabirito'].map(function(m,i){return {name:m,color:['--s1','--s2','--s3'][i],values:anos.map(function(y){var r=R.filter(function(x){return x.recorte==='total'&&x.municipio===m&&x.ano===y;})[0];return r&&SM[y]?Math.round(r.mediana/SM[y]*100)/100:null;})};});
  if(typeof lineChart==='function'){lineChart('slSerie',{x:anos,series:ser,directLabels:true,zero:true,yfmt:function(v){return v.toLocaleString('pt-BR',{maximumFractionDigits:1});},tfmt:function(v){return v.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})+' SM';}});
   seriesTable('slSerie',anos,ser,function(v){return v==null?'–':v.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});});}
  // ---- 6. federais
  var fr=F.filter(function(r){return r.cargo!=='Todos os cargos';}).sort(function(x,y){return y.mediana-x.mediana;});
  var ref=F.length?F[0].referencia.split('-'):['',''];
  document.querySelectorAll('.sl-fref').forEach(function(e){e.textContent=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'][+ref[1]-1]+'/'+ref[0];});
  tabela('slFed',['Órgão e cargo','Servidores','P25','Mediana','P75','Auxílios (mediana)'],
   F.filter(function(r){return r.cargo==='Todos os cargos';}).concat(fr).map(function(r){var c=r.cargo.charAt(0)+r.cargo.slice(1).toLowerCase();return [(r.cargo==='Todos os cargos'?'<b>'+esc(r.orgao)+'</b>':esc(r.orgao)+' · '+esc(c)),int(r.n),brl(r.p25),brl(r.mediana),brl(r.p75),brl(r.mediana_indenizatorias)];}));
  // ---- destaques e leitura
  var pub=q('grupo').filter(function(r){return /^Público/.test(r.categoria);}),priv=q('setor_sexo','Privado');
  var sup=function(s){return q('setor_escolaridade',s,'Superior completo ou mais')[0];};
  var ext=q('grupo','Privado: indústria extrativa')[0],com=q('grupo','Privado: comércio')[0],alo=q('grupo','Privado: alojamento e alimentação')[0];
  var T=document.getElementById('slTiles'),t=function(v,l,r){return '<div class="tile"><div class="v">'+v+'</div><div class="l">'+l+'</div><div class="r">'+r+'</div></div>';};
  var mar=R.filter(function(r){return r.recorte==='total'&&r.ano===ano&&r.municipio==='Mariana';})[0],ita=R.filter(function(r){return r.recorte==='total'&&r.ano===ano&&r.municipio==='Itabirito';})[0];
  T.innerHTML=t(mil(tot.mediana),'é o salário mediano do emprego formal em Ouro Preto ('+ano+'): metade ganha menos que isso'+(mar&&ita?'; em Mariana, '+mil(mar.mediana)+', e em Itabirito, '+mil(ita.mediana):''),'MTE, RAIS')
   +(ext&&com?t(mil(ext.mediana),'na indústria extrativa, contra '+mil(com.mediana)+' no comércio'+(alo?' e '+mil(alo.mediana)+' em hotéis e restaurantes':''),'MTE, RAIS'):'')
   +(sup('Público')&&sup('Privado')?t(mil(sup('Público').mediana),'é a mediana de quem tem nível superior no setor público; no privado, '+mil(sup('Privado').mediana),'MTE, RAIS'):'');
  var difs=pares.map(function(k){return {k:k,r:cargos[k]['Público'].mediana/cargos[k]['Privado'].mediana};});
  var maior=difs[0],menor=difs[difs.length-1];
  var L=document.getElementById('slLer');
  if(L&&maior&&menor)L.innerHTML='<li><b>O setor público paga mais em média, mas a comparação direta engana.</b> Ele reúne mais gente com nível superior (professores, médicos, técnicos). A comparação justa é cargo a cargo e por escolaridade, como nos gráficos ao lado.</li>'+
   '<li><b>A diferença é maior nos cargos de menor escolaridade.</b> Em '+esc(maior.k.toLowerCase())+', o setor público (Prefeitura e UFOP, principalmente) paga '+maior.r.toLocaleString('pt-BR',{maximumFractionDigits:1})+' vezes o privado; em '+esc(menor.k.toLowerCase())+', '+menor.r.toLocaleString('pt-BR',{maximumFractionDigits:1})+' vez. É um padrão conhecido no Brasil: o setor público tende a pagar acima do mercado na base e mais perto do mercado no topo.</li>'+
   '<li><b>A maior parte do emprego formal é privada e ganha pouco.</b> No comércio e no turismo, metade dos trabalhadores formais ganha até '+mil(Math.max(com?com.mediana:0,alo?alo.mediana:0))+'. Quem está na informalidade não aparece na RAIS.</li>';
 }).catch(function(){box.querySelector('.sl-erro').hidden=false;});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();
})();
