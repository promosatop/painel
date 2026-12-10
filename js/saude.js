/* Temas Saúde e Segurança pública: séries do DATASUS (SIM, SIH) e da Sejusp-MG/PCMG.
   Os arquivos dados/saude.csv e dados/seguranca.csv são atualizados toda semana pela rotina automática. */
(function(){
var LOC=[['Ouro Preto','--s1'],['Mariana','--s3'],['Itabirito','--s2'],['Minas Gerais','--text-secondary']];
function get(u){return fetch(u,{cache:'no-cache'}).then(function(r){return r.text();}).then(parseCSV);}
function idx(T){var D={};T.forEach(function(r){if(r.situacao==='parcial')return;var k=r.indicador+'|'+r.local;(D[k]=D[k]||{})[+r.ano]={v:+r.valor,p:+r.populacao};});return D;}
function anosDe(D,ind){var s={};LOC.forEach(function(l){var d=D[ind+'|'+l[0]];if(d)Object.keys(d).forEach(function(a){s[a]=1;});});return Object.keys(s).map(Number).sort(function(a,b){return a-b;});}
/* taxa do ano ou média móvel de k anos (soma dos casos / soma das populações) */
function taxa(D,ind,loc,a,por,k){var d=D[ind+'|'+loc];if(!d)return null;var v=0,p=0;for(var i=0;i<k;i++){var x=d[a-i];if(!x||!x.p)return null;v+=x.v;p+=x.p;}return v/p*por;}
function casos(D,ind,loc,a,k){var d=D[ind+'|'+loc],v=0;for(var i=0;i<k;i++){if(!d||!d[a-i])return null;v+=d[a-i].v;}return v;}
function serie(D,ind,por,k){var anos=anosDe(D,ind).filter(function(a,i,A){return a-A[0]>=k-1;});
 var s=LOC.map(function(l){return {name:l[0],color:l[1],values:anos.map(function(a){var t=taxa(D,ind,l[0],a,por,k);return t==null?null:Math.round(t*10)/10;})};}).filter(function(x){return x.values.some(function(v){return v!=null;});});
 return {x:anos,s:s};}
function lab(a,k){return k>1?(a-k+1)+'–'+a:String(a);}
function graf(id,D,ind,por,k,dec){var g=serie(D,ind,por,k);if(!g.x.length)return g;var f=function(v){return nf(v,dec==null?1:dec);};
 lineChart(id,{x:k>1?g.x.map(function(a){return a;}):g.x,series:g.s,directLabels:true,zero:true,yfmt:function(v){return nf(v,0);},tfmt:f});
 seriesTable(id,g.x.map(function(a){return lab(a,k);}),g.s,function(v){return v==null?'–':f(v);});return g;}
function tile(v,l,r){return '<div class="tile"><div class="v">'+v+'</div><div class="l">'+l+'</div><div class="r">'+r+'</div></div>';}
function comp(a,b){var d=(a-b)/b*100;return Math.abs(d)<5?'parecida com a de':(d<0?'abaixo da de':'acima da de');}
function ultimo(D,ind,loc,por,k){var A=anosDe(D,ind);for(var i=A.length-1;i>=0;i--){var t=taxa(D,ind,loc,A[i],por,k);if(t!=null)return {a:A[i],t:t};}return null;}

function saude(){get('dados/saude.csv').then(function(T){var D=idx(T);if(!T.length)return;
 hbar('cSaMi',{items:[{label:'2018–2020',v:15.0,color:'--axis'},{label:'2023–2025',v:10.2,color:'--s1'},{label:'Meta estadual (até)',v:11.1,color:'--text-secondary'}],fmt:function(d){return nf(d.v,1);}});
 graf('cSaDcnt',D,'mortalidade_prematura_dcnt',1e5,3,0);
 graf('cSaDrsai',D,'internacoes_drsai',1e4,1,1);
 var gA=graf('cSaAlcI',D,'internacoes_alcool',1e4,3,1),gB=graf('cSaAlcO',D,'obitos_alcool',1e5,3,1);
 ['cSaAlcI','cSaAlcO'].forEach(function(id,i){if(!(i?gB:gA).x.length){var k=document.getElementById('k-'+id);if(k)k.hidden=true;}});
 var u=ultimo(D,'mortalidade_prematura_dcnt','Ouro Preto',1e5,3),mg=taxa(D,'mortalidade_prematura_dcnt','Minas Gerais',u.a,1e5,3),
     ini=taxa(D,'mortalidade_prematura_dcnt','Ouro Preto',2015,1e5,3),c=casos(D,'mortalidade_prematura_dcnt','Ouro Preto',u.a,3);
 var dr=ultimo(D,'internacoes_drsai','Ouro Preto',1e4,3),drmg=taxa(D,'internacoes_drsai','Minas Gerais',dr.a,1e4,3),drc=casos(D,'internacoes_drsai','Ouro Preto',dr.a,3);
 document.getElementById('saTiles').innerHTML=
  tile(nf(u.t,0),'mortes prematuras por doenças crônicas por 100 mil pessoas de 30 a 69 anos ('+lab(u.a,3)+'; '+nf(c/3,0)+' por ano), '+comp(u.t,mg)+' Minas ('+nf(mg,0)+')','DATASUS/SIM')+
  tile(nf(drc,0),'internações de moradores por doenças ligadas ao saneamento inadequado em '+lab(dr.a,3)+': '+nf(dr.t,1)+' por 10 mil habitantes ao ano; em Minas, '+nf(drmg,1),'DATASUS/SIH')+
  tile('10,2','mortes de bebês por mil nascidos vivos (2023–2025), abaixo da meta estadual de 11,1; eram 15,0 em 2018–2020','DATASUS, via IBGE')+
  tile('98,1%','do esgoto coletado vai sem tratamento para os rios, um risco permanente para a saúde','SINISA · <button class="linkbtn lk" data-goto="saneamento">Saneamento</button>');
 var meta=ini?ini*2/3:null;
 document.getElementById('saLer').innerHTML=
  '<li>As mortes prematuras por doenças crônicas estão em '+nf(u.t,0)+' por 100 mil em '+lab(u.a,3)+(ini?', '+(u.t>ini*1.05?'mais que as ':(u.t<ini*.95?'menos que as ':'perto das '))+nf(ini,0)+' de 2013–2015. Para cumprir a meta dos ODS (um terço a menos que em 2015), a taxa teria de chegar a cerca de '+nf(meta,0)+' até 2030':'')+'. O pico de 2021 e 2022 coincide com a pandemia, que matou muitas pessoas com doenças crônicas e atrasou diagnósticos e tratamentos.</li>'+
  '<li>As internações por doenças do saneamento são poucas em Ouro Preto e abaixo da média de Minas, mas sobem nos anos de epidemia de dengue. Esgoto sem tratamento e água parada pesam mais nos bairros e distritos sem infraestrutura.</li>'+
  (function(){var a=ultimo(D,'internacoes_alcool','Ouro Preto',1e4,3),o=ultimo(D,'obitos_alcool','Ouro Preto',1e5,3);if(!a||!o)return '';
   var amg=taxa(D,'internacoes_alcool','Minas Gerais',a.a,1e4,3),omg=taxa(D,'obitos_alcool','Minas Gerais',o.a,1e5,3);
   return '<li>Álcool: em '+lab(a.a,3)+', foram '+nf(casos(D,'internacoes_alcool','Ouro Preto',a.a,3)/3,0)+' internações por ano de moradores por transtornos devidos ao uso de álcool ('+nf(a.t,1)+' por 10 mil; Minas, '+nf(amg,1)+') e, em '+lab(o.a,3)+', '+nf(casos(D,'obitos_alcool','Ouro Preto',o.a,3)/3,0)+' mortes por ano ligadas ao álcool ('+nf(o.t,1)+' por 100 mil; Minas, '+nf(omg,1)+'). O tema pede cuidado e acolhimento, não estigma.</li>';})()+
  '<li>Os números são dos moradores de Ouro Preto, onde quer que tenham sido atendidos ou tenham morrido. Internações contam só o SUS.</li>';
});}

function seguranca(){get('dados/seguranca.csv').then(function(T){var D=idx(T);if(!T.length)return;
 var parc=T.filter(function(r){return r.situacao==='parcial';}).map(function(r){return +r.ano;});if(parc.length)document.getElementById('sgAnoParc').textContent=Math.max.apply(null,parc);
 graf('cSgCv',D,'crimes_violentos',1e5,1,0);
 graf('cSgHom',D,'homicidios_sejusp',1e5,3,1);
 graf('cSgTran',D,'mortes_transito',1e5,3,1);
 graf('cSgVd',D,'violencia_domestica_vitimas',1e5,1,0);
 var cv=ultimo(D,'crimes_violentos','Ouro Preto',1e5,1),cvA=anosDe(D,'crimes_violentos')[0],cv0=taxa(D,'crimes_violentos','Ouro Preto',cvA,1e5,1),cvmg=taxa(D,'crimes_violentos','Minas Gerais',cv.a,1e5,1),cvn=casos(D,'crimes_violentos','Ouro Preto',cv.a,1);
 var h=ultimo(D,'homicidios_sejusp','Ouro Preto',1e5,3),hmg=taxa(D,'homicidios_sejusp','Minas Gerais',h.a,1e5,3),hn=casos(D,'homicidios_sejusp','Ouro Preto',h.a,3);
 var tr=ultimo(D,'mortes_transito','Ouro Preto',1e5,3),trmg=taxa(D,'mortes_transito','Minas Gerais',tr.a,1e5,3),trn=casos(D,'mortes_transito','Ouro Preto',tr.a,3);
 var vd=ultimo(D,'violencia_domestica_vitimas','Ouro Preto',1e5,1),vdn=casos(D,'violencia_domestica_vitimas','Ouro Preto',vd.a,1),vdmg=taxa(D,'violencia_domestica_vitimas','Minas Gerais',vd.a,1e5,1);
 document.getElementById('sgTiles').innerHTML=
  tile(nf(cvn,0),'crimes violentos registrados em '+cv.a+' ('+nf(cv.t,0)+' por 100 mil habitantes), menos da metade dos '+nf(casos(D,'crimes_violentos','Ouro Preto',cvA,1),0)+' de '+cvA+'; em Minas, '+nf(cvmg,0)+' por 100 mil','Sejusp-MG')+
  tile(nf(h.t,1),'vítimas de homicídio por 100 mil habitantes ('+lab(h.a,3)+'; '+nf(hn,0)+' vítimas em 3 anos), '+comp(h.t,hmg)+' Minas ('+nf(hmg,1)+')','Sejusp-MG')+
  tile(nf(tr.t,1),'mortes no trânsito por 100 mil habitantes ('+lab(tr.a,3)+'; '+nf(trn,0)+' mortes em 3 anos), '+comp(tr.t,trmg)+' Minas ('+nf(trmg,1)+')','DATASUS/SIM')+
  tile(nf(vdn,0),'vítimas de violência doméstica e familiar contra a mulher registradas em '+vd.a+' ('+nf(vd.t,0)+' por 100 mil habitantes; em Minas, '+nf(vdmg,0)+')','PCMG e Sejusp-MG');
 var s1=casos(D,'homicidios_sim','Ouro Preto',ultimo(D,'homicidios_sim','Ouro Preto',1e5,3).a,3),aS=ultimo(D,'homicidios_sim','Ouro Preto',1e5,3).a,s2=casos(D,'homicidios_sejusp','Ouro Preto',aS,3);
 if(s1!=null&&s2!=null)document.getElementById('sgSim').textContent=nf(s1,0)+' contra '+nf(s2,0)+' em '+lab(aS,3);
 document.getElementById('sgLer').innerHTML=
  '<li>Os crimes violentos registrados caíram mais da metade desde '+cvA+' em Ouro Preto, acompanhando a queda em todo o estado. A taxa do município fica abaixo da média de Minas.</li>'+
  '<li>Os homicídios oscilam muito de um ano para o outro, porque são poucos casos. Na média de 3 anos, a taxa de Ouro Preto está '+comp(h.t,hmg)+' Minas.</li>'+
  (function(){var t0=taxa(D,'mortes_transito','Ouro Preto',2014,1e5,3),m0=taxa(D,'mortes_transito','Minas Gerais',2014,1e5,3);
   var dir=function(a,b){var d=(b-a)/a;return d>0.1?'subiram':(d<-0.1?'caíram':'ficaram estáveis');};
   return '<li>As mortes no trânsito de moradores de Ouro Preto '+dir(t0,tr.t)+' ('+nf(t0,1)+' por 100 mil em 2012–2014 e '+nf(tr.t,1)+' em '+lab(tr.a,3)+'), enquanto em Minas '+dir(m0,trmg)+' ('+nf(m0,1)+' para '+nf(trmg,1)+'). Hoje a taxa do município está '+comp(tr.t,trmg)+' Minas.</li>';})()+

  '<li>A violência doméstica registrada é alta e não caiu: por habitante, Ouro Preto registra mais vítimas que a média de Minas. O dado pede atenção da rede de proteção às mulheres, lembrando que parte da diferença pode vir de mais denúncias.</li>';
});}

var feito={};
function check(){[['v-saude',saude],['v-seguranca',seguranca]].forEach(function(x){var s=document.getElementById(x[0]);if(s&&s.classList.contains('on')&&!feito[x[0]]){feito[x[0]]=1;x[1]();}});}
document.addEventListener('click',function(){setTimeout(check,40);});
window.addEventListener('hashchange',function(){setTimeout(check,60);});
window.addEventListener('load',function(){setTimeout(check,200);});
['v-saude','v-seguranca'].forEach(function(id){var v=document.getElementById(id);if(v&&window.MutationObserver)new MutationObserver(check).observe(v,{attributes:true,attributeFilter:['class']});});
})();
