/* Identidade visual por tema (site e Instagram): cor + ícone. A cor marca a moldura (menu, títulos, grupos do mapa), nunca os dados. */
(function(){
var I={
 agua:'<path d="M12 3c0 0-6 7-6 11a6 6 0 0 0 12 0c0-4-6-11-6-11z"/>',
 vegetacao:'<path d="M5 19c0-8 5.5-14 15-14 0 9.5-6 15-15 15z"/><path d="M5 20l8-8"/>',
 atrativos:'<path d="M3 20l6-11 4 6 2.5-3.5L21 20z"/><path d="M9 9V4"/>',
 mineracao:'<path d="M14 10L4 20"/><path d="M6 6c4-3 10-3 14 2-4-1-8 0-11 2z"/>',
 licenciamento:'<path d="M6 3h9l4 4v14H6z"/><path d="M9.5 14l2 2 4-4"/><path d="M9.5 8h4"/>',
 riscos:'<path d="M12 4l9.5 16h-19z"/><path d="M12 10v4.5"/><path d="M12 17.2v.3"/>',
 urbanizacao:'<path d="M3 21h18"/><path d="M5 21V10l5-3v14"/><path d="M10 21V4h7v17"/><path d="M17 21v-9h3v9"/>',
 patrimonio:'<path d="M3 10l9-6 9 6z"/><path d="M5 21h14"/><path d="M7 10v11M12 10v11M17 10v11"/>',
 arqueologia:'<path d="M4 21h16"/><path d="M6 21V9l3-3v15"/><path d="M18 21v-8l-3-3v11"/><path d="M9 13h6"/>',
 espeleologia:'<path d="M2 20h20"/><path d="M3 20C3 10 7 4 12 4s9 6 9 16"/><path d="M8 20c0-5 1.5-8 4-8s4 3 4 8"/>',
 populacao:'<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6"/><path d="M16 5.5a2.5 2.5 0 0 1 0 5"/><path d="M17 14c2.5.5 4 2.5 4 6"/>',
 economia:'<path d="M4 20V13M10 20V9M16 20V5"/><path d="M2 20h20"/>',
 participacao:'<path d="M4 5h16v11H10l-5 4v-4H4z"/>',
 energia:'<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
 biodiversidade:'<path d="M12 20c-4-3-7-6-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 4-3 7-7 10z"/><path d="M12 9v11"/>',
 ar:'<path d="M3 8h11a3 3 0 1 0-3-3"/><path d="M3 12h16a3 3 0 1 1-3 3"/><path d="M3 16h7"/>',
 saude:'<path d="M12 20S4 15 4 9a4 4 0 0 1 8-1.5A4 4 0 0 1 20 9c0 6-8 11-8 11z"/><path d="M12 9.5v5M9.5 12h5"/>',
 seguranca:'<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
 desigualdade:'<path d="M12 4v16M8 20h8M5 7l14-2"/><path d="M5 7l-3 7a3 3 0 0 0 6 0z"/><path d="M19 5l-3 7a3 3 0 0 0 6 0z"/>',
 qualidade:'<circle cx="12" cy="12" r="9"/><path d="M8 14c1 1.7 2.4 2.5 4 2.5s3-.8 4-2.5"/><path d="M9 9.5v.3M15 9.5v.3"/>',
 diversificacao:'<path d="M12 3a9 9 0 1 0 9 9h-9z"/><path d="M16 3.2A9 9 0 0 1 20.8 8H16z"/>',
 financas:'<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.1M18 12h.1"/>',
 bairros:'<path d="M2 12l6-5 6 5"/><path d="M4 11v9h8v-9"/><path d="M13 8l3-3 6 5"/><path d="M20 9v11h-8"/>',
 municipio:'<path d="M4 7l5-3 6 2 5-2v13l-5 3-6-2-5 2z"/><path d="M9 4v14M15 6v14"/>',
 distritos:'<path d="M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
 bacias:'<path d="M3 7c3-3 6 3 9 0s6 3 9 0"/><path d="M3 12c3-3 6 3 9 0s6 3 9 0"/><path d="M3 17c3-3 6 3 9 0s6 3 9 0"/>',
 clima:'<path d="M7 13a4 4 0 0 1 .6-7.9A5 5 0 0 1 17 7a3 3 0 0 1 .5 6"/><path d="M4 17h13M8 21h12"/>',
 educacao:'<path d="M12 6c-2.5-1.6-5.5-2-9-2v14c3.5 0 6.5.4 9 2 2.5-1.6 5.5-2 9-2V4c-3.5 0-6.5.4-9 2z"/><path d="M12 6v14"/>',
 decisoes:'<path d="M4 20h16M6 20v-8M10 20v-8M14 20v-8M18 20v-8M3 12h18L12 4z"/>',
 campo:'<path d="M12 21V10"/><path d="M12 13c0-4-2.5-6-7-6 0 4 2.5 6 7 6z"/><path d="M12 10c0-4 2.5-6.5 7-6.5 0 4.5-2.5 6.5-7 6.5z"/><path d="M4 21h16"/>',
 marca:'<circle cx="12" cy="12" r="8"/><path d="M8 12h8M12 8v8"/>'};
var T={
 agua:{c:'#1F6FB2',n:'Água e saneamento'},vegetacao:{c:'#2E7D32',n:'Vegetação e conservação'},atrativos:{c:'#0A787A',n:'Atrativos naturais'},
 mineracao:{c:'#9A5B1E',n:'Mineração'},licenciamento:{c:'#4A5A8C',n:'Licenciamento ambiental'},riscos:{c:'#B83A1E',n:'Riscos e desastres'},urbanizacao:{c:'#6A4C9C',n:'Urbanização e território'},
 patrimonio:{c:'#8E2B4A',n:'Patrimônio cultural'},arqueologia:{c:'#8A5A2B',n:'Arqueologia'},espeleologia:{c:'#5B3A8C',n:'Espeleologia'},populacao:{c:'#A8326E',n:'População e desigualdade'},economia:{c:'#946000',n:'Economia e finanças'},
 participacao:{c:'#C2531B',n:'Participação'},energia:{c:'#8A5F00',n:'Energia e emissões'},biodiversidade:{c:'#3C7A3A',n:'Flora e fauna'},ar:{c:'#3E6E8E',n:'Qualidade do ar'},clima:{c:'#2F6480',n:'Clima'},educacao:{c:'#23695A',n:'Educação'},decisoes:{c:'#35566F',n:'Quem decide'},campo:{c:'#4F6B1F',n:'Campo e alimentação'}};
/* aba do site -> tema visual */
var VIEW={clima:'clima',educacao:'educacao',municipio:'urbanizacao',bairros:'urbanizacao',distritos:'urbanizacao',bacias:'agua',saneamento:'agua',vegetacao:'vegetacao',biodiversidade:'biodiversidade',energia:'energia',ar:'ar',atrativos:'atrativos',mineracao:'mineracao',licenciamento:'licenciamento',decisoes:'decisoes',campo:'campo',riscos:'riscos',urbanizacao:'urbanizacao',patrimonio:'patrimonio',arqueologia:'arqueologia',espeleologia:'espeleologia',
 populacao:'populacao',desigualdade:'populacao',qualidade:'populacao',saude:'populacao',seguranca:'populacao',economia:'economia',financas:'economia',diversificacao:'economia',participe:'participacao'};
function svg(k,cls){return '<svg class="'+(cls||'tc-ic')+'" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+(I[k]||I.marca)+'</svg>';}
window.PSAT_TEMAS={T:T,svg:svg,VIEW:VIEW};
var css='.tc-ic{width:1.05em;height:1.05em;vertical-align:-.15em;flex:none}'
 +'.tm button .tc-ic{margin-right:6px}'
 +'section.view h2.tc-h{display:flex;align-items:center;gap:12px}section.view h2.tc-h .tc-ic{color:var(--tc);width:1.5em;height:1.5em;padding:.32em;box-sizing:border-box;border-radius:10px;background:color-mix(in srgb,var(--tc) 14%,transparent)}'
 +'details.wg-g{padding-left:0}details.wg-g>summary{color:var(--tc,var(--brand-ink))!important}details.wg-g>summary .tc-ic{margin-right:6px}'
 +'details.wg-g>summary>span{display:flex;align-items:center}';
Object.keys(T).forEach(function(k){css+='.tc-'+k+'{--tc:'+T[k].c+'}';});
/* no tema escuro, clareia as cores para manter contraste */
css+='.tm-menu .tc-arqueologia{--tc:#c99a68}.tm-menu .tc-espeleologia{--tc:#b79ae6}[data-theme="dark"] .tc-arqueologia{--tc:#c99a68}[data-theme="dark"] .tc-espeleologia{--tc:#b79ae6}';
css+='.tm-menu .tc-campo,[data-theme="dark"] .tc-campo{--tc:#a9c66a}.tm-menu .tc-decisoes,[data-theme="dark"] .tc-decisoes{--tc:#8fb6d2}.tm-menu .tc-educacao,[data-theme="dark"] .tc-educacao{--tc:#74c2ae}.tm-menu .tc-clima,[data-theme="dark"] .tc-clima{--tc:#7fb4cf}.tm-menu .tc-licenciamento,[data-theme="dark"] .tc-licenciamento{--tc:#9aabdf}';
css+='.tm-menu .tc-agua{--tc:#6aa9e0}.tm-menu .tc-vegetacao{--tc:#6cc070}.tm-menu .tc-atrativos{--tc:#4fc3c4}.tm-menu .tc-mineracao{--tc:#d79a5a}.tm-menu .tc-riscos{--tc:#ef7a5c}.tm-menu .tc-urbanizacao{--tc:#a98fd8}.tm-menu .tc-patrimonio{--tc:#d77897}.tm-menu .tc-populacao{--tc:#e077ac}.tm-menu .tc-economia{--tc:#e0a63a}.tm-menu .tc-energia{--tc:#e0b44a}.tm-menu .tc-biodiversidade{--tc:#7fcf7a}.tm-menu .tc-ar{--tc:#7fb0d0}.tm-menu .tc-participacao{--tc:#f08a55}';
css+='[data-theme="dark"] .tc-ar{--tc:#7fb0d0}[data-theme="dark"] .tc-energia{--tc:#e0b44a}[data-theme="dark"] .tc-biodiversidade{--tc:#7fcf7a}[data-theme="dark"] .tc-agua{--tc:#6aa9e0}[data-theme="dark"] .tc-vegetacao{--tc:#6cc070}[data-theme="dark"] .tc-atrativos{--tc:#4fc3c4}[data-theme="dark"] .tc-mineracao{--tc:#d79a5a}[data-theme="dark"] .tc-riscos{--tc:#ef7a5c}[data-theme="dark"] .tc-urbanizacao{--tc:#a98fd8}[data-theme="dark"] .tc-patrimonio{--tc:#d77897}[data-theme="dark"] .tc-populacao{--tc:#e077ac}[data-theme="dark"] .tc-economia{--tc:#e0a63a}[data-theme="dark"] .tc-participacao{--tc:#f08a55}';
var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
function aplicar(){
 Object.keys(VIEW).forEach(function(v){var k=VIEW[v],ic=I[v]?v:k; // ícone próprio do tema, quando há; a cor é a do grupo visual
  document.querySelectorAll('.tm [data-v="'+v+'"]').forEach(function(b){if(b.querySelector('.tc-ic'))return;b.classList.add('tc-'+k);b.insertAdjacentHTML('afterbegin',svg(ic));b.querySelector('.tc-ic').style.color='var(--tc)';});
  document.querySelectorAll('.in-t[data-goto="'+v+'"]').forEach(function(b){if(b.querySelector('.tc-ic'))return;b.classList.add('tc-'+k);b.insertAdjacentHTML('afterbegin',svg(ic));});
  var h=document.querySelector('#v-'+v+' > h2, #v-'+v+' .id-topo h2, #v-'+v+' .qd-topo h2');if(h&&!h.classList.contains('tc-h')){h.classList.add('tc-h','tc-'+k);h.insertAdjacentHTML('afterbegin',svg(ic));}});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',aplicar);else aplicar();
})();
