/* Avaliação integrada: triangulação de lentes. Também preenche a página Análises (#analises) com os mesmos resultados. */
(function(){
function get(u){return fetch(u,{cache:'no-cache'}).then(function(r){return r.ok?r.text():'';}).then(function(t){return t?parseCSV(t):[];});}
function tile(v,l,r){return '<div class="tile"><div class="v">'+v+'</div><div class="l">'+l+'</div><div class="r">'+r+'</div></div>';}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
// resultado resumido na página Análises
function achado(id,t){var e=document.getElementById(id);if(e)e.innerHTML=t;}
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
 achado('anOds','Atinge a meta em '+nf(cont['meta atingida']||0,0)+' dos '+I.length+' indicadores e tem '+nf(cont['grandes desafios']||0,0)+' em "grandes desafios". Nota geral: '+nf(+opU.pontuacao,1)+' de 100.');
 achado('anViz','Entre os sete municípios mineradores comparados, está em '+(rk.findIndex(function(r){return r.municipio==='Ouro Preto';})+1)+'º lugar no índice das metas dos ODS.');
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

var CAP={};
function capitais(){return Promise.all([get('dados/financas_publicas.csv'),get('dados/ipca_dezembro.csv'),get('dados/uso_solo_ouro_preto.csv'),get('dados/diversificacao_indice.csv'),get('dados/idsc_ods.csv'),get('dados/flora_levantamento_ameacadas.csv'),get('dados/flora_levantamento_endemicas_op.csv')]).then(function(R){
 var F=R[0],P=R[1],U=R[2],D=R[3],O=R[4],FA=R[5],FE=R[6];if(!F.length||!U.length)return;
 var ip={};P.forEach(function(r){ip[r.ano]=+r.indice_dezembro;});var ipU=ip[Math.max.apply(null,Object.keys(ip).map(Number))];
 var real=function(v,a){return ip[a]?v*ipU/ip[a]:v;};
 var muns=Array.from(new Set(F.map(function(r){return r.municipio;})));
 var razao={},acc={};muns.forEach(function(m){var c=0,i=0,a0=null,a1=null;F.filter(function(r){return r.municipio===m&&r.cfem!==''&&r.investimentos!=='';}).forEach(function(r){c+=real(+r.cfem,r.ano);i+=real(+r.investimentos,r.ano);a0=a0||r.ano;a1=r.ano;});razao[m]=c?i/c:NaN;acc[m]={c:c,i:i,a0:a0,a1:a1};});
 var op=F.filter(function(r){return r.municipio==='Ouro Preto';}),anos=op.map(function(r){return +r.ano;});
 var sc=[{name:'CFEM recebida',color:'--s1',values:op.map(function(r){return real(+r.cfem,r.ano)/1e6;})},{name:'Investimento',color:'--s2',values:op.map(function(r){return real(+r.investimentos,r.ano)/1e6;})}];
 lineChart('cCapInv',{x:anos,series:sc,directLabels:true,zero:true,yfmt:function(v){return nf(v,0);},tfmt:function(v){return 'R$ '+nf(v,1)+' mi';}});
 seriesTable('cCapInv',anos,sc,function(v){return 'R$ '+nf(v,1)+' mi';});
 var rz=muns.map(function(m){return {label:m,v:razao[m]*100,color:m==='Ouro Preto'?'--s1':'--neutral'};}).sort(function(a,b){return b.v-a.v;});
 hbar('cCapRazao',{items:rz,fmt:function(d){return nf(d.v,0)+'%';},tip:function(d){var a=acc[d.label];return '<b>'+esc(d.label)+'</b><br>'+nf(d.v,0)+'% · CFEM R$ '+nf(a.c/1e6,0)+' mi, investimento R$ '+nf(a.i/1e6,0)+' mi ('+a.a0+'–'+a.a1+')';}});
 TABLES['cCapRazao']=function(){return tableHTML(['Município','CFEM acumulada (R$ mi de 2025)','Investimento acumulado (R$ mi de 2025)','Razão'],muns.map(function(m){var a=acc[m];return [m,nf(a.c/1e6,0),nf(a.i/1e6,0),nf(razao[m]*100,0)+'%'];}));};
 var ua=U.map(function(r){return +r.ano;}),nat=U.map(function(r){return +r.vegetacao_nativa_ha;}),mi=U.map(function(r){return +r.mineracao_ha;});
 var sn=[{name:'Vegetação nativa',color:'--good',values:nat.map(function(v){return v-nat[0];})},{name:'Mineração',color:'--critical',values:mi.map(function(v){return v-mi[0];})}];
 lineChart('cCapNat',{x:ua,series:sn,directLabels:true,zero:false,yfmt:function(v){return (v>0?'+':'')+nf(v,0);},tfmt:function(v){return (v>0?'+':'')+nf(v,0)+' ha';}});
 seriesTable('cCapNat',ua,[{name:'Vegetação nativa (ha)',values:nat},{name:'Mineração (ha)',values:mi}],function(v){return nf(v,0);});
 var n0=nat[0],nU=nat[nat.length-1],y0=ua[0],yU=ua[ua.length-1],i15=ua.indexOf(2015),n15=i15>=0?nat[i15]:NaN,yM=2022,mU=mi[ua.indexOf(yM)],yI=1986,mI=mi[ua.indexOf(yI)]; // mineração de 1986 a 2022: 1985 parece subestimado e o aumento de 2023 a 2025 não está confirmado
 var dop=D.filter(function(r){return r.municipio==='Ouro Preto';}),seen={};dop=dop.filter(function(r){if(seen[r.ano])return false;seen[r.ano]=1;return true;});
 var d0=dop[0],dU=dop[dop.length-1];
 var e4=O.filter(function(r){return r.municipio==='Ouro Preto'&&r.ods==='4';}),e40=e4[0],e4U=e4[e4.length-1],m4=O.find(function(r){return r.municipio==='Mediana de Minas Gerais'&&r.ods==='4';});
 var rOP=razao['Ouro Preto']*100,aO=acc['Ouro Preto'];
 CAP={reinv:rOP,reinvTxt:nf(rOP,0)+'% da CFEM voltou como investimento',div:+dU.indice>+d0.indice?-1:1,divTxt:'dependência de '+nf(+d0.indice,1)+' para '+nf(+dU.indice,1),hum:+e4U.pontuacao>+e40.pontuacao?1:-1,humTxt:'ODS 4 de '+nf(+e40.pontuacao,0)+' para '+nf(+e4U.pontuacao,0),nat:nU<n15?-1:1,natTxt:nf(n15-nU,0)+' ha de vegetação nativa perdidos desde 2015'};
 achado('anCap','O investimento da Prefeitura equivale a '+nf(rOP,0)+'% da CFEM recebida de '+aO.a0+' a '+aO.a1+'. A dependência da mineração '+(+dU.indice>+d0.indice?'aumentou':'diminuiu')+' e a vegetação nativa '+(nU<n15?'encolheu':'não encolheu')+'.');
 document.getElementById('capTiles').innerHTML=
  tile(nf(rOP,0)+'%','da CFEM recebida de '+aO.a0+' a '+aO.a1+' voltou como investimento da Prefeitura, em valores corrigidos','SICONFI; cálculo PromoSAT-OP')+
  tile(nf(n0-nU,0)+' ha','de vegetação nativa perdidos de '+y0+' a '+yU+' ('+nf((n0-nU)/n0*100,1)+'%); '+nf(n15-nU,0)+' ha só desde 2015','MapBiomas')+
  tile('+'+nf((mU/mI-1)*100,0)+'%','de área de mineração em '+yM+', em relação a '+yI+' ('+nf(mI,0)+' para '+nf(mU,0)+' ha)','MapBiomas')+
  tile(nf(+dU.indice,1),'pontos no índice de dependência da mineração em '+dU.ano+'; eram '+nf(+d0.indice,1)+' em '+d0.ano,'PromoSAT-OP');
 var pill=function(c,t){return '<span class="pt-sit '+c+'">'+t+'</span>';};
 var rows=[
  ['Capital produzido e financeiro','A renda mineral está virando investimento?','De '+aO.a0+' a '+aO.a1+', o investimento acumulado equivale a '+nf(rOP,0)+'% da CFEM recebida. '+muns.filter(function(m){return m!=='Ouro Preto';}).map(function(m){return m+': '+nf(razao[m]*100,0)+'%';}).join('; ')+'. O investimento cresceu muito a partir de 2022.',rOP>=100?pill('good','Atende'):rOP>=70?pill('warn','Perto do limite'):pill('serious','Não atende')],
  ['Capital econômico (diversificação)','A economia está ficando menos dependente da mineração?','O índice de dependência foi de '+nf(+d0.indice,1)+' ('+d0.ano+') para '+nf(+dU.indice,1)+' ('+dU.ano+'). Ouro Preto foi o único dos sete municípios comparados em que ele subiu.',+dU.indice>+d0.indice?pill('serious','Piorando'):pill('good','Melhorando')],
  ['Capital humano','A educação está melhorando?','A nota do ODS 4 (educação) no IDSC-BR foi de '+nf(+e40.pontuacao,1)+' ('+e40.edicao+') para '+nf(+e4U.pontuacao,1)+' ('+e4U.edicao+'), perto da mediana de Minas Gerais ('+nf(+m4.pontuacao,1)+').',+e4U.pontuacao>+e40.pontuacao?pill('good','Melhorando'):pill('serious','Piorando')],
  ['Capital natural crítico','Os ambientes e as espécies que não podem ser substituídos estão sendo mantidos?','A vegetação nativa segue diminuindo ('+nf(n15-nU,0)+' ha a menos desde 2015) e a mineração ocupava '+nf(mU,0)+' ha em '+yM+'. O município tem '+(FA.length||'–')+' plantas ameaçadas pela lista nacional de 2026 e '+(FE.length||'–')+' que só existem aqui.',nU<n15?pill('critical','Em perda'):pill('good','Estável')]];
 document.getElementById('capVer').innerHTML='<table class="data"><thead><tr><th>Capital</th><th>Pergunta</th><th>O que os dados mostram</th><th>Leitura</th></tr></thead><tbody>'+rows.map(function(r){return '<tr><td><b>'+r[0]+'</b></td><td>'+r[1]+'</td><td>'+r[2]+'</td><td>'+r[3]+'</td></tr>';}).join('')+'</tbody></table>'+
  '<p class="sub" style="margin:10px 0 0"><b>Síntese:</b> pela sustentabilidade fraca, Ouro Preto está '+(rOP>=100?'reinvestindo a renda mineral':'perto de repor em investimento o que recebe pela mineração')+', melhor que Mariana e Itabirito, mas a economia não está se diversificando. Pela sustentabilidade forte, o território não atende: o capital natural crítico continua diminuindo, e nenhum investimento financeiro compensa a perda de campos rupestres, cangas e espécies endêmicas.</p>';
});}

var TEMAS=[
 {t:'Água e saneamento',dn:['Água','Esgotamento','Esgoto nos rios','Rios (IQA)','Perdas de água','Contaminação tóxica'],ods:['6'],ind:['15','16','17','37'],cap:null,go:'saneamento'},
 {t:'Vegetação e capital natural',dn:['Desmatamento','Campos rupestres','Queimadas'],ods:['15'],ind:['1','2','29','3','4','30','5','6'],cap:'nat',go:'vegetacao'},
 {t:'Mineração e passivos',dn:['Mineração'],ods:[],ind:['7','32','8','33','34'],cap:'nat',go:'mineracao'},
 {t:'Economia e diversificação',dn:['Trabalho'],ods:['8'],ind:['19','38','22'],cap:'div',go:'diversificacao'},
 {t:'Finanças públicas e investimento',ods:['17'],ind:['23','24','25'],cap:'reinv',go:'financas'},
 {t:'Educação',dn:['Educação'],ods:['4'],ind:[],cap:'hum',go:'qualidade'},
 {t:'Saúde',dn:['Saúde','Alimentação'],ods:['3'],ind:['21'],cap:null,go:'saude'},
 {t:'Pobreza e desigualdade',dn:['Renda','Igualdade de gênero','Equidade racial'],ods:['1','10'],ind:['20'],cap:null,go:'desigualdade'},
 {t:'Cidade, moradia e riscos',dn:['Moradia segura','Solo urbano','Energia'],ods:['11'],ind:['10','11','35','12','13','36'],cap:null,go:'urbanizacao'},
 {t:'Resíduos e consumo',dn:['Resíduos'],ods:['12'],ind:[],cap:null,go:null},
 {t:'Clima e emissões',dn:['Clima'],ods:['13'],ind:[],cap:null,go:'energia'},
 {t:'Patrimônio cultural',ods:[],ind:['26'],cap:null,go:'patrimonio'}];
var VCLS={1:['good','Bom'],0:['warn','Atenção'],'-1':['critical','Ruim']};
function vcell(v,txt){if(v===null||v===undefined)return '<td class="mx-n">–</td>';var c=VCLS[v];return '<td><span class="pt-sit '+c[0]+'">'+c[1]+'</span><small>'+txt+'</small></td>';}
// quadro da página Análises: os temas em três grupos, com o resultado de cada lente
var LN=['Metas dos ODS','Indicadores e tendências','Riqueza mineral','Municípios parecidos','Pisos e tetos'],SIM={1:'+',0:'~','-1':'−'};
function resumo(rows){var G=[['Concordam que há problema',function(r){return r.conv[2]==='Prioridade';}],['Divergem ou concordam em parte',function(r){return r.vv.length>1&&r.conv[2]!=='Prioridade'&&r.conv[2]!=='Ponto forte';}],['Concordam que vai bem',function(r){return r.conv[2]==='Ponto forte';}]],so=rows.filter(function(r){return r.vv.length<2;});
 achado('anMx','<div class="an-3">'+G.map(function(g){var l=rows.filter(g[1]);return '<div><h4>'+g[0]+'</h4>'+(l.length?l.map(function(r){
   var n=r.T.go?'<button type="button" class="linkbtn lk" data-goto="'+r.T.go+'">'+r.T.t+'</button>':'<span>'+r.T.t+'</span>';
   return '<div class="an-t">'+n+'<span class="an-d" role="img" aria-label="'+r.L.map(function(x,k){return LN[k]+': '+(x?VCLS[x[0]][1].toLowerCase():'sem dado');}).join('; ')+'">'+r.L.map(function(x,k){return '<i class="'+(x?VCLS[x[0]][0]:'nd')+'" title="'+LN[k]+': '+(x?VCLS[x[0]][1]:'sem dado')+'">'+(x?SIM[x[0]]:'')+'</i>';}).join('')+'</span></div>';}).join(''):'<p class="sub">Nenhum tema.</p>')+'</div>';}).join('')+'</div>'+
  '<p class="an-k"><span><i class="critical">−</i>Ruim</span><span><i class="warn">~</i>Atenção</span><span><i class="good">+</i>Bom</span><span><i class="nd"></i>Sem dado</span></p>'+
  '<p class="sub">Cada quadrado é uma lente, sempre nesta ordem: '+LN.join(', ').toLowerCase().replace('ods','ODS').replace(/, ([^,]*)$/,' e $1')+'.'+(so.length?' Avaliado por uma lente só, sem comparação possível: '+so.map(function(r){return r.T.t.toLowerCase();}).join(', ')+'.':'')+'</p>');}
function matriz(capP,dnP){Promise.all([get('dados/idsc_ods.csv'),get('dados/indicadores.csv'),capP,dnP]).then(function(R){
 var O=R[0],IND=R[1];var box=document.getElementById('mxBox');if(!box||!O.length)return;
 var ed=Math.max.apply(null,O.map(function(r){return +r.edicao;}));
 var sc=function(m,o){var r=O.find(function(x){return x.municipio===m&&x.ods===o&&+x.edicao===ed;});return r?+r.pontuacao:NaN;};
 var peers=['Ouro Preto','Mariana','Itabirito','Congonhas','Ouro Branco','Nova Lima','Itabira'];
 var SITV={distante:-1,proximo:0,na_referencia:1},TENV={piorando:-1,estavel:0,melhorando:1};
 var rows=TEMAS.map(function(T){var L=[];
  // lente 1
  if(T.ods.length){var d=T.ods.map(function(o){return sc('Ouro Preto',o)-sc('Mediana de Minas Gerais',o);}),dm=d.reduce(function(a,b){return a+b;},0)/d.length;
   L.push([dm>=5?1:dm<=-5?-1:0,T.ods.map(function(o){return 'ODS '+o+': '+nf(sc('Ouro Preto',o),0)+' (MG '+nf(sc('Mediana de Minas Gerais',o),0)+')';}).join('; ')]);}else L.push(null);
  // lente 2
  var vs=[],n=0,pi=0,di=0;T.ind.forEach(function(id){var r=IND.find(function(x){return x.id===id;});if(!r||r.situacao==='sem_dados')return;n++;if(SITV[r.situacao]!==undefined){vs.push(SITV[r.situacao]);if(r.situacao==='distante')di++;}if(TENV[r.tendencia]!==undefined){vs.push(TENV[r.tendencia]);if(r.tendencia==='piorando')pi++;}});
  if(vs.length){var m=vs.reduce(function(a,b){return a+b;},0)/vs.length;L.push([m>0.33?1:m<-0.33?-1:0,n+(n===1?' indicador: ':' indicadores: ')+di+(di===1?' distante':' distantes')+' da referência, '+pi+' piorando']);}else L.push(null);
  // lente 3
  if(T.cap&&CAP[T.cap]!==undefined){var v=T.cap==='reinv'?(CAP.reinv>=100?1:CAP.reinv>=70?0:-1):CAP[T.cap];L.push([v,CAP[T.cap+'Txt']]);}else L.push(null);
  // lente 4: posição entre os sete municípios mineradores
  if(T.ods.length){var pos=T.ods.map(function(o){var arr=peers.map(function(m){return sc(m,o);}).filter(isFinite).sort(function(a,b){return b-a;});return arr.indexOf(sc('Ouro Preto',o))+1;}),pm=pos.reduce(function(a,b){return a+b;},0)/pos.length;
   L.push([pm<=2?1:pm>=6?-1:0,T.ods.map(function(o,k){return 'ODS '+o+': '+pos[k]+'º de 7';}).join('; ')]);}else L.push(null);
  // lente 5: donut
  var dd=(T.dn||[]).map(function(n){return DNS[n];}).filter(Boolean);
  if(dd.length){var md=dd.reduce(function(a,b){return a+b.v;},0)/dd.length;L.push([md>0.33?1:md<-0.33?-1:0,dd.map(function(x){return x.t;}).join('; ')]);}else L.push(null);
  var vv=L.filter(Boolean).map(function(x){return x[0];}),has=function(x){return vv.indexOf(x)>=0;};
  var conv;if(vv.length<2)conv=['neutral','Uma lente só','Pouca evidência para concluir'];
  else if(has(1)&&has(-1)){var nb=vv.filter(function(x){return x===1;}).length,nr=vv.filter(function(x){return x===-1;}).length;conv=['serious','Divergem',nr>=nb+2?'Maioria aponta problema; pergunta para o debate':nb>=nr+2?'Maioria aponta avanço; pergunta para o debate':'Pergunta para o debate público'];}
  else if(vv.every(function(x){return x===vv[0];}))conv=[VCLS[vv[0]][0],vv.length>=3?'Convergem (robusto)':'Convergem',vv[0]===-1?'Prioridade':vv[0]===1?'Ponto forte':'Acompanhar'];
  else conv=['warn','Convergem em parte',has(-1)?'Tendência negativa':'Tendência positiva'];
  return {T:T,L:L,conv:conv,vv:vv};});
 var h='<table class="data mx"><thead><tr><th>Tema</th><th>1 · Metas dos ODS<br><span class="sub">IDSC-BR, Ouro Preto e mediana de MG</span></th><th>2 · Indicadores e tendências<br><span class="sub">referência e Mann-Kendall</span></th><th>3 · Capitais<br><span class="sub">riqueza mineral</span></th><th>4 · Municípios parecidos<br><span class="sub">posição entre os 7</span></th><th>5 · Donut<br><span class="sub">pisos e tetos</span></th><th>Convergência</th></tr></thead><tbody>'+
  rows.map(function(r){return '<tr><td><b>'+(r.T.go?'<button class="linkbtn lk" data-goto="'+r.T.go+'">'+r.T.t+'</button>':r.T.t)+'</b></td>'+r.L.map(function(x){return x?vcell(x[0],x[1]):'<td class="mx-n">–</td>';}).join('')+'<td><span class="pt-sit '+r.conv[0]+'">'+r.conv[1]+'</span><small>'+r.conv[2]+'</small></td></tr>';}).join('')+'</tbody></table>';
 box.innerHTML=h;resumo(rows);
 var pri=rows.filter(function(r){return r.conv[2]==='Prioridade';}).map(function(r){return r.T.t.toLowerCase();}),mai=rows.filter(function(r){return /Maioria aponta problema/.test(r.conv[2]);}).map(function(r){return r.T.t.toLowerCase();}),div=rows.filter(function(r){return r.conv[1]==='Divergem';}).map(function(r){return r.T.t.toLowerCase();}),forte=rows.filter(function(r){return r.conv[2]==='Ponto forte';}).map(function(r){return r.T.t.toLowerCase();});
 var lista=function(a){return a.length>1?a.slice(0,-1).join(', ')+' e '+a[a.length-1]:(a[0]||'nenhum');};
 document.getElementById('mxSint').innerHTML='<li><b>Onde as lentes concordam que há problema:</b> '+lista(pri)+'. São conclusões que não dependem da metodologia escolhida.</li>'+
  '<li><b>Onde as lentes divergem:</b> '+lista(div)+'.'+(mai.length?' Em '+lista(mai)+', a maioria das lentes aponta problema e só uma aponta avanço.':'')+' Uma lente mostra avanço e outra mostra problema, quase sempre porque uma olha a posição de Ouro Preto em relação a outros municípios e a outra olha a evolução ou as perdas no próprio território. Essas são as perguntas que a avaliação técnica não resolve sozinha e que devem ir para o debate público: o que pesa mais?</li>'+
  '<li><b>Pontos fortes confirmados por mais de uma lente:</b> '+lista(forte)+'.</li>';
});}

var DNS={};
function donut(){return Promise.all([get('dados/idsc_indicadores_ouro_preto.csv'),get('dados/indicadores.csv'),get('dados/emissoes_seeg.csv'),get('dados/financas_publicas.csv'),get('dados/saneamento.csv')]).then(function(R){
 var I=R[0],P=R[1],E=R[2],F=R[3],W=R[4];var box=document.getElementById('dnBox');if(!box||!I.length||!P.length)return;
 var iv=function(c){var r=I.find(function(x){return x.codigo===c;});return r&&r.valor!==''?{v:+r.valor,ano:r.ano}:null;};
 var pv=function(id){return P.find(function(x){return x.id===id;})||{};};
 var pop=F.filter(function(r){return r.municipio==='Ouro Preto';}).pop();pop=pop?+pop.populacao:77914;
 var pc=function(v){return nf(v,(v<10||(v>=99&&v<100))?1:0)+'%';};
 // saneamento: ano mais recente do SINISA (o IDSC usa edições anteriores)
 var sv=function(ini){var r=W.filter(function(x){return x.indicador.indexOf(ini)===0&&x['Ouro Preto']!=='';}).sort(function(a,b){return b.ano-a.ano;})[0];return r?{v:+r['Ouro Preto'],ano:r.ano}:null;};
 var SOC=[], ECO=[];
 var soc=function(n,cod,fn,piso,fmt){var x=typeof cod==='string'?iv(cod):cod;if(!x)return;SOC.push({n:n,s:Math.max(0,fn(x.v)),txt:fmt(x.v)+' ('+x.ano+')',ref:piso});};
 var p21=pv('21');SOC.push({n:'Saúde',s:p21.situacao==='na_referencia'?0:0.1,txt:'Mortalidade infantil: '+(p21.situacao_atual||''),ref:p21.referencia||''});
 soc('Alimentação','SDG2_3_DSNT_INF',function(v){return v/100;},'Nenhuma criança desnutrida',function(v){return 'Desnutrição infantil: '+pc(v);});
 soc('Água',sv('População total com rede de água'),function(v){return 1-v/100;},'Toda a população com água (Lei nº 14.026/2020: 99% até 2033)',function(v){return 'População com abastecimento de água: '+pc(v);});
 soc('Esgotamento',sv('População total com rede coletora de esgoto'),function(v){return 1-v/100;},'Toda a população com esgoto coletado (90% até 2033)',function(v){return 'População com coleta de esgoto: '+pc(v);});
 soc('Educação','SDG4_17_JV_EM',function(v){return 1-v/100;},'Todos os jovens com ensino médio (PNE)',function(v){return 'Jovens de 18 e 19 anos com ensino médio completo: '+pc(v);});
 soc('Renda','SDG1_4_PBF',function(v){return v/100;},'Ninguém abaixo da linha de pobreza (ODS 1)',function(v){return 'Pessoas no Cadastro Único abaixo da linha de pobreza, mesmo com o Bolsa Família: '+pc(v);});
 soc('Trabalho','SDG8_3_T_DSC',function(v){return v/100;},'Pleno emprego (ODS 8)',function(v){return 'Desemprego: '+pc(v);});
 var p12=pv('12');nR=+((p12.situacao_atual||'').match(/^[\d.]+/)||['2.362'])[0].replace(/\./g,'');SOC.push({n:'Moradia segura',s:nR/pop,txt:nf(nR,0)+' pessoas em risco alto ou muito alto ('+nf(nR/pop*100,1)+'% da população)',ref:p12.referencia||''});
 soc('Energia','SDG7_2_ENRG',function(v){return 1-v/100;},'Todos os domicílios com energia elétrica',function(v){return 'Domicílios com energia elétrica: '+pc(v);});
 soc('Igualdade de gênero','SDG5_4_P_VRDR',function(v){return 1-v/50;},'Paridade: metade da Câmara formada por mulheres',function(v){return 'Vereadoras na Câmara Municipal: '+pc(v);});
 soc('Equidade racial','SDG10_6_RND_NGR',function(v){return 1-v;},'Mesma renda média entre pessoas negras e brancas',function(v){return 'Renda média de pessoas negras como fração da de pessoas brancas: '+nf(v,2);});
 // tetos
 var tot={};E.forEach(function(r){tot[r.ano]=(tot[r.ano]||0)+(+r.t_co2e);});var anos=Object.keys(tot).map(Number).sort(),aU=anos[anos.length-1],teto=tot[2005]*0.52;
 if(tot[2005])ECO.push({n:'Clima',o:tot[aU]/teto-1,txt:'Emissões brutas de '+nf(tot[aU]/1000,0)+' mil t CO₂e em '+aU,ref:'Primeira NDC do Brasil: 48% abaixo de 2005 em 2025 ('+nf(teto/1000,0)+' mil t no município)'});
 var LV={distante:1,proximo:0.25,na_referencia:0};
 var eco=function(n,id,o){var r=pv(id);if(!r.id)return;ECO.push({n:n,o:o!==undefined?o:(LV[r.situacao]||0),txt:r.situacao_atual,ref:r.referencia});};
 eco('Desmatamento','1');eco('Campos rupestres','29');eco('Mineração','32');eco('Solo urbano','10');eco('Rios (IQA)','16');
 var e15=pv('15'),tr=sv('Esgoto tratado sobre o esgoto coletado');if(tr)ECO.push({n:'Esgoto nos rios',o:(100-tr.v)/10-1,txt:e15.situacao_atual,ref:e15.referencia});
 var e17=pv('17'),pe=sv('Perdas totais na distribuição');if(pe)ECO.push({n:'Perdas de água',o:pe.v/25-1,txt:e17.situacao_atual,ref:e17.referencia});
 var rr=iv('SDG12_3_RSUREC');if(rr)ECO.push({n:'Resíduos',o:(100-rr.v)/40-1,txt:'Só '+pc(rr.v)+' do lixo coletado seletivamente é recuperado ('+rr.ano+')',ref:'Recuperar 60% dos resíduos (meta do IDSC-BR), ou seja, no máximo 40% sem recuperação'});
 eco('Contaminação tóxica','37');eco('Queimadas','2');
 SOC.forEach(function(e){DNS[e.n]={v:e.s<0.02?1:e.s<0.15?0:-1,t:e.n+' '+(e.s<0.02?'acima do piso':'abaixo do piso')};});
 ECO.forEach(function(e){DNS[e.n]={v:e.o<=0?1:e.o<0.5?0:-1,t:e.n+' '+(e.o<=0?'dentro do teto':'acima do teto')};});
 // desenho
 var cx=330,cy=330,R1=150,R2=205,SMAX=90,OMAX=95,PI=Math.PI;
 var pt=function(r,a){return [cx+r*Math.cos(a),cy+r*Math.sin(a)];};
 var wedge=function(r0,r1,a0,a1){var p0=pt(r1,a0),p1=pt(r1,a1),p2=pt(r0,a1),p3=pt(r0,a0),lg=(a1-a0)>PI?1:0;return 'M'+p0+'A'+r1+','+r1+' 0 '+lg+' 1 '+p1+'L'+p2+'A'+r0+','+r0+' 0 '+lg+' 0 '+p3+'Z';};
 var h='<svg viewBox="0 0 660 660" class="dn" role="img" aria-label="Donut de Ouro Preto: pisos sociais e tetos ecológicos">';
 h+='<path class="dn-ok" d="'+wedge(R1,R2,-PI/2,1.5*PI-0.0001)+'"/>';
 var gap=0.012;
 ECO.forEach(function(e,k){var a0=-PI/2+k*2*PI/ECO.length+gap,a1=-PI/2+(k+1)*2*PI/ECO.length-gap,len=Math.min(1,Math.max(0,e.o))*OMAX,am=(a0+a1)/2;
  h+='<path class="dn-eb" d="'+wedge(R2+4,R2+OMAX+4,a0,a1)+'"/>';if(len>0)h+='<path class="dn-eo" d="'+wedge(R2+4,R2+4+len,a0,a1)+'"><title>'+esc(e.n)+'</title></path>';
  var lp=pt(R2+OMAX+22,am);h+='<text class="dn-n" x="'+lp[0]+'" y="'+lp[1]+'">'+(k+1)+'</text>';});
 SOC.forEach(function(e,k){var a0=-PI/2+k*2*PI/SOC.length+gap,a1=-PI/2+(k+1)*2*PI/SOC.length-gap,len=Math.min(1,e.s/0.5)*SMAX,am=(a0+a1)/2;
  h+='<path class="dn-sb" d="'+wedge(R1-4-SMAX,R1-4,a0,a1)+'"/>';if(len>0.5)h+='<path class="dn-so" d="'+wedge(R1-4-len,R1-4,a0,a1)+'"><title>'+esc(e.n)+'</title></path>';
  var lp=pt(R1-SMAX-20,am);h+='<text class="dn-n dn-ns" x="'+lp[0]+'" y="'+lp[1]+'">'+String.fromCharCode(65+k)+'</text>';});
 h+='</svg>';
 box.innerHTML=h;
 var ins=SOC.filter(function(e){return e.s>=0.02;}).length,ult=ECO.filter(function(e){return e.o>0;}).length;
 var row=function(id,e,_v,cls){return '<tr><td><b>'+id+'</b></td><td>'+esc(e.n)+'</td><td>'+esc(e.txt)+'</td><td class="sub">'+esc(e.ref)+'</td><td>'+cls+'</td></tr>';};
 var sit=function(x,lim){return x<=0?'<span class="pt-sit good">dentro</span>':x<lim?'<span class="pt-sit warn">perto</span>':'<span class="pt-sit critical">longe</span>';};
 document.getElementById('dnTab').innerHTML='<h4 style="margin:0 0 6px">Tetos ecológicos (fora do anel)</h4><table class="data"><thead><tr><th></th><th>Dimensão</th><th>Ouro Preto</th><th>Teto usado</th><th>Situação</th></tr></thead><tbody>'+ECO.map(function(e,k){return row(k+1,e,'',e.o<=0?'<span class="pt-sit good">dentro do teto</span>':e.o<0.5?'<span class="pt-sit warn">ultrapassa pouco</span>':'<span class="pt-sit critical">ultrapassa</span>');}).join('')+'</tbody></table>'+
  '<h4 style="margin:14px 0 6px">Pisos sociais (dentro do anel)</h4><table class="data"><thead><tr><th></th><th>Dimensão</th><th>Ouro Preto</th><th>Piso usado</th><th>Situação</th></tr></thead><tbody>'+SOC.map(function(e,k){return row(String.fromCharCode(65+k),e,'',e.s<0.02?'<span class="pt-sit good">acima do piso</span>':e.s<0.15?'<span class="pt-sit warn">um pouco abaixo</span>':'<span class="pt-sit critical">abaixo do piso</span>');}).join('')+'</tbody></table>';
 achado('anDn',ult+' dos '+ECO.length+' tetos ecológicos estão ultrapassados, e '+ins+' dos '+SOC.length+' pisos sociais ainda não alcançam toda a população.');
 document.getElementById('dnLer').innerHTML='<li><b>'+ult+' dos '+ECO.length+' tetos ecológicos</b> estão ultrapassados, quase todos ligados à conversão de vegetação nativa, à mineração, ao esgoto e às emissões. Os únicos dentro do teto são '+ECO.filter(function(e){return e.o<=0;}).map(function(e){return e.n.toLowerCase();}).join(' e ')+'.</li>'+
  '<li><b>'+ins+' dos '+SOC.length+' pisos sociais</b> ainda não são alcançados por toda a população. Os maiores déficits estão em '+SOC.slice().sort(function(a,b){return b.s-a.s;}).slice(0,3).map(function(e){return e.n.toLowerCase();}).join(', ').replace(/, ([^,]*)$/,' e $1')+'.</li>'+
  '<li>O território, portanto, está fora do espaço seguro e justo pelos dois lados: ultrapassa limites ecológicos sem ter garantido o mínimo social para todos. Isso reforça a leitura da lente de capitais: a riqueza mineral ainda não se converteu nem em proteção da natureza nem em pisos sociais completos.</li>';
});}
var feito=false;
var VS=['v-avaliacao','v-analises'].map(function(i){return document.getElementById(i);}).filter(Boolean);
function check(){if(!feito&&VS.some(function(s){return s.classList.contains('on');})){feito=true;idsc();matriz(capitais(),donut());}}
if(window.MutationObserver)VS.forEach(function(v){new MutationObserver(check).observe(v,{attributes:true,attributeFilter:['class']});});
check();
})();
