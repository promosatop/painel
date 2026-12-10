/* Temas Energia e emissões (ANEEL, SEEG) e Flora e fauna (GBIF). */
(function(){
function get(u){return fetch(u,{cache:'no-cache'}).then(function(r){return r.ok?r.text():'';}).then(function(t){return t?parseCSV(t):[];});}
function tile(v,l,r){return '<div class="tile"><div class="v">'+v+'</div><div class="l">'+l+'</div><div class="r">'+r+'</div></div>';}
var GRP={Aves:'Ave',Mammalia:'Mamífero',Amphibia:'Anfíbio',Squamata:'Réptil',Testudines:'Réptil',Insecta:'Inseto',Arachnida:'Aracnídeo'};
function grupo(r){if(r.reino==='Plantae')return 'Planta';if(r.reino==='Fungi')return 'Fungo';return GRP[r.classe]||(r.reino==='Animalia'&&!r.classe?'Peixe':esc(r.classe||r.reino));}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
var LOC=[['Ouro Preto','--s1'],['Mariana','--s3'],['Itabirito','--s2']];

function energia(){Promise.all([get('dados/energia_gd.csv'),get('dados/energia_gd_classes.csv'),get('dados/emissoes_seeg.csv'),get('dados/energia_usinas.csv')]).then(function(R){
 var gd=R[0].filter(function(r){return r.situacao!=='parcial';}),cl=R[1],em=R[2],us=R[3],tiles='',ler='';
 if(gd.length){
  var anos=[];gd.forEach(function(r){if(+r.ano>=2015&&anos.indexOf(+r.ano)<0)anos.push(+r.ano);});anos.sort();
  var ser=LOC.map(function(l){return {name:l[0],color:l[1],values:anos.map(function(a){var r=gd.find(function(x){return x.local===l[0]&&+x.ano===a;});return r&&r.w_por_hab!==''?+r.w_por_hab:null;})};});
  lineChart('cEnGd',{x:anos,series:ser,directLabels:true,zero:true,yfmt:function(v){return nf(v,0);},tfmt:function(v){return nf(v,0)+' W/hab';}});
  seriesTable('cEnGd',anos,ser,function(v){return v==null?'–':nf(v,0);});
  var op=gd.filter(function(r){return r.local==='Ouro Preto'&&+r.ano>=2012;});
  var nov=[{name:'Novas instalações',color:'--s1',values:op.map(function(r){return +r.novas;})}];
  lineChart('cEnNovas',{x:op.map(function(r){return +r.ano;}),series:nov,zero:true,yfmt:function(v){return nf(v,0);},tfmt:function(v){return nf(v,0);}});
  seriesTable('cEnNovas',op.map(function(r){return r.ano;}),nov,function(v){return nf(v,0);});
  var u=op[op.length-1],todos=R[0].filter(function(r){return r.local==='Ouro Preto';}),ua=todos[todos.length-1];
  var ma=gd.filter(function(r){return r.local==='Mariana'&&+r.ano===+u.ano;})[0],it=gd.filter(function(r){return r.local==='Itabirito'&&+r.ano===+u.ano;})[0];
  var pico=op.reduce(function(a,b){return +b.novas>+a.novas?b:a;});
  tiles+=tile(nf(+ua.instalacoes,0),'sistemas de micro e minigeração distribuída conectados em Ouro Preto (até '+(ua.situacao==='parcial'?'dez. '+ua.ano:ua.ano)+'), somando '+nf(+ua.kw_total/1000,1)+' MW','ANEEL');
  tiles+=tile(nf(+u.w_por_hab,0)+' W','de geração distribuída por habitante ao fim de '+u.ano+(ma&&it?'; Mariana tem '+nf(+ma.w_por_hab,0)+' W e Itabirito, '+nf(+it.w_por_hab,0)+' W':''),'ANEEL e IBGE');
  ler+='<li>A geração distribuída começou a crescer em Ouro Preto por volta de 2019. O ano com mais instalações foi '+pico.ano+', com '+nf(+pico.novas,0)+' novos sistemas'+(+pico.ano===2022?', na corrida para manter as regras antigas de compensação de energia antes da Lei nº 14.300/2022 valer':'')+'. Hoje há '+nf(+ua.instalacoes,0)+' sistemas conectados.</li>';
  if(ma&&it){var cmp=function(a,b,n){return (a>b*1.05?'mais que ':(a<b*0.95?'menos que ':'quase o mesmo que '))+n;};
   ler+='<li>Por habitante, Ouro Preto tem '+cmp(+u.w_por_hab,+ma.w_por_hab,'Mariana')+' e '+cmp(+u.w_por_hab,+it.w_por_hab,'Itabirito')+'. A maior parte da potência está em residências; comércio e indústria vêm em seguida.</li>';}
 }
 if(cl.length){var c=cl.filter(function(r){return r.classe.indexOf('fonte:')<0&&+r.kw>0;});
  hbar('cEnCls',{items:c.map(function(r){return {label:r.classe,v:+r.kw,n:+r.instalacoes};}),fmt:function(d){return nf(d.v,0)+' kW';},tip:function(d){return '<b>'+esc(d.label)+'</b><br>'+nf(d.v,1)+' kW · '+nf(d.n,0)+' instalações';}});
  TABLES['cEnCls']=function(){return tableHTML(['Classe','Instalações','kW'],c.map(function(r){return [r.classe,nf(+r.instalacoes,0),nf(+r.kw,1)];}));};
 }
 if(em.length){
  var anosE=[];em.forEach(function(r){if(anosE.indexOf(+r.ano)<0)anosE.push(+r.ano);});anosE.sort();
  var cores={'Energia':'--s1','Mudança de uso da terra e florestas':'--s2','Processos industriais':'--s3','Agropecuária':'--text-secondary','Resíduos':'--axis'};
  var setores=[];em.forEach(function(r){if(setores.indexOf(r.setor)<0)setores.push(r.setor);});
  var curto={'Mudança de uso da terra e florestas':'Uso da terra','Processos industriais':'Indústria (processos)'};
  var se=setores.map(function(s){return {name:curto[s]||s,color:cores[s]||'--s3',values:anosE.map(function(a){var r=em.find(function(x){return x.setor===s&&+x.ano===a;});return r?Math.round(+r.t_co2e/100)/10:null;})};});
  lineChart('cEnEm',{x:anosE,series:se,directLabels:true,zero:true,yfmt:function(v){return nf(v,0);},tfmt:function(v){return nf(v,1)+' mil t';}});
  seriesTable('cEnEm',anosE,se,function(v){return v==null?'–':nf(v,1);});
  var ult=anosE[anosE.length-1],tot=function(a){return em.filter(function(r){return +r.ano===a;}).reduce(function(s,r){return s+(+r.t_co2e);},0);};
  var maior=em.filter(function(r){return +r.ano===ult;}).sort(function(a,b){return b.t_co2e-a.t_co2e;})[0];
  var t90=tot(1990),tu=tot(ult),pk=anosE.reduce(function(a,b){return tot(b)>tot(a)?b:a;});
  tiles+=tile(nf(tu/1000,0)+' mil t','de CO₂ equivalente emitidas no território em '+ult+' (emissões brutas). O maior setor é '+maior.setor.toLowerCase()+' ('+nf(+maior.t_co2e/tu*100,0)+'%)','SEEG');
  ler+='<li>As emissões estimadas eram de '+nf(t90/1000,0)+' mil toneladas de CO₂ equivalente em 1990 e de '+nf(tu/1000,0)+' mil em '+ult+'. Os picos de 2007 a 2009 e de 2012 a 2017 (máximo em '+pk+', '+nf(tot(pk)/1e6,1)+' milhão de t) vêm do setor de energia, que inclui a queima de combustíveis na indústria.</li>';
  ler+='<li>As emissões de processos industriais terminam em 2014, coincidindo com o fim da produção de alumínio primário no município. Desde então, o desmatamento e a mudança de uso da terra respondem por boa parte das emissões, o que liga este tema à <button class="linkbtn lk" data-goto="vegetacao">perda de vegetação</button>.</li>';
 }
 var ub=document.getElementById('enUsinas');
 if(ub){if(us.length){ub.innerHTML='<table class="data"><thead><tr><th>Usina</th><th>Tipo</th><th>Situação</th><th class="n">Potência</th></tr></thead><tbody>'+us.map(function(r){return '<tr><td>'+esc(r.usina)+'</td><td>'+esc(r.tipo)+(r.fonte?' ('+esc(r.fonte).toLowerCase()+')':'')+'</td><td>'+esc(r.fase)+(r.inicio&&r.inicio.slice(0,4)!=='1900'?', desde '+esc(r.inicio.slice(0,4)):'')+'</td><td class="n">'+nf(+r.kw/1000,2)+' MW</td></tr>';}).join('')+'</tbody></table><p class="sub" style="margin:8px 0 0">CGH: central geradora hidrelétrica (até 5 MW); PCH: pequena central hidrelétrica; UFV: usina fotovoltaica.</p>';}
  else ub.innerHTML='<p class="sub">Nenhuma usina de grande ou médio porte registrada no município.</p>';}
 document.getElementById('enTiles').innerHTML=tiles;document.getElementById('enLer').innerHTML=ler;
});}

function bio(){Promise.all([get('dados/biodiversidade_resumo.csv'),get('dados/biodiversidade_registros_ano.csv'),get('dados/biodiversidade_ameacadas_iucn.csv'),get('dados/flora_levantamento_lista.csv'),get('dados/flora_levantamento_ameacadas.csv'),get('dados/flora_levantamento_endemicas_op.csv')]).then(function(R){
 var rs=R[0],ra=R[1].filter(function(r){return r.situacao!=='parcial';}),am=R[2],FL=R[3],FA=R[4],FE=R[5],g=function(n){var r=rs.find(function(x){return x.grupo===n;});return r?+r.especies:0;},tiles='',ler='';
 if(rs.length){
  var grs=rs.filter(function(r){return ['Total','Animais','Ameaçadas (IUCN)'].indexOf(r.grupo)<0&&+r.especies>0;});
  hbar('cBioGr',{items:grs.map(function(r){return {label:r.grupo,v:+r.especies,n:+r.registros};}),fmt:function(d){return nf(d.v,0);},tip:function(d){return '<b>'+esc(d.label)+'</b><br>'+nf(d.v,0)+' espécies · '+nf(d.n,0)+' registros';}});
  TABLES['cBioGr']=function(){return tableHTML(['Grupo','Espécies','Registros'],rs.map(function(r){return [r.grupo,nf(+r.especies,0),nf(+r.registros,0)];}));};
  var tot=rs.find(function(x){return x.grupo==='Total';});
  if(FL.length)tiles+=tile(nf(FL.length,0),'plantas vasculares nativas conhecidas no município pelos herbários; os registros reunidos no GBIF somam '+nf(g('Plantas'),0)+' espécies de plantas','Echternacht e Ramos (2024); GBIF');
  else tiles+=tile(nf(g('Plantas'),0),'espécies de plantas registradas','GBIF');
  tiles+=tile(nf(g('Aves'),0),'espécies de aves registradas; '+nf(g('Mamíferos'),0)+' de mamíferos e '+nf(g('Anfíbios'),0)+' de anfíbios ('+nf(g('Total'),0)+' espécies de todos os grupos no GBIF)','GBIF');
 }
 if(am.length){var cat={CR:0,EN:0,VU:0};am.forEach(function(r){cat[r.categoria]++;});
  if(FA.length)tiles+=tile(nf(FA.length,0),'plantas ameaçadas de extinção pela lista nacional. Pela Lista Vermelha da IUCN, que avaliou menos espécies, são '+nf(am.length,0)+' ameaçadas com registro no GBIF, entre plantas, animais e fungos','Portaria MMA nº 148/2022; GBIF e IUCN');
  else tiles+=tile(nf(am.length,0),'espécies ameaçadas pela Lista Vermelha da IUCN com registro no município ('+cat.CR+' criticamente em perigo, '+cat.EN+' em perigo, '+cat.VU+' vulneráveis)','GBIF e IUCN');
  if(FE.length)tiles+=tile(nf(FE.length,0),'plantas endêmicas, só conhecidas em Ouro Preto e em nenhum outro lugar do mundo','Echternacht e Ramos (2024)');
  var CN={CR:'Criticamente em perigo',EN:'Em perigo',VU:'Vulnerável'},ord={CR:0,EN:1,VU:2};
  am.sort(function(a,b){return ord[a.categoria]-ord[b.categoria]||a.especie.localeCompare(b.especie);});
  document.getElementById('bioAm').innerHTML='<table class="data"><thead><tr><th>Espécie</th><th>Nome popular</th><th>Grupo</th><th>Categoria (IUCN)</th><th class="n">Registros</th><th class="n">Último registro</th></tr></thead><tbody>'+am.map(function(r){return '<tr><td><i>'+esc(r.especie)+'</i></td><td>'+esc(r.nome_popular||'–')+'</td><td>'+grupo(r)+'</td><td>'+CN[r.categoria]+' ('+r.categoria+')</td><td class="n">'+nf(+r.registros,0)+'</td><td class="n">'+esc(r.ultimo_registro)+'</td></tr>';}).join('')+'</tbody></table>';
  var pl=am.filter(function(r){return r.reino==='Plantae';}).length;
  ler+='<li>Das '+am.length+' espécies ameaçadas pela IUCN com registro no GBIF, '+pl+' são plantas e '+(am.length-pl)+' são animais ou fungos. Pela lista nacional, só as plantas ameaçadas já são '+(FA.length||'mais de cem')+'. Várias só ocorrem nos campos rupestres e cangas do Quadrilátero Ferrífero, ambientes disputados pela mineração e pela expansão urbana.</li>';
 } else {var b=document.getElementById('bioAm');if(b)b.innerHTML='<p class="sub">Sem dados.</p>';}
 if(ra.length){var x=ra.filter(function(r){return +r.ano>=1990;});
  var s=[{name:'Registros',color:'--s2',values:x.map(function(r){return +r.registros;})}];
  lineChart('cBioAno',{x:x.map(function(r){return +r.ano;}),series:s,zero:true,yfmt:function(v){return nf(v,0);},tfmt:function(v){return nf(v,0);}});
  seriesTable('cBioAno',x.map(function(r){return r.ano;}),s,function(v){return nf(v,0);});
  var d10=x.filter(function(r){return +r.ano>=x[x.length-1].ano-9;}).reduce(function(a,r){return a+(+r.registros);},0),tt=x.reduce(function(a,r){return a+(+r.registros);},0);
  ler+='<li>'+nf(d10/tt*100,0)+'% dos registros desde 1990 foram feitos nos últimos 10 anos, impulsionados por aplicativos de observação e inventários. Isso amplia o conhecimento, mas não significa que haja mais espécies hoje.</li>';
 }
 ler+='<li>O município guarda parte do Parque Estadual do Itacolomi, da Estação Ecológica do Tripuí e de outras unidades de conservação, onde se concentram muitos registros. Veja as áreas no <button class="linkbtn lk" data-goto="mapa">mapa interativo</button>.</li>';
 document.getElementById('bioTiles').innerHTML=tiles;document.getElementById('bioLer').innerHTML=ler;
});}

function flora(){Promise.all([get('dados/flora_levantamento_lista.csv'),get('dados/flora_levantamento_ameacadas.csv'),get('dados/flora_levantamento_endemicas_op.csv'),get('dados/flora_levantamento_familias.csv'),get('dados/flora_levantamento_exoticas.csv')]).then(function(R){
 var L=R[0],A=R[1],E=R[2],F=R[3],X=R[4];if(!L.length){var c=document.getElementById('floraLev');if(c)c.hidden=true;return;}
 var cat={CR:0,EN:0,VU:0};A.forEach(function(r){cat[r.categoria_mma2022]++;});
 var mg=L.filter(function(r){return r.endemica_mg==='sim';}).length;
 document.getElementById('flTiles').innerHTML=tile(nf(L.length,0),'táxons de plantas vasculares nativas na lista preliminar (cerca de 31% das espécies de Minas Gerais)','Echternacht e Ramos (2024)')+
  tile(nf(A.length,0),'espécies ameaçadas pela lista nacional: '+cat.CR+' criticamente em perigo, '+cat.EN+' em perigo e '+cat.VU+' vulneráveis','Portaria MMA nº 148/2022')+
  tile(nf(E.length,0),'espécies endêmicas do município, só conhecidas em Ouro Preto; ao todo, 410 espécies daqui só existem em Minas Gerais','Echternacht e Ramos (2024)')+
  tile('444','espécies exóticas registradas, que não são nativas do Brasil: plantas cultivadas e naturalizadas','Echternacht e Ramos (2024)');
 var top=F.slice(0,10);
 hbar('cFlFam',{items:top.map(function(r){return {label:r.familia,v:+r.taxons};}),fmt:function(d){return nf(d.v,0);},tip:function(d){return '<b>'+esc(d.label)+'</b><br>'+nf(d.v,0)+' espécies nativas';}});
 TABLES['cFlFam']=function(){return tableHTML(['Família','Espécies nativas'],F.map(function(r){return [r.familia,nf(+r.taxons,0)];}));};
 hbar('cFlCat',{items:[{label:'Criticamente em perigo (CR)',v:cat.CR,color:'--critical'},{label:'Em perigo (EN)',v:cat.EN,color:'--serious'},{label:'Vulnerável (VU)',v:cat.VU,color:'--warning'}],fmt:function(d){return nf(d.v,0);},tip:function(d){return '<b>'+esc(d.label)+'</b><br>'+nf(d.v,0)+' espécies';}});
 var CN={CR:'Criticamente em perigo',EN:'Em perigo',VU:'Vulnerável'};
 document.getElementById('flAm').innerHTML='<table class="data"><thead><tr><th>Espécie</th><th>Família</th><th>Categoria (lista nacional)</th><th>Endêmica de Ouro Preto</th></tr></thead><tbody>'+A.map(function(r){return '<tr><td><i>'+esc(r.especie)+'</i> <span class="sub">'+esc(r.autor)+'</span></td><td>'+esc(r.familia)+'</td><td>'+CN[r.categoria_mma2022]+' ('+r.categoria_mma2022+')</td><td>'+(r.endemica_ouro_preto?'sim':'')+'</td></tr>';}).join('')+'</tbody></table>';
 document.getElementById('flEn').innerHTML='<table class="data"><thead><tr><th>Espécie</th><th>Família</th><th>Categoria (lista nacional)</th></tr></thead><tbody>'+E.map(function(r){return '<tr><td><i>'+esc(r.especie)+'</i> <span class="sub">'+esc(r.autor)+'</span></td><td>'+esc(r.familia)+'</td><td>'+(r.categoria_mma2022?CN[r.categoria_mma2022]+' ('+r.categoria_mma2022+')':'não avaliada')+'</td></tr>';}).join('')+'</tbody></table>';
});}

var CATN={CR:'Criticamente em perigo',EN:'Em perigo',VU:'Vulnerável'};
function vitrine(){get('dados/especies_vitrine.csv').then(function(V){var t=document.getElementById('vitTrilho');if(!t)return;
 if(!V.length){var c=document.getElementById('vitrine');if(c)c.hidden=true;return;}
 t.innerHTML=V.map(function(r){var nome=r.nome_popular?r.nome_popular.charAt(0).toUpperCase()+r.nome_popular.slice(1):'';
  return '<article class="vit-c"><div class="vit-f">'+(r.foto?'<img src="'+esc(r.foto)+'" alt="Foto de '+esc(nome||r.especie)+' ('+esc(r.especie)+')" loading="lazy">':'<div class="vit-sem">Sem foto pública com licença aberta</div>')+
   '<span class="vit-cat '+esc(r.categoria)+'">'+CATN[r.categoria]+'</span><span class="vit-mot">'+esc(r.motivo)+'</span></div>'+
   '<div class="vit-b"><b>'+esc(nome||r.especie)+'</b>'+(nome?'<i>'+esc(r.especie)+'</i>':'')+
   '<span class="vit-d">'+grupo(r)+' · '+nf(+r.registros,0)+(+r.registros===1?' registro':' registros')+' no município · último em '+esc(r.ultimo_registro)+'</span>'+
   '<span class="vit-cr">'+(r.foto?'Foto: '+esc(r.autor||'autor não informado')+' ('+esc(r.licenca)+')'+(r.foto_tipo==='exsicata'?', planta de herbário (exsicata)':'')+(r.foto_no_municipio==='sim'?', registro de Ouro Preto':', registro de fora do município')+' · ':'')+'<a href="'+esc(r.pagina)+'" target="_blank" rel="noopener">ver a espécie no GBIF</a></span></div></article>';}).join('');
});
 document.addEventListener('click',function(e){var b=e.target.closest('[data-vit]');if(!b)return;var t=document.getElementById('vitTrilho');var c=t.querySelector('.vit-c');t.scrollBy({left:(+b.dataset.vit)*((c?c.offsetWidth:260)+14),behavior:'smooth'});});
}

var feito={};
function check(){[['v-energia',energia],['v-biodiversidade',function(){bio();vitrine();flora();}]].forEach(function(x){var s=document.getElementById(x[0]);if(s&&s.classList.contains('on')&&!feito[x[0]]){feito[x[0]]=1;x[1]();}});}
document.addEventListener('click',function(){setTimeout(check,40);});
window.addEventListener('hashchange',function(){setTimeout(check,60);});
window.addEventListener('load',function(){setTimeout(check,200);});
['v-energia','v-biodiversidade'].forEach(function(id){var v=document.getElementById(id);if(v&&window.MutationObserver)new MutationObserver(check).observe(v,{attributes:true,attributeFilter:['class']});});
})();
