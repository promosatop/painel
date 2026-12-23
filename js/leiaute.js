/* Leiaute das páginas de tema: preenche as linhas da grade sem deixar vãos e recolhe blocos longos no celular. */
(function(){
/* Grade de 6 colunas: três cartões por linha; quando sobra um, os quatro últimos viram dois a dois; quando sobram dois, cada um ocupa metade.
   Cartões de largura total (.fig1 ou grid-column:1/-1) separam os trechos. Entre 861 e 1179 px são duas colunas, e o último cartão ímpar ocupa a linha. */
function trecho(l){var n=l.length,r=n%3,m=r===0?0:(r===2?2:(n===1?1:4));
 l.forEach(function(c,i){var fim=i>=n-m;c.classList.add(!fim?'gx-3':(m===1?'gx-1':'gx-2'));if(n%2&&i===n-1)c.classList.add('gx-u');});}
function grade(g){if(g.style.gridTemplateColumns||g.classList.contains('bs-grid')||g.parentElement.closest('.card'))return;
 var l=[];g.classList.add('gx');
 [].forEach.call(g.children,function(c){if(c.hidden||c.style.display==='none')return;
  if(c.classList.contains('fig1')||c.style.gridColumn){c.classList.add('gx-1');trecho(l);l=[];}else l.push(c);});
 trecho(l);}
document.querySelectorAll('section.view .grid.g2').forEach(grade);

/* Blocos .rc: no celular começam fechados, só com o título; no computador nada muda. */
function mudar(c,abre){c.classList.toggle('ab',abre);c.querySelector('.rc-b').setAttribute('aria-expanded',abre);}
document.querySelectorAll('.rc').forEach(function(c){var h=c.querySelector('h3'),b=document.createElement('button');
 b.type='button';b.className='rc-b';b.setAttribute('aria-expanded','false');b.setAttribute('aria-label',h.textContent.trim());
 b.addEventListener('click',function(){mudar(c,!c.classList.contains('ab'));});h.insertAdjacentElement('afterend',b);});
window.recolher=function(el,abre){var c=el.closest('.rc');if(c&&c.querySelector('.rc-b'))mudar(c,abre);};
if(window.redrawVisible)redrawVisible();
})();
