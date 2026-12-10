/* Tema Diversificação econômica: índice de dependência da mineração (PromoSAT-OP). */
(function(){
function get(u){return fetch(u,{cache:'no-cache'}).then(function(r){return r.ok?r.text():'';}).then(function(t){return t?parseCSV(t):[];});}
function tile(v,l,r){return '<div class="tile"><div class="v">'+v+'</div><div class="l">'+l+'</div><div class="r">'+r+'</div></div>';}
var COR={'Ouro Preto':'--s1','Mariana':'--s3','Itabirito':'--s2','Congonhas':'--critical','Itabira':'--cor-p','Nova Lima':'--neutral','Ouro Branco':'--text-secondary'};
var COMP=[['n_fiscal_cfem_pct','fiscal_cfem_pct','CFEM na receita corrente'],['n_massa_salarial_extrativa_pct','massa_salarial_extrativa_pct','Massa salarial da indústria extrativa'],['n_exportacoes_minerais_pct','exportacoes_minerais_pct','Minérios e metais nas exportações'],['n_hhi_emprego','hhi_emprego','Concentração do emprego (Herfindahl)']];
function init(){Promise.all([get('dados/diversificacao_indice.csv'),get('dados/diversificacao_componentes.csv'),get('dados/vab_setores.csv')]).then(function(R){
 var I=R[0],C=R[1],V=R[2];if(!I.length)return;
 var anos=[];I.forEach(function(r){if(anos.indexOf(+r.ano)<0)anos.push(+r.ano);});anos.sort();
 var muns=[];I.forEach(function(r){if(muns.indexOf(r.municipio)<0)muns.push(r.municipio);});
 var val=function(m,a,k){var r=I.find(function(x){return x.municipio===m&&+x.ano===a;});return r?+r[k||'indice']:null;};
 var ser=muns.map(function(m){return {name:m,color:COR[m]||'--axis',values:anos.map(function(a){return val(m,a);})};});
 lineChart('cDvIdx',{x:anos,series:ser,directLabels:true,zero:true,yfmt:function(v){return nf(v,0);},tfmt:function(v){return nf(v,1);}});
 seriesTable('cDvIdx',anos,ser,function(v){return v==null?'–':nf(v,1);});
 var ua=anos[anos.length-1],pa=anos[0];
 var rk=muns.map(function(m){return {label:m,v:val(m,ua),color:m==='Ouro Preto'?'--s1':'--axis'};}).sort(function(a,b){return b.v-a.v;});
 hbar('cDvRank',{items:rk,fmt:function(d){return nf(d.v,1);},tip:function(d){return '<b>'+d.label+'</b><br>Índice '+ua+': '+nf(d.v,1)+'<br>'+COMP.map(function(c){return c[2]+': '+nf(val(d.label,ua,c[0]),0);}).join('<br>');}});
 TABLES['cDvRank']=function(){return tableHTML(['Município','Índice '+ua].concat(COMP.map(function(c){return c[2]+' (0–100)';})),rk.map(function(d){return [d.label,nf(d.v,1)].concat(COMP.map(function(c){return nf(val(d.label,ua,c[0]),1);}));}));};
 // componentes originais de Ouro Preto
 var op=C.filter(function(r){return r.municipio==='Ouro Preto'&&+r.ano>=2010;});
 var xa=op.map(function(r){return +r.ano;}),cores=['--s1','--s3','--s2','--text-secondary'];
 var sc=COMP.map(function(c,i){return {name:c[2],color:cores[i],values:op.map(function(r){return r[c[1]]===''||(c[1]==='fiscal_cfem_pct'&&+r.ano<2015)?null:+r[c[1]];})};});
 lineChart('cDvComp',{x:xa,series:sc,directLabels:false,zero:true,yfmt:function(v){return nf(v,0);},tfmt:function(v){return nf(v,1);}});
 var lg=document.createElement('div');lg.className='legend';lg.innerHTML=sc.map(function(s){return '<span><i style="background:var('+s.color+')"></i>'+s.name+'</span>';}).join('');var host=document.getElementById('cDvComp');host.parentNode.insertBefore(lg,host);
 seriesTable('cDvComp',xa,sc,function(v){return v==null?'–':nf(v,1);});
 // destaques
 var opU=val('Ouro Preto',ua),opP=val('Ouro Preto',pa),pos=rk.findIndex(function(d){return d.label==='Ouro Preto';})+1;
 var subiram=muns.filter(function(m){return val(m,ua)>val(m,pa)+1;});
 var cU=C.filter(function(r){return r.municipio==='Ouro Preto'&&r.massa_salarial_extrativa_pct!=='';}).slice(-1)[0];
 var fU=C.filter(function(r){return r.municipio==='Ouro Preto'&&r.fiscal_cfem_pct!=='';}).slice(-1)[0];
 var eU=C.filter(function(r){return r.municipio==='Ouro Preto'&&r.exportacoes_minerais_pct!=='';}).slice(-1)[0];
 document.getElementById('dvTiles').innerHTML=
  tile(nf(opU,1),'pontos no índice de dependência da mineração em '+ua+' ('+pos+'º mais dependente entre 7 municípios do Quadrilátero); eram '+nf(opP,1)+' em '+pa,'PromoSAT-OP')+
  tile(nf(+cU.massa_salarial_extrativa_pct,0)+'%','da massa salarial formal vem da indústria extrativa ('+cU.ano+'), embora ela tenha '+nf(+cU.emprego_extrativo_pct,0)+'% dos empregos','IBGE, CEMPRE')+
  tile(nf(+fU.fiscal_cfem_pct,1)+'%','da receita corrente da Prefeitura veio da CFEM em '+fU.ano+', sem contar a parte do ICMS gerada pela mineração','SICONFI')+
  tile(nf(+eU.exportacoes_minerais_pct,1)+'%','das exportações do município em '+eU.ano+' foram de minérios e metais (US$ '+nf(+eU.exportacoes_usd/1e6,0)+' milhões no total)','Comex Stat');
 var viz=rk.filter(function(d){return d.label!=='Ouro Preto'&&Math.abs(d.v-opU)<=7;}).map(function(d){return d.label;});
 var topo=rk[0],base=rk.slice(-2),lista=function(a){return a.length>1?a.slice(0,-1).join(', ')+' e '+a[a.length-1]:a[0];};
 var faixa=viz.length?[Math.min.apply(null,rk.filter(function(d){return viz.indexOf(d.label)>=0||d.label==='Ouro Preto';}).map(function(d){return d.v;})),Math.max.apply(null,rk.filter(function(d){return viz.indexOf(d.label)>=0||d.label==='Ouro Preto';}).map(function(d){return d.v;}))]:null;
 var ler='<li>Em '+ua+', Ouro Preto ficou em '+pos+'º lugar entre os sete municípios, num grupo intermediário'+(viz.length?' com '+lista(viz)+' (todos entre '+nf(faixa[0],0)+' e '+nf(faixa[1],0)+' pontos)':'')+'. Acima desse grupo está '+topo.label+' ('+nf(topo.v,0)+'), o mais dependente; abaixo, '+base[0].label+' e '+base[1].label+' (cerca de '+nf((base[0].v+base[1].v)/2,0)+'), os mais diversificados. As diferenças dentro do grupo intermediário são pequenas e não devem ser lidas como um ranking firme.</li>';
 if(subiram.length===1&&subiram[0]==='Ouro Preto')ler+='<li>Mas Ouro Preto foi o <b>único</b> dos sete em que a dependência aumentou entre '+pa+' e '+ua+' (de '+nf(opP,1)+' para '+nf(opU,1)+'). Nos outros, o índice caiu.</li>';
 else if(subiram.indexOf('Ouro Preto')>=0)ler+='<li>Entre '+pa+' e '+ua+', a dependência de Ouro Preto aumentou (de '+nf(opP,1)+' para '+nf(opU,1)+'), como em '+(subiram.length-1)+' outro(s) município(s).</li>';
 else ler+='<li>Entre '+pa+' e '+ua+', o índice de Ouro Preto passou de '+nf(opP,1)+' para '+nf(opU,1)+'.</li>';
 ler+='<li>A medida mais reveladora é a renda: a mineração paga cerca de '+nf(+cU.massa_salarial_extrativa_pct,0)+'% de todos os salários formais do município, bem mais do que sua fatia dos empregos ('+nf(+cU.emprego_extrativo_pct,0)+'%). Uma retração do setor pesaria mais na economia local do que o número de empregos sugere.</li>';
 ler+='<li>As exportações do município são quase só de minério, e isso não mudou em 15 anos. A diversificação, se acontecer, aparecerá primeiro no emprego e na renda.</li>';
 document.getElementById('dvLer').innerHTML=ler;
 // sinais (eixos do PADE)
 var g=function(a,k){var r=C.find(function(x){return x.municipio==='Ouro Preto'&&+x.ano===a;});return r&&r[k]!==''?+r[k]:null;};
 var vab=V.filter(function(r){return r.municipio==='Ouro Preto';}),vu=vab[vab.length-1],v0=vab.find(function(r){return +r.ano===2010;});
 var sh=function(r){var t=(+r.agropecuaria)+(+r.industria)+(+r.servicos)+(+r.administracao_publica);return +r.agropecuaria/t*100;};
 var lastC=Math.max.apply(null,C.filter(function(r){return r.municipio==='Ouro Preto'&&r.po_total!=='';}).map(function(r){return +r.ano;}));
 var linhas=[
  ['Turismo','Pessoal ocupado em alojamento e alimentação',nf(g(2010,'po_turismo'),0)+' (2010)',nf(g(2021,'po_turismo'),0)+' (2021)',nf(g(2022,'po_turismo'),0)+' (2022)',nf(g(lastC,'po_turismo'),0)+' ('+lastC+')'],
  ['Tecnologia e inovação','Estabelecimentos de informação e comunicação',nf(g(2010,'ul_informacao'),0)+' (2010)',nf(g(2021,'ul_informacao'),0)+' (2021)',nf(g(2022,'ul_informacao'),0)+' (2022)',nf(g(lastC,'ul_informacao'),0)+' ('+lastC+')'],
  ['Empreendedorismo','Estabelecimentos (todas as atividades)',nf(g(2010,'unidades_locais'),0)+' (2010)',nf(g(2021,'unidades_locais'),0)+' (2021)',nf(g(2022,'unidades_locais'),0)+' (2022)',nf(g(lastC,'unidades_locais'),0)+' ('+lastC+')']];
 var t='<table class="data"><thead><tr><th>Eixo do PADE</th><th>Indicador</th><th class="n" colspan="2">Série antiga do IBGE</th><th class="n" colspan="2">Série nova do IBGE</th></tr></thead><tbody>'+linhas.map(function(l){return '<tr><td>'+l[0]+'</td><td>'+l[1]+'</td><td class="n">'+l[2]+'</td><td class="n">'+l[3]+'</td><td class="n">'+l[4]+'</td><td class="n"><b>'+l[5]+'</b></td></tr>';}).join('')+
  (v0&&vu?'<tr><td>Agropecuária</td><td>Participação no valor adicionado (%)</td><td class="n" colspan="2">'+nf(sh(v0),1)+' (2010)</td><td class="n" colspan="2"><b>'+nf(sh(vu),1)+'</b> ('+vu.ano+')</td></tr>':'')+'</tbody></table>'+
  '<p class="sub" style="margin:8px 0 0">O IBGE mudou a série do Cadastro Central de Empresas em 2022, passando a contar mais estabelecimentos. Compare cada série só com ela mesma.</p>';
 document.getElementById('dvSinais').innerHTML=t;
});}
var feito=false;
function check(){var s=document.getElementById('v-diversificacao');if(s&&s.classList.contains('on')&&!feito){feito=true;init();}}
document.addEventListener('click',function(){setTimeout(check,40);});
window.addEventListener('hashchange',function(){setTimeout(check,60);});
window.addEventListener('load',function(){setTimeout(check,200);});
var v=document.getElementById('v-diversificacao');if(v&&window.MutationObserver)new MutationObserver(check).observe(v,{attributes:true,attributeFilter:['class']});
})();
