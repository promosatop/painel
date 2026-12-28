/* Tema O município: animação do território desde 1872, tamanho, densidade, cobertura da terra e capital natural.
   Dados: municipio_tamanho (.csv: áreas oficiais; .json: contornos, de scripts/gerar_municipio.py), distritos.json (cobertura da terra),
   territorio_historico (.csv e .json) e territorio_distritos.csv, de scripts/gerar_territorio.py, populacao_historica.csv, distritos_1920.csv e capital_natural_estudos.csv. */
(function(){
var V=document.getElementById('v-municipio'),feito=0;if(!V)return;
function $(i){return document.getElementById(i);}

/* Contornos na mesma escala: a largura de cada um é o tamanho em km vezes --km (css/municipio.css). */
function tamanho(A,C){var op=+A.filter(function(r){return r.lugar==='Ouro Preto';})[0].area_km2;
 function diz(r){var x=op/r.area_km2;return r.lugar==='Ouro Preto'?'':x<1?'Ouro Preto equivale a '+nf(x*100,0)+'% dele':x>2?'cabe '+nf(x,1)+' vezes em Ouro Preto':'Ouro Preto é '+nf((x-1)*100,0)+'% maior';}
 $('muTam').innerHTML=A.map(function(r){var c=C[r.lugar];
  return '<figure'+(r.lugar==='Ouro Preto'?' class="op"':'')+'><svg style="width:calc(var(--km)*'+c.largura+')" viewBox="0 0 '+c.largura+' '+c.altura+'" role="img" aria-label="Contorno de '+r.lugar+'"><path d="'+c.partes.map(function(p){return 'M'+p.map(function(q){return q.join(',');}).join('L')+'Z';}).join('')+'"/></svg>'+
   '<figcaption><b>'+r.lugar+'</b><span>'+nf(+r.area_km2,0)+' km²</span><small>'+diz(r)+'</small></figcaption></figure>';}).join('');
 TABLES.muTam=function(){return tableHTML(['Lugar','Área (km²)','Ouro Preto em relação a ele'],A.map(function(r){return [r.lugar,nf(+r.area_km2,0),nf(op/r.area_km2*100,0)+'%'];}));};
 gente(A);nucleo(C['Ouro Preto']);}

/* A zona núcleo do Patrimônio Mundial dentro do município, na mesma escala. */
function nucleo(c){function d(p){return 'M'+p.map(function(q){return q.join(',');}).join('L')+'Z';}
 var n=c.nucleo,x=n.map(function(q){return q[0];}),y=n.map(function(q){return q[1];}),cx=(Math.min.apply(null,x)+Math.max.apply(null,x))/2,cy=(Math.min.apply(null,y)+Math.max.apply(null,y))/2;
 $('muNu').innerHTML='<svg viewBox="-1 -1 '+(c.largura+2)+' '+(c.altura+2)+'" role="img" aria-label="O município de Ouro Preto e, dentro dele, a pequena área do Patrimônio Mundial"><path class="m" d="'+c.partes.map(d).join('')+'"/><path class="n" d="'+d(n)+'"/><circle cx="'+cx+'" cy="'+cy+'" r="2.6"/><text x="'+(cx-4)+'" y="'+(cy+.8)+'">Patrimônio Mundial</text></svg>';}

/* Um quilômetro quadrado de cada lugar: um ponto para cada 10 moradores, em posição sorteada. */
function gente(A){$('muDen').innerHTML=A.slice().sort(function(a,b){return a.moradores_km2-b.moradores_km2;}).map(function(r){var sorte=sorteio(r.area_km2),d='';
  for(var i=Math.round(r.moradores_km2/10);i>0;i--)d+='M'+(2+sorte()*96).toFixed(1)+','+(2+sorte()*96).toFixed(1)+'h0';
  return '<figure'+(r.lugar==='Ouro Preto'?' class="op"':'')+'><svg viewBox="0 0 100 100" role="img" aria-label="'+r.lugar+': '+nf(+r.moradores_km2,0)+' moradores por km²"><rect width="100" height="100"/><path d="'+d+'"/></svg><figcaption><b>'+r.lugar+'</b><span>'+nf(+r.moradores_km2,0)+'</span></figcaption></figure>';}).join('');
 TABLES.muDen=function(){return tableHTML(['Lugar','Moradores','Ano','Moradores por km²'],A.map(function(r){return [r.lugar,nf(+r.moradores,0),r.ano_moradores,nf(+r.moradores_km2,0)];}));};}
// sorteio sempre igual, para o desenho não mudar a cada visita
function sorteio(s){s=Math.round(s);return function(){s=(s*16807)%2147483647;return s/2147483647;};}

function uso(U){var L=[['Floresta e cerrado',['Floresta e cerrado'],'--mu-mata'],['Campos e rochas',['Campos e afloramentos rochosos'],'--mu-mata'],['Pastagem e agricultura',['Pastagem','Agricultura e mosaico de usos'],'--axis'],
  ['Mineração',['Mineração'],'--axis'],['Eucalipto e pinus',['Silvicultura (eucalipto, pinus)'],'--axis'],['Área urbanizada',['Área urbanizada'],'--axis'],['Água e outras áreas',['Água','Outras áreas sem vegetação'],'--axis']]
  .map(function(l){return {label:l[0],v:l[1].reduce(function(a,k){return a+(U[k]||0)*100;},0),color:l[2]};});
 hbar('muUso',{items:L,fmt:function(d){return nf(d.v,1)+'%';},tip:function(d){return '<b>'+d.label+'</b><br>'+nf(d.v,1)+'% do território';},aria:'Cobertura da terra no município em 2025, em % do território'});
 TABLES.muUso=function(){return tableHTML(['Cobertura','Parte do território (%)'],L.map(function(d){return [d.label,nf(d.v,1)];}));};}

/* Animação do território. Cada passo é um Censo ou uma mudança de limite; as partes que saem se afastam do município.
   Um ponto = 100 moradores. Os pontos de cada parte têm ordem fixa; em cada Censo aparecem tantos quanto a parte da área pede. */
var FOGE={ita:[-5,-3],moe:[-8,1],bru:[-9,-3],con:[-4,3],acu:[1,-6],sgm:[-1,-4],lob:[-2,8],ob:[4,6]},AJUSTE={op:[2,2],acu:[9,-6],lob:[-4,5.5]},
 FATO={1872:'O primeiro Censo do país. O município ia de Moeda e Brumadinho ao distrito de Antônio Pereira.',1900:'Três anos depois de perder a capital, o município ainda tem o maior território.',
  1923:'Sai de uma vez um terço do território. Itabirito vira município e leva as terras de Moeda e de Brumadinho. Congonhas do Campo passa para Queluz, atual Conselheiro Lafaiete.',
  1938:'Congonhas vira município e recebe Lobo Leite. Acuruí, que se chamava Rio das Pedras, e São Gonçalo do Monte passam para Itabirito.',
  1953:'Ouro Branco vira município. O território fica como é hoje.',2022:'Mais gente do que em qualquer Censo anterior, em metade do território de 1900.'};
function dentro(P,x,y){for(var i=0,j=P.length-1,c=false;i<P.length;j=i++){var a=P[i],b=P[j];if(a[1]>y!==b[1]>y&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;}
function territorio(T,A,M){
 var K=Object.keys(M).sort(function(a,b){return (a==='lob')-(b==='lob');}),censo={},passos,SAIU={};K.forEach(function(k){if(M[k].saiu)SAIU[k]=M[k].saiu;});T.forEach(function(r){censo[r.ano]=+r.moradores;});
 passos=Object.keys(censo).concat(['1923','1938','1953']).map(Number).sort(function(a,b){return a-b;});
 function tem(a){return K.filter(function(k){return !SAIU[k]||a<SAIU[k];});}
 function area(a){var m=A.filter(function(r){return +r.ano<=a;}).pop();return SAIUem(a)?A.filter(function(r){return +r.ano>a;})[0].area_km2:m.area_km2;}
 function SAIUem(a){return K.some(function(k){return SAIU[k]===a;});}
 function d(k){return 'M'+M[k].contorno.map(function(p){return p.join(',');}).join('L')+'Z';}
 function parte(a,k){var t=tem(a);return M[k].area_km2/t.reduce(function(s,q){return s+M[q].area_km2;},0);}
 var P={};K.forEach(function(k,i){var n=Math.max.apply(null,passos.filter(function(a){return censo[a]&&tem(a).indexOf(k)>=0;}).map(function(a){return Math.ceil(censo[a]/100*parte(a,k));})),s=sorteio(1900+i);P[k]=[];
  while(P[k].length<n){var x=s()*79,y=s()*57;if(dentro(M[k].contorno,x,y))P[k].push('M'+x.toFixed(1)+','+y.toFixed(1)+'h0');}});
 function rot(k,l2){var a=AJUSTE[k]||[0,0],p=[M[k].meio[0]+a[0],M[k].meio[1]+a[1]];if(k==='sgm')return '';
  // Acuruí e São Gonçalo do Monte são pequenos e vizinhos: dividem o mesmo rótulo, ao lado
  return '<text x="'+p[0]+'" y="'+p[1]+'"'+(k==='acu'?' class="i"':'')+'>'+(k==='acu'?'Acuruí e <tspan class="n" x="'+p[0]+'" dy="2.9">'+M.sgm.nome+'</tspan>':M[k].nome)+'<tspan x="'+p[0]+'" dy="2.9">'+l2+'</tspan></text>';}
 $('muAn').innerHTML='<div class="mu-am"><svg viewBox="-10 -9 97 76" role="img" aria-label="Mapa animado do território de Ouro Preto, de 1872 a 2022">'+
   K.map(function(k){return '<g data-k="'+k+'" class="s'+(SAIU[k]||'')+'"><path class="t" d="'+d(k)+'"/><path class="g"/>'+rot(k,k==='op'?'':(k==='acu'?'saíram em ':'saiu em ')+SAIU[k])+'</g>';}).join('')+'</svg></div>'+
  '<div class="mu-ai"><b class="ano"></b><dl><div><dt>Área</dt><dd class="km"></dd><i class="bar"><u></u></i></div><div><dt>Moradores <small></small></dt><dd class="mo"></dd></div></dl><p class="fato"></p></div>'+
  '<div class="mu-ac"><button type="button" class="toca"></button><input type="range" min="0" max="'+(passos.length-1)+'" step="1" value="0" aria-label="Ano"><div class="saltos">'+[1900,1923,1938,1953,2022].map(function(a){return '<button type="button" data-a="'+a+'">'+a+'</button>';}).join('')+'</div></div>';
 var H=$('muAn'),R=H.querySelector('input'),B=H.querySelector('.toca'),i=0,rel=0,gente=0,passo0=0;
 function q(s){return H.querySelector(s);}
 function mostra(n){var a=passos[n],t=tem(a),km=area(a),ref=passos.filter(function(x){return x<=a&&censo[x];}).pop();i=n;gente=censo[ref];
  H.querySelectorAll('g[data-k]').forEach(function(g){var k=g.dataset.k,on=t.indexOf(k)>=0,f=FOGE[k];g.classList.toggle('fora',!on);g.style.transform=on?'':'translate('+f[0]+'px,'+f[1]+'px)';
   // entre a mudança de limite e o Censo seguinte, os pontos da parte que ficou não mudam
   if(on)g.querySelector('.g').setAttribute('d',P[k].slice(0,Math.round(gente/100*parte(ref,k))).join(''));});
  q('.ano').textContent=a;q('.km').textContent=nf(+km,0)+' km²';q('.bar u').style.width=km/A[0].area_km2*100+'%';
  q('.mo').textContent=censo[a]?nf(censo[a],0):'sem Censo';q('dt small').textContent=censo[a]?'('+nf(censo[a]/km,0)+' por km²)':'';
  q('.fato').textContent=FATO[a]||'';R.value=n;R.setAttribute('aria-valuetext',a+', '+nf(+km,0)+' km²');
  H.querySelectorAll('.saltos button').forEach(function(b){b.setAttribute('aria-pressed',+b.dataset.a===a?'true':'false');});}
 function estado(){B.textContent=rel?'Pausar':i===passos.length-1?'Ver de novo':'Ver a mudança';q('.fato').setAttribute('aria-live',rel?'off':'polite');}
 function para(){clearTimeout(rel);rel=0;estado();}
 function anda(){rel=setTimeout(function(){if(!H.offsetParent||i>=passos.length-1){para();return;}mostra(i+1);if(i<passos.length-1)anda();else para();},FATO[passos[i]]?3800:1300);estado();}
 B.addEventListener('click',function(){if(rel){para();return;}if(i===passos.length-1)mostra(0);anda();});
 R.addEventListener('input',function(){para();mostra(+R.value);estado();});
 H.addEventListener('click',function(e){var b=e.target.closest('[data-a]');if(b){para();mostra(passos.indexOf(+b.dataset.a));estado();}});
 mostra(0);estado();
 // começa sozinha na primeira vez que aparece, salvo para quem pede menos movimento
 if(window.IntersectionObserver&&!matchMedia('(prefers-reduced-motion:reduce)').matches){var O=new IntersectionObserver(function(E){if(E[0].isIntersecting){O.disconnect();if(!rel&&i===0)anda();}},{threshold:.6});O.observe(H.querySelector('svg'));}
 TABLES.muAn=function(){return tableHTML(['Censo','Moradores','Área aproximada (km²)','Moradores por km²'],Object.keys(censo).map(function(a){var k=area(+a);return [a,nf(censo[a],0),nf(+k,0),nf(censo[a]/k,0)];}));};}

/* Estudos que deram valor em dinheiro a partes da natureza da região. */
function estudos(E){function rs(v){return v>=1e9?nf(v/1e9,0)+' bilhões':nf(v/1e6,1)+' milhões';}
 $('muEst').innerHTML=E.map(function(r){return '<li><b>R$ '+rs(+r.valor)+'</b><div><h4>'+r.lugar+'</h4><p>'+r.o_que_mede+'.</p><small>'+(r.unidade==='por ano'?'Valor por ano, em reais de ':'Valor total, em reais de ')+r.ano_estudo+' · <a href="'+r.link+'" target="_blank" rel="noopener">'+r.autoria+', '+r.titulo+'</a></small></div></li>';}).join('');}

/* Os distritos de 1920, reunidos pelo município em que estão hoje. */
function distritos(L){var M=[];L.forEach(function(r){if(M.indexOf(r.municipio_atual)<0)M.push(r.municipio_atual);});
 $('muDs').innerHTML=M.map(function(m){var D=L.filter(function(r){return r.municipio_atual===m;});
  return '<div'+(m==='Ouro Preto'?' class="op"':'')+'><h4>'+m+' <small>'+(D.length>1?D.length+' distritos':'1 distrito')+'</small></h4><ul>'+D.map(function(r){
   return '<li><span>'+r.nome_atual+(r.nome_atual!==r.distrito_1920?' <i>('+r.distrito_1920+')</i>':'')+(r.caminho?'<small>'+r.caminho+'</small>':'')+'</span>'+(r.ano_saida?'<b>'+r.ano_saida+'</b>':'')+'</li>';}).join('')+'</ul></div>';}).join('');
 TABLES.muDs=function(){return tableHTML(['Distrito em 1920','Nome atual','Município atual','Saiu em','Caminho'],L.map(function(r){return [r.distrito_1920,r.nome_atual,r.municipio_atual,r.ano_saida||'–',r.caminho||'–'];}));};}

function falhou(id){$(id).innerHTML='<p class="sub">Não foi possível carregar os dados agora. Tente recarregar a página.</p>';}
function ler(f){return fetch('dados/'+f,{cache:'no-cache'}).then(function(r){if(!r.ok)throw new Error(f);return /json$/.test(f)?r.json():r.text().then(parseCSV);});}
function junta(id,F,f){Promise.all(F.map(ler)).then(function(R){f.apply(null,R);}).catch(function(){falhou(id);});}
function init(){junta('muTam',['municipio_tamanho.csv','municipio_tamanho.json'],tamanho);junta('muUso',['distritos.json'],function(D){uso(D.municipio.uso_recente);});
 junta('muAn',['populacao_historica.csv','territorio_historico.csv','territorio_historico.json'],territorio);junta('muDs',['distritos_1920.csv'],distritos);junta('muEst',['capital_natural_estudos.csv'],estudos);}
function check(){if(!feito&&V.classList.contains('on')){feito=1;init();}}
new MutationObserver(check).observe(V,{attributes:true,attributeFilter:['class']});check();
})();
