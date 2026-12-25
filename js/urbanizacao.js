/* Tema Urbanização, em quatro partes com menu próprio (#ur-crescimento, #ur-moradias, #ur-ruas, #ur-construir):
   idade da cidade (#urb-idade), crescimento desde a lei de 2011 (#urb-onde), moradias (#urb-moradias), a rua na porta de casa
   (#urb-rua) e a ida ao trabalho (#urb-trabalho). O guia das zonas (#urb-regras) fica em zoneamento-guia.js.
   Dados: dados/urbanizacao.json e assets/urbanizacao/ (idade.png e desde2011.png), gerados por scripts/gerar_urbanizacao.py.
   Os distritos aparecem sempre na mesma ordem (Sede e depois alfabética): não há ranking. */
(function(){
var J=null,MAPA=null,MAPA2=null,camada=null,camada2=null,feito=0,lugar='',modo='zona';
var FX=[[1985,1985,'#9c8f84','Já era em 1985'],[1986,1995,'#f5c24f','1986 a 1995'],[1996,2005,'#f0902e','1996 a 2005'],[2006,2015,'#d4491a','2006 a 2015'],[2016,2025,'#7d1412','2016 a 2025']];
var RUA=[['calcada','Rua com calçada'],['arvore','Rua com árvore'],['bueiro','Rua com bueiro ou boca de lobo'],['pavimento','Rua pavimentada'],['luz','Rua com iluminação pública'],['onibus','Rua com ponto de ônibus'],['rampa','Calçada com rampa para cadeirante'],['livre','Calçada sem obstáculo']];
var VIA=[['Caminhão ou ônibus','#0E8A6F'],['Só carro ou van','#e0a03a'],['Só a pé, de moto ou bicicleta','#b8391b']];
// grupos de zonas: nome, cor, números das zonas no mapa (0 = fora; 1 a 10 na ordem de J.onde.zonas)
var ZG=[['Adensamento','#0E8A6F',[1,2],'ZA1 e ZA2'],['Adensamento restrito','#d07a1f',[3,4,5],'ZAR1, ZAR2 e ZAR3'],['Proteção','#6A4C9C',[9,10],'ZPAM e ZPE'],['Outras zonas','#3fa9c9',[6,7,8],'ZDE, ZIE e ZIM'],['Fora das zonas','#b8391b',[0],'']];
var DC=[['Até 15%','#f5c24f'],['De 15% a 30%','#e0701e'],['30% ou mais','#7d1412']],JA='#9c8f84';
function $(i){return document.getElementById(i);}
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function nf(v,d){return Number(v).toLocaleString('pt-BR',{minimumFractionDigits:d||0,maximumFractionDigits:d||0});}
function slug(s){return s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-');}
function vr(a,b){var p=Math.round((b/a-1)*100);return (p>0?'+':p<0?'−':'')+Math.abs(p)+'%';}
function em(d){return d.nome==='Sede'?'na Sede':'em '+d.nome;}
function urb(o,a){return o.urb[J.anos.indexOf(a)];}
function sem(m){return m.sem!=null?m.sem:m.ocasional+m.vago+(m.fechado||0);}
function acha(s){return J.distritos.filter(function(d){return slug(d.nome)===s;})[0]||null;}
function carregar(u){return new Promise(function(ok,no){var c=/css$/.test(u),s=document.createElement(c?'link':'script');if(c){s.rel='stylesheet';s.href=u;}else s.src=u;s.onload=ok;s.onerror=no;document.head.appendChild(s);});}

/* ---------- idade da cidade ---------- */
function rgb(c){return [1,3,5].map(function(i){return parseInt(c.slice(i,i+2),16);});}
// lê a imagem em tons de cinza e troca cada valor por uma cor (sem cor = transparente)
function pintar(arq,cor){return fetch('assets/urbanizacao/'+arq).then(function(r){if(!r.ok)throw 0;return r.blob();}).then(function(b){return createImageBitmap(b,{colorSpaceConversion:'none',premultiplyAlpha:'none'});}).then(function(im){
 var c=document.createElement('canvas');c.width=im.width;c.height=im.height;var x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);
 var q=x.getImageData(0,0,c.width,c.height),d=q.data;
 for(var i=0;i<d.length;i+=4){var k=cor[d[i]];if(k){d[i]=k[0];d[i+1]=k[1];d[i+2]=k[2];d[i+3]=235;}else d[i+3]=0;}
 x.putImageData(q,0,0);return c.toDataURL();});}
function coresIdade(){return [null].concat(J.anos.map(function(a){return rgb((FX.filter(function(z){return a>=z[0]&&a<=z[1];})[0]||FX[FX.length-1])[2]);}));}
function coresOnde(){var c=[];c[255]=rgb(JA);ZG.forEach(function(g){g[2].forEach(function(z){DC.forEach(function(d,i){c[z*4+i+1]=rgb(modo==='zona'?g[1]:d[1]);});});});return c;}
var leaf=null;
function leaflet(){return leaf||(leaf=window.L&&L.map?Promise.resolve():Promise.all([carregar('https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css'),carregar('https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js')]));}
function base(id){var M=L.map(id,{zoomSnap:.25,scrollWheelZoom:false});
 L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:17,className:'tp-osm',attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(M);
 J.distritos.forEach(function(d){L.polygon(d.geo.map(function(a){return a.map(function(p){return [p[1],p[0]];});}),{color:'#1c1b19',weight:1.1,opacity:.6,fillOpacity:0}).addTo(M).bindTooltip(esc(d.nome),{sticky:true}).on('click',function(){escolher(slug(d.nome));});});
 return M;}
function semMapa(id){return function(){$(id).innerHTML='<p class="sub" style="padding:16px">Não foi possível carregar o mapa agora. Os números ao lado continuam valendo.</p>';};}
function mapa(){
 Promise.all([pintar('idade.png',coresIdade()),leaflet()]).then(function(r){MAPA=base('urMapa');
  camada=L.imageOverlay(r[0],J.bounds,{className:'tp-cv',interactive:false,alt:'Área urbanizada por período'}).addTo(MAPA);focar();}).catch(semMapa('urMapa'));
 Promise.all([pintar('desde2011.png',coresOnde()),leaflet()]).then(function(r){MAPA2=base('urMapa2');
  camada2=L.imageOverlay(r[0],J.bounds,{className:'tp-cv',interactive:false,alt:'Área urbanizada depois de 2011'}).addTo(MAPA2);focar();}).catch(semMapa('urMapa2'));}
function focar(){var d=acha(lugar),v=d&&d.vista,y=v&&v[2]/110.7,x=v&&v[2]/104.4,B=d?[[v[0]-y,v[1]-x],[v[0]+y,v[1]+x]]:[[-20.425,-43.745],[-20.27,-43.45]];
 // mapa numa parte escondida não tem tamanho: focar() roda de novo quando a parte abre
 [MAPA,MAPA2].forEach(function(M){if(M&&M.getContainer().offsetParent){M.invalidateSize();M.fitBounds(B,{animate:false});}});}

/* ---------- crescimento desde a lei de 2011 ---------- */
function onde(){
 var Z=J.onde.zonas,T=Z.reduce(function(a,z){return a+z[2];},0),h='';
 document.querySelectorAll('[data-uo]').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.uo===modo);});
 $('urLeg2').innerHTML='<span><i style="background:'+JA+'"></i>Já era em 2011</span>'+(modo==='zona'?ZG:DC).map(function(g){return '<span><i style="background:'+g[1]+'"></i>'+g[0]+'</span>';}).join('');
 if(modo==='zona'){
  var L_=ZG.map(function(g){return {g:g,v:g[2].reduce(function(a,i){return a+Z[i][2];},0)};}),mx=Math.max.apply(null,L_.map(function(l){return l.v;}));
  h='<h4>No município, de cada 100 hectares novos, quantos em cada zona</h4>'+L_.map(function(l){var p=l.v/T*100;
   return '<div class="ur-zb"><span>'+l.g[0]+(l.g[3]?' <small>'+l.g[3]+'</small>':'')+'</span><div><i style="width:'+(l.v/mx*82).toFixed(1)+'%;background:'+l.g[1]+'"></i><b>'+nf(p)+'</b></div></div>';}).join('')+
   '<p>Foram cerca de '+nf(Math.round(T/10)*10)+' hectares novos em '+(J.anos[J.anos.length-1]-2011)+' anos. A maior parte ficou na <b>ZAR2</b>, zona em que a lei permite construir, mas limita o adensamento por causa do relevo, do risco geológico ou das ruas.</p>'+
   '<p>As <b>zonas de adensamento</b> são pequenas, e o satélite vê mais da metade delas já ocupada.</p>'+
   '<p>Na <b>Zona de Proteção Ambiental</b> surgiram '+nf(Z[9][2])+' hectares, '+nf(J.onde.zpam_ingreme)+'% deles em terreno com 30% ou mais de inclinação.</p>';
 }else{var R=J.onde.relevo,S=R.Sede,O=R['Demais distritos'];
  h='<h4>Inclinação do terreno, em % da área urbanizada</h4>'+[['Sede',S],['Demais distritos',O]].map(function(x){return '<p class="ur-zt"><b>'+x[0]+'</b></p>'+[['Já era em 2011','antes'],['Surgiu depois','novo']].map(function(k){var v=x[1][k[1]];
   return '<div class="ur-vl"><span>'+k[0]+'</span><div class="bs-stk" role="img" aria-label="'+DC.map(function(d,i){return d[0]+': '+nf(v[i])+'%';}).join('; ')+'">'+v.map(function(p,i){return '<i style="width:'+p+'%;background:'+DC[i][1]+(i<2?';color:#2a1512':'')+'" title="'+DC[i][0]+': '+nf(p)+'%">'+(p>=9?nf(p)+'%':'')+'</i>';}).join('')+'</div></div>';}).join('');}).join('')+
   '<p style="margin-top:14px">Na Sede, sobrou pouco terreno suave. '+nf(S.novo[2])+'% da área urbanizada depois de 2011 está em terreno com <b>30% ou mais</b> de inclinação, que sobe pelo menos 3 metros a cada 10. Antes, eram '+nf(S.antes[2])+'%. Nos demais distritos, são '+nf(O.novo[2])+'%.</p>'+
   '<p>A partir de 30%, a lei só permite lotear com exigências técnicas.</p><p class="sub">A inclinação é a média de cada quadrado de 30 metros. Com outro modelo de relevo (SRTM), a parte íngreme na Sede passa de '+nf(S.srtm[0])+'% para '+nf(S.srtm[1])+'%: os valores mudam, a tendência não.</p>';}
 $('urOnde').innerHTML=h;}
function trocar(m){modo=m;onde();if(camada2)pintar('desde2011.png',coresOnde()).then(function(u){camada2.setUrl(u);});}

/* ---------- ida ao trabalho ---------- */
var TP=[['Até 15 minutos','#0E8A6F'],['15 a 30 minutos','#e0a03a'],['30 minutos a 1 hora','#d4491a'],['Mais de 1 hora','#7d1412']];
function trabalho(){
 var A=J.municipio.trabalho,G=J.minas.trabalho;
 $('urMeio').innerHTML='<div class="legend cp-lg ur-lg"><span><i style="background:var(--s1);border-radius:3px"></i>Ouro Preto</span><span><i class="l-mg"></i>Minas Gerais</span></div>'+Object.keys(A.meio).filter(function(k){return k!=='Outros';}).map(function(k){var v=A.meio[k],g=G.meio[k];
  return '<div class="ur-rl" role="img" aria-label="'+k+': '+nf(v)+'%; Minas Gerais '+nf(g)+'%"><span>'+k+'</span><div class="ur-rb"><i style="width:'+v+'%"></i><u class="mg" style="left:'+g+'%"></u></div><b>'+nf(v)+'%</b></div>';}).join('');
 $('urTempo').innerHTML=[['Ouro Preto',A],['Minas Gerais',G]].map(function(x){return '<div class="ur-vl"><span>'+x[0]+'</span><div class="bs-stk" role="img" aria-label="'+TP.map(function(t,i){return t[0]+': '+nf(x[1].tempo[i])+'%';}).join('; ')+'">'+x[1].tempo.map(function(v,i){return '<i style="width:'+v+'%;background:'+TP[i][1]+'" title="'+TP[i][0]+': '+nf(v)+'%">'+nf(v)+'%</i>';}).join('')+'</div></div>';}).join('')+
  '<div class="bs-leg">'+TP.map(function(t){return '<span style="--c:'+t[1]+'">'+t[0]+'</span>';}).join('')+'</div>';}

/* ---------- idade: texto ao lado do mapa ---------- */
function texto(){
 var d=acha(lugar),o=d||J.municipio,a=urb(o,2010),b=urb(o,2022),p=o.pop,u=J.anos[J.anos.length-1],novo=urb(o,u)-urb(o,1985);
 // abaixo de 10 ha, a célula de 30 m não sustenta porcentagem
 var pouco=b<10,h='<p class="ur-nome">'+esc(d?d.nome:'Município inteiro')+'</p>';
 h+='<div class="ur-dois"><div><b>'+(pouco?'–':vr(a,b))+'</b><span>área urbanizada<br>de 2010 a 2022</span></div><div><b>'+vr(p['2010'],p['2022'])+'</b><span>moradores<br>de 2010 a 2022</span></div></div>';
 h+='<p>'+(pouco?'A área urbanizada '+(d?em(d):'')+' é pequena demais para o satélite de 30 metros medir bem. Use o mapa só para localizar.':
  'Eram '+(d?nf(a):'cerca de '+nf(Math.round(a/10)*10))+' hectares em 2010 e '+(d?nf(b):nf(Math.round(b/10)*10))+' em 2022. '+(p['2022']<p['2010']?'A mancha cresceu enquanto o número de moradores caiu.':b/a>p['2022']/p['2010']+.05?'A mancha cresceu mais depressa que a população.':'Área e população cresceram em ritmo parecido.'))+'</p>';
 if(!pouco&&urb(o,1985)>1&&novo>0&&!(d&&d.nome==='Miguel Burnier'))h+='<p>'+(novo/urb(o,u)>=.5?'Mais da metade':nf(novo/urb(o,u)*100)+'%')+' da área urbanizada de '+u+' surgiu depois de 1985.</p>';
 if(d&&d.nome==='Miguel Burnier')h+='<p class="sub">Aqui o satélite confunde área urbanizada com instalações industriais e de mineração. Leia com cautela.</p>';
 h+='<p style="margin-bottom:0"><a href="#tempo'+(d?'?c='+d.vista[0]+','+d.vista[1]+'&r=2&n='+encodeURIComponent(d.nome):'')+'">Ver a mudança ano a ano na Máquina do tempo →</a></p>';
 $('urTxt').innerHTML=h;}
function tabelas(){
 if(typeof TABLES==='undefined')return;
 var L=J.distritos.concat([Object.assign({nome:'Município'},J.municipio)]),n=function(v){return v==null?'–':nf(v);};
 TABLES.urIdade=function(){return tableHTML(['Lugar','Área urbanizada 2010 (ha)','2022 (ha)','2025 (ha)','Moradores 2010','2022'],L.map(function(d){return [esc(d.nome),nf(urb(d,2010)),nf(urb(d,2022)),nf(urb(d,2025)),n(d.pop['2010']),n(d.pop['2022'])];}));};
 TABLES.urMor=function(){return tableHTML(['Lugar','Moradias 2010','Sem morador 2010','Moradias 2022','Sem morador 2022'],L.map(function(d){var a=d.mor['2010'],b=d.mor['2022'];return [esc(d.nome),nf(a.ocupado+sem(a)),nf(sem(a)),nf(b.ocupado+sem(b)),nf(sem(b))];}));};
 TABLES.urOnde=function(){var Z=J.onde.zonas,R=J.onde.relevo;return tableHTML(['Zona','Área da zona (ha)','Urbanizada em 2011 (ha)','Surgiu até '+J.anos[J.anos.length-1]+' (ha)'],Z.map(function(z){return [z[0]==='Fora'?'Fora das zonas':z[0],z[3]?nf(z[3]):'–',nf(z[1],1),nf(z[2],1)];}))+
  tableHTML(['Inclinação do terreno'].concat(DC.map(function(d){return d[0]+' (% da área)';})),[].concat.apply([],Object.keys(R).map(function(k){return [[k+', já era em 2011'].concat(R[k].antes.map(function(v){return nf(v,1);})),[k+', surgiu depois'].concat(R[k].novo.map(function(v){return nf(v,1);}))];})));};
 TABLES.urTrab=function(){var A=J.municipio.trabalho,G=J.minas.trabalho,l=function(n,a,g){return [n,nf(a,1),nf(g,1)];};return tableHTML(['Trabalhadores','Ouro Preto (%)','Minas Gerais (%)'],Object.keys(A.meio).map(function(k){return l(k==='Outros'?'Outros ou sem resposta':k,A.meio[k],G.meio[k]);}).concat(TP.map(function(t,i){return l('Leva: '+t[0].toLowerCase(),A.tempo[i],G.tempo[i]);}),[l('Trabalha em casa*',A.casa,G.casa),l('Trabalha em outro município*',A.outro_municipio,G.outro_municipio)]))+'<p class="sub">* Entre todos os trabalhadores. As outras linhas contam só quem trabalha fora de casa.</p>';};
 TABLES.urRua=function(){return tableHTML(['Lugar','Moradias pesquisadas'].concat(RUA.map(function(r){return r[1]+' (%)';}),VIA.map(function(v){return 'Passa: '+v[0].toLowerCase()+' (%)';})),L.concat([Object.assign({nome:'Minas Gerais'},J.minas)]).filter(function(d){return d.rua;}).map(function(d){return [esc(d.nome),nf(d.rua.n)].concat(RUA.map(function(r){return nf(d.rua[r[0]],1);}),d.rua.via.map(function(v){return nf(v,1);}));}));};
}

/* ---------- moradias ---------- */
function moradias(){
 var M=J.municipio.mor,A=['2000','2010','2022'],C=[['ocupado','Com morador'],['ocasional','De uso ocasional'],['vago','Vagas']],mx=M['2022'].ocupado;
 $('urMorG').innerHTML=C.map(function(c){return '<div class="ur-mg"><b>'+c[1]+'</b><div>'+A.map(function(a){var v=M[a][c[0]];return '<div class="ur-mb"><span>'+a+'</span><i class="a'+a+'" style="width:'+(v/mx*46).toFixed(1)+'%"></i><em>'+nf(v)+(a==='2022'?' <strong>('+vr(M['2010'][c[0]],v)+')</strong>':'')+'</em></div>';}).join('')+'</div></div>';}).join('');
 var L=J.distritos.concat([Object.assign({nome:'Município'},J.municipio)]);
 $('urMorD').innerHTML=L.map(function(d){var p=function(m){return 100*sem(m)/(m.ocupado+sem(m));},a=p(d.mor['2010']),b=p(d.mor['2022']),e=Math.min(a,b),w=Math.abs(a-b);
  return '<div class="ur-dl'+(d.nome==='Município'?' tot':'')+'"><span>'+esc(d.nome)+'</span><div class="ur-tr" role="img" aria-label="'+esc(d.nome)+': '+nf(a)+'% em 2010 e '+nf(b)+'% em 2022"><i class="ln" style="left:'+(e/70*100)+'%;width:'+(w/70*100)+'%"></i><i class="p0" style="left:'+(a/70*100)+'%"></i><i class="p1" style="left:'+(b/70*100)+'%"></i></div><b>'+nf(b)+'%</b></div>';}).join('');
}

/* ---------- a rua ---------- */
function rua(){
 var d=acha(lugar),o=d||J.municipio,R=o.rua,M=J.municipio.rua,G=J.minas.rua,h='';
 if(!R){$('urRuaG').innerHTML='<p>O IBGE não pesquisou as ruas de '+esc(d.nome)+', que não tem setor urbano no Censo 2022. Escolha outro lugar.</p>';$('urVia').innerHTML='';$('urRuaN').textContent='';return;}
 h=RUA.map(function(r){var v=R[r[0]],m=M[r[0]],g=G[r[0]];
  return '<div class="ur-rl" role="img" aria-label="'+r[1]+': '+nf(v)+'%; '+(d?'município '+nf(m)+'%; ':'')+'Minas Gerais '+nf(g)+'%"><span>'+r[1]+'</span><div class="ur-rb"><i style="width:'+v+'%"></i>'+(d?'<u class="mu" style="left:'+m+'%"></u>':'')+'<u class="mg" style="left:'+g+'%"></u></div><b>'+nf(v)+'%</b></div>';}).join('');
 $('urRuaG').innerHTML='<div class="legend cp-lg ur-lg"><span><i style="background:var(--s1);border-radius:3px"></i>'+esc(d?d.nome:'Ouro Preto')+'</span>'+(d?'<span><i class="l-mu"></i>Município</span>':'')+'<span><i class="l-mg"></i>Minas Gerais</span></div>'+h;
 $('urVia').innerHTML='<h4>Qual o maior veículo que passa na rua?</h4>'+[[d?d.nome:'Ouro Preto',R]].concat(d?[['Município',M]]:[],[['Minas Gerais',G]]).map(function(x){return '<div class="ur-vl"><span>'+esc(x[0])+'</span><div class="bs-stk" role="img" aria-label="'+VIA.map(function(v,i){return v[0]+' '+nf(x[1].via[i])+'%';}).join('; ')+'">'+x[1].via.map(function(v,i){return v>=.5?'<i style="width:'+v+'%;background:'+VIA[i][1]+'" title="'+VIA[i][0]+': '+nf(v)+'%">'+(v>=9?nf(v)+'%':'')+'</i>':'';}).join('')+'</div></div>';}).join('')+
  '<div class="bs-leg">'+VIA.map(function(v){return '<span style="--c:'+v[1]+'">'+v[0]+'</span>';}).join('')+'</div>';
 $('urRuaN').textContent=nf(R.n)+' moradias pesquisadas '+(d?em(d):'no município')+(R.n<300?'. Com tão poucas, cada rua pesa muito na porcentagem.':'.');
}

function escolher(s){lugar=s;['urSel1','urSel2','urSel3'].forEach(function(i){$(i).value=s;});texto();focar();rua();}
function init(){fetch('dados/urbanizacao.json',{cache:'no-cache'}).then(function(r){if(!r.ok)throw 0;return r.json();}).then(function(j){J=j;
  var op='<option value="">Município inteiro</option>'+J.distritos.map(function(d){return '<option value="'+slug(d.nome)+'">'+esc(d.nome)+'</option>';}).join('');
  ['urSel1','urSel2','urSel3'].forEach(function(i){$(i).innerHTML=op;$(i).addEventListener('change',function(e){escolher(e.target.value);});});
  var S=FX.map(function(f){return f;});
  $('urLeg').innerHTML=S.map(function(f){return '<span><i style="background:'+f[2]+'"></i>'+f[3]+'</span>';}).join('');
  tabelas();moradias();onde();trabalho();escolher('');mapa();
  document.querySelectorAll('[data-uo]').forEach(function(b){b.addEventListener('click',function(){trocar(b.dataset.uo);});});
 }).catch(function(){['urTxt','urOnde','urMorG','urRuaG','urMeio'].forEach(function(i){$(i).innerHTML='<p class="sub">Não foi possível carregar os dados agora. Tente recarregar a página.</p>';});});}
function check(){var v=$('v-urbanizacao');if(!v||!v.classList.contains('on'))return;if(!feito){feito=1;init();}else setTimeout(focar,30);}

/* ---------- menu do tema: uma parte de cada vez; um link para algo dentro de uma parte abre a parte certa ---------- */
var V=$('v-urbanizacao'),PG=V?[].slice.call(V.querySelectorAll('.ur-grp')):[],PB=V?[].slice.call(V.querySelectorAll('[data-ur]')):[];
function parte(k){PG.forEach(function(g){g.hidden=g.id!=='ur-'+k;});
 PB.forEach(function(b){var on=b.dataset.ur===k;b.setAttribute('aria-selected',on?'true':'false');b.tabIndex=on?0:-1;});
 if(typeof redrawVisible==='function')redrawVisible();if(J)focar();}
function abrirPara(id){if(!id)return;if(id==='urbanizacao'||id==='pressoes'){parte('crescimento');return;}
 var e=$(id),g=e&&e.closest('.ur-grp');if(g)parte(g.id.slice(3));}
function doHash(){abrirPara(location.hash.slice(1).split('?')[0]);}
PB.forEach(function(b,i){b.addEventListener('click',function(){parte(b.dataset.ur);
  if(V.querySelector('.ur-nav').getBoundingClientRect().top<=60)$('urTopo').scrollIntoView({block:'start'});
  try{history.replaceState(null,'','#ur-'+b.dataset.ur);}catch(x){}});
 b.addEventListener('keydown',function(e){if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return;e.preventDefault();var p=PB[(i+(e.key==='ArrowRight'?1:-1)+PB.length)%PB.length];p.focus();p.click();});});
document.addEventListener('click',function(e){var g=e.target.closest('[data-goto],[data-v]');if(g)abrirPara(g.dataset.goto||g.dataset.v);
 var a=e.target.closest('a[href^="#"]');if(a)abrirPara(a.getAttribute('href').slice(1).split('?')[0]);},true);
window.addEventListener('hashchange',doHash);if(V)doHash();

var v=V;if(v){new MutationObserver(check).observe(v,{attributes:true,attributeFilter:['class']});check();}
})();
