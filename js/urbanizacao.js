/* Tema Urbanização: idade da cidade (#urb-idade), moradias (#urb-moradias) e a rua na porta de casa (#urb-rua).
   Dados: dados/urbanizacao.json e assets/urbanizacao/idade.png, gerados por scripts/gerar_urbanizacao.py.
   Os distritos aparecem sempre na mesma ordem (Sede e depois alfabética): não há ranking. */
(function(){
var J=null,MAPA=null,camada=null,feito=0,lugar='';
var FX=[[1985,1985,'#9c8f84','Já era em 1985'],[1986,1995,'#f5c24f','1986 a 1995'],[1996,2005,'#f0902e','1996 a 2005'],[2006,2015,'#d4491a','2006 a 2015'],[2016,2025,'#7d1412','2016 a 2025']];
var RUA=[['calcada','Rua com calçada'],['arvore','Rua com árvore'],['bueiro','Rua com bueiro ou boca de lobo'],['pavimento','Rua pavimentada'],['luz','Rua com iluminação pública'],['onibus','Rua com ponto de ônibus'],['rampa','Calçada com rampa para cadeirante'],['livre','Calçada sem obstáculo']];
var VIA=[['Caminhão ou ônibus','#0E8A6F'],['Só carro ou van','#e0a03a'],['Só a pé, de moto ou bicicleta','#b8391b']];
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
function pintar(){return fetch('assets/urbanizacao/idade.png').then(function(r){if(!r.ok)throw 0;return r.blob();}).then(function(b){return createImageBitmap(b,{colorSpaceConversion:'none',premultiplyAlpha:'none'});}).then(function(im){
 var c=document.createElement('canvas');c.width=im.width;c.height=im.height;var x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);
 var q=x.getImageData(0,0,c.width,c.height),d=q.data,cor=[null];
 J.anos.forEach(function(a){var f=FX.filter(function(z){return a>=z[0]&&a<=z[1];})[0]||FX[FX.length-1];cor.push([1,3,5].map(function(i){return parseInt(f[2].slice(i,i+2),16);}));});
 for(var i=0;i<d.length;i+=4){var k=cor[d[i]];if(k){d[i]=k[0];d[i+1]=k[1];d[i+2]=k[2];d[i+3]=235;}else d[i+3]=0;}
 x.putImageData(q,0,0);return c.toDataURL();});}
function mapa(){
 Promise.all([window.L&&L.map?0:Promise.all([carregar('https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css'),carregar('https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js')]),pintar()]).then(function(r){
  MAPA=L.map('urMapa',{zoomSnap:.25,scrollWheelZoom:false});
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:17,className:'tp-osm',attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(MAPA);
  camada=L.imageOverlay(r[1],J.bounds,{className:'tp-cv',interactive:false,alt:'Área urbanizada por período'}).addTo(MAPA);
  J.distritos.forEach(function(d){L.polygon(d.geo.map(function(a){return a.map(function(p){return [p[1],p[0]];});}),{color:'#1c1b19',weight:1.1,opacity:.6,fillOpacity:0}).addTo(MAPA).bindTooltip(esc(d.nome),{sticky:true}).on('click',function(){escolher(slug(d.nome));});});
  focar();
 }).catch(function(){$('urMapa').innerHTML='<p class="sub" style="padding:16px">Não foi possível carregar o mapa agora. Os números ao lado continuam valendo.</p>';});}
function focar(){if(!MAPA)return;MAPA.invalidateSize();var d=acha(lugar);
 if(!d){MAPA.fitBounds([[-20.425,-43.745],[-20.27,-43.45]],{animate:false});return;}
 var v=d.vista,y=v[2]/110.7,x=v[2]/104.4;MAPA.fitBounds([[v[0]-y,v[1]-x],[v[0]+y,v[1]+x]],{animate:false});}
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

function escolher(s){lugar=s;['urSel1','urSel2'].forEach(function(i){$(i).value=s;});texto();focar();rua();}
function init(){fetch('dados/urbanizacao.json',{cache:'no-cache'}).then(function(r){if(!r.ok)throw 0;return r.json();}).then(function(j){J=j;
  var op='<option value="">Município inteiro</option>'+J.distritos.map(function(d){return '<option value="'+slug(d.nome)+'">'+esc(d.nome)+'</option>';}).join('');
  ['urSel1','urSel2'].forEach(function(i){$(i).innerHTML=op;$(i).addEventListener('change',function(e){escolher(e.target.value);});});
  var S=FX.map(function(f){return f;});
  $('urLeg').innerHTML=S.map(function(f){return '<span><i style="background:'+f[2]+'"></i>'+f[3]+'</span>';}).join('');
  tabelas();moradias();escolher('');mapa();
 }).catch(function(){['urTxt','urMorG','urRuaG'].forEach(function(i){$(i).innerHTML='<p class="sub">Não foi possível carregar os dados agora. Tente recarregar a página.</p>';});});}
function check(){var v=$('v-urbanizacao');if(!v||!v.classList.contains('on'))return;if(!feito){feito=1;init();}else if(MAPA)setTimeout(function(){MAPA.invalidateSize();},30);}
var v=$('v-urbanizacao');if(v){new MutationObserver(check).observe(v,{attributes:true,attributeFilter:['class']});check();}
})();
