/* Mapa > A história dos mapas: mapa de 1779 ampliável, planta de 1888 sobre a imagem de hoje e gráfico do erro de 1779.
   Dados e imagens: scripts/historia_mapas/gerar.py. As posições de 1888 são porcentagens do quadro da planta. */
(function(){
var $=function(i){return document.getElementById(i);},S=$('v-mapas-antigos');if(!S)return;
var L79={
 'Sede':['Vila Rica','“V.ª Rica”, hoje a Sede','Desenhada como vila, com torres. É o nó dos caminhos: dela saem as estradas para Mariana, Cachoeira, Antônio Pereira e Lavras Novas.'],
 'Cachoeira do Campo':['','“Caxoeira”','Aparece com o desenho de igreja usado para as paróquias. Vários caminhos se cruzam ali.'],
 'Glaura':['','“Caza branca”','Glaura se chamava Casa Branca. No mapa, fica entre dois cursos d’água, no caminho para o norte.'],
 'Amarantina':['','“S. Gon.ço do Tejuco”','São Gonçalo do Tijuco é o nome antigo de Amarantina. O círculo com a cruz indica capela, não paróquia.'],
 'São Bartolomeu':['','“S. Bartholomeu”','Aparece junto ao rio e à serra, fora das estradas principais desenhadas no mapa.'],
 'Antônio Pereira':['','“Ant.º Pereira”','Fica na estrada que sai de Vila Rica para o norte e segue até Bento Rodrigues, que já tinha este nome.'],
 'Lavras Novas':['','“Lavras novas”','Uma capela no fim de um ramal, ao lado de “Chapada”. É o lugar que o mapa mais desloca: 4,4 km.']};
var L88=[['Planta inteira',null,'As ruas de 1888 ainda são as de hoje','Mova o controle: as ruas do Centro quase coincidem. O que mudou foi a ocupação das encostas em volta.'],
 ['Praça Tiradentes',[56.6,51],'Praça Tiradentes','Na legenda, o número 1 é “Praça da independencia”. O palácio do governo e a cadeia ficam frente a frente. Hoje são a Escola de Minas e o Museu da Inconfidência.'],
 ['Estação',[54.1,86],'O trem acabou de chegar','O “ramal ferreo” termina na estação, do lado de baixo da cidade. Uma rua nova, quase reta, desce até ela.'],
 ['Água Limpa',[19,33],'Água Limpa','A planta marca “antigas caixas de mineração” na encosta. Em 1888, eram poucas casas. Na imagem de 2026, o bairro ocupa a área.'],
 ['Morro Santana',[80,17],'Morro Santana','Na planta, só o nome e as curvas da serra. Na imagem de 2026, as casas cobrem boa parte da encosta.'],
 ['Morro do Cruzeiro',[66,90],'Morro do Cruzeiro','Quase vazio em 1888, com a estrada para o cemitério. Hoje tem bairros e, mais acima, o campus da UFOP.']];
var feito=0,D=null;
function zoom(v,p,z){ // centra o ponto p (em %) sem mostrar além da borda
 var lim=function(x){return Math.min(0,Math.max(100-100*z,x));};
 v.querySelectorAll('.hm-z').forEach(function(e){e.style.transform=p?'translate('+lim(50-p[0]*z)+'%,'+lim(50-p[1]*z)+'%) scale('+z+')':'none';});}
function botoes(id,nomes,f){var c=$(id);nomes.forEach(function(n,i){var b=document.createElement('button');b.type='button';b.textContent=n;b.onclick=function(){f(i);};c.appendChild(b);});}
function marca(id,i){[].forEach.call($(id).children,function(b,j){b.setAttribute('aria-pressed',i===j);});}
function v79(i){var l=D[i-1],t=l&&L79[l.nome];marca('hmB1',i);zoom($('hmV1'),l&&l.det,2.6);
 $('hmV1').querySelectorAll('i').forEach(function(m,j){m.className=!i||j===i-1?'on':'';m.style.transform=i?'scale(.7)':'';});
 $('hmT1').textContent=t?(t[0]||l.nome):'Vila Rica e seus arraiais';$('hmN1').textContent=t?'No mapa: '+t[1]:'';$('hmS1').textContent=t?t[2]:'Os círculos marcam a vila e seis distritos atuais que o mapa já traz.';}
function quadrado(){return matchMedia('(max-width:640px)').matches;} // no celular o quadro é quadrado: a planta ocupa a altura e corre para os lados
function v88(i){var l=L88[i],v=$('hmV2'),q=quadrado();marca('hmB2',i);v.classList.toggle('hm-q',q);
 var r=2600/1261,z=i?(q?1.7:2.6):1;
 v.querySelectorAll('.hm-z').forEach(function(e){e.style.width=q?100*r+'%':'';e.style.right=q?'auto':'';
  var W=q?r:1,p=l[1]||[50,50],lim=function(x,t){return Math.min(0,Math.max(1-t*z,x));},x=lim(.5-p[0]/100*W*z,W),y=lim(.5-p[1]/100*z,1);
  e.style.transform='translate('+x/W*100+'%,'+y*100+'%) scale('+z+')';});
 $('hmT2').textContent=l[2];$('hmS2').textContent=l[3];}
function corte(x){x=Math.max(0,Math.min(100,x));$('hmV2').style.setProperty('--x',x+'%');$('hmR').value=x;}
function erro(){var s=$('hmErro'),W=s.clientWidth;if(!W||!D)return;var x0=-16,x1=16,y0=-16.5,y1=8.5,k=W/(x1-x0),H=k*(y1-y0),X=function(x){return (x-x0)*k;},Y=function(y){return (y1-y)*k;};
 s.setAttribute('viewBox','0 0 '+W+' '+H);s.style.height=H+'px';
 s.innerHTML=D.map(function(d){var a=d.hoje,b=d.em1779,m=d.nome.length*3.9,baixo=b[1]>a[1];
  return '<line x1="'+X(a[0])+'" y1="'+Y(a[1])+'" x2="'+X(b[0])+'" y2="'+Y(b[1])+'" style="stroke:var(--brand);stroke-width:2"/><circle cx="'+X(b[0])+'" cy="'+Y(b[1])+'" r="6" style="fill:var(--surface-1);stroke:var(--brand);stroke-width:2.5"/><circle cx="'+X(a[0])+'" cy="'+Y(a[1])+'" r="6" style="fill:var(--text-primary)"/><text x="'+Math.max(m,Math.min(W-m,X(a[0])))+'" y="'+(Y(a[1])+(W<500&&d.nome==='Glaura'?-20:baixo?23:-13))+'" text-anchor="middle">'+d.nome+'</text>';}).join('')+
  '<line x1="'+X(-15)+'" x2="'+X(-10)+'" y1="'+(H-12)+'" y2="'+(H-12)+'" style="stroke:var(--text-primary);stroke-width:2"/><text x="'+X(-15)+'" y="'+(H-20)+'">5 km</text>';}
function init(){
 botoes('hmB2',L88.map(function(l){return l[0];}),v88);v88(0);corte(55);
 $('hmR').addEventListener('input',function(){corte(+this.value);});
 var v=$('hmV2'),ativo=false,mv=function(e){var r=v.getBoundingClientRect();corte((e.clientX-r.left)/r.width*100);};
 v.addEventListener('pointerdown',function(e){ativo=true;try{v.setPointerCapture(e.pointerId);}catch(x){}mv(e);});v.addEventListener('pointermove',function(e){if(ativo)mv(e);});
 ['pointerup','pointercancel'].forEach(function(t){v.addEventListener(t,function(){ativo=false;});});
 S.querySelectorAll('[data-hm]').forEach(function(a){a.addEventListener('click',function(e){e.preventDefault();$(a.dataset.hm).scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});});});
 var q=quadrado();window.addEventListener('resize',function(){if(quadrado()!==q){q=!q;v88([].findIndex.call($('hmB2').children,function(b){return b.getAttribute('aria-pressed')==='true';}));}});
 fetch('dados/mapas_historicos.json?v=1').then(function(r){if(!r.ok)throw 0;return r.json();}).then(function(j){D=j['1779'].lugares;
  D.forEach(function(l){var m=document.createElement('i');m.style.left=l.det[0]+'%';m.style.top=l.det[1]+'%';$('hmV1').firstElementChild.appendChild(m);});
  botoes('hmB1',['Ver tudo'].concat(D.map(function(l){return L79[l.nome][0]||l.nome;})),v79);v79(1);new ResizeObserver(erro).observe($('hmErro'));erro();
 }).catch(function(){feito=0;$('hmT1').textContent='Não foi possível carregar os lugares do mapa. Recarregue a página.';});}
function check(){if(!feito&&S.classList.contains('on')){feito=1;init();}}
new MutationObserver(check).observe(S,{attributes:true,attributeFilter:['class']});check();
})();
