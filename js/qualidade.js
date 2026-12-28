/* Tema Qualidade de vida: placar, índice território × economia e IPS regional. */
(function(){
function get(u){return fetch(u,{cache:'no-cache'}).then(function(r){return r.text();}).then(parseCSV);}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function f(v){if(v===''||v==null)return '–';v=+v;return v>=1000?nf(v,0):nf(v,v%1?(String(v).split('.')[1]||'').length>1?2:1:0);}
var LEI={melhora:['↗ melhora','--good-ink'],boa:['bom nível','--good-ink'],estavel:['→ estável','--text-secondary'],parado:['→ quase parado','--text-secondary'],piora:['↘ piora','--critical-ink'],distante:['! distante','--critical-ink']};
var CASA={saude:'Saúde',condicoes:'Educação',educacao:'Educação','trabalho-renda':'Trabalho e renda',saneamento:'Saneamento',urbanizacao:'Urbanização',riscos:'Riscos',seguranca:'Segurança pública',energia:'Energia'};
/* Condições de bem-estar: seis áreas de ponderação do IBGE (dados/condicoes_bem_estar.csv). Sem nota nem ranking. */
var BE=[['ouro_preto','Ouro Preto (município)','Todo o município.'],
 ['distritos_norte','Distritos Norte','Amarantina, Antônio Pereira, Glaura e São Bartolomeu.'],
 ['cachoeira_do_campo','Cachoeira do Campo','O distrito de Cachoeira do Campo.'],
 ['distritos_sul_e_expansao','Distritos Sul e Expansão','Engenheiro Correia, Lavras Novas, Miguel Burnier, Rodrigo Silva, Santa Rita de Ouro Preto, Santo Antônio do Leite, Santo Antônio do Salto e parte da Sede, como Saramenha, Passa Dez e Tavares.'],
 ['ufop','UFOP (parte da Sede)','Bauxita, Morro do Cruzeiro, Lagoa, Vila Aparecida e bairros vizinhos.'],
 ['centro','Centro (parte da Sede)','Centro, Pilar, Rosário, Cabeças, São Cristóvão e bairros vizinhos.'],
 ['oeste','Oeste (parte da Sede)','Alto da Cruz, Padre Faria, Piedade, Morro Santana, Santa Cruz e bairros vizinhos. O nome “Oeste” é do IBGE.']];
function bemEstar(){var S=document.getElementById('beSel');if(!S)return;
 get('dados/condicoes_bem_estar.csv').then(function(T){
  var C=T.find(function(r){return r.dimensao==='Cobertura';}),I=T.filter(function(r){return r!==C;});
  function nome(r){return esc(r.indicador)+(r.origem==='amostra'?'*':'');}
  S.innerHTML=BE.map(function(a){return '<option value="'+a[0]+'">'+a[1]+'</option>';}).join('');
  function ver(){var a=BE.find(function(x){return x[0]===S.value;}),k=a[0],mu=k!=='ouro_preto',d='';
   document.getElementById('beOnde').textContent=a[2]+(+C[k]<99?' O IBGE pesquisou as ruas de '+nf(+C[k],0)+'% dos moradores daqui; os dados de rua e de árvores valem para eles.':'');
   document.getElementById('beG').innerHTML='<div class="legend cp-lg ur-lg" style="margin:0 0 8px"><span><i style="background:var(--s1);border-radius:3px"></i>'+a[1]+'</span>'+(mu?'<span><i class="l-mu"></i>Município</span>':'')+'<span><i class="l-mg"></i>Brasil</span></div>'+I.map(function(r){
    var v=+r[k],m=+r.ouro_preto,b=+r.brasil,t=r.dimensao!==d?'<h4 style="margin:14px 0 4px">'+esc(r.dimensao)+'</h4>':'';d=r.dimensao;
    return t+'<div class="ur-rl" role="img" aria-label="'+nome(r)+': '+nf(v,0)+'%; '+(mu?'município '+nf(m,0)+'%; ':'')+'Brasil '+nf(b,0)+'%" title="'+(mu?'Município '+nf(m,0)+'% · ':'')+'Brasil '+nf(b,0)+'%"><span>'+nome(r)+'</span><div class="ur-rb"><i style="width:'+v+'%"></i>'+(mu?'<u class="mu" style="left:'+m+'%"></u>':'')+'<u class="mg" style="left:'+b+'%"></u></div><b>'+nf(v,v<1?1:0)+'%</b></div>';}).join('');}
  S.addEventListener('change',ver);ver();
  TABLES.beG=function(){return tableHTML(['Condição (% dos moradores)'].concat(BE.map(function(a){return a[1];}),['Brasil']),T.map(function(r){return [nome(r)].concat(BE.map(function(a){return nf(+r[a[0]],1);}),[nf(+r.brasil,1)]);}));};
 }).catch(function(){document.getElementById('beG').innerHTML='<p class="sub">Não foi possível carregar os dados agora. Tente recarregar a página.</p>';});}
function init(){if(!document.getElementById('v-qualidade'))return;
 bemEstar();
 get('dados/qualidade_vida.csv').then(function(T){var t=document.getElementById('qvTable');
  t.innerHTML='<table class="data"><thead><tr><th>Dimensão</th><th>Indicador</th><th style="text-align:right">Antes</th><th style="text-align:right">Agora</th><th style="text-align:right">Leitura</th></tr></thead><tbody>'+T.map(function(r){var l=LEI[r.leitura]||[r.leitura,'--text-secondary'];
   return '<tr><td>'+esc(r.dimensao)+'</td><td>'+esc(r.indicador)+'<div class="sub" style="margin:2px 0 0">'+esc(r.fonte)+(r.tema&&CASA[r.tema]?' · <button class="linkbtn lk" data-goto="'+esc(r.tema)+'">ver em '+CASA[r.tema]+' →</button>':'')+'</div></td><td class="n">'+f(r.antes)+(r.ano_antes?' <small style="color:var(--text-secondary)">('+esc(r.ano_antes)+')</small>':'')+'</td><td class="n"><b>'+f(r.agora)+'</b> <small style="color:var(--text-secondary)">('+esc(r.ano_agora)+')</small></td><td class="n"><span style="color:var('+l[1]+');font-weight:600">'+l[0]+'</span></td></tr>';}).join('')+'</tbody></table>';});
 get('dados/ips_2026.csv').then(function(T){hbar('cQvIps',{items:T.map(function(r){return {label:r.municipio,v:+r.ips,color:r.municipio==='Ouro Preto'?'--s1':'--axis'};}),fmt:function(d){return nf(d.v,1);},tip:function(d){var r=T.find(function(x){return x.municipio===d.label;});return '<b>'+d.label+'</b><br>IPS 2026: <b>'+nf(d.v,2)+'</b><br>'+nf(+r.posicao_nacional,0)+'º lugar entre 5.570 municípios';}});});
 Promise.all([get('dados/uso_solo_ouro_preto.csv'),get('dados/vab_setores.csv'),get('dados/ipca_dezembro.csv')]).then(function(a){
  var U={},V={},I={};a[0].forEach(function(r){U[+r.ano]=r;});a[2].forEach(function(r){I[+r.ano]=+r.indice_dezembro;});
  a[1].filter(function(r){return r.municipio==='Ouro Preto';}).forEach(function(r){V[+r.ano]=(+r.agropecuaria)+(+r.industria)+(+r.servicos)+(+r.administracao_publica);});
  var anos=Object.keys(U).map(Number).filter(function(y){return y>=1986;}).sort(); // 1985 parece subestimado na mineração
  function idx(fn){var b=fn(anos[0]);return anos.map(function(y){return Math.round(fn(y)/b*1000)/10;});}
  var s=[{name:'Minerada',color:'--critical',values:idx(function(y){return +U[y].mineracao_ha;})},
         {name:'Urbanizada',color:'--s1',values:idx(function(y){return +U[y].urbano_ha;})},
         {name:'Vegetação',color:'--s2',values:idx(function(y){return +U[y].vegetacao_nativa_ha;})}];
  lineChart('cQvIdx',{x:anos,series:s,directLabels:true,yfmt:function(v){return nf(v,0);},tfmt:function(v){return nf(v,1);}});
  seriesTable('cQvIdx',anos,s,function(v){return v==null?'–':nf(v,1);});});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
