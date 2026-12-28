/* Tema População: partes históricas e as populações que o Censo não conta como moradoras (#po-tempo a #po-trabalho).
   Dados: dados/populacao_historica.csv, _escravizados, _origens, _imposto_predial e _trabalho_2010; território: dados/territorio_historico (.csv e .json) e territorio_populacao.csv.
   O menu das partes é o de js/temas-partes.js; os gráficos da parte "Hoje" ficam em js/temas3.js e js/saneamento.js. */
(function(){
var V=document.getElementById('v-populacao'),feito=0;if(!V)return;
function $(i){return document.getElementById(i);}
var NS='http://www.w3.org/2000/svg';

/* Colunas na posição real do ano, para que os intervalos desiguais entre as contagens apareçam.
   L: [{ano, v, claro, rot, tip}]; claro = coluna clara. */
function colunas(id,L,rot){var host=$(id);if(!host)return;
 function draw(){host.innerHTML='';var W=Math.max(host.clientWidth,260),H=250,t=26,b=26,a0=L[0].ano,a1=L[L.length-1].ano,
   passo=Math.min.apply(null,L.slice(1).map(function(d,i){return d.ano-L[i].ano;}))/(a1-a0),
   lado=W<520?20:30,larg=Math.max(8,Math.min(44,(W-2*lado)*passo*.72)),mx=Math.max.apply(null,L.map(function(d){return d.v;}));
  var X=function(a){return lado+(a-a0)/(a1-a0)*(W-2*lado);},Y=function(v){return v/mx*(H-t-b);};
  var s=document.createElementNS(NS,'svg');s.setAttribute('viewBox','0 0 '+W+' '+H);s.setAttribute('role','img');s.setAttribute('aria-label',rot);host.appendChild(s);
  function e(n,at,tx){var x=document.createElementNS(NS,n);for(var k in at)x.setAttribute(k,at[k]);if(tx!=null)x.textContent=tx;s.appendChild(x);return x;}
  e('line',{x1:0,x2:W,y1:H-b,y2:H-b,'class':'po-eixo'});
  var fimV=-99,fimA=-99;
  L.forEach(function(d,i){var x=X(d.ano),h=Math.max(Y(d.v),2),y=H-b-h,r=Math.min(4,larg/2,h),u=i===L.length-1;
   e('path',{d:'M'+(x-larg/2)+','+(H-b)+' v'+(-(h-r))+' q0,'+(-r)+' '+r+','+(-r)+' h'+(larg-2*r)+' q'+r+',0 '+r+','+r+' v'+(h-r)+' z','class':d.claro?'po-cl':'po-ch'});
   var lv=d.rot.length*7+4,la=32,prox=X(a1);
   if(x-lv/2>fimV&&(u||x+lv/2<prox-lv/2)){e('text',{x:x,y:y-7,'text-anchor':'middle','class':'po-v'},d.rot);fimV=x+lv/2;}
   if(x-la/2>fimA&&(u||x+la/2<prox-la/2)){e('text',{x:x,y:H-7,'text-anchor':'middle','class':'po-a'},d.ano);fimA=x+la/2;}
   var z=e('rect',{x:x-Math.max(larg,24)/2,y:0,width:Math.max(larg,24),height:H,fill:'transparent'});
   z.addEventListener('mousemove',function(ev){showTip(d.tip,ev,host);});z.addEventListener('mouseleave',hideTip);});}
 var lw=-1;function maybe(){var w=host.clientWidth;if(w>0&&w!==lw){lw=w;draw();}}
 if(window.ResizeObserver)new ResizeObserver(maybe).observe(host);else window.addEventListener('resize',maybe);maybe();}

function evolucao(T){
 colunas('poEv',T.map(function(r){var v=+r.moradores;return {ano:+r.ano,v:v,claro:r.territorio!=='atual',rot:nf(v/1000,0),
  tip:'<b>'+r.ano+'</b><br>'+nf(v,0)+' moradores'+(r.observacao?'<br>'+r.observacao.replace(/([;:]) /g,'$1<br>'):'')};}),
  'Moradores do município de Ouro Preto em cada Censo, de 1872 a 2022, em milhares');
 TABLES.poEv=function(){return tableHTML(['Censo','Moradores','Território','Observação'],T.map(function(r){return [r.ano,nf(+r.moradores,0),r.territorio==='atual'?'próximo do atual':'maior que o atual',r.observacao||'–'];}));};}
function escravizados(T){
 colunas('poEs',T.map(function(r){return {ano:+r.ano,v:+r.pessoas,rot:nf(+r.pessoas/1000,1),tip:'<b>'+r.ano+'</b><br>'+nf(+r.pessoas,0)+' pessoas escravizadas'};}),'Pessoas escravizadas em Vila Rica, de 1716 a 1749, em milhares');
 TABLES.poEs=function(){return tableHTML(['Ano','Pessoas escravizadas'],T.map(function(r){return [r.ano,nf(+r.pessoas,0)];}));};}
function origens(T){var h=$('poOr'),s={1718:0,1804:0};if(!h)return;T.forEach(function(r){s[1718]+=+r.n_1718;s[1804]+=+r.n_1804;});
 function p(r,a){return +r['n_'+a]/s[a]*100;}
 h.innerHTML='<div class="legend po-olg"><span><i class="po-o1"></i>1718 ('+nf(s[1718],0)+' pessoas)</span><span><i class="po-o2"></i>1804 ('+nf(s[1804],0)+' pessoas)</span></div>'+T.map(function(r){
  return '<div class="po-or"><div><b>'+r.grupo+'</b><small>'+r.registros+'</small></div><div>'+[1718,1804].map(function(a,i){
   return '<div class="po-ob"><i class="po-o'+(i+1)+'" style="width:'+(p(r,a)*.8).toFixed(1)+'%"></i><span><span class="po-sr">'+a+': </span>'+nf(p(r,a),p(r,a)&&p(r,a)<5?1:0)+'%</span></div>';}).join('')+'</div></div>';}).join('');
 TABLES.poOr=function(){return tableHTML(['Origem registrada','1718','1718 (%)','1804','1804 (%)'],T.map(function(r){return [r.grupo+' ('+r.registros+')',nf(+r.n_1718,0),nf(p(r,1718),1),nf(+r.n_1804,0),nf(p(r,1804),1)];}));};}
function imoveis(T){
 colunas('poIm',T.map(function(r){return {ano:+r.ano,v:+r.imoveis,rot:nf(+r.imoveis,0),tip:'<b>'+r.ano+'</b><br>'+nf(+r.imoveis,0)+' imóveis no imposto predial'};}),'Imóveis registrados no imposto predial da sede de Ouro Preto, de 1896 a 1933');
 TABLES.poIm=function(){return tableHTML(['Ano','Imóveis'],T.map(function(r){return [r.ano,nf(+r.imoveis,0)];}));};}
function trabalho(T){var s=T.reduce(function(a,r){return a+ +r.pessoas;},0);
 hbar('poTr',{items:T.map(function(r){return {label:r.municipio_moradia.replace(/^Outros.*/,'Outros, em Minas'),v:+r.pessoas,color:/^Outros/.test(r.municipio_moradia)?'--axis':'--s1'};}),
  fmt:function(d){return nf(d.v/s*100,0)+'%';},tip:function(d){return '<b>'+d.label+'</b><br>cerca de '+nf(d.v,0)+' pessoas';},aria:'Onde moravam as pessoas de outros municípios mineiros que trabalhavam em Ouro Preto em 2010'});
 TABLES.poTr=function(){return tableHTML(['Onde moravam','Pessoas (estimativa)','Parte do total (%)'],T.map(function(r){return [r.municipio_moradia,nf(+r.pessoas,0),nf(+r.pessoas/s*100,1)];}));};}

/* O mesmo município em três épocas, na mesma escala. partes: o que era Ouro Preto; saiu: {parte: ano em que deixou o município}. */
var EPOCAS=[{ano:1900,partes:['op','ita','moe','ob'],saiu:{}},{ano:1940,partes:['op','ob'],saiu:{ita:1923,moe:1923}},{ano:2022,malha:1991,partes:['op'],saiu:{ita:1923,moe:1923,ob:1953}}],
 ROTULO={op:[45,28],ita:[28.5,14.5],moe:[8,24],ob:[43,45],con:[22,49]};
function dentro(P,x,y){for(var i=0,j=P.length-1,c=false;i<P.length;j=i++){var a=P[i],b=P[j];if(a[1]>y!==b[1]>y&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;}
function territorio(T,A,M){var h=$('poMp'),area={},pop={};A.forEach(function(r){area[r.ano]=+r.area_km2;});T.forEach(function(r){pop[r.ano]=+r.moradores;});
 function d(k){return 'M'+M[k].contorno.map(function(p){return p.join(',');}).join('L')+'Z';}
 function rot(k,l2,cl){var p=ROTULO[k];return '<text class="'+cl+'" x="'+p[0]+'" y="'+p[1]+'">'+M[k].nome+(l2?'<tspan x="'+p[0]+'" dy="3.6">'+l2+'</tspan>':'')+'</text>';}
 var L=EPOCAS.map(function(e){return {e:e,km:area[e.malha||e.ano],n:pop[e.ano]};});
 h.innerHTML=L.map(function(o){var e=o.e,sem=e.ano,pts='',n=Math.round(o.n/100);
  function rnd(){sem=(sem*16807)%2147483647;return sem/2147483647;}   // sorteio sempre igual, para o mapa não mudar a cada visita
  while(n){var x=rnd()*72,y=rnd()*57;if(e.partes.some(function(k){return dentro(M[k].contorno,x,y);})){pts+='M'+x.toFixed(1)+','+y.toFixed(1)+'h0';n--;}}
  var fora=Object.keys(e.saiu);
  return '<figure><svg viewBox="-1 -1 74 59" role="img" aria-label="Mapa do município em '+e.ano+': cerca de '+nf(o.km,0)+' km² e '+nf(o.n,0)+' moradores'+(fora.length?'. Já tinham saído: '+fora.map(function(k){return M[k].nome;}).join(', '):'')+'.">'+
   (e.ano===1900?'<path class="po-gh" d="'+d('con')+'"/>':'')+fora.map(function(k){return '<path class="po-gh" d="'+d(k)+'"/>';}).join('')+
   e.partes.map(function(k){return '<path class="po-mu" d="'+d(k)+'"/>';}).join('')+'<path class="po-pt" d="'+pts+'"/>'+
   e.partes.map(function(k){return rot(k,'','po-rt');}).join('')+(e.ano===1900?rot('con','em parte','po-rg'):'')+fora.map(function(k){return rot(k,e.saiu[k],'po-rg');}).join('')+
   '</svg><figcaption><b>'+e.ano+'</b><dl><div><dt>Moradores</dt><dd>'+nf(o.n,0)+'</dd></div><div><dt>Área</dt><dd>'+nf(o.km,0)+' km²</dd></div><div><dt>Por km²</dt><dd>'+(e.ano===1900?'até ':'')+nf(o.n/o.km,0)+'</dd></div></dl></figcaption></figure>';}).join('');
 TABLES.poMp=function(){return tableHTML(['Censo','Moradores','Área aproximada (km²)','Moradores por km²'],T.filter(function(r){return r.ano!=='1890';}).map(function(r){var k=area[r.ano]||area[1991];return [r.ano,nf(+r.moradores,0),nf(k,0),(+r.ano<1923?'até ':'')+nf(r.moradores/k,0)];}));};}

/* Colunas empilhadas: a mesma terra, somando os municípios de hoje. */
function mesmaTerra(T,S){var host=$('poSo'),L=[{ano:1900,v:[+T.filter(function(r){return r.ano==='1900';})[0].moradores,0,0,0]}].concat(S.map(function(r){return {ano:+r.ano,r:r,v:[0,+r.ouro_preto,+r.itabirito+ +r.moeda+ +r.ouro_branco,+r.congonhas]};}));
 function soma(o){return o.v.reduce(function(a,b){return a+b;},0);}
 var mx=Math.max.apply(null,L.map(soma));
 function draw(){host.innerHTML='';var W=Math.max(host.clientWidth,260),H=300,t=24,b=26,p=W/L.length,larg=Math.min(64,p*.66),Y=function(v){return H-b-v/mx*(H-t-b);};
  var s=el('svg',{viewBox:'0 0 '+W+' '+H,role:'img','aria-label':'Moradores nas terras do município de 1900: '+L.map(function(o){return o.ano+', '+nf(soma(o)/1000,0)+' mil';}).join('; ')},host);
  // a linha fica atrás das colunas, para não riscar os números
  el('line',{x1:0,x2:W,y1:Y(1e5),y2:Y(1e5),'class':'po-ref'},s);el('text',{x:0,y:Y(1e5)-6,'class':'po-a po-rf'},s).textContent='100 mil';
  L.forEach(function(o,i){var x=p*(i+.5),a=0;
   o.v.forEach(function(v,k){if(!v)return;el('rect',{x:x-larg/2,width:larg,y:Y(a+v),height:Y(a)-Y(a+v),'class':'po-s'+k},s);
    if(Y(a)-Y(a+v)>18&&k)el('text',{x:x,y:(Y(a)+Y(a+v))/2+4.5,'text-anchor':'middle','class':'po-in po-in'+k},s).textContent=nf(v/1000,0);a+=v;});
   el('text',{x:x,y:Y(a)-7,'text-anchor':'middle','class':'po-v'},s).textContent=nf(a/1000,0);
   el('text',{x:x,y:H-7,'text-anchor':'middle','class':'po-a'},s).textContent=o.ano;
   var z=el('rect',{x:p*i,y:0,width:p,height:H,fill:'transparent'},s),r=o.r;
   z.addEventListener('mousemove',function(ev){showTip('<b>'+o.ano+'</b><br>'+(r?'Ouro Preto: '+nf(+r.ouro_preto,0)+'<br>Itabirito: '+nf(+r.itabirito,0)+'<br>Moeda: '+nf(+r.moeda,0)+'<br>Ouro Branco: '+nf(+r.ouro_branco,0)+'<br>Congonhas: '+nf(+r.congonhas,0)+'<br>Sem Congonhas: '+nf(a-r.congonhas,0):nf(a,0)+' moradores no município'),ev,host);});z.addEventListener('mouseleave',hideTip);});
  el('line',{x1:0,x2:W,y1:H-b,y2:H-b,'class':'po-eixo'},s);
  }
 var lw=-1;function maybe(){var w=host.clientWidth;if(w>0&&w!==lw){lw=w;draw();}}
 if(window.ResizeObserver)new ResizeObserver(maybe).observe(host);else window.addEventListener('resize',maybe);maybe();
 TABLES.poSo=function(){return tableHTML(['Censo','Ouro Preto','Itabirito','Moeda','Ouro Branco','Congonhas','Soma','Soma sem Congonhas'],S.map(function(r){var c=+r.congonhas,a=+r.ouro_preto+ +r.itabirito+ +r.moeda+ +r.ouro_branco;return [r.ano,nf(+r.ouro_preto,0),nf(+r.itabirito,0),nf(+r.moeda,0),nf(+r.ouro_branco,0),nf(c,0),nf(a+c,0),nf(a,0)];}));};}
function terra(T){get('territorio_historico','poMp',function(A){fetch('dados/territorio_historico.json',{cache:'no-cache'}).then(function(r){if(!r.ok)throw new Error('territorio');return r.json();}).then(function(M){territorio(T,A,M);}).catch(function(){falhou('poMp');});});
 get('territorio_populacao','poSo',function(S){mesmaTerra(T,S);});}

function falhou(id){$(id).innerHTML='<p class="sub">Não foi possível carregar os dados agora. Tente recarregar a página.</p>';}
function get(u,ids,f){fetch('dados/'+u+'.csv',{cache:'no-cache'}).then(function(r){if(!r.ok)throw new Error(u);return r.text();}).then(function(t){f(parseCSV(t));})
 .catch(function(){falhou(ids);});}
function init(){get('populacao_historica','poEv',function(T){evolucao(T);terra(T);});get('populacao_escravizados','poEs',escravizados);get('populacao_origens','poOr',origens);
 get('populacao_imposto_predial','poIm',imoveis);get('populacao_trabalho_2010','poTr',trabalho);}
function check(){if(!V.classList.contains('on'))return;if(!feito){feito=1;init();}correr();}
// no celular, o menu corre de lado: a parte aberta fica sempre à vista
function correr(){var n=V.querySelector('.mt-nav'),b=n.querySelector('[aria-selected="true"]');if(n.scrollWidth>n.clientWidth)n.scrollLeft+=b.getBoundingClientRect().left-n.getBoundingClientRect().left-(n.clientWidth-b.offsetWidth)/2;}
[].forEach.call(V.querySelectorAll('.mt-grp'),function(g){g.addEventListener('parte',correr);});
new MutationObserver(check).observe(V,{attributes:true,attributeFilter:['class']});check();
})();
