/* Mapa > A história dos mapas: mapas antigos ampliáveis, planta de 1888 sobre a imagem de hoje e gráfico do erro de 1779.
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
// mapas do Arquivo Público Mineiro: [botão, ponto (% da imagem), ampliação, título, texto]
var APM={
 '1800':[3120/950,[['Planta inteira',null,1,'Uma vila comprida','As casas seguem os caminhos, de Cabeças ao Taquaral, à direita. A seta do norte aponta para o alto, à direita.'],
  ['Praça',[32.2,71],3.2,'A praça e o palácio','O “Palacio” e os quartéis da cavalaria ficam junto da “Praça”. É a atual Praça Tiradentes.'],
  ['Pilar',[19.6,74],3.2,'Pilar','A matriz tem o número 7, “Pilar do Ouro Preto”. A legenda também marca chafarizes, com a letra “a”.'],
  ['Morro Santana',[59.5,42],3.2,'“S. Anna do Morro”','Dezenas de casas soltas em volta da capela. É o arraial que a planta de 1888 deixou de fora.'],
  ['Piedade',[69.5,50],3.2,'“Piedade”','A capela e um punhado de casas no alto do morro, acima da estrada das Lajes.'],
  ['Forca',[15.1,9],3.2,'A forca','Um triângulo pequeno, isolado, com a palavra “Forca”. Fica acima do caminho das Cabeças.']]],
 '1904':[2101/2116,[['Mapa inteiro',null,1,'Um quadrado de 6.600 metros','A sesmaria é a terra que a Coroa concedeu à vila. O mapa a desenha como um quadrado de 43,56 km², com a cidade no meio.'],
  ['Cidade',[49,49.5],3,'As minas encostam nas casas','“Palacio Mine” e “Paschoal Mines” ficam ao lado das ruas do Centro e de Antônio Dias.'],
  ['Água Limpa',[35.2,35],3,'“Velloso Mines”','A mina do Veloso, em Água Limpa, perto das antigas caixas de mineração que a planta de 1888 também mostra.'],
  ['Ouro Podre',[49,41],3,'“Ouro Podre” e “Pelucia”','Duas minas no caminho que sobe para São Sebastião.'],
  ['Morro Santana',[76,42],3,'“S. Anna”','Só o nome e os caminhos. As casas que a planta de cerca de 1800 desenhou não aparecem.'],
  ['Ferrovia',[22,64],3,'“Central of Brazil Railway”','A linha acompanha o Rio Funil e ainda termina na estação de Ouro Preto.']]],
 '1939':[2916/2195,[['Mapa inteiro',null,1,'O município e dez plantas','No centro, o município com curvas de nível. Em volta, uma planta da cidade e uma de cada vila.'],
  ['Sede',[15,12.6],3.2,'A cidade em 1939','Duas linhas tracejadas separam o perímetro urbano do suburbano. A ferrovia já segue para Mariana.'],
  ['Amarantina',[90.5,16],3.2,'“Amarante”','Amarantina, com outro nome, desenhada ao longo da estrada e do rio.'],
  ['Glaura',[88.7,83],3.2,'“Casa Branca”','Glaura ainda tinha o nome que aparece no mapa de 1779.'],
  ['Miguel Burnier',[11.9,88],3.2,'“São Julião”','O distrito aparece como São Julião. “Burnier” é só o nome da estação, no mapa do meio.'],
  ['Ouro Branco',[47.6,57.5],3.2,'Ouro Branco ainda fazia parte','Era vila de Ouro Preto. Hoje é outro município.']]],
 '1962':[1974/1959,[['Folha inteira',null,1,'O relevo a cada dez metros','Cada linha fina liga pontos da mesma altitude. A folha pega o lado oeste da cidade e vai além de Lavras Novas.'],
  ['Centro',[93,6],3.2,'A cidade cortada pela margem','A folha termina no meio do Centro. O resto está em outra folha da mesma coleção.'],
  ['Saramenha',[83.8,18.3],3.2,'Saramenha','Galpões grandes, ruas e casas junto à ferrovia.'],
  ['Morro do Cruzeiro',[93,16],3.2,'Morro do Cruzeiro','Caminhos de terra e poucas casas, onde hoje fica o campus da UFOP.'],
  ['Rodrigo Silva',[9.2,35.5],3.2,'Rodrigo Silva','O povoado na linha da Central do Brasil.'],
  ['Lavras Novas',[82,85],3.2,'Lavras Novas','Uma rua de casas entre as serras. No mapa de 1779, o lugar aparecia a 4,4 km da posição certa.']]]};
function vAPM(a,i){var c=APM[a],l=c[1][i],v=$('hmV'+a),q=quadrado();marca('hmB'+a,i);foco(v,c[0],q&&c[0]>1.2,l[1],l[1]?l[2]*(q?.8:1):1);$('hmT'+a).textContent=l[3];$('hmS'+a).textContent=l[4];}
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
function foco(v,r,q,p,z){ // r: largura/altura da imagem; q: quadro quadrado, com a imagem na altura toda; p: ponto (%); z: ampliação
 v.querySelectorAll('.hm-z').forEach(function(e){e.style.width=q?100*r+'%':'';e.style.right=q?'auto':'';p=p||[50,50];
  var W=q?r:1,lim=function(x,t){return Math.min(0,Math.max(1-t*z,x));},x=lim(.5-p[0]/100*W*z,W),y=lim(.5-p[1]/100*z,1);
  e.style.transform='translate('+x/W*100+'%,'+y*100+'%) scale('+z+')';});}
function v88(i){var l=L88[i],q=quadrado();marca('hmB2',i);foco($('hmV2'),2600/1261,q,l[1],i?(q?1.7:2.6):1);
 $('hmT2').textContent=l[2];$('hmS2').textContent=l[3];}
function corte(x){x=Math.max(0,Math.min(100,x));$('hmV2').style.setProperty('--x',x+'%');$('hmR').value=x;}
function erro(){var s=$('hmErro'),W=s.clientWidth;if(!W||!D)return;var x0=-16,x1=16,y0=-16.5,y1=8.5,k=W/(x1-x0),H=k*(y1-y0),X=function(x){return (x-x0)*k;},Y=function(y){return (y1-y)*k;};
 s.setAttribute('viewBox','0 0 '+W+' '+H);s.style.height=H+'px';
 s.innerHTML=D.map(function(d){var a=d.hoje,b=d.em1779,m=d.nome.length*3.9,baixo=b[1]>a[1];
  return '<line x1="'+X(a[0])+'" y1="'+Y(a[1])+'" x2="'+X(b[0])+'" y2="'+Y(b[1])+'" style="stroke:var(--brand);stroke-width:2"/><circle cx="'+X(b[0])+'" cy="'+Y(b[1])+'" r="6" style="fill:var(--surface-1);stroke:var(--brand);stroke-width:2.5"/><circle cx="'+X(a[0])+'" cy="'+Y(a[1])+'" r="6" style="fill:var(--text-primary)"/><text x="'+Math.max(m,Math.min(W-m,X(a[0])))+'" y="'+(Y(a[1])+(W<500&&d.nome==='Glaura'?-20:baixo?23:-13))+'" text-anchor="middle">'+d.nome+'</text>';}).join('')+
  '<line x1="'+X(-15)+'" x2="'+X(-10)+'" y1="'+(H-12)+'" y2="'+(H-12)+'" style="stroke:var(--text-primary);stroke-width:2"/><text x="'+X(-15)+'" y="'+(H-20)+'">5 km</text>';}
function init(){
 botoes('hmB2',L88.map(function(l){return l[0];}),v88);v88(0);corte(55);
 Object.keys(APM).forEach(function(a){botoes('hmB'+a,APM[a][1].map(function(l){return l[0];}),function(i){vAPM(a,i);});vAPM(a,0);});
 $('hmR').addEventListener('input',function(){corte(+this.value);});
 var v=$('hmV2'),ativo=false,mv=function(e){var r=v.getBoundingClientRect();corte((e.clientX-r.left)/r.width*100);};
 v.addEventListener('pointerdown',function(e){ativo=true;try{v.setPointerCapture(e.pointerId);}catch(x){}mv(e);});v.addEventListener('pointermove',function(e){if(ativo)mv(e);});
 ['pointerup','pointercancel'].forEach(function(t){v.addEventListener(t,function(){ativo=false;});});
 S.querySelectorAll('[data-hm]').forEach(function(a){a.addEventListener('click',function(e){e.preventDefault();$(a.dataset.hm).scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});});});
 var q=quadrado();window.addEventListener('resize',function(){if(quadrado()!==q){q=!q;var at=function(id){return [].findIndex.call($(id).children,function(b){return b.getAttribute('aria-pressed')==='true';});};v88(at('hmB2'));Object.keys(APM).forEach(function(a){vAPM(a,at('hmB'+a));});}});
 fetch('dados/mapas_historicos.json?v=1').then(function(r){if(!r.ok)throw 0;return r.json();}).then(function(j){D=j['1779'].lugares;
  D.forEach(function(l){var m=document.createElement('i');m.style.left=l.det[0]+'%';m.style.top=l.det[1]+'%';$('hmV1').firstElementChild.appendChild(m);});
  botoes('hmB1',['Ver tudo'].concat(D.map(function(l){return L79[l.nome][0]||l.nome;})),v79);v79(1);new ResizeObserver(erro).observe($('hmErro'));erro();
 }).catch(function(){feito=0;$('hmT1').textContent='Não foi possível carregar os lugares do mapa. Recarregue a página.';});}
function check(){if(!feito&&S.classList.contains('on')){feito=1;init();}}
new MutationObserver(check).observe(S,{attributes:true,attributeFilter:['class']});check();
})();
