/* Aba Mapa interativo (webGIS) do painel PromoSAT-OP. Camadas ao vivo da IDE-Sisema (WMS) e camadas do PromoSAT (dados/). */
(function(){
var IDE='https://geoserver.meioambiente.mg.gov.br/IDE/wms';
var X0=611417.6557,Y1=7770041.8566;
var REL=[],UCM=null,MAP=null,LOADED=false,ACTIVE={},GEO=null,ZON=null,LEG=null,BASES={},CURBASE=null,GOO=null;
var ZCOR={ZPAM:'#2e7d32',ZPE:'#7b1fa2',ZA1:'#c62828',ZA2:'#ef6c00',ZAR1:'#f9a825',ZAR2:'#fdd835',ZAR3:'#fff59d',ZDE:'#5d4037',ZIE:'#1565c0',ZIM:'#6d4c41'};
var ZNOME={ZPAM:'Zona de Proteção Ambiental',ZPE:'Zona de Proteção Especial',ZA1:'Zona de Adensamento 1',ZA2:'Zona de Adensamento 2',ZAR1:'Zona de Adensamento Restrito 1',ZAR2:'Zona de Adensamento Restrito 2',ZAR3:'Zona de Adensamento Restrito 3',ZDE:'Zona de Desenvolvimento Educacional',ZIE:'Zona de Intervenção Especial',ZIM:'Zona de Interesse Mineral'};
var MBC={3:'Formação florestal',4:'Formação savânica',5:'Mangue',6:'Floresta alagável',9:'Silvicultura',11:'Campo alagado e área pantanosa',12:'Formação campestre',15:'Pastagem',19:'Lavoura temporária',20:'Cana',21:'Mosaico de usos',23:'Praia, duna e areal',24:'Área urbanizada',25:'Outras áreas não vegetadas',29:'Afloramento rochoso',30:'Mineração',31:'Aquicultura',33:'Rio, lago e oceano',35:'Dendê',36:'Lavoura perene',39:'Soja',40:'Arroz',41:'Outras lavouras temporárias',46:'Café',47:'Citrus',48:'Outras lavouras perenes',49:'Restinga arbórea',50:'Restinga herbácea',62:'Algodão',75:'Usina fotovoltaica'};
/* LGPD: nas consultas às camadas da IDE-Sisema, nunca exibir CPF/CNPJ nem nome de pessoa física */
var PRIV_DOC=/^(cpf_?cnpj|cpfcnpj|cpf|cnpj|doc_fiscal|documento|num_doc)$/i,
 PRIV_NOME=/^(nome_pf_pj|requerente|fiscalizad|nome_fisc|autorizado|demandante|resp|resp_grt|titular|interessad|proprietar|usuario|empreended|portanter)$/i,
 PJ_RX=/\b(ltda|s\.?\s?\/?a\.?|eireli|epp|cia|companhia|empresa|ind[úu]stria|com[ée]rcio|cooperativa|associa[çc][ãa]o|funda[çc][ãa]o|instituto|universidade|munic[íi]pio|prefeitura|estado|uni[ãa]o|cons[óo]rcio|servi[çc]os?|engenharia|construtora|holding|participa[çc][õo]es|saneamento|cemig|copasa|vale|gerdau|samarco|usiminas|anglo|igreja|condom[íi]nio|sociedade|grupo|renova|saae|autarquia|departamento|secretaria|minist[ée]rio|ag[êe]ncia)\b|minera|miner[aio]|agregad|pedreira|marmor|granit|quartzit|areia|transport|log[íi]stic|energ|imobili|empreendiment|siderurg|metal[úu]rg/i;
function privProps(P,id){var o={},doc='',pj=null;for(var k in P)if(PRIV_DOC.test(k)&&P[k])doc=String(P[k]).replace(/\D/g,'');
 if(doc)pj=doc.length>11;
 for(var k in P){var v=P[k];if(PRIV_DOC.test(k))continue;
  if(PRIV_NOME.test(k)||(id==='anm'&&k==='nome')){if(v===null||v==='')continue;var ehPJ=pj!==false&&PJ_RX.test(String(v));o[k]=ehPJ?v:'pessoa física (nome não exibido)';continue;}
  o[k]=v;}
 return o;}
/* rótulos legíveis para os atributos das camadas da IDE-Sisema ('' = não mostrar) */
var LBL={processo:'Processo',numero:'',ano:'Ano',area_ha:'Área (ha)',fase:'Fase',ult_evento:'Último evento',nome:'Titular',subs:'Substância',uso:'Uso',uf:'',dsprocesso:'',
 n_solicit:'',n_processo:'Processo',mun_solic:'Município',nome_pf_pj:'Empreendedor',tipo_solic:'Tipo de solicitação',listagem:'',cod_atvpri:'Código da atividade',des_atvpri:'Atividade principal',classe:'Classe',fatloc_res:'Fator locacional',modl_licen:'Modalidade de licença',fase_licen:'Fase do licenciamento',und_analis:'Unidade de análise',status_pro:'Situação',latitude:'',longitude:'',link:'Processo no SLA',data_emiss:'Emissão',data_val:'Validade',vig_lic_an:'',vig_lic_me:'',vig_lic_di:'',
 autorizado:'Autorizado a',municipio:'Município',modalidade:'Modalidade',area_autor:'Área autorizada (ha)',data_publi:'Publicação',mes:'',decisao:'Decisão',bioma:'Bioma',
 num_ai:'Auto de infração',af_vincula:'',num_ato_fi:'',fiscalizad:'Autuado',data_fisca:'Data da fiscalização',local_fisc:'Local',atividade_:'Atividade',embasament:'Base legal',decreto:'',artigo:'',codigo:'',inciso:'',alinea:'',descricao_:'Descrição',penalidade:'Penalidade',valor_mult:'Multa (R$)',valor_adve:'',outras_pen:'Outras penalidades',
 id_fisc:'',atividade:'Atividade',tipologia:'Tipologia',porte:'Porte',unidade:'Unidade',tipo_deman:'Origem da fiscalização',data_fisc:'Data',demandante:'Demandante',num_af:'',data_af:'',operacao:'Operação',agendas:'Agenda',upgrh:'Bacia (UPGRH)',nome_fisc:'Fiscalizado',tipo_doc:'',data_cadas:'',x:'',y:'',
 numprotoc:'',numprocess:'Processo',dataformal:'',numport:'Portaria',tipo:'Tipo',origem:'Origem',portanter:'',datapublic:'Publicação',datavalid:'Validade',status:'Situação',regional:'Regional',requerente:'Requerente',empreendim:'Empreendimento',localizado:'',munempreen:'',vinclicenc:'',numlicenc:'',dataimplan:'',modouso:'Modo de uso',vazao:'Vazão',
 resp:'Responsável',dnm_area:'Área',lat:'',long:'',endereco:'Endereço',nome_mun:'',circ_hidro:'Bacia',supram:'',classif:'Classificação',etpa_grt:'Etapa do gerenciamento',fs_livre:'',atividad:'Atividade',grupo_ativ:'',fonte_ct:'Fonte de contaminação',m_impac:'Meio impactado',contamin:'Contaminantes',uso_dec:'',resp_grt:'',
 nome_uc:'Nome',categoria:'Categoria',grupo:'Grupo',ato_legal:'Ato legal',area_ofic:'Área oficial (ha)',area_geo:'',municipios:'Municípios',esfera:'',reg_ief:'',id_uc:'',v_atual:'',
 id_sigibar:'',estrutura:'Estrutura',empreended:'Empreendedor',status_pae:'Situação do PAE',status_erh:'',obs:'Observação',
 cod_imovel:'Imóvel no CAR',mod_fiscal:'Módulos fiscais',area_prop:'Área do imóvel (ha)',rec_app_ha:'APP a recompor (ha)',urfbio:'',value:'',value_:'',class:'Classe',class_:'',indicador:'Importância',elev:'Altitude'};
function labF(p){var k=String(p).toLowerCase();if(k in LBL)return LBL[k];if(/^(id|fid|gid|objectid|cod_|num_|nu_|sq_|shape|geom|the_geom|bbox|x$|y$)/.test(k))return '';var t=String(p).replace(/_/g,' ').trim();return t.charAt(0).toUpperCase()+t.slice(1);}
function valF(p,v){var k=String(p).toLowerCase(),t=String(v);
 if(k==='link'&&/^https:\/\/ecosistemas\.meioambiente\.mg\.gov\.br\//.test(t))return {html:'<a href="'+esc(t)+'" target="_blank" rel="noopener">abrir</a>'};
 var m=t.match(/^(\d{4})-(\d{2})-(\d{2})(T[\d:.]+)?Z?$/);if(m)return m[3]+'/'+m[2]+'/'+m[1];
 if(typeof v==='number'&&!/ano|numero|processo/.test(k))return nfd(v,Math.abs(v)<100&&v%1?2:Math.abs(v)<10000&&v%1?1:0);
 return t;}
var SKIP=['fid','gid','objectid','id','the_geom','geom'];
var ASIT={C:['Licença concedida','#0E8A6F'],A:['Em análise','#C2531B'],N:['Negado ou arquivado','#a8a39b'],S:['Licença suspensa ou cancelada','#4E6BDB'],'?':['Situação não localizada','#5f5b55']};
var GCOR=['#dc3c3d','#f18a59','#4E6BDB','#0aac23','#fbb315','#a8a39b'];
var GRUPOS=[
 {t:'Limites e base',tm:'urbanizacao',c:[
  {id:'lim',n:'Limite municipal',k:'geo',on:true,src:'IDE-Sisema'},
  {id:'dis',n:'Distritos',k:'geo',on:true,src:'FJP/IDE-OP (2023)'},
  {id:'bac',n:'Sub-bacias hidrográficas',k:'gj',url:'dados/mapa_subbacias.json',src:'Ottobacias da ANA (BHO 2017), via IDE-Sisema; agrupamento PromoSAT'},
  {id:'bai',n:'Bairros oficiais (PMOP 2021)',k:'pmop',src:'Prefeitura de Ouro Preto, SMDUH (2021), ao vivo do webGIS municipal'},
  {id:'set',n:'Setores censitários (Censo 2022)',k:'gj',url:'dados/mapa_setores_censitarios.json',src:'IBGE, Censo 2022, via IDE-Sisema'},
  {id:'mask',n:'Esmaecer fora do município',k:'geo',on:true}]},
 {t:'Relevo',sec:'Território',tm:'urbanizacao',c:[
  {id:'mde',n:'Altitude e relevo sombreado (Topodata 30 m)',k:'img',o:.8,src:'Topodata/INPE (30 m), via IDE-Sisema; relevo sombreado PromoSAT'},
  {id:'dec',n:'Declividade (classes Embrapa)',w:'ide_0201_mg_decliv_topodata',o:.6,src:'Topodata/INPE, via IDE-Sisema'}]},
 {t:'Urbanização',sec:'Território',tm:'urbanizacao',c:[
  {id:'idd',n:'Idade da área urbanizada (1985 a 2025)',k:'urb',o:.92,src:'Cálculos do PromoSAT-OP com MapBiomas, mapas anuais de 30 m'},
  {id:'uzn',n:'Crescimento depois de 2011, por zona da lei',k:'urb',o:.92,src:'Cálculos do PromoSAT-OP com MapBiomas (30 m) e zoneamento de 2011 (IDE-OP)'},
  {id:'udc',n:'Crescimento depois de 2011, por inclinação do terreno',k:'urb',o:.92,src:'Cálculos do PromoSAT-OP com MapBiomas (30 m) e relevo Copernicus GLO-30'},
  {id:'zon',n:'Zoneamento urbano de 2011 (vigente)',k:'zon',src:'LC nº 93/2011, Prefeitura de Ouro Preto (IDE-OP)'},
  {id:'usc',n:'Moradias em rua sem calçada, por distrito',k:'udi',src:'IBGE, Censo 2022, características urbanísticas do entorno dos domicílios'},
  {id:'usm',n:'Moradias sem morador fixo, por distrito',k:'udi',src:'IBGE, Censo 2022, agregados por distrito'}]},
 {t:'Riscos e desastres',sec:'Território',tm:'riscos',c:[
  {id:'des',n:'Suscetibilidade a deslizamentos (SGB/CPRM, 2024)',k:'des',o:.6,src:'Serviço Geológico do Brasil (SGB/CPRM), 2024, via webGIS da Prefeitura'},
  {id:'pmr',n:'Setores de risco geológico (PMRR)',k:'pmop',pl:'pmop:ide_sgri_op_set_risco_pmrr_2024_pol',nota:'184 setores com moradias em risco, mapeados em vistorias de 2020 a 2023 na Sede e em Santa Rita, Amarantina e Cachoeira do Campo. Grau R2 médio, R3 alto, R4 muito alto. Em chuva forte, Defesa Civil: 199.',src:'Prefeitura de Ouro Preto, Plano Municipal de Redução de Risco (PMRR, 2023), camada da IDE Ouro Preto, ao vivo'},
 {id:'zas',n:'Zonas de autossalvamento (PAE de barragens)',w:'ide_1903_mg_zas_pae_pol',o:.5,src:'Feam, via IDE-Sisema'},
  {id:'inu',n:'Manchas de inundação (PAE de barragens)',w:'ide_1903_mg_mancha_inundacao_pae_pol',o:.5,src:'Feam, via IDE-Sisema'}]},
 {t:'Mineração e licenças',sec:'Território',tm:'mineracao',c:[
  {id:'ada',n:'ADAs do licenciamento, por tipologia',k:'geo',src:'SLA/Semad (dez/2026); PromoSAT'},
  {id:'ads',n:'ADAs do licenciamento, por situação',k:'geo',src:'SLA/Semad (dez/2026); PromoSAT'},
  {id:'med',n:'Medições de água e ar dos estudos do licenciamento',k:'gj',url:'dados/mapa_medicoes_estudos.json',src:'Estudos entregues pelas empresas ao SLA/Semad, leitura do PromoSAT-OP'},
  {id:'bar',n:'Barragens (cadastro estadual)',k:'geo',src:'Feam, via IDE-Sisema'},
  {id:'anm',n:'Processos minerários (ANM)',w:'ide_1706_mg_processos_minerarios_pol',o:.55,src:'ANM, via IDE-Sisema'},
  {id:'lic',n:'Licenças emitidas (SLA)',w:'ide_2101_mg_empreendimentos_licenciados_pto',src:'Semad, via IDE-Sisema'},
  {id:'sup',n:'Supressão de vegetação autorizada (IEF)',w:'ide_2105_mg_area_autorizada_intervencao_ambiental_ief_pol',src:'IEF, via IDE-Sisema'},
  {id:'emb',n:'Áreas embargadas',w:'ide_2304_mg_areas_embargadas_sisema_pol',src:'Sisema, via IDE-Sisema'},
  {id:'fis',n:'Fiscalizações (2015–2025)',w:'ide_2301_mg_legado_sisfis_pto',src:'Semad, via IDE-Sisema'}]},
 {t:'Conservação e vegetação',sec:'Natureza',tm:'vegetacao',c:[
  {id:'uce',n:'Unidades de conservação estaduais',w:'ide_2010_mg_unidades_conservacao_estaduais_pol',o:.6,src:'IEF, via IDE-Sisema'},
  {id:'ucf',n:'Unidades de conservação federais',w:'ide_2010_mg_unidades_conservacao_federais_pol',o:.6,src:'ICMBio, via IDE-Sisema'},
  {id:'cav',n:'Cavidades naturais (CECAV)',k:'gj',url:'dados/mapa_cavidades.json',src:'CECAV/ICMBio, Cadastro Nacional de Informações Espeleológicas (CANIE), via IDE-Sisema; atualizado toda semana'},
  {id:'ucm',n:'Unidades de conservação municipais',k:'ucm',src:'Prefeitura de Ouro Preto (IDE-OP, 2026)'},
  {id:'rppn',n:'RPPNs',w:'ide_2010_mg_reservas_particulares_patrimonio_natural_pol',src:'IDE-Sisema'},
  {id:'mb',n:'Uso e cobertura da terra, 1985 a 2025 (MapBiomas)',k:'mb',ano:2025,o:.8,src:'MapBiomas, mapas anuais de 30 m, via IDE-Sisema; classes agrupadas pelo PromoSAT-OP'},
  {id:'pmc',n:'Áreas prioritárias para conservar a Mata Atlântica (PMMA 2025)',k:'pmop',pl:'pmop:ide_iprt_op_pmmaconser_smmads_2025',o:.65,nota:'Prioridade em escala de Muito baixa a Muito alta, definida no Plano Municipal de Conservação e Recuperação da Mata Atlântica. Indica onde conservar a vegetação traz mais ganho; não é restrição legal por si só.',src:'Prefeitura de Ouro Preto (SMMADS), PMMA 2025, via IDE Ouro Preto, ao vivo'},
 {id:'pmu',n:'Áreas prioritárias para recuperar a Mata Atlântica (PMMA 2025)',k:'pmop',pl:'pmop:ide_iprt_op_pmmarecu_smmads_2025',o:.65,nota:'Prioridade em escala de Muito baixa a Muito alta, definida no PMMA. Indica onde a recuperação da vegetação traz mais ganho; não é restrição legal por si só.',src:'Prefeitura de Ouro Preto (SMMADS), PMMA 2025, via IDE Ouro Preto, ao vivo'},
 {id:'apc',n:'Áreas prioritárias para conservação (ZEE)',w:'ide_2401_mg_areas_prioritarias_conservacao_pol',o:.5,src:'ZEE-MG, via IDE-Sisema'},
  {id:'gbf',n:'Onde a biodiversidade foi registrada (densidade de registros, GBIF)',k:'gbf',src:'GBIF.org, mapa de densidade de registros de ocorrência'}]},
 {t:'Código Florestal e CAR',sec:'Natureza',tm:'vegetacao',c:[
  {id:'apz',n:'APPs mapeadas: rios, nascentes, represas e declividade (Semad)',w:'ide_240222_op_apps_pol',o:.7,src:'Semad, Zoneamento Ambiental Produtivo (ZAP) de Ouro Preto, via IDE-Sisema'},
  {id:'atm',n:'APPs de topo de morro (MapCAR)',w:'ide_210603_mg_rel_app_topo_morro_mapcar_os11_pol',o:.7,src:'MapCAR/Semad, via IDE-Sisema'},
  {id:'apd',n:'APPs sem vegetação nativa em 2025, por uso',k:'apg',png:'dados/app_sem_vegetacao_2025.png',o:.9,src:'Cruzamento PromoSAT-OP: APPs (Semad e MapCAR) e MapBiomas 2025'},
  {id:'ap8',n:'APPs que tinham vegetação nativa em 2008 e não têm mais',k:'apg',png:'dados/app_convertida_pos2008.png',o:.9,src:'Cruzamento PromoSAT-OP: APPs e MapBiomas 2008 e 2025'},
  {id:'rl',n:'Reservas legais declaradas no CAR (2023)',k:'pmop',pl:'pmop:ide_ramb_op_reserva_legal_sicar_2023_pol',cor:'#2e7d32',src:'SiCAR, via webGIS da Prefeitura (2023); autodeclaratório'},
  {id:'crc',n:'Imóveis rurais com APP a recompor declarada no CAR',w:'ide_210602_mg_imoveis_recomp_apps_declarado_car_pol',o:.6,src:'SiCAR/Semad, via IDE-Sisema; autodeclaratório'}]},
 {t:'Água',sec:'Natureza',tm:'agua',c:[
  {id:'iqa',n:'Qualidade da água (IQA, Igam)',k:'gj',url:'dados/mapa_estacoes_iqa.json',src:'Igam, via IDE-Sisema; atualizado toda semana'},
  {id:'rv',n:'Rios e córregos',k:'rv',src:'PromoSAT-OP, com o modelo de terreno GEM-15 (15 m) e rios do OpenStreetMap (ODbL); nomes: Igam e ANA'},
  {id:'cds',n:'Córregos da Sede, com nome e trechos cobertos',k:'cds',src:'PromoSAT-OP, com o GEM-15 (15 m) e o OpenStreetMap (ODbL); nomes: Prefeitura (PMRR e ZAP/UFV), Igam e ANA'},
  {id:'out',n:'Outorgas de uso da água',w:'ide_2103_mg_outorgas_uso_recursos_hidricos_pto',src:'Igam, via IDE-Sisema'},
  {id:'con',n:'Áreas contaminadas e reabilitadas',w:'ide_1902_mg_areas_contaminadas_reabilitadas_pto',src:'Feam, via IDE-Sisema'}]},
 {t:'Clima',sec:'Natureza',tm:'clima',c:[
  {id:'tca',n:'Calor das tardes no mês mais quente, 1981 a 2010',k:'tmp',o:.75,src:'CHELSA v2.1 (1 km), via Zenodo'},
  {id:'tcb',n:'Calor das tardes, 2041 a 2070, se o mundo emitir pouco',k:'tmp',o:.75,src:'CHELSA v2.1 (1 km), via Zenodo'},
  {id:'tcm',n:'Calor das tardes, 2041 a 2070, se o mundo emitir muito',k:'tmp',o:.75,src:'CHELSA v2.1 (1 km), via Zenodo'},
  {id:'tcf',n:'Calor das tardes, 2071 a 2100, se o mundo emitir muito',k:'tmp',o:.75,src:'CHELSA v2.1 (1 km), via Zenodo'}]},
 {t:'Atrativos naturais',sec:'Natureza',tm:'atrativos',c:[
  {id:'cac',n:'Cachoeiras e poços de banho',k:'atr',src:'OpenStreetMap; balneabilidade: UFOP e Prefeitura (2022)'},
  {id:'tri',n:'Trilhas e caminhos',k:'atr',src:'OpenStreetMap (colaborativo)'},
  {id:'mir',n:'Mirantes, picos e grutas',k:'atr',src:'OpenStreetMap (colaborativo)'}]},
 {t:'Monitoramento ao vivo',sec:'Natureza',tm:'riscos',c:[
  {id:'alt',n:'Alertas de desmatamento validados (MapBiomas Alerta, 2019 em diante)',k:'alt',src:'MapBiomas Alerta, ao vivo'},
  {id:'fog',n:'Focos de calor (INPE)',k:'fog',per:'ano',src:'Programa Queimadas/INPE, ao vivo'},
  {id:'chu',n:'Chuva nas últimas 24 h e alertas (Cemaden e Inmet)',k:'chu',src:'Cemaden e Inmet, ao vivo'}]},
 {t:'Patrimônio cultural',sec:'Cultura e Sociedade',tm:'patrimonio',c:[
  {id:'tfe',n:'Perímetro tombado pelo Iphan (federal)',k:'pmop',pl:'pmop:ide_rvpd_lim_tombamento_fed_iphan_2026_pol',cor:'#9a2f8a',src:'Iphan, via IDE Ouro Preto (2026), ao vivo'},
  {id:'tes',n:'Perímetro tombado pelo Iepha (estadual)',k:'pmop',pl:'pmop:ide_rvpd_lim_tombamento_est_iepha_2026_pol',cor:'#1f6fb2',dash:true,src:'Iepha-MG, via IDE Ouro Preto (2026), ao vivo'},
  {id:'tmu',n:'Perímetros tombados pelo município',k:'pmop',pl:'pmop:ide_rvpd_lim_tombamento_mun_pmop_2026_pol',cor:'#c2531b',dash:true,src:'Prefeitura de Ouro Preto (2026), ao vivo'},
  {id:'btr',n:'Bens tombados e registrados',k:'pmop',pl:'pmop:ide_pclt_op_reg_tomb_fg_2023_pto',src:'Fundação Gorceix para a Prefeitura (2023), via IDE Ouro Preto, ao vivo'},
  {id:'min',n:'Minas e estruturas históricas da mineração',k:'gj',url:'dados/mapa_minas_historicas.json',src:'Plataforma Minas Antigas, tese de doutorado da UFOP (2021), com levantamentos de 2011 a 2020'},
  {id:'aqd',n:'Aquedutos da mineração na Serra do Veloso (traçado aproximado)',k:'gj',url:'dados/mapa_aquedutos_veloso.json',src:'Traçado: Plataforma Minas Antigas, tese de doutorado da UFOP (2021); cadastro e comprimentos: dissertação de mestrado da UFOP (2017)'},
  {id:'mvi',n:'Minas abertas à visita e modelos 3D',k:'gj',url:'dados/mapa_minas_visita.json',src:'Prefeitura de Ouro Preto (portal de turismo) e sites das minas, dez/2026; posição: PromoSAT e IDE Ouro Preto; modelos 3D: Sketchfab, com autoria em cada um'},
  {id:'sit',n:'Sítios arqueológicos do Iphan, por distrito',k:'gj',url:'dados/arqueologia.json',src:'Iphan (SICG), dez/2026; contagem do PromoSAT por distrito, sem a posição dos sítios'},
  {id:'bin',n:'Bens inventariados',k:'pmop',pl:'pmop:ide_pclt_op_bens_inventariados_fg_2024_pto',src:'Fundação Gorceix para a Prefeitura (2024), via IDE Ouro Preto, ao vivo'}]},
 {t:'População e renda (Censo 2022)',sec:'Cultura e Sociedade',tm:'populacao',c:[
  {id:'ren',n:'Renda mediana do responsável pelo domicílio',k:'cen',src:'IBGE, Censo 2022, agregados por setores (rendimento do responsável)'},
  {id:'neg',n:'Pessoas pretas e pardas (% dos moradores)',k:'cen',src:'IBGE, Censo 2022, agregados por setores (cor ou raça)'},
  {id:'ind',n:'O que os bairros pedem (indicações da Câmara)',k:'ind',src:'Câmara Municipal de Ouro Preto (SIGLA), indicações de 2021 a 2026; classificação PromoSAT-OP'}]},
 {t:'Serviços públicos',sec:'Cultura e Sociedade',tm:'populacao',c:[
  {id:'sau',n:'Unidades de saúde do SUS',k:'gj',url:'dados/mapa_saude.json',src:'CNES, Ministério da Saúde; atualizado toda semana'},
     {id:'fei',n:'Feiras livres, com dia e horário',k:'gj',url:'dados/feiras.json',src:'Prefeitura de Ouro Preto (16/12/2025); posição aproximada pelo PromoSAT-OP'}]},
 {t:'Pesquisa da UFOP',tm:'participacao',c:[
  {id:'ufp',n:'O que a UFOP já estudou (teses, dissertações e TCCs)',k:'ufp',src:'Repositório Institucional e Biblioteca Digital de TCCs da UFOP; localização pelo PromoSAT-OP (aproximada)'}]},
 {t:'Participação',tm:'participacao',c:[
  {id:'rel',n:'Relatos verificados da população',k:'rel',src:'PromoSAT-OP (relatos triados mensalmente; localização aproximada)'}]}
];
function css(){var s=document.createElement('style');s.textContent=[
'.wg{display:grid;grid-template-columns:300px 1fr;grid-template-rows:auto minmax(0,1fr);grid-template-areas:"start map" "side map";gap:12px}',
'.wg-start{grid-area:start}.wg-side{grid-area:side}.wg-mapw{grid-area:map}@media (min-width:821px){#v-mapa .wg{height:max(540px,calc(100vh - 128px))}}',
'.wg-side{background:var(--surface-1);border:1px solid var(--border);border-radius:12px;padding:12px 14px;min-height:0;overflow:auto;font-size:13px}',
'.wg-start .wg-busca{margin:0;background:var(--surface-1)}.wg-pre{display:block;margin-top:10px}.wg-pre select{width:100%;box-sizing:border-box;font:inherit;font-size:13px;padding:8px 9px;min-height:40px;border:1px solid var(--brand);border-radius:8px;background:var(--page);color:var(--text-primary);cursor:pointer}',
'.wg-side h4{margin:12px 0 6px;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--brand-ink)}',
'.wg-side h4:first-child{margin-top:0}',
'.wg-it{margin:3px 0}.wg-it label{display:flex;gap:7px;align-items:flex-start;cursor:pointer;line-height:1.3}',
'.wg-vh{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}',
'.wg-q{display:block;margin:8px 0}.wg-q input{width:100%;box-sizing:border-box;font:inherit;font-size:13px;padding:7px 9px;border:1px solid var(--border);border-radius:8px;background:var(--page);color:var(--text-primary)}',
'details.wg-g{border-top:1px solid var(--border);padding:2px 0}details.wg-g>summary{list-style:none;cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:6px;padding:8px 2px;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--brand-ink);font-weight:700}',
'details.wg-g>summary::-webkit-details-marker{display:none}details.wg-g>summary::after{content:"▸";font-size:12px;transition:transform .15s}details.wg-g[open]>summary::after{transform:rotate(90deg)}',
'.wg-gn{margin-left:auto;font-size:12px;letter-spacing:0;text-transform:none;color:var(--text-secondary);font-weight:600}',
'.wg-on:empty{display:none}.wg-on{background:var(--page);border:1px solid var(--border);border-radius:8px;padding:6px 8px;margin:6px 0}.wg-onh{display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;font-size:12px}',
'.wg-lk{background:none;border:0;padding:0;color:var(--brand-ink);text-decoration:underline;cursor:pointer;font:inherit;font-size:12px}',
'.wg-chip{display:inline-flex;align-items:center;gap:3px;margin:2px 4px 2px 0;padding:2px 2px 2px 8px;border-radius:999px;background:var(--surface-1);border:1px solid var(--border);font-size:12px;line-height:1.3}.wg-chip button{border:0;background:none;cursor:pointer;font-size:16px;line-height:1;padding:2px 6px;color:var(--text-primary);border-radius:999px}',
'.wg-dh{display:none}#wgFab{display:none}',
'.wg-sec{margin:12px 0 2px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--text-secondary);font-weight:700}',
'#v-mapa .wg button:focus-visible,#v-mapa .wg input:focus-visible,#v-mapa .wg select:focus-visible,#v-mapa .wg summary:focus-visible,#v-mapa .wg a:focus-visible,.wg-fx button:focus-visible{outline:3px solid #1a73e8;outline-offset:2px}',
'#wgMap:focus-visible{outline:3px solid #1a73e8;outline-offset:2px}',
'.wg-legh{display:flex;justify-content:space-between;align-items:center;gap:8px;margin:-2px 0 4px}.wg-legh button{border:0;background:none;cursor:pointer;font:inherit;font-size:12px;color:var(--brand-ink);padding:2px 0}.wg-leg.min .wg-legb{display:none}',
'@media (max-width:820px){#wgMap{height:62vh!important;min-height:380px}#wgFab{display:flex;align-items:center;gap:6px;position:absolute;left:10px;bottom:30px;z-index:700;padding:10px 14px;min-height:44px;border-radius:999px;border:0;background:var(--brand);color:#fff;font:inherit;font-weight:700;font-size:14px;box-shadow:0 2px 8px rgba(0,0,0,.25)}.wg-fabn{background:#fff;color:var(--brand-ink);border-radius:999px;padding:0 7px;font-size:12px}'
+'.wg-side{position:fixed!important;left:0;right:0;bottom:0;z-index:1500;max-height:78vh!important;overflow:auto!important;border-radius:16px 16px 0 0!important;transform:translateY(105%);transition:transform .2s;box-shadow:0 -4px 18px rgba(0,0,0,.25);padding-bottom:24px!important}.wg-side.open{transform:none}'
+'.wg-dh{display:flex;justify-content:space-between;align-items:center;position:sticky;top:-12px;background:var(--surface-1);padding:6px 0 8px;z-index:2}'
+'.wg-it label{min-height:40px;align-items:center}.wg-it input[type=checkbox]{width:20px;height:20px}#v-mapa .wg-btn,.wg-fx .wg-btn,.wg-bases button{min-height:44px}.wg-chip button{min-width:32px;min-height:32px}'
+'.wg-leg{left:auto;right:10px;bottom:22px;max-width:62vw;max-height:40vh}body.wg-noscroll{overflow:hidden}}',
'@media (prefers-reduced-motion:reduce){.wg-side,details.wg-g>summary::after{transition:none}}',
'.wg-it input[type=range]{width:120px;margin:2px 0 4px 24px;display:none}.wg-it.on input[type=range]{display:block}',
'.wg-it select{margin:2px 0 4px 24px;display:none}.wg-it.on select{display:block}',
'.wg-sw{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:5px;vertical-align:-1px}',
'.wg-mapw.cmp #wgMap{width:calc(50% - 3px)}#wgMap2{position:absolute;top:0;right:0;width:calc(50% - 3px);height:100%;border-radius:12px;border:1px solid var(--border);background:#e9e6e0}.wg-mapw.cmp #wgLeg{right:calc(50% + 13px)}.wg-cmpt{position:absolute;top:8px;z-index:800;background:rgba(255,255,255,.93);padding:3px 8px;border-radius:6px;font-size:13px;font-weight:600;color:#222;box-shadow:0 1px 4px rgba(0,0,0,.15)}.wg-cmpt.a{left:56px}.wg-cmpt.b{left:calc(50% + 10px)}.wg-cmpt .wg-btn{padding:0 6px;margin-left:4px;font-size:12px}@media (max-width:820px){.wg-mapw.cmp #wgMap{width:100%;height:44vh!important;min-height:260px}#wgMap2{position:relative;width:100%;height:44vh;min-height:260px;margin-top:6px}.wg-mapw.cmp #wgLeg{display:none}.wg-cmpt.b{left:10px;top:auto;bottom:calc(44vh - 40px)}.wg-leg2{display:none}.wg-mapw.cmp #wgFab{bottom:auto;top:calc(44vh - 60px)}}',
'.wg-mapw{position:relative}#wgMap{height:660px;border-radius:12px;border:1px solid var(--border);background:#e9e6e0}@media (min-width:821px){.wg-mapw,#wgMap{height:100%}}',
'.wg-leg{position:absolute;right:10px;bottom:22px;z-index:500;background:var(--surface-1);color:var(--text-primary);border:1px solid var(--border);border-radius:10px;padding:8px 10px;max-height:300px;max-width:260px;overflow:auto;font-size:12px;box-shadow:0 2px 8px rgba(0,0,0,.15)}',
'.wg-leg b{display:block;margin:6px 0 3px}.wg-leg b:first-child{margin-top:0}.wg-leg img{display:block;max-width:230px}',
'.wg-bases{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px}.wg-bases button{font:inherit;font-size:12px;padding:4px 8px;border-radius:6px;border:1px solid var(--border);background:var(--page);color:var(--text-primary);cursor:pointer}',
'.wg-bases button.on{background:var(--brand);color:#fff;border-color:var(--brand)}',
'.wg-pop table{border-collapse:collapse;font-size:12px}.wg-pop td{padding:2px 6px;border-bottom:1px solid #eee;vertical-align:top}.wg-pop td:first-child{color:#666}',
'.wg-mapw .leaflet-interactive:focus{outline:none}',
'.wg-pop h5{margin:6px 0 3px;font-size:12px}.wg-pop{max-height:260px;overflow:auto}',
'@media (max-width:820px){.wg{grid-template-columns:1fr;grid-template-rows:auto;grid-template-areas:"start" "map" "side"}.wg-side{max-height:none}#wgMap{height:480px}}'
].join('');document.head.appendChild(s);}
function load(tag,attrs){return new Promise(function(ok,ko){var e=document.createElement(tag);for(var k in attrs)e.setAttribute(k,attrs[k]);e.onload=ok;e.onerror=ko;document.head.appendChild(e);});}
function ll(gx,gy){var p=proj4('EPSG:31983','EPSG:4326',[X0+gx*25,Y1-gy*25]);return [p[1],p[0]];}
function dec5(a){var pts=[[a[0],a[1]]];for(var i=2;i<a.length;i+=2){var p=pts[pts.length-1];pts.push([p[0]+a[i],p[1]+a[i+1]]);}return pts.map(function(q){return ll(q[0]/5,q[1]/5);});}
function ucmLayer(L){var g=window.L.layerGroup();UCM.forEach(function(u){var sis=/Andorinhas|Lapa/.test(u.nome);var p=window.L.polygon(u.p.map(function(poly){return poly.map(dec5);}),{color:'#1b5e20',weight:1.5,fillColor:'#43a047',fillOpacity:L.op||.55});
  p.bindPopup('<div class="wg-pop"><h5>'+esc(u.nome)+'</h5><table><tr><td>Ato legal</td><td>'+esc(u.lei)+'</td></tr><tr><td>Grupo</td><td>'+(u.grupo==='Protecao Integral'?'Proteção integral':'Uso sustentável')+'</td></tr><tr><td>Área</td><td>'+String(u.ha).replace('.',',')+' ha</td></tr><tr><td>No IDE-Sisema?</td><td>'+(sis?'Sim':'Não')+'</td></tr><tr><td>Fonte</td><td>webGIS da Prefeitura de Ouro Preto (IDE-OP, 2026)</td></tr></table></div>');p.addTo(g);});return g;}
function dec(a){var pts=[[a[0],a[1]]];for(var i=2;i<a.length;i+=2){var p=pts[pts.length-1];pts.push([p[0]+a[i],p[1]+a[i+1]]);}return pts.map(function(q){return ll(q[0],q[1]);});}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function item(L){var a=L.id;return document.getElementById('wg-'+a);}
/* Painel único do 2D e do 3D (css/mapa-unico.css): busca, "No mapa agora", "Adicionar camada" e fundo.
   js/mapa-unico.js leva o mesmo painel de uma vista para a outra. */
var SUPER=[['Território',['Urbanização','Riscos e desastres','Mineração e licenças']],['Natureza',['Conservação e vegetação','Código Florestal e CAR','Água','Clima','Atrativos naturais','Monitoramento ao vivo']],['Cultura e Sociedade',['Patrimônio cultural','População e renda (Censo 2022)','Serviços públicos']],['Pesquisa e participação',['Pesquisa da UFOP','Participação']],['Limites e relevo',['Limites e base','Relevo']]];
function em3d(){var v=document.getElementById('v-mapa3d');return !!v&&v.classList.contains('on');}
function so2d(L){return L.k==='pmop'||L.k==='gbf';}
function buildSide(){
 document.getElementById('wgStart').innerHTML=fxSideHtml();
 var h='<div id="wgOn"></div><h3 class="mp-h">Adicionar camada</h3>',TC=window.PSAT_TEMAS;
 SUPER.forEach(function(sp,si){var gs=sp[1].map(function(t){return GRUPOS.filter(function(g){return g.t===t;})[0];}),n=gs.reduce(function(a,g){return a+g.c.length;},0);
  h+='<details class="mp-s" data-s="'+si+'"><summary><span>'+sp[0]+'</span><small class="mp-n">'+n+'</small></summary>';
  gs.forEach(function(g){h+='<h4 class="mp-g'+(g.tm?' tc-'+g.tm:'')+'">'+(TC&&g.tm?TC.svg(g.tm):'')+g.t+'</h4>';g.c.forEach(function(L){
   h+='<div class="wg-it'+(so2d(L)?' mp-so2d':'')+'" id="wg-'+L.id+'"><label><input type="checkbox" data-l="'+L.id+'"'+(L.on?' checked':'')+'><span>'+L.n+'</span></label></div>';});});
  h+='</details>';});
 document.getElementById('wgSide').innerHTML=h;
}
/* ordem das camadas no mapa, de baixo para cima; por padrão, imagens embaixo, áreas no meio e pontos em cima */
var ORD=[],REORD=false,FIXAS=['lim','dis','mask'];
function classe(L){if(L.w||['img','des','apg','gbf','pmop','mb','tmp'].indexOf(L.k)>=0)return 0;if(['bar','iqa','cav','sau','min','mvi','med','fei'].indexOf(L.id)>=0||['atr','fog','chu','ind','ufp','rel'].indexOf(L.k)>=0)return 2;return 1;}
function entraOrdem(L){if(FIXAS.indexOf(L.id)>=0||ORD.indexOf(L.id)>=0)return;var c=classe(L),i=ORD.length;while(i>0&&classe(findL(ORD[i-1]))>c)i--;ORD.splice(i,0,L.id);}
function painelCam(L){var k='cam-'+L.id;if(!MAP.getPane(k))MAP.createPane(k).style.opacity=L.vis==null?1:L.vis;return k;}
function aplicaOrdem(){ORD.forEach(function(id,i){var p=MAP.getPane('cam-'+id);if(p)p.style.zIndex=300+i;});}
/* cada camada ligada fica num painel próprio do Leaflet: é o que permite mudar a ordem e a transparência de qualquer uma */
function noPainel(l,k){if(l.eachLayer){if(!l._mp){l._mp=1;var ad=l.addLayer;l.addLayer=function(x){noPainel(x,k);return ad.call(this,x);};l.eachLayer(function(x){noPainel(x,k);});}}
 else if(l.options&&!l._map){if(!Object.prototype.hasOwnProperty.call(l,'options'))l.options=Object.create(l.options);l.options.pane=k;}}
function cartao(L,i,n){var id=L.id,v=Math.round((L.vis==null?1:L.vis)*100),lg=legH(id).replace(/^<b[^>]*>.*?<\/b>/,''),x='';
 if(L.per)x+='<select data-per="'+id+'" aria-label="Período de '+esc(L.n)+'">'+FPER.map(function(o){return '<option value="'+o[0]+'"'+(o[0]===L.per?' selected':'')+'>'+o[1]+'</option>';}).join('')+'</select>';
 if(L.k==='mb')lg='';
 return '<li class="mp-c'+(so2d(L)?' mp-so2d':'')+'" data-c="'+id+'"><div class="mp-ct"><b>'+esc(L.n)+'</b><button type="button" class="mp-x" data-off="'+id+'" aria-label="Desligar '+esc(L.n)+'">×</button></div><p class="mp-av">Esta camada só aparece no 2D.</p>'+(x?'<div class="mp-cx">'+x+'</div>':'')+(L.k==='mb'?'<div class="us-c">'+PSUso.lista(true)+'</div>':'')
  +(lg?'<div class="mp-lg'+(LGA[id]?' tudo':'')+'">'+lg+'</div><button type="button" class="mp-mais" data-lg="'+id+'" hidden>'+(LGA[id]?'Ver menos':'Ver toda a legenda')+'</button>':'')
  +'<div class="mp-cb"><label>Opacidade <input type="range" min="10" max="100" step="5" value="'+v+'" data-op="'+id+'" aria-label="Opacidade de '+esc(L.n)+'"><output>'+v+'%</output></label>'+(n>1?'<button type="button" data-sobe="'+id+'" title="Trazer para cima" aria-label="Trazer para cima: '+esc(L.n)+'"'+(i===n-1?' disabled':'')+'>↑</button><button type="button" data-desce="'+id+'" title="Levar para baixo" aria-label="Levar para baixo: '+esc(L.n)+'"'+(i===0?' disabled':'')+'>↓</button>':'')+'</div></li>';}
var LGA={};
function ligaCam(id,on){var L=findL(id);if(!L||on===!!ACTIVE[id])return;toggle(L,on);var cb=document.querySelector('#wgSide [data-l="'+id+'"]');if(cb)cb.checked=on;}
function moveCam(id,d){var i=ORD.indexOf(id),j=i+d;if(i<0||j<0||j>=ORD.length)return;ORD.splice(i,1);ORD.splice(j,0,id);REORD=true;aplicaOrdem();sideSync();writeHash();
 var b=document.querySelector('[data-'+(d>0?'sobe':'desce')+'="'+id+'"]');if(b){if(b.disabled)b=document.querySelector('[data-'+(d>0?'desce':'sobe')+'="'+id+'"]');b.focus();}}
function nrmL(t){return String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(Boolean).map(function(w){return w.length>3?w.replace(/ns$/,'m').replace(/(oes|aes)$/,'ao').replace(/s$/,''):w;}).join(' ');}
function sideSync(){var on=document.getElementById('wgOn');if(!on)return;var ls=ORD.filter(function(id){return ACTIVE[id];});
 document.querySelectorAll('#wgSide .mp-s').forEach(function(d){var t=d.querySelectorAll('[data-l]'),n=[].filter.call(t,function(c){return ACTIVE[c.dataset.l]&&FIXAS.indexOf(c.dataset.l)<0;}).length;d.querySelector('.mp-n').textContent=n?n+' de '+t.length:t.length;});
 var f=document.activeElement,fd=f&&on.contains(f)?f.dataset:null,fk=fd&&Object.keys(fd)[0],fv=fk&&fd[fk];
 on.innerHTML='<div class="mp-ho"><h3 class="mp-h">No mapa agora</h3>'+(ls.length>1?'<button type="button" class="wg-lk" data-off="*">Desligar todas</button>':'')+'</div>'+(ls.length?'<ul class="mp-l">'+ls.map(function(id,i){return cartao(findL(id),i,ls.length);}).reverse().join('')+'</ul>':'<p class="mp-vz">Só os limites e o fundo. Toque num atalho sobre o mapa ou escolha uma camada abaixo.</p>');
 if(fk){var nf=on.querySelector('[data-'+fk+'="'+fv+'"]');if(nf)nf.focus({preventScroll:true});}
 legMede();on.querySelectorAll('.mp-lg img').forEach(function(im){im.addEventListener('load',legMede);});
 var fb=document.getElementById('wgFab');if(fb)fb.innerHTML='☰ Camadas'+(ls.length?' <span class="wg-fabn">'+ls.length+'</span>':'');
 document.dispatchEvent(new Event('pscamadas'));}
function legMede(){document.querySelectorAll('#wgOn .mp-lg').forEach(function(l){var b=l.nextElementSibling;b.hidden=!l.classList.contains('tudo')&&l.scrollHeight<=l.clientHeight+4;});}
function drawer(open){var s=document.getElementById('mpRol');if(!s)return;s.classList.toggle('open',open);if(open)legMede();var fb=document.getElementById('wgFab');if(fb)fb.setAttribute('aria-expanded',open?'true':'false');
 if(open){var x=document.getElementById('wgSideX');if(x)x.focus();}else if(fb&&innerWidth<=860)fb.focus();}
function anunciar(t){var l=document.getElementById('wgLive');if(!l){l=document.createElement('div');l.id='wgLive';l.className='wg-vh';l.setAttribute('aria-live','polite');document.body.appendChild(l);}l.textContent='';setTimeout(function(){l.textContent=t;},60);}
function findL(id){var r=null;GRUPOS.forEach(function(g){g.c.forEach(function(L){if(L.id===id)r=L;});});return r;}
function wmsName(L){return 'IDE:'+L.w;}
function geoLayer(L){
 var M=GEO;if(L.id==='lim'){if(!MAP.getPane('limPane'))MAP.createPane('limPane').style.zIndex=405;var pl=M.municipio.map(dec);return window.L.featureGroup([window.L.polygon(pl,{color:'#1c1b19',opacity:.35,weight:3.6,fill:false,interactive:false,pane:'limPane'}),window.L.polygon(pl,Object.assign({fill:false,interactive:false,pane:'limPane',className:'wg-l-lim'},limEst()))]);}
 if(L.id==='dis'){if(!MAP.getPane('disPane')){MAP.createPane('disPane').style.zIndex=390;}var g=window.L.layerGroup();M.distritos.forEach(function(d){var p=window.L.polygon(d.p.map(dec),Object.assign({weight:1,dashArray:'4 3',fill:false,/* sem preenchimento: o clique chega às camadas de baixo */pane:'disPane'},disEst()));p.bindTooltip(d.nome,{sticky:true});p.addTo(g);});return g;}
 if(L.id==='mask'){var world=[[-90,-180],[-90,180],[90,180],[90,-180]];return window.L.polygon([world].concat(M.municipio.map(dec)),veu());}
 if(L.id==='ada'||L.id==='ads'){var g2=window.L.layerGroup();M.ada.forEach(function(a){var c=L.id==='ada'?GCOR[a[0]]:ASIT[a[7]][1],p=window.L.polygon(a[6].map(dec),{color:c,weight:1,fillColor:c,fillOpacity:L.id==='ada'?.75:.6});
   p.bindPopup('<div class="wg-pop"><h5>ADA · '+esc(M.grupos[a[0]])+'</h5><table><tr><td>Processo SLA</td><td>'+esc(a[1])+'</td></tr><tr><td>Atividade</td><td>'+esc(M.cods[a[2]])+' – '+esc(M.descs[a[2]])+'</td></tr><tr><td>Empreendedor</td><td>'+esc(M.emps[a[3]])+'</td></tr><tr><td>Situação</td><td>'+ASIT[a[7]][0]+(a[4]?' ('+a[4]+')':'')+'</td></tr><tr><td>Área no município</td><td>'+String(a[5]).replace('.',',')+' ha</td></tr></table><p><a href="#licenciamento">Ver no tema Licenciamento ambiental</a></p></div>');p.addTo(g2);});return g2;}
 if(L.id==='bar'){var g3=window.L.layerGroup();M.barragens.forEach(function(b){var alto=b.pda==='Alto';var m=window.L.circleMarker(ll(b.x,b.y),{radius:6,color:'#1c1b19',weight:2,fillColor:alto?'#1c1b19':'#ffffff',fillOpacity:1});
   m.bindPopup('<div class="wg-pop"><h5>'+esc(b.nome)+'</h5><table><tr><td>Empreendedor</td><td>'+esc(b.emp)+'</td></tr><tr><td>Finalidade</td><td>'+esc(b.fin)+'</td></tr><tr><td>Situação</td><td>'+esc(b.sit)+'</td></tr><tr><td>Dano potencial associado (2024)</td><td>'+esc(b.pda||'não informado')+'</td></tr><tr><td>Classe (2024)</td><td>'+esc(b.classe||'não informada')+'</td></tr><tr><td>Método construtivo</td><td>'+esc(b.met)+'</td></tr></table></div>');m.addTo(g3);});return g3;}
}
/* moradias por distrito (Censo 2022), as mesmas do tema Urbanização */
var UDI=null,UDC=['#fdf0d5','#f5c98a','#e8954a','#c2531b','#7d2a10'],UDT={usc:['Moradias em rua sem calçada','% das moradias da área urbana, 2022',[30,40,50,70]],usm:['Moradias sem morador fixo','Vagas ou de uso ocasional, em % das moradias, 2022',[25,35,45,55]]};
function udiCor(k,v){var q=UDT[k][2];return UDC[q.filter(function(x){return v>=x;}).length];}
function udiLayer(k){var g=window.L.layerGroup();(UDI||(UDI=fetch('dados/urbanizacao.json?v=1').then(function(r){if(!r.ok)throw 0;return r.json();}))).then(function(J){
  var D={};J.distritos.forEach(function(d){var m=d.mor['2022'];D[d.nome]=k==='usc'?(d.rua?[100-d.rua.calcada,d.rua.n]:null):[100*m.sem/(m.ocupado+m.sem),m.ocupado+m.sem];});
  GEO.distritos.forEach(function(d){var v=D[d.nome];window.L.polygon(d.p.map(dec),{color:'#5a3a22',weight:1,fillColor:v?udiCor(k,v[0]):'#bdb7ad',fillOpacity:v?.72:.45}).bindPopup('<div class="wg-pop"><h5>'+esc(d.nome)+'</h5><table><tr><td>'+UDT[k][0]+'</td><td>'+(v?'<b>'+nfd(v[0])+'%</b>':'Sem pesquisa: o distrito não tem setor urbano no Censo 2022')+'</td></tr>'+(v?'<tr><td>'+(k==='usc'?'Moradias pesquisadas':'Total de moradias')+'</td><td>'+nfd(v[1])+'</td></tr>':'')+'</table><p><a href="#urbanizacao">Ver no tema Urbanização</a></p></div>').addTo(g);});
  document.dispatchEvent(new Event('pscamadas'));}).catch(function(){UDI=null;LIVE[k]='Dados indisponíveis agora.';legend();});return g;}
function udiLeg(k){var q=UDT[k][2];return '<b>'+UDT[k][0]+'</b><div class="sub" style="font-size:12px">'+UDT[k][1]+'</div>'+UDC.map(function(c,i){return '<div><span class="wg-sw" style="background:'+c+'"></span>'+(i===0?'menos de '+q[0]+'%':i===4?q[3]+'% ou mais':q[i-1]+' a '+q[i]+'%')+'</div>';}).join('')+(k==='usc'?'<div><span class="wg-sw" style="background:#bdb7ad"></span>sem pesquisa</div>':'')+(LIVE[k]?'<div class="sub">'+esc(LIVE[k])+'</div>':'');}
function zonLayer(L){var g=window.L.layerGroup();ZON.forEach(function(z){var c=ZCOR[z.zona]||'#999';z.p.forEach(function(poly){var p=window.L.polygon(poly.map(dec),{color:c,weight:1,fillColor:c,fillOpacity:L.op||.55});
  p.bindPopup('<div class="wg-pop"><h5>'+esc(z.zona)+(ZNOME[z.zona]?' · '+ZNOME[z.zona]:'')+'</h5><table><tr><td>Área total da zona</td><td>'+z.ha.toLocaleString('pt-BR')+' ha</td></tr><tr><td>Fonte</td><td>Lei Complementar municipal nº 93/2011 (zoneamento), Prefeitura de Ouro Preto (IDE-OP)</td></tr></table></div>');p.addTo(g);});});return g;}
var RCOR={'Desmatamento':'#2e7d32','Queimada':'#e65100','Mineração':'#6d4c41','Barragem':'#37474f','Água e esgoto':'#1565c0','Lixo':'#8e24aa','Loteamento':'#c62828','Cavernas':'#00838f','Fauna':'#9e9d24'};
function rcor(c){c=c||'';for(var k in RCOR){if(c.indexOf(k)===0)return RCOR[k];}return '#d81b60';}
function relLayer(L){var g=window.L.layerGroup();REL.forEach(function(r){var la=parseFloat(r.lat),lo=parseFloat(r.lon);if(!isFinite(la)||!isFinite(lo))return;
  var m=window.L.circleMarker([la,lo],{radius:8,color:'#fff',weight:2,fillColor:rcor(r.categoria),fillOpacity:.95,bubblingMouseEvents:false});
  m.bindPopup('<div class="wg-pop"><h5>'+esc(r.categoria||r.tipo)+'</h5><table><tr><td>Protocolo</td><td>'+esc(r.protocolo)+'</td></tr><tr><td>Mês</td><td>'+esc(r.mes)+'</td></tr><tr><td>Distrito</td><td>'+esc(r.distrito)+'</td></tr><tr><td>Situação</td><td>'+esc(r.situacao)+'</td></tr><tr><td>Resumo</td><td>'+esc(r.resumo)+'</td></tr></table><div class="sub" style="font-size:12px;margin-top:4px">Localização aproximada (cerca de 500 m). Veja a aba Participe!</div></div>');m.addTo(g);});return g;}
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
var MEDC={'água':'#1f6fb2','ar':'#6b5b95'},SITF=[[20,.7,'mais de 20'],[5,.5,'6 a 20'],[1,.32,'2 a 5'],[0,.16,'1']];
var MINC={'Boca de mina':'#7a4e1d','Poço (sarilho)':'#c23b22','Ruína':'#6b6b6b'};
function gjLayer(L){var g=window.L.featureGroup();
 function draw(d){
  if(L.id==='bac'){var i=0;window.L.geoJSON(d,{style:function(){var c=BCOR[(i++)%BCOR.length];return {color:'#0b3c5d',weight:1.6,fillColor:c,fillOpacity:.18};},
    onEachFeature:function(f,l){var p=f.properties;l.bindPopup('<div class="wg-pop"><h5>'+esc(p.nome)+'</h5><table><tr><td>Área no município</td><td>'+nfd(p.km2_no_municipio,1)+' km²</td></tr><tr><td>Área total</td><td>'+nfd(p.km2_total,1)+' km²</td></tr><tr><td>Circunscrição hidrográfica</td><td>'+esc(p.ch)+'</td></tr><tr><td>Código otto</td><td>'+esc(p.otto)+'</td></tr></table><div class="sub" style="font-size:12px;margin-top:4px">"Interbacia" é a área que drena diretamente para o rio principal entre dois afluentes.</div></div>');l.options.bubblingMouseEvents=false;}}).addTo(g);}
  else if(L.id==='iqa'){var IC={'Excelente':'#1f6fb2','Bom':'#0e8a6f','Médio':'#e0a21b','Ruim':'#d9622b','Muito ruim':'#b42324'};window.L.geoJSON(d,{pointToLayer:function(f,ll){return window.L.circleMarker(ll,{radius:8,color:'#ffffff',weight:2,fillColor:IC[f.properties.classe]||'#999',fillOpacity:1,bubblingMouseEvents:false});},
    onEachFeature:function(f,l){var p=f.properties;l.bindPopup('<div class="wg-pop"><h5>'+esc(p.curso)+'</h5><table><tr><td>Estação do Igam</td><td>'+esc(p.estacao)+'</td></tr><tr><td>IQA em '+esc(p.ano)+'</td><td>'+(p.iqa!==''&&p.iqa!=null?nfd(+p.iqa,1)+' · ':'')+esc(p.classe)+'</td></tr></table><div class="sub">Série completa no tema Saneamento e qualidade da água</div></div>');}}).addTo(g);}
  else if(L.id==='cav'){window.L.geoJSON(d,{pointToLayer:function(f,ll){return window.L.circleMarker(ll,{radius:4.5,color:'#ffffff',weight:1.2,fillColor:'#5b3a8c',fillOpacity:.95,bubblingMouseEvents:false});},
    onEachFeature:function(f,l){var p=f.properties;l.bindPopup('<div class="wg-pop"><h5>'+esc(p.nome||'Cavidade')+'</h5><table><tr><td>Registro no CANIE</td><td>'+esc(p.canie)+'</td></tr><tr><td>Validação da posição</td><td>'+esc(p.validacao)+'</td></tr></table><div class="sub">Fonte: CECAV/ICMBio, via IDE-Sisema</div></div>');}}).addTo(g);}
  else if(L.id==='sau'){var SC={basica:'#0e8a6f',urgencia:'#b42324',especializada:'#4E6BDB'};window.L.geoJSON(d,{pointToLayer:function(f,ll){var g2=f.properties.grupo;return window.L.circleMarker(ll,{radius:g2==='urgencia'?7.5:6,color:'#ffffff',weight:1.6,fillColor:SC[g2]||'#666',fillOpacity:.95,bubblingMouseEvents:false});},
    onEachFeature:function(f,l){var p=f.properties,row=function(k,v){return v?'<tr><td>'+k+'</td><td>'+esc(v)+'</td></tr>':'';};l.bindPopup('<div class="wg-pop"><h5>'+esc(p.nome)+'</h5><div class="sub">'+esc(p.tipo)+'</div><table>'+row('Endereço',p.endereco)+row('Funcionamento',p.turno)+row('Código CNES',p.cnes)+'</table><div class="sub">Fonte: CNES, Ministério da Saúde. Confirme horários antes de ir.</div></div>');}}).addTo(g);}
  else if(L.id==='min'){window.L.geoJSON(d,{pointToLayer:function(f,ll){return window.L.circleMarker(ll,{radius:5,color:'#ffffff',weight:1.2,fillColor:MINC[f.properties.tipo]||'#7a4e1d',fillOpacity:.95,bubblingMouseEvents:false});},
    onEachFeature:function(f,l){var p=f.properties,row=function(k,v){return v?'<tr><td>'+k+'</td><td>'+esc(v)+'</td></tr>':'';};
     l.bindPopup('<div class="wg-pop"><h5>'+esc(p.nome||p.tipo)+'</h5><div class="sub">'+esc(p.tipo)+'</div><table>'+row('Uso atual',p.uso)+row('Acesso aberto',p.acesso==='SIM'?'sim':p.acesso==='NAO'?'não':'')+row('Em área urbana',p.area_urbana==='SIM'?'sim':p.area_urbana==='NAO'?'não':'')+row('Profundidade',p.profundidade_m?p.profundidade_m+' m':'')+row('Geologia',p.geologia)+row('Grau de risco no levantamento',p.risco?p.risco+' (escala de 1 a 6)':'')+row('Levantamento',p.levantamento)+row('Fonte',p.fonte)+'</table>'+(p.descricao?'<p style="margin:6px 0 0">'+esc(p.descricao)+'</p>':'')+'</div>',{maxWidth:320});}}).addTo(g);}
  else if(L.id==='aqd'){var aqP=function(f,l){var p=f.properties;l.bindPopup('<div class="wg-pop"><h5>'+esc(p.nome)+'</h5><div class="sub">Canal que levava água para a mineração do ouro</div><table><tr><td>Comprimento na dissertação</td><td>'+nfd(p.comprimento_dissertacao_m)+' m</td></tr><tr><td>Comprimento deste traçado</td><td>'+nfd(p.comprimento_tracado_m)+' m</td></tr><tr><td>Fonte</td><td>'+esc(p.fonte)+'</td></tr></table><div class="sub" style="font-size:12px;margin-top:4px">Posição aproximada: não serve para achar o canal no terreno nem para projeto ou obra.</div></div>',{maxWidth:Math.max(220,Math.min(320,(MAP.getSize().x||400)-130)),autoPanPaddingTopLeft:[54,120]});};
   window.L.geoJSON(d,{interactive:false,style:{color:'#ffffff',weight:6,opacity:.85}}).addTo(g);
   window.L.geoJSON(d,{style:{color:'#0b7285',weight:3,opacity:1,bubblingMouseEvents:false},onEachFeature:aqP}).addTo(g);
   window.L.geoJSON(d,{style:{color:'#0b7285',weight:18,opacity:0,bubblingMouseEvents:false},onEachFeature:aqP}).addTo(g);}
  else if(L.id==='fei'){window.L.geoJSON(d,{pointToLayer:function(f,ll){return window.L.circleMarker(ll,{radius:9,color:'#ffffff',weight:2.5,fillColor:'#b04a22',fillOpacity:1,bubblingMouseEvents:false});},
    onEachFeature:function(f,l){var p=f.properties;l.bindPopup('<div class="wg-pop"><h5>'+esc(p.nome)+'</h5><table><tr><td>Dia</td><td>'+esc(p.dia)+'</td></tr><tr><td>Horário</td><td>'+esc(p.horario)+'</td></tr><tr><td>Lugar</td><td>'+esc(p.local)+'</td></tr></table><div class="sub">Fonte: Prefeitura, dezembro de 2025. Posição aproximada. Confirme antes de ir.</div></div>');}}).addTo(g);}
  else if(L.id==='mvi'){window.L.geoJSON(d,{pointToLayer:function(f,ll){var p=f.properties;return window.L.circleMarker(ll,{radius:8,color:p.visita?'#ffffff':'#8a5a2b',weight:2,fillColor:p.visita?'#8a5a2b':'#ffffff',fillOpacity:1,bubblingMouseEvents:false});},
    onEachFeature:function(f,l){var p=f.properties,row=function(k,v){return v?'<tr><td>'+k+'</td><td>'+esc(v)+'</td></tr>':'';},a=function(u,t){return u?'<a class="wg-btn" href="'+esc(u)+'" target="_blank" rel="noopener">'+t+'</a>':'';};
     l.bindPopup('<div class="wg-pop"><h5>'+esc(p.nome)+'</h5><div class="sub">'+(p.visita?'Mina aberta à visita':'Só o modelo 3D: não está na lista de minas abertas à visita')+'</div><p style="margin:6px 0">'+esc(p.ver)+'</p><table>'+row('Endereço',p.endereco)+row('Contato',p.contato)+row('Horário',p.horario)+row('Modelo 3D',p.modelo?p.autor+', CC BY 4.0':'')+'</table><div class="wg-ext">'+(p.modelo?'<button type="button" class="wg-btn" data-m3="'+esc(p.modelo)+'" data-n="'+esc(p.nome)+'">Abrir o modelo 3D</button>':'')+a(p.site,'Site da mina')+a(p.pagina,'Página da Prefeitura')+'</div>'+(p.aproximado?'<div class="sub" style="font-size:12px">Posição aproximada, pela rua.</div>':'')+(p.visita?'<div class="sub" style="font-size:12px">Consulta de 24/12/2026. Ligue antes de ir.</div>':'')+'</div>',{maxWidth:Math.max(220,Math.min(320,(MAP.getSize().x||400)-90))});}}).addTo(g);}
  else if(L.id==='med'){window.L.geoJSON(d,{pointToLayer:function(f,ll){var p=f.properties;return window.L.circleMarker(ll,{radius:p.fora?8:6.5,color:p.fora?'#b42324':'#ffffff',weight:p.fora?3:1.6,fillColor:MEDC[p.tema],fillOpacity:.95,bubblingMouseEvents:false});},
    onEachFeature:function(f,l){var p=f.properties;l.bindPopup('<div class="wg-pop"><h5>'+esc(p.local)+'</h5><div class="sub">Medições de '+esc(p.tema)+(p.distrito?', '+esc(p.distrito):'')+'</div><table><tr><th>O que</th><th>Quando</th><th>Valor</th><th>Limite citado</th></tr>'+p.medidas.map(function(m){return '<tr><td>'+esc(m[0])+'</td><td>'+esc(m[1])+'</td><td>'+(m[5]?'<b style="color:#b42324">▲ ':'')+esc(m[2]+' '+m[3])+(m[5]?'</b>':'')+'</td><td>'+esc(m[4]||'–')+'</td></tr>';}).join('')+'</table><div class="sub" style="font-size:12px;margin-top:4px">▲ fora do limite citado no estudo. Medição contratada pela empresa, em campanha curta; não aponta a causa. Processo '+esc(p.processo)+' (busque o número no SLA); posição na p. '+esc(p.pagina_da_posicao)+' do PDF'+(p.aproximado?', arredondada aqui em cerca de 500 m por ser casa ou sítio':'')+'.</div></div>',{maxWidth:Math.min(360,MAP.getSize().x-90),maxHeight:320});}}).addTo(g);}
  else if(L.id==='sit'){var SN={};d.dist.forEach(function(x){SN[x.n]=x.s;});GEO.distritos.forEach(function(x){var n=SN[x.nome]||0,o=0;SITF.some(function(r){if(n>r[0]){o=r[1];return true;}});if(!x._r)x._r=x.p.map(dec);
    window.L.polygon(x._r,{color:'#8a5a2b',weight:1.2,fillColor:'#8a5a2b',fillOpacity:o,bubblingMouseEvents:false}).bindPopup('<div class="wg-pop"><h5>'+esc(x.nome)+'</h5><p style="margin:4px 0">'+(n?nfd(n)+(n===1?' sítio arqueológico':' sítios arqueológicos')+' no cadastro do Iphan.':'Nenhum sítio no cadastro do Iphan, o que pode indicar falta de pesquisa.')+'</p><a href="#arqueologia">Ver a lista no tema Arqueologia →</a></div>').addTo(g);});}
  else{window.L.geoJSON(d,{style:{color:'#6d597a',weight:.8,fillColor:'#b5838d',fillOpacity:.06},
    onEachFeature:function(f,l){var p=f.properties;l.bindPopup('<div class="wg-pop"><h5>Setor censitário '+esc(p.setor)+'</h5><table><tr><td>Distrito</td><td>'+esc(p.distrito)+'</td></tr><tr><td>Pessoas (2022)</td><td>'+nfd(p.pessoas)+'</td></tr><tr><td>Domicílios</td><td>'+nfd(p.domicilios)+'</td></tr><tr><td>Moradores por domicílio</td><td>'+nfd(p.moradores_por_domicilio,1)+'</td></tr><tr><td>Área</td><td>'+nfd(p.area_km2,2)+' km²</td></tr></table></div>');l.options.bubblingMouseEvents=false;}}).addTo(g);}
  LIVE[L.id]=(d.features||d.sit||[]).length;legend();}
 if(GJ[L.id])draw(GJ[L.id]);else fetch(L.url,{cache:'no-cache'}).then(function(r){if(!r.ok)throw 0;return r.json();}).then(function(d){GJ[L.id]=d;draw(d);}).catch(function(){LIVE[L.id]='Dados ainda não disponíveis.';legend();});
 return g;}
/* Bairros oficiais: imagem única do GeoServer da Prefeitura (sem CORS para dados vetoriais), com estilo e rótulos via SLD. */
var PMOP='https://webgis.ouropreto.mg.gov.br/geoserver/wms';
var BAI_SLD='<StyledLayerDescriptor version="1.0.0" xmlns="http://www.opengis.net/sld" xmlns:ogc="http://www.opengis.net/ogc"><NamedLayer><Name>pmop:ide_limt_op_limite_bairros_smduh_2021_pol</Name><UserStyle><FeatureTypeStyle><Rule><PolygonSymbolizer><Stroke><CssParameter name="stroke">#a03bb8</CssParameter><CssParameter name="stroke-width">1.8</CssParameter></Stroke></PolygonSymbolizer><TextSymbolizer><Label><ogc:PropertyName>NOME_BAIRR</ogc:PropertyName></Label><Font><CssParameter name="font-family">SansSerif</CssParameter><CssParameter name="font-size">11</CssParameter><CssParameter name="font-weight">bold</CssParameter></Font><Halo><Radius>2</Radius><Fill><CssParameter name="fill">#ffffff</CssParameter></Fill></Halo><Fill><CssParameter name="fill">#4a1657</CssParameter></Fill><VendorOption name="autoWrap">80</VendorOption><VendorOption name="maxDisplacement">20</VendorOption><VendorOption name="goodnessOfFit">0.3</VendorOption></TextSymbolizer></Rule></FeatureTypeStyle></UserStyle></NamedLayer></StyledLayerDescriptor>';
function polySld(n,c,dash){return '<StyledLayerDescriptor version="1.0.0" xmlns="http://www.opengis.net/sld" xmlns:ogc="http://www.opengis.net/ogc"><NamedLayer><Name>'+n+'</Name><UserStyle><FeatureTypeStyle><Rule><PolygonSymbolizer><Fill><CssParameter name="fill">'+c+'</CssParameter><CssParameter name="fill-opacity">0.10</CssParameter></Fill><Stroke><CssParameter name="stroke">'+c+'</CssParameter><CssParameter name="stroke-width">2.4</CssParameter>'+(dash?'<CssParameter name="stroke-dasharray">8 5</CssParameter>':'')+'</Stroke></PolygonSymbolizer></Rule></FeatureTypeStyle></UserStyle></NamedLayer></StyledLayerDescriptor>';}
function pmopLayer(L){var g=window.L.layerGroup(),ov=null,op=L.op||L.o||1,seq=0,shown=0;
 function upd(){if(!g._map)return;var m=g._map,b=m.getBounds(),sz=m.getSize();if(!sz.x)return;var r=Math.min(window.devicePixelRatio||1,2);
  var lyr=L.pl||'pmop:ide_limt_op_limite_bairros_smduh_2021_pol',sld=L.id==='bai'?BAI_SLD:(L.cor?polySld(lyr,L.cor,L.dash):null);
  var u=PMOP+'?service=WMS&version=1.1.1&request=GetMap&layers='+lyr+'&srs=EPSG:4326&format=image/png&transparent=true'
   +'&bbox='+[b.getWest(),b.getSouth(),b.getEast(),b.getNorth()].join(',')+'&width='+Math.round(sz.x*r)+'&height='+Math.round(sz.y*r)+(sld?'&SLD_BODY='+encodeURIComponent(sld):'');
  var nv=window.L.imageOverlay(u,b,{opacity:op,interactive:false,attribution:'Prefeitura de Ouro Preto (IDE-OP)'});
  var my=++seq;nv.once('load',function(){if(my<shown){g.removeLayer(nv);return;}shown=my;if(ov)g.removeLayer(ov);ov=nv;});/* imagem antiga que chega depois da nova é descartada */nv.once('error',function(){g.removeLayer(nv);LIVE[L.id]='O webGIS da Prefeitura não respondeu agora.';legend();});g.addLayer(nv);}
 g.on('add',function(){g._map.on('moveend',upd);upd();});
 g.on('remove',function(e){e.target._map&&e.target._map.off('moveend',upd);(MAP).off('moveend',upd);});
 g.setOpacity=function(v){op=v;g.eachLayer(function(l){l.setOpacity(v);});};
 return g;}
/* Relevo: imagem própria do PromoSAT (hipsometria + sombreamento do Topodata 30 m, reamostrada para Web Mercator), com os dois cumes do story. */
function imgLayer(L){var g=window.L.layerGroup(),op=L.op||L.o||.8;
 var ov=window.L.imageOverlay('assets/relevo_topodata_ouro_preto.jpg',[[-20.66,-43.96],[-20.14,-43.36]],{opacity:op,interactive:false,attribution:'Topodata/INPE, via IDE-Sisema'}).addTo(g);
 var star=window.L.divIcon({className:'',html:'<div style="font-size:26px;line-height:26px;color:#C2531B;text-shadow:0 0 3px #fff,0 0 2px #fff">&#9733;</div>',iconSize:[26,26],iconAnchor:[13,13]});
 var tri=window.L.divIcon({className:'',html:'<div style="font-size:22px;line-height:20px;color:#1c1b19;text-shadow:0 0 3px #fff,0 0 2px #fff">&#9650;</div>',iconSize:[20,20],iconAnchor:[10,12]});
 window.L.marker([-20.1846,-43.5485],{icon:star}).bindPopup('<div class="wg-pop"><h5>Ponto mais alto de Ouro Preto</h5><table><tr><td>Altitude</td><td>cerca de 1.890 m</td></tr><tr><td>Distrito</td><td>Antônio Pereira</td></tr><tr><td>Onde</td><td>Crista da serra no limite com Santa Bárbara</td></tr></table><div class="sub">Topodata/INPE (30 m). O modelo suaviza os cumes; altitude aproximada.</div></div>').addTo(g);
 var lowi=window.L.divIcon({className:'',html:'<div style="font-size:26px;line-height:26px;color:#fffcd8;text-shadow:0 0 1px #1c1b19,0 0 1px #1c1b19,0 0 2px #1c1b19,0 0 3px #1c1b19">&#9733;</div>',iconSize:[26,26],iconAnchor:[13,13]});
 window.L.marker([-20.4721,-43.4479],{icon:lowi}).bindPopup('<div class="wg-pop"><h5>Ponto mais baixo de Ouro Preto</h5><table><tr><td>Altitude</td><td>cerca de 680 m</td></tr><tr><td>Distrito</td><td>Santo Antônio do Salto</td></tr><tr><td>Onde</td><td>Fundo de vale onde o curso d\'água deixa o município, na divisa com Mariana</td></tr><tr><td>Desnível no município</td><td>cerca de 1.210 m até o ponto mais alto</td></tr></table><div class="sub">Topodata/INPE (30 m); altitude aproximada.</div></div>').addTo(g);
 window.L.marker([-20.4304,-43.4751],{icon:tri}).bindPopup('<div class="wg-pop"><h5>Pico do Itacolomi</h5><table><tr><td>Altitude</td><td>1.772 m</td></tr><tr><td>Município</td><td>Mariana (cerca de 800 m além do limite com Ouro Preto)</td></tr></table><div class="sub">Limites municipais: IDE-Sisema.</div></div>').addTo(g);
 g.setOpacity=function(v){op=v;ov.setOpacity(v);};
 return g;}
var ACOR={aberto:'#2e9d4f',sem_info:'#f2c14e',restrito:'#c62828'},ANOME={aberto:'Visitação conhecida',sem_info:'Sem informação de acesso',restrito:'Acesso restrito ou particular'};
var TCOR={cachoeira:'#1f78b4',poco:'#4fb3e8',mirante:'#8e24aa',pico:'#6d4c41',gruta:'#5b3a8c',nascente:'#26a69a'},TNOME={cachoeira:'Cachoeira',poco:'Poço ou área de banho',mirante:'Mirante',pico:'Pico',gruta:'Gruta ou entrada de caverna',nascente:'Bica ou fonte'};
var BALC={'Excelente':'#1b7f3b','Muito Boa':'#2e9d4f','Satisfatória':'#7cb342','Própria':'#2e9d4f','Imprópria':'#c62828'};
function extLinks(la,lo){var d=.02,sw=(la-d).toFixed(4)+','+(lo-d).toFixed(4),ne=(la+d).toFixed(4)+','+(lo+d).toFixed(4);
 return '<div class="wg-ext"><a class="wg-btn" href="https://pt.wikiloc.com/wikiloc/map.do?sw='+encodeURIComponent(sw)+'&ne='+encodeURIComponent(ne)+'&page=1" target="_blank" rel="noopener">Ver trilhas por perto no Wikiloc</a><a class="wg-btn" href="https://www.strava.com/maps/global-heatmap?sport=All&style=standard#14/'+(+la).toFixed(4)+'/'+(+lo).toFixed(4)+'" target="_blank" rel="noopener">Ver no mapa de calor do Strava</a></div><div class="sub" style="font-size:12px;margin-top:3px">Abre o site da plataforma, com as regras dela (o Strava pede conta gratuita). O PromoSAT-OP não copia esses dados.</div>';}
function atrData(){return getGJ('atr','dados/mapa_atrativos.json');}
function atrPop(a){var r=function(k,v){return v?'<tr><td>'+k+'</td><td>'+v+'</td></tr>':'';};
 var bal=a.balneab?'<span style="color:'+(BALC[a.condicao]||BALC[a.balneab]||'#333')+';font-weight:600">'+esc(a.balneab)+(a.condicao&&a.condicao!==a.balneab?' ('+esc(a.condicao.toLowerCase())+')':'')+'</span> no estudo de 2022'+(a.nome_bal&&a.nome_bal!==a.nome?' ("'+esc(a.nome_bal)+'")':''):'';
 return '<div class="wg-pop">'+fxBtn(a.lat,a.lon)+'<h5>'+esc(a.nome||TNOME[a.tipo])+'</h5><table>'+r('Tipo',TNOME[a.tipo])+r('Acesso','<span style="color:'+(a.acesso==='sem_info'?'#8a6d00':ACOR[a.acesso])+';font-weight:600">'+ANOME[a.acesso]+'</span>')+r('Unidade de conservação',a.uc?esc(a.uc===a.uc.toUpperCase()?bonito(a.uc.toLowerCase().replace(/(^|\s)(\S)/g,function(m,x,y){return x+y.toUpperCase();})):a.uc):'')+r('Balneabilidade',bal)+r('Altitude',a.ele?esc(String(a.ele).replace('.',','))+' m':'')+'</table>'+
  (a.acesso==='sem_info'?'<div class="sub" style="font-size:12px;margin-top:4px">Muitas cachoeiras ficam em propriedades particulares: peça autorização ao dono antes de entrar.</div>':'')+
  (a.balneab?'<div class="sub" style="font-size:12px;margin-top:4px">A qualidade da água muda com a chuva: depois de temporais, evite o banho por 24 a 48 horas.</div>':'')+
  '<div style="margin-top:6px;font-size:12px"><a href="https://www.google.com/maps/dir/?api=1&destination='+a.lat+','+a.lon+'" target="_blank" rel="noopener">Como chegar</a>'+(a.osm?' · <a href="https://www.openstreetmap.org/'+esc(a.osm)+'" target="_blank" rel="noopener">Ver ou corrigir no OpenStreetMap</a>':'')+'</div>'+extLinks(a.lat,a.lon)+'</div>';}
function atrLayer(L){var g=window.L.featureGroup();
 atrData().then(function(d){
  if(L.id==='tri'){var n=0,km=0;(d.trilhas||[]).forEach(function(t){var cor=t.acesso==='restrito'?'#c62828':(t.tipo==='rota'?'#e76f00':'#8d5524');n++;km+=t.km||0;
    var pl=window.L.polyline(t.linhas.map(function(l){return l.map(function(c){return [c[1],c[0]];});}),{color:cor,weight:t.tipo==='rota'?4:3,opacity:.9,dashArray:t.tipo==='rota'?null:'6 4'});
    pl.bindPopup('<div class="wg-pop"><h5>'+esc(t.nome||'Trilha sem nome')+'</h5><table><tr><td>Tipo</td><td>'+(t.tipo==='rota'?'Rota de caminhada':'Trilha ou caminho')+'</td></tr><tr><td>Extensão no município</td><td>cerca de '+nfd(t.km,1)+' km</td></tr><tr><td>Acesso</td><td>'+ANOME[t.acesso]+'</td></tr>'+(t.sac?'<tr><td>Dificuldade (SAC)</td><td>'+esc(t.sac.replace(/_/g,' '))+'</td></tr>':'')+'</table><div class="sub" style="font-size:12px;margin-top:4px">Traçado do OpenStreetMap, feito por voluntários. Não vá sozinho, avise alguém do roteiro e evite trilhas em dias de chuva.</div><div style="margin-top:6px;font-size:12px"><a href="https://www.openstreetmap.org/'+esc(t.osm)+'" target="_blank" rel="noopener">Ver ou corrigir no OpenStreetMap</a></div>'+extLinks(t.linhas[0][Math.floor(t.linhas[0].length/2)][1],t.linhas[0][Math.floor(t.linhas[0].length/2)][0])+'</div>');pl.addTo(g);});
   LIVE.tri=nfd(n)+' trilhas e rotas, cerca de '+nfd(km)+' km.';}
  else{var tipos=L.id==='cac'?['cachoeira','poco']:['mirante','pico','gruta','nascente'],n=0;
   (d.pontos||[]).forEach(function(a){if(tipos.indexOf(a.tipo)<0)return;n++;
    var m=L.id==='cac'?window.L.circleMarker([a.lat,a.lon],{radius:8,color:TCOR[a.tipo],weight:3,fillColor:ACOR[a.acesso],fillOpacity:1,bubblingMouseEvents:false}):window.L.circleMarker([a.lat,a.lon],{radius:6,color:'#fff',weight:1.5,fillColor:TCOR[a.tipo],fillOpacity:1,bubblingMouseEvents:false});
    m.bindPopup(atrPop(a),{maxWidth:300});if(a.nome)m.bindTooltip(a.nome,{direction:'top',offset:[0,-6]});m.addTo(g);});
   LIVE[L.id]=nfd(n)+(L.id==='cac'?' cachoeiras e poços.':' pontos.');}
  legend();
 }).catch(function(){LIVE[L.id]='Dados ainda não disponíveis.';legend();});
 return g;}
/* --- suscetibilidade a deslizamentos (grade gerada pela atualização semanal) --- */
var RISCO=null;
function riscoData(){if(RISCO)return RISCO;RISCO=fetch('dados/risco_deslizamento_cprm.json',{cache:'no-cache'}).then(function(r){if(!r.ok)throw 0;return r.json();}).then(function(m){return new Promise(function(ok,ko){var im=new Image();im.onload=function(){m.img=im;m.src=im.src;ok(m);};im.onerror=ko;im.src='dados/risco_deslizamento_cprm.png?d='+new Date().toISOString().slice(0,10);});});RISCO.catch(function(){RISCO=null;});return RISCO;}
function riscoCtx(m){if(!m.ctx){var c=document.createElement('canvas');c.width=m.img.width;c.height=m.img.height;m.ctx=c.getContext('2d',{willReadFrequently:true});m.ctx.drawImage(m.img,0,0);}return m.ctx;}
function rcl(d,i){if(d[i+3]<10)return 0;return d[i+1]>200?1:(d[i+1]<80?3:2);}
function riscoClasse(m,la,lo,R){var b=m.bounds,px=Math.round((lo-b[0][1])/m.res_graus),py=Math.round((b[1][0]-la)/m.res_graus);if(px<0||py<0||px>=m.w||py>=m.h)return null;
 var x=riscoCtx(m),x0=Math.max(0,px-R),y0=Math.max(0,py-R),d=x.getImageData(x0,y0,Math.min(m.w-x0,2*R+1),Math.min(m.h-y0,2*R+1)).data,mx=0;for(var i=0;i<d.length;i+=4){var c=rcl(d,i);if(c>mx)mx=c;}
 return {c:rcl(x.getImageData(px,py,1,1).data,0),max:mx};}
function desLayer(L){var g=window.L.layerGroup();riscoData().then(function(m){if(ACTIVE[L.id]!==g)return;var ov=window.L.imageOverlay(m.src,m.bounds,{opacity:L.op||L.o||.6,interactive:false,attribution:'SGB/CPRM'});g.addLayer(ov);g.setOpacity=function(v){ov.setOpacity(v);};}).catch(function(){LIVE.des='Dados ainda não disponíveis.';legend();});return g;}
/* --- chuva ao vivo (Cemaden) e alertas (Inmet) --- */
var CEM=null,INM=null;
function cemaden(){if(CEM&&Date.now()-CEM.t<6e5)return CEM.p;var p=new Promise(function(ok,ko){var done=false;window.estacoes=function(d){done=true;ok(d&&d[0]);};var sc=document.createElement('script');sc.src='https://resources.cemaden.gov.br/dados/311_24.json?callback=estacoes&_='+Date.now();sc.onerror=function(){ko();};document.head.appendChild(sc);setTimeout(function(){if(!done)ko();},20000);});CEM={t:Date.now(),p:p};p.catch(function(){CEM=null;});return p;}
function inmet(){if(INM)return INM;INM=fetchT('https://apiprevmet3.inmet.gov.br/avisos/ativos',30000).then(function(r){return r.json();}).then(function(j){return [].concat(j.hoje||[],j.futuro||[]).filter(function(a){return (','+a.geocodes+',').indexOf(',3146107,')>=0;});});INM.catch(function(){INM=null;});return INM;}
function fmtUTC(s){var d=new Date(String(s||'').replace(' UTC','Z').replace(' ','T'));return isNaN(d)?String(s||''):d.toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});}
function dia(d,h){var m=String(d||'').match(/(\d{4})-(\d{2})-(\d{2})/);return m?m[3]+'/'+m[2]+(h?' às '+h:''):'';}
function capw(t){t=String(t||'');return t===t.toUpperCase()?bonito(t.toLowerCase().replace(/(^|\s)(\S)/g,function(a,x,y){return x+y.toUpperCase();})):t;}
function chuCor(v){return v==null?'#9e9e9e':v<1?'#cfd8dc':v<10?'#90caf9':v<30?'#1e88e5':v<60?'#5e35b1':'#c62828';}
function chuLayer(L){var g=window.L.featureGroup();LIVE.chu='';
 cemaden().then(function(d){var est=((d&&d.estacao)||[]).filter(function(x){return x.latitude>-20.75&&x.latitude<-20.05&&x.longitude>-44.05&&x.longitude<-43.25;});
  est.forEach(function(x){var v=x.acumulado,m=window.L.circleMarker([x.latitude,x.longitude],{radius:9,color:'#fff',weight:2,fillColor:chuCor(v),fillOpacity:1,bubblingMouseEvents:false});
   m.bindTooltip(v==null?esc(x.nomeestacao)+': sem dado':(v>=1?'':esc(x.nomeestacao)+': ')+nfd(v,1)+' mm',{permanent:v!=null&&v>=1,direction:'right',offset:[8,0],className:'wg-chut'});
   m.bindPopup('<div class="wg-pop"><h5>'+esc(x.nomeestacao)+'</h5><table><tr><td>Chuva nas últimas 24 h</td><td>'+(v==null?'sem dado no momento':nfd(v,1)+' mm')+'</td></tr><tr><td>Município</td><td>'+esc(capw(x.cidade))+'</td></tr><tr><td>Rede</td><td>'+esc(x.sigla||'')+'</td></tr></table><div class="sub" style="font-size:12px;margin-top:4px">Atualizado em '+esc(fmtUTC(d.atualizado))+'. Fonte: Cemaden, ao vivo.</div></div>');m.addTo(g);});
  var ok=est.filter(function(x){return x.acumulado!=null;}),mx=ok.reduce(function(a,x){return Math.max(a,x.acumulado);},0);
  LIVE.chu=nfd(est.length)+' pluviômetros na região ('+nfd(ok.length)+' transmitindo)'+(ok.length?'; maior acumulado em 24 h: '+nfd(mx,1)+' mm':'')+'. Atualizado em '+fmtUTC(d.atualizado)+'. Fonte: Cemaden.';legend();
 }).catch(function(){LIVE.chu='O Cemaden não respondeu agora. Tente de novo em alguns minutos.';legend();});
 inmet().then(function(as){LIVE.inm=as;as.forEach(function(a){try{var gj=typeof a.poligono==='string'?JSON.parse(a.poligono):a.poligono;window.L.geoJSON(gj,{style:{color:a.aviso_cor||'#e0b000',weight:2,fill:false,dashArray:'6 4'},interactive:false}).addTo(g);}catch(e){}});legend();}).catch(function(){});
 return g;}
function alertaInmet(){var host=document.getElementById('v-mapa');if(!host||document.getElementById('wgAlerta'))return;
 inmet().then(function(as){if(!as.length)return;var d=document.createElement('details');d.id='wgAlerta';d.className='wg-alerta';d.setAttribute('role','status');
  var a0=as[0];
  d.innerHTML='<summary><span class="wg-al-i" aria-hidden="true">⚠</span><span><b>Alerta do Inmet:</b> '+esc(a0.descricao)+' ('+esc(String(a0.severidade||'').toLowerCase())+'), até '+dia(a0.data_fim,a0.hora_fim)+(as.length>1?' · e mais '+(as.length-1):'')+'</span><span class="wg-al-v">ver detalhes</span></summary><div class="wg-al-b"><ul>'+as.map(function(a){return '<li style="border-left:5px solid '+esc(a.aviso_cor||'#e0b000')+'"><b>'+esc(a.descricao)+'</b> · '+esc(a.severidade)+' · de '+dia(a.data_inicio,a.hora_inicio)+' até '+dia(a.data_fim,a.hora_fim)+(a.riscos&&a.riscos.length?'<br><span class="sub">'+esc([].concat(a.riscos).join(' '))+'</span>':'')+'</li>';}).join('')+'</ul>'+
   '<div class="wg-bb"><button type="button" class="wg-btn pri" id="wgAlChu">Ver a chuva agora no mapa</button><a class="wg-btn" href="https://portal.inmet.gov.br" target="_blank" rel="noopener">Orientações do Inmet</a></div><div class="sub" style="font-size:12px;margin-top:4px">Receba alertas da Defesa Civil por SMS: envie seu CEP para 40199. Emergência: 199 (Defesa Civil) ou 193 (Bombeiros).</div></div>';
  document.getElementById('mpAviso').appendChild(d);
  d.querySelector('#wgAlChu').onclick=function(){ligaCam('chu',true);if(!em3d())MAP.setView([-20.40,-43.55],10.5);d.open=false;};
 }).catch(function(){});}
var APPM=null,PMMAM=null;
function pmmaMeta(){if(PMMAM)return PMMAM;PMMAM=fetch('dados/pmma_prioridades.json',{cache:'no-cache'}).then(function(r){if(!r.ok)throw 0;return r.json();}).then(function(m){m.v=new Date().toISOString().slice(0,10);return m;});PMMAM.catch(function(){PMMAM=null;});return PMMAM;}
function appMeta(){if(APPM)return APPM;APPM=fetch('dados/app_vegetacao.json',{cache:'no-cache'}).then(function(r){if(!r.ok)throw 0;return r.json();});APPM.catch(function(){APPM=null;});return APPM;}
function apgLayer(L){var g=window.L.layerGroup();appMeta().then(function(m){if(ACTIVE[L.id]!==g)return;var ov=window.L.imageOverlay(L.png,m.bounds,{opacity:L.op||L.o||.9,interactive:false,attribution:'MapBiomas; Semad'});g.addLayer(ov);g.setOpacity=function(v){ov.setOpacity(v);};
 if(L.id==='apd')LIVE.apd=nfd(m.total.antropica_ha)+' ha, '+nfd(m.total.pct_antropica,1).replace('.',',')+'% das APPs do município.';else LIVE.ap8=nfd(m.convertida_pos2008_ha)+' ha.';legend();}).catch(function(){LIVE[L.id]='Dados ainda não disponíveis.';legend();});return g;}
/* temperatura das tardes no mês mais quente, em quadrados de 1 km: dados/clima_grade_1km.json, de scripts/gerar_clima_grade.py */
var TMPD=null,TMPV=null,TMPC=['#fffbd6','#fff0ab','#fee187','#fec965','#feab49','#fd8c3c','#fc5b2e','#ed2e21','#d41020','#b00026','#80002a','#4d0020'],TMP0=21,
 TMPN=[['tca','1981 a 2010'],['tcb','2041 a 2070, emissões baixas'],['tcm','2041 a 2070, emissões altas'],['tcf','2071 a 2100, emissões altas']];
function tmpMeta(){if(TMPD)return TMPD;TMPD=fetch('dados/clima_grade_1km.json',{cache:'no-cache'}).then(function(r){if(!r.ok)throw 0;return r.json();}).then(function(d){TMPV=d;return d;});TMPD.catch(function(){TMPD=null;});return TMPD;}
function tmpCor(v){return TMPC[Math.max(0,Math.min(TMPC.length-1,Math.floor(v/10)-TMP0+1))];}
function tmpLayer(L){var g=window.L.layerGroup();tmpMeta().then(function(d){if(ACTIVE[L.id]!==g)return;var K=16,c=document.createElement('canvas'),x,b=d.bounds;c.width=d.w*K;c.height=d.h*K;x=c.getContext('2d');
 if(!GEO._mr)GEO._mr=GEO.municipio.map(dec);x.beginPath();GEO._mr.forEach(function(a){a.forEach(function(q,i){var X=(q[1]-b[0][1])/(b[1][1]-b[0][1])*c.width,Y=(b[1][0]-q[0])/(b[1][0]-b[0][0])*c.height;if(i)x.lineTo(X,Y);else x.moveTo(X,Y);});x.closePath();});x.clip('evenodd');
 d.v[L.id].forEach(function(v,i){x.fillStyle=tmpCor(v);x.fillRect(i%d.w*K,Math.floor(i/d.w)*K,K,K);});
 var ov=window.L.imageOverlay(c.toDataURL('image/png'),b,{opacity:L.op||L.o,interactive:false,attribution:'CHELSA v2.1'});g.addLayer(ov);g.setOpacity=function(v){ov.setOpacity(v);};}).catch(function(){LIVE.tmp='Dados ainda não disponíveis.';legend();});return g;}
function tmpPonto(la,lo){var d=TMPV;if(!d||!TMPN.some(function(k){return ACTIVE[k[0]];}))return '';if(!GEO._mr)GEO._mr=GEO.municipio.map(dec);if(!inRings(GEO._mr,la,lo))return '';
 var b=d.bounds,i=Math.floor((lo-b[0][1])/(b[1][1]-b[0][1])*d.w),j=Math.floor((b[1][0]-la)/(b[1][0]-b[0][0])*d.h);if(i<0||j<0||i>=d.w||j>=d.h)return '';
 return '<h5>Calor das tardes no mês mais quente</h5><table>'+TMPN.map(function(k){return '<tr><td>'+k[1]+'</td><td>'+nfd(d.v[k[0]][j*d.w+i]/10,1)+' °C</td></tr>';}).join('')+'</table>';}
var IMGC={};
function pngPx(src,m,la,lo,R){var b=m.bounds,px=Math.floor((lo-b[0][1])/m.res_graus),py=Math.floor((b[1][0]-la)/m.res_graus);if(px<0||py<0||px>=m.w||py>=m.h)return Promise.resolve(null);
 return (IMGC[src]||(IMGC[src]=new Promise(function(ok,ko){var im=new Image();im.onload=function(){var c=document.createElement('canvas');c.width=im.width;c.height=im.height;var x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);ok(x);};im.onerror=ko;im.src=src;}))).then(function(x){
  var c=x.getImageData(px,py,1,1).data,near=null;if(R){var x0=Math.max(0,px-R),y0=Math.max(0,py-R),d=x.getImageData(x0,y0,2*R+1,2*R+1).data;for(var i=0;i<d.length;i+=4)if(d[i+3]>10){near=[d[i],d[i+1],d[i+2]];break;}}
  return {c:c[3]>10?[c[0],c[1],c[2]]:null,near:near};});}
var USOS=[[230,180,34,'pastagem, mosaico de usos ou lavoura'],[142,94,162,'silvicultura (eucalipto)'],[122,78,29,'mineração'],[214,40,40,'área urbanizada'],[136,136,136,'outra área não vegetada']];
function usoDe(rgb){if(!rgb)return null;var best=null,bd=1e9;USOS.forEach(function(u){var d=Math.abs(u[0]-rgb[0])+Math.abs(u[1]-rgb[1])+Math.abs(u[2]-rgb[2]);if(d<bd){bd=d;best=u[3];}});return best;}
function setOp(L,v){L.vis=+v/100;var p=MAP.getPane('cam-'+L.id);if(p)p.style.opacity=L.vis;document.dispatchEvent(new Event('pscamadas'));}
function toggle(L,on){
 var it=item(L);if(it)it.classList.toggle('on',on);
 if(ACTIVE[L.id]){MAP.removeLayer(ACTIVE[L.id]);delete ACTIVE[L.id];}
 if(!on){var oi=ORD.indexOf(L.id);if(oi>=0)ORD.splice(oi,1);if(!ORD.length)REORD=false;}
 if(on){var lay;
  if(L.w){lay=window.L.tileLayer.wms(IDE,{layers:wmsName(L),format:'image/png',transparent:true,version:'1.1.1',opacity:L.op||L.o||.9,attribution:'IDE-Sisema'});}
  else if(L.k==='zon'){lay=zonLayer(L);}
  else if(L.k==='ucm'){lay=ucmLayer(L);}
  else if(L.k==='rel'){lay=relLayer(L);}
  else if(L.k==='gj'){lay=gjLayer(L);}
  else if(L.k==='ufp'){lay=window.CONHEC?window.CONHEC.layer(L,MAP,function(){legend();}):null;}
  else if(L.k==='cen'){lay=cenLayer(L.id);}
  else if(L.k==='ind'){lay=indLayer();}
  else if(L.k==='pmop'){lay=pmopLayer(L);}
  else if(L.k==='alt'){lay=altLayer(L);}
  else if(L.k==='fog'){lay=fogLayer(L);}
  else if(L.k==='img'){lay=imgLayer(L);}
  else if(L.k==='atr'){lay=atrLayer(L);}
  else if(L.k==='des'){lay=desLayer(L);}
  else if(L.k==='apg'){lay=apgLayer(L);}
  else if(L.k==='tmp'){lay=tmpLayer(L);}
  else if(L.k==='chu'){lay=chuLayer(L);}
  else if(L.k==='rv'){lay=rvLayer(L);}
  else if(L.k==='cds'){lay=cdsLayer(L);}
  else if(L.k==='mb'){PSUso.ano(L.ano);lay=PSUso.terra(MAP,L.o);}
  else if(L.k==='urb'){lay=PSUso.urbana(L.id,L.o);}
  else if(L.k==='udi'){lay=udiLayer(L.id);}
  else if(L.k==='gbf'){lay=window.L.tileLayer('https://api.gbif.org/v2/map/occurrence/density/{z}/{x}/{y}@1x.png?srs=EPSG:3857&style=purpleYellow.poly&bin=hex&hexPerTile=40',{opacity:.85,maxZoom:20,maxNativeZoom:12,attribution:'GBIF.org'});}
  else lay=geoLayer(L);
  if(lay){ACTIVE[L.id]=lay;entraOrdem(L);if(FIXAS.indexOf(L.id)<0&&L.k!=='rv'&&L.k!=='cds'){noPainel(lay,painelCam(L));}else if(L.k==='rv'||L.k==='cds')painelCam(L);aplicaOrdem();lay.addTo(MAP);}
 }
 if(L.id==='dis')nomesDis();
 legend();writeHash();if(L&&L.n&&LOADED_UI)anunciar('Camada '+L.n+(on?' ligada':' desligada'));
}
var LOADED_UI=false,LEGMIN=null;
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-legt]');if(b){LEGMIN=!LEGMIN;legend();var nb=document.querySelector('[data-legt]');if(nb)nb.focus();}});
function legH(so){
 var h='',A=ACTIVE;if(so){A={};A[so]=ACTIVE[so];}
 if(A.ada){h+='<b>ADAs por tipologia</b>';GEO.grupos.forEach(function(g,i){h+='<div><span class="wg-sw" style="background:'+GCOR[i]+'"></span>'+esc(g)+'</div>';});}
 if(A.ads){h+='<b>ADAs por situação</b>';Object.keys(ASIT).forEach(function(k){h+='<div><span class="wg-sw" style="background:'+ASIT[k][1]+'"></span>'+ASIT[k][0]+'</div>';});}
 if(A.bar)h+='<b>Barragens</b><div><span class="wg-sw" style="background:#1c1b19;border-radius:50%"></span>Dano potencial alto (2024)</div><div><span class="wg-sw" style="background:#fff;border:2px solid #1c1b19;border-radius:50%"></span>Outras</div>';
 if(A.bac)h+='<b>Sub-bacias hidrográficas</b><div>'+(LIVE.bac||'')+' sub-bacias e interbacias (ottobacias de nível 7); clique para ver o nome</div><div class="sub" style="font-size:12px">Fonte: ANA (BHO 2017), via IDE-Sisema; agrupamento PromoSAT</div>';
 if(A.iqa)h+='<b>Qualidade da água (IQA)</b>'+[['Bom','#0e8a6f'],['Médio','#e0a21b'],['Ruim','#d9622b']].map(function(x){return '<div><span class="wg-sw" style="background:'+x[1]+';border-radius:50%"></span>'+x[0]+'</div>';}).join('')+'<div class="sub" style="font-size:12px">Classe no último ano medido. Fonte: Igam</div>';
 if(A.sau)h+='<b>Unidades de saúde do SUS</b>'+[['#0e8a6f','Atenção básica'],['#b42324','Hospital ou pronto atendimento'],['#4E6BDB','Serviço especializado']].map(function(x){return '<div><span class="wg-sw" style="background:'+x[0]+';border-radius:50%"></span>'+x[1]+'</div>';}).join('')+'<div class="sub" style="font-size:12px">Clique para ver o nome e o endereço. Fonte: CNES, Ministério da Saúde</div>';
 if(A.cav)h+='<b>Cavidades naturais</b><div><span class="wg-sw" style="background:#5b3a8c;border-radius:50%"></span>'+(typeof LIVE.cav==='number'?nfd(LIVE.cav)+' cavidades registradas no CANIE':esc(LIVE.cav||''))+'; clique para ver o registro</div><div class="sub" style="font-size:12px">Fonte: CECAV/ICMBio, via IDE-Sisema</div>';
 if(A.mvi)h+='<b>Minas abertas à visita e modelos 3D</b><div><span class="wg-sw" style="background:#8a5a2b;border-radius:50%"></span>Mina aberta à visita</div><div><span class="wg-sw" style="background:#fff;border:2px solid #8a5a2b;box-sizing:border-box;border-radius:50%"></span>Só modelo 3D</div>';
 if(A.sit)h+='<b>Sítios arqueológicos por distrito</b>'+SITF.map(function(r){return '<div><span class="wg-sw" style="background:rgba(138,90,43,'+r[1]+')"></span>'+r[2]+'</div>';}).join('')+'<div class="sub" style="font-size:12px">Sem a posição dos sítios, para não facilitar saques e danos.</div>';
 if(A.med)h+='<b>Medições dos estudos</b><div><span class="wg-sw" style="background:'+MEDC['água']+';border-radius:50%"></span>Água</div><div><span class="wg-sw" style="background:'+MEDC.ar+';border-radius:50%"></span>Ar</div><div><span class="wg-sw" style="border:3px solid #b42324;box-sizing:border-box;border-radius:50%"></span>Alguma medida fora do limite citado</div>';
 if(A.min)h+='<b>Minas e estruturas históricas</b>'+Object.keys(MINC).map(function(k){return '<div><span class="wg-sw" style="background:'+MINC[k]+';border-radius:50%"></span>'+k+'</div>';}).join('')+'<div class="sub" style="font-size:12px">'+(typeof LIVE.min==='number'?nfd(LIVE.min)+' pontos da Plataforma Minas Antigas, tese da UFOP de 2021 (levantamentos de 2011 a 2020). ':esc(LIVE.min||''))+'Poços e bocas de mina abertos são perigosos: não se aproxime sem orientação.</div>';
 if(A.aqd)h+='<b>Aquedutos da Serra do Veloso</b><div><span class="wg-sw" style="background:#0b7285;height:4px;vertical-align:3px"></span>Canal de água da mineração do ouro</div><div class="sub" style="font-size:12px">Nove trechos, em posição aproximada. O traçado soma 6,3 km dos 8,8 km medidos na dissertação da UFOP de 2017. Fonte do traçado: Plataforma Minas Antigas, tese da UFOP de 2021.</div>';
 ['ren','neg'].forEach(function(k){if(A[k])h+=cenLeg(k);});
 if(A.ind)h+='<b>O que os bairros pedem</b><div>'+(LIVE.ind||'')+'</div><div><span class="wg-sw" style="background:#e07b39;border-radius:50%"></span>círculo maior = mais indicações; clique para ver os temas</div><div class="sub" style="font-size:12px">Indicações da Câmara Municipal, 2021 a 2026, localizadas pelo bairro, distrito ou rua citados no texto. Fonte: SIGLA/CMOP; classificação PromoSAT-OP</div>';
 if(A.set)h+='<b>Setores censitários (2022)</b><div>'+(LIVE.set||'')+' setores; clique para ver população e domicílios</div><div class="sub" style="font-size:12px">Fonte: IBGE, Censo 2022, via IDE-Sisema</div>';
 if(A.alt){h+='<b>Alertas de desmatamento (MapBiomas Alerta)</b>'+(LIVE.alt?'<div>'+LIVE.alt+'</div>':'<div>Carregando…</div>')+'<div><span class="wg-sw" style="background:#ffd23f;border:1px solid #7a1d0c"></span>Detectado nos últimos 12 meses</div><div><span class="wg-sw" style="background:#d81b1b;border:1px solid #7a1d0c"></span>Mais antigo</div><div class="sub" style="font-size:12px">Clique num alerta para ver o laudo. Fonte: MapBiomas Alerta, ao vivo.</div>';}
 if(A.fog){h+='<b>Focos de calor (INPE)</b>'+(LIVE.fog?'<div>'+LIVE.fog+'</div>':'<div>Carregando…</div>')+'<div class="sub" style="font-size:12px">Satélite de referência do INPE, que permite comparar anos. Um foco indica fogo ativo no momento da passagem do satélite, não a área queimada. Fonte: Programa Queimadas/INPE, ao vivo.</div>';}
 if(A.ufp&&window.CONHEC)h+=window.CONHEC.legend();
 if(A.rel){var nr=REL.filter(function(r){return isFinite(parseFloat(r.lat));}).length;h+='<b>Relatos verificados</b>'+(nr?'<div>'+nr+' relato(s) publicado(s), localização aproximada</div>':'<div>Ainda não há relatos publicados</div>');}
 if(A.mde)h+='<b>Altitude e relevo sombreado</b><div style="height:12px;border-radius:3px;background:linear-gradient(90deg,#ffffe9,#feeeb0,#fec663,#f28c3b,#c25f29,#7d462b)"></div><div style="display:flex;justify-content:space-between;font-size:12px"><span>600 m</span><span>1.250 m</span><span>1.900 m</span></div><div><span style="color:#C2531B">&#9733;</span> Ponto mais alto de Ouro Preto (cerca de 1.890 m)</div><div><span style="color:#fffcd8;text-shadow:0 0 1px #1c1b19,0 0 2px #1c1b19">&#9733;</span> Ponto mais baixo de Ouro Preto (cerca de 680 m)</div><div>&#9650; Pico do Itacolomi (1.772 m, em Mariana)</div><div class="sub" style="font-size:12px">Altitudes do Topodata (30 m). A vista 3D usa outro modelo de terreno (GEM-15), que indica cerca de 1.880 m e 650 m nos extremos. Clique no mapa para ver a altitude do ponto. Fonte: Topodata/INPE (30 m), via IDE-Sisema</div>';
 if(A.des)h+='<b>Suscetibilidade a deslizamentos</b>'+[['#c81e1e','Alta'],['#f59628','Média'],['#ffe678','Baixa']].map(function(x){return '<div><span class="wg-sw" style="background:'+x[0]+'"></span>'+x[1]+'</div>';}).join('')+'<div class="sub" style="font-size:12px">Propensão natural do terreno a deslizar; não é o mapa de áreas de risco da Defesa Civil. Fonte: SGB/CPRM (2024), via Prefeitura.</div>';
 if(A.chu)h+='<b>Chuva nas últimas 24 h (Cemaden)</b>'+[['#cfd8dc','menos de 1 mm'],['#90caf9','1 a 10 mm'],['#1e88e5','10 a 30 mm'],['#5e35b1','30 a 60 mm'],['#c62828','mais de 60 mm'],['#9e9e9e','sem dado no momento']].map(function(x){return '<div><span class="wg-sw" style="background:'+x[0]+';border-radius:50%"></span>'+x[1]+'</div>';}).join('')+'<div class="sub" style="font-size:12px">'+(LIVE.chu||'Carregando…')+(LIVE.inm&&LIVE.inm.length?' Linha tracejada: área do alerta do Inmet.':'')+'</div>';
 if(A.apd)h+='<b>APPs sem vegetação nativa (2025)</b>'+[['#e6b422','Pastagem, mosaico de usos e lavouras'],['#8e5ea2','Silvicultura (eucalipto)'],['#7a4e1d','Mineração'],['#d62828','Área urbanizada'],['#888888','Outras áreas não vegetadas']].map(function(x){return '<div><span class="wg-sw" style="background:'+x[0]+'"></span>'+x[1]+'</div>';}).join('')+'<div class="sub" style="font-size:12px">'+(LIVE.apd||'')+' Indícios para priorizar recuperação, não prova de irregularidade: o Código Florestal admite usos consolidados antes de 22/7/2008 e a classificação por satélite tem erros.</div>';
 if(A.ap8)h+='<b>APPs convertidas depois de 2008</b><div><span class="wg-sw" style="background:#e0218a"></span>Vegetação nativa em 2008, uso antrópico em 2025</div><div class="sub" style="font-size:12px">'+(LIVE.ap8||'')+' 22/7/2008 é o marco do Código Florestal para áreas consolidadas. Indício a ser verificado em campo.</div>';
 if(A.cac)h+='<b>Cachoeiras e poços</b>'+[['aberto','Visitação conhecida (parque, ponto monitorado ou atrativo turístico)'],['sem_info','Sem informação de acesso: pode ser área particular'],['restrito','Acesso restrito ou particular']].map(function(x){return '<div><span class="wg-sw" style="background:'+ACOR[x[0]]+';border-radius:50%;border:2px solid #1f78b4"></span>'+x[1]+'</div>';}).join('')+'<div class="sub" style="font-size:12px">'+(LIVE.cac||'')+' Clique para ver a balneabilidade (UFOP/Prefeitura, 2022), quando houver.</div>';
 if(A.tri)h+='<b>Trilhas e caminhos</b><div><span class="wg-sw" style="background:#8d5524;height:3px;vertical-align:3px"></span>Trilha ou caminho com nome</div><div><span class="wg-sw" style="background:#e76f00;height:4px;vertical-align:3px"></span>Rota de caminhada</div><div><span class="wg-sw" style="background:#c62828;height:3px;vertical-align:3px"></span>Acesso restrito</div><div class="sub" style="font-size:12px">'+(LIVE.tri||'')+' Traçado colaborativo do OpenStreetMap: confira as condições antes de sair.</div>';
 if(A.mir)h+='<b>Mirantes, picos e grutas</b>'+[['mirante','Mirante'],['pico','Pico'],['gruta','Gruta ou entrada de caverna'],['nascente','Bica ou fonte']].map(function(x){return '<div><span class="wg-sw" style="background:'+TCOR[x[0]]+';border-radius:50%"></span>'+x[1]+'</div>';}).join('');
 if(A.ucm)h+='<b>UCs municipais</b><div><span class="wg-sw" style="background:#43a047;border:1px solid #1b5e20"></span>Proteção integral (6 UCs; 4 não constam do IDE-Sisema)</div>';
 if(A.mb)h+='<b>Uso e cobertura da terra</b>'+PSUso.lista(false)+'<div class="sub" style="font-size:12px">Clique no mapa para ver a história do lugar. O satélite enxerga quadrados de 30 metros.</div>';
 [['idd','Idade da área urbanizada'],['uzn','Área urbanizada depois de 2011, por zona'],['udc','Área urbanizada depois de 2011, por inclinação']].forEach(function(x){if(A[x[0]])h+='<b>'+x[1]+'</b>'+PSUso.legUrb(x[0])+'<div class="sub" style="font-size:12px">'+(x[0]==='uzn'?'Estar fora das zonas não prova irregularidade. ':'')+'Quadrados de 30 metros: serve para a tendência, não para o lote.</div>';});
 ['usc','usm'].forEach(function(k){if(A[k])h+=udiLeg(k);});
 if(TMPN.some(function(k){return A[k[0]];}))h+='<b>Calor das tardes no mês mais quente</b><div>'+TMPN.filter(function(k){return A[k[0]];}).map(function(k){return k[1];}).join('; ')+'</div><div style="display:flex;height:12px;border-radius:3px;overflow:hidden">'+TMPC.map(function(c){return '<span style="flex:1;background:'+c+'"></span>';}).join('')+'</div><div style="display:flex;justify-content:space-between;font-size:12px"><span>até 21 °C</span><span>26 °C</span><span>31 °C ou mais</span></div><div class="sub" style="font-size:12px">'+(LIVE.tmp||'')+' Média das máximas do dia no mês mais quente, em quadrados de 1 km. É estimativa de modelo, não medição: clique para ver os quatro números. O futuro é a média de cinco modelos, dois deles dos que mais aquecem. Fonte: CHELSA v2.1.</div>';
 if(A.zon){h+='<b>Zoneamento de 2011</b>';ZON.forEach(function(z){h+='<div><span class="wg-sw" style="background:'+(ZCOR[z.zona]||'#999')+'"></span>'+esc(z.zona)+(ZNOME[z.zona]?' – '+ZNOME[z.zona]:'')+'</div>';});}
 GRUPOS.forEach(function(g){g.c.forEach(function(L){if(L.w&&A[L.id])h+='<b>'+esc(L.n)+'</b><img alt="" loading="lazy" src="'+IDE+'?service=WMS&request=GetLegendGraphic&format=image/png&version=1.1.1&layer='+encodeURIComponent(wmsName(L))+'&legend_options=fontAntiAliasing:true;fontSize:10">'+'<div class="sub" style="font-size:12px">'+(L.nota?esc(L.nota)+' ':'')+'Fonte: '+esc(L.src)+'</div>';});});
 GRUPOS.forEach(function(g){g.c.forEach(function(Lx){if(Lx.k==='pmop'&&Lx.id!=='bai'&&A[Lx.id]){h+='<b>'+esc(Lx.n)+'</b>'+(Lx.cor?'<div><span class="wg-sw" style="background:transparent;border:2px '+(Lx.dash?'dashed ':'solid ')+Lx.cor+'"></span>'+(Lx.id==='rl'?'limite da reserva declarada':'limite do perímetro')+'</div>':'<img alt="" loading="lazy" src="'+PMOP+'?service=WMS&request=GetLegendGraphic&format=image/png&version=1.1.1&layer='+encodeURIComponent(Lx.pl)+'">')+(Lx.nota?'<div class="sub" style="font-size:12px">'+esc(Lx.nota)+'</div>':'')+(LIVE[Lx.id]?'<div class="sub">'+esc(LIVE[Lx.id])+'</div>':'');}});});
 if(A.gbf)h+='<b>Onde a biodiversidade foi registrada</b><div style="display:flex;align-items:center;gap:6px;margin:3px 0"><span style="font-size:12px">poucos</span><span style="flex:1;height:10px;border-radius:2px;background:linear-gradient(90deg,#5b2a86,#b43f8c,#ef7d4b,#fde74c)"></span><span style="font-size:12px">muitos</span></div><div class="sub" style="font-size:12px">Cada hexágono soma os registros de ocorrência de plantas e animais no GBIF. Cor mais clara = mais registros. Mostra onde se procurou mais, não necessariamente onde há mais espécies. Áreas sem cor não têm registro. Fonte: GBIF.org</div>';
 if(A.cds)h+='<b>Córregos da Sede</b><div><span class="wg-sw" style="background:#2fa8ff;height:5px;vertical-align:3px;box-shadow:0 0 0 1px #0a2a47"></span>Com nome nas fontes</div><div><span class="wg-sw" style="background:#e3f4ff;height:3px;vertical-align:3px;box-shadow:0 0 0 1px #0a2a47"></span>Nome a confirmar</div><div><span class="wg-sw" style="background:#ff2d2d;height:4px;vertical-align:3px"></span>Provavelmente coberto ou canalizado (estimativa)</div><div class="sub" style="font-size:12px">Clique num córrego para ver o nome e a fonte. O traçado pode se afastar algumas dezenas de metros do leito real.</div>';
 if(A.rv)h+='<b>Rios e córregos</b><div><span class="wg-sw" style="background:#1f86ff;height:4px;vertical-align:3px;box-shadow:0 0 0 1px #0a2a47"></span>Rio (mais de 200 km² drenados)</div><div><span class="wg-sw" style="background:#2b93ff;height:3px;vertical-align:3px"></span>Ribeirão ou córrego maior (20 a 200 km²)</div><div><span class="wg-sw" style="background:#56b4ff;height:2px;vertical-align:3px"></span>Córrego (menos de 20 km²; os menores aparecem ao aproximar)</div><div class="sub" style="font-size:12px">Os rios maiores seguem o desenho feito sobre imagens de satélite (© colaboradores do OpenStreetMap). A maioria dos córregos pequenos, escondidos pela mata, é estimada pelo relevo (GEM-15, 15 m) e pode se afastar algumas dezenas de metros. Nomes: Igam e ANA.</div>';
 if(A.bai)h+='<b>Bairros oficiais (PMOP 2021)</b><div><span class="wg-sw" style="background:transparent;border:2px solid #a03bb8"></span>Limites dos bairros da sede'+(LIVE.bai?' · '+esc(LIVE.bai):'')+'</div>';
 return h;}
function legend(){var h=legH();
 if(LEGMIN===null)LEGMIN=window.innerWidth<=860;LEG.classList.toggle('min',LEGMIN);LEG.classList.toggle('vazia',!h);LEG.innerHTML='<div class="wg-legh"><b style="margin:0">Legenda</b><button type="button" data-legt="1" aria-expanded="'+(!LEGMIN)+'">'+(LEGMIN?'Mostrar':'Recolher')+'</button></div><div class="wg-legb">'+(h||'<span class="sub">Ligue uma camada para ver a legenda.</span>')+'</div>';
 sideSync();
}
function fxBtn(la,lo){return '<button class="wg-fxbtn" type="button" data-la="'+la+'" data-lo="'+lo+'"><span class="wg-fxi" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/></svg></span><span class="wg-fxt"><b>Abrir a Ficha do Lugar</b><small>Tudo o que os dados públicos dizem sobre este ponto</small></span><span class="wg-fxa" aria-hidden="true">→</span></button>';}
function featureInfo(e){if(MS.on)return;
 var act=[];GRUPOS.forEach(function(g){g.c.forEach(function(L){if(L.w&&ACTIVE[L.id])act.push(L);});});
 if(ACTIVE.mde)act.push({id:'elev',n:'Altitude (Topodata 30 m)',w:'ide_0201_mg_mapa_altimetrico_topodata_30m'});
 var la0=e.latlng.lat,lo0=e.latlng.lng,rvH='',fb0=fxBtn(la0,lo0)+agBtn(la0,lo0)+tmpPonto(la0,lo0),fb=fb0+(ACTIVE.rv||ACTIVE.cds?'<div class="wg-rvp"></div>':'')+'<div class="wg-usp"></div>',usH='';
 PSUso.ponto(la0,lo0,function(id){return !!ACTIVE[id];}).then(function(t){usH=t;var el=document.querySelector('.leaflet-popup .wg-usp');if(el)el.innerHTML=t;});
 var mostraRv=function(){var el=document.querySelector('.leaflet-popup .wg-rvp');if(el)el.innerHTML=rvH;};
 if(ACTIVE.cds&&window.PSRelevo)PSRelevo.corregoPerto(la0,lo0,Math.max(25,14*156543*Math.cos(la0*Math.PI/180)/Math.pow(2,MAP.getZoom()))).then(function(r){if(r)rvH=cdsTab(r);else if(ACTIVE.rv)return rvClique();mostraRv();}).catch(function(){});
 else if(ACTIVE.rv&&window.PSRelevo)rvClique();
 function rvClique(){return PSRelevo.rioPerto(la0,lo0,150).then(function(r){if(!r)return;rvH='<table><tr><td>Curso d’água mais próximo</td><td>'+(r.nome?esc(r.nome):'Sem nome nas fontes oficiais'+(r.jus?' ('+esc(r.jus)+')':''))+', a '+Math.round(r.dist)+' m</td></tr></table>';
  mostraRv();});}
 if(!act.length){window.L.popup({maxWidth:300}).setLatLng(e.latlng).setContent('<div class="wg-pop">'+fb+'<span class="sub">Quem mora por perto, saúde, regras urbanísticas, patrimônio, natureza, mineração e o que a UFOP já estudou ali.</span></div>').openOn(MAP);return;}act=act.slice(-4).reverse();
 var pt=MAP.latLngToContainerPoint(e.latlng,MAP.getZoom()),sz=MAP.getSize(),b=MAP.getBounds();
 var bbox=[b.getWest(),b.getSouth(),b.getEast(),b.getNorth()].join(',');
 var pop=window.L.popup({maxWidth:340}).setLatLng(e.latlng).setContent('<div class="wg-pop">'+fb+'Consultando a IDE-Sisema…</div>').openOn(MAP);
 Promise.all(act.map(function(L){var n=wmsName(L);
  var u=IDE+'?service=WMS&version=1.1.1&request=GetFeatureInfo&layers='+n+'&query_layers='+n+'&styles=&srs=EPSG:4326&bbox='+bbox+'&width='+sz.x+'&height='+sz.y+'&x='+Math.round(pt.x)+'&y='+Math.round(pt.y)+'&info_format=application/json&feature_count=3&buffer=6';
  return fetch(u).then(function(r){return r.json();}).then(function(j){return {L:L,f:(j.features||[])};}).catch(function(){return {L:L,f:[],err:true};});}))
 .then(function(rs){var h='';rs.forEach(function(r){if(!r.f.length)return;r.f.forEach(function(f){h+='<h5>'+esc(r.L.n)+'</h5><table>';var k=0,PR=privProps(f.properties,r.L.id);for(var p in PR){var v=PR[p];if(v===null||v===''||SKIP.indexOf(p.toLowerCase())>=0||p.toLowerCase().indexOf('shape_')===0||labF(p)==='')continue;if(++k>14)break;if(p==='elev'){p='Altitude';v=nfd(v)+' m';}if(p==='class_dec'){p='Declividade';v=({1:'Plano (0–3%)',2:'Suave ondulado (3–8%)',3:'Ondulado (8–20%)',4:'Forte ondulado (20–45%)',5:'Montanhoso (45–75%)',6:'Escarpado (acima de 75%)'})[v]||v;}var vv=valF(p,v);h+='<tr><td>'+esc(labF(p))+'</td><td>'+(vv.html?vv.html:esc(vv))+'</td></tr>';}h+='</table>';});});
  pop.setContent('<div class="wg-pop">'+fb0+(ACTIVE.rv||ACTIVE.cds?'<div class="wg-rvp">'+rvH+'</div>':'')+'<div class="wg-usp">'+usH+'</div>'+(h||'Nenhum dado das camadas ligadas neste ponto.')+'</div>');});
}
function bases(){
 var SAT0='https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
 var defs=[['Mapa claro','https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}','Mapa base © Esri, HERE, Garmin, © OpenStreetMap'],
  ['Satélite',PSSat.url||SAT0,PSSat.credito],
  ['Ruas','https://tile.openstreetmap.org/{z}/{x}/{y}.png','© colaboradores do OpenStreetMap'],
  ['Relevo','https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png','© OpenStreetMap, SRTM, © OpenTopoMap (CC-BY-SA)']];
 var box=document.getElementById('wgBases');
 // telas de alta densidade: o satélite vem um nível mais fino, em blocos com metade do tamanho (só com a chave de js/satelite.js)
 var fino=PSSat.url&&window.L.Browser.retina;
 defs.forEach(function(d,i){var op={attribution:d[2],maxZoom:20,maxNativeZoom:[16,18,19,17][i]};if(i===1&&fino){op.tileSize=128;op.zoomOffset=1;op.maxNativeZoom=17;}BASES[d[0]]=window.L.tileLayer(d[1],op);
  // chave vencida ou cota do mês esgotada: volta ao serviço sem chave
  if(i===1&&PSSat.url){var ok=0,er=0,b=BASES[d[0]];b.on('tileload',function(){ok++;});b.on('tileerror',function(){if(++er<4||ok||b._volta)return;b._volta=1;Object.assign(b.options,{tileSize:256,zoomOffset:0,maxNativeZoom:18});b.setUrl(SAT0);});}
  var bt=document.createElement('button');bt.textContent=d[0];bt.onclick=function(){setBase(d[0]);};box.appendChild(bt);});
 setBase('Satélite');
}
// fora do município: véu claro nos mapas desenhados e escuro, mais leve, sobre o satélite
function veu(){var sat=CURBASE&&CURBASE===BASES['Satélite'];return {stroke:false,interactive:false,fillColor:sat?'#1c1b19':'#ffffff',fillOpacity:sat?.5:.55,className:'wg-l-veu'};}
/* sobre o satélite, limite dourado, distritos em branco e nomes dos distritos */
function noSat(){return !!CURBASE&&CURBASE===BASES['Satélite'];}
function limEst(){return noSat()?{color:'#ffc04d',weight:2.6}:{color:'#e07a1f',weight:1.8};}
function disEst(){return noSat()?{color:'#fff',opacity:.7}:{color:'#555',opacity:1};}
function satEst(){document.getElementById('wgMap').classList.toggle('wg-sat',noSat());if(ACTIVE.lim&&ACTIVE.lim.eachLayer)ACTIVE.lim.eachLayer(function(l){if(l.options.className==='wg-l-lim')l.setStyle(limEst());});
 if(ACTIVE.dis&&ACTIVE.dis.eachLayer)ACTIVE.dis.eachLayer(function(l){if(l.setStyle)l.setStyle(disEst());});nomesDis();}
var DNOM=null;
function nomesDis(){if(!MAP||!GEO)return;if(!DNOM){DNOM=[];fetch('assets/maquete3d/rotulos.json?v=3').then(function(r){return r.json();}).then(function(R){
  R.filter(function(o){return o.k==='sede'||o.k==='dist';}).sort(function(a,b){return a.k==='sede'?-1:b.k==='sede'?1:0;}).forEach(function(o){var p=proj4('EPSG:31983','EPSG:4326',[o.x,o.y]),s=o.k==='sede',n=s?'Ouro Preto':o.n;
   DNOM.push({m:window.L.marker([p[1],p[0]],{interactive:false,keyboard:false,icon:window.L.divIcon({className:'wg-dn'+(s?' sede':''),html:'<span>'+esc(n)+'</span>',iconSize:[0,0]})}),w:n.length*(s?10:7.4)+8,h:s?24:18});});
  MAP.on('zoomend',nomesDis);nomesDis();}).catch(function(){});return;}
 var z=MAP.getZoom(),T=[];DNOM.forEach(function(o){if(!ACTIVE.dis){if(MAP.hasLayer(o.m))MAP.removeLayer(o.m);return;}if(!MAP.hasLayer(o.m))o.m.addTo(MAP);
  var p=MAP.latLngToLayerPoint(o.m.getLatLng()),r=[p.x-o.w/2,p.y-o.h/2,p.x+o.w/2,p.y+o.h/2],f=z<9.5||z>14||T.some(function(t){return r[0]<t[2]&&r[2]>t[0]&&r[1]<t[3]&&r[3]>t[1];});
  if(!f)T.push(r);o.m.getElement().classList.toggle('fora',f);});}
/* abertura: o contorno do município é traçado, o entorno escurece e os nomes aparecem (só sem link de vista) */
function abertura(){if(!noSat()||!window.matchMedia||matchMedia('(prefers-reduced-motion:reduce)').matches)return;var m=document.getElementById('wgMap');
 m.querySelectorAll('.wg-l-lim').forEach(function(p){p.setAttribute('pathLength','1');});m.classList.add('wg-intro');
 var fim=function(){m.classList.remove('wg-intro');MAP.off('zoomstart',fim);};MAP.on('zoomstart',fim);setTimeout(fim,3400);}
function setBase(n){if(CURBASE)MAP.removeLayer(CURBASE);CURBASE=BASES[n].addTo(MAP);CURBASE.bringToBack();if(ACTIVE.mask&&ACTIVE.mask.setStyle)ACTIVE.mask.setStyle(veu());satEst();document.querySelectorAll('#wgBases button').forEach(function(b){b.classList.toggle('on',b.textContent===n);});if(GOO)GOO.ver();writeHash();}
/* troca 2D <-> 3D: as duas vistas compartilham centro e escala por window.PSVista */
function vistaPub(){if(!MAP||!MAP.getSize().x||!document.getElementById('v-mapa').classList.contains('on'))return;var c=MAP.getCenter(),z=MAP.getSize();window.PSVista={src:'2d',t:Date.now(),lat:c.lat,lng:c.lng,z:MAP.getZoom(),h:z.y,w:z.x};}
function vista3d(){var v=window.PSVista;if(!MAP||!v||v.src!=='3d'||v.t<=(FX.v3t||0))return;FX.v3t=v.t;MAP.setView([v.lat,v.lng],Math.max(9,Math.min(18,v.z)),{animate:false});}
var MP3=false;
function init(){
 if(LOADED){if(MAP)setTimeout(function(){if(em3d())return;MAP.invalidateSize();vista3d();vistaPub();},50);return;}
 LOADED=true;css();
 var host=document.getElementById('wgSide');if(!host)return;host.innerHTML='<p class="sub">Carregando o mapa…</p>';
 load('link',{rel:'stylesheet',href:'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css'});
 load('script',{src:'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js'})
 .then(function(){return load('script',{src:'https://cdnjs.cloudflare.com/ajax/libs/proj4js/2.11.0/proj4.js'});})
 .then(function(){return Promise.all([fetch('dados/mapa_mineracao.json').then(function(r){return r.json();}),fetch('dados/mapa_zoneamento.json').then(function(r){return r.json();}),fetch('dados/mapa_ucs_municipais.json').then(function(r){return r.json();}),fetch('dados/relatos.csv',{cache:'no-cache'}).then(function(r){return r.ok?r.text():'';}).catch(function(){return '';})]);})
 .then(function(d){GEO=d[0];ZON=d[1];UCM=d[2];REL=(d[3]&&window.parseCSV)?window.parseCSV(d[3]).filter(function(r){return r.protocolo;}):[];
  proj4.defs('EPSG:31983','+proj=utm +zone=23 +south +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs');
  buildSide();MP3=em3d();
  MAP=window.L.map('wgMap',{zoomControl:true,zoomSnap:0.25});if(MP3)MAP.setView([-20.39673,-43.66753],10.75);else MAP.fitBounds(window.L.polygon(GEO.municipio.map(dec)).getBounds(),window.innerWidth<=820?{paddingTopLeft:[12,76],paddingBottomRight:[12,76]}:{padding:[24,24]});
  window.L.control.scale({imperial:false}).addTo(MAP);
  LEG=document.getElementById('wgLeg');window.L.DomEvent.disableScrollPropagation(LEG);window.L.DomEvent.disableClickPropagation(LEG);
  bases();
  if(window.PSGoogle2d){GOO=PSGoogle2d(MAP,{pode:function(){return noSat()&&!em3d()&&!SW.on&&!CMP.on;},esri:function(){return BASES['Satélite'];}});GOO.ver();document.addEventListener('psmapa',function(){setTimeout(GOO.ver,60);});}
  GRUPOS.forEach(function(g){g.c.forEach(function(L){if(L.on)toggle(L,true);});});
  MAP.on('click',featureInfo);
  host.addEventListener('change',function(e){var t=e.target;
   if(t.dataset.l)toggle(findL(t.dataset.l),t.checked);
   
   if(t.dataset.per){var Lp=findL(t.dataset.per);Lp.per=t.value;if(ACTIVE[Lp.id])toggle(Lp,true);}});
 host.addEventListener('input',function(e){var t=e.target;if(t.dataset.op){t.parentNode.querySelector('output').textContent=t.value+'%';setOp(findL(t.dataset.op),t.value);}});
 var side=document.getElementById('wgSide');
 side.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;var d=b.dataset;if(d.off){if(d.off==='*')ORD.slice().forEach(function(id){ligaCam(id,false);});else ligaCam(d.off,false);var f=document.querySelector('#wgOn button');if(f)f.focus();}else if(d.sobe)moveCam(d.sobe,1);else if(d.desce)moveCam(d.desce,-1);else if(d.lg){LGA[d.lg]=!LGA[d.lg];sideSync();}});
 PSUso.aoMudar(function(q){var L=findL('mb');L.ano=PSUso.ano();if(q==='erro'){toast('Os dados desta camada não carregaram. Desligue e ligue de novo para tentar outra vez.');return;}if(q!=='ano')legend();writeHash();});
  fxInit();
 }).catch(function(err){host.innerHTML='<p class="sub">Não foi possível carregar o mapa ('+esc(err&&err.message||err)+'). Recarregue a página.</p>';});
}
/* ================= Ficha do lugar, link compartilhável e antes/depois ================= */
var WFS=IDE.replace(/\/wms$/,'/wfs'),FX={pmop:null,pt:null,mk:null,seq:0,label:'',lastHash:''},SW={on:false,src:'esri',a:'2014',b:'2026',la:null,lb:null,pos:.5};
var SWY=['2016','2018','2019','2020','2021','2022','2023','2024','2025'];
var DECL={1:'Plano (0–3%)',2:'Suave ondulado (3–8%)',3:'Ondulado (8–20%)',4:'Forte ondulado (20–45%)',5:'Montanhoso (45–75%)',6:'Escarpado (acima de 75%)'};
function fxCss(){var s=document.createElement('style');s.textContent=[
'.wg-busca{background:var(--page);border:1px solid var(--border);border-radius:10px;padding:10px;margin-bottom:10px}',
'.wg-busca b{display:block;margin-bottom:6px;color:var(--brand-ink)}',
'.wg-busca form{display:flex;gap:6px}.wg-busca input{flex:1;min-width:0;font:inherit;font-size:13px;padding:6px 8px;border:1px solid var(--border);border-radius:6px;background:var(--surface-1);color:var(--text-primary)}',
'.wg-btn{font:inherit;font-size:12px;padding:5px 9px;border-radius:6px;border:1px solid var(--border);background:var(--surface-1);color:var(--text-primary);cursor:pointer}',
'.wg-btn.pri,.wg-btn.on{background:var(--brand);border-color:var(--brand);color:#fff}',
'.wg-bb{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}',
'#wgRes button{display:block;width:100%;text-align:left;margin-top:4px;font-size:12px;line-height:1.3}',
'.wg-fx{position:absolute;left:54px;top:10px;z-index:650;width:370px;max-height:calc(100% - 20px);overflow:auto;background:var(--surface-1);color:var(--text-primary);border:1px solid var(--border);border-radius:12px;box-shadow:0 4px 16px rgba(0,0,0,.2);font-size:13px}',
'.wg-fx-h{display:flex;justify-content:space-between;gap:8px;padding:12px 14px 8px;border-bottom:3px solid var(--brand);position:sticky;top:0;background:var(--surface-1);z-index:2}',
'.wg-fx-h small{text-transform:uppercase;letter-spacing:.06em;font-size:12px;color:var(--brand-ink)}.wg-fx-h h4{margin:2px 0;font-size:16px;line-height:1.25}',
'.wg-x{font-size:22px;line-height:1;border:0;background:none;color:inherit;cursor:pointer;padding:0 4px}',
'.wg-fx section{padding:8px 14px;border-bottom:1px solid var(--border)}.wg-fx h5{margin:2px 0 6px;font-size:12px;letter-spacing:.05em;text-transform:uppercase;color:var(--brand-ink)}',
'.wg-fx table{width:100%;border-collapse:collapse}.wg-fx td{padding:4px 0;vertical-align:top;border-bottom:1px dotted var(--border);line-height:1.35}.wg-fx tr:last-child td{border-bottom:0}',
'.wg-fx td:first-child{width:38%;color:var(--text-secondary,#666);padding-right:8px}',
'.wg-fx .al{border-left:3px solid #c2531b;padding-left:6px;display:block}.wg-fx .ok{color:#2e7d32}',
'.wg-fx .pend{color:var(--text-secondary,#777);font-style:italic}',
'.wg-fx ul{margin:2px 0;padding-left:16px}.wg-fx li{margin:2px 0}',
'.wg-fx-f{display:flex;flex-wrap:wrap;gap:6px;padding:10px 14px}',
'.wg-fx-of{margin:10px 14px 2px;padding:8px 10px;border-radius:8px;background:#fdf1e9;border:1px solid #e9b796;color:#5a2a0e;font-size:12px;line-height:1.4}.wg-fx-of b{display:block;margin-bottom:2px}',
'.wg-fx-av{font-size:12px;color:var(--text-secondary,#666);padding:0 14px 12px;margin:0}',
'.wg-pin{width:18px;height:18px;border-radius:50% 50% 50% 0;background:#c2531b;border:2px solid #fff;transform:rotate(-45deg);box-shadow:0 1px 4px rgba(0,0,0,.5)}',
'.wg-ext{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px}.wg-ext .wg-btn{text-decoration:none;font-size:12px;padding:4px 7px}',
'.wg-alerta{background:#fff8d6;border:1px solid #e0c96a;color:#3d3200;border-radius:12px;padding:10px 14px;margin:0 0 12px;font-size:13px}.wg-alerta ul{margin:6px 0;padding:0;list-style:none}.wg-alerta li{padding:4px 8px;margin:4px 0;background:rgba(255,255,255,.6);border-radius:6px}',
'.wg-chut{background:rgba(255,255,255,.9);border:0;box-shadow:0 1px 3px rgba(0,0,0,.3);font-size:12px;font-weight:600;padding:1px 5px}',
'.wg-fxbtn{display:flex;align-items:center;gap:10px;width:100%;margin:0 0 8px;font:inherit;text-align:left;padding:10px 12px;border-radius:12px;border:0;background:linear-gradient(135deg,#d2632a,#a8441a);color:#fff;cursor:pointer;box-shadow:0 4px 14px rgba(168,68,26,.35);transition:transform .15s,box-shadow .15s;animation:wgFxIn .5s ease-out}'+'.wg-fxbtn:hover{transform:translateY(-1px);box-shadow:0 6px 18px rgba(168,68,26,.45)}.wg-fxbtn:focus-visible{outline:3px solid #f0a070;outline-offset:2px}'+'.wg-fxi{flex:none;width:34px;height:34px;border-radius:50%;background:rgba(255,255,255,.18);display:grid;place-items:center}.wg-fxi svg{width:20px;height:20px}'+'.wg-fxt{flex:1;min-width:0;display:flex;flex-direction:column;line-height:1.25}.wg-fxt b{font-size:14px;font-weight:700}.wg-fxt small{font-size:12px;opacity:.92;margin-top:2px}'+'.wg-fxa{flex:none;font-size:18px;font-weight:700;transition:transform .15s}.wg-fxbtn:hover .wg-fxa{transform:translateX(3px)}'+'@keyframes wgFxIn{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}@media(prefers-reduced-motion:reduce){.wg-fxbtn,.wg-fxa{animation:none;transition:none}}',
'.wg-swui{position:absolute;inset:0;z-index:640;pointer-events:none}',
'.wg-swline{position:absolute;top:0;bottom:0;width:3px;margin-left:-1.5px;background:#fff;box-shadow:0 0 4px rgba(0,0,0,.6)}',
'.wg-swui input[type=range]{position:absolute;left:0;right:0;top:50%;width:100%;margin:0;-webkit-appearance:none;appearance:none;background:transparent;pointer-events:none}',
'.wg-swui input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;pointer-events:auto;width:34px;height:34px;border-radius:50%;background:#c2531b;border:3px solid #fff;box-shadow:0 1px 5px rgba(0,0,0,.5);cursor:ew-resize}',
'.wg-swui input[type=range]::-moz-range-thumb{pointer-events:auto;width:30px;height:30px;border-radius:50%;background:#c2531b;border:3px solid #fff;cursor:ew-resize}',
'.wg-swui input[type=range]::-webkit-slider-runnable-track{background:transparent}.wg-swui input[type=range]::-moz-range-track{background:transparent}',
'.wg-swlab{position:absolute;top:10px;pointer-events:auto;background:rgba(28,27,25,.85);color:#fff;border-radius:8px;padding:4px 8px;font-size:12px}',
'.wg-swlab select{font:inherit;font-size:12px;margin-left:4px}.wg-swlab.a{left:54px}.wg-swlab.b{right:10px}.wg-swlab.c{top:auto;bottom:28px;left:10px;max-width:290px}',
'@media (max-width:820px){.wg-fx{left:0;right:0;top:auto;bottom:0;width:auto;height:62%;max-height:none;z-index:1050;border-width:1px 0 0;border-radius:16px 16px 0 0;box-shadow:0 -4px 18px rgba(0,0,0,.3);overscroll-behavior:contain;-webkit-overflow-scrolling:touch}.wg-swlab.a{left:50px}}',
'#fxPr{display:none}@media print{@page{margin:14mm}body.wg-print>*{display:none!important}body.wg-print>#fxPr{--surface-1:#fff;--page:#fff;--ink:#1c1b19;--text-primary:#1c1b19;--text-secondary:#5f5b55;--border:#d8d5ce;--brand:#C2531B;--brand-ink:#a24414;display:block!important;position:static;width:auto;max-height:none;overflow:visible;border:0;box-shadow:none;background:#fff;color:#1c1b19;font-size:10pt;line-height:1.4;print-color-adjust:exact;-webkit-print-color-adjust:exact}#fxPr .wg-fx-h{position:static}#fxPr .wg-fx-h img{height:11mm}#fxPr .wg-fx-f,#fxPr .wg-x,#fxPr .cp-btn{display:none!important}#fxPr tr{break-inside:avoid}#fxPr h5{break-after:avoid}#fxPr a{color:inherit}#fxPr td td{padding-right:8px;width:auto}}'
].join('');document.head.appendChild(s);}
/* --- renda e cor ou raça por setor censitário (Censo 2022), e o modo lado a lado --- */
var CEN=null,CMP={on:false,m2:null};
var CENC={ren:{t:'Renda mediana do responsável (R$/mês, 2022)',br:[1212,1500,2000,3000],lab:['até 1.212 (1 salário mínimo)','1.213 a 1.500','1.501 a 2.000','2.001 a 3.000','mais de 3.000'],cor:['#ffffcc','#c2e699','#78c679','#31a354','#006837'],v:function(r){return r.rm;}},
 neg:{t:'Pessoas pretas e pardas (% dos moradores, 2022)',br:[.5,.6,.7,.8],lab:['menos de 50%','50% a 60%','60% a 70%','70% a 80%','80% ou mais'],cor:['#fde0dd','#fa9fb5','#dd3497','#ae017e','#7a0177'],v:function(r){return r.pn;}}};
function cenData(){if(CEN)return CEN;CEN=Promise.all([fetch('dados/mapa_setores_censitarios.json').then(function(r){return r.json();}),fetch('dados/desigualdade_setores.csv',{cache:'no-cache'}).then(function(r){return r.text();})]).then(function(d){
 var T={};(window.parseCSV?window.parseCSV(d[1]):[]).forEach(function(r){if(r.setor)T[r.setor]={p:+r.pessoas,pn:r.pct_negros===''?NaN:+r.pct_negros,rm:r.renda_mediana_resp===''?NaN:+r.renda_mediana_resp,rmed:r.renda_media_resp===''?NaN:+r.renda_media_resp,d:r.distrito};});
 return {g:d[0],t:T};});return CEN;}
function cenCor(k,v){var c=CENC[k];if(!isFinite(v))return null;for(var i=0;i<c.br.length;i++)if(v<=c.br[i]-(k==='neg'?1e-9:0))return c.cor[i];return c.cor[c.br.length];}
function cenLayer(k,map){var g=window.L.featureGroup();cenData().then(function(D){
 window.L.geoJSON(D.g,{style:function(f){var r=D.t[String(f.properties.setor).replace(/P$/,'')],c=r?cenCor(k,CENC[k].v(r)):null;return {color:'#555',weight:.5,fillColor:c||'#cfcfcf',fillOpacity:c?.78:.35};},
  onEachFeature:function(f,l){var cd=String(f.properties.setor).replace(/P$/,''),r=D.t[cd];
   l.bindPopup('<div class="wg-pop"><h5>Setor censitário '+esc(cd)+'</h5><table><tr><td>Distrito</td><td>'+esc(r?r.d:f.properties.distrito)+'</td></tr><tr><td>Moradores (2022)</td><td>'+nfd(r?r.p:f.properties.pessoas)+'</td></tr>'+(r?'<tr><td>Pessoas pretas e pardas</td><td>'+(isFinite(r.pn)?nfd(r.pn*100,1)+'%':'sem dado')+'</td></tr><tr><td>Renda mediana do responsável</td><td>'+(isFinite(r.rm)?'R$ '+nfd(r.rm):'sem dado')+'</td></tr><tr><td>Renda média do responsável</td><td>'+(isFinite(r.rmed)?'R$ '+nfd(r.rmed):'sem dado')+'</td></tr>':'<tr><td colspan="2">Sem dados de renda e cor ou raça para este setor</td></tr>')+'</table><div class="sub" style="font-size:12px;margin-top:4px">Renda do responsável pelo domicílio, em reais de 2022. Fonte: IBGE, Censo 2022.</div></div>');l.options.bubblingMouseEvents=false;}}).addTo(g);
 LIVE[k]=Object.keys(D.t).length;legend();});
 return g;}
function cenLeg(k){var c=CENC[k];return '<b>'+c.t+'</b>'+c.lab.map(function(t,i){return '<div><span class="wg-sw" style="background:'+c.cor[i]+'"></span>'+t+'</div>';}).join('')+'<div><span class="wg-sw" style="background:#cfcfcf"></span>sem dado</div><div class="sub" style="font-size:12px">Por setor censitário. Fonte: IBGE, Censo 2022</div>'+(CMP.on?'':'<button type="button" class="wg-btn" data-cmp="1" style="margin-top:4px">Ver renda e cor ou raça lado a lado</button>');}
function cmpSet(on){if(on===CMP.on)return;CMP.on=on;if(GOO)GOO.ver();var w=document.querySelector('.wg-mapw');
 if(on){['neg'].forEach(function(id){if(ACTIVE[id])toggle(findL(id),false);var cb=document.querySelector('[data-l="'+id+'"]');if(cb)cb.checked=false;});
  if(!ACTIVE.ren){toggle(findL('ren'),true);var cb=document.querySelector('[data-l="ren"]');if(cb)cb.checked=true;}
  w.classList.add('cmp');var d=document.createElement('div');d.id='wgMap2';d.setAttribute('role','region');d.setAttribute('aria-label','Mapa da população negra, ao lado do mapa da renda');w.appendChild(d);
  var t1=document.createElement('div');t1.className='wg-cmpt a';t1.textContent='Renda mediana do responsável';var t2=document.createElement('div');t2.className='wg-cmpt b';t2.innerHTML='Pessoas pretas e pardas <button type="button" class="wg-btn" data-cmp="0" title="Voltar ao mapa único">✕</button>';w.appendChild(t1);w.appendChild(t2);
  MAP.invalidateSize();var m2=window.L.map(d,{zoomControl:false,attributionControl:true,zoomSnap:0.25}).setView(MAP.getCenter(),MAP.getZoom());CMP.m2=m2;
  window.L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',{attribution:'Mapa base © Esri, HERE, Garmin, © OpenStreetMap',maxZoom:20,maxNativeZoom:16}).addTo(m2);
  cenLayer('neg').addTo(m2);window.L.polygon(GEO.municipio.map(dec),{color:'#222',weight:2,fill:false,interactive:false}).addTo(m2);
  var lk=false;function sync(a,b){a.on('move',function(){if(lk||CMP.m2!==m2)return;lk=true;b.setView(a.getCenter(),a.getZoom(),{animate:false});lk=false;});}sync(MAP,m2);sync(m2,MAP);
  var lg=document.createElement('div');lg.className='wg-leg wg-leg2';lg.innerHTML=cenLeg('neg');w.appendChild(lg);}
 else{if(CMP.m2){var velho=CMP.m2;CMP.m2=null;velho.remove();}['wgMap2'].forEach(function(id){var e=document.getElementById(id);if(e)e.remove();});document.querySelectorAll('.wg-cmpt,.wg-leg2').forEach(function(e){e.remove();});w.classList.remove('cmp');MAP.invalidateSize();}
 legend();writeHash();}
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-cmp]');if(b&&MAP)cmpSet(b.dataset.cmp==='1');});
/* --- o que os bairros pedem: indicações da Câmara por bairro (sede) ou distrito --- */
function indLayer(){var g=window.L.featureGroup();
 Promise.all([fetch('dados/indicacoes_bairros.csv',{cache:'no-cache'}).then(function(r){return r.text();}),pmopData()]).then(function(d){
  var R=window.parseCSV?window.parseCSV(d[0]):[],T={},tot=0,loc=0;R.forEach(function(r){if(!r.local)return;var n=+r.indicacoes;tot+=n;if(r.tipo_local!=='bairro'&&r.tipo_local!=='distrito')return;loc+=n;var k=r.local;T[k]=T[k]||{n:0,t:{}};T[k].n+=n;T[k].t[r.tema]=(T[k].t[r.tema]||0)+n;});
  var cent={};(d[1].camadas.bai||[]).forEach(function(b){if(!b._r)b._r=gjRings(b.g);var c=window.L.polygon(b._r).getBounds().getCenter();cent[b.nome]=[c,b._r,'bairro'];});
  GEO.distritos.forEach(function(x){if(x.nome==='Sede')return;if(!x._r)x._r=x.p.map(dec);cent[x.nome]=[window.L.polygon(x._r).getBounds().getCenter(),x._r,'distrito'];});
  var mx=0;for(var k in T)mx=Math.max(mx,T[k].n);
  Object.keys(T).sort(function(a,b){return T[b].n-T[a].n;}).forEach(function(k){var c=cent[k];if(!c)return;var v=T[k],nome=c[2]==='bairro'?k.toLowerCase().replace(/(^|\s)\S/g,function(m){return m.toUpperCase();}).replace(/\b(Da|De|Do|Das|Dos)\b/g,function(m){return m.toLowerCase();}):k;
   var tem=Object.keys(v.t).sort(function(a,b){return v.t[b]-v.t[a];}),pop='<div class="wg-pop"><h5>'+esc(nome)+'</h5><div class="sub">'+(c[2]==='bairro'?'Bairro da sede':'Distrito')+' · '+nfd(v.n)+' indicações (2021–2026)</div><table>'+tem.slice(0,6).map(function(t){return '<tr><td>'+esc(t)+'</td><td style="text-align:right">'+v.t[t]+'</td></tr>';}).join('')+'</table><div class="sub" style="font-size:12px;margin-top:4px">Pedidos dos vereadores à Prefeitura que citam este '+(c[2]==='bairro'?'bairro ou uma de suas ruas':'distrito')+'. Uma indicação não é uma obra feita nem prometida.</div></div>';
   if(c[2]==='bairro')window.L.polygon(c[1],{color:'#e07b39',weight:1,fillColor:'#e07b39',fillOpacity:.06,interactive:false}).addTo(g);
   window.L.circleMarker(c[0],{radius:4+18*Math.sqrt(v.n/mx),color:'#fff',weight:1.5,fillColor:'#e07b39',fillOpacity:.8,bubblingMouseEvents:false}).bindPopup(pop).bindTooltip(nome+': '+v.n,{direction:'top'}).addTo(g);});
  LIVE.ind=nfd(tot)+' indicações; '+nfd(loc)+' com bairro ou distrito identificado';legend();});
 return g;}
var PRESETS={
 tempo:{t:'Linha do tempo do uso da terra',l:'lim,dis,mask,mb',b:'Satélite',d:'Uso e cobertura da terra ano a ano, de 1985 a 2025, com as classes do MapBiomas.'},
 cidade:{t:'Idade da cidade',l:'lim,dis,mask,idd',b:'Satélite',d:'Período em que cada lugar passou a ser área urbanizada.'},
 chuva:{t:'Chuva e alertas agora',l:'lim,dis,mask,chu,des',b:'Mapa claro',d:'Pluviômetros do Cemaden (últimas 24 h) sobre a suscetibilidade a deslizamentos.'},
 cachoeiras:{t:'Cachoeiras e trilhas',l:'lim,dis,mask,cac,tri,mir',b:'Satélite',d:'Cachoeiras com o tipo de acesso e a balneabilidade, trilhas e mirantes.'},
 mineracao:{t:'Mineração e barragens',l:'lim,dis,mask,anm,bar,zas,inu,ada',b:'Mapa claro',d:'Processos da ANM, barragens, zonas de autossalvamento e manchas de inundação.'},
 renda:{t:'Renda e cor ou raça, lado a lado',l:'lim,dis,ren',b:'Mapa claro',cmp:1,d:'Renda mediana do responsável pelo domicílio e porcentagem de pessoas pretas e pardas, setor por setor (Censo 2022).'},
 bairros:{t:'O que os bairros pedem',l:'lim,dis,mask,ind',b:'Mapa claro',d:'Indicações da Câmara Municipal à Prefeitura desde 2021, por bairro da sede e por distrito, com os temas mais pedidos.'},
 natureza:{t:'Natureza protegida',l:'lim,dis,mask,uce,ucf,ucm,rppn,apd',b:'Satélite',d:'Unidades de conservação e áreas de preservação permanente (APPs) sem vegetação nativa.'}};
/* atalhos sobre o mapa: abrem os mapas prontos; tocar de novo volta à vista inicial */
var ATALHOS=[['antes','Antes e depois','<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M12 3v18"/><path d="M6.5 12h2M15.5 12h2"/>'],['tempo','Linha do tempo','<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>'],['cidade','Idade da cidade','urbanizacao'],['cachoeiras','Cachoeiras e trilhas','atrativos'],['natureza','Natureza protegida','vegetacao'],['mineracao','Mineração e barragens','mineracao'],
 ['chuva','Chuva e alertas','<path d="M7 15a4 4 0 0 1 .5-8A5 5 0 0 1 17 8.5a3.3 3.3 0 0 1 0 6.5"/><path d="M8.5 18l-1 2.5M12.5 17l-1.5 4M16.5 18l-1 2.5"/>'],['bairros','O que os bairros pedem','participacao'],['gota','Siga a gota','agua']];
function atalhoAtivo(){if(SW.on&&!em3d())return 'antes';if(CMP.on&&!em3d())return '';var s=Object.keys(ACTIVE).filter(function(k){return k!=='rv'&&(!em3d()||k!=='mask');}).sort().join(),r='';ATALHOS.forEach(function(a){var P=PRESETS[a[0]];if(P&&P.l.split(',').filter(function(k){return !em3d()||k!=='mask';}).sort().join()===s)r=a[0];});return r;}
function atalhoSync(){var k=atalhoAtivo();document.querySelectorAll('#wgAt button').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.at===k);});}
function atalhosInit(){var d=document.createElement('div'),TC=window.PSAT_TEMAS;d.id='wgAt';d.className='wg-at';d.setAttribute('role','group');d.setAttribute('aria-label','Atalhos do mapa');
 d.innerHTML=ATALHOS.map(function(a){return '<button type="button" data-at="'+a[0]+'"'+(a[0]==='gota'?'':' aria-pressed="false"')+'>'+(a[2].charAt(0)==='<'?'<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+a[2]+'</svg>':TC?TC.svg(a[2]):'')+'<span>'+a[1]+'</span></button>';}).join('');
 document.querySelector('.wg-mapw').appendChild(d);window.L.DomEvent.disableClickPropagation(d);window.L.DomEvent.disableScrollPropagation(d);
 d.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;var k=b.dataset.at;b.scrollIntoView({block:'nearest',inline:'center',behavior:'smooth'});
  if(k==='gota'){location.hash='#mapa3d?gota=1';return;}
  if(em3d()&&k!=='antes'){var P=PRESETS[k],q=(k===atalhoAtivo()?'lim,dis,mask':P.l).split(',');if(ACTIVE.rv)q.push('rv');Object.keys(ACTIVE).forEach(function(id){if(q.indexOf(id)<0)ligaCam(id,false);});q.forEach(function(id){ligaCam(id,true);});atalhoSync();return;}
  if(k===atalhoAtivo())location.hash='#mapa?c='+vistaMun()+'&l=lim,dis,mask&b='+encodeURIComponent('Satélite');else window.mapaPronto(k);});atalhoSync();}
/* setas da fila de atalhos: mostram que há mais para o lado (só no computador; no celular a fila corre com o dedo) */
function setasAt(){var d=document.getElementById('wgAt');if(!d)return;[-1,1].forEach(function(s){var b=document.createElement('button');b.type='button';b.className='at-s '+(s<0?'e':'d');b.tabIndex=-1;b.setAttribute('aria-hidden','true');b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="'+(s<0?'M15 5l-7 7 7 7':'M9 5l7 7-7 7')+'"/></svg>';b.addEventListener('click',function(e){e.stopPropagation();d.scrollBy({left:s*d.clientWidth*.7,behavior:'smooth'});});if(s<0)d.insertBefore(b,d.firstChild);else d.appendChild(b);});
 var f=function(){d.classList.toggle('tem-e',d.scrollLeft>8);d.classList.toggle('tem-d',d.scrollLeft+d.clientWidth<d.scrollWidth-8);};d.addEventListener('scroll',f,{passive:true});if(window.ResizeObserver)new ResizeObserver(f).observe(d);f();}
/* "Por onde começar": só na primeira visita ao mapa sem camadas; some ao escolher, fechar ou mexer no mapa */
function comece(){var K='ps-mapa-comece';try{if(localStorage.getItem(K))return;}catch(e){}
 var w=document.querySelector('#v-mapa .wg-mapw'),d=document.createElement('section');d.className='wg-com';d.setAttribute('aria-label','Por onde começar');
 d.innerHTML='<button type="button" class="mp-x" aria-label="Fechar">×</button><b>O que você quer ver?</b><div><button type="button" data-c="lugar">Minha rua ou meu bairro<small>Zoneamento, riscos e serviços do lugar</small></button><button type="button" data-c="tempo">O que mudou desde 1985<small>O uso da terra, ano a ano</small></button><button type="button" data-c="cachoeiras">Cachoeiras e trilhas<small>Acesso e qualidade da água</small></button><button type="button" data-c="3d">O relevo em 3D<small>Serras, vales e rios</small></button></div>';
 w.appendChild(d);window.L.DomEvent.disableClickPropagation(d);window.L.DomEvent.disableScrollPropagation(d);
 var fim=function(){if(!d)return;d.remove();d=null;try{localStorage.setItem(K,'1');}catch(e){}document.removeEventListener('pscamadas',cam);window.removeEventListener('hashchange',cam);MAP.off('mousedown click',fim);},cam=function(){if(em3d()||Object.keys(ACTIVE).some(function(k){return ['lim','dis','mask'].indexOf(k)<0;}))fim();};
 d.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;var k=b.dataset.c;fim();if(k==='lugar'){if(window.innerWidth>860&&document.body.classList.contains('mc-rec'))document.querySelector('#v-mapa .mc-aba').click();document.getElementById('wgQ').focus();}else if(k==='3d')document.getElementById('mp3d').click();else if(k)window.mapaPronto(k);});
 document.addEventListener('pscamadas',cam);window.addEventListener('hashchange',cam);MAP.on('mousedown click',fim);}
function vistaMun(){var b=window.L.polygon(GEO.municipio.map(dec)).getBounds(),z=MAP.getBoundsZoom(b,false,window.L.point(24,24)),c=b.getCenter();return z<10.75?c.lat.toFixed(5)+','+c.lng.toFixed(5)+','+z:'-20.39673,-43.66753,10.75';}
function preset(k){var P=PRESETS[k];if(!P)return;
 var c=P.cmp?'-20.39300,-43.51500,13':MAP?vistaMun():'';/* antes de o mapa abrir, sem centro: ele abre no município inteiro */
 location.hash='#mapa?'+(c?'c='+c+'&':'')+'l='+P.l+'&b='+encodeURIComponent(P.b)+(P.cmp?'&cmp=1':'');if(!P.cmp&&CMP.on)cmpSet(false);
}
// atalhos do menu Mapa: os mapas prontos e a comparação de imagens de satélite
window.mapaPronto=function(k){if(k==='antes'){if(CMP.on)cmpSet(false);location.hash='#mapa?c=-20.39673,-43.55000,12&l=lim&s=e2014-2026';}else preset(k);};
function fxSideHtml(){return '<div class="wg-busca"><form id="wgBusca" role="search"><input id="wgQ" type="search" placeholder="Endereço, bairro ou camada" aria-label="Buscar endereço, bairro ou camada" autocomplete="off"><button class="wg-btn pri">Buscar</button></form><div id="wgSug" aria-live="polite"></div><div id="wgRes"></div></div>';}
/* busca única: enquanto a pessoa digita, mostra camadas e distritos; ao enviar, procura o endereço */
function sugere(q){var box=document.getElementById('wgSug'),t=nrmL(q),h='';if(t.length<3){box.innerHTML='';return;}var ps=t.split(' '),bate=function(x){x=' '+nrmL(x);return ps.every(function(w){return x.indexOf(' '+w)>=0;});};
 var cs=[];GRUPOS.forEach(function(g){g.c.forEach(function(L){if(L.id!=='mask'&&bate(L.n+' '+g.t))cs.push([bate(L.n)?0:1,L]);});});cs.sort(function(a,b){return a[0]-b[0];});
 var ds=GEO.distritos.filter(function(d){return bate(d.nome==='Sede'?'Sede Ouro Preto':d.nome);});
 if(cs.length)h+='<h4>Camadas</h4>'+cs.slice(0,6).map(function(c){var L=c[1];return '<button type="button" data-sl="'+L.id+'" aria-pressed="'+!!ACTIVE[L.id]+'"><span>'+esc(L.n)+'</span><small>'+(ACTIVE[L.id]?'ligada':'ligar')+'</small></button>';}).join('');
 if(ds.length)h+='<h4>Distritos</h4>'+ds.slice(0,4).map(function(d){return '<button type="button" data-sd="'+GEO.distritos.indexOf(d)+'"><span>'+esc(d.nome)+'</span><small>ir para</small></button>';}).join('');
 h+='<button type="button" data-se="1"><span>Procurar “'+esc(q.trim())+'” como endereço ou bairro</span></button>';box.innerHTML=h;}
function irDistrito(i){var dd=GEO.distritos[i];if(!dd._r)dd._r=dd.p.map(dec);var b=window.L.polygon(dd._r).getBounds(),c=b.getCenter();if(em3d()){document.dispatchEvent(new CustomEvent('psvai',{detail:{distrito:dd.nome,la:c.lat,lo:c.lng}}));return;}
 MAP.flyToBounds(b,{padding:[24,24],duration:.8});var sl=dd.nome==='Sede'?'sede':fxSlug(dd.nome);
 toast(esc(dd.nome==='Sede'?'Sede de Ouro Preto':dd.nome)+'. <a href="#distritos?d='+sl+'">Abrir a ficha '+(dd.nome==='Sede'?'da Sede':'do distrito')+' →</a>',6000);}
function fetchT(u,ms){var c=window.AbortController?new AbortController():null;var t=setTimeout(function(){if(c)c.abort();},ms||30000);return fetch(u,c?{signal:c.signal}:{}).then(function(r){clearTimeout(t);if(!r.ok)throw new Error('HTTP '+r.status);return r;});}
function retry(fn){return fn().catch(function(){return new Promise(function(ok){setTimeout(ok,1500);}).then(fn);});}
function getGJ(id,url){if(GJ[id])return Promise.resolve(GJ[id]);return fetch(url).then(function(r){if(!r.ok)throw 0;return r.json();}).then(function(d){GJ[id]=d;return d;});}
function inRings(R,la,lo){var c=false;for(var r=0;r<R.length;r++){var P=R[r];for(var i=0,j=P.length-1;i<P.length;j=i++){var yi=P[i][0],xi=P[i][1],yj=P[j][0],xj=P[j][1];if(((yi>la)!==(yj>la))&&(lo<(xj-xi)*(la-yi)/(yj-yi)+xi))c=!c;}}return c;}
function gjRings(g){var o=[];if(!g)return o;var ps=g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:[];ps.forEach(function(p){p.forEach(function(r){o.push(r.map(function(c){return [c[1],c[0]];}));});});return o;}
function flat(a){return [].concat.apply([],a);}
function dm(a,b,c,d){var r=Math.PI/180,x=(d-b)*r*Math.cos((a+c)/2*r),y=(c-a)*r;return Math.sqrt(x*x+y*y)*6371000;}
function fdist(m){return m<1000?'cerca de '+nfd(Math.max(10,Math.round(m/10)*10))+' m':'cerca de '+nfd(m/1000,1)+' km';}
function ptOf(f){var g=f.geometry;if(!g)return null;var c=g.type==='Point'?g.coordinates:g.type==='MultiPoint'?g.coordinates[0]:null;return c?[c[1],c[0]]:null;}
function wfsBox(t,la,lo,m,max){var dy=m/110540,dx=m/(111320*Math.cos(la*Math.PI/180));
 var u=WFS+'?service=WFS&version=1.0.0&request=GetFeature&typeName=IDE:'+t+'&outputFormat=application/json&srsName=EPSG:4326&maxFeatures='+(max||300)+'&bbox='+[(lo-dx).toFixed(6),(la-dy).toFixed(6),(lo+dx).toFixed(6),(la+dy).toFixed(6)].join(',')+',EPSG:4326';
 return retry(function(){return fetchT(u,40000).then(function(r){return r.json();});}).then(function(j){return j.features||[];});}
function gfiHtml(names,la,lo){var d=.0005,bb=[lo-d,la-d,lo+d,la+d].join(','),n=names.map(function(x){return 'IDE:'+x;}).join(',');
 var u=IDE+'?service=WMS&version=1.1.1&request=GetFeatureInfo&layers='+n+'&query_layers='+n+'&styles=&srs=EPSG:4326&bbox='+bb+'&width=101&height=101&x=50&y=50&info_format=text/html&feature_count=10';
 return retry(function(){return fetchT(u,40000).then(function(r){return r.text();}).then(function(t){if(t.indexOf('featureInfo')<0&&t.indexOf('<body')>=0&&/Proxy Error|Exception/i.test(t))throw 0;return t;});}).then(function(t){
  var doc=new DOMParser().parseFromString(t,'text/html'),out={};
  doc.querySelectorAll('table').forEach(function(tb){var cap=tb.querySelector('caption');if(!cap)return;var k=cap.textContent.trim(),hs=[].map.call(tb.querySelectorAll('th'),function(x){return x.textContent.trim();});
   out[k]=[].slice.call(tb.querySelectorAll('tr')).filter(function(tr){return tr.querySelector('td');}).map(function(tr){var o={};[].forEach.call(tr.querySelectorAll('td'),function(td,i){o[hs[i]]=td.textContent.trim();});return o;});});
  return out;});}
function pmopData(){if(FX.pmop)return Promise.resolve(FX.pmop);return fetch('dados/mapa_pmop_ficha.json').then(function(r){if(!r.ok)throw 0;return r.json();}).then(function(d){FX.pmop=d;return d;});}
/* --- painel da ficha --- */
var SEC=[['s1','Onde fica'],['s2','Regras urbanísticas e patrimônio'],['s3','Natureza e água'],['s6','Saúde por perto'],['s4','Mineração, barragens e risco'],['s5','Licenças, fiscalizações e registros por perto'],['s7','O que a UFOP já estudou aqui']];
function fxBox(){var b=document.getElementById('wgFicha');if(b)return b;b=document.createElement('div');b.id='wgFicha';b.className='wg-fx';b.setAttribute('role','region');b.setAttribute('aria-label','Ficha do lugar');
 document.querySelector('.wg-mapw').appendChild(b);window.L.DomEvent.disableScrollPropagation(b);window.L.DomEvent.disableClickPropagation(b);
 b.addEventListener('click',function(e){var t=e.target;if(t.closest('.wg-x'))fxClose();else if(t.id==='fxPrint')fxPrint();else if(t.closest('.cp-btn'))fxShare();});return b;}
function fxClose(){var b=document.getElementById('wgFicha');if(b)b.remove();if(FX.mk){MAP.removeLayer(FX.mk);FX.mk=null;}FX.pt=null;FX.seq++;writeHash();}
/* imprime uma cópia da ficha, fora do mapa: dentro dele, a impressão saía cortada ou em branco */
function fxPrint(){var f=document.getElementById('wgFicha'),v=document.getElementById('fxPr');if(!f)return;if(v)v.remove();writeHash(true);
 v=document.createElement('div');v.id='fxPr';v.className='wg-fx';v.innerHTML=f.innerHTML;Array.prototype.forEach.call(v.querySelectorAll('[id]'),function(e){e.removeAttribute('id');});
 var l=new Image();l.alt='PromoSAT Ouro Preto';l.src='assets/logo_promosat_escuro.svg';v.querySelector('.wg-fx-h').appendChild(l);
 var u=document.createElement('p');u.className='wg-fx-av';u.style.overflowWrap='anywhere';u.textContent='Ficha atualizada: '+location.href;v.appendChild(u);document.body.appendChild(v);
 var t=document.title,vai=function(){if(!vai)return;vai=null;document.body.classList.add('wg-print');document.title='Ficha do Lugar'+(FX.label?': '+FX.label:'')+' | PromoSAT-OP';window.print();};
 window.addEventListener('afterprint',function fim(){window.removeEventListener('afterprint',fim);document.body.classList.remove('wg-print');document.title=t;v.remove();});
 l.onload=l.onerror=function(){if(vai)vai();};}
function copyLink(bt){writeHash(true);var u=location.href,done=function(){var o=bt.textContent;bt.textContent='Link copiado!';setTimeout(function(){bt.textContent=o;},2200);};
 if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(u).then(done,function(){fallbackCopy(u);done();});else{fallbackCopy(u);done();}}
function fallbackCopy(u){var i=document.createElement('textarea');i.value=u;i.style.position='fixed';i.style.opacity='0';document.body.appendChild(i);i.select();try{document.execCommand('copy');}catch(e){}i.remove();}
/* Compartilhar a ficha (js/compartilhar.js): a imagem leva só localização, altitude, zona, população e saúde; risco e mineração ficam na ficha, com o contexto deles */
function fxUbs(n){return String(n).replace(/^Unidade B[aá]sica de Sa[uú]de/i,'UBS');}
function fxShare(){writeHash(true);var im=FX.im,pt=FX.pt,nome=FX.label&&FX.label!=='Minha localização'?FX.label.split(' · ')[0].replace(/ \((?:posição )?aproximad[oa]\)$/,''):'Ponto no mapa';
 COMPARTILHAR.abrir({nome:nome,url:location.href,pdf:fxPrint,aviso:'Quem receber o link verá o ponto exato no mapa.',
  msg:'*'+nome+', Ouro Preto: o que dizem os dados públicos*\n\nOnde fica, regras urbanísticas, natureza, saúde por perto e mais, na Ficha do Lugar do PromoSAT-OP. Não é documento oficial.',
  imagem:function(){var b=im.bai&&(!im.dis||fxSlug(im.dis)==='sede');return fetch(b?'dados/bairros_sede.json':'dados/distritos.json').then(function(r){if(!r.ok)throw 0;return r.json();}).then(function(d){
   var L=b?d.bairros:d.distritos,q=fxSlug(b?im.bai:im.dis||'');
   return {tipo:'Ficha do Lugar',nome:nome,sub:b?'Bairro '+(L.filter(function(x){return fxSlug(x.nome)===q;})[0]||{nome:im.bai}).nome+', Ouro Preto':!im.dis?'Ouro Preto':q==='sede'?'Sede de Ouro Preto':'Distrito de '+im.dis+', Ouro Preto',ponto:pt,areas:L.map(function(x){return {g:x.geo,on:fxSlug(x.nome)===q};}),
    fatos:[im.alt,im.ubs,im.zona,im.set,im.urg].filter(Boolean).slice(0,4),fonte:'Dados públicos reunidos pelo PromoSAT-OP (UFOP). Não é documento oficial: para fins legais, consulte a Prefeitura.'};});}});}
function S(id){return FX.sec[id];}
/* ordem fixa das primeiras linhas de "Onde fica" (as fontes respondem em tempos diferentes); linha sem rótulo acompanha a anterior */
var FXORD={'Município':1,'Distrito':2,'Bairro oficial (Prefeitura, 2021)':3,'Perfil do setor censitário (Censo 2022)':4};
function fxSlug(n){return String(n).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');}
function add(id,k,v,cls){var R=S(id).rows,o=k?(FXORD[k]||9):(R.length?R[R.length-1][3]:9);R.push([k,v,cls||'',o]);if(id==='s1')R.sort(function(a,b){return a[3]-b[3];});draw(id);}
function pend(id,n){S(id).pend+=n;draw(id);}
function draw(id){var s=S(id),el=document.getElementById('fx-'+id);if(!el)return;var h=s.rows.map(function(r){return '<tr><td>'+r[0]+'</td><td>'+(r[2]?'<span class="'+r[2]+'">'+r[1]+'</span>':r[1])+'</td></tr>';}).join('');
 if(s.pend>0)h+='<tr><td></td><td class="pend">Consultando as fontes…</td></tr>';el.innerHTML=h;}
/* no celular a ficha é uma gaveta sobre a parte de baixo do mapa: sobe o ponto para a faixa que continua à vista */
function ficaVisivel(b){if(window.innerWidth>820||!FX.pt)return;var y=MAP.latLngToContainerPoint(FX.pt).y,H=MAP.getSize().y,vis=H-b.offsetHeight,cima=70;if(y>vis-12||y<cima)MAP.panBy([0,y-(cima+vis)/2],{animate:false});}
function openFicha(la,lo,label,noFly){
 if(em3d()){document.getElementById('wgRes').innerHTML='';document.dispatchEvent(new CustomEvent('psvai',{detail:{la:+la,lo:+lo,nome:label||''}}));return;}
 fxAreaTira();
 var seq=++FX.seq;FX.pt=[+la,+lo];FX.label=label||'';
 if(FX.mk)MAP.removeLayer(FX.mk);FX.mk=window.L.marker(FX.pt,{icon:window.L.divIcon({className:'',html:'<div class="wg-pin"></div>',iconSize:[18,18],iconAnchor:[9,22]}),keyboard:false,zIndexOffset:1000}).addTo(MAP);
 MAP.closePopup();if(!noFly)MAP.setView(FX.pt,Math.max(MAP.getZoom(),16));
 var b=fxBox();FX.sec={};FX.im={};var h='<div class="wg-fx-h"><div><small>Ficha do lugar</small><h4 id="fxT">'+esc(label||'Ponto selecionado no mapa')+'</h4><div class="sub" style="font-size:12px">'+la.toFixed(5).replace('.',',')+' ; '+lo.toFixed(5).replace('.',',')+'</div>'+COMPARTILHAR.botao()+'</div><button class="wg-x" aria-label="Fechar a ficha">×</button></div>';
 h+='<div class="wg-fx-of" role="note"><b>Não é um levantamento oficial.</b>Esta ficha reúne dados públicos para orientação. Informações oficiais sobre o que é permitido num imóvel ou terreno (zoneamento, parâmetros de construção, tombamento) só podem ser obtidas na Prefeitura de Ouro Preto, por meio de consulta prévia ou certidão.</div>';
 SEC.forEach(function(s){FX.sec[s[0]]={rows:[],pend:0};h+='<section><h5>'+s[1]+'</h5><table id="fx-'+s[0]+'"></table></section>';});
 h+='<div class="wg-fx-f"><button class="wg-btn pri" id="fxPrint">Imprimir ou salvar em PDF</button></div>'+
  '<p class="wg-fx-av"><b>Aviso:</b> ficha gerada automaticamente em '+new Date().toLocaleDateString('pt-BR')+' pelo PromoSAT-OP (UFOP), um projeto de extensão universitária, com dados públicos da Prefeitura, do Sisema, da ANM, do IBGE e do MapBiomas. Não é documento oficial, não tem valor legal e pode conter erros, defasagens ou imprecisões de posição; as distâncias são aproximadas. O levantamento oficial só pode e deve ser feito pela Prefeitura de Ouro Preto (consulta prévia ou certidão de uso e ocupação do solo) e, conforme o caso, pelo Iphan, Iepha, Semad, IEF e ANM. Não use esta ficha para comprar, vender, parcelar ou construir sem essa consulta. Em emergência com barragem, ligue 199 (Defesa Civil) ou 193 (Bombeiros).</p>';
 b.innerHTML=h;b.scrollTop=0;anunciar('Ficha do lugar aberta: '+(label||'ponto selecionado no mapa'));var ft=document.getElementById('fxT');if(ft){ft.tabIndex=-1;if(!noFly||document.activeElement&&document.activeElement.closest&&document.activeElement.closest('#wgRes,.wg-busca'))setTimeout(function(){try{ft.focus({preventScroll:window.innerWidth>820});}catch(e){}},60);}ficaVisivel(b);
 writeHash();
 var live=function(){return seq===FX.seq;};
 // título pelo endereço aproximado
 if(!label)fetchT('https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&addressdetails=1&accept-language=pt-BR&lat='+la+'&lon='+lo,12000).then(function(r){return r.json();}).then(function(j){if(!live())return;var a=j.address||{},t=[a.road||a.pedestrian||a.footway||a.path,a.house_number].filter(Boolean).join(', '),sb=a.suburb||a.neighbourhood||a.quarter||a.village||a.hamlet||'';
  var tx=(t||sb)?(t+(t&&sb?' · ':'')+sb):'';if(tx){FX.label=tx;document.getElementById('fxT').textContent=tx+' (aproximado)';}}).catch(function(){});
 fxLocal(la,lo,live);fxRemote(la,lo,live);}
function fxLocal(la,lo,live){
 if(!GEO._mr)GEO._mr=GEO.municipio.map(dec);var dentro=inRings(GEO._mr,la,lo);
 FX.im.dis=null;add('s1','Município',dentro?'Ouro Preto':'Fora do município de Ouro Preto: parte das informações abaixo não se aplica',dentro?'':'al');
 var dis=null;GEO.distritos.forEach(function(d){if(!d._r)d._r=d.p.map(dec);if(inRings(d._r,la,lo))dis=d.nome;});FX.im.dis=dis;if(dis)add('s1','Distrito',esc(dis)+'<br><a href="#distritos?d='+fxSlug(dis)+'">Abrir a ficha do distrito →</a>');
 if(window.CONHEC){pend('s7',1);window.CONHEC.ficha(la,lo,dis).then(function(rows){if(!live())return;rows.forEach(function(r){add('s7',r[0],r[1]);});pend('s7',-1);}).catch(function(){if(live()){add('s7','Trabalhos sobre este lugar','Não foi possível carregar a lista agora.');pend('s7',-1);}});}
 // zoneamento
 var zz=null;ZON.forEach(function(z){if(!z._r)z._r=flat(z.p.map(function(p){return p.map(dec);}));if(inRings(z._r,la,lo))zz=z.zona;});
 if(zz)FX.im.zona=[zz,(ZNOME[zz]||'Zona urbana')+' (zoneamento de 2011)'];
 if(zz)add('s2','Zoneamento urbano (Lei Complementar nº 93/2011)','<b>'+esc(zz)+'</b>'+(ZNOME[zz]?' – '+ZNOME[zz]:'')+(zz==='ZPAM'?'<br><span class="sub">Zona de proteção ambiental: a ocupação é muito restrita. Confirme na Prefeitura antes de comprar, parcelar ou construir.</span>':zz==='ZPE'?'<br><span class="sub">Zona de proteção especial: parâmetros de ocupação mais rígidos. Consulte a Prefeitura e, no conjunto tombado, o Iphan.</span>':''),zz==='ZPAM'||zz==='ZPE'?'al':'');
 else if(dentro)add('s2','Zoneamento urbano (Lei Complementar nº 93/2011)','Fora das zonas do zoneamento urbano de 2011 (área rural ou sem zona definida). Parcelamento e construção dependem de consulta à Prefeitura.');
 // UC municipal
 var ucm=[];(UCM||[]).forEach(function(u){if(!u._r)u._r=flat(u.p.map(function(p){return p.map(dec5);}));if(inRings(u._r,la,lo))ucm.push(u.nome);});
 FX.ucm=ucm;
 // barragens
 var bs=GEO.barragens.map(function(b){var p=ll(b.x,b.y);return {b:b,d:dm(la,lo,p[0],p[1])};}).sort(function(a,b){return a.d-b.d;});
 if(bs.length){var n=bs[0];add('s4','Barragem mais próxima','<b>'+esc(n.b.nome)+'</b> ('+esc(n.b.emp)+'), '+fdist(n.d)+'. Situação: '+esc((n.b.sit||'não informada').toLowerCase())+'. Dano potencial associado, em 2024: '+esc((n.b.pda||'não informado').toLowerCase())+'.',n.d<3000&&n.b.pda==='Alto'?'al':'');
  var n5=bs.filter(function(x){return x.d<=5000;}).length;if(n5>1)add('s4','Barragens a até 5 km',nfd(n5)+' estruturas no cadastro estadual');}
 // ADAs
 var ada=GEO.ada.filter(function(a){return a[6].some(function(r){var c=dec(r);for(var i=0;i<c.length;i+=3)if(dm(la,lo,c[i][0],c[i][1])<1000)return true;return false;});});
 add('s4','Áreas do licenciamento estadual (ADAs), em qualquer situação, a até 1 km',ada.length?nfd(ada.length)+': '+esc(Array.from(new Set(ada.map(function(a){return GEO.grupos[a[0]];}))).join(', ')):'Nenhuma no levantamento do PromoSAT');
 // relatos
 var nr=REL.filter(function(r){var a=parseFloat(r.lat),o=parseFloat(r.lon);return isFinite(a)&&isFinite(o)&&dm(la,lo,a,o)<=1000;}).length;
 add('s5','Relatos verificados da população (1 km)',nr?nfd(nr)+' relato(s) publicado(s); ligue a camada "Relatos verificados" para ver':'Nenhum relato publicado por perto. <a href="#participe">Envie um relato</a>');
 // arquivos locais assíncronos
 pend('s1',1);cenData().then(function(D){if(!live())return;var hit=null;D.g.features.some(function(f){if(!f._r)f._r=gjRings(f.geometry);if(inRings(f._r,la,lo)){hit=f;return true;}return false;});
  var r=hit?D.t[String(hit.properties.setor).replace(/P$/,'')]:null;
  if(r){if(!D.ref){var P=0,PN=0,W=[];for(var k in D.t){var x=D.t[k];if(isFinite(x.pn)){P+=x.p;PN+=x.p*x.pn;}if(isFinite(x.rm))W.push([x.rm,x.p]);}W.sort(function(a,b){return a[0]-b[0];});var tw=W.reduce(function(a,b){return a+b[1];},0),acc=0,med=NaN;for(var i=0;i<W.length;i++){acc+=W[i][1];if(acc>=tw/2){med=W[i][0];break;}}D.ref={pn:PN/P,rm:med};}
   if(r.p>0)FX.im.set=[nfd(r.p),'moradores no setor censitário, em 2022'];add('s1','Perfil do setor censitário (Censo 2022)',nfd(r.p)+' moradores<br>'+(isFinite(r.pn)?'<b>'+nfd(r.pn*100,0)+'%</b> pretos e pardos (município: '+nfd(D.ref.pn*100,0)+'%)':'cor ou raça: sem dado')+'<br>'+(isFinite(r.rm)?'Renda mediana do responsável: <b>R$ '+nfd(r.rm)+'</b> (município: R$ '+nfd(D.ref.rm)+')':'renda: sem dado')+'<br><span class="sub">Valores do setor como um todo, não de um domicílio. <a href="#desigualdade">Desigualdade em Ouro Preto</a></span>');}
  pend('s1',-1);}).catch(function(){if(live())pend('s1',-1);});
 pend('s1',1);pend('s2',1);pend('s4',1);pmopData().then(function(d){if(!live())return;var C=d.camadas,hit=function(k){return (C[k]||[]).filter(function(f){if(!f._r)f._r=gjRings(f.g);return inRings(f._r,la,lo);}).map(function(f){return f.nome;});};
  var bai=hit('bai');FX.im.bai=bai[0]||null;if(bai.length)add('s1','Bairro oficial (Prefeitura, 2021)',esc(bai[0])+'<br><a href="#bairros?b='+fxSlug(bai[0])+'">Abrir a ficha do bairro →</a>');
  [['tfe','Tombamento federal (Iphan)','Dentro do perímetro tombado do conjunto de Ouro Preto. Obras, reformas e anúncios dependem de autorização do Iphan.'],['tes','Tombamento estadual (Iepha)',''],['tmu','Tombamento municipal','']].forEach(function(x){var h=hit(x[0]);
   add('s2',x[1],h.length?(x[2]?x[2]+'<br>':'')+'<ul>'+h.map(function(n){return '<li>'+esc(n)+'</li>';}).join('')+'</ul>'+(x[2]?'':'Intervenções dependem de autorização do órgão de patrimônio.'):'<span class="ok">Fora dos perímetros</span>',h.length?'al':'');});
  if(C.pmr){var GR={R1:'baixo',R2:'médio',R3:'alto',R4:'muito alto'},sr=C.pmr.filter(function(f){if(!f._r)f._r=gjRings(f.g);return inRings(f._r,la,lo);});
   if(sr.length){var s0=sr.sort(function(a,b){return b.r.localeCompare(a.r);})[0],dm0=s0.d?s0.d.split('-'):null;
    add('s4','Setor de risco (PMRR)','Dentro do setor <b>'+esc(s0.nome)+'</b>, grau <b>'+esc(s0.r)+(GR[s0.r]?' ('+GR[s0.r]+')':'')+'</b>'+(s0.p?'; processo: '+esc(s0.p.toLowerCase())+'.':'.')+(dm0?' Vistoria de '+dm0[1]+'/'+dm0[0]+'.':'')+'<br>Em chuva forte, fique atento a trincas, muros ou postes inclinados e água brotando do terreno, e siga as orientações da Defesa Civil (199).<br><span class="sub">Setores do Plano Municipal de Redução de Risco (PMRR, 2023) da Prefeitura, com grau de R2 (médio) a R4 (muito alto), conforme a metodologia do Ministério das Cidades.</span>',(s0.r==='R3'||s0.r==='R4')?'al':'');}
   else add('s4','Setor de risco (PMRR)','Fora dos 184 setores de risco mapeados pela Prefeitura.<br><span class="sub">O plano mapeou áreas ocupadas da Sede e de Santa Rita, Amarantina e Cachoeira do Campo; locais fora delas podem não ter sido vistoriados.</span>');}
  pend('s1',-1);pend('s2',-1);pend('s4',-1);}).catch(function(){if(!live())return;add('s2','Tombamentos','Não foi possível carregar os perímetros agora.');pend('s1',-1);pend('s2',-1);pend('s4',-1);});
 pend('s1',1);getGJ('bac','dados/mapa_subbacias.json').then(function(d){if(!live())return;var f=(d.features||[]).filter(function(f){if(!f._r)f._r=gjRings(f.geometry);return inRings(f._r,la,lo);})[0];if(f)add('s1','Bacia hidrográfica',esc(f.properties.nome)+' ('+esc(f.properties.ch)+')');pend('s1',-1);}).catch(function(){pend('s1',-1);});
 pend('s3',1);getGJ('cav','dados/mapa_cavidades.json').then(function(d){if(!live())return;var c=(d.features||[]).map(function(f){var p=ptOf(f);return p?{f:f,d:dm(la,lo,p[0],p[1])}:null;}).filter(Boolean).sort(function(a,b){return a.d-b.d;})[0];
  if(c)add('s3','Caverna mais próxima (CECAV)',esc(c.f.properties.nome||'Cavidade sem nome')+', '+fdist(c.d)+(c.d<250?'.<br>Dentro do raio de 250 m que a Resolução Conama nº 347/2004 adota como área de influência provisória de cavernas: obras podem exigir estudo espeleológico.':'.'),c.d<250?'al':'');pend('s3',-1);}).catch(function(){pend('s3',-1);});
 pend('s3',1);pmmaMeta().then(function(m){return pngPx('dados/pmma_prioridades.png?d='+(m.v||''),m,la,lo,0).then(function(r){if(!live())return;var c=r&&r.c;
  if(c&&(c[0]||c[1])){var K=m.classes,nm=function(i){return i&&K[i-1]?'<b>'+esc(K[i-1].toLowerCase())+'</b>':'fora das áreas classificadas';};
   add('s3','Prioridade no Plano da Mata Atlântica (PMMA 2025)','Para conservação: '+nm(c[0])+'<br>Para recuperação: '+nm(c[1])+'<br><span class="sub">Escala de muito baixa a muito alta, definida pela Prefeitura no Plano Municipal de Conservação e Recuperação da Mata Atlântica. Orienta ações e investimentos; não é restrição legal por si só.</span>');}
  pend('s3',-1);});}).catch(function(){if(live())pend('s3',-1);});
 pend('s3',1);appMeta().then(function(m){return Promise.all([pngPx('dados/app_tipos.png',m,la,lo,1),pngPx('dados/app_sem_vegetacao_2025.png',m,la,lo,0),pngPx('dados/app_convertida_pos2008.png',m,la,lo,0)]).then(function(r){if(!live())return;
  var tp=r[0],tn=function(rgb){return rgb?m.tipos[Math.round(rgb[0]/10)-1]:null;};
  if(!tp){pend('s3',-1);return;}
  if(tp.c){var t=tn(tp.c),uso=r[1]&&usoDe(r[1].c),pos=r[2]&&r[2].c;
   add('s3','Área de preservação permanente (APP)','Dentro de APP mapeada ('+esc((t||'').toLowerCase())+').'+(uso?' Em 2025 o ponto não tinha vegetação nativa: <b>'+uso+'</b>'+(pos?', e tinha vegetação nativa em 2008.':'.'):' Em 2025 havia vegetação nativa ou água.')+'<br><span class="sub">Mapeamento da Semad (ZAP) e do MapCAR, com cobertura do MapBiomas (30 m). A delimitação oficial e eventuais usos consolidados são verificados pelo órgão ambiental (IEF/Semad) e pela Prefeitura.</span>','al');}
  else if(tp.near)add('s3','Área de preservação permanente (APP)','Há APP mapeada ('+esc((tn(tp.near)||'').toLowerCase())+') a menos de cerca de 30 m.');
  else add('s3','Área de preservação permanente (APP)','Fora das APPs mapeadas pela Semad e pelo MapCAR');
  pend('s3',-1);});}).catch(function(){if(live())pend('s3',-1);});
 pend('s4',1);riscoData().then(function(m){if(!live())return;var r=riscoClasse(m,la,lo,5);if(!r){pend('s4',-1);return;}var N=['','baixa','média','alta'];
  var v=r.c?'Suscetibilidade <b>'+N[r.c]+'</b> no ponto':'Fora das áreas mapeadas como suscetíveis';if(r.max>r.c)v+='; há área de suscetibilidade '+N[r.max]+' a menos de 100 m';
  if(r.c===3||r.max===3)v+='.<br>Em chuva forte, fique atento a trincas e rachaduras, árvores, muros ou postes inclinados e água brotando do terreno, e siga as orientações da Defesa Civil (199). Antes de construir ou cortar o terreno, procure a Prefeitura.';else v+='.';
  v+='<br><span class="sub">Suscetibilidade é a propensão natural do terreno a deslizar (SGB/CPRM, 2024). Não é o mesmo que área de risco, que a Defesa Civil define considerando as moradias.</span>';
  add('s4','Deslizamentos',v,(r.c===3||r.max===3)?'al':'');pend('s4',-1);}).catch(function(){if(live())pend('s4',-1);});
 pend('s6',1);getGJ('sau','dados/mapa_saude.json').then(function(d){if(!live())return;
  var near=function(g){return (d.features||[]).filter(function(f){return f.properties.grupo===g;}).map(function(f){var p=ptOf(f);return p?{f:f,d:dm(la,lo,p[0],p[1])}:null;}).filter(Boolean).sort(function(a,b){return a.d-b.d;})[0];};
  var txt=function(c){var p=c.f.properties;return '<b>'+esc(p.nome)+'</b> ('+esc(p.tipo)+'), '+fdist(c.d)+' em linha reta'+(p.endereco?'<br><span class="sub">'+esc(p.endereco)+'</span>':'');};
  var b=near('basica'),u=near('urgencia');if(b)FX.im.ubs=[fdist(b.d).replace('cerca de ',''),'em linha reta até a unidade de saúde: '+fxUbs(b.f.properties.nome)];if(u)FX.im.urg=[fdist(u.d).replace('cerca de ',''),'em linha reta até o atendimento de urgência: '+fxUbs(u.f.properties.nome)];if(b)add('s6','Atenção básica mais próxima',txt(b));if(u)add('s6','Hospital ou pronto atendimento mais próximo',txt(u));
  if(b||u)add('s6','','<span class="sub">Ligue a camada "Unidades de saúde do SUS" para ver todas. A unidade de referência de cada endereço é definida pela Secretaria de Saúde e pode não ser a mais próxima.</span>');
  pend('s6',-1);}).catch(function(){if(live())pend('s6',-1);});
 pend('s4',1);getGJ('min','dados/mapa_minas_historicas.json').then(function(d){if(!live())return;var c=(d.features||[]).map(function(f){var p=ptOf(f);return p?{f:f,d:dm(la,lo,p[0],p[1])}:null;}).filter(Boolean).sort(function(a,b){return a.d-b.d;})[0];
  if(c&&c.d<1000)add('s4','Mina histórica mais próxima',esc(c.f.properties.tipo)+(c.f.properties.nome?' ('+esc(c.f.properties.nome)+')':'')+', '+fdist(c.d)+(c.d<300?'. Poços e galerias antigos podem causar afundamentos: informe-se antes de escavar ou construir.':'.'),c.d<300?'al':'');
  else add('s4','Minas históricas','Nenhuma levantada a até 1 km');pend('s4',-1);}).catch(function(){pend('s4',-1);});}
function fxRemote(la,lo,live){
 var R=['ide_1402_mg_uso_terra_mapbiomas_2025','ide_0201_mg_mapa_altimetrico_topodata_30m','ide_0201_mg_decliv_topodata'];
 var V=['ide_1706_mg_processos_minerarios_pol','ide_2010_mg_unidades_conservacao_estaduais_pol','ide_2010_mg_unidades_conservacao_federais_pol','ide_2010_mg_reservas_particulares_patrimonio_natural_pol','ide_2401_mg_areas_prioritarias_conservacao_pol','ide_1903_mg_zas_pae_pol','ide_1903_mg_mancha_inundacao_pae_pol','ide_2304_mg_areas_embargadas_sisema_pol','ide_2105_mg_area_autorizada_intervencao_ambiental_ief_pol'];
 var falha=function(id,k){add(id,k,'O servidor do Sisema não respondeu agora. Tente de novo em alguns minutos.','pend');};
 pend('s1',1);gfiHtml(R,la,lo).then(function(o){if(!live())return;var g=function(k,f){var r=o[k]&&o[k][0];return r?r[f]:null;};
  var el=g(R[1],'elev');if(el!=null&&el!=='')FX.im.alt=[nfd(Math.round(parseFloat(el)))+' m','de altitude aproximada'];if(el!=null&&el!=='')add('s1','Altitude','cerca de '+nfd(Math.round(parseFloat(el)))+' m (Topodata, 30 m)');
  var dc=g(R[2],'class_dec');if(dc)add('s1','Declividade do terreno',DECL[Math.round(parseFloat(dc))]||esc(dc),parseFloat(dc)>=5?'al':'');
  if(dc&&parseFloat(dc)>=5)add('s1','','Encostas acima de 45% (cerca de 24°) exigem cuidados especiais; acima de 100%, a ocupação é restrita por lei (Lei 12.651/2012, art. 4º, V; Lei 6.766/1979, art. 3º).');
  var mb=g(R[0],'GRAY_INDEX');if(mb!=null){var cl=Math.round(parseFloat(mb));if(cl)add('s1','Cobertura do solo (MapBiomas 2025)',esc(MBC[cl]||('classe '+cl)));}
  pend('s1',-1);}).catch(function(){if(live()){falha('s1','Altitude e relevo');pend('s1',-1);}});
 pend('s3',1);pend('s4',1);pend('s5',1);gfiHtml(V,la,lo).then(function(o){if(!live())return;var rows=function(k){return o[k]||[];},nm=function(r){for(var k in r)if(/^nome|nome_uc|^nome_/i.test(k)&&r[k])return r[k];return '';};
  var uc=FX.ucm.map(function(n){return n+' (municipal)';});rows(V[1]).forEach(function(r){uc.push(nm(r)+' (estadual'+(r.grupo?', '+r.grupo.replace('Protecao','proteção').replace('Uso Sustentavel','uso sustentável').toLowerCase():'')+')');});rows(V[2]).forEach(function(r){uc.push(nm(r)+' (federal)');});rows(V[3]).forEach(function(r){uc.push((nm(r)||'RPPN')+' (RPPN)');});
  add('s3','Unidade de conservação',uc.length?'<ul>'+uc.map(function(n){return '<li>'+esc(n)+'</li>';}).join('')+'</ul>Usos e obras seguem o plano de manejo e a autorização do órgão gestor.':'Fora de unidades de conservação mapeadas',uc.length?'al':'');
  var ap=rows(V[4])[0];if(ap)add('s3','Área prioritária para conservação (ZEE-MG)','Importância '+esc((ap.indicador||'').toLowerCase()));
  var an=rows(V[0]);add('s4','Processo minerário (ANM)',an.length?'<ul>'+an.map(function(r){return '<li>'+esc(r.processo)+': '+esc((r.fase||'').toLowerCase())+(r.subs?', '+esc(r.subs.toLowerCase()):'')+'</li>';}).join('')+'</ul>A área tem direito minerário requerido ou concedido; isso não autoriza, por si só, a lavra.':'Nenhum processo da ANM sobre o ponto',an.length?'al':'');
  var zs=rows(V[5]);if(zs.length)add('s4','Zona de autossalvamento (ZAS)','Dentro da ZAS de '+zs.map(function(r){return esc(r.estrutura)+' ('+esc(r.empreended)+')';}).join('; ')+'. Em caso de rompimento, não haveria tempo para alerta das autoridades: conheça a rota de fuga e o ponto de encontro, e participe dos simulados.','al');
  else add('s4','Zona de autossalvamento (ZAS)','<span class="ok">Fora das ZAS dos planos de emergência cadastrados</span>');
  var mi=rows(V[6]);if(mi.length)add('s4','Mancha de inundação (PAE)','Dentro da área que seria atingida no rompimento simulado de '+mi.map(function(r){return esc(r.estrutura)+' ('+esc(r.empreended)+')';}).join('; ')+'.','al');
  else add('s4','Mancha de inundação (PAE)','<span class="ok">Fora das manchas cadastradas</span>');
  var em=rows(V[7]);if(em.length)add('s5','Área embargada no ponto',em.map(function(r){return esc((r.atividade_||'Embargo').replace(/^[A-Z]{2}-\d+\s*/,''))+(r.data_fisca?' ('+esc(r.data_fisca)+')':'');}).join('; '),'al');
  var su=rows(V[8]);if(su.length)add('s5','Supressão de vegetação autorizada (IEF) no ponto',su.map(function(r){return esc(r.modalidade)+(r.ano?' ('+esc(r.ano)+')':'');}).join('; '));
  pend('s3',-1);pend('s4',-1);pend('s5',-1);}).catch(function(){if(live()){falha('s4','Processos, UCs e risco');pend('s3',-1);pend('s4',-1);pend('s5',-1);}});
 // proximidade
 pend('s3',1);PSRelevo.cursoPerto(la,lo,300).then(function(r){if(!live())return;
  if(r===false)add('s3','Curso d\'água mais próximo','Ponto fora da área em que traçamos os rios');
  else{add('s3','Curso d\'água mais próximo',(r?(r.nome?esc(r.nome):'Curso sem nome confirmado')+', a '+fdist(r.dist)+(r.coberto?', em trecho provavelmente coberto ou canalizado':'')+(r.dist<=50?'.<br>Possível área de preservação permanente (APP): margens de rios com até 10 m de largura têm faixa mínima de 30 m (Lei 12.651/2012, art. 4º).':'.'):'Nenhum a até 300 m no nosso traçado.')+'<br><span class="sub">Traçado pelo relevo de 15 m e ajustado a imagens de satélite onde possível; o erro ainda pode chegar a algumas dezenas de metros.</span>',r&&r.dist<=50?'al':'');
   add('s3','Nascentes e córregos pequenos','Não há levantamento de campo público e confiável. Confira no local: o entorno de nascentes é APP num raio de 50 m (Lei 12.651/2012, art. 4º).');}
  pend('s3',-1);}).catch(function(){if(live()){falha('s3','Curso d\'água');pend('s3',-1);}});
 pend('s5',1);wfsBox('ide_2101_mg_empreendimentos_licenciados_pto',la,lo,1000,300).then(function(fs){if(!live())return;
  var L2=fs.map(function(f){var p=ptOf(f)||[+f.properties.latitude,+f.properties.longitude];return {p:f.properties,d:dm(la,lo,p[0],p[1])};}).filter(function(x){return x.d<=1000;}).sort(function(a,b){return a.d-b.d;});
  var h=L2.length?nfd(L2.length)+' licença(s) ambiental(is) estadual(is) registrada(s):<ul>'+L2.slice(0,5).map(function(x){var p=x.p,pj=String(p.cpf_cnpj||'').replace(/\D/g,'').length>11;
   var at=String(p.des_atvpri||'');if(at.length>70)at=at.split(/[,;]/)[0].slice(0,70)+'…';return '<li>'+esc(at)+(function(){var nm=privProps({nome_pf_pj:p.nome_pf_pj,cpf_cnpj:p.cpf_cnpj}).nome_pf_pj;return nm&&!/não exibido/.test(nm)?' · '+esc(nm):'';})()+' · '+esc(p.modl_licen||'')+(p.classe?' classe '+esc(p.classe):'')+' · '+esc((p.status_pro||'').toLowerCase())+(p.data_emiss?' em '+esc(p.data_emiss):'')+' · '+fdist(x.d)+(p.link&&/^https:\/\/ecosistemas\.meioambiente\.mg\.gov\.br\//.test(p.link)?' · <a href="'+esc(p.link)+'" target="_blank" rel="noopener">processo</a>':'')+'</li>';}).join('')+'</ul>'+(L2.length>5?'Ligue a camada "Licenças emitidas" para ver todas.':''):'Nenhuma licença estadual registrada a até 1 km';
  add('s5','Licenças ambientais (1 km)',h);pend('s5',-1);}).catch(function(){if(live()){falha('s5','Licenças ambientais (1 km)');pend('s5',-1);}});
 pend('s5',1);wfsBox('ide_2301_mg_legado_sisfis_pto',la,lo,500,800).then(function(fs){if(!live())return;var fs2=fs.filter(function(f){var p=ptOf(f);return p&&dm(la,lo,p[0],p[1])<=500;}),c={};fs2.forEach(function(f){var t=f.properties.tipologia||'Outras';c[t]=(c[t]||0)+1;});
  var top=Object.keys(c).sort(function(a,b){return c[b]-c[a];}).slice(0,3).map(function(k){return esc(k.toLowerCase())+' ('+c[k]+')';}).join(', ');
  add('s5','Fiscalizações ambientais (500 m, 2015–2025)',fs2.length?nfd(fs2.length)+(top?': '+top:''):'Nenhuma registrada');pend('s5',-1);}).catch(function(){if(live())pend('s5',-1);});
 pend('s5',1);Promise.all([wfsBox('ide_2103_mg_outorgas_uso_recursos_hidricos_pto',la,lo,500,300).catch(function(){return null;}),wfsBox('ide_1902_mg_areas_contaminadas_reabilitadas_pto',la,lo,1000,100).catch(function(){return null;})]).then(function(r){if(!live())return;
  if(r[0]){var n=r[0].filter(function(f){var p=ptOf(f);return p&&dm(la,lo,p[0],p[1])<=500;}).length;add('s5','Outorgas de uso da água (500 m)',n?nfd(n)+' captação(ões) ou lançamento(s) registrados no Igam':'Nenhuma registrada');}
  if(r[1]){var cs=r[1].map(function(f){var p=ptOf(f);return p?{p:f.properties,d:dm(la,lo,p[0],p[1])}:null;}).filter(function(x){return x&&x.d<=1000;}).sort(function(a,b){return a.d-b.d;});
   add('s5','Áreas contaminadas ou reabilitadas (1 km)',cs.length?'<ul>'+cs.map(function(x){return '<li>'+esc(x.p.dnm_area||privProps({resp:x.p.resp,cnpj:x.p.cnpj}).resp||'Área cadastrada')+': '+esc(x.p.classif||x.p.etpa_grt||'')+' · '+fdist(x.d)+'</li>';}).join('')+'</ul>':'Nenhuma no cadastro da Feam',cs.some(function(x){return !/Reabilitada/i.test(x.p.classif||'');})?'al':'');}
  pend('s5',-1);});}
/* --- busca e geolocalização --- */
var CNE=null;
function nrm(t){return String(t||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9 ]+/g,' ').replace(/\s+/g,' ').trim();}
function bonito(t){return String(t||'').replace(/\b(De|Do|Da|Dos|Das|E|A|O|Em|No|Na)\b(?= )/g,function(w,x,o){return o?w.toLowerCase():w;});}
function cnefeData(){if(CNE)return Promise.resolve(CNE);return fetch('dados/enderecos_cnefe.json').then(function(r){if(!r.ok)throw 0;return r.json();}).then(function(d){var L={};d.ruas.forEach(function(r){r.k=nrm(r[0]);r.kl=nrm(r[1]);var o=L[r.kl]||(L[r.kl]={n:r[1],x:0,y:0,c:0});r[2].forEach(function(p){o.x+=p[1];o.y+=p[2];o.c++;});});d.locs=Object.keys(L).map(function(k){var o=L[k];return {k:k,n:o.n,x:o.x/o.c,y:o.y/o.c};});CNE=d;return d;});}
function cxy(x,y){return [y/1e5-20.64,x/1e5-43.94];}
var TIPOS={rua:1,r:1,av:1,avenida:1,travessa:1,tv:1,trav:1,beco:1,praca:1,pca:1,largo:1,ladeira:1,estrada:1,rodovia:1,alameda:1,al:1,via:1,acesso:1,de:1,da:1,do:1,das:1,dos:1,e:1};
var ART={de:1,da:1,do:1,das:1,dos:1,e:1};
var FORA={bairro:1,n:1,no:1,numero:1,cep:1,apto:1,apartamento:1};
// tira "Ouro Preto, MG, Brasil" do fim ou do meio, mas não de nomes como "Rua do Ouro" ou "Rua Minas Gerais"
function semCidade(t){var a=t.replace(/( brasil| brazil)$/,'').replace(/( ouro preto)( mg| minas gerais)$/,'$1').replace(/ mg$/,'').replace(/ ouro preto(?= |$)/,'');return a.split(' ').some(function(w){return w&&!TIPOS[w]&&!FORA[w];})?a:t;}
function parseQ(q){var m=String(q).match(/\b(\d{5})-?(\d{3})\b/),cep=m?m[1]+m[2]:'';if(m)q=q.replace(m[0],' ');var tk=semCidade(nrm(q)).split(' ').filter(function(w){return w&&!FORA[w];}),num=null;
 for(var i=1;i<tk.length;i++)if(/^\d{1,5}$/.test(tk[i])&&tk[i+1]!=='de'){num=+tk[i];tk.splice(i,1);if(tk[i]==='casa')tk.splice(i,2);break;}return {tk:tk,num:num,cep:cep};}
var CEPG=/(000|899)$/; // CEP geral de distrito ou de área rural: não indica um lugar
function cnefeBusca(d,q){var c=q.replace(/\D/g,'');if(/^\s*\d{5}-?\d{3}\s*$/.test(q)){if(CEPG.test(c)||!d.ceps[c])return [];var p=cxy(d.ceps[c][0],d.ceps[c][1]);return [{la:p[0],lo:p[1],t:'CEP '+c.slice(0,5)+'-'+c.slice(5),s:'Centro aproximado do CEP (IBGE)'}];}
 var pq=parseQ(q),tk=pq.tk,num=pq.num;
 var need=tk.filter(function(w){return !TIPOS[w];});if(!need.length)need=tk;if(!need.length)return [];
 var has=function(key,w){return (' '+key).indexOf(' '+w)>=0;};
 var qn=need.join(' '),locs=num==null?d.locs.filter(function(l){return need.every(function(w){return has(l.k,w);});}).sort(function(a,b){return (a.k===qn?-1:0)-(b.k===qn?-1:0)||a.k.length-b.k.length;}).slice(0,2).map(function(l){var p=cxy(l.x,l.y);return {la:p[0],lo:p[1],t:bonito(l.n),s:'Bairro ou localidade (centro aproximado)'};}):[];
 var fr=tk.join(' '),lg=tk.some(function(w){return TIPOS[w]&&!ART[w];});
 var res=[];d.ruas.forEach(function(r){var sc=0;for(var i=0;i<need.length;i++){if(has(r.k,need[i]))sc+=2;else if(has(r.kl,need[i]))sc+=1;else return;}if(r.k===fr)sc+=3;
  if(tk.some(function(w){return TIPOS[w]&&w.length>2&&r.k.indexOf(w)===0;}))sc+=1;var gap=0;if(num!=null){gap=Infinity;r[2].forEach(function(p){if(p[0]>0)gap=Math.min(gap,Math.abs(p[0]-num));});}res.push({r:r,sc:sc,g:gap});});
 res.sort(function(a,b){return b.sc-a.sc||a.g-b.g||a.r.k.length-b.r.k.length;});
 // quem digitou "rua", "travessa" etc. quer o logradouro: se há rua com todos os termos no nome, o bairro homônimo vai para o fim da lista
 lg=lg&&res.length&&need.every(function(w){return has(res[0].r.k,w);});var st=res.slice(0,8-locs.length).map(function(x){var pts=x.r[2],pt;if(num!=null){var com=pts.filter(function(p){return p[0]>0;});pt=(com.length?com:pts).reduce(function(a,b){return Math.abs(b[0]-num)<Math.abs(a[0]-num)?b:a;});}else pt=pts[Math.floor(pts.length/2)];
  var ll2=cxy(pt[1],pt[2]),nome=bonito(x.r[0]);return {la:ll2[0],lo:ll2[1],t:nome+(num!=null?', '+num:''),s:bonito(x.r[1])+(num!=null&&pt[0]!==num?' · posição do nº '+(pt[0]||'s/n')+', o mais próximo no cadastro':'')};});
 return lg?st.concat(locs):locs.concat(st);}
window.PSBusca={dados:cnefeData,cadastro:cnefeBusca}; // usada também pela Máquina do tempo (js/tempo.js)
function fxMostra(ok,res,fonte){if(ok.length===1){res.innerHTML='';if(ok[0].apx)fxArea(ok[0],res);else openFicha(ok[0].la,ok[0].lo,ok[0].t);return;}
 res.innerHTML=ok.map(function(x,i){return '<button class="wg-btn" data-i="'+i+'"><b>'+esc(x.t)+'</b>'+(x.s?'<br><span class="sub">'+esc(x.s)+'</span>':'')+'</button>';}).join('')+'<p class="sub" style="font-size:12px;margin:4px 0 0">Endereços: '+fonte+'</p>';
 res.onclick=function(e){var b=e.target.closest('button[data-i]');if(!b)return;var x=ok[+b.dataset.i];if(x.apx)fxArea(x,res);else openFicha(x.la,x.lo,x.t+(x.s?' · '+x.s.split(' · ')[0]:''));};}
/* rua que existe nos Correios, mas sem posição em cadastro público: mostra o bairro, sem pino e sem ficha, para não indicar o endereço errado */
function fxArea(x,res){fxClose();fxAreaTira();var A=x.area;if(em3d())document.dispatchEvent(new CustomEvent('psvai',{detail:{la:A.la,lo:A.lo,nome:'Bairro '+x.b+' (posição aproximada)'}}));var o={color:'#C2531B',weight:3,dashArray:'7 6',fillColor:'#C2531B',fillOpacity:.08,interactive:false};
 FX.ar=(A.geo?window.L.polygon(A.geo,o):window.L.circle([A.la,A.lo],Object.assign({radius:A.raio},o))).addTo(MAP);MAP.fitBounds(A.geo?FX.ar.getBounds():window.L.latLng(A.la,A.lo).toBounds(A.raio*2),{padding:[20,20],maxZoom:17});
 res.onclick=null;res.innerHTML='<div class="wg-fx-of" style="margin:8px 0 0"><b>'+esc(x.t)+'</b>Os Correios registram esta rua no bairro '+esc(x.b)+' (CEP '+esc(x.cep)+'), mas os cadastros consultados não informam onde ela fica. O mapa mostra só a região do bairro. Toque no lugar certo e escolha "Abrir a Ficha do Lugar".</div>';}
function fxAreaTira(){if(FX.ar){MAP.removeLayer(FX.ar);FX.ar=null;}}
/* região de um bairro dos Correios: o limite oficial, na Sede, ou a mediana dos endereços do IBGE, nos distritos */
var BAI=null,BNOME={'13 de maio':'xiii de maio','passa dez de cima':'passa dez'};
function bairrosSede(){return BAI?Promise.resolve(BAI):fetch('dados/bairros_sede.json').then(function(r){if(!r.ok)throw 0;return r.json();}).then(function(j){BAI=j.bairros;return BAI;}).catch(function(){return [];});}
function noDistrito(n,la,lo){return GEO.distritos.some(function(d){if(nrm(d.nome)!==n)return false;if(!d._r)d._r=d.p.map(dec);return inRings(d._r,la,lo);});}
function areaBairro(d,bairros,bairro){var m=String(bairro||'').match(/^(.*?)\s*\((.*)\)\s*$/),n=nrm(m?m[1]:bairro),di=m?nrm(m[2]):'';if(!n)return null;
 if(!di){var k=BNOME[n]||n,b=bairros.filter(function(x){return nrm(x.nome)===k;})[0];
  if(b){var g=b.geo.map(function(r){return r.map(function(c){return [c[1],c[0]];});}),R=0;g.forEach(function(r){r.forEach(function(c){R=Math.max(R,dm(b.centro[0],b.centro[1],c[0],c[1]));});});return {la:b.centro[0],lo:b.centro[1],raio:R,geo:g};}}
 var junta=function(nome){var P=[];d.ruas.forEach(function(r){if(r.kl===nome)r[2].forEach(function(p){var c=cxy(p[1],p[2]);if(!di||noDistrito(di,c[0],c[1]))P.push(c);});});return P;},P=junta(n);if(!P.length&&di)P=junta(di);if(!P.length)return null;
 var med=function(i){return P.map(function(c){return c[i];}).sort(function(a,b){return a-b;})[P.length>>1];},la=med(0),lo=med(1),D=P.map(function(c){return dm(la,lo,c[0],c[1]);}).sort(function(a,b){return a-b;});
 return {la:la,lo:lo,raio:Math.min(1500,Math.max(300,D[Math.floor(D.length*.9)]))};}
/* rua dos Correios no cadastro do IBGE: mesmo nome (com grafias próximas), tipo compatível e dentro da região do bairro */
function nomeRua(t){return nrm(t).replace(/\bd agua\b/g,'dagua').split(' ').filter(function(w){return !TIPOS[w]&&!VIELA[w];}).map(function(w){return w.replace(/ph/g,'f').replace(/th/g,'t').replace(/y/g,'i').replace(/(.)\1/g,'$1').replace(/s$/,'');}).join(' ');}
var VIELA={travessa:1,beco:1,escadaria:1};
function ruaIBGE(d,v,num,A){var k=nomeRua(v.logradouro),vi=!!VIELA[nrm(v.logradouro).split(' ')[0]],best=null;if(!k)return null;
 d.ruas.forEach(function(r){if(nomeRua(r[0])!==k||!!VIELA[r.k.split(' ')[0]]!==vi)return;
  var P=r[2].map(function(p){return [p[0],cxy(p[1],p[2])];}).filter(function(p){return A?dm(A.la,A.lo,p[1][0],p[1][1])<=A.raio+400:r.kl===nrm(v.bairro);});if(!P.length)return;
  var N=P.filter(function(p){return p[0]>0;}),p=num!=null&&N.length?N.reduce(function(a,b){return Math.abs(b[0]-num)<Math.abs(a[0]-num)?b:a;}):P[P.length>>1],g=num!=null&&N.length?Math.abs(p[0]-num):0;
  if(!best||g<best.g||g===best.g&&P.length>best.n)best={g:g,n:P.length,p:p};});
 if(!best)return null;var q=best.p;return {la:q[1][0],lo:q[1][1],t:v.logradouro+(num!=null?', '+num:''),s:v.bairro+(num!=null&&q[0]!==num?' · posição do nº '+(q[0]||'s/n')+', o mais próximo no cadastro':'')};}
function viaCep(pq){var u=pq.cep?'https://viacep.com.br/ws/'+pq.cep+'/json/':(pq.tk.join(' ').length>=3?'https://viacep.com.br/ws/MG/Ouro%20Preto/'+encodeURIComponent((pq.rua||pq.tk).filter(function(w){return !TIPOS[w];}).join(' ')||pq.tk.join(' '))+'/json/':null);
 if(!u)return Promise.resolve([]);return fetchT(u,12000).then(function(r){return r.json();}).then(function(j){j=Array.isArray(j)?j:(j&&!j.erro?[j]:[]);return j.filter(function(x){return x.ibge==='3146107'&&x.logradouro;});}).catch(function(){return [];});}
function osmBusca(t){return fetchT('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=8&countrycodes=br&accept-language=pt-BR&viewbox=-43.94,-20.16,-43.40,-20.64&bounded=1&q='+encodeURIComponent(t),15000).then(function(r){return r.json();}).then(function(j){
  if(!GEO._mr)GEO._mr=GEO.municipio.map(dec);var seen={};return j.filter(function(x){var k=x.display_name.split(',').slice(0,3).join(',');if(seen[k])return false;seen[k]=1;return inRings(GEO._mr,+x.lat,+x.lon);}).map(function(x){var a=x.display_name.split(',');return {la:+x.lat,lo:+x.lon,t:a[0],s:a.slice(1,3).join(','),nome:x.name||a[0]};});});}
function fxBusca(q){var res=document.getElementById('wgRes');if(!q.trim())return;document.getElementById('wgSug').innerHTML='';fxAreaTira();res.onclick=null;res.innerHTML='<p class="sub">Buscando…</p>';var pq=parseQ(q),seq=FX.bq=(FX.bq||0)+1,mostra=function(o,f){if(seq===FX.bq)fxMostra(o,res,f);},nada=function(){if(seq===FX.bq)res.innerHTML='<p class="sub">Nada encontrado no município. Tente o nome da rua sem "rua", o bairro ou o CEP, ou clique no mapa.</p>';};
 cnefeData().then(function(d){
  var ok=pq.tk.length?cnefeBusca(d,q):[];
  if(ok.length){mostra(ok,'IBGE, Censo 2022 (CNEFE)');return;}
  var cp=pq.cep&&!CEPG.test(pq.cep)&&d.ceps[pq.cep]?cxy(d.ceps[pq.cep][0],d.ceps[pq.cep][1]):null,cepOk=cp&&{la:cp[0],lo:cp[1],t:'CEP '+pq.cep.slice(0,5)+'-'+pq.cep.slice(5),s:'Centro aproximado do CEP (IBGE)'};
  // Correios (ViaCEP): nome oficial da rua e bairro; depois tenta de novo no cadastro do IBGE
  var jq=' '+pq.tk.join(' ')+' ',lc=d.locs.filter(function(l){return l.k.length>3&&jq.indexOf(' '+l.k+' ')>=0;}).sort(function(a,b){return b.k.length-a.k.length;})[0];
  if(lc){var lw=' '+lc.k+' ';pq.rua=jq.replace(lw,' ').trim().split(' ').filter(Boolean);}
  return Promise.all([viaCep(pq),bairrosSede()]).then(function(z){var vs=z[0].slice(0,6);
   if(!vs.length){if(cepOk){mostra([cepOk],'');return;}if(!pq.tk.length){nada();return;}return osmBusca(q).then(function(o){if(o.length)mostra(o,'OpenStreetMap');else nada();});}
   return Promise.all(vs.map(function(v){var A=areaBairro(d,z[1],v.bairro),r=ruaIBGE(d,v,pq.num,A),perto=function(la,lo){return !A||dm(A.la,A.lo,la,lo)<=A.raio+400;};if(r)return r;
    if(cepOk&&v.cep.replace(/\D/g,'')===pq.cep&&perto(cepOk.la,cepOk.lo))return {la:cepOk.la,lo:cepOk.lo,t:v.logradouro+(pq.num!=null?', '+pq.num:''),s:v.bairro+' · centro aproximado do CEP (IBGE)'};
    var falta=A?{t:v.logradouro+(pq.num!=null?', '+pq.num:''),s:v.bairro+' · sem posição nos cadastros: mostra só o bairro',b:v.bairro,cep:v.cep,apx:1,area:A}:null;
    if(vs.length>1)return falta; // vários resultados: não consulta o OpenStreetMap para cada um
    return osmBusca(v.logradouro).then(function(o){var k=nomeRua(v.logradouro),x=o.filter(function(x){return nomeRua(x.nome)===k&&perto(x.la,x.lo);})[0];return x?{la:x.la,lo:x.lo,t:v.logradouro+(pq.num!=null?', '+pq.num:''),s:v.bairro+' · posição da rua, sem o número'}:falta;}).catch(function(){return falta;});
   })).then(function(o){o=o.filter(Boolean);if(o.length)mostra(o,'Correios (ViaCEP), IBGE e OpenStreetMap');else nada();});});
 }).catch(function(){if(seq===FX.bq)res.innerHTML='<p class="sub">A busca não respondeu. Tente de novo ou clique no mapa.</p>';});}
function fxGps(bt){if(!navigator.geolocation){bt.textContent='Localização indisponível';return;}var o=bt.textContent;bt.textContent='Localizando…';
 navigator.geolocation.getCurrentPosition(function(p){bt.textContent=o;openFicha(p.coords.latitude,p.coords.longitude,'Minha localização');},function(){bt.textContent=o;var r=document.getElementById('wgRes');if(r)r.innerHTML='<p class="sub">Não foi possível obter sua localização. Permita o acesso no navegador ou busque o endereço.</p>';},{enableHighAccuracy:true,timeout:15000});}
/* --- antes e depois (Sentinel-2 cloudless, EOX) --- */
var WB={'2014':[10,'fev/2014',17],'2016':[13770,'out/2016',17],'2018':[2168,'set/2018',17],'2019':[11351,'out/2019',17],'2020':[9181,'set/2020',17],'2021':[15423,'mai/2021',17],'2023':[57965,'fev/2023',18],'2024':[52930,'mai/2024',17],'2025':[25285,'mai/2025',17],'2026':[10842,'mai/2026',18]};
function wbLayer(y){var r=WB[y];return window.L.tileLayer('https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/'+r[0]+'/{z}/{y}/{x}',{maxZoom:20,maxNativeZoom:r[2],attribution:'Imagens © Esri World Imagery Wayback (versão de '+r[1]+'), Maxar, Earthstar Geographics'});}
function swLayer(y){return SW.src==='esri'?wbLayer(y):eox(y);}
function swAnos(){return SW.src==='esri'?Object.keys(WB):SWY;}
function eox(y){var l=y==='2016'?'s2cloudless_3857':'s2cloudless-'+y+'_3857';return window.L.tileLayer('https://tiles.maps.eox.at/wmts/1.0.0/'+l+'/default/GoogleMapsCompatible/{z}/{y}/{x}.jpg',{maxZoom:20,maxNativeZoom:15,attribution:'Sentinel-2 cloudless '+y+' – <a href="https://s2maps.eu" target="_blank" rel="noopener">s2maps.eu</a>, EOX IT Services (contém dados Copernicus Sentinel modificados)'});}
function swClip(){if(!SW.on)return;var sz=MAP.getSize(),nw=MAP.containerPointToLayerPoint([0,0]),se=MAP.containerPointToLayerPoint(sz),x=nw.x+sz.x*SW.pos;
 MAP.getPane('swA').style.clip='rect('+nw.y+'px,'+x+'px,'+se.y+'px,'+nw.x+'px)';MAP.getPane('swB').style.clip='rect('+nw.y+'px,'+se.x+'px,'+se.y+'px,'+x+'px)';
 var ln=document.querySelector('.wg-swline');if(ln)ln.style.left=(SW.pos*100)+'%';}
function swSet(on){SW.on=on;if(GOO)GOO.ver();var bt=document.getElementById('wgSwipe');if(bt)bt.classList.toggle('on',on);var ui=document.querySelector('.wg-swui');
 if(SW.la){MAP.removeLayer(SW.la);MAP.removeLayer(SW.lb);SW.la=SW.lb=null;}if(ui)ui.remove();
 if(on){var anos=swAnos();if(anos.indexOf(SW.a)<0)SW.a=anos[0];if(anos.indexOf(SW.b)<0)SW.b=anos[anos.length-1];var zmax=SW.src==='esri'?18:16;if(MAP.getZoom()>zmax)MAP.setZoom(zmax);if(!MAP.getPane('swA')){MAP.createPane('swA').style.zIndex=250;MAP.createPane('swB').style.zIndex=250;}
  SW.la=swLayer(SW.a);SW.la.options.pane='swA';SW.la.addTo(MAP);SW.lb=swLayer(SW.b);SW.lb.options.pane='swB';SW.lb.addTo(MAP);
  var opt=function(sel){return anos.map(function(y){return '<option value="'+y+'"'+(y===sel?' selected':'')+'>'+(SW.src==='esri'?WB[y][1]:y)+'</option>';}).join('');};
  ui=document.createElement('div');ui.className='wg-swui';ui.innerHTML='<div class="wg-swline"></div><input type="range" min="0" max="1" step="0.001" value="'+SW.pos+'" aria-label="Mover a cortina entre as duas imagens"><div class="wg-swlab a">Antes<select data-sw="a" aria-label="Ano da imagem da esquerda">'+opt(SW.a)+'</select></div><div class="wg-swlab b">Depois<select data-sw="b" aria-label="Ano da imagem da direita">'+opt(SW.b)+'</select></div><div class="wg-swlab c">Imagens<select data-sw="src" aria-label="Fonte das imagens"><option value="esri"'+(SW.src==='esri'?' selected':'')+'>Alta resolução (Esri, 2014–2026)</option><option value="s2"'+(SW.src==='s2'?' selected':'')+'>Sentinel-2 (10 m, 2016–2025)</option></select>'+(SW.src==='esri'?'<div style="font-size:12px;opacity:.85;margin-top:2px">Data de publicação da Esri; a foto pode ser mais antiga.</div>':'')+'</div>';
  document.querySelector('.wg-mapw').appendChild(ui);window.L.DomEvent.disableClickPropagation(ui);window.L.DomEvent.disableScrollPropagation(ui);
  var rg=ui.querySelector('input');rg.addEventListener('input',function(){SW.pos=+rg.value;swClip();});
  ['mousedown','touchstart','pointerdown'].forEach(function(ev){rg.addEventListener(ev,function(e){e.stopPropagation();MAP.dragging.disable();});});
  ['mouseup','touchend','pointerup','change'].forEach(function(ev){rg.addEventListener(ev,function(){MAP.dragging.enable();writeHash();});});
  ui.addEventListener('change',function(e){var s=e.target.dataset.sw;if(!s)return;SW[s]=e.target.value;if(s==='src'){SW.a='';SW.b='';}swSet(true);writeHash();});
  swClip();}
 writeHash();}
/* --- estado do mapa no endereço (link compartilhável) --- */
var WH=null;
function writeHash(now){if(!MAP)return;clearTimeout(WH);var go=function(){atalhoSync();if(location.hash.slice(1).split('?')[0]!=='mapa')return;var c=MAP.getCenter(),p=['c='+c.lat.toFixed(5)+','+c.lng.toFixed(5)+','+(+MAP.getZoom().toFixed(2))];
  var ls=[];GRUPOS.forEach(function(g){g.c.forEach(function(L){if(ACTIVE[L.id])ls.push(L.id+(L.ano&&L.ano!==2025?'.'+L.ano:''));});});p.push('l='+ls.join(','));if(REORD)p.push('o='+ORD.join(','));if(ACTIVE.mb&&PSUso.classes())p.push('u='+PSUso.classes());
  var tr=ORD.filter(function(id){var v=findL(id).vis;return v!=null&&v<1;});if(tr.length)p.push('t='+tr.map(function(id){return id+'.'+Math.round(findL(id).vis*100);}).join(','));
  for(var n in BASES)if(BASES[n]===CURBASE&&n!=='Ruas')p.push('b='+encodeURIComponent(n));
  if(SW.on)p.push('s='+(SW.src==='esri'?'e':'')+SW.a+'-'+SW.b);if(FX.pt)p.push('f='+FX.pt[0].toFixed(5)+','+FX.pt[1].toFixed(5));if(CMP.on)p.push('cmp=1');
  var h='#mapa?'+p.join('&');FX.lastHash=h;try{history.replaceState(null,'',h);}catch(e){}};if(now)go();else WH=setTimeout(go,400);}
function readHash(){var h=location.hash;if(h===FX.lastHash)return;var i=h.indexOf('?');if(i<0||h.slice(1,i)!=='mapa')return;var q={};h.slice(i+1).split('&').forEach(function(kv){var a=kv.split('=');q[a[0]]=decodeURIComponent(a[1]||'');});
 if(q.l!=null){PSUso.classes(q.u||'');var want={};q.l.split(',').filter(Boolean).forEach(function(x){var a=x.split('.');if(a[0]==='hid')a=['rv'];/* links antigos: a hidrografia do CAR saiu em 25/12/2026 */want[a[0]]=a[1]?+a[1]:true;});
  GRUPOS.forEach(function(g){g.c.forEach(function(L){var on=!!want[L.id];if(L.ano&&typeof want[L.id]==='number')L.ano=want[L.id];
   var cb=document.querySelector('#wgSide [data-l="'+L.id+'"]');if(cb)cb.checked=on;if(on!==!!ACTIVE[L.id]||(on&&L.ano))toggle(L,on);});});}
 if(q.t)q.t.split(',').forEach(function(x){var a=x.split('.'),L=findL(a[0]);if(L&&+a[1]>=10&&+a[1]<=100)setOp(L,+a[1]);});
 if(q.o){var od=q.o.split(',').filter(function(id){return ORD.indexOf(id)>=0;});if(od.length===ORD.length){ORD=od;REORD=true;aplicaOrdem();}}if(q.t||q.o)sideSync();
 if(q.b&&BASES[q.b])setBase(q.b);else if(q.c)setBase('Ruas'); // links de vista sem fundo indicado são do mapa de ruas
 if(q.c){var c=q.c.split(',').map(Number);if(c.length>=3&&c.every(isFinite))MAP.setView([c[0],c[1]],c[2]);}
 if(q.s){SW.src=q.s.charAt(0)==='e'?'esri':'s2';var y=q.s.replace(/^e/,'').split('-');SW.a=y[0];SW.b=y[1];swSet(true);}else if(SW.on)swSet(false);
 if(q.q){var qi=document.getElementById('wgQ');if(qi){qi.value=q.q;fxBusca(q.q);}}
 if(q.cmp)setTimeout(function(){cmpSet(true);},300);else if(CMP.on)cmpSet(false);
 if(q.f){var f=q.f.split(',').map(Number);if(f.length===2&&f.every(isFinite))openFicha(f[0],f[1],'',!!q.c);}else if(FX.pt)fxClose();
 FX.lastHash=h;}
function fxInit(){fxCss();
 document.getElementById('wgBusca').addEventListener('submit',function(e){e.preventDefault();fxBusca(document.getElementById('wgQ').value);});
 var wq=document.getElementById('wgQ'),sug=document.getElementById('wgSug');
 wq.addEventListener('input',function(){document.getElementById('wgRes').innerHTML='';sugere(wq.value);});
 sug.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;var d=b.dataset;if(d.sl){ligaCam(d.sl,!ACTIVE[d.sl]);sugere(wq.value);var n=sug.querySelector('[data-sl="'+d.sl+'"]');if(n)n.focus();}else if(d.sd){sug.innerHTML='';irDistrito(+d.sd);}else fxBusca(wq.value);});
 document.getElementById('wgMap').addEventListener('pointerdown',function(){sug.innerHTML='';});
 document.getElementById('wgSideX').addEventListener('click',function(){drawer(false);});
 document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('.wg-fxbtn');if(b)openFicha(+b.dataset.la,+b.dataset.lo,'');var g=e.target.closest&&e.target.closest('.wg-agbtn');if(g)aguaVai(+g.dataset.la,+g.dataset.lo,g);});
 MAP.on('moveend zoomend',function(){writeHash();vistaPub();});MAP.on('move zoom resize viewreset',swClip);
 var fab=document.createElement('button');fab.type='button';fab.id='wgFab';fab.setAttribute('aria-controls','mpRol');fab.setAttribute('aria-expanded','false');document.querySelector('.wg-mapw').appendChild(fab);fab.addEventListener('click',function(){drawer(true);});
 sideSync();LOADED_UI=true;msInit();ferrInit();atalhosInit();
 var rs=document.getElementById('wgRes');if(rs)rs.setAttribute('aria-live','polite');
 document.addEventListener('keydown',function(e){if(e.key!=='Escape')return;if(em3d()){var g3=document.getElementById('mpRol');if(g3.classList.contains('open'))drawer(false);return;}if(!document.getElementById('v-mapa').classList.contains('on'))return;var sd=document.getElementById('mpRol');
  if(sd&&sd.classList.contains('open')){drawer(false);return;}if(document.querySelector('.leaflet-popup')){MAP.closePopup();return;}if(FX.pt){fxClose();anunciar('Ficha do lugar fechada');document.getElementById('wgMap').focus();return;}if(AG.box){agLimpa();return;}if(FULL)telaCheia(false);});
 alertaInmet();
 readHash();if(!em3d()&&location.hash.indexOf('?')<0){vista3d();if(!FX.v3t)abertura();comece();}setasAt();vistaPub();
 window.PSMapa={inicio3d:MP3,ativas:function(){return ORD.filter(function(id){return ACTIVE[id];}).map(function(id){var L=findL(id);return {id:id,n:L.n,L:L,camada:ACTIVE[id],vis:L.vis==null?1:L.vis,op:L.op||L.o||.9,wms:L.w?wmsName(L):'',url:IDE,so2d:so2d(L)};});},tem:function(id){return !!ACTIVE[id];},camada:function(id){return ACTIVE[id];},liga:ligaCam,opacidade:function(id,v){var L=findL(id);if(L)setOp(L,v);},ordem:function(o){o=o.filter(function(id){return ORD.indexOf(id)>=0;});if(o.length===ORD.length){ORD=o;REORD=true;aplicaOrdem();sideSync();}},ano:function(id,y){var L=findL(id);if(L&&L.ano&&y>=1985&&y<=2025){L.ano=y;PSUso.ano(y);}},onde:ondeEstou,toast:toast,fecha:function(){drawer(false);}};
 document.dispatchEvent(new Event('psmapa'));document.dispatchEvent(new Event('pscamadas'));
 window.addEventListener('hashchange',function(){if(location.hash.slice(1).split('?')[0]==='mapa'&&location.hash.indexOf('?')>0)setTimeout(readHash,80);});}
/* ================= Medir distância e área (geodésico) ================= */
var MS={on:false,modo:'dist',pts:[],fim:false,g:null,tmp:null,btn:null,box:null,seq:0};
var RT=6378137;
function msRad(x){return x*Math.PI/180;}
function msDist(a,b){var p1=msRad(a.lat),p2=msRad(b.lat),dp=p2-p1,dl=msRad(b.lng-a.lng);var h=Math.sin(dp/2)*Math.sin(dp/2)+Math.cos(p1)*Math.cos(p2)*Math.sin(dl/2)*Math.sin(dl/2);return 2*RT*Math.asin(Math.min(1,Math.sqrt(h)));}
function msArea(p){var n=p.length,s=0;if(n<3)return 0;for(var i=0;i<n;i++){var a=p[i],b=p[(i+1)%n];s+=msRad(b.lng-a.lng)*(2+Math.sin(msRad(a.lat))+Math.sin(msRad(b.lat)));}return Math.abs(s*RT*RT/2);}
function msLen(p,fechar){var t=0;for(var i=1;i<p.length;i++)t+=msDist(p[i-1],p[i]);if(fechar&&p.length>2)t+=msDist(p[p.length-1],p[0]);return t;}
function msFmtL(m){if(m<1000)return Math.round(m).toLocaleString('pt-BR')+' m';return (m/1000).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})+' km';}
function msFmtA(a){if(a<10000)return Math.round(a).toLocaleString('pt-BR')+' m²';var ha=a/10000;var s=ha.toLocaleString('pt-BR',{minimumFractionDigits:ha<100?2:0,maximumFractionDigits:ha<100?2:0})+' ha';if(ha>=100)s+=' ('+(a/1e6).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1})+' km²)';return s;}
function msCss(){var s=document.createElement('style');s.textContent=[
'.wg-msbtn a{display:flex!important;align-items:center;justify-content:center;cursor:pointer}.wg-msbtn a.on{background:var(--brand,#b4501b)!important;color:#fff!important}.wg-msbtn svg{width:18px;height:18px}',
'.wg-ms{position:absolute;left:54px;top:10px;z-index:660;width:270px;background:var(--surface-1);color:var(--text-primary);border:1px solid var(--border);border-radius:12px;box-shadow:0 4px 16px rgba(0,0,0,.2);font-size:13px;padding:10px 12px}',
'.wg-ms-h{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px}.wg-ms-h b{color:var(--brand-ink)}',
'.wg-ms-x{border:0;background:none;font-size:22px;line-height:1;cursor:pointer;color:var(--text-secondary,inherit);padding:0 4px}',
'.wg-ms-t{display:flex;gap:4px;margin-bottom:8px}.wg-ms-t .wg-btn{flex:1}',
'.wg-ms-r{font-size:22px;font-weight:700;line-height:1.25;margin:4px 0}.wg-ms-r small{display:block;font-size:13px;font-weight:400;color:var(--text-secondary,inherit)}',
'.wg-ms-a{font-size:13px;color:var(--text-secondary,inherit);margin:4px 0 8px}',
'.wg-ms-b{display:flex;gap:4px;flex-wrap:wrap}.wg-ms-b .wg-btn{flex:1;min-height:34px}.wg-ms-b .wg-btn:disabled{opacity:.4;cursor:default}',
'.wg-ms-n{font-size:12px;color:var(--text-secondary,inherit);margin:8px 0 0;line-height:1.35}',
'#wgMap.wg-meason,#wgMap.wg-meason .leaflet-interactive{cursor:crosshair!important}',
'#wgMap.wg-meason .leaflet-overlay-pane .leaflet-interactive:not(.wg-msl),#wgMap.wg-meason .leaflet-marker-pane>*{pointer-events:none!important}',
'.wg-mstip{background:rgba(28,27,25,.85);color:#fff;border:0;border-radius:6px;padding:1px 6px;font-size:12px;font-weight:600;box-shadow:none}.wg-mstip:before{display:none}',
'.wg-ms{max-height:calc(100% - 20px);overflow:auto;width:310px}',
'.wg-ms-in h6{margin:10px 0 6px;font-size:14px;color:var(--brand-ink);border-top:1px solid var(--border);padding-top:8px}.wg-ms-in:empty{display:none}',
'.wg-in-bar{display:flex;height:12px;border-radius:3px;overflow:hidden;margin:2px 0 6px}.wg-in-bar span{display:block;height:100%}',
'.wg-in-t,.wg-in-l{width:100%;border-collapse:collapse;font-size:13px;margin-bottom:6px}.wg-in-t th{font-size:12px;font-weight:600;text-align:right;color:var(--text-secondary,inherit);padding:2px 3px}.wg-in-t th:first-child{text-align:left}',
'.wg-in-t td{padding:3px;border-top:1px solid var(--border);vertical-align:top}.wg-in-t td+td{text-align:right;white-space:nowrap}.wg-in-t small{display:block;font-size:12px;color:var(--text-secondary,inherit)}.wg-in-t .wg-sw{margin-right:5px}',
'.wg-in-l td{padding:4px 3px;border-top:1px solid var(--border);vertical-align:top}.wg-in-l td:first-child{color:var(--text-secondary,inherit);width:42%;padding-right:8px}',
'@media (max-width:820px){.wg-ms>.wg-ms-n{display:none}.wg-ms{left:50px;right:10px;width:auto;top:62px;padding:8px 10px;max-height:calc(100% - 140px)}.wg-ms-r{font-size:18px}}'
].join('');document.head.appendChild(s);}
function msInit(){msCss();
 var C=window.L.Control.extend({options:{position:'topleft'},onAdd:function(){var d=window.L.DomUtil.create('div','leaflet-bar wg-msbtn');
  d.innerHTML='<a href="#" role="button" title="Medir distância e área" aria-label="Medir distância e área" aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 17 17 3l4 4L7 21z"/><path d="m7 13 2 2M10 10l2 2M13 7l2 2"/></svg></a>';
  window.L.DomEvent.disableClickPropagation(d);MS.btn=d.firstChild;
  window.L.DomEvent.on(MS.btn,'click',function(e){window.L.DomEvent.preventDefault(e);msSet(!MS.on);});return d;}});
 new C().addTo(MAP);
 MAP.on('click',function(e){if(!MS.on)return;if(MS.fim){msLimpar();}MS.pts.push(e.latlng);msDraw();});
 MAP.on('mousemove',function(e){if(!MS.on||MS.fim||!MS.pts.length){if(MS.tmp){MS.g.removeLayer(MS.tmp);MS.tmp=null;}return;}
  var a=[MS.pts[MS.pts.length-1],e.latlng];if(MS.modo==='area'&&MS.pts.length>1)a.push(MS.pts[0]);
  if(MS.tmp)MS.tmp.setLatLngs(a);else MS.tmp=window.L.polyline(a,{color:'#b4501b',weight:2,dashArray:'4 6',interactive:false}).addTo(MS.g);});
 MAP.on('dblclick',function(){if(MS.on&&MS.pts.length>=(MS.modo==='area'?3:2))msFim();});
 MAP.on('popupopen',function(){if(MS.on)MAP.closePopup();});
 document.addEventListener('keydown',function(e){if(!MS.on)return;if(e.key==='Escape'){e.stopImmediatePropagation();if(!MS.fim&&MS.pts.length)msFim();else msSet(false);}
  else if((e.key==='Backspace'||(e.key==='z'&&(e.ctrlKey||e.metaKey)))&&!/input|textarea|select/i.test((e.target.tagName||''))){e.preventDefault();msDesfazer();}},true);}
function msSet(on){MS.on=on;var m=document.getElementById('wgMap');m.classList.toggle('wg-meason',on);
 if(MS.btn){MS.btn.classList.toggle('on',on);MS.btn.setAttribute('aria-pressed',on?'true':'false');}
 if(on){if(FX.pt)fxClose();agLimpa();MAP.closePopup();if(!MS.g)MS.g=window.L.featureGroup().addTo(MAP);MAP.doubleClickZoom.disable();msBox();msDraw();anunciar('Medição ligada. Clique no mapa para marcar os pontos.');}
 else{msLimpar();if(MS.box){MS.box.remove();MS.box=null;}MAP.doubleClickZoom.enable();anunciar('Medição desligada');}}
function msBox(){if(MS.box)return;var b=document.createElement('div');b.className='wg-ms';b.setAttribute('role','region');b.setAttribute('aria-label','Medição');
 b.innerHTML='<div class="wg-ms-h"><b>Medir no mapa</b><button type="button" class="wg-ms-x" data-ms="x" aria-label="Fechar medição">×</button></div>'+
 '<div class="wg-ms-t" role="group" aria-label="O que medir"><button type="button" class="wg-btn" data-ms="dist">Distância</button><button type="button" class="wg-btn" data-ms="area">Área</button></div>'+
 '<div class="wg-ms-r" aria-live="polite"></div><div class="wg-ms-a"></div><div class="wg-ms-in" aria-live="polite"></div>'+
 '<div class="wg-ms-b"><button type="button" class="wg-btn" data-ms="undo">Desfazer ponto</button><button type="button" class="wg-btn" data-ms="clear">Limpar</button><button type="button" class="wg-btn pri" data-ms="fim">Concluir</button></div>'+
 '<p class="wg-ms-n">Medida aproximada, calculada sobre a curvatura da Terra, sem considerar o relevo. Não substitui levantamento topográfico.</p>';
 window.L.DomEvent.disableClickPropagation(b);window.L.DomEvent.disableScrollPropagation(b);
 b.addEventListener('click',function(e){var t=e.target.closest('[data-ms]');if(!t)return;var a=t.dataset.ms;
  if(a==='x')msSet(false);else if(a==='dist'||a==='area'){if(MS.modo!==a){MS.modo=a;msLimpar();msDraw();}}
  else if(a==='undo')msDesfazer();else if(a==='clear'){msLimpar();msDraw();}else if(a==='fim')msFim();});
 document.querySelector('.wg-mapw').appendChild(b);MS.box=b;}
function msDesfazer(){if(!MS.pts.length)return;MS.fim=false;MS.pts.pop();msDraw();}
function msLimpar(){MS.pts=[];MS.fim=false;MS.tmp=null;if(MS.g)MS.g.clearLayers();}
function msFim(){if(MS.pts.length<(MS.modo==='area'?3:2))return;MS.fim=true;if(MS.tmp){MS.g.removeLayer(MS.tmp);MS.tmp=null;}msDraw();if(MS.modo==='area')msDentro();else msPerfil();var r=MS.box&&MS.box.querySelector('.wg-ms-r');if(r)anunciar('Medição concluída: '+r.textContent);}
function msDraw(){if(!MS.g)return;var ib=MS.box&&MS.box.querySelector('.wg-ms-in');if(ib&&!MS.fim&&ib.innerHTML){ib.innerHTML='';MS.seq++;}var tmp=MS.tmp;MS.g.clearLayers();if(tmp&&!MS.fim)MS.g.addLayer(tmp);else MS.tmp=null;
 var p=MS.pts,area=MS.modo==='area',st={color:'#b4501b',weight:3,className:'wg-msl',interactive:false};
 if(area&&p.length>=3)window.L.polygon(p,Object.assign({fillColor:'#b4501b',fillOpacity:.15,dashArray:MS.fim?null:'6 5'},st)).addTo(MS.g);
 else if(p.length>=2)window.L.polyline(p,st).addTo(MS.g);
 if(!area&&p.length>=2)for(var i=1;i<p.length;i++){if(p.length===2&&MS.fim)break;var mid=window.L.latLng((p[i-1].lat+p[i].lat)/2,(p[i-1].lng+p[i].lng)/2);
  window.L.tooltip({permanent:true,direction:'center',className:'wg-mstip',interactive:false}).setLatLng(mid).setContent(msFmtL(msDist(p[i-1],p[i]))).addTo(MS.g);}
 p.forEach(function(q,i){window.L.circleMarker(q,{radius:i===0?5:4,color:'#fff',weight:2,fillColor:'#b4501b',fillOpacity:1,interactive:false}).addTo(MS.g);});
 if(!MS.box)return;
 MS.box.querySelectorAll('[data-ms=dist],[data-ms=area]').forEach(function(b){var on=b.dataset.ms===MS.modo;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on?'true':'false');});
 var r=MS.box.querySelector('.wg-ms-r'),a=MS.box.querySelector('.wg-ms-a'),touch=window.matchMedia&&window.matchMedia('(pointer:coarse)').matches;
 var dica=touch?'Toque no mapa para marcar cada ponto.':'Clique no mapa para marcar cada ponto; clique duas vezes para concluir.';
 if(area){if(p.length>=3){r.innerHTML=msFmtA(msArea(p))+'<small>Perímetro: '+msFmtL(msLen(p,true))+'</small>';a.textContent=MS.fim?'Clique no mapa para começar outra medição.':p.length+' pontos. '+dica;}
  else{r.textContent='';a.textContent=(p.length?'Marque pelo menos 3 pontos. ':'')+dica;}}
 else{if(p.length>=2){r.innerHTML=msFmtL(msLen(p,false))+(p.length>2?'<small>'+(p.length-1)+' trechos</small>':'');a.textContent=MS.fim?'Clique no mapa para começar outra medição.':dica;}
  else{r.textContent='';a.textContent=dica;}}
 MS.box.querySelector('[data-ms=undo]').disabled=!p.length;MS.box.querySelector('[data-ms=clear]').disabled=!p.length;MS.box.querySelector('[data-ms=fim]').disabled=MS.fim||p.length<(area?3:2);}
/* --- "o que tem dentro" da área medida --- */
var USO=null;
function usoData(){if(USO)return USO;USO=fetch('dados/uso_solo.json',{cache:'no-cache'}).then(function(r){if(!r.ok)throw 0;return r.json();}).then(function(m){
 return Promise.all([m.recente,m.inicial].map(function(a){var o=m.anos[a];return new Promise(function(ok,ko){var im=new Image();im.onload=function(){var c=document.createElement('canvas');c.width=o.w;c.height=o.h;var x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);o.ctx=x;ok();};im.onerror=ko;im.src=o.png+'?d='+new Date().toISOString().slice(0,10);});})).then(function(){
  m.rgb=m.classes.map(function(c){var h=c.cor.replace('#','');return [parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)];});return m;});});
 USO.catch(function(){USO=null;});return USO;}
function usoCl(m,d,i){if(d[i+3]<10)return -1;var best=-1,bd=1e9;for(var k=0;k<m.rgb.length;k++){var c=m.rgb[k],e=Math.abs(c[0]-d[i])+Math.abs(c[1]-d[i+1])+Math.abs(c[2]-d[i+2]);if(e<bd){bd=e;best=k;}}return bd<40?best:-1;}
function msBB(R){var b=[90,180,-90,-180];R.forEach(function(r){r.forEach(function(q){if(q[0]<b[0])b[0]=q[0];if(q[1]<b[1])b[1]=q[1];if(q[0]>b[2])b[2]=q[0];if(q[1]>b[3])b[3]=q[1];});});return b;}
function bbHit(a,b){return !(a[2]<b[0]||a[0]>b[2]||a[3]<b[1]||a[1]>b[3]);}
/* fração de cada classe de uso dentro do polígono, lendo a grade de 30 m */
function usoFrac(o,m,P,bb){var b=o.bounds,rx=(b[1][1]-b[0][1])/o.w,ry=(b[1][0]-b[0][0])/o.h;
 var x0=Math.max(0,Math.floor((bb[1]-b[0][1])/rx)),x1=Math.min(o.w-1,Math.ceil((bb[3]-b[0][1])/rx)),y0=Math.max(0,Math.floor((b[1][0]-bb[2])/ry)),y1=Math.min(o.h-1,Math.ceil((b[1][0]-bb[0])/ry));
 var cnt=m.classes.map(function(){return 0;}),tot=0,fora=0;if(x1<x0||y1<y0)return null;
 var w=x1-x0+1,h=y1-y0+1,st=Math.max(1,Math.ceil(Math.sqrt(w*h/400000))),d=o.ctx.getImageData(x0,y0,w,h).data;
 for(var y=0;y<h;y+=st){var la=b[1][0]-(y0+y+.5)*ry;for(var x=0;x<w;x+=st){var lo=b[0][1]+(x0+x+.5)*rx;if(!inRings(P,la,lo))continue;tot++;var c=usoCl(m,d,(y*w+x)*4);if(c<0)fora++;else cnt[c]++;}}
 return tot?{c:cnt,tot:tot,sem:fora}:null;}
function msDentro(){var box=MS.box&&MS.box.querySelector('.wg-ms-in');if(!box)return;
 var p=MS.pts,P=[p.map(function(q){return [q.lat,q.lng];})],bb=msBB(P),A=msArea(p),seq=++MS.seq;
 box.innerHTML='<h6>O que tem dentro</h6><p class="sub">Calculando…</p>';
 var live=function(){return seq===MS.seq&&MS.fim;};
 /* grade de pontos para as camadas vetoriais */
 var nx=60,ny=60,pts=[];for(var i=0;i<ny;i++)for(var j=0;j<nx;j++){var la=bb[0]+(i+.5)*(bb[2]-bb[0])/ny,lo=bb[1]+(j+.5)*(bb[3]-bb[1])/nx;if(inRings(P,la,lo))pts.push([la,lo]);}
 if(pts.length<30){pts=[];nx=ny=200;for(i=0;i<ny;i++)for(j=0;j<nx;j++){la=bb[0]+(i+.5)*(bb[2]-bb[0])/ny;lo=bb[1]+(j+.5)*(bb[3]-bb[1])/nx;if(inRings(P,la,lo))pts.push([la,lo]);}}
 var N=pts.length||1,cel=A/N,dentro=function(la,lo){return la>=bb[0]&&la<=bb[2]&&lo>=bb[1]&&lo<=bb[3]&&inRings(P,la,lo);};
 var frac=function(list,key){var c={};pts.forEach(function(q){for(var k=0;k<list.length;k++){var it=list[k];if(it._bb&&!(q[0]>=it._bb[0]&&q[0]<=it._bb[2]&&q[1]>=it._bb[1]&&q[1]<=it._bb[3]))continue;if(inRings(it._r,q[0],q[1])){var n=key(it);c[n]=(c[n]||0)+1;break;}}});return c;};
 var R={};
 if(!GEO._mr)GEO._mr=GEO.municipio.map(dec);R.fora=pts.filter(function(q){return !inRings(GEO._mr,q[0],q[1]);}).length;
 /* distritos, zoneamento, UCs municipais */
 GEO.distritos.forEach(function(d){if(!d._r)d._r=d.p.map(dec);if(!d._bb)d._bb=msBB(d._r);});R.dis=frac(GEO.distritos,function(d){return d.nome;});
 ZON.forEach(function(z){if(!z._r)z._r=flat(z.p.map(function(q){return q.map(dec);}));if(!z._bb)z._bb=msBB(z._r);});R.zon=frac(ZON,function(z){return z.zona;});
 (UCM||[]).forEach(function(u){if(!u._r)u._r=flat(u.p.map(function(q){return q.map(dec5);}));if(!u._bb)u._bb=msBB(u._r);});R.ucm=frac(UCM||[],function(u){return u.nome;});
 /* empreendimentos licenciados (ADAs) e barragens */
 var ada={};GEO.ada.forEach(function(a){if(!a._ll){a._ll=a[6].map(dec);a._bb=msBB(a._ll);}if(!bbHit(a._bb,bb))return;
  var hit=a._ll.some(function(r){return r.some(function(q){return dentro(q[0],q[1]);});})||p.some(function(q){return inRings(a._ll,q.lat,q.lng);});if(hit)ada[a[1]]=GEO.grupos[a[0]];});R.ada=ada;
 R.bar=GEO.barragens.filter(function(b){var q=ll(b.x,b.y);return dentro(q[0],q[1]);}).map(function(b){return b.nome;});
 R.rel=REL.filter(function(r){var a=parseFloat(r.lat),o=parseFloat(r.lon);return isFinite(a)&&dentro(a,o);}).length;
 var cnt=function(d){return (d.features||[]).filter(function(f){var q=ptOf(f);return q&&dentro(q[0],q[1]);});};
 var jobs=[
  usoData().then(function(m){R.uso=m;R.u1=usoFrac(m.anos[m.recente],m,P,bb);R.u0=usoFrac(m.anos[m.inicial],m,P,bb);}).catch(function(){R.uso=null;}),
  cenData().then(function(D){var fs=D.g.features;fs.forEach(function(f){if(!f._r)f._r=gjRings(f.geometry);if(!f._bb)f._bb=msBB(f._r);});var pes=0,hit=0;
   pts.forEach(function(q){for(var k=0;k<fs.length;k++){var f=fs[k],b=f._bb;if(q[0]<b[0]||q[0]>b[2]||q[1]<b[1]||q[1]>b[3])continue;if(inRings(f._r,q[0],q[1])){var pr=f.properties;if(pr.area_km2>0)pes+=pr.pessoas/(pr.area_km2*1e6)*cel;hit++;break;}}});R.pop={n:pes,cob:hit/N};}).catch(function(){}),
  getGJ('cav','dados/mapa_cavidades.json').then(function(d){R.cav=cnt(d).length;}).catch(function(){}),
  getGJ('min','dados/mapa_minas_historicas.json').then(function(d){R.min=cnt(d).length;}).catch(function(){}),
  getGJ('sau','dados/mapa_saude.json').then(function(d){R.sau=cnt(d).map(function(f){return f.properties.nome;});}).catch(function(){}),
  atrData().then(function(d){R.atr=(d.pontos||[]).filter(function(a){return dentro(a.lat,a.lon);}).map(function(a){return a.nome;}).filter(function(x,i,arr){return x&&arr.indexOf(x)===i;});}).catch(function(){}),
  getGJ('rar','dados/mapa_restricoes_area.json').then(function(d){var prep=function(L){L.forEach(function(it){if(!it._r){it._r=gjRings(it.g);it._bb=msBB(it._r);}});return L.filter(function(it){return bbHit(it._bb,bb);});};
   var fracAll=function(list,key){var c={};list.forEach(function(it){var n=0,b=it._bb;pts.forEach(function(q){if(q[0]>=b[0]&&q[0]<=b[2]&&q[1]>=b[1]&&q[1]<=b[3]&&inRings(it._r,q[0],q[1]))n++;});if(n){var k=key(it);c[k]=(c[k]||0)+n;}});return c;};
   R.uce=fracAll(prep(d.est),function(u){return u.nome+'|'+u.grupo;});R.ucf=fracAll(prep(d.fed),function(u){return u.nome+'|'+u.grupo;});R.rppn=fracAll(prep(d.rppn),function(u){return u.nome;});
   var an={};prep(d.anm).forEach(function(a){var h=pts.some(function(q){return inRings(a._r,q[0],q[1]);});if(h)an[a.processo]=a;});R.anm=an;}).catch(function(){}),
  pmopData().then(function(d){var C=d.camadas||{},T=[];[['tfe','federal (Iphan)'],['tes','estadual (Iepha)'],['tmu','municipal']].forEach(function(k){(C[k[0]]||[]).forEach(function(it){if(!it._r){it._r=gjRings(it.g);it._bb=msBB(it._r);}if(bbHit(it._bb,bb)&&pts.some(function(q){return inRings(it._r,q[0],q[1]);}))T.push(it.nome.replace(/^P[ae]r[ií]metro( de [Tt]ombamento| [Tt]ombado)?\s*/,'')+' ('+k[1]+')');});});R.tomb=T;}).catch(function(){}),
  riscoData().then(function(m){var c=[0,0,0,0],t=0;pts.forEach(function(q){var r=riscoClasse(m,q[0],q[1],0);if(r){t++;c[r.c]++;}});R.ris={c:c,t:t};}).catch(function(){})];
 Promise.all(jobs).then(function(){if(!live())return;box.innerHTML=msDentroHTML(R,A,N);});}
function msPct(x){return x<0.005?'menos de 1%':Math.round(x*100)+'%';}
function msHa(a){var ha=a/10000;return ha<10?nfd(ha,1)+' ha':nfd(Math.round(ha))+' ha';}
function msDentroHTML(R,A,N){var h='<h6>O que tem dentro</h6>';
 if(R.uso&&R.u1){var m=R.uso,u1=R.u1,u0=R.u0,ok=u1.tot-u1.sem;
  if(ok/u1.tot<0.5)h+='<p class="sub">A maior parte da área fica fora da grade do MapBiomas usada aqui (região de Ouro Preto).</p>';
  else{var ord=m.classes.map(function(c,k){return k;}).filter(function(k){return u1.c[k]||(u0&&u0.c[k]);}).sort(function(a,b){return u1.c[b]-u1.c[a];});
   h+='<div class="wg-in-bar" aria-hidden="true">'+ord.map(function(k){return '<span style="width:'+(u1.c[k]/ok*100)+'%;background:'+m.classes[k].cor+'"></span>';}).join('')+'</div>';
   var ok0=u0?u0.tot-u0.sem:0;
   h+='<table class="wg-in-t"><thead><tr><th>Cobertura e uso ('+m.recente+')</th><th>Área</th><th>em '+m.inicial+'</th></tr></thead><tbody>'+ord.map(function(k){var f=u1.c[k]/ok,f0=ok0?u0.c[k]/ok0:NaN;
    return '<tr><td><span class="wg-sw" style="background:'+m.classes[k].cor+'"></span>'+esc(m.classes[k].nome)+'</td><td>'+msPct(f)+'<small>'+msHa(f*A)+'</small></td><td>'+(isFinite(f0)?msPct(f0):'')+'</td></tr>';}).join('')+'</tbody></table>';}}
 else h+='<p class="sub">Uso do solo indisponível agora.</p>';
 var L=[];
 if(R.fora/N>0.01)L.push(['Fora do município de Ouro Preto',msPct(R.fora/N)+' da área (moradores, zoneamento e outros dados abaixo valem só para a parte em Ouro Preto)']);
 if(R.pop&&R.pop.cob>0.3){var n=R.pop.n;L.push(['Moradores (estimativa)',n<20?'quase ninguém':'cerca de '+nfd(n<1000?Math.round(n/10)*10:Math.round(n/100)*100)+' pessoas']);}
 var lst=function(o,fmt){var k=Object.keys(o).sort(function(a,b){return o[b]-o[a];});return k.map(function(x){return fmt(x,o[x]/N);}).join(', ');};
 if(Object.keys(R.dis).length)L.push(['Distrito',lst(R.dis,function(x,f){return esc(x)+(Object.keys(R.dis).length>1?' ('+msPct(f)+')':'');})]);
 if(Object.keys(R.zon).length){var zs=0;for(var zk in R.zon)zs+=R.zon[zk];L.push(['Zoneamento urbano (2011)',lst(R.zon,function(x,f){return '<b>'+esc(x)+'</b> '+msPct(f);})+(zs/N<0.98?'; o restante fica fora das zonas urbanas':'')]);}
 var UC=[];Object.keys(R.ucm).forEach(function(x){UC.push([R.ucm[x],esc(x)+' <small>(municipal, proteção integral)</small>']);});
 [[R.uce,'estadual'],[R.ucf,'federal']].forEach(function(z){if(z[0])Object.keys(z[0]).forEach(function(x){var a=x.split('|');UC.push([z[0][x],esc(a[0])+' <small>('+z[1]+(a[1]?', '+esc(a[1].toLowerCase()):'')+')</small>']);});});
 if(R.rppn)Object.keys(R.rppn).forEach(function(x){UC.push([R.rppn[x],esc(x)+' <small>(reserva particular)</small>']);});
 UC.sort(function(a,b){return b[0]-a[0];});
 L.push(['Unidades de conservação',UC.length?UC.map(function(u){return u[1]+' '+msPct(u[0]/N);}).join('; ')+'. Usos e obras seguem o plano de manejo e o órgão gestor.':'nenhuma mapeada']);
 if(R.tomb)L.push(['Perímetros de tombamento',R.tomb.length?R.tomb.map(esc).join('; '):'nenhum']);
 if(R.anm){var ak=Object.keys(R.anm),fs={};ak.forEach(function(k){var f=R.anm[k].fase||'outra fase';fs[f]=(fs[f]||0)+1;});
  L.push(['Processos minerários (ANM)',ak.length?nfd(ak.length)+': '+Object.keys(fs).sort(function(a,b){return fs[b]-fs[a];}).map(function(f){return esc(f.toLowerCase())+' ('+fs[f]+')';}).join(', ')+'. Ter processo não autoriza, por si só, a lavra.':'nenhum']);}
 var ad=Object.keys(R.ada);if(ad.length){var g={};ad.forEach(function(k){g[R.ada[k]]=(g[R.ada[k]]||0)+1;});L.push(['Áreas do licenciamento estadual (ADAs)',nfd(ad.length)+': '+Object.keys(g).map(function(k){return esc(k)+(g[k]>1?' ('+g[k]+')':'');}).join(', ')]);}
 else L.push(['Áreas do licenciamento estadual (ADAs)','nenhuma']);
 if(R.bar.length)L.push(['Barragens',nfd(R.bar.length)+': '+R.bar.slice(0,4).map(esc).join(', ')+(R.bar.length>4?'…':'')]);
 if(R.ris&&R.ris.t){var c=R.ris.c,t=R.ris.t;L.push(['Suscetibilidade a deslizamentos (SGB)','alta em '+msPct(c[3]/t)+', média em '+msPct(c[2]/t)+' da área']);}
 if(R.cav)L.push(['Cavidades naturais (cavernas)',nfd(R.cav)]);
 if(R.min)L.push(['Minas e estruturas históricas',nfd(R.min)]);
 if(R.atr&&R.atr.length)L.push(['Atrativos naturais',nfd(R.atr.length)+': '+R.atr.slice(0,4).map(esc).join(', ')+(R.atr.length>4?'…':'')]);
 if(R.sau&&R.sau.length)L.push(['Unidades de saúde do SUS',R.sau.slice(0,4).map(esc).join(', ')+(R.sau.length>4?'…':'')]);
 if(R.rel)L.push(['Relatos verificados da população',nfd(R.rel)]);
 h+='<table class="wg-in-l">'+L.map(function(r){return '<tr><td>'+r[0]+'</td><td>'+r[1]+'</td></tr>';}).join('')+'</table>';
 h+='<p class="wg-ms-n">Estimativas a partir de dados públicos: MapBiomas (via IDE-Sisema), IBGE (Censo 2022, moradores distribuídos por igual dentro de cada setor), Prefeitura, Semad, IEF, ICMBio, ANM, Iphan, Iepha, SGB, CECAV e CNES. Não substituem levantamento de campo.</p>';
 return h;}
/* ================= Ferramentas no mapa: tela cheia, onde estou, copiar link, ir para ================= */
var FULL=false,TOAST=null;
var IC={full:'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',sair:'<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>',
 gps:'<circle cx="12" cy="12" r="3.2"/><path d="M12 2v3.5M12 18.5V22M2 12h3.5M18.5 12H22"/><circle cx="12" cy="12" r="7"/>',
 link:'<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1.2 1.2"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1.2-1.2"/>',
 ir:'<path d="M12 21s-6-5.3-6-10.2a6 6 0 0 1 12 0C18 15.7 12 21 12 21z"/><path d="m10 10.5 2-2 2 2M12 8.5v5"/>'};
function svgI(k){return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+IC[k]+'</svg>';}
function ferrCss(){var s=document.createElement('style');s.textContent=[
'.wg-ferr a,.wg-ferr label{display:flex!important;align-items:center;justify-content:center;cursor:pointer;color:#1c1b19}.wg-ferr a.on{background:var(--brand,#b4501b)!important;color:#fff!important}',
'.wg-ferr label{position:relative;width:30px;height:30px;background:#fff;border-bottom:1px solid #ccc}.wg-ferr label:hover{background:#f4f4f4}.wg-ferr label:focus-within{outline:3px solid #1a73e8;outline-offset:-3px}',
'.wg-ferr select{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;font-size:16px}',
'.leaflet-touch .wg-ferr label{width:34px;height:34px}.leaflet-touch .wg-ferr a{width:34px!important;height:34px!important;line-height:34px!important}',
'.wg-toast{position:absolute;left:50%;bottom:64px;transform:translateX(-50%);z-index:900;max-width:min(420px,calc(100% - 40px));background:rgba(28,27,25,.92);color:#fff;border-radius:10px;padding:8px 12px;font-size:13px;line-height:1.35;box-shadow:0 2px 10px rgba(0,0,0,.3)}.wg-toast a{color:#ffd9a8}',
/* tela cheia: ver css/mapa-cheio.css */
/* caminho da água */
'.wg-agbtn{display:flex;align-items:center;gap:8px;width:100%;margin:6px 0 8px;padding:7px 10px;border:1px solid #f0b37a;border-radius:10px;background:#fff6ec;color:#6b3300;font:inherit;font-size:13px;font-weight:700;text-align:left;cursor:pointer}.wg-agbtn:hover{background:#ffecd6}.wg-agbtn:disabled{opacity:.6;cursor:wait}',
'.wg-agbtn svg{flex:none;width:18px;height:18px;color:#e06f00}',
'.wg-agbox{position:absolute;left:54px;top:10px;z-index:650;width:330px;max-width:calc(100% - 70px);background:var(--surface-1);color:var(--text-primary);border:1px solid var(--border);border-left:5px solid #ff8a1f;border-radius:12px;box-shadow:0 4px 16px rgba(0,0,0,.2);font-size:13px;line-height:1.4;padding:9px 12px}',
'.wg-agbox b{display:block;color:var(--brand-ink);margin-bottom:3px}.wg-agbox p{margin:0 0 6px}.wg-agbox .wg-ms-n{margin:4px 0 6px}.wg-agbox .wg-btn{min-height:32px}',
'.wg-agx{position:absolute;right:6px;top:4px;border:0;background:none;font-size:22px;line-height:1;cursor:pointer;color:var(--text-secondary,inherit);padding:2px 6px}',
'@media (max-width:820px){.wg-agbox{left:50px;right:10px;top:62px;width:auto;max-width:none;max-height:calc(100% - 140px);overflow:auto}}',
/* perfil na régua */
'.wg-pf svg{display:block;width:100%;height:auto;color:var(--text-secondary,#555);touch-action:none;cursor:crosshair}.wg-pf p{font-size:13px;margin:4px 0}.wg-pf .wg-pfl{font-size:12px;font-weight:600;min-height:1.3em;color:#6b2bb0}'
].join('');document.head.appendChild(s);}
function toast(h,ms){var w=em3d()?document.getElementById('m3View'):document.querySelector('.wg-mapw');if(!w)return;if(TOAST)TOAST.remove();var t=document.createElement('div');t.className='wg-toast';t.setAttribute('role','status');t.innerHTML=h;w.appendChild(t);TOAST=t;
 window.L.DomEvent.disableClickPropagation(t);setTimeout(function(){if(TOAST===t){t.remove();TOAST=null;}},ms||2600);}
function telaCheia(on){var wg=document.querySelector('#v-mapa .wg');if(!wg)return;FULL=on;wg.classList.toggle('wg-full',on);document.body.classList.toggle('wg-fullb',on);
 var a=document.getElementById('wgFullB');if(a){setTimeout(function(){var sv=a.querySelector('svg');if(sv)sv.innerHTML=IC[FULL?'sair':'full'];},0);a.title=on?'Mostrar o menu do painel (Esc)':'Tela cheia, sem o menu do painel';a.setAttribute('aria-label',a.title);a.setAttribute('aria-pressed',on?'true':'false');a.classList.toggle('on',on);}
 setTimeout(function(){MAP.invalidateSize();swClip();if(CMP.on&&CMP.m2)CMP.m2.invalidateSize();},60);anunciar(on?'Mapa em tela cheia. Esc para sair.':'Tela cheia desligada');}
function ondeEstou(a){if(!navigator.geolocation){toast('Localização indisponível neste navegador.');return;}a.classList.add('on');toast('Localizando…',15000);
 navigator.geolocation.getCurrentPosition(function(p){a.classList.remove('on');if(TOAST){TOAST.remove();TOAST=null;}openFicha(p.coords.latitude,p.coords.longitude,'Minha localização');},
  function(){a.classList.remove('on');toast('Não foi possível obter sua localização. Permita o acesso no navegador ou busque o endereço.',4500);},{enableHighAccuracy:true,timeout:15000});}
function copiaLink(){writeHash(true);var u=location.href,ok=function(){toast('Link do mapa copiado. Quem abrir verá esta vista, com as mesmas camadas.');};
 if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(u).then(ok,function(){fallbackCopy(u);ok();});else{fallbackCopy(u);ok();}}
function ferrInit(){ferrCss();
 var DS=GEO.distritos.map(function(d,i){return {i:i,n:d.nome};}).sort(function(a,b){return a.n==='Sede'?-1:b.n==='Sede'?1:a.n.localeCompare(b.n,'pt-BR');});
 var C=window.L.Control.extend({options:{position:'topleft'},onAdd:function(){var d=window.L.DomUtil.create('div','leaflet-bar wg-ferr');
  d.innerHTML='<a href="#" role="button" id="wgFullB" title="Tela cheia, sem o menu do painel" aria-label="Tela cheia, sem o menu do painel" aria-pressed="false">'+svgI('full')+'</a>'
   +'<a href="#" role="button" id="wgGpsB" title="Onde estou" aria-label="Onde estou: abre a Ficha do Lugar da sua posição">'+svgI('gps')+'</a>'
   +'<a href="#" role="button" id="wgLinkB" title="Copiar link desta vista" aria-label="Copiar link desta vista do mapa">'+svgI('link')+'</a>'
   +'<label title="Ir para a Sede ou um distrito">'+svgI('ir')+'<select id="wgIr" aria-label="Ir para a Sede ou um distrito"><option value="">Ir para…</option>'+DS.map(function(o){return '<option value="'+o.i+'">'+esc(o.n==='Sede'?'Sede (Ouro Preto)':o.n)+'</option>';}).join('')+'</select></label>';
  window.L.DomEvent.disableClickPropagation(d);window.L.DomEvent.disableScrollPropagation(d);
  d.addEventListener('click',function(e){var a=e.target.closest('a');if(!a)return;e.preventDefault();if(a.id==='wgFullB')telaCheia(!FULL);else if(a.id==='wgGpsB')ondeEstou(a);else if(a.id==='wgLinkB')copiaLink();});
  d.querySelector('select').addEventListener('change',function(e){var v=e.target.value;e.target.value='';if(v!=='')irDistrito(+v);});
  return d;}});
 new C().addTo(MAP);
 window.addEventListener('hashchange',function(){if(FULL&&location.hash.slice(1).split('?')[0]!=='mapa')telaCheia(false);});}
/* ================= Para onde vai a água? ================= */
var AG={lay:null,box:null,seq:0};
function agBtn(la,lo){return '<button class="wg-agbtn" type="button" data-la="'+la+'" data-lo="'+lo+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3s-6 6.6-6 11a6 6 0 0 0 12 0c0-4.4-6-11-6-11z"/></svg>Para onde vai a água daqui?</button>';}
function agLimpa(){AG.seq++;if(AG.lay){MAP.removeLayer(AG.lay);AG.lay=null;}if(AG.box){AG.box.remove();AG.box=null;}}
function aguaVai(la,lo,bt){if(!window.PSRelevo)return;var seq=++AG.seq;bt.disabled=true;var o=bt.innerHTML;bt.lastChild.textContent='Calculando o caminho…';
 PSRelevo.agua(la,lo).then(function(r){if(seq!==AG.seq)return;bt.disabled=false;bt.innerHTML=o;if(r.erro){toast(esc(r.erro),4000);return;}
  if(MS.on)msSet(false);var s=AG.seq;agLimpa();AG.seq=s;MAP.closePopup();
  if(!MAP.getPane('agPane')){MAP.createPane('agPane').style.zIndex=430;}var op={pane:'agPane',interactive:false};
  AG.lay=window.L.featureGroup([window.L.polyline(r.pts,Object.assign({color:'#3b1300',weight:8,opacity:.75},op)),window.L.polyline(r.pts,Object.assign({color:'#ff8a1f',weight:4.5,opacity:1},op)),
   window.L.circleMarker(r.pts[0],Object.assign({radius:6,color:'#fff',weight:2,fillColor:'#e06f00',fillOpacity:1},op))]).addTo(MAP);
  MAP.flyToBounds(AG.lay.getBounds(),{padding:[50,50],duration:.8,maxZoom:15});
  var b=document.createElement('div');b.className='wg-agbox';b.setAttribute('role','region');b.setAttribute('aria-label','Para onde vai a água');
  b.innerHTML='<button type="button" class="wg-agx" aria-label="Apagar o caminho da água">×</button><b>Para onde vai a água?</b><p></p><p class="wg-ms-n">Caminho estimado pelo relevo (modelo de terreno GEM-15): a água desce pela maior inclinação até o córrego mais próximo e segue a rede de rios do painel (GEM-15 e OpenStreetMap). Não considera galerias, canalizações nem bueiros. Nomes: Igam e ANA.</p><button type="button" class="wg-btn">Apagar o caminho</button>';
  b.querySelector('p').textContent=r.txt;window.L.DomEvent.disableClickPropagation(b);window.L.DomEvent.disableScrollPropagation(b);
  b.addEventListener('click',function(e){if(e.target.closest('.wg-agx,.wg-btn'))agLimpa();});document.querySelector('.wg-mapw').appendChild(b);AG.box=b;anunciar(r.txt);})
 .catch(function(){if(seq!==AG.seq)return;bt.disabled=false;bt.innerHTML=o;toast('Não foi possível carregar o relevo. Tente de novo.',4000);});}
/* ================= Rios e córregos traçados pelo relevo ================= */
function rvLayer(L){painelCam(L);var g=window.L.layerGroup(),cls=[[],[],[],[]],ren=window.L.canvas({pane:'cam-rv',padding:.3});
 var EST=[['#56b4ff',1.3,null,0],['#3aa2ff',2,null,0],['#2b93ff',2.8,'#0a2a47',5],['#1f86ff',3.8,'#0a2a47',6.4]];
 var vis=function(){var z=MAP.getZoom();cls.forEach(function(ls,ci){var on=ci>=2||(ci===1&&z>=11.5)||(ci===0&&z>=12.5);ls.forEach(function(l){if(on&&!g.hasLayer(l))g.addLayer(l);else if(!on&&g.hasLayer(l))g.removeLayer(l);});});};
 if(window.PSRelevo)PSRelevo.rios().then(function(R){if(ACTIVE[L.id]!==g)return;var lin=[[],[],[],[]];
  R.lk.forEach(function(p,i){lin[R.cl[i]].push(p.map(function(q){return PSRelevo.geo(q[0],q[1]);}));});
  lin.forEach(function(ls,ci){var e=EST[ci];if(e[2])cls[ci].push(window.L.polyline(ls,{renderer:ren,color:e[2],weight:e[3],opacity:.8,interactive:false}));cls[ci].push(window.L.polyline(ls,{renderer:ren,color:e[0],weight:e[1],opacity:1,interactive:false}));});
  vis();LIVE.rv=1;}).catch(function(){toast('Não foi possível carregar a rede de rios.',4000);});
 g.on('add',function(){MAP.on('zoomend',vis);});g.on('remove',function(){MAP.off('zoomend',vis);});return g;}
/* ================= Córregos da Sede (dados/corregos_sede.json, os mesmos do 3D) ================= */
var CDSF={pmrr:'Prefeitura, rios do PMRR (2024)',zap:'Prefeitura, zoneamento ambiental (UFV, 2024)',igam:'Igam',ana:'ANA'};
function cdsTab(r){return '<table><tr><td>Córrego da Sede</td><td>'+(r.nome?esc(r.nome):'Nome a confirmar')+(r.coberto?'<br>Trecho provavelmente coberto ou canalizado (estimativa)':'')+'</td></tr>'+(r.nome?'<tr><td>Fonte do nome</td><td>'+r.fontes.map(function(k){return CDSF[k]||k;}).join('; ')+'</td></tr>':'')+'</table>';}
function cdsLayer(L){var pn=painelCam(L),g=window.L.layerGroup(),rot=window.L.layerGroup(),ren=window.L.canvas({pane:pn,padding:.3});
 var vis=function(){var on=MAP.getZoom()>=14;if(on&&!g.hasLayer(rot))g.addLayer(rot);else if(!on&&g.hasLayer(rot))g.removeLayer(rot);};
 var pl=function(ls,c,w){window.L.polyline(ls.map(function(x){return x.g.map(function(q){return [q[1],q[0]];});}),{renderer:ren,pane:pn,color:c,weight:w,opacity:1,interactive:false}).addTo(g);};
 if(window.PSRelevo)PSRelevo.corregos().then(function(C){if(ACTIVE[L.id]!==g)return;var cn=C.f.filter(function(f){return f.i>=0;}),sn=C.f.filter(function(f){return f.i<0;});
  pl(sn,'#0a2a47',4);pl(sn,'#e3f4ff',2);pl(cn,'#0a2a47',5.4);pl(cn,'#2fa8ff',3.4);pl(C.k,'#ff2d2d',3);
  C.lab.forEach(function(l){window.L.marker([l[2],l[1]],{pane:pn,interactive:false,keyboard:false,icon:window.L.divIcon({className:'wg-cds',iconSize:null,html:'<span>'+esc(C.c[l[0]].n)+'</span>'})}).addTo(rot);});vis();
 }).catch(function(){toast('Não foi possível carregar os córregos da Sede.',4000);});
 g.on('add',function(){MAP.on('zoomend',vis);});g.on('remove',function(){MAP.off('zoomend',vis);});return g;}
/* ================= Perfil do terreno na régua ================= */
function msPerfil(){var box=MS.box&&MS.box.querySelector('.wg-ms-in');if(!box||!window.PSRelevo)return;var seq=++MS.seq;
 box.innerHTML='<h6>Perfil do terreno</h6><p class="sub">Carregando o relevo…</p>';
 PSRelevo.perfil(MS.pts.map(function(q){return [q.lat,q.lng];})).then(function(r){if(seq!==MS.seq||!MS.fim)return;var P=r.pts,n=P.length;if(n<2){box.innerHTML='';return;}
  var zs=P.map(function(p){return p.z;}),mn=Math.min.apply(null,zs),mx=Math.max.apply(null,zs),pad=Math.max(10,(mx-mn)*.1),lo=mn-pad,hi=mx+pad,D=P[n-1].d||1,sobe=0,desce=0;
  for(var k=1;k<n;k++){var dz=zs[k]-zs[k-1];if(dz>0)sobe+=dz;else desce-=dz;}
  var X=function(d){return (d/D*300).toFixed(1);},Y=function(z){return (118-(z-lo)/(hi-lo)*108).toFixed(1);},pl=P.map(function(p){return X(p.d)+','+Y(p.z);}).join(' ');
  var f=function(v){return Math.round(v).toLocaleString('pt-BR');};
  box.innerHTML='<h6>Perfil do terreno</h6><div class="wg-pf"><svg viewBox="0 0 300 120" role="img" aria-label="Perfil do terreno: de '+f(zs[0])+' a '+f(zs[n-1])+' metros, máximo '+f(mx)+', mínimo '+f(mn)+'"><polygon points="0,120 '+pl+' 300,120" fill="rgba(122,47,208,.18)"/><polyline points="'+pl+'" fill="none" stroke="#7a2fd0" stroke-width="2" vector-effect="non-scaling-stroke"/>'
   +'<text x="4" y="12" font-size="11" fill="currentColor">'+f(mx)+' m</text><text x="4" y="114" font-size="11" fill="currentColor">'+f(mn)+' m</text><line class="wg-pfc" x1="-5" x2="-5" y1="0" y2="120" stroke="#1c1b19" stroke-width="1" vector-effect="non-scaling-stroke"/></svg>'
   +'<div class="wg-pfl" aria-hidden="true"></div><p>De '+f(zs[0])+' m a '+f(zs[n-1])+' m · sobe '+f(sobe)+' m e desce '+f(desce)+' m no caminho · máxima '+f(mx)+' m, mínima '+f(mn)+' m.</p>'
   +'<p class="wg-ms-n">Altitude do modelo de terreno GEM-15 em células de 60 m'+(r.fora?'; parte da linha sai da área com relevo detalhado e ali a altitude é a da borda':'')+'. Serve para leitura, não para projeto. Passe o dedo ou o mouse no gráfico para ver o ponto no mapa.</p></div>';
  var sv=box.querySelector('svg'),cur=box.querySelector('.wg-pfc'),lab=box.querySelector('.wg-pfl'),mk=null;
  var mov=function(e){var rc=sv.getBoundingClientRect(),t=Math.max(0,Math.min(1,(e.clientX-rc.left)/rc.width)),d=t*D,i=0;while(i<n-1&&P[i+1].d<d)i++;var p=P[i];
   cur.setAttribute('x1',X(p.d));cur.setAttribute('x2',X(p.d));lab.textContent=msFmtL(p.d)+' · '+f(p.z)+' m';
   if(!mk)mk=window.L.circleMarker(p.ll,{radius:6,color:'#fff',weight:2,fillColor:'#7a2fd0',fillOpacity:1,interactive:false}).addTo(MS.g);else mk.setLatLng(p.ll);};
  var sai=function(){cur.setAttribute('x1',-5);cur.setAttribute('x2',-5);lab.textContent='';if(mk){MS.g.removeLayer(mk);mk=null;}};
  sv.addEventListener('pointermove',mov);sv.addEventListener('pointerdown',mov);sv.addEventListener('pointerleave',sai);})
 .catch(function(){if(seq===MS.seq)box.innerHTML='<p class="sub">Não foi possível carregar o relevo.</p>';});}
function check(){var s=document.getElementById('v-mapa');if(s&&(s.classList.contains('on')||em3d()))init();}
document.addEventListener('click',function(e){if(e.target.closest('nav.tabs button'))setTimeout(check,30);});
window.addEventListener('hashchange',function(){setTimeout(check,60);});
window.addEventListener('load',function(){setTimeout(check,300);});
(function(){['v-mapa','v-mapa3d'].forEach(function(i){var v=document.getElementById(i);if(v&&window.MutationObserver)new MutationObserver(function(){check();}).observe(v,{attributes:true,attributeFilter:['class']});});})();
})();
document.addEventListener('click',function(e){var b=e.target.closest('#wgHelpBtn,#wgHelpX');if(!b)return;var h=document.getElementById('wgHelp'),bt=document.getElementById('wgHelpBtn');if(!h)return;var o=b.id==='wgHelpBtn'?h.hidden:false;h.hidden=!o;bt.setAttribute('aria-expanded',String(o));});
