/* Máquina do tempo (Mapa > Máquina do tempo): cobertura da terra ano a ano, de 1985 ao ano mais recente do MapBiomas, no município
   inteiro ou em volta de um lugar. Dados: assets/tempo/, gerados por scripts/gerar_maquina_tempo.py. Tudo é calculado no navegador.
   Link direto: #tempo?c=lat,lon&r=km&a=ano&n=nome */
(function(){
var P='assets/tempo/',IX=null,MAPA=null,feito=0,anoI=0,LUG=null,RAIO=2,Q=null,cv=null,cx=null,camada=null,circ=null,pino=null,relogio=null,modo='tudo',seq=0,DIS=null,BAI=null,cacheT={},linkFeito='';
var FLO=1,CAM=2,SIL=3,PAS=4,AGR=5,URB=6,MIN=7,AGU=8,OUT=9;
var ORD=[FLO,CAM,PAS,AGR,SIL,URB,MIN,OUT,AGU];
var GR=[{k:'veg',c:[FLO,CAM],n:'a vegetação nativa'},{k:'urb',c:[URB],n:'a área urbanizada'},{k:'min',c:[MIN],n:'a área minerada'},{k:'sil',c:[SIL],n:'a silvicultura'},{k:'agr',c:[PAS,AGR],n:'a área de pastagem e agricultura'}];
function $(i){return document.getElementById(i);}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function nf(v,d){return Number(v).toLocaleString('pt-BR',{minimumFractionDigits:0,maximumFractionDigits:d||0});}
// o mapa tem células de 30 m: áreas arredondadas, para não prometer precisão que não existe
function ha(v){return nf(v>=1000?(LUG?Math.round(v/10)*10:Math.round(v/100)*100):v>=100?Math.round(v/10)*10:Math.round(v));}
function rgb(h){return [parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];}
function carregar(u){return new Promise(function(ok,no){var s=document.createElement(/css$/.test(u)?'link':'script');if(s.tagName==='LINK'){s.rel='stylesheet';s.href=u;}else s.src=u;s.onload=ok;s.onerror=no;document.head.appendChild(s);});}
function pix(u){return fetch(P+u).then(function(r){if(!r.ok)throw new Error(u);return r.blob();}).then(function(b){return createImageBitmap(b,{colorSpaceConversion:'none',premultiplyAlpha:'none'});}).then(function(im){
 var c=document.createElement('canvas');c.width=im.width;c.height=im.height;var x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);var d=x.getImageData(0,0,c.width,c.height).data,o=new Uint8Array(c.width*c.height);
 for(var i=0;i<o.length;i++)o[i]=Math.round(d[4*i]/25);c.width=c.height=0;return {d:o,w:im.width};});}
function bloco(j,i){var k=j+'_'+i;return cacheT[k]||(cacheT[k]=pix('t_'+k+'.png').catch(function(e){delete cacheT[k];throw e;}));}

/* ---------- dados do lugar: grade [ano][célula] ---------- */
function grLon(){return (IX.bounds[1][1]-IX.bounds[0][1])/IX.w;}
function grLat(){return (IX.bounds[1][0]-IX.bounds[0][0])/IX.h;}
function municipio(){return pix('mun.png').then(function(p){var m=IX.mun,n=IX.anos.length,g=[];
 for(var k=0;k<n;k++){var a=new Uint8Array(m.w*m.h),ox=Math.floor(k/m.linhas)*m.w,oy=(k%m.linhas)*m.h,ant=g[k-1];
  for(var y=0;y<m.h;y++)for(var x=0;x<m.w;x++){var v=p.d[(oy+y)*p.w+ox+x],t=y*m.w+x;a[t]=k?(v?v-1:ant[t]):v;}g.push(a);}
 return {w:m.w,h:m.h,g:g,b:m.bounds,soma:IX.soma.map(function(s){return [0].concat(s);})};});}
function entorno(la,lo,km){var dx=grLon(),dy=grLat(),B=IX.bounds,mLat=110700,mLon=111320*Math.cos(la*Math.PI/180),cx0=(lo-B[0][1])/dx,cy0=(B[1][0]-la)/dy,rx=km*1000/(dx*mLon),ry=km*1000/(dy*mLat);
 var x0=Math.max(0,Math.floor(cx0-rx)),x1=Math.min(IX.w-1,Math.ceil(cx0+rx)),y0=Math.max(0,Math.floor(cy0-ry)),y1=Math.min(IX.h-1,Math.ceil(cy0+ry)),w=x1-x0+1,h=y1-y0+1,L=IX.lado,n=IX.anos.length,ped=[];
 for(var j=Math.floor(y0/L);j<=Math.floor(y1/L);j++)for(var i=Math.floor(x0/L);i<=Math.floor(x1/L);i++)ped.push([j,i]);
 return Promise.all(ped.map(function(p){return bloco(p[0],p[1]);})).then(function(T){var g=[],soma=[],cel=dx*mLon*dy*mLat/1e4,k,y,x;
  for(k=0;k<n;k++){g.push(new Uint8Array(w*h));soma.push([0,0,0,0,0,0,0,0,0,0]);}
  T.forEach(function(t,q){var by=ped[q][0]*L,bx=ped[q][1]*L;
   for(y=Math.max(y0,by);y<=Math.min(y1,by+L-1);y++)for(x=Math.max(x0,bx);x<=Math.min(x1,bx+L-1);x++){
    var ex=(x+.5-cx0)/rx,ey=(y+.5-cy0)/ry;if(ex*ex+ey*ey>1)continue;var c=0,o=(y-y0)*w+x-x0;
    for(k=0;k<n;k++){var v=t.d[(k*L+y-by)*L+x-bx];if(!k)c=v;else if(v)c=v-1;g[k][o]=c;soma[k][c]+=cel;}}});
  return {w:w,h:h,g:g,soma:soma,b:[[B[1][0]-(y1+1)*dy,B[0][1]+x0*dx],[B[1][0]-y0*dy,B[0][1]+(x1+1)*dx]]};});}

/* ---------- desenho ---------- */
var COR=null;
function quadro(G,k,x,so){var im=x.createImageData(G.w,G.h),d=im.data,a=G.g[k],z=G.g[0];
 for(var i=0;i<a.length;i++){var v=a[i];if(!v)continue;var c=COR[v];d[4*i]=c[0];d[4*i+1]=c[1];d[4*i+2]=c[2];d[4*i+3]=so&&v===z[i]?0:255;}
 x.putImageData(im,0,0);}
function soma(k,cl){return cl.reduce(function(a,c){return a+Q.soma[k][c];},0);}
function total(k){return Q.soma[k].reduce(function(a,b,i){return i?a+b:0;},0)||1;}
function em(){return LUG?'num raio de '+nf(RAIO)+' km':'no município';}
function frases(){var k=anoI,A=IX.anos,T=total(0),R=[];
 GR.forEach(function(g){var i0=0,i1=k,nota='';
  // mineração: compara 1986 a 2022, o período em que a série é firme (ver tema Mineração)
  if(g.k==='min'){i0=1;if(A[k]>2022)i1=A.indexOf(2022);if(i1<=i0)return;}
  var a=soma(i0,g.c),b=soma(i1,g.c),d=b-a;if(Math.abs(d)<Math.max(5,T*.004)||ha(a)===ha(b))return;R.push({g:g,a:a,b:b,d:d,y0:A[i0],y1:A[i1],p:g.k==='agr'?Math.abs(d)*.6:Math.abs(d)});});
 R.sort(function(x,y){return y.p-x.p;});return R;}
function uma(r){var pr=r.a>=20?Math.round(Math.abs(r.d)/r.a*100):0,x=r.b/Math.max(r.a,.1),m=r.a>=20&&x>=2?', '+nf(x,1)+' vezes a área inicial':pr>=1?', cerca de '+pr+'% '+(r.d>0?'a mais':'a menos'):'';
 return r.g.n+' '+(r.d>0?'cresceu':'diminuiu')+' de <b>'+(r.a<1?'quase zero':ha(r.a))+'</b> para <b>'+ha(r.b)+' hectares</b>'+m;}
function cap(s){return s.charAt(0).toUpperCase()+s.slice(1);}
function texto(){var A=IX.anos,k=anoI;if(!k){$('tpFrase').innerHTML='Em 1985, primeiro ano dos mapas, '+(soma(0,[FLO,CAM])/total(0)>=.005?'<b>'+Math.round(soma(0,[FLO,CAM])/total(0)*100)+'%</b> da área '+em()+' tinha vegetação nativa':'a área '+em()+' não tinha vegetação nativa')+'. Avance o tempo.';$('tpFrase2').innerHTML='';return;}
 var R=frases();if(!R.length){$('tpFrase').innerHTML='De 1985 a '+A[k]+', '+(LUG?'este entorno':'o município')+' mudou pouco, pelo que o satélite enxerga em células de 30 metros.';$('tpFrase2').innerHTML='';return;}
 $('tpFrase').innerHTML='De '+R[0].y0+' a '+R[0].y1+', '+em()+', '+uma(R[0])+'.';
 $('tpFrase2').innerHTML=R.slice(1,3).map(function(r){return '<li>'+(r.y0!==1985||r.y1!==A[k]?'De '+r.y0+' a '+r.y1+', '+uma(r):cap(uma(r)))+'.</li>';}).join('');}
function barras(){var k=anoI,b=function(i){var T=total(i);return '<div class="bs-bar"><span>'+IX.anos[i]+'</span><div class="bs-stk">'+ORD.map(function(c){var v=Q.soma[i][c]/T*100;return v>.3?'<i style="width:'+v+'%;background:'+IX.classes[c-1].cor+'" title="'+esc(IX.classes[c-1].nome)+': '+nf(v,1)+'%"></i>':'';}).join('')+'</div></div>';};
 $('tpBar').innerHTML=b(0)+b(k);}
function legenda(){var n=IX.anos.length-1,T=total(0);$('tpLeg').innerHTML=ORD.filter(function(c){return Q.soma.some(function(s){return s[c]/T>.002;});}).map(function(c){return '<span style="--c:'+IX.classes[c-1].cor+'">'+esc(IX.classes[c-1].nome)+'</span>';}).join('');}
/* gráfico de áreas empilhadas; clicar ou arrastar muda o ano */
var GW=640,GH=230,GL=38,GB=22;
function gx(i){return GL+i*(GW-GL-8)/(IX.anos.length-1);}
function grafico(){var n=IX.anos.length,ac=[],h=GH-GB-8,s='';for(var i=0;i<n;i++)ac.push(0);
 ORD.forEach(function(c){var ci=[],ba=[];for(var i=0;i<n;i++){var y0=ac[i],y1=y0+Q.soma[i][c]/total(i);ac[i]=y1;ba.push(gx(i).toFixed(1)+','+(8+h*(1-y0)).toFixed(1));ci.push(gx(i).toFixed(1)+','+(8+h*(1-y1)).toFixed(1));}
  s+='<path d="M'+ci.join('L')+'L'+ba.reverse().join('L')+'Z" fill="'+IX.classes[c-1].cor+'"/>';});
 s+=[0,50,100].map(function(p){return '<text x="'+(GL-6)+'" y="'+(12+h*(1-p/100))+'" text-anchor="end">'+p+'%</text>';}).join('')+[1985,1995,2005,2015,2025].map(function(a){var i=IX.anos.indexOf(a);return i<0?'':'<text x="'+gx(i)+'" y="'+(GH-5)+'" text-anchor="'+(i?i===n-1?'end':'middle':'start')+'">'+a+'</text>';}).join('');
 $('tpGraf').innerHTML=s+'<line id="tpLin" y1="4" y2="'+(GH-GB)+'"/>';}
function agora(k,fala){anoI=Math.max(0,Math.min(IX.anos.length-1,k));if(!Q)return;quadro(Q,anoI,cx,modo==='mud');$('tpAno').textContent=IX.anos[anoI];
 var r=$('tpR');r.value=anoI;r.setAttribute('aria-valuetext',IX.anos[anoI]);r.style.setProperty('--p',anoI/(IX.anos.length-1)*100+'%');
 var l=$('tpLin');if(l){l.setAttribute('x1',gx(anoI));l.setAttribute('x2',gx(anoI));}barras();texto();if(fala!==0)link();}
function parar(){if(relogio){clearInterval(relogio);relogio=null;}var b=$('tpPlay');b.innerHTML='<span aria-hidden="true">▶</span> Viajar no tempo';b.setAttribute('aria-pressed','false');$('tpFrase').setAttribute('aria-live','polite');if(Q)link();}
function tocar(){if(relogio){parar();return;}if(!Q)return;if(anoI>=IX.anos.length-1)agora(0,0);var b=$('tpPlay');b.innerHTML='<span aria-hidden="true">❚❚</span> Pausar';b.setAttribute('aria-pressed','true');$('tpFrase').setAttribute('aria-live','off');
 relogio=setInterval(function(){if(anoI>=IX.anos.length-1||!$('v-tempo').classList.contains('on')){parar();return;}agora(anoI+1,0);},matchMedia('(prefers-reduced-motion:reduce)').matches?1200:380);}

/* ---------- lugar ---------- */
function dentro(la,lo,R){var c=false;R.forEach(function(r){for(var i=0,j=r.length-1;i<r.length;j=i++)if((r[i][1]>la)!==(r[j][1]>la)&&lo<(r[j][0]-r[i][0])*(la-r[i][1])/(r[j][1]-r[i][1])+r[i][0])c=!c;});return c;}
function distrito(){var d=LUG&&DIS&&DIS.distritos.filter(function(x){return dentro(LUG.la,LUG.lo,x.geo);})[0],e=$('tpPop');
 var o=LUG?d&&{n:d.sede?'Na Sede':'No distrito de '+d.nome,p:d.pop,l:'#distritos?d='+(d.sede?'sede':COMPARTILHAR.slug(d.nome))}:DIS&&{n:'No município',p:DIS.municipio.pop,l:'#populacao'};
 if(!o){e.innerHTML='';return;}var a0=LUG?'2010':'1991'; // distritos criados depois de 1991 tiraram moradores dos vizinhos: entre distritos, só 2010 e 2022 são comparáveis
 e.innerHTML=esc(o.n)+', a população passou de <b>'+nf(o.p[a0])+'</b> moradores em '+a0+' para <b>'+nf(o.p['2022'])+'</b> em 2022 (Censos do IBGE). <a class="linkbtn lk" href="'+o.l+'">'+(LUG?'Ver a ficha do distrito':'Ver o tema População')+' →</a>';}
function ir(l,raio,ano){var s=++seq,rep=!!relogio;if(rep)parar();LUG=l;if(raio)RAIO=raio;$('tpEst').textContent='Buscando os mapas de cada ano…';$('tpRaio').hidden=!l;$('tpMun').hidden=!l;
 [].forEach.call($('tpRaio').querySelectorAll('button'),function(b){b.setAttribute('aria-pressed',+b.dataset.r===RAIO);});if(!l)$('tpSel').value='';
 return (l?entorno(l.la,l.lo,RAIO):municipio()).then(function(q){if(s!==seq)return;Q=q;$('tpEst').textContent='';$('tpNome').textContent=l?l.n:'Município de Ouro Preto';
  cv.width=q.w;cv.height=q.h;if(camada)camada.remove();camada=L.svgOverlay(cv,q.b,{opacity:+$('tpOp').value/100,interactive:false,className:'tp-cv'}).addTo(MAPA);
  if(circ){circ.remove();pino.remove();circ=pino=null;}
  if(l){circ=L.circle([l.la,l.lo],{radius:RAIO*1000,color:'#1c1b19',weight:2.5,fill:false,interactive:false}).addTo(MAPA);pino=L.circleMarker([l.la,l.lo],{radius:6,color:'#fff',weight:2.5,fillColor:'#1c1b19',fillOpacity:1,interactive:false}).addTo(MAPA);}
  MAPA.fitBounds(q.b,{padding:[8,8],animate:false});grafico();legenda();agora(ano==null?anoI:ano);distrito();
 }).catch(function(){if(s===seq)$('tpEst').textContent='Não foi possível carregar os mapas agora. Tente de novo em instantes.';});}
function noMun(la,lo){return dentro(la,lo,IX.limite);}
function escolher(la,lo,n){if(!noMun(la,lo)){$('tpEst').textContent='Este ponto fica fora do município de Ouro Preto. Escolha outro lugar.';return;}$('tpRes').innerHTML='';ir({la:+la.toFixed(5),lo:+lo.toFixed(5),n:n||'Lugar escolhido no mapa'});}
function sem(t){return t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();}
function buscar(q){var R=$('tpRes');q=q.trim();if(!q)return;R.innerHTML='<p class="sub">Buscando…</p>';
 PSBusca.dados().then(function(d){var o=PSBusca.cadastro(d,q);if(o.length)return o.map(function(x){return sem(x.t)===sem(q)?{la:x.la,lo:x.lo,s:x.s,t:cap(q)}:x;}); // o cadastro do IBGE não tem acentos
  return fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&countrycodes=br&accept-language=pt-BR&viewbox=-43.94,-20.16,-43.40,-20.64&bounded=1&q='+encodeURIComponent(q)).then(function(r){return r.json();}).then(function(j){return j.filter(function(x){return noMun(+x.lat,+x.lon);}).map(function(x){var a=x.display_name.split(',');return {la:+x.lat,lo:+x.lon,t:a[0],s:a.slice(1,3).join(',')};});});
 }).then(function(o){if(!o.length){R.innerHTML='<p class="sub">Nada encontrado no município. Tente só o nome da rua ou do bairro, ou toque no mapa.</p>';return;}
  if(o.length===1){escolher(o[0].la,o[0].lo,o[0].t);return;}
  R.innerHTML=o.map(function(x,i){return '<button type="button" data-i="'+i+'"><b>'+esc(x.t)+'</b> <span>'+esc(x.s||'')+'</span></button>';}).join('');R.onclick=function(e){var b=e.target.closest('button');if(b){var x=o[+b.dataset.i];escolher(x.la,x.lo,x.t);}};
 }).catch(function(){R.innerHTML='<p class="sub">A busca não respondeu. Tente de novo ou toque no mapa.</p>';});}

/* ---------- link e compartilhamento ---------- */
function hash(){var a='a='+IX.anos[anoI];return '#tempo?'+(LUG?'c='+LUG.la+','+LUG.lo+'&r='+RAIO+'&'+a+'&n='+encodeURIComponent(LUG.n):a);}
function link(){if(!$('v-tempo').classList.contains('on'))return;linkFeito=hash();try{history.replaceState(null,'',linkFeito);}catch(e){}}
function pedido(){var h=location.hash,i=h.indexOf('?');if(i<0||h.slice(1,i)!=='tempo'||h===linkFeito)return null;var o={};h.slice(i+1).split('&').forEach(function(p){var q=p.split('=');try{o[q[0]]=decodeURIComponent(q[1]||'');}catch(e){}});
 var c=(o.c||'').split(',').map(Number),r=+o.r,a=IX.anos.indexOf(+o.a);return {l:c.length===2&&isFinite(c[0])&&isFinite(c[1])&&noMun(c[0],c[1])?{la:c[0],lo:c[1],n:(o.n||'Lugar escolhido no mapa').slice(0,80)}:null,r:[1,2,4].indexOf(r)>=0?r:2,a:a<0?null:a};}
function compartilhar(){parar();if(!anoI)agora(IX.anos.length-1);var k=anoI,G=Q,F=frases(),A=IX.anos,nome=LUG?LUG.n:'Ouro Preto',V=function(i){return Math.round(soma(i,[FLO,CAM])/total(i)*100)+'%';};
 var fatos=[[V(k),'de vegetação nativa em '+A[k]+'. Em 1985, '+V(0)]].concat(F.filter(function(r){return r.g.k!=='veg';}).slice(0,3).map(function(r){return [(r.d>0?'+':'−')+ha(Math.abs(r.d))+' ha',({urb:'de área urbanizada',min:'de área minerada',sil:'de silvicultura',agr:'de pastagem e agricultura'})[r.g.k]+', de '+r.y0+' a '+r.y1];}));
 COMPARTILHAR.abrir({nome:nome+', 1985 a '+A[k],url:'https://promosatop.ufop.br/'+hash(),aviso:LUG?'Quem receber o link verá o ponto escolhido no mapa.':'',msg:'*'+nome+': o que mudou de 1985 a '+A[k]+'*\n\nVeja a cidade, a mata e a mineração mudarem ano a ano no mapa.',
  imagem:function(){return {tipo:'Máquina do tempo',nome:nome,sub:LUG?'Num raio de '+nf(RAIO)+' km, de 1985 a '+A[k]:'O município, de 1985 a '+A[k],fatos:fatos,fonte:'MapBiomas, mapas anuais de 30 m, via IDE-Sisema. Cálculos do PromoSAT-OP',
   desenho:function(c,x,y,w,h){var vao=28,l=LUG?(w-vao)/2:w/2-vao/2,pr=G.h*grLat()/(G.w*grLon()*Math.cos(-20.4*Math.PI/180)),lw=Math.min(l,(h-50)/pr),lh=lw*pr,ty=y+(h-lh-46)/2;
    [0,k].forEach(function(i,j){var t=document.createElement('canvas');t.width=G.w;t.height=G.h;quadro(G,i,t.getContext('2d'),false);var px=x+(w-2*lw-vao)/2+j*(lw+vao);c.save();if(LUG){c.beginPath();c.ellipse(px+lw/2,ty+lh/2,lw/2,lh/2,0,0,7);c.clip();}c.imageSmoothingEnabled=!LUG;c.drawImage(t,px,ty,lw,lh);c.restore();
     c.font='700 40px "Inter Ficha",Inter,system-ui,sans-serif';c.fillStyle=j?'#f0935f':'#fff';c.textAlign='center';c.fillText(A[i],px+lw/2,ty+lh+46);c.textAlign='left';});}};}});}

/* ---------- começo ---------- */
function opcoes(){var s=$('tpSel'),o=function(t,b){return '<option value="'+t+'|'+b.centro.join(',')+'">'+esc(b.sede?'Sede de Ouro Preto':b.nome)+'</option>';};
 s.insertAdjacentHTML('beforeend','<optgroup label="Sede e distritos">'+DIS.distritos.map(function(b){return o('d',{nome:b.nome,sede:b.sede,centro:IX.vilas[b.nome]||b.centro});}).join('')+'</optgroup><optgroup label="Bairros da Sede">'+BAI.bairros.map(function(b){return o('b',b);}).join('')+'</optgroup>');
 s.addEventListener('change',function(){if(!s.value){ir(null);return;}var c=s.value.split('|')[1].split(',').map(Number);RAIO=s.value[0]==='b'?1:2;escolher(c[0],c[1],s.selectedOptions[0].textContent);});}
function init(){
 var js=function(u){return fetch(u).then(function(r){if(!r.ok)throw 0;return r.json();});};
 var lf=window.L&&L.map?Promise.resolve():Promise.all([carregar('https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css'),carregar('https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js')]);
 Promise.all([js(P+'indice.json?v=1'),js('dados/distritos.json'),js('dados/bairros_sede.json'),lf]).then(function(r){IX=r[0];DIS=r[1];BAI=r[2];COR=[[0,0,0]].concat(IX.classes.map(function(c){return rgb(c.cor);}));
  anoI=IX.anos.length-1;$('tpR').max=anoI;opcoes();
  cv=document.createElementNS('http://www.w3.org/1999/xhtml','canvas');cx=cv.getContext('2d');
  MAPA=L.map('tpMapa',{zoomSnap:.25,scrollWheelZoom:false,attributionControl:true});
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,className:'tp-osm',attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(MAPA);
  L.polyline(IX.limite.map(function(r){return r.map(function(p){return [p[1],p[0]];});}),{color:'#1c1b19',weight:1.6,interactive:false}).addTo(MAPA);
  MAPA.setView([-20.39,-43.6],10);MAPA.on('click',function(e){escolher(e.latlng.lat,e.latlng.lng);});
  var p=pedido();ir(p&&p.l,p&&p.r,p&&p.a!=null?p.a:0).then(function(){if(!p&&!matchMedia('(prefers-reduced-motion:reduce)').matches)tocar();});
 }).catch(function(){feito=0;$('tpEst').textContent='Não foi possível carregar a Máquina do tempo agora. Recarregue a página.';});
 $('tpPlay').onclick=tocar;$('tpR').addEventListener('input',function(e){if(relogio)parar();if(IX)agora(+e.target.value);});
 $('tpF').addEventListener('submit',function(e){e.preventDefault();if(IX)buscar($('tpQ').value);});
 $('tpMun').onclick=function(){ir(null);};
 $('tpRaio').addEventListener('click',function(e){var b=e.target.closest('button');if(b&&LUG)ir(LUG,+b.dataset.r);});
 $('tpModo').addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;modo=b.dataset.m;[].forEach.call(this.children,function(x){x.setAttribute('aria-pressed',x===b);});if(Q){if(modo==='mud'&&!anoI)agora(IX.anos.length-1);else agora(anoI);}});
 $('tpOp').addEventListener('input',function(){if(camada)camada.setOpacity(this.value/100);});
 $('tpComp').onclick=function(){if(Q)compartilhar();};
 $('tpGps').onclick=function(){var b=this,o=b.textContent;if(!navigator.geolocation||!IX)return;b.textContent='Localizando…';navigator.geolocation.getCurrentPosition(function(p){b.textContent=o;escolher(p.coords.latitude,p.coords.longitude,'Onde estou');},function(){b.textContent=o;$('tpEst').textContent='Não foi possível obter sua localização. Permita o acesso no navegador ou busque o endereço.';},{enableHighAccuracy:true,timeout:15000});};
 var g=$('tpGraf'),pega=function(e){if(!Q)return;var r=g.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*GW;if(relogio)parar();agora(Math.round((x-GL)/(GW-GL-8)*(IX.anos.length-1)));};
 g.addEventListener('pointerdown',function(e){pega(e);try{g.setPointerCapture(e.pointerId);}catch(x){}});g.addEventListener('pointermove',function(e){if(e.buttons)pega(e);});
}
function check(){var s=$('v-tempo');if(!s)return;if(!s.classList.contains('on')){if(relogio)parar();return;}if(!feito){feito=1;init();return;}if(!MAPA||!IX)return;MAPA.invalidateSize();var p=pedido();if(p)ir(p.l,p.r,p.a);else link();}
window.addEventListener('hashchange',function(){setTimeout(check,60);});
var v=$('v-tempo');if(v)new MutationObserver(check).observe(v,{attributes:true,attributeFilter:['class']});
check(); // a página pode já estar aberta quando este arquivo chega (link direto)
})();
