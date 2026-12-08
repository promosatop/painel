/* Desigualdade de renda e de cor ou raça (Censo 2022): dados/desigualdade_renda.csv e dados/desigualdade_setores.csv */
(function(){
var A=document.getElementById('desA'),B=document.getElementById('desB');if(!A&&!B)return;
var SM=1212,LOCS=['Ouro Preto','Mariana','Itabirito','Minas Gerais','Brasil'];
var CL={'Sem rendimento':[0,0],'Até 1/4 de salário mínimo':[0,.25],'Mais de 1/4 a 1/2 salário mínimo':[.25,.5],'Mais de 1/2 a 1 salário mínimo':[.5,1],'Mais de 1 a 2 salários mínimos':[1,2],'Mais de 2 a 3 salários mínimos':[2,3],'Mais de 3 a 5 salários mínimos':[3,5],'Mais de 5 a 10 salários mínimos':[5,10],'Mais de 10 a 15 salários mínimos':[10,15],'Mais de 15 a 20 salários mínimos':[15,20],'Mais de 20 salários mínimos':[20,28]};
function n(x){return +String(x).replace(',','.')||0;}
function brl(v,d){return v.toLocaleString('pt-BR',{minimumFractionDigits:d||0,maximumFractionDigits:d||0});}
function pct(v,d){return brl(v*100,d===undefined?1:d)+'%';}
function loc(s){return String(s).replace(/\s*\(MG\)$/,'');}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function get(u){return fetch(u,{cache:'no-cache'}).then(function(r){if(!r.ok)throw 0;return r.text();}).then(parseCSV);}
/* Gini das classes de renda domiciliar per capita (igualdade dentro de cada classe; classe de mais de 20 SM com média de 24 SM) */
function gini(rows){var g=rows.map(function(r){var b=CL[r.classe];return b?{p:n(r.valor),m:(b[0]+b[1])/2*SM}:null;}).filter(Boolean).sort(function(a,b){return a.m-b.m;});
 var P=0,S=0;g.forEach(function(x){P+=x.p;S+=x.p*x.m;});var L=0,G=0;g.forEach(function(x){var p=x.p/P,l=L+x.p*x.m/S;G+=p*(L+l);L=l;});return 1-G;}
function bars(items,fmt,max,hl){max=max||Math.max.apply(null,items.map(function(i){return i.v;}))*1.08;
 return '<div class="ds-bars">'+items.map(function(i){return '<div class="ds-row'+(i.hl?' ds-hl':'')+'"><span class="ds-lb">'+esc(i.l)+'</span><span class="ds-tr"><i style="width:'+(i.v/max*100).toFixed(1)+'%;'+(i.c?'background:'+i.c:'')+'"></i></span><span class="ds-v">'+fmt(i.v)+'</span></div>';}).join('')+'</div>';}
function go(){
 if(typeof parseCSV!=='function')return setTimeout(go,150);
 if(A)get('dados/desigualdade_renda.csv').then(function(R){
  R.forEach(function(r){r.loc=loc(r.local);});
  function q(t,l,o){return R.filter(function(r){if(+r.tabela!==t||r.loc!==l)return false;for(var k in o)if(o[k] instanceof RegExp?!o[k].test(r[k]):r[k]!==o[k])return false;return true;});}
  function v1(t,l,o){var x=q(t,l,o)[0];return x?n(x.valor):NaN;}
  var G={};LOCS.forEach(function(l){G[l]=gini(q(10296,l,{cor_raca:'Total'}));});
  var off={};R.filter(function(r){return +r.tabela===10301;}).forEach(function(r){off[r.loc]=n(r.valor);});
  var op='Ouro Preto';
  function pc(l,c){return v1(10295,l,{cor_raca:c,variavel:/médio/});}
  function mor(l,c){return v1(10295,l,{cor_raca:c,variavel:/^Moradores/});}
  function neg(l,f){var wp=mor(l,'Preta'),wd=mor(l,'Parda');return (f(l,'Preta')*wp+f(l,'Parda')*wd)/(wp+wd);}
  function trab(l,c,s){return v1(10289,l,{cor_raca:c,sexo:s,variavel:/médio/});}
  function baixa(l,c){var rs=q(10296,l,{cor_raca:c}),t=0,b=0;rs.forEach(function(r){if(r.classe==='Total')t=n(r.valor);else if(/^(Sem rendimento|Até 1\/4|Mais de 1\/4 a 1\/2)/.test(r.classe))b+=n(r.valor);});return b/t;}
  var rz=neg(op,pc)/pc(op,'Branca'),mh=trab(op,'Total','Mulheres')/trab(op,'Total','Homens'),mpb=trab(op,'Preta','Mulheres')/trab(op,'Branca','Homens');
  var rkG=LOCS.slice(0,3).sort(function(a,b){return G[b]-G[a];});
  document.getElementById('desLeadA').innerHTML='Em 2022, para cada <b>R$ 100</b> de renda domiciliar por pessoa de um morador branco de Ouro Preto, um morador negro (preto ou pardo) tinha <b>R$ '+brl(rz*100)+'</b>. No trabalho, as mulheres ganhavam R$ '+brl(mh*100)+' para cada R$ 100 dos homens, e uma mulher preta, <b>R$ '+brl(mpb*100)+'</b> para cada R$ 100 de um homem branco. A renda é menos concentrada que a média de Minas Gerais, mas mais que em '+(rkG[0]===op?'Mariana e Itabirito':'Itabirito')+'.';
  var h='<h4 class="ds-h">Concentração da renda: índice de Gini</h4><p class="sub">De 0 (todos com a mesma renda) a 1 (toda a renda com uma pessoa).</p>';
  h+=bars(LOCS.map(function(l){return {l:l,v:G[l],hl:l===op};}),function(v){return brl(v,2);},.6);
  h+='<p class="sub">Estimativa do PromoSAT-OP a partir da distribuição da população por classes de renda domiciliar por pessoa (Censo 2022), porque o IBGE não publica o Gini dos municípios. Conferência: o método dá '+brl(G['Minas Gerais'],3)+' para Minas Gerais e '+brl(G['Brasil'],3)+' para o Brasil; os valores oficiais são '+brl(off['Minas Gerais']||0,3)+' e '+brl(off['Brasil']||0,3)+'.</p>';
  h+='<h4 class="ds-h">Renda domiciliar por pessoa, por cor ou raça (média mensal, 2022)</h4>';
  h+=bars([{l:'Brancos',v:pc(op,'Branca'),c:'#8a8f98'},{l:'Pretos',v:pc(op,'Preta'),c:'#d9622b'},{l:'Pardos',v:pc(op,'Parda'),c:'#e8a33d'}],function(v){return 'R$ '+brl(v);});
  h+='<p class="sub">Vivem com até meio salário mínimo por pessoa: '+pct(baixa(op,'Branca'))+' dos brancos, '+pct(baixa(op,'Preta'))+' dos pretos e '+pct(baixa(op,'Parda'))+' dos pardos.</p>';
  h+='<h4 class="ds-h">Renda média do trabalho, por sexo e cor ou raça (2022)</h4><div class="tablewrap" style="display:block;overflow-x:auto"><table class="data gc-t"><thead><tr><th></th><th>Brancos</th><th>Pretos</th><th>Pardos</th><th>Todos</th></tr></thead><tbody>';
  ['Homens','Mulheres'].forEach(function(s){h+='<tr><td>'+s+'</td>'+['Branca','Preta','Parda','Total'].map(function(c){return '<td>R$ '+brl(trab(op,c,s))+'</td>';}).join('')+'</tr>';});
  h+='</tbody></table></div>';
  h+='<h4 class="ds-h">Comparação com os vizinhos</h4><div class="tablewrap" style="display:block;overflow-x:auto"><table class="data gc-t"><thead><tr><th></th><th>Gini (estimado)</th><th>Renda por pessoa: negros a cada R$ 100 de brancos</th><th>Trabalho: mulheres a cada R$ 100 de homens</th><th>Até ½ salário mínimo por pessoa</th></tr></thead><tbody>';
  LOCS.forEach(function(l){h+='<tr'+(l===op?' class="gc-op"':'')+'><td>'+l+'</td><td>'+brl(G[l],2)+'</td><td>R$ '+brl(neg(l,pc)/pc(l,'Branca')*100)+'</td><td>R$ '+brl(trab(l,'Total','Mulheres')/trab(l,'Total','Homens')*100)+'</td><td>'+pct(baixa(l,'Total'))+'</td></tr>';});
  h+='</tbody></table></div>';
  document.getElementById('desCorpoA').innerHTML=h;
 }).catch(function(){A.style.display='none';});
 if(B)get('dados/desigualdade_setores.csv').then(function(S){
  S=S.filter(function(r){return r.setor;}).map(function(r){return {s:r.setor,d:r.distrito,p:n(r.pessoas),br:n(r.brancos),ng:n(r.negros),pn:n(r.pct_negros),rm:r.renda_mediana_resp===''?NaN:n(r.renda_mediana_resp),alta:n(r.fr_alta),zas:n(r.fr_zas),mina:n(r.fr_mina1k)};});
  function dis(L){var B=0,N=0;L.forEach(function(r){B+=r.br;N+=r.ng;});var d=0;L.forEach(function(r){d+=Math.abs(r.br/B-r.ng/N);});return d/2;}
  var DI=dis(S),DIs=dis(S.filter(function(r){return r.d==='Ouro Preto';}));
  // correlação ponderada simples (sem peso) entre % negros e renda mediana
  var V=S.filter(function(r){return isFinite(r.rm)&&r.p>0;}),mx=0,my=0;V.forEach(function(r){mx+=r.pn;my+=r.rm;});mx/=V.length;my/=V.length;var sxy=0,sxx=0,syy=0;V.forEach(function(r){sxy+=(r.pn-mx)*(r.rm-my);sxx+=(r.pn-mx)*(r.pn-mx);syy+=(r.rm-my)*(r.rm-my);});var cor=sxy/Math.sqrt(sxx*syy);
  // grupos de exposição: moradores estimados pela fração da área do setor
  function grupo(f){var P=0,NG=0,TOT=0,W=[];S.forEach(function(r){var w=f(r);if(!(w>0))return;var pp=r.p*w;P+=pp;NG+=r.ng*w;TOT+=(r.br+r.ng)*w;if(isFinite(r.rm))W.push([r.rm,pp]);});W.sort(function(a,b){return a[0]-b[0];});var h=0,tot=W.reduce(function(s,x){return s+x[1];},0),med=NaN;for(var i=0;i<W.length;i++){h+=W[i][1];if(h>=tot/2){med=W[i][0];break;}}return {p:P,pn:NG/TOT,rm:med};}
  var gs=[['Setores com metade ou mais da área em alta suscetibilidade a deslizamentos (SGB/CPRM)',function(r){return r.alta>=.5;}],['Setores com parte na zona de autossalvamento de barragens',function(r){return r.zas>0;}],['Setores com metade ou mais da área a até 1 km de mineração',function(r){return r.mina>=.5;}],['Demais setores',function(r){return !(r.alta>=.5||r.zas>0||r.mina>=.5);}],['Município inteiro',function(){return true;}]].map(function(x){var g=grupo(function(r){return x[1](r)?1:0;});g.l=x[0];return g;});
  var tot=gs[4];
  document.getElementById('desLeadB').innerHTML='Os setores censitários onde vivem mais pessoas negras são, em geral, os de renda mais baixa (correlação de '+brl(cor,2)+'). O <b>índice de segregação</b> entre brancos e negros é de <b>'+brl(DI*100)+'</b> numa escala de 0 a 100: seria preciso mudar de setor '+brl(DI*100)+'% dos brancos (ou dos negros) para que os dois grupos se distribuíssem igualmente pela cidade. Nas áreas mais suscetíveis a deslizamentos, a população é '+(gs[0].pn>tot.pn?'mais':'menos')+' negra e '+(gs[0].rm<tot.rm?'mais pobre':'menos pobre')+' que a média do município.';
  // dispersão
  var W_=640,H_=300,pl=52,pb=36,pt=10,pr=12,xmn=.3,xmx=1,ymx=Math.min(8000,Math.max.apply(null,V.map(function(r){return r.rm;}))*1.05);
  function X(v){return pl+(v-xmn)/(xmx-xmn)*(W_-pl-pr);}function Y(v){return H_-pb-v/ymx*(H_-pb-pt);}
  var sv='<svg viewBox="0 0 '+W_+' '+H_+'" class="ds-sc" role="img" aria-label="Setores censitários: porcentagem de pessoas negras e renda mediana do responsável">';
  [0,2000,4000,6000,8000].filter(function(v){return v<=ymx;}).forEach(function(v){sv+='<line x1="'+pl+'" x2="'+(W_-pr)+'" y1="'+Y(v)+'" y2="'+Y(v)+'" class="ds-grid"/><text x="'+(pl-6)+'" y="'+(Y(v)+4)+'" text-anchor="end">'+(v?'R$ '+brl(v):'0')+'</text>';});
  [.3,.4,.5,.6,.7,.8,.9,1].forEach(function(v){sv+='<text x="'+X(v)+'" y="'+(H_-pb+16)+'" text-anchor="middle">'+brl(v*100)+'%</text>';});
  sv+='<text x="'+((pl+W_-pr)/2)+'" y="'+(H_-4)+'" text-anchor="middle" class="ds-ax">pessoas pretas e pardas no setor</text>';
  V.forEach(function(r){var rr=Math.max(2.5,Math.min(8,Math.sqrt(r.p)/5));sv+='<circle cx="'+X(Math.max(xmn,r.pn)).toFixed(1)+'" cy="'+Y(Math.min(r.rm,ymx)).toFixed(1)+'" r="'+rr.toFixed(1)+'" class="'+(r.alta>=.5?'ds-risk':'')+'"><title>'+esc(r.d)+' · '+brl(r.p)+' moradores · '+pct(r.pn,0)+' negros · renda mediana do responsável R$ '+brl(r.rm)+(r.alta>=.5?' · metade ou mais da área em alta suscetibilidade a deslizamentos':'')+'</title></circle>';});
  sv+='</svg>';
  var h='<h4 class="ds-h">Cada ponto é um setor censitário</h4><p class="sub">Eixo vertical: renda mediana mensal do responsável pelo domicílio. Tamanho: número de moradores. Em vermelho, setores com metade ou mais da área em alta suscetibilidade a deslizamentos.</p>'+sv;
  h+='<h4 class="ds-h">Quem mora nas áreas mais expostas</h4><div class="tablewrap" style="display:block;overflow-x:auto"><table class="data gc-t"><thead><tr><th>Situação</th><th>Moradores</th><th>Pessoas pretas e pardas</th><th>Renda mediana do responsável</th></tr></thead><tbody>';
  gs.forEach(function(g,i){h+='<tr'+(i===4?' class="gc-med"':'')+'><td>'+g.l+'</td><td>'+brl(g.p)+'</td><td>'+pct(g.pn)+'</td><td>R$ '+brl(g.rm)+'</td></tr>';});
  h+='</tbody></table></div>';
  h+='<p class="sub">Índice de segregação (dissimilaridade) no distrito-sede: '+brl(DIs*100)+'. Cada setor entra inteiro na situação em que se enquadra: é uma aproximação, porque nem todos os moradores de um setor vivem exatamente na área exposta, sobretudo nos setores rurais, que são grandes. As três situações se sobrepõem em parte; quase todos os moradores de setores tocados por zonas de autossalvamento estão em Antônio Pereira. A renda do Censo por setor é só a do responsável pelo domicílio, não a de todos os moradores.</p>';
  document.getElementById('desCorpoB').innerHTML=h;
 }).catch(function(){B.style.display='none';});
}
go();
})();
