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
  var comp=[['ISS','iss','--s1'],['ICMS (cota-parte)','icms','--s2'],['CFEM','cfem','--critical'],['FPM','fpm','--s3'],['FUNDEB e SUS','fundeb+sus','--neutral']].map(function(k){
   return {name:k[0],color:k[2],values:op.map(function(r){if(!r)return null;var v=k[1].split('+').reduce(function(a,c){return a+(num(r[c])||0);},0);return Math.round(v/num(r.receita_corrente)*1000)/10;})};});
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
