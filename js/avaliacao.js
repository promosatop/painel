/* Avaliação integrada: triangulação de lentes. Lente 1: distância às metas dos ODS (IDSC-BR). */
(function(){
function get(u){return fetch(u,{cache:'no-cache'}).then(function(r){return r.ok?r.text():'';}).then(function(t){return t?parseCSV(t):[];});}
function tile(v,l,r){return '<div class="tile"><div class="v">'+v+'</div><div class="l">'+l+'</div><div class="r">'+r+'</div></div>';}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function nivel(v){return v>=80?'muito alto':v>=60?'alto':v>=50?'médio':v>=40?'baixo':'muito baixo';}
var COR={'Ouro Preto':'--s1','Mariana':'--s3','Itabirito':'--s2','Congonhas':'--cor-o','Ouro Branco':'--cor-p','Nova Lima':'--cor-b','Itabira':'--cor-d','Mediana de Minas Gerais':'--neutral','Mediana do Brasil':'--axis'};
var SIT={'meta atingida':['good','Meta atingida'],'desafios permanecem':['warn','Desafios permanecem'],'desafios significativos':['serious','Desafios significativos'],'grandes desafios':['critical','Grandes desafios']};
function idsc(){Promise.all([get('dados/idsc_geral.csv'),get('dados/idsc_ods.csv'),get('dados/idsc_indicadores_ouro_preto.csv')]).then(function(R){
 var G=R[0],O=R[1],I=R[2];var box=document.getElementById('avIdsc');if(!G.length){if(box)box.innerHTML='<p class="sub">Dados ainda não disponíveis.</p>';return;}
 var eds=Array.from(new Set(G.map(function(r){return +r.edicao;}))).sort(),ult=eds[eds.length-1];
 var op=G.filter(function(r){return r.municipio==='Ouro Preto';}),opU=op.find(function(r){return +r.edicao===ult;}),op0=op[0];
 var med=function(n,e){var r=G.find(function(x){return x.municipio===n&&+x.edicao===e;});return r?+r.pontuacao:NaN;};
 var cont={};I.forEach(function(r){if(r.situacao)cont[r.situacao]=(cont[r.situacao]||0)+1;});
 document.getElementById('avTiles').innerHTML=
  tile(nf(+opU.pontuacao,1),'pontos de 100 no IDSC-BR '+ult+': nível '+nivel(+opU.pontuacao)+'. Medianas: Minas Gerais '+nf(med('Mediana de Minas Gerais',ult),1)+', Brasil '+nf(med('Mediana do Brasil',ult),1),'IDSC-BR '+ult)+
  tile(nf(+opU.posicao,0)+'º','lugar entre os '+nf(+opU.total,0)+' municípios brasileiros (era '+nf(+op0.posicao,0)+'º em '+op0.edicao+')','IDSC-BR')+
  tile(nf(cont['meta atingida']||0,0),'dos '+I.length+' indicadores já atingem a meta; '+nf(cont['grandes desafios']||0,0)+' estão em "grandes desafios"','IDSC-BR, Ouro Preto')+
  tile(nf(+opU.pontuacao-(+op0.pontuacao),1),'pontos de ganho desde '+op0.edicao+', quando Ouro Preto tinha '+nf(+op0.pontuacao,1)+' pontos','IDSC-BR');
 var muns=['Ouro Preto','Mediana de Minas Gerais','Mediana do Brasil'];
 var ser=muns.map(function(m){return {name:m,color:COR[m],values:eds.map(function(e){var r=G.find(function(x){return x.municipio===m&&+x.edicao===e;});return r?+r.pontuacao:null;})};});
 lineChart('cAvGeral',{x:eds,series:ser,directLabels:true,yfmt:function(v){return nf(v,0);},tfmt:function(v){return nf(v,1);}});
 var serT=Object.keys(COR).map(function(m){return {name:m,values:eds.map(function(e){var r=G.find(function(x){return x.municipio===m&&+x.edicao===e;});return r?+r.pontuacao:null;})};});
 seriesTable('cAvGeral',eds,serT,function(v){return v==null?'–':nf(v,2);});
 var rk=G.filter(function(r){return +r.edicao===ult&&r.posicao;}).sort(function(a,b){return b.pontuacao-a.pontuacao;});
 hbar('cAvRank',{items:rk.map(function(r){return {label:r.municipio,v:+r.pontuacao,pos:+r.posicao,color:r.municipio==='Ouro Preto'?'--s1':'--neutral'};}),fmt:function(d){return nf(d.v,1);},tip:function(d){return '<b>'+esc(d.label)+'</b><br>'+nf(d.v,2)+' pontos · '+nf(d.pos,0)+'º no Brasil';}});
 TABLES['cAvRank']=function(){return tableHTML(['Município','Pontuação '+ult,'Posição no Brasil'],rk.map(function(r){return [r.municipio,nf(+r.pontuacao,2),nf(+r.posicao,0)+'º'];}));};
 var oe=O.filter(function(r){return r.municipio==='Ouro Preto'&&+r.edicao===ult&&r.ods!=='14';}),om=O.filter(function(r){return r.municipio==='Mediana de Minas Gerais';});
 var mm={};om.forEach(function(r){mm[r.ods]=+r.pontuacao;});
 hbar('cAvOds',{items:oe.map(function(r){var m=mm[r.ods];return {label:'ODS '+r.ods+' · '+r.ods_nome,v:+r.pontuacao,m:m,color:(+r.pontuacao>=m?'--good':'--serious')};}),fmt:function(d){return nf(d.v,0);},tip:function(d){return '<b>'+esc(d.label)+'</b><br>Ouro Preto: '+nf(d.v,1)+'<br>Mediana de Minas Gerais: '+nf(d.m,1);}});
 TABLES['cAvOds']=function(){return tableHTML(['ODS','Ouro Preto','Mediana de MG'],oe.map(function(r){return ['ODS '+r.ods+' · '+r.ods_nome,nf(+r.pontuacao,1),nf(mm[r.ods],1)];}));};
 var acima=oe.filter(function(r){return +r.pontuacao>=mm[r.ods];}).length;
 var nm=function(r){return 'no ODS '+r.ods+' ('+r.ods_nome.toLowerCase()+', '+nf(+r.pontuacao,0)+' pontos)';};
 var lista=function(a){return a.length>1?a.slice(0,-1).join(', ')+' e '+a[a.length-1]:a.join('');};
 var baixos='as dos ODS '+lista(oe.slice().sort(function(a,b){return a.pontuacao-b.pontuacao;}).slice(0,3).map(function(r){return r.ods+' ('+r.ods_nome.toLowerCase()+', '+nf(+r.pontuacao,0)+' pontos)';}));
 var gaps=oe.filter(function(r){return +r.pontuacao<mm[r.ods];}).sort(function(a,b){return (a.pontuacao-mm[a.ods])-(b.pontuacao-mm[b.ods]);}).slice(0,3).map(function(r){return r.ods+' ('+r.ods_nome.toLowerCase()+': '+nf(+r.pontuacao,0)+' contra '+nf(mm[r.ods],0)+')';});gaps='nos ODS '+lista(gaps);
 var ord={'grandes desafios':0,'desafios significativos':1,'desafios permanecem':2,'meta atingida':3,'':4};
 var II=I.slice().sort(function(a,b){return ord[a.situacao]-ord[b.situacao]||(+a.ods)-(+b.ods);});
 document.getElementById('avInd').innerHTML='<table class="data"><thead><tr><th>ODS</th><th>Indicador</th><th class="n">Ouro Preto</th><th class="n">Meta</th><th>Ano</th><th>Situação</th></tr></thead><tbody>'+II.map(function(r){var s=SIT[r.situacao];return '<tr><td>'+esc(r.ods)+'</td><td>'+esc(r.indicador)+'</td><td class="n">'+(r.valor===''?'–':nf(+r.valor,+r.valor>=100?0:1))+'</td><td class="n">'+(r.meta===''?'–':nf(+r.meta,+r.meta>=100?0:1))+'</td><td>'+esc(r.ano)+'</td><td>'+(s?'<span class="pt-sit '+s[0]+'">'+s[1]+'</span>':'sem dado')+'</td></tr>';}).join('')+'</tbody></table>';
 document.getElementById('avLer').innerHTML='<li>Ouro Preto está no nível <b>'+nivel(+opU.pontuacao)+'</b> ('+nf(+opU.pontuacao,1)+' pontos), um pouco acima da mediana de Minas Gerais. Entre os sete municípios mineradores de comparação, está em '+(rk.findIndex(function(r){return r.municipio==='Ouro Preto';})+1)+'º lugar.</li>'+
  '<li>Em '+acima+' dos '+oe.length+' ODS avaliados, Ouro Preto fica na mediana estadual ou acima dela. As notas mais baixas são '+baixos+'. As maiores distâncias abaixo da mediana de Minas Gerais estão '+gaps+'.</li>'+
  '<li>A posição oscila bastante entre edições (de '+nf(+op0.posicao,0)+'º em '+op0.edicao+' para '+nf(+opU.posicao,0)+'º em '+ult+'), em parte porque o índice muda indicadores e metas a cada edição. Por isso, a tendência do próprio painel, em Indicadores, é uma lente complementar.</li>';
});}
var feito=false;
function check(){var s=document.getElementById('v-avaliacao');if(s&&s.classList.contains('on')&&!feito){feito=true;idsc();}}
var v=document.getElementById('v-avaliacao');if(v&&window.MutationObserver)new MutationObserver(check).observe(v,{attributes:true,attributeFilter:['class']});
check();
})();
