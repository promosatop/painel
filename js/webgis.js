/* Aba Mapa interativo (webGIS) do painel PromoSAT-OP. Camadas ao vivo da IDE-Sisema (WMS) e camadas do PromoSAT (dados/). */
(function(){
var IDE='https://geoserver.meioambiente.mg.gov.br/IDE/wms';
var X0=611417.6557,Y1=7770041.8566;
var REL=[],UCM=null,MAP=null,LOADED=false,ACTIVE={},GEO=null,ZON=null,LEG=null,BASES={},CURBASE=null;
var ZCOR={ZPAM:'#2e7d32',ZPE:'#7b1fa2',ZA1:'#c62828',ZA2:'#ef6c00',ZAR1:'#f9a825',ZAR2:'#fdd835',ZAR3:'#fff59d',ZDE:'#5d4037',ZIE:'#1565c0',ZIM:'#6d4c41'};
var ZNOME={ZPAM:'Zona de Proteção Ambiental',ZPE:'Zona de Proteção Especial',ZA1:'Zona de Adensamento 1',ZA2:'Zona de Adensamento 2',ZAR1:'Zona de Adensamento Restrito 1',ZAR2:'Zona de Adensamento Restrito 2',ZAR3:'Zona de Adensamento Restrito 3',ZDE:'Zona de Desenvolvimento Educacional',ZIE:'Zona de Intervenção Especial',ZIM:'Zona de Interesse Mineral'};
var MBC={3:'Formação florestal',4:'Formação savânica',5:'Mangue',6:'Floresta alagável',9:'Silvicultura',11:'Campo alagado e área pantanosa',12:'Formação campestre',15:'Pastagem',19:'Lavoura temporária',20:'Cana',21:'Mosaico de usos',23:'Praia, duna e areal',24:'Área urbanizada',25:'Outras áreas não vegetadas',29:'Afloramento rochoso',30:'Mineração',31:'Aquicultura',33:'Rio, lago e oceano',35:'Dendê',36:'Lavoura perene',39:'Soja',40:'Arroz',41:'Outras lavouras temporárias',46:'Café',47:'Citrus',48:'Outras lavouras perenes',49:'Restinga arbórea',50:'Restinga herbácea',62:'Algodão',75:'Usina fotovoltaica'};
var SKIP=['fid','gid','objectid','id','the_geom','geom'];
var GCOR=['#dc3c3d','#f18a59','#4E6BDB','#0aac23','#fbb315','#a8a39b'];
var GRUPOS=[
 {t:'Limites e base',c:[
  {id:'lim',n:'Limite municipal',k:'geo',on:true,src:'IDE-Sisema'},
  {id:'dis',n:'Distritos',k:'geo',on:true,src:'FJP/IDE-OP (2023)'},
  {id:'zon',n:'Zoneamento urbano de 2011 (vigente)',k:'zon',on:true,src:'LC nº 93/2011, Prefeitura de Ouro Preto (IDE-OP)'},
  {id:'bac',n:'Sub-bacias hidrográficas',k:'gj',url:'dados/mapa_subbacias.json',src:'Ottobacias da ANA (BHO 2017), via IDE-Sisema; agrupamento PromoSAT'},
  {id:'bai',n:'Bairros oficiais (PMOP 2021)',k:'pmop',src:'Prefeitura de Ouro Preto, SMDUH (2021), ao vivo do webGIS municipal'},
  {id:'set',n:'Setores censitários (Censo 2022)',k:'gj',url:'dados/mapa_setores_censitarios.json',src:'IBGE, Censo 2022, via IDE-Sisema'},
  {id:'mask',n:'Esmaecer fora do município',k:'geo',on:true}]},
 {t:'Relevo',c:[
  {id:'mde',n:'Altitude e relevo sombreado (Topodata 30 m)',k:'img',o:.8,src:'Topodata/INPE (30 m), via IDE-Sisema; relevo sombreado PromoSAT'},
  {id:'dec',n:'Declividade (classes Embrapa)',w:'ide_0201_mg_decliv_topodata',o:.6,src:'Topodata/INPE, via IDE-Sisema'}]},
 {t:'Patrimônio cultural',c:[
  {id:'tfe',n:'Perímetro tombado pelo Iphan (federal)',k:'pmop',pl:'pmop:ide_rvpd_lim_tombamento_fed_iphan_2026_pol',cor:'#9a2f8a',src:'Iphan, via IDE Ouro Preto (2026), ao vivo'},
  {id:'tes',n:'Perímetro tombado pelo Iepha (estadual)',k:'pmop',pl:'pmop:ide_rvpd_lim_tombamento_est_iepha_2026_pol',cor:'#1f6fb2',dash:true,src:'Iepha-MG, via IDE Ouro Preto (2026), ao vivo'},
  {id:'tmu',n:'Perímetros tombados pelo município',k:'pmop',pl:'pmop:ide_rvpd_lim_tombamento_mun_pmop_2026_pol',cor:'#c2531b',dash:true,src:'Prefeitura de Ouro Preto (2026), ao vivo'},
  {id:'btr',n:'Bens tombados e registrados',k:'pmop',pl:'pmop:ide_pclt_op_reg_tomb_fg_2023_pto',src:'Fundação Gorceix para a Prefeitura (2023), via IDE Ouro Preto, ao vivo'},
  {id:'min',n:'Minas e estruturas históricas da mineração',k:'gj',url:'dados/mapa_minas_historicas.json',src:'Levantamento do PromoSAT (2013–2020), com base em Takano (2016), Ferreira (2017), Barbosa (2018–2020), Cota (2014) e outros'},
  {id:'bin',n:'Bens inventariados',k:'pmop',pl:'pmop:ide_pclt_op_bens_inventariados_fg_2024_pto',src:'Fundação Gorceix para a Prefeitura (2024), via IDE Ouro Preto, ao vivo'}]},
 {t:'Mineração e licenças',c:[
  {id:'ada',n:'ADAs do licenciamento, por tipologia',k:'geo',src:'SLA/Semad; PromoSAT'},
  {id:'bar',n:'Barragens (cadastro 2024)',k:'geo',src:'Feam, via IDE-Sisema'},
  {id:'anm',n:'Processos minerários (ANM)',w:'ide_1706_mg_processos_minerarios_pol',o:.55,src:'ANM, via IDE-Sisema'},
  {id:'lic',n:'Licenças emitidas (SLA)',w:'ide_2101_mg_empreendimentos_licenciados_pto',src:'Semad, via IDE-Sisema'},
  {id:'sup',n:'Supressão de vegetação autorizada (IEF)',w:'ide_2105_mg_area_autorizada_intervencao_ambiental_ief_pol',src:'IEF, via IDE-Sisema'},
  {id:'emb',n:'Áreas embargadas',w:'ide_2304_mg_areas_embargadas_sisema_pol',src:'Sisema, via IDE-Sisema'},
  {id:'fis',n:'Fiscalizações (2015–2025)',w:'ide_2301_mg_legado_sisfis_pto',src:'Semad, via IDE-Sisema'}]},
 {t:'Conservação e vegetação',c:[
  {id:'uce',n:'Unidades de conservação estaduais',w:'ide_2010_mg_unidades_conservacao_estaduais_pol',o:.6,src:'IEF, via IDE-Sisema'},
  {id:'ucf',n:'Unidades de conservação federais',w:'ide_2010_mg_unidades_conservacao_federais_pol',o:.6,src:'ICMBio, via IDE-Sisema'},
  {id:'cav',n:'Cavidades naturais (CECAV)',k:'gj',url:'dados/mapa_cavidades.json',src:'CECAV/ICMBio, Cadastro Nacional de Informações Espeleológicas (CANIE), via IDE-Sisema; atualizado toda semana'},
  {id:'ucm',n:'Unidades de conservação municipais',k:'ucm',src:'Prefeitura de Ouro Preto (IDE-OP, 2026)'},
  {id:'rppn',n:'RPPNs',w:'ide_2010_mg_reservas_particulares_patrimonio_natural_pol',src:'IDE-Sisema'},
  {id:'mb',n:'Uso e cobertura da terra (MapBiomas)',w:'ide_1402_mg_uso_terra_mapbiomas_',ano:2025,o:.7,src:'MapBiomas, via IDE-Sisema'},
  {id:'apc',n:'Áreas prioritárias para conservação (ZEE)',w:'ide_2401_mg_areas_prioritarias_conservacao_pol',o:.5,src:'ZEE-MG, via IDE-Sisema'}]},
 {t:'Monitoramento ao vivo',c:[
  {id:'alt',n:'Alertas de desmatamento validados (MapBiomas Alerta, 2019 em diante)',k:'alt',src:'MapBiomas Alerta, ao vivo'},
  {id:'fog',n:'Focos de calor (INPE)',k:'fog',per:'ano',src:'Programa Queimadas/INPE, ao vivo'}]},
 {t:'Participação',c:[
  {id:'rel',n:'Relatos verificados da população',k:'rel',src:'PromoSAT-OP (relatos triados mensalmente; localização aproximada)'}]},
 {t:'Água e risco',c:[
  {id:'iqa',n:'Qualidade da água (IQA, Igam)',k:'gj',url:'dados/mapa_estacoes_iqa.json',src:'Igam, via IDE-Sisema; atualizado toda semana'},
  {id:'hid',n:'Hidrografia detalhada',w:'ide_210603_mg_hid_trecho_drenagem_mapcar_os12_lin',o:.8,src:'FIP-CAR, via IDE-Sisema'},
  {id:'nas',n:'Nascentes',w:'ide_210604_mg_analise_car_nasc_pto',src:'CAR, via IDE-Sisema'},
  {id:'out',n:'Outorgas de uso da água',w:'ide_2103_mg_outorgas_uso_recursos_hidricos_pto',src:'Igam, via IDE-Sisema'},
  {id:'con',n:'Áreas contaminadas e reabilitadas',w:'ide_1902_mg_areas_contaminadas_reabilitadas_pto',src:'Feam, via IDE-Sisema'},
  {id:'zas',n:'Zonas de autossalvamento (PAE de barragens)',w:'ide_1903_mg_zas_pae_pol',o:.5,src:'Feam, via IDE-Sisema'},
  {id:'inu',n:'Manchas de inundação (PAE de barragens)',w:'ide_1903_mg_mancha_inundacao_pae_pol',o:.5,src:'Feam, via IDE-Sisema'}]}
];
function css(){var s=document.createElement('style');s.textContent=[
'.wg{display:grid;grid-template-columns:300px 1fr;gap:12px}',
'.wg-side{background:var(--surface-1);border:1px solid var(--border);border-radius:12px;padding:12px 14px;max-height:660px;overflow:auto;font-size:13px}',
'.wg-side h4{margin:12px 0 6px;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--brand-ink)}',
'.wg-side h4:first-child{margin-top:0}',
'.wg-it{margin:3px 0}.wg-it label{display:flex;gap:7px;align-items:flex-start;cursor:pointer;line-height:1.3}',
'.wg-it input[type=range]{width:120px;margin:2px 0 4px 24px;display:none}.wg-it.on input[type=range]{display:block}',
'.wg-it select{margin:2px 0 4px 24px;display:none}.wg-it.on select{display:block}',
'.wg-sw{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:5px;vertical-align:-1px}',
'.wg-mapw{position:relative}#wgMap{height:660px;border-radius:12px;border:1px solid var(--border);background:#e9e6e0}',
'.wg-leg{position:absolute;right:10px;bottom:22px;z-index:500;background:var(--surface-1);color:var(--text-primary);border:1px solid var(--border);border-radius:10px;padding:8px 10px;max-height:300px;max-width:260px;overflow:auto;font-size:12px;box-shadow:0 2px 8px rgba(0,0,0,.15)}',
'.wg-leg b{display:block;margin:6px 0 3px}.wg-leg b:first-child{margin-top:0}.wg-leg img{display:block;max-width:230px}',
'.wg-bases{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px}.wg-bases button{font:inherit;font-size:12px;padding:4px 8px;border-radius:6px;border:1px solid var(--border);background:var(--page);color:var(--text-primary);cursor:pointer}',
'.wg-bases button.on{background:var(--brand);color:#fff;border-color:var(--brand)}',
'.wg-pop table{border-collapse:collapse;font-size:12px}.wg-pop td{padding:2px 6px;border-bottom:1px solid #eee;vertical-align:top}.wg-pop td:first-child{color:#666}',
'.wg-mapw .leaflet-interactive:focus{outline:none}',
'.wg-pop h5{margin:6px 0 3px;font-size:12px}.wg-pop{max-height:260px;overflow:auto}',
'@media (max-width:820px){.wg{grid-template-columns:1fr}.wg-side{max-height:none}#wgMap{height:480px}}'
].join('');document.head.appendChild(s);}
function load(tag,attrs){return new Promise(function(ok,ko){var e=document.createElement(tag);for(var k in attrs)e.setAttribute(k,attrs[k]);e.onload=ok;e.onerror=ko;document.head.appendChild(e);});}
function ll(gx,gy){var p=proj4('EPSG:31983','EPSG:4326',[X0+gx*25,Y1-gy*25]);return [p[1],p[0]];}
function dec5(a){var pts=[[a[0],a[1]]];for(var i=2;i<a.length;i+=2){var p=pts[pts.length-1];pts.push([p[0]+a[i],p[1]+a[i+1]]);}return pts.map(function(q){return ll(q[0]/5,q[1]/5);});}
function ucmLayer(L){var g=window.L.layerGroup();UCM.forEach(function(u){var sis=/Andorinhas|Lapa/.test(u.nome);var p=window.L.polygon(u.p.map(function(poly){return poly.map(dec5);}),{color:'#1b5e20',weight:1.5,fillColor:'#43a047',fillOpacity:L.op||.55});
  p.bindPopup('<div class="wg-pop"><h5>'+esc(u.nome)+'</h5><table><tr><td>Ato legal</td><td>'+esc(u.lei)+'</td></tr><tr><td>Grupo</td><td>'+(u.grupo==='Protecao Integral'?'Proteção integral':'Uso sustentável')+'</td></tr><tr><td>Área</td><td>'+String(u.ha).replace('.',',')+' ha</td></tr><tr><td>No IDE-Sisema?</td><td>'+(sis?'Sim':'Não')+'</td></tr><tr><td>Fonte</td><td>webGIS da Prefeitura de Ouro Preto (IDE-OP, 2026)</td></tr></table></div>');p.addTo(g);});return g;}
function dec(a){var pts=[[a[0],a[1]]];for(var i=2;i<a.length;i+=2){var p=pts[pts.length-1];pts.push([p[0]+a[i],p[1]+a[i+1]]);}return pts.map(function(q){return ll(q[0],q[1]);});}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function item(L){var a=L.id;return document.getElementById('wg-'+a);}
function buildSide(){
 var h='<div class="wg-bases" id="wgBases"></div>';
 GRUPOS.forEach(function(g){h+='<h4>'+g.t+'</h4>';g.c.forEach(function(L){
  h+='<div class="wg-it" id="wg-'+L.id+'"><label><input type="checkbox" data-l="'+L.id+'"'+(L.on?' checked':'')+'><span>'+L.n+'</span></label>';
  if(L.per){h+='<select data-per="'+L.id+'">';FPER.forEach(function(o){h+='<option value="'+o[0]+'"'+(o[0]===L.per?' selected':'')+'>'+o[1]+'</option>';});h+='</select>';}
  if(L.ano){h+='<select data-ano="'+L.id+'">';for(var y=2025;y>=1985;y--)h+='<option'+(y===L.ano?' selected':'')+'>'+y+'</option>';h+='</select>';}
  if(L.w||L.k==='zon'||L.k==='ucm'||L.id==='ada')h+='<input type="range" min="0.1" max="1" step="0.05" value="'+(L.o||(L.w?.9:.75))+'" data-op="'+L.id+'" aria-label="Opacidade de '+esc(L.n)+'">';
  h+='</div>';});});
 h+='<p class="sub" style="margin-top:12px">Camadas marcadas "via IDE-Sisema" vêm ao vivo do servidor do Sistema Estadual de Meio Ambiente e podem demorar a aparecer. Clique no mapa para ver os atributos das camadas ligadas.</p>';
 document.getElementById('wgSide').innerHTML=h;
}
function findL(id){var r=null;GRUPOS.forEach(function(g){g.c.forEach(function(L){if(L.id===id)r=L;});});return r;}
function wmsName(L){return 'IDE:'+L.w+(L.ano?L.ano:'');}
function geoLayer(L){
 var M=GEO;if(L.id==='lim'){var pl=M.municipio.map(dec);return window.L.featureGroup([window.L.polygon(pl,{color:'#1c1b19',opacity:.55,weight:5.5,fill:false,interactive:false}),window.L.polygon(pl,{color:'#ffa31a',weight:2.8,fill:false,interactive:false})]);}
 if(L.id==='dis'){var g=window.L.layerGroup();M.distritos.forEach(function(d){var p=window.L.polygon(d.p.map(dec),{color:'#555',weight:1,dashArray:'4 3',fillOpacity:0});p.bindTooltip(d.nome,{sticky:true});p.addTo(g);});return g;}
 if(L.id==='mask'){var world=[[-90,-180],[-90,180],[90,180],[90,-180]];return window.L.polygon([world].concat(M.municipio.map(dec)),{stroke:false,fillColor:'#1c1b19',fillOpacity:.35,interactive:false});}
 if(L.id==='ada'){var g2=window.L.layerGroup();M.ada.forEach(function(a){var p=window.L.polygon(a[6].map(dec),{color:GCOR[a[0]],weight:1,fillColor:GCOR[a[0]],fillOpacity:.75});
   p.bindPopup('<div class="wg-pop"><h5>ADA · '+esc(M.grupos[a[0]])+'</h5><table><tr><td>Processo SLA</td><td>'+esc(a[1])+'</td></tr><tr><td>Atividade</td><td>'+esc(M.cods[a[2]])+' – '+esc(M.descs[a[2]])+'</td></tr><tr><td>Empreendedor</td><td>'+esc(M.emps[a[3]])+'</td></tr><tr><td>Ano</td><td>'+(a[4]||'–')+'</td></tr><tr><td>Área no município</td><td>'+String(a[5]).replace('.',',')+' ha</td></tr></table></div>');p.addTo(g2);});return g2;}
 if(L.id==='bar'){var g3=window.L.layerGroup();M.barragens.forEach(function(b){var alto=b.pda==='Alto';var m=window.L.circleMarker(ll(b.x,b.y),{radius:6,color:'#1c1b19',weight:2,fillColor:alto?'#1c1b19':'#ffffff',fillOpacity:1});
   m.bindPopup('<div class="wg-pop"><h5>'+esc(b.nome)+'</h5><table><tr><td>Empreendedor</td><td>'+esc(b.emp)+'</td></tr><tr><td>Finalidade</td><td>'+esc(b.fin)+'</td></tr><tr><td>Dano potencial associado</td><td>'+esc(b.pda)+'</td></tr><tr><td>Classe</td><td>'+esc(b.classe)+'</td></tr><tr><td>Método construtivo</td><td>'+esc(b.met)+'</td></tr></table></div>');m.addTo(g3);});return g3;}
}
function zonLayer(L){var g=window.L.layerGroup();ZON.forEach(function(z){var c=ZCOR[z.zona]||'#999';z.p.forEach(function(poly){var p=window.L.polygon(poly.map(dec),{color:c,weight:1,fillColor:c,fillOpacity:L.op||.55});
  p.bindPopup('<div class="wg-pop"><h5>'+esc(z.zona)+(ZNOME[z.zona]?' · '+ZNOME[z.zona]:'')+'</h5><table><tr><td>Área total da zona</td><td>'+z.ha.toLocaleString('pt-BR')+' ha</td></tr><tr><td>Fonte</td><td>Lei Complementar municipal nº 93/2011 (zoneamento), Prefeitura de Ouro Preto (IDE-OP)</td></tr></table></div>');p.addTo(g);});});return g;}
var RCOR={'Desmatamento':'#2e7d32','Queimada':'#e65100','Mineração':'#6d4c41','Barragem':'#37474f','Água e esgoto':'#1565c0','Lixo':'#8e24aa','Loteamento':'#c62828','Cavernas':'#00838f','Fauna':'#9e9d24'};
function rcor(c){c=c||'';for(var k in RCOR){if(c.indexOf(k)===0)return RCOR[k];}return '#d81b60';}
function relLayer(L){var g=window.L.layerGroup();REL.forEach(function(r){var la=parseFloat(r.lat),lo=parseFloat(r.lon);if(!isFinite(la)||!isFinite(lo))return;
  var m=window.L.circleMarker([la,lo],{radius:8,color:'#fff',weight:2,fillColor:rcor(r.categoria),fillOpacity:.95,bubblingMouseEvents:false});
  m.bindPopup('<div class="wg-pop"><h5>'+esc(r.categoria||r.tipo)+'</h5><table><tr><td>Protocolo</td><td>'+esc(r.protocolo)+'</td></tr><tr><td>Mês</td><td>'+esc(r.mes)+'</td></tr><tr><td>Distrito</td><td>'+esc(r.distrito)+'</td></tr><tr><td>Situação</td><td>'+esc(r.situacao)+'</td></tr><tr><td>Resumo</td><td>'+esc(r.resumo)+'</td></tr></table><div class="sub" style="font-size:11px;margin-top:4px">Localização aproximada (cerca de 500 m). Veja a aba Participe!</div></div>');m.addTo(g);});return g;}
var LIVE={};
var FPER=[['48h','Últimas 48 horas'],['mes','Mês atual'],['ano','Ano atual']];(function(){for(var y=2025;y>=2020;y--)FPER.push([String(y),String(y)]);})();
var INPE='https://terrabrasilis.dpi.inpe.br/queimadas/geoserver/wfs';
var ALERTA='https://geoserver.alerta.mapbiomas.org/geoserver/wfs';
var DRV={mining:'Mineração',agriculture:'Agropecuária',urban_expansion:'Expansão urbana',reservoir:'Reservatório ou barragem',renewable_energy:'Energia renovável',natural_causes:'Causas naturais',other:'Outros',others:'Outros'};
function nfd(v,d){return Number(v).toLocaleString('pt-BR',{minimumFractionDigits:d||0,maximumFractionDigits:d||0});}
function dbr(s){if(!s)return '';var m=String(s).match(/(\d{4})-(\d{2})-(\d{2})/);return m?m[3]+'/'+m[2]+'/'+m[1]:s;}
function altLayer(L){var g=window.L.featureGroup();LIVE.alt='';
  var cql="BBOX(geom,-43.94,-20.64,-43.40,-20.15,'CRS:84') AND (cities='Ouro Preto' OR cities LIKE 'Ouro Preto,%' OR cities LIKE '%,Ouro Preto' OR cities LIKE '%,Ouro Preto,%')";
  var u=ALERTA+'?service=WFS&version=2.0.0&request=GetFeature&typeNames=mapbiomas-alertas:dashboard-alert-shapefile&outputFormat=application/json&srsName=EPSG:4326&CQL_FILTER='+encodeURIComponent(cql);
  fetch(u).then(function(r){return r.json();}).then(function(j){var lim=new Date();lim.setFullYear(lim.getFullYear()-1);var ha=0,n=0,rec=0;
   (j.features||[]).forEach(function(f){var p=f.properties;n++;ha+=+p.area_ha||0;var recent=new Date(p.detected_at)>=lim;if(recent)rec++;
    var col=recent?'#ffd23f':'#d81b1b';
    var pop='<div class="wg-pop"><h5>Alerta de desmatamento nº '+esc(p.alert_code)+'</h5><table><tr><td>Detectado em</td><td>'+dbr(p.detected_at)+'</td></tr><tr><td>Área</td><td>'+nfd(p.area_ha,2)+' ha</td></tr><tr><td>Vetor</td><td>'+esc(DRV[p.deforestation_driver]||p.deforestation_driver||'')+'</td></tr><tr><td>Municípios</td><td>'+esc(p.cities)+'</td></tr><tr><td>Imagens</td><td>'+dbr(p.image_before_at)+' e '+dbr(p.image_after_at)+'</td></tr>'+(p.crossed_special_territories?'<tr><td>Sobreposição</td><td>'+esc(p.crossed_special_territories)+'</td></tr>':'')+'</table><a href="https://plataforma.alerta.mapbiomas.org/alerta/'+encodeURIComponent(p.alert_code)+'" target="_blank" rel="noopener">Ver o laudo no MapBiomas Alerta →</a></div>';
    var gj=window.L.geoJSON(f,{style:{color:'#7a1d0c',weight:1.5,fillColor:col,fillOpacity:.8,bubblingMouseEvents:false}}).bindPopup(pop);gj.addTo(g);
    var la=parseFloat(p.lat),lo=parseFloat(p.lng);if(isFinite(la)&&isFinite(lo))window.L.circleMarker([la,lo],{radius:5,color:'#7a1d0c',weight:1.5,fillColor:col,fillOpacity:1,bubblingMouseEvents:false}).bindPopup(pop).addTo(g);});
   LIVE.alt=n?nfd(n)+' alertas desde 2019, somando '+nfd(ha,1)+' ha'+(rec?'; '+rec+' nos últimos 12 meses':''):'Nenhum alerta publicado para Ouro Preto';legend();})
  .catch(function(){LIVE.alt='Não foi possível consultar o MapBiomas Alerta agora. Tente mais tarde.';legend();});
  return g;}
function fogLayer(L){var g=window.L.featureGroup();LIVE.fog='';var per=L.per||'ano';
  var lay={'48h':'focos_48h_br_satref','mes':'focos_mesatual_br_satref','ano':'focos_ano_atual_br_satref'}[per]||('focos_'+per+'_br_satref');
  var lab={'48h':'nas últimas 48 horas','mes':'no mês atual','ano':'no ano atual'}[per]||('em '+per);
  var u=INPE+'?service=WFS&version=2.0.0&request=GetFeature&typeNames=dados_abertos:'+lay+'&outputFormat=application/json&srsName=EPSG:4326&CQL_FILTER=id_2=3146107&propertyName=data_hora_gmt,satelite,vegetacao,frp,numero_dias_sem_chuva,geometria';
  fetch(u).then(function(r){return r.json();}).then(function(j){var fs=j.features||[];
   fs.forEach(function(f){var p=f.properties,c=f.geometry&&f.geometry.coordinates;if(!c)return;
    var dt=p.data_hora_gmt?new Date(p.data_hora_gmt):null;var dl=dt?dt.toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo',dateStyle:'short',timeStyle:'short'}):'';
    window.L.circleMarker([c[1],c[0]],{radius:6,color:'#fff',weight:1.5,fillColor:'#ff5a1f',fillOpacity:.95,bubblingMouseEvents:false}).bindPopup('<div class="wg-pop"><h5>Foco de calor</h5><table><tr><td>Data e hora</td><td>'+esc(dl)+'</td></tr><tr><td>Satélite</td><td>'+esc(p.satelite)+'</td></tr><tr><td>Vegetação</td><td>'+esc(p.vegetacao)+'</td></tr>'+(p.numero_dias_sem_chuva>=0?'<tr><td>Dias sem chuva</td><td>'+esc(p.numero_dias_sem_chuva)+'</td></tr>':'')+(p.frp?'<tr><td>Potência radiativa</td><td>'+nfd(p.frp,1)+' MW</td></tr>':'')+'</table></div>').addTo(g);});
   LIVE.fog=(fs.length?nfd(fs.length)+(fs.length===1?' foco':' focos'):'Nenhum foco')+' em Ouro Preto '+lab;legend();})
  .catch(function(){LIVE.fog='Não foi possível consultar o INPE agora. Tente mais tarde.';legend();});
  return g;}
var GJ={};
var BCOR=['#1f77b4','#2a9d8f','#e76f51','#8e5ea2','#e9c46a','#3a86ff','#d62828','#6a994e','#bc6c25','#118ab2','#ef476f','#06d6a0'];
var MINC={'Boca de mina':'#7a4e1d','Poço (sarilho)':'#c23b22','Ruína':'#6b6b6b'};
function gjLayer(L){var g=window.L.featureGroup();
 function draw(d){
  if(L.id==='bac'){var i=0;window.L.geoJSON(d,{style:function(){var c=BCOR[(i++)%BCOR.length];return {color:'#0b3c5d',weight:1.6,fillColor:c,fillOpacity:.18};},
    onEachFeature:function(f,l){var p=f.properties;l.bindPopup('<div class="wg-pop"><h5>'+esc(p.nome)+'</h5><table><tr><td>Área no município</td><td>'+nfd(p.km2_no_municipio,1)+' km²</td></tr><tr><td>Área total</td><td>'+nfd(p.km2_total,1)+' km²</td></tr><tr><td>Circunscrição hidrográfica</td><td>'+esc(p.ch)+'</td></tr><tr><td>Código otto</td><td>'+esc(p.otto)+'</td></tr></table><div class="sub" style="font-size:11px;margin-top:4px">"Interbacia" é a área que drena diretamente para o rio principal entre dois afluentes.</div></div>');l.options.bubblingMouseEvents=false;}}).addTo(g);}
  else if(L.id==='iqa'){var IC={'Excelente':'#1f6fb2','Bom':'#0e8a6f','Médio':'#e0a21b','Ruim':'#d9622b','Muito ruim':'#b42324'};window.L.geoJSON(d,{pointToLayer:function(f,ll){return window.L.circleMarker(ll,{radius:8,color:'#ffffff',weight:2,fillColor:IC[f.properties.classe]||'#999',fillOpacity:1,bubblingMouseEvents:false});},
    onEachFeature:function(f,l){var p=f.properties;l.bindPopup('<div class="wg-pop"><h5>'+esc(p.curso)+'</h5><table><tr><td>Estação do Igam</td><td>'+esc(p.estacao)+'</td></tr><tr><td>IQA em '+esc(p.ano)+'</td><td>'+(p.iqa!==''&&p.iqa!=null?nfd(+p.iqa,1)+' · ':'')+esc(p.classe)+'</td></tr></table><div class="sub">Série completa no tema Água e saneamento</div></div>');}}).addTo(g);}
  else if(L.id==='cav'){window.L.geoJSON(d,{pointToLayer:function(f,ll){return window.L.circleMarker(ll,{radius:4.5,color:'#ffffff',weight:1.2,fillColor:'#5b3a8c',fillOpacity:.95,bubblingMouseEvents:false});},
    onEachFeature:function(f,l){var p=f.properties;l.bindPopup('<div class="wg-pop"><h5>'+esc(p.nome||'Cavidade')+'</h5><table><tr><td>Registro no CANIE</td><td>'+esc(p.canie)+'</td></tr><tr><td>Validação da posição</td><td>'+esc(p.validacao)+'</td></tr></table><div class="sub">Fonte: CECAV/ICMBio, via IDE-Sisema</div></div>');}}).addTo(g);}
  else if(L.id==='min'){window.L.geoJSON(d,{pointToLayer:function(f,ll){return window.L.circleMarker(ll,{radius:5,color:'#ffffff',weight:1.2,fillColor:MINC[f.properties.tipo]||'#7a4e1d',fillOpacity:.95,bubblingMouseEvents:false});},
    onEachFeature:function(f,l){var p=f.properties,row=function(k,v){return v?'<tr><td>'+k+'</td><td>'+esc(v)+'</td></tr>':'';};
     l.bindPopup('<div class="wg-pop"><h5>'+esc(p.nome||p.tipo)+'</h5><div class="sub">'+esc(p.tipo)+'</div><table>'+row('Uso atual',p.uso)+row('Acesso aberto',p.acesso==='SIM'?'sim':p.acesso==='NAO'?'não':'')+row('Em área urbana',p.area_urbana==='SIM'?'sim':p.area_urbana==='NAO'?'não':'')+row('Profundidade',p.profundidade_m?p.profundidade_m+' m':'')+row('Geologia',p.geologia)+row('Grau de risco no levantamento',p.risco?p.risco+' (escala de 1 a 6)':'')+row('Levantamento',p.levantamento)+row('Fonte',p.fonte)+'</table>'+(p.descricao?'<p style="margin:6px 0 0">'+esc(p.descricao)+'</p>':'')+'</div>',{maxWidth:320});}}).addTo(g);}
  else{window.L.geoJSON(d,{style:{color:'#6d597a',weight:.8,fillColor:'#b5838d',fillOpacity:.06},
    onEachFeature:function(f,l){var p=f.properties;l.bindPopup('<div class="wg-pop"><h5>Setor censitário '+esc(p.setor)+'</h5><table><tr><td>Distrito</td><td>'+esc(p.distrito)+'</td></tr><tr><td>Pessoas (2022)</td><td>'+nfd(p.pessoas)+'</td></tr><tr><td>Domicílios</td><td>'+nfd(p.domicilios)+'</td></tr><tr><td>Moradores por domicílio</td><td>'+nfd(p.moradores_por_domicilio,1)+'</td></tr><tr><td>Área</td><td>'+nfd(p.area_km2,2)+' km²</td></tr></table></div>');l.options.bubblingMouseEvents=false;}}).addTo(g);}
  LIVE[L.id]=(d.features||[]).length;legend();}
 if(GJ[L.id])draw(GJ[L.id]);else fetch(L.url,{cache:'no-cache'}).then(function(r){if(!r.ok)throw 0;return r.json();}).then(function(d){GJ[L.id]=d;draw(d);}).catch(function(){LIVE[L.id]='Dados ainda não disponíveis.';legend();});
 return g;}
/* Bairros oficiais: imagem única do GeoServer da Prefeitura (sem CORS para dados vetoriais), com estilo e rótulos via SLD. */
var PMOP='https://webgis.ouropreto.mg.gov.br/geoserver/wms';
var BAI_SLD='<StyledLayerDescriptor version="1.0.0" xmlns="http://www.opengis.net/sld" xmlns:ogc="http://www.opengis.net/ogc"><NamedLayer><Name>pmop:ide_limt_op_limite_bairros_smduh_2021_pol</Name><UserStyle><FeatureTypeStyle><Rule><PolygonSymbolizer><Stroke><CssParameter name="stroke">#a03bb8</CssParameter><CssParameter name="stroke-width">1.8</CssParameter></Stroke></PolygonSymbolizer><TextSymbolizer><Label><ogc:PropertyName>NOME_BAIRR</ogc:PropertyName></Label><Font><CssParameter name="font-family">SansSerif</CssParameter><CssParameter name="font-size">11</CssParameter><CssParameter name="font-weight">bold</CssParameter></Font><Halo><Radius>2</Radius><Fill><CssParameter name="fill">#ffffff</CssParameter></Fill></Halo><Fill><CssParameter name="fill">#4a1657</CssParameter></Fill><VendorOption name="autoWrap">80</VendorOption><VendorOption name="maxDisplacement">20</VendorOption><VendorOption name="goodnessOfFit">0.3</VendorOption></TextSymbolizer></Rule></FeatureTypeStyle></UserStyle></NamedLayer></StyledLayerDescriptor>';
function polySld(n,c,dash){return '<StyledLayerDescriptor version="1.0.0" xmlns="http://www.opengis.net/sld" xmlns:ogc="http://www.opengis.net/ogc"><NamedLayer><Name>'+n+'</Name><UserStyle><FeatureTypeStyle><Rule><PolygonSymbolizer><Fill><CssParameter name="fill">'+c+'</CssParameter><CssParameter name="fill-opacity">0.10</CssParameter></Fill><Stroke><CssParameter name="stroke">'+c+'</CssParameter><CssParameter name="stroke-width">2.4</CssParameter>'+(dash?'<CssParameter name="stroke-dasharray">8 5</CssParameter>':'')+'</Stroke></PolygonSymbolizer></Rule></FeatureTypeStyle></UserStyle></NamedLayer></StyledLayerDescriptor>';}
function pmopLayer(L){var g=window.L.layerGroup(),ov=null,op=L.op||1;
 function upd(){if(!g._map)return;var m=g._map,b=m.getBounds(),sz=m.getSize(),r=Math.min(window.devicePixelRatio||1,2);
  var lyr=L.pl||'pmop:ide_limt_op_limite_bairros_smduh_2021_pol',sld=L.id==='bai'?BAI_SLD:(L.cor?polySld(lyr,L.cor,L.dash):null);
  var u=PMOP+'?service=WMS&version=1.1.1&request=GetMap&layers='+lyr+'&srs=EPSG:4326&format=image/png&transparent=true'
   +'&bbox='+[b.getWest(),b.getSouth(),b.getEast(),b.getNorth()].join(',')+'&width='+Math.round(sz.x*r)+'&height='+Math.round(sz.y*r)+(sld?'&SLD_BODY='+encodeURIComponent(sld):'');
  var nv=window.L.imageOverlay(u,b,{opacity:op,interactive:false,attribution:'Prefeitura de Ouro Preto (IDE-OP)'});
  nv.once('load',function(){if(ov)g.removeLayer(ov);ov=nv;});nv.once('error',function(){g.removeLayer(nv);LIVE[L.id]='O webGIS da Prefeitura não respondeu agora.';legend();});g.addLayer(nv);}
 g.on('add',function(){g._map.on('moveend',upd);upd();});
 g.on('remove',function(e){e.target._map&&e.target._map.off('moveend',upd);(MAP).off('moveend',upd);});
 g.setOpacity=function(v){op=v;g.eachLayer(function(l){l.setOpacity(v);});};
 return g;}
/* Relevo: imagem própria do PromoSAT (hipsometria + sombreamento do Topodata 30 m, reamostrada para Web Mercator), com os dois cumes do story. */
function imgLayer(L){var g=window.L.layerGroup(),op=L.op||L.o||.8;
 var ov=window.L.imageOverlay('assets/relevo_topodata_ouro_preto.jpg',[[-20.66,-43.96],[-20.14,-43.36]],{opacity:op,interactive:false,attribution:'Topodata/INPE, via IDE-Sisema'}).addTo(g);
 var star=window.L.divIcon({className:'',html:'<div style="font-size:26px;line-height:26px;color:#C2531B;text-shadow:0 0 3px #fff,0 0 2px #fff">&#9733;</div>',iconSize:[26,26],iconAnchor:[13,13]});
 var tri=window.L.divIcon({className:'',html:'<div style="font-size:20px;line-height:20px;color:#1c1b19;text-shadow:0 0 3px #fff,0 0 2px #fff">&#9650;</div>',iconSize:[20,20],iconAnchor:[10,12]});
 window.L.marker([-20.1846,-43.5485],{icon:star}).bindPopup('<div class="wg-pop"><h5>Ponto mais alto de Ouro Preto</h5><table><tr><td>Altitude</td><td>cerca de 1.890 m</td></tr><tr><td>Distrito</td><td>Antônio Pereira</td></tr><tr><td>Onde</td><td>Crista da serra na divisa com Santa Bárbara</td></tr></table><div class="sub">Topodata/INPE (30 m). O modelo suaviza os cumes; altitude aproximada.</div></div>').addTo(g);
 var lowi=window.L.divIcon({className:'',html:'<div style="font-size:26px;line-height:26px;color:#fffcd8;text-shadow:0 0 1px #1c1b19,0 0 1px #1c1b19,0 0 2px #1c1b19,0 0 3px #1c1b19">&#9733;</div>',iconSize:[26,26],iconAnchor:[13,13]});
 window.L.marker([-20.4721,-43.4479],{icon:lowi}).bindPopup('<div class="wg-pop"><h5>Ponto mais baixo de Ouro Preto</h5><table><tr><td>Altitude</td><td>cerca de 680 m</td></tr><tr><td>Distrito</td><td>Santo Antônio do Salto</td></tr><tr><td>Onde</td><td>Fundo de vale onde o curso d\'água deixa o município, na divisa com Mariana</td></tr><tr><td>Desnível no município</td><td>cerca de 1.210 m até o ponto mais alto</td></tr></table><div class="sub">Topodata/INPE (30 m); altitude aproximada.</div></div>').addTo(g);
 window.L.marker([-20.4304,-43.4751],{icon:tri}).bindPopup('<div class="wg-pop"><h5>Pico do Itacolomi</h5><table><tr><td>Altitude</td><td>1.772 m</td></tr><tr><td>Município</td><td>Mariana (cerca de 800 m além da divisa com Ouro Preto)</td></tr></table><div class="sub">Limites municipais: IDE-Sisema.</div></div>').addTo(g);
 g.setOpacity=function(v){op=v;ov.setOpacity(v);};
 return g;}
function setOp(L,v){L.op=+v;var lay=ACTIVE[L.id];if(!lay)return;if(lay.setOpacity)lay.setOpacity(L.op);else if(lay.eachLayer)lay.eachLayer(function(p){if(p.setStyle)p.setStyle({fillOpacity:L.op});});}
function toggle(L,on){
 var it=item(L);if(it)it.classList.toggle('on',on);
 if(ACTIVE[L.id]){MAP.removeLayer(ACTIVE[L.id]);delete ACTIVE[L.id];}
 if(on){var lay;
  if(L.w){lay=window.L.tileLayer.wms(IDE,{layers:wmsName(L),format:'image/png',transparent:true,version:'1.1.1',opacity:L.op||L.o||.9,attribution:'IDE-Sisema'});}
  else if(L.k==='zon'){lay=zonLayer(L);}
  else if(L.k==='ucm'){lay=ucmLayer(L);}
  else if(L.k==='rel'){lay=relLayer(L);}
  else if(L.k==='gj'){lay=gjLayer(L);}
  else if(L.k==='pmop'){lay=pmopLayer(L);}
  else if(L.k==='alt'){lay=altLayer(L);}
  else if(L.k==='fog'){lay=fogLayer(L);}
  else if(L.k==='img'){lay=imgLayer(L);}
  else lay=geoLayer(L);
  if(lay){lay.addTo(MAP);ACTIVE[L.id]=lay;}
  ['ada','bar','lim'].forEach(function(id){var a=ACTIVE[id];if(a&&id!==L.id){if(a.bringToFront)a.bringToFront();else if(a.eachLayer)a.eachLayer(function(p){if(p.bringToFront)p.bringToFront();});}});
 }
 legend();
}
function legend(){
 var h='';
 if(ACTIVE.ada){h+='<b>ADAs por tipologia</b>';GEO.grupos.forEach(function(g,i){h+='<div><span class="wg-sw" style="background:'+GCOR[i]+'"></span>'+esc(g)+'</div>';});}
 if(ACTIVE.bar)h+='<b>Barragens</b><div><span class="wg-sw" style="background:#1c1b19;border-radius:50%"></span>Dano potencial alto</div><div><span class="wg-sw" style="background:#fff;border:2px solid #1c1b19;border-radius:50%"></span>Outras</div>';
 if(ACTIVE.bac)h+='<b>Sub-bacias hidrográficas</b><div>'+(LIVE.bac||'')+' sub-bacias e interbacias (ottobacias de nível 7); clique para ver o nome</div><div class="sub" style="font-size:11px">Fonte: ANA (BHO 2017), via IDE-Sisema; agrupamento PromoSAT</div>';
 if(ACTIVE.iqa)h+='<b>Qualidade da água (IQA)</b>'+[['Bom','#0e8a6f'],['Médio','#e0a21b'],['Ruim','#d9622b']].map(function(x){return '<div><span class="wg-sw" style="background:'+x[1]+';border-radius:50%"></span>'+x[0]+'</div>';}).join('')+'<div class="sub" style="font-size:11px">Classe no último ano medido. Fonte: Igam</div>';
 if(ACTIVE.cav)h+='<b>Cavidades naturais</b><div><span class="wg-sw" style="background:#5b3a8c;border-radius:50%"></span>'+(typeof LIVE.cav==='number'?nfd(LIVE.cav)+' cavidades registradas no CANIE':esc(LIVE.cav||''))+'; clique para ver o registro</div><div class="sub" style="font-size:11px">Fonte: CECAV/ICMBio, via IDE-Sisema</div>';
 if(ACTIVE.min)h+='<b>Minas e estruturas históricas</b>'+Object.keys(MINC).map(function(k){return '<div><span class="wg-sw" style="background:'+MINC[k]+';border-radius:50%"></span>'+k+'</div>';}).join('')+'<div class="sub" style="font-size:11px">'+(typeof LIVE.min==='number'?nfd(LIVE.min)+' pontos levantados pelo PromoSAT e por trabalhos acadêmicos (2011–2020). ':esc(LIVE.min||''))+'Poços e bocas de mina abertos são perigosos: não se aproxime sem orientação.</div>';
 if(ACTIVE.set)h+='<b>Setores censitários (2022)</b><div>'+(LIVE.set||'')+' setores; clique para ver população e domicílios</div><div class="sub" style="font-size:11px">Fonte: IBGE, Censo 2022, via IDE-Sisema</div>';
 if(ACTIVE.alt){h+='<b>Alertas de desmatamento (MapBiomas Alerta)</b>'+(LIVE.alt?'<div>'+LIVE.alt+'</div>':'<div>Carregando…</div>')+'<div><span class="wg-sw" style="background:#ffd23f;border:1px solid #7a1d0c"></span>Detectado nos últimos 12 meses</div><div><span class="wg-sw" style="background:#d81b1b;border:1px solid #7a1d0c"></span>Mais antigo</div><div class="sub" style="font-size:11px">Clique num alerta para ver o laudo. Fonte: MapBiomas Alerta, ao vivo.</div>';}
 if(ACTIVE.fog){h+='<b>Focos de calor (INPE)</b>'+(LIVE.fog?'<div>'+LIVE.fog+'</div>':'<div>Carregando…</div>')+'<div class="sub" style="font-size:11px">Satélite de referência do INPE, que permite comparar anos. Um foco indica fogo ativo no momento da passagem do satélite, não a área queimada. Fonte: Programa Queimadas/INPE, ao vivo.</div>';}
 if(ACTIVE.rel){var nr=REL.filter(function(r){return isFinite(parseFloat(r.lat));}).length;h+='<b>Relatos verificados</b>'+(nr?'<div>'+nr+' relato(s) publicado(s), localização aproximada</div>':'<div>Ainda não há relatos publicados</div>');}
 if(ACTIVE.mde)h+='<b>Altitude e relevo sombreado</b><div style="height:12px;border-radius:3px;background:linear-gradient(90deg,#ffffe9,#feeeb0,#fec663,#f28c3b,#c25f29,#7d462b)"></div><div style="display:flex;justify-content:space-between;font-size:11px"><span>600 m</span><span>1.250 m</span><span>1.900 m</span></div><div><span style="color:#C2531B">&#9733;</span> Ponto mais alto de Ouro Preto (cerca de 1.890 m)</div><div><span style="color:#fffcd8;text-shadow:0 0 1px #1c1b19,0 0 2px #1c1b19">&#9733;</span> Ponto mais baixo de Ouro Preto (cerca de 680 m)</div><div>&#9650; Pico do Itacolomi (1.772 m, em Mariana)</div><div class="sub" style="font-size:11px">Clique no mapa para ver a altitude do ponto. Fonte: Topodata/INPE (30 m), via IDE-Sisema</div>';
 if(ACTIVE.ucm)h+='<b>UCs municipais</b><div><span class="wg-sw" style="background:#43a047;border:1px solid #1b5e20"></span>Proteção integral (6 UCs; 4 não constam do IDE-Sisema)</div>';
 if(ACTIVE.zon){h+='<b>Zoneamento de 2011</b>';ZON.forEach(function(z){h+='<div><span class="wg-sw" style="background:'+(ZCOR[z.zona]||'#999')+'"></span>'+esc(z.zona)+(ZNOME[z.zona]?' – '+ZNOME[z.zona]:'')+'</div>';});}
 GRUPOS.forEach(function(g){g.c.forEach(function(L){if(L.w&&ACTIVE[L.id])h+='<b>'+esc(L.n)+(L.ano?' ('+L.ano+')':'')+'</b><img alt="" loading="lazy" src="'+IDE+'?service=WMS&request=GetLegendGraphic&format=image/png&version=1.1.1&layer='+encodeURIComponent(wmsName(L))+'&legend_options=fontAntiAliasing:true;fontSize:10">'+'<div class="sub" style="font-size:11px">Fonte: '+esc(L.src)+'</div>';});});
 GRUPOS.forEach(function(g){g.c.forEach(function(Lx){if(Lx.k==='pmop'&&Lx.id!=='bai'&&ACTIVE[Lx.id]){h+='<b>'+esc(Lx.n)+'</b>'+(Lx.cor?'<div><span class="wg-sw" style="background:transparent;border:2px '+(Lx.dash?'dashed ':'solid ')+Lx.cor+'"></span>limite do perímetro</div>':'<img alt="" loading="lazy" src="'+PMOP+'?service=WMS&request=GetLegendGraphic&format=image/png&version=1.1.1&layer='+encodeURIComponent(Lx.pl)+'">')+(LIVE[Lx.id]?'<div class="sub">'+esc(LIVE[Lx.id])+'</div>':'');}});});
 if(ACTIVE.bai)h+='<b>Bairros oficiais (PMOP 2021)</b><div><span class="wg-sw" style="background:transparent;border:2px solid #a03bb8"></span>Limites dos bairros da sede'+(LIVE.bai?' · '+esc(LIVE.bai):'')+'</div>';
 LEG.innerHTML=h||'<span class="sub">Ligue uma camada para ver a legenda.</span>';
}
function featureInfo(e){
 var act=[];GRUPOS.forEach(function(g){g.c.forEach(function(L){if(L.w&&ACTIVE[L.id])act.push(L);});});
 if(ACTIVE.mde)act.push({id:'elev',n:'Altitude (Topodata 30 m)',w:'ide_0201_mg_mapa_altimetrico_topodata_30m'});
 if(!act.length)return;act=act.slice(-4).reverse();
 var pt=MAP.latLngToContainerPoint(e.latlng,MAP.getZoom()),sz=MAP.getSize(),b=MAP.getBounds();
 var bbox=[b.getWest(),b.getSouth(),b.getEast(),b.getNorth()].join(',');
 var pop=window.L.popup({maxWidth:340}).setLatLng(e.latlng).setContent('<div class="wg-pop">Consultando a IDE-Sisema…</div>').openOn(MAP);
 Promise.all(act.map(function(L){var n=wmsName(L);
  var u=IDE+'?service=WMS&version=1.1.1&request=GetFeatureInfo&layers='+n+'&query_layers='+n+'&styles=&srs=EPSG:4326&bbox='+bbox+'&width='+sz.x+'&height='+sz.y+'&x='+Math.round(pt.x)+'&y='+Math.round(pt.y)+'&info_format=application/json&feature_count=3&buffer=6';
  return fetch(u).then(function(r){return r.json();}).then(function(j){return {L:L,f:(j.features||[])};}).catch(function(){return {L:L,f:[],err:true};});}))
 .then(function(rs){var h='';rs.forEach(function(r){if(!r.f.length)return;r.f.forEach(function(f){h+='<h5>'+esc(r.L.n)+'</h5><table>';var k=0;for(var p in f.properties){var v=f.properties[p];if(v===null||v===''||SKIP.indexOf(p.toLowerCase())>=0||p.toLowerCase().indexOf('shape_')===0)continue;if(++k>14)break;if(p==='elev'){p='Altitude';v=nfd(v)+' m';}if(p==='class_dec'){p='Declividade';v=({1:'Plano (0–3%)',2:'Suave ondulado (3–8%)',3:'Ondulado (8–20%)',4:'Forte ondulado (20–45%)',5:'Montanhoso (45–75%)',6:'Escarpado (acima de 75%)'})[v]||v;}if(r.L.id==='mb'&&p==='GRAY_INDEX'){p='Classe';v=(MBC[v]||'Código')+' ('+v+')';}h+='<tr><td>'+esc(p)+'</td><td>'+esc(v)+'</td></tr>';}h+='</table>';});});
  pop.setContent('<div class="wg-pop">'+(h||'Nenhum dado das camadas ligadas neste ponto.')+'</div>');});
}
function bases(){
 var defs=[['Mapa claro','https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}','Mapa base © Esri, HERE, Garmin, © OpenStreetMap'],
  ['Satélite','https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}','Imagens © Esri, Maxar, Earthstar Geographics'],
  ['Ruas','https://tile.openstreetmap.org/{z}/{x}/{y}.png','© colaboradores do OpenStreetMap'],
  ['Relevo','https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png','© OpenStreetMap, SRTM, © OpenTopoMap (CC-BY-SA)']];
 var box=document.getElementById('wgBases');
 defs.forEach(function(d,i){BASES[d[0]]=window.L.tileLayer(d[1],{attribution:d[2],maxZoom:i===3?17:(i===0?16:19)});var bt=document.createElement('button');bt.textContent=d[0];bt.onclick=function(){setBase(d[0]);};box.appendChild(bt);});
 setBase('Mapa claro');
}
function setBase(n){if(CURBASE)MAP.removeLayer(CURBASE);CURBASE=BASES[n].addTo(MAP);CURBASE.bringToBack();document.querySelectorAll('#wgBases button').forEach(function(b){b.classList.toggle('on',b.textContent===n);});}
function init(){
 if(LOADED){if(MAP)setTimeout(function(){MAP.invalidateSize();},50);return;}
 LOADED=true;css();
 var host=document.getElementById('wgSide');if(!host)return;host.innerHTML='<p class="sub">Carregando o mapa…</p>';
 load('link',{rel:'stylesheet',href:'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css'});
 load('script',{src:'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js'})
 .then(function(){return load('script',{src:'https://cdnjs.cloudflare.com/ajax/libs/proj4js/2.11.0/proj4.js'});})
 .then(function(){return Promise.all([fetch('dados/mapa_mineracao.json').then(function(r){return r.json();}),fetch('dados/mapa_zoneamento.json').then(function(r){return r.json();}),fetch('dados/mapa_ucs_municipais.json').then(function(r){return r.json();}),fetch('dados/relatos.csv',{cache:'no-cache'}).then(function(r){return r.ok?r.text():'';}).catch(function(){return '';})]);})
 .then(function(d){GEO=d[0];ZON=d[1];UCM=d[2];REL=(d[3]&&window.parseCSV)?window.parseCSV(d[3]).filter(function(r){return r.protocolo;}):[];
  proj4.defs('EPSG:31983','+proj=utm +zone=23 +south +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs');
  buildSide();
  MAP=window.L.map('wgMap',{zoomControl:true,zoomSnap:0.25});MAP.fitBounds(window.L.polygon(GEO.municipio.map(dec)).getBounds(),{padding:[10,10]});
  window.L.control.scale({imperial:false}).addTo(MAP);
  LEG=document.getElementById('wgLeg');window.L.DomEvent.disableScrollPropagation(LEG);window.L.DomEvent.disableClickPropagation(LEG);
  bases();
  GRUPOS.forEach(function(g){g.c.forEach(function(L){if(L.on)toggle(L,true);});});
  MAP.on('click',featureInfo);
  host.addEventListener('change',function(e){var t=e.target;
   if(t.dataset.l)toggle(findL(t.dataset.l),t.checked);
   if(t.dataset.op)setOp(findL(t.dataset.op),t.value);
   if(t.dataset.per){var Lp=findL(t.dataset.per);Lp.per=t.value;if(ACTIVE[Lp.id])toggle(Lp,true);}
   if(t.dataset.ano){var L=findL(t.dataset.ano);L.ano=+t.value;if(ACTIVE[L.id])toggle(L,true);}});
 }).catch(function(err){host.innerHTML='<p class="sub">Não foi possível carregar o mapa ('+esc(err&&err.message||err)+'). Recarregue a página.</p>';});
}
function check(){var s=document.getElementById('v-mapa');if(s&&s.classList.contains('on'))init();}
document.addEventListener('click',function(e){if(e.target.closest('nav.tabs button'))setTimeout(check,30);});
window.addEventListener('hashchange',function(){setTimeout(check,60);});
window.addEventListener('load',function(){setTimeout(check,300);});
})();
