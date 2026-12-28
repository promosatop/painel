/* Tema "Quem decide sobre o território". Lê dados/conselhos_reunioes.csv e dados/audiencias_licenciamento.csv.
   Mostra entidades, nunca nomes de conselheiros nem a presença de cada um. */
(function(){
var V=document.getElementById('v-decisoes');if(!V)return;
var U='https://www.ouropreto.mg.gov.br/transparencia/conselho/',R,A,feito=0;
var C=[
{n:'Codema',f:'Meio ambiente',id:'0470',q:'última sexta-feira do mês, 14h',m:'Mandato até 03/07/2028.',
 g:'Secretarias de Meio Ambiente, Saúde e Obras, agência reguladora (Arseop), Câmara, instituições federais de ensino e um órgão ambiental estadual ou federal',s:'quatro entidades ambientais, duas vagas da federação de associações de moradores (Famop) e a associação comercial (Aceop)',
 a:['Aprovou o Plano da Mata Atlântica (28/03/2025).','Discutiu projetos da Vale nas barragens Forquilha III e V e uma linha de transmissão de 500 kV.','Em 08/10/2024, a maioria votou contra um projeto da HG Mineração no Botafogo. A votação foi declarada nula, porque o conselho não tem competência para licenciar.','O fundo ambiental reserva R$ 200 mil por ano e apoiou 26 projetos de 2021 ao primeiro semestre de 2026.'],
 o:'A lei municipal prevê reuniões mensais. Não encontramos nenhuma entre 30/01 e 31/07/2026, período de troca de mandato.',x:'<a href="https://www.ouropreto.mg.gov.br/meioambiente/arquivos/Relatorio-de-atividades-CODEMA-2024-a-2026.pdf" target="_blank" rel="noopener">Relatório 2024 a 2026 (PDF)</a>'},
{n:'Compurb',f:'Política urbana',id:'0478',q:'última quinta-feira do mês, 14h',m:'Mandato até 18/12/2027.',
 g:'Secretarias de Desenvolvimento Urbano, Meio Ambiente e Obras, Câmara, Iphan e UFOP ou IFMG',s:'duas vagas da Famop (Sede e distritos), Aceop, conselhos de engenharia ou arquitetura e duas associações de habitação ou urbanismo',
 a:['As atas publicadas em 2026 trazem ao menos 23 Estudos de Impacto de Vizinhança.','Em 26/02/2026, aprovou o da CSN Mineração, em Miguel Burnier, com condições como ampliar o monitoramento de ruído e de ar e criar um canal de denúncias.','Também aprovou o da RGA Mineral, em Antônio Pereira, com limite de 40 mil toneladas por ano.'],o:'É o que se reúne com mais regularidade entre os cinco.'},
{n:'Comusa',f:'Saneamento',id:'0483',q:'segunda quinta-feira do mês, 10h30',m:'Mandato até 10/07/2028.',
 g:'Secretarias de Meio Ambiente, Obras e Saúde, UFOP, IFMG, Câmara e a empresa de saneamento',s:'Famop, ambientalistas, catadores, Aceop e os comitês dos rios Doce, das Velhas e Paraopeba',
 a:['Aprovou a revisão do Plano Municipal de Saneamento Básico (18/09/2026).','Discutiu a troca de controle da Saneouro, a tarifa e os hidrômetros (24/02/2026).'],o:'Quatro reuniões não aconteceram por falta de quórum desde novembro de 2025.'},
{n:'Compatri',f:'Patrimônio cultural',id:'0480',q:'primeira quarta-feira do mês, 9h',m:'Novo mandato desde 17/12/2026.',
 g:'Cultura e Turismo (duas vagas), Obras, Meio Ambiente, Iepha, Iphan, Faop e UFOP ou IFMG',s:'entidades de preservação (duas), Famop (duas), entidade cultural, guias de turismo, Aceop e Arquidiocese de Mariana',
 a:['Analisou o dossiê do modo de fazer em pedra-sabão de Santa Rita (06/05/2026).','Discutiu o tombamento da Capela de Santa Quitéria e a reforma do Cine Vila Rica (04/02/2026).','Recebeu o aviso do início do tombamento do núcleo urbano de Glaura (15/04/2026).'],o:'Última ata encontrada: 17/06/2026.'},
{n:'Defesa Civil',f:'Riscos e desastres (Comdec, consultivo)',id:'0467',q:'terceira quinta-feira do mês, 14h',m:'Mandato até 20/03/2027.',
 g:'Segurança e Trânsito, Obras, Desenvolvimento Social, Câmara, Bombeiros e Polícia Militar',s:'duas vagas da Famop, três organizações da sociedade civil e uma das indústrias de mineração',
 a:['Aprovou o regimento interno, com reuniões a cada dois meses (12/06/2025).'],o:'Só encontramos o registro de duas convocações, e uma não teve quórum.'}];
function $(i){return document.getElementById(i);}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return '&#'+c.charCodeAt(0)+';';});}
function br(d){return d.split('-').reverse().join('/');}
function get(f){return fetch('dados/'+f,{cache:'no-cache'}).then(function(r){if(!r.ok)throw new Error(f);return r.text();}).then(parseCSV).then(function(L){return L.map(function(o){return Object.keys(o).map(function(k){return o[k];});});});}
function desenhar(){
/* calendário do topo */
var W=640,x0=4,pw=17.4,rh=78,s='';
[2024,2025,2026].forEach(function(a,i){var x=x0+i*(12*pw+6);s+='<text x="'+x+'" y="18" class="a">'+a+'</text>';});
C.forEach(function(c,r){var y=30+r*rh;s+='<text x="'+x0+'" y="'+(y+20)+'" class="c">'+c.n+'</text>';
 for(var k=0;k<36;k++)s+='<rect x="'+(x0+k*pw+Math.floor(k/12)*6)+'" y="'+(y+68)+'" width="'+(pw-3)+'" height="1.5" fill="#fdf4e0" opacity=".28"/>';
 var ct={};R.filter(function(m){return m[0]===c.n;}).forEach(function(m){var k=(+m[1].slice(0,4)-2024)*12+(+m[1].slice(5,7)-1);var j=ct[k]=(ct[k]||0)+1;
  var cx=x0+k*pw+Math.floor(k/12)*6+(pw-3)/2,cy=y+59-(j-1)*14.5,n=m[2]!=='realizada';
  s+='<circle cx="'+cx+'" cy="'+cy+'" r="'+(n?5.2:6.2)+'" '+(n?'fill="none" stroke="#ffd27a" stroke-width="2"':'fill="#ffd27a"')+'><title>'+c.n+', '+br(m[1])+': '+m[2]+'</title></circle>';});});
var v=$('qdCal');v.setAttribute('viewBox','0 0 '+W+' '+(30+5*rh));v.innerHTML='<style>.a{font:600 14px Inter,system-ui,sans-serif;fill:#e3dac6}.c{font:600 18px "Source Serif 4",Georgia,serif;fill:#fdf4e0}@media(max-width:640px){.a{font-size:24px}.c{font-size:27px}}</style>'+s;
v.setAttribute('aria-label','Calendário das reuniões de cinco conselhos, de 2024 a 2026; a lista por data está na parte Conselhos');
/* conselhos */
var nr=R.filter(function(m){return m[2]==='realizada';}).length,nq=R.length-nr;
$('qdH').textContent='Desde 2024, '+nq+' reuniões não aconteceram por falta de quórum';
$('qdCo').innerHTML=C.map(function(c){var M=R.filter(function(m){return m[0]===c.n;});
 return '<div class="card"><h3>'+c.n+'</h3><p class="sub">'+c.f+' · reunião prevista: '+c.q+'</p><div class="qd-an">'+['2024','2025','2026'].map(function(a){var L=M.filter(function(m){return m[1].slice(0,4)===a;}),r=L.filter(function(m){return m[2]==='realizada';}).length,q=L.length-r;
  return '<b>'+a+'</b><span class="p">'+L.map(function(m){return '<i'+(m[2]==='realizada'?'':' class="n"')+' title="'+br(m[1])+': '+m[2]+'"></i>';}).join('')+'</span><span class="t">'+(L.length?r+(r===1?' reunião':' reuniões')+(q?', '+q+' sem quórum':''):'sem registro')+'</span>';}).join('')+'</div><p>'+c.o+'</p>'+
  '<details open><summary>O que passou por ele</summary><ul class="pt-list">'+c.a.map(function(t){return '<li>'+t+'</li>';}).join('')+'</ul></details><details><summary>Quem tem assento</summary><p><b>Poder público:</b> '+c.g+'.</p><p><b>Sociedade:</b> '+c.s+'.</p><p>'+c.m+'</p></details>'+
  '<div class="src"><span><a href="'+U+c.id+'" target="_blank" rel="noopener">Página do conselho</a>'+(c.x?' · '+c.x:'')+'</span></div></div>';}).join('')+
 '<div class="card"><h3>Quer participar?</h3><p>Se você faz parte de uma associação de moradores, a Famop tem vaga nos cinco conselhos. Entidades ambientais, culturais e comerciais também têm.</p><p>Antes de ir a uma reunião, confirme a data, o local e se ela é aberta ao público: o contato está na página de cada conselho.</p><p style="color:var(--text-secondary)">Círculo cheio: reunião realizada. Círculo vazio: sem quórum.</p></div>';
$('qdRe').innerHTML=R.slice().sort(function(a,b){return a[1]<b[1]?1:-1;}).map(function(m){return '<tr><td>'+br(m[1])+'</td><td>'+m[0]+'</td><td>'+(m[2]==='realizada'?'Realizada':'Sem quórum')+'</td></tr>';}).join('');
/* audiências */
var G=[['sem','Sem pedido',['Sem pedido']],['rea','Realizada',['Realizada']],['and','Pedida ou marcada',['Pedida','Marcada']],['nao','Não realizada',['Não realizada']]],F='';
function g(a){return G.filter(function(x){return x[2].indexOf(a[5])>=0;})[0][0];}
$('qdWf').innerHTML=A.map(function(a,i){return '<button type="button" class="q-'+g(a)+'" data-i="'+i+'" title="'+esc(a[1])+': '+a[5]+'" aria-label="'+esc(a[1])+': '+a[5]+'"></button>';}).join('');
$('qdFl').innerHTML='<button type="button" data-f="" aria-pressed="true">Todos: 42</button>'.replace('42',A.length)+G.map(function(x){return '<button type="button" data-f="'+x[0]+'" aria-pressed="false"><i class="q-'+x[0]+'"></i>'+x[1]+': '+A.filter(function(a){return g(a)===x[0];}).length+'</button>';}).join('');
$('qdAu').innerHTML=A.map(function(a,i){return '<tr id="qda'+i+'" data-g="'+g(a)+'"><td><a href="https://sistemas.meioambiente.mg.gov.br/licenciamento/site/view-audiencia?id='+a[0]+'" target="_blank" rel="noopener">'+esc(a[1])+'</a><small>Classe '+a[4]+' · processo '+a[2]+'</small></td><td><span class="s"><i class="q-'+g(a)+'"></i>'+a[5]+'</span>'+(a[8]?'<small>'+esc(a[8])+'</small>':'')+'</td><td>até '+a[6]+'</td><td>'+esc(a[7])+'</td></tr>';}).join('');
function filtra(f){F=f;[].forEach.call($('qdFl').children,function(b){b.setAttribute('aria-pressed',b.dataset.f===f?'true':'false');});
 A.forEach(function(a,i){var on=!f||g(a)===f;$('qda'+i).hidden=!on;$('qdWf').children[i].classList.toggle('of',!on);});}
$('qdFl').addEventListener('click',function(e){var b=e.target.closest('button');if(b)filtra(b.dataset.f);});
$('qdWf').addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;var i=b.dataset.i,t=$('qda'+i),l=$('qdLs');if(t.hidden)filtra('');
 [].forEach.call(document.querySelectorAll('.qd-au tr.sel'),function(x){x.classList.remove('sel');});t.classList.add('sel');
 l.scrollTop+=t.getBoundingClientRect().top-l.getBoundingClientRect().top-50;});
}
function ver(){if(feito||!V.classList.contains('on'))return;feito=1;
 Promise.all([get('conselhos_reunioes.csv'),get('audiencias_licenciamento.csv')]).then(function(d){R=d[0];A=d[1];desenhar();}).catch(function(e){console.error(e);feito=0;
  $('qdCo').innerHTML=$('qdWf').innerHTML='<p class="sub">Não foi possível carregar agora. Tente recarregar a página.</p>';});}
new MutationObserver(ver).observe(V,{attributes:true,attributeFilter:['class']});ver();
})();
