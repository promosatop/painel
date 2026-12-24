/* Medições de água e ar tiradas dos estudos do licenciamento (dados/medicoes_estudos.csv).
   Aparecem em Qualidade do ar (#arEstudos) e em Rios e bacias (#baEstudos). */
(function(){
var SLA='https://ecosistemas.meioambiente.mg.gov.br/sla-ui/#/acesso-visitante',pedido=null;
function $(i){return document.getElementById(i);}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return '&#'+c.charCodeAt(0)+';';});}
function n(v){return parseFloat(String(v).replace(/[< ]/g,'').replace(/\.(?=\d{3})/g,'').replace(',','.'));}
function f(v){return v.indexOf('<')>=0?v.replace(/ /g,''):n(v).toLocaleString('pt-BR',{maximumFractionDigits:3});}
function proc(p){return '<a href="'+SLA+'" target="_blank" rel="noopener">processo '+esc(p)+'</a>';}
function fonte(r){return proc(r.processo)+' (busque o número no SLA), '+esc(r.documento)+', p. '+esc(r.pagina_pdf)+' do PDF';}
function barra(l,lim,max){return l.map(function(r){return '<div class="lic-row"><span>'+esc(r[0])+'</span><span class="lic-trk"><i style="width:'+n(r[1])/max*100+'%"></i><u style="left:'+lim/max*100+'%"></u></span><span>'+f(r[1])+'</span></div>';}).join('');}
function dados(){return pedido||(pedido=fetch('dados/medicoes_estudos.csv',{cache:'no-cache'}).then(function(r){if(!r.ok)throw new Error(r.status);return r.text();}).then(parseCSV));}
function falha(id){return function(e){console.error(e);pedido=null;$(id).innerHTML='<p class="sub">Não foi possível carregar as medições agora.</p>';};}
function ar(){dados().then(function(D){
 function S(l,p){return D.filter(function(r){return r.local.indexOf(l)===0&&r.parametro.indexOf(p)===0;});}
 function par(r){return [r.periodo,r.valor];}
 var pm=S('Estação Mota','PM10'),pts=S('Estação Mota','PTS'),mx={};
 S('Pedreira','PTS, máx').forEach(function(r){var k=r.local.split(', ')[1];if(!mx[k]||n(r.valor)>n(mx[k].valor))mx[k]=r;});
 var V=Object.keys(mx).sort(function(a,b){return n(mx[b].valor)-n(mx[a].valor);});
 function faixa(l){var a=S(l,'PTS').map(function(r){return n(r.valor);});return f(String(Math.min.apply(null,a)).replace('.',','))+' a '+f(String(Math.max.apply(null,a)).replace('.',','))+' µg/m³';}
 $('arEstudos').innerHTML='<div class="grid g2"><div><h4>Estação do Mota, em Miguel Burnier: PM10</h4><p class="sub">Média do período, em µg/m³. O traço marca o limite anual citado no estudo (40). A OMS recomenda 15.</p>'+barra(pm.map(par),40,100)
 +'<h4>Estação do Mota: partículas totais (PTS)</h4><p class="sub">Média do período, em µg/m³. O traço marca o limite anual citado (80).</p>'+barra(pts.map(par),80,100)
 +'<p class="sub">As médias de 2022 e 2023 vão só até 9 de outubro. Em 2021, três dias passaram do limite diário de PM10 (120).</p><p class="sub">Fonte: Vale, '+fonte(pts[0])+'.</p></div>'
 +'<div><h4>Entorno da Pedreira Irmãos Machado, em Amarantina</h4><p class="sub">Maior valor de PTS em 24 horas, de 2025 a abril de 2026, em µg/m³. O traço marca o limite de 24 horas (240). Nenhum ponto passou.</p>'+barra(V.map(function(k){return [k.charAt(0).toUpperCase()+k.slice(1),mx[k].valor];}),240,260)
 +'<p class="sub">Cada ponto tem de 14 a 59 amostras. Quem mede menos vezes tem menos chance de registrar um pico.</p><p class="sub">Fonte: laudos contratados pela empresa, '+fonte(mx[V[0]])+'.</p>'
 +'<h4>Outros pontos</h4><ul class="pt-list"><li><b>Bocaina, Morais e Funil</b> (entorno da Bemil), de outubro de 2020 a junho de 2021: PTS de '+faixa('Bemil')+' em 24 horas, em '+S('Bemil','PTS').length+' amostras. '+proc('42055/2025')+'.</li><li><b>Residências rurais na Sede</b> (Projeto Três Porteiras), em março e julho de 2023: PTS de '+faixa('Projeto Três')+' em 24 horas, em '+S('Projeto Três','PTS').length+' amostras. '+proc('19811/2025')+'.</li></ul></div></div>';
 }).catch(falha('arEstudos'));}
var PR=['E. coli','DBO','Oxigênio','Turbidez','pH','Ferro solúvel','Manganês total'],ORD=['Antônio Pereira','Amarantina','Sede','Miguel Burnier'];
function agua(){dados().then(function(D){
 var A=D.filter(function(r){return r.tema==='água';}),g={},pontos={};
 A.forEach(function(r){var k=r.local+'|'+r.periodo;pontos[r.local]=1;(g[k]=g[k]||{r:r,v:{}}).v[r.parametro]=r;});
 var L=Object.keys(g).map(function(k){return g[k];}).sort(function(a,b){return ORD.indexOf(a.r.distrito)-ORD.indexOf(b.r.distrito);});
 function fora(p){return A.filter(function(r){return r.fora_do_limite==='sim'&&r.parametro===p;}).length;}
 $('baResumo').textContent='São '+Object.keys(pontos).length+' pontos e '+L.length+' coletas, de 2023 e 2024. O manganês passou do limite em '+fora('Manganês total')+' coletas e o ferro solúvel em '+fora('Ferro solúvel')+'. As maiores contagens de E. coli estão no Rio Maracujá, em Amarantina, já antes da pedreira que encomendou o estudo.';
 $('baEstudos').innerHTML='<table class="data"><thead><tr><th>Lugar</th><th>Data</th>'+PR.map(function(p){return '<th>'+p+'</th>';}).join('')+'<th>Fonte</th></tr></thead><tbody>'+L.map(function(x){return '<tr><td>'+esc(x.r.local)+'<br><span class="sub">'+esc(x.r.distrito)+'</span></td><td>'+esc(x.r.periodo)+'</td>'+PR.map(function(p){var r=x.v[p];return '<td>'+(!r?'–':r.fora_do_limite==='sim'?'<b class="lic-x">▲ '+f(r.valor)+'</b>':f(r.valor))+'</td>';}).join('')+'<td>'+proc(x.r.processo)+', p. '+esc(x.r.pagina_pdf)+'</td></tr>';}).join('')+'</tbody></table>';
 }).catch(falha('baEstudos'));}
[['v-ar',ar],['v-bacias',agua]].forEach(function(x){var s=$(x[0]),ok=0;if(!s)return;function check(){if(!ok&&s.classList.contains('on')){ok=1;x[1]();}}
 if(window.MutationObserver)new MutationObserver(check).observe(s,{attributes:true,attributeFilter:['class']});window.addEventListener('load',function(){setTimeout(check,200);});});
})();
