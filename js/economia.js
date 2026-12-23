/* Temas Finanças da Prefeitura e Economia, trabalho e renda: finanças públicas (SICONFI/DCA) e PIB por setor (IBGE). Atualiza sozinho com os CSVs. */
(function(){
var M=['Ouro Preto','Mariana','Itabirito'],COR={'Ouro Preto':'--s1','Mariana':'--s2','Itabirito':'--s3'};
function num(v){return v===''||v==null?null:+v;}
function get(u){return fetch(u,{cache:'no-cache'}).then(function(r){return r.text();}).then(parseCSV);}
function init(){if(!document.getElementById('v-economia'))return;
 Promise.all([get('dados/financas_publicas.csv'),get('dados/ipca_dezembro.csv'),get('dados/vab_setores.csv')]).then(function(a){
  var F=a[0],IP={},V=a[2];a[1].forEach(function(r){IP[+r.ano]=+r.indice_dezembro;});
  var anos=[...new Set(F.map(function(r){return +r.ano;}))].sort(),ult=anos[anos.length-1],base=IP[ult]||IP[Math.max.apply(null,Object.keys(IP))];
  function row(m,y){return F.find(function(r){return r.municipio===m&&+r.ano===y;});}
  function rcl(r){var rc=num(r.receita_corrente),d=num(r.deducao_fundeb);return rc!=null&&d!=null?rc-d:null;}
  function real(v,y){return v==null||!IP[y]?null:v*base/IP[y];}
  var IND={
   cfem:function(r){return num(r.cfem)/num(r.receita_corrente)*100;},
   auto:function(r){return num(r.impostos_taxas)/num(r.receita_corrente)*100;},
   livre:function(r){var L=rcl(r);if(L==null)return null;var v=(num(r.impostos_taxas)||0)+(num(r.fpm)||0)+(num(r.icms)||0)+(num(r.ipva)||0)+(num(r.cfem)||0)-num(r.deducao_fundeb);return v/num(r.receita_corrente)*100;},
   poup:function(r){var L=rcl(r);return L==null?null:(L-num(r.desp_corrente))/L*100;},
   inv:function(r){return real(num(r.investimentos)/num(r.populacao),+r.ano);},
   pes:function(r){var L=rcl(r);return L==null?null:num(r.pessoal)/L*100;},
   rc:function(r){return real(num(r.receita_corrente)/num(r.populacao),+r.ano);}};
  function serie(f){return M.map(function(m){return {name:m,color:COR[m],values:anos.map(function(y){var r=row(m,y);if(!r)return null;var v=f(r);return v==null||!isFinite(v)?null:Math.round(v*10)/10;})};});}
  var pct=function(v){return nf(v,1)+'%';},rs=function(v){return 'R$ '+nf(v,0);};
  [['cEcoCfem','cfem',pct],['cEcoAuto','auto',pct],['cEcoLivre','livre',pct],['cEcoPoup','poup',pct],['cEcoInv','inv',rs],['cEcoPes','pes',pct],['cEcoRc','rc',rs]].forEach(function(c){
   var s=serie(IND[c[1]]);lineChart(c[0],{x:anos,series:s,directLabels:true,zero:c[1]!=='poup',yfmt:c[2]===pct?function(v){return nf(v,0)+'%';}:function(v){return nf(v,0);},tfmt:c[2]});seriesTable(c[0],anos,s,function(v){return v==null?'–':c[2](v);});});
  // composição OP
  var op=anos.map(function(y){return row('Ouro Preto',y);});
  var comp=[['ISS','iss','--s1'],['ICMS (cota-parte)','icms','--s2'],['CFEM','cfem','--ink'],['FPM','fpm','--s3'],['FUNDEB e SUS','fundeb+sus','--neutral']].map(function(k){
   return {name:k[0],color:k[2],values:op.map(function(r){if(!r)return null;var v=k[1].split('+').reduce(function(a,c){return a+(num(r[c])||0);},0);return Math.round(v/num(r.receita_corrente)*1000)/10;})};});
  comp.forEach(function(s){var v=s.values.filter(function(x){return x!=null;}).pop();s.lab=s.name.replace(' (cota-parte)','')+' '+pct(v);});
  lineChart('cEcoComp',{x:anos,series:comp,directLabels:true,zero:true,yfmt:function(v){return nf(v,0)+'%';},tfmt:pct});seriesTable('cEcoComp',anos,comp,function(v){return v==null?'–':pct(v);});
  // VAB OP
  var vo=V.filter(function(r){return r.municipio==='Ouro Preto';}),va=vo.map(function(r){return +r.ano;});
  var vs=[['Indústria (inclui mineração)','industria','--s1'],['Serviços','servicos','--s3'],['Administração pública','administracao_publica','--s2'],['Agropecuária','agropecuaria','--neutral']].map(function(k){return {name:k[0],color:k[2],values:vo.map(function(r){var t=+r.industria+ +r.servicos+ +r.administracao_publica+ +r.agropecuaria;return Math.round(+r[k[1]]/t*1000)/10;})};});
  if(va.length){lineChart('cEcoVab',{x:va,series:vs,directLabels:true,zero:true,yfmt:function(v){return nf(v,0)+'%';},tfmt:pct});seriesTable('cEcoVab',va,vs,function(v){return v==null?'–':pct(v);});}
  // destaques
  var r0=row('Ouro Preto',ult),r1=row('Ouro Preto',ult-1),T=document.getElementById('finTiles'),TE=document.getElementById('ecoTiles');
  var ind=vs[0].values[vs[0].values.length-1],vaU=va[va.length-1];
  function t(v,l,r){return '<div class="tile"><div class="v">'+v+'</div><div class="l">'+l+'</div><div class="r">'+r+'</div></div>';}
  var cf=function(m){var r=row(m,ult);return r?nf(IND.cfem(r),1)+'%':'–';};
  if(TE)TE.insertAdjacentHTML('afterbegin',t(nf(ind,0)+'%','do valor adicionado (a base do PIB) de Ouro Preto veio da indústria em '+vaU+', sobretudo da mineração. Em '+va[va.length-2]+', foram '+nf(vs[0].values[va.length-2],0)+'%','IBGE, PIB dos Municípios'));
  if(T)T.innerHTML=t(cf('Ouro Preto'),'da receita corrente da Prefeitura veio da CFEM em '+ult+'; em Mariana, '+cf('Mariana')+', e em Itabirito, '+cf('Itabirito'),'SICONFI/DCA')
   +t(nf(IND.poup(r0),1)+'%','da receita corrente líquida sobrou para investir em '+ult+' (poupança corrente); em '+(ult-1)+', '+nf(IND.poup(r1),1)+'%','SICONFI/DCA')
   +t('R$ '+nf(IND.inv(r0),0),'investidos por habitante em '+ult+'; em '+(ult-1)+', R$ '+nf(IND.inv(r1),0)+' (valores de '+ult+')','SICONFI/DCA; IBGE');
 });}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
/* Quantos trabalhadores há em cada setor: postos no município (IBGE, CEMPRE) e moradores ocupados (IBGE, Censo 2022). */
(function(){
var G=[['Mineração','B'],['Comércio e oficinas','G'],['Administração pública','O'],['Construção','F'],['Educação','P'],['Hotéis e restaurantes','I'],['Saúde e assistência','Q'],['Indústria (fábricas)','C'],['Finanças, imóveis e TI','JKL'],['Cultura e outros serviços','RS'],['Apoio a empresas','N'],['Transporte e correio','H'],['Serviços técnicos','M'],['Água, lixo e energia','DE'],['Agropecuária','A'],['Serviço doméstico','T']];
function get(u){return fetch(u,{cache:'no-cache'}).then(function(r){return r.ok?r.text():'';}).then(function(t){return t?parseCSV(t):[];});}
function soma(rs,secs,k){return rs.reduce(function(a,r){return a+(r.secao&&secs.indexOf(r.secao)>=0?+r[k]:0);},0);}
function tot(rs,k){return rs.reduce(function(a,r){return a+ +r[k];},0);}
function mil(v){return nf(v/1000,1)+' mil';}
function init(){if(!document.getElementById('cTrab'))return;
 Promise.all([get('dados/trabalhadores_setores.csv'),get('dados/trabalhadores_censo2022.csv')]).then(function(a){
  var P=a[0],C=a[1];if(!P.length||!C.length)return;
  var anos=[...new Set(P.map(function(r){return +r.ano;}))].sort(),ult=anos[anos.length-1];
  var U=P.filter(function(r){return +r.ano===ult;}),T=tot(U,'pessoal_ocupado'),TC=tot(C,'moradores_ocupados'),TI=tot(C,'informais');
  var pct=function(v,t){return nf(v/t*100,1)+'%';},desc=function(x,y){return y.v-x.v;};
  // 1. postos de trabalho no município
  var it=G.map(function(g){return {label:g[0],s:g[1],v:soma(U,g[1],'pessoal_ocupado'),e:soma(U,g[1],'assalariados')};}).filter(function(d){return d.v>0;}).sort(desc);
  hbar('cTrab',{items:it,fmt:function(d){return nf(d.v,0);},tip:function(d){return '<b>'+d.label+', '+ult+'</b><br>'+nf(d.v,0)+' pessoas ('+pct(d.v,T)+' do total)<br>Empregados: '+nf(d.e,0)+'<br>Sócios e proprietários: '+nf(d.v-d.e,0);}});
  TABLES['cTrab']=function(){return tableHTML(['Setor'].concat(anos,['% em '+ult,'Empregados em '+ult]),it.map(function(d){return [d.label].concat(anos.map(function(y){return nf(soma(P.filter(function(r){return +r.ano===y;}),d.s,'pessoal_ocupado'),0);}),[pct(d.v,T),nf(d.e,0)]);}).concat([['<b>Total</b>'].concat(anos.map(function(y){return nf(tot(P.filter(function(r){return +r.ano===y;}),'pessoal_ocupado'),0);}),['100%',nf(tot(U,'assalariados'),0)])]));};
  // 2. moradores ocupados, com e sem registro
  var item=function(l,v,i){return {label:l,v:v,i:i,parts:[{v:v-i,color:'--s1'},{v:i,color:'--s3'}]};};
  var ic=G.map(function(g){return item(g[0],soma(C,g[1],'moradores_ocupados'),soma(C,g[1],'informais'));}).sort(desc);
  var me=C.filter(function(r){return !r.secao;})[0];if(me)ic.push(item('Setor não identificado',+me.moradores_ocupados,+me.informais));
  hbar('cTrabCenso',{items:ic,fmt:function(d){return nf(d.v,0);},tip:function(d){return '<b>'+d.label+', 2022</b><br>'+nf(d.v,0)+' moradores ('+pct(d.v,TC)+' do total)<br>Formais: '+nf(d.v-d.i,0)+'<br>Informais: '+nf(d.i,0)+' ('+nf(d.i/d.v*100,0)+'% do setor)';}});
  TABLES['cTrabCenso']=function(){return tableHTML(['Setor','Moradores ocupados','% do total','Formais','Informais','Informais (% do setor)'],ic.concat([{label:'<b>Total</b>',v:TC,i:TI}]).map(function(d){return [d.label,nf(d.v,0),pct(d.v,TC),nf(d.v-d.i,0),nf(d.i,0),nf(d.i/d.v*100,0)+'%'];}));};
  // textos
  document.querySelectorAll('.tr-ano').forEach(function(e){e.textContent=ult;});
  var n=function(d){return d.label.toLowerCase()+' ('+nf(d.v,0)+')';},idc=ic.filter(function(d){return d.label!=='Setor não identificado';});
  document.getElementById('trabSint').innerHTML='Em '+ult+', <b>'+mil(T)+' pessoas</b> trabalhavam em empresas e órgãos públicos de Ouro Preto. Os maiores setores eram '+n(it[0])+', '+n(it[1])+', '+n(it[2])+' e '+n(it[3])+'. Quando se contam os moradores, inclusive os informais, a ordem muda: em 2022 eram <b>'+mil(TC)+' trabalhadores</b>, com '+n(idc[0])+', '+n(idc[1])+' e '+n(idc[2])+' à frente. Cerca de '+nf(TI/TC*100,0)+'% deles eram informais.';
 });}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
