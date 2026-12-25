/* Guia do zoneamento (#urb-regras, tema Urbanização): o que a Lei Complementar nº 93/2011 permite em cada zona, num terreno
   do tamanho que a pessoa escolher. Valores conferidos no texto da lei: Anexo III (quadros 1 e 2), arts. 6º a 14 e art. 45.
   A cópia consolidada no site da Prefeitura traz outra linha para a ZA2 (igual à da ZDE); vale aqui a da lei publicada. */
(function(){
var h=document.getElementById('zg');if(!h)return;
// ca: área construída / terreno; to: % ocupada; tp: % permeável; q: m² de terreno por moradia; lm: lote mínimo; tm: frente mínima
var Z={
 ZA1:{n:'Adensamento 1',t:'Áreas já ocupadas em parte e boas para receber mais gente, com algumas restrições de relevo e de ruas.',ca:1.5,to:60,tp:20,q:40,lm:250,tm:10,alt:14},
 ZA2:{n:'Adensamento 2',t:'Áreas com condições favoráveis para receber mais gente. É onde a lei permite construir mais.',ca:2,to:70,tp:20,q:40,lm:250,tm:10,alt:14},
 ZAR1:{n:'Adensamento restrito 1',t:'Áreas que devem ser preservadas pelo ambiente e pelo entorno, mas que podem ser ocupadas em condições especiais.',d:[{ca:.7,to:50,tp:35,q:125,lm:500,tm:10},{ca:.5,to:40,tp:50,q:250,lm:1000,tm:20}],alt:12},
 ZAR2:{n:'Adensamento restrito 2',t:'Áreas em que o relevo, o risco geológico, as ruas ou o predomínio de casas pedem limite ao adensamento. É a zona com mais área urbanizada.',ca:1,to:50,tp:30,q:80,lm:250,tm:10,alt:12},
 ZAR3:{n:'Adensamento restrito 3',t:'Áreas vizinhas aos conjuntos protegidos, quase todas já construídas, em que se controla o efeito na paisagem.',ca:1,to:60,tp:20,q:80,lm:250,tm:10,alt:12,face:1},
 ZPE:{n:'Proteção especial',t:'Conjuntos urbanos com o traçado e a arquitetura originais, como o centro histórico. A lei tem regras próprias para fachadas, telhados e cores.',ca:1,zpe:1,alt:12,face:1},
 ZPAM:{n:'Proteção ambiental',t:'Áreas a preservar ou recuperar, por relevo, risco, água, vegetação ou patrimônio arqueológico.',av:'Em princípio, não é permitido lotear nem ocupar. A ocupação só é admitida com aprovação da Secretaria Municipal de Meio Ambiente, nos limites abaixo.',d:[{ca:.5,to:25,tp:60,tm:20},{ca:.2,to:10,tp:75,lm:5000,tm:30}],alt:12},
 ZDE:{n:'Desenvolvimento educacional',t:'Áreas para campi de ensino técnico e superior.',ca:.8,to:50,tp:30,alt:12},
 ZIE:{n:'Intervenção especial',t:'Áreas degradadas, de risco ou de ocupação informal, que dependem de um plano de recuperação ou de urbanização.',av:'Só pode ser ocupada depois da recuperação ambiental prevista em plano aprovado. Para moradia, passam a valer os limites da ZAR2; para outros usos, os da ZA1.'},
 ZIM:{n:'Interesse mineral',t:'Áreas em que predomina a mineração. Pode se sobrepor a outras zonas.',av:'A lei não define limites de construção próprios para esta zona.'}};
var zona='ZAR2',area=360,inc=0;
function $(i){return document.getElementById(i);}
function n(v,d){return Number(v).toLocaleString('pt-BR',{maximumFractionDigits:d||0});}
// ZPE: ocupação e área permeável mudam com o tamanho do terreno (quadro 2 do Anexo III)
function zpe(a){var m=a<=180?.8*a:a<=300?150:a<=400?.5*a:a<=500?200:a<=800?.4*a:a<=1067?320:a<=1500?.3*a:a<=3000?450:.15*a;
 return {to:m/a*100,tp:a<=180?10:a<=300?15:a<=400?30:a<=500?40:a<=1067?50:a<=3000?60:70};}
function regra(k,a,i){var z=Z[k],o=Object.assign({},z);if(z.d)Object.assign(o,z.d[i]);if(z.zpe)Object.assign(o,zpe(a));return o;}
// fração até 0,50 arredonda para baixo; acima, para cima (art. 42)
function moradias(a,q){var v=a/q,f=v-Math.floor(v);return f>.505?Math.ceil(v):Math.floor(v);}
function desenho(r){var W=300,H=190,livre=100-r.to-r.tp,x=0,s='';
 [['Rua e recuo',livre,'zg-l','Espaço livre'],['',r.to,'zg-c','Construção'],['',r.tp,'zg-v','Terra e plantas']].forEach(function(p){var w=W*p[1]/100;if(p[1]<=0)return;
  s+='<rect class="'+p[2]+'" x="'+x+'" y="0" width="'+w+'" height="'+H+'"/>';
  if(w>=34)s+='<text class="'+p[2]+'-t" x="'+(x+w/2)+'" y="'+(H/2+6)+'" text-anchor="middle">'+n(p[1])+'%</text>';x+=w;});
 return '<svg viewBox="-1 -1 302 192" role="img" aria-label="Terreno visto de cima: até '+n(r.to)+'% de construção e pelo menos '+n(r.tp)+'% de terra e plantas">'+s+'<rect class="zg-b" x="0" y="0" width="300" height="190"/></svg>'+
  '<div class="legend ur-lg"><span><i class="zg-c"></i>Construção no chão, no máximo</span><span><i class="zg-v"></i>Terra e plantas, no mínimo</span><span><i class="zg-l"></i>Livre</span></div>';}
function ver(){
 var z=Z[zona],r=regra(zona,area,inc);
 [].forEach.call($('zgZ').children,function(b){b.setAttribute('aria-pressed',b.dataset.z===zona);});
 $('zgDec').hidden=!z.d;
 var t='<div><p class="ur-nome" style="margin-bottom:6px">'+zona+' · '+z.n+'</p><p>'+z.t+'</p>'+(z.av?'<p class="zg-av"><b>Atenção:</b> '+z.av+'</p>':'');
 if(!r.ca){h.innerHTML=t+'</div>';return;}
 var L=[['Construção no chão','até <b>'+n(area*r.to/100)+' m²</b>'],['Área construída, somando os andares','até <b>'+n(area*r.ca)+' m²</b>'],['Terra e plantas, para a chuva infiltrar','pelo menos <b>'+n(area*r.tp/100)+' m²</b>'],
  ['Altura total, com telhado e caixa-d’água','até <b>'+r.alt+' metros</b>'+(r.face?', conforme as casas vizinhas':'')]];
 if(r.q){var m=moradias(area,r.q);L.push(['Moradias no terreno',m?'até <b>'+n(m)+'</b>':'consulte a Prefeitura']);}
 t+='<p class="sub" style="margin:14px 0 6px">Num terreno de '+n(area)+' m²:</p><dl class="zg-d">'+L.map(function(l){return '<div><dt>'+l[0]+'</dt><dd>'+l[1]+'</dd></div>';}).join('')+'</dl>';
 if(zona==='ZPE')t+='<p>Fora da Sede, lotes novos precisam de pelo menos <b>500 m²</b> e 10 metros de frente.</p>';
 else if(r.lm)t+='<p>Lotes novos precisam de pelo menos <b>'+n(r.lm)+' m²</b> e '+r.tm+' metros de frente.'+(area<r.lm?' Um terreno menor que isso pode já existir legalmente, mas não pode ser criado por novo loteamento.':'')+'</p>';
 h.innerHTML=t+'</div><div><h4>O terreno visto de cima</h4>'+desenho(r)+'</div>';}
$('zgZ').innerHTML=Object.keys(Z).map(function(k){return '<button type="button" data-z="'+k+'">'+k+'<small>'+Z[k].n+'</small></button>';}).join('');
$('zgZ').addEventListener('click',function(e){var b=e.target.closest('[data-z]');if(b){zona=b.dataset.z;ver();}});
$('zgA').addEventListener('input',function(e){var v=+e.target.value;if(v>=50&&v<=20000){area=v;ver();}});
$('zgA').addEventListener('change',function(e){var v=+e.target.value;area=Math.min(20000,Math.max(50,v||360));e.target.value=area;ver();});
$('zgD').addEventListener('change',function(e){inc=+e.target.value;ver();});
if(typeof TABLES!=='undefined')TABLES.zgT=function(){var L=[];
 function l(k,nome,r){L.push([nome,r.lm?n(r.lm):'–',r.tm||'–',n(r.to)+'%',String(r.ca).replace('.',','),n(r.tp)+'%',r.q||'–',Z[k].alt]);}
 Object.keys(Z).forEach(function(k){var z=Z[k];if(z.zpe)L.push([k,'500 (fora da Sede)','10 (fora da Sede)','varia','1','varia','–','12']);else if(z.d){l(k,k+', até 30% de inclinação',z.d[0]);l(k,k+', acima de 30%',z.d[1]);}else if(z.ca)l(k,k,z);});
 return tableHTML(['Zona','Lote mínimo (m²)','Frente mínima (m)','Ocupação máxima','Coeficiente de aproveitamento','Área permeável mínima','Terreno por moradia (m²)','Altura máxima (m)'],L)+'<p class="sub">Na ZPE, a ocupação máxima e a área permeável mudam com o tamanho do terreno. Perto do Aeroporto dos Inconfidentes, na área do Alto do Beleza, a altura máxima é de 6 metros.</p>';};
ver();
})();
