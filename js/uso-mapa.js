/* Camadas calculadas no navegador para o mapa (2D e 3D), com os mesmos dados da Máquina do tempo e do tema Urbanização:
   - uso e cobertura da terra do MapBiomas, ano a ano, com classes que ligam e desligam (assets/tempo/, 30 m);
   - idade da área urbanizada e crescimento depois de 2011 (assets/urbanizacao/).
   Cada camada é um canvas: o Leaflet mostra no 2D e js/camadas3d.js aplica sobre o relevo. De longe vale o resumo do município
   (mun.png, 145 KB); os blocos de 30 m só são baixados onde a pessoa se aproxima.
   Usado por js/webgis.js por meio de window.PSUso. */
(function(){
var P='assets/tempo/',U='assets/urbanizacao/',IX=null,pIX=null,B={},MASC=null,cv=null,cx=null,camada=null,ano=2025,liga=[],LUT=null,relogio=null,MAPA=null,ouve=function(){};
for(var c0=1;c0<=9;c0++)liga[c0]=true;
function pix(u){return fetch(u).then(function(r){if(!r.ok)throw new Error(u);return r.blob();}).then(function(b){return createImageBitmap(b,{colorSpaceConversion:'none',premultiplyAlpha:'none'});}).then(function(im){
 var c=document.createElement('canvas'),w=im.width,h=im.height;c.width=w;c.height=h;var x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);im.close();var d=x.getImageData(0,0,w,h).data,o=new Uint8Array(w*h);
 for(var i=0;i<o.length;i++)o[i]=d[4*i];c.width=c.height=0;return {d:o,w:w,h:h};});}
function rgba(h,a){return ((a<<24)|(parseInt(h.slice(5,7),16)<<16)|(parseInt(h.slice(3,5),16)<<8)|parseInt(h.slice(1,3),16))>>>0;}
function tabela(){LUT=new Uint32Array(11);IX.classes.forEach(function(c,i){LUT[i+1]=liga[i+1]?rgba(c.cor,255):0;});}

/* ---------- blocos: estado de 1985 e a lista das mudanças de cada ano ---------- */
// ler(k,n) devolve o valor do ano k na célula n: em 1985, a classe; depois, 0 = sem mudança ou classe + 1
function compacta(lado,ler){var n=lado*lado,A=IX.anos.length,b=new Uint8Array(n),t=0,k,i,v;
 for(i=0;i<n;i++)b[i]=ler(0,i);for(k=1;k<A;k++)for(i=0;i<n;i++)if(ler(k,i))t++;
 var pos=new Uint16Array(t),cl=new Uint8Array(t),ini=new Uint32Array(A+1),q=0;
 for(k=1;k<A;k++){ini[k]=q;for(i=0;i<n;i++){v=ler(k,i);if(v){pos[q]=i;cl[q++]=v-1;}}}ini[A]=q;
 return {lado:lado,b:b,pos:pos,cl:cl,ini:ini,st:null,k:-1};}
function estado(o,k){if(!o.st||o.k>k){o.st=o.b.slice();o.k=0;}for(var q=o.ini[o.k+1]||0,f=o.ini[k+1];o.k<k&&q<f;q++)o.st[o.pos[q]]=o.cl[q];o.k=k;return o.st;}
function indice(){return pIX||(pIX=Promise.all([fetch(P+'indice.json').then(function(r){if(!r.ok)throw new Error('indice');return r.json();}),pix(P+'mun.png')]).then(function(v){
  IX=v[0];var p=v[1],m=IX.mun,q=IX.lado/4,nj=Math.ceil(IX.h/IX.lado),ni=Math.ceil(IX.w/IX.lado);
  for(var j=0;j<nj;j++)for(var i=0;i<ni;i++)B[j+'_'+i]={j:j,i:i,longe:compacta(q,function(j,i){return function(k,n){var y=j*q+(n/q|0),x=i*q+n%q;if(y>=m.h||x>=m.w)return 0;
   return Math.round(p.d[((k%m.linhas)*m.h+y)*p.w+Math.floor(k/m.linhas)*m.w+x]/25);};}(j,i)),perto:null,ped:null};
  tabela();mascara();return IX;}).catch(function(e){pIX=null;throw e;}));}
// só dentro do limite municipal, onde as áreas são somadas
function recorte(x,w,h,b){var fx=w/(b[1][1]-b[0][1]),fy=h/(b[1][0]-b[0][0]);x.beginPath();IX.limite.forEach(function(r){r.forEach(function(p,i){var X=(p[0]-b[0][1])*fx,Y=(b[1][0]-p[1])*fy;i?x.lineTo(X,Y):x.moveTo(X,Y);});x.closePath();});}
function mascara(){var c=document.createElement('canvas');c.width=IX.w;c.height=IX.h;var x=c.getContext('2d',{willReadFrequently:true});recorte(x,IX.w,IX.h,IX.bounds);x.fill('evenodd');var d=x.getImageData(0,0,IX.w,IX.h).data;MASC=new Uint8Array(IX.w*IX.h);for(var i=0;i<MASC.length;i++)MASC[i]=d[4*i+3]>127?1:0;c.width=c.height=0;}
function pintaBloco(o){var L=IX.lado,s=estado(o.perto||o.longe,ano-IX.anos[0]),z=o.perto?1:4,q=L/z,im=cx.createImageData(L,L),d=new Uint32Array(im.data.buffer),ox=o.i*L,oy=o.j*L;
 for(var y=0;y<L;y++){if(oy+y>=IX.h)break;var a=(y/z|0)*q,m=(oy+y)*IX.w+ox;for(var x=0;x<L&&ox+x<IX.w;x++)if(MASC[m+x])d[y*L+x]=LUT[s[a+(x/z|0)]];}
 cx.putImageData(im,ox,oy);}
function pinta(){if(!cx||!IX)return;for(var k in B)pintaBloco(B[k]);mudou();}
function mudou(){if(camada)camada.ver=(camada.ver||0)+1;document.dispatchEvent(new Event('pscamadas'));}
function baixa(o){return o.ped||(o.ped=pix(P+'t_'+o.j+'_'+o.i+'.png').then(function(p){var w=IX.lado,n=w*w;o.perto=compacta(w,function(k,i){return Math.round(p.d[k*n+i]/25);});if(cx)pintaBloco(o);}).catch(function(e){o.ped=null;throw e;}));}
// blocos de 30 m dentro de uma caixa (sul, oeste, norte, leste)
function detalha(s,w,n,e){if(!IX||!camada)return;var b=IX.bounds,L=IX.lado,fx=IX.w/(b[1][1]-b[0][1]),fy=IX.h/(b[1][0]-b[0][0]),q=[];
 for(var j=Math.max(0,Math.floor((b[1][0]-n)*fy/L));j<=Math.floor((b[1][0]-s)*fy/L);j++)for(var i=Math.max(0,Math.floor((w-b[0][1])*fx/L));i<=Math.floor((e-b[0][1])*fx/L);i++){var o=B[j+'_'+i];if(o&&!o.ped)q.push(baixa(o));}
 if(q.length)Promise.all(q.map(function(p){return p.catch(function(){});})).then(mudou);}
function vista(){if(!MAPA||!camada||!MAPA.hasLayer(camada)||!MAPA.getSize().x||MAPA.getZoom()<12.5)return;var b=MAPA.getBounds();detalha(b.getSouth(),b.getWest(),b.getNorth(),b.getEast());}

function tela(bounds,w,h,o){var c=document.createElement('canvas');c.width=w;c.height=h;c.className='ps-uso';return {c:c,l:window.L.svgOverlay(c,bounds,Object.assign({interactive:false},o))};}
function terra(mapa,op){MAPA=mapa;var g=window.L.layerGroup();g.ver=0;camada=g;
 if(!mapa._psUso){mapa._psUso=1;mapa.on('moveend',vista);}
 indice().then(function(){if(camada!==g)return;var t=tela(IX.bounds,IX.w,IX.h,{opacity:op,attribution:'MapBiomas'});cv=t.c;cx=cv.getContext('2d');g.addLayer(t.l);pinta();barra(true);ouve();vista();}).catch(function(){ouve('erro');});
 g.on('remove',function(){if(camada!==g)return;para();camada=null;cx=null;if(cv)cv.width=cv.height=0;cv=null;barra(false);});return g;}

/* ---------- ano e classes ---------- */
function vaiPara(a){a=Math.max(1985,Math.min(2025,Math.round(a)));if(a===ano)return;ano=a;if(IX)pinta();ouve('ano');marca();}
function para(){if(relogio){clearTimeout(relogio);relogio=null;marca();}}
function toca(){if(relogio){para();return;}if(ano>=2025)vaiPara(1985);var passo=function(){if(!camada){relogio=null;return;}if(ano>=2025){relogio=null;marca();return;}vaiPara(ano+1);relogio=setTimeout(passo,700);};relogio=setTimeout(passo,700);marca();}
function km(c){var v=IX.soma[ano-IX.anos[0]][c-1]/100;return v.toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1})+' km²';}
function defineClasses(t){var q=t==null||t===''?null:String(t);for(var c=1;c<=9;c++)liga[c]=!q||q.indexOf(c)>=0;if(IX){tabela();if(cx)pinta();}}
function quais(){var r='';for(var c=1;c<=9;c++)if(liga[c])r+=c;return r.length===9?'':r||'0';}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
// lista com caixas (painel) ou só as classes ligadas (legenda do mapa)
function lista(caixas){if(!IX)return '<p class="sub">Carregando…</p>';var h='<p class="us-t">Área no município em <b data-uano>'+ano+'</b></p><ul class="us-l">'+IX.classes.map(function(c,i){var k=i+1;if(!caixas&&!liga[k])return '';
  var in_='<i style="background:'+c.cor+'"></i><span>'+esc(c.nome)+'</span><em data-ukm="'+k+'">'+km(k)+'</em>';return '<li>'+(caixas?'<label><input type="checkbox" data-ucl="'+k+'"'+(liga[k]?' checked':'')+'>'+in_+'</label>':in_)+'</li>';}).join('')+'</ul>';
 return h+(caixas?'<div class="us-b"><button type="button" class="wg-lk" data-utod="1">Todas</button><button type="button" class="wg-lk" data-utod="0">Nenhuma</button></div>':'');}
function marca(){document.querySelectorAll('[data-uano]').forEach(function(e){e.textContent=ano;});if(IX)document.querySelectorAll('[data-ukm]').forEach(function(e){e.textContent=km(+e.dataset.ukm);});
 var b=document.getElementById('wgTmp');if(!b)return;b.querySelector('output').textContent=ano;var r=b.querySelector('input');r.value=ano;r.setAttribute('aria-valuetext',ano);var p=b.querySelector('button');p.setAttribute('aria-label',relogio?'Pausar':'Ver a mudança de 1985 a 2025');p.innerHTML=relogio?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z"/></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';}
/* linha do tempo sobre o mapa: a mesma barra nas duas vistas (js/mapa-cheio.js leva de uma para a outra) */
function barra(on){var b=document.getElementById('wgTmp');if(!b&&on){b=document.createElement('div');b.id='wgTmp';b.className='wg-tmp';b.setAttribute('role','group');b.setAttribute('aria-label','Linha do tempo do uso da terra');
  b.innerHTML='<button type="button"></button><output aria-live="off"></output><div><input type="range" min="1985" max="2025" step="1" aria-label="Ano do mapa de uso da terra"><p aria-hidden="true"><span>1985</span><span>1995</span><span>2005</span><span>2015</span><span>2025</span></p></div>';
  var v3=document.getElementById('v-mapa3d'),em3=v3&&v3.classList.contains('on');(em3?document.getElementById('m3View'):document.querySelector('#v-mapa .wg-mapw')).appendChild(b);
  ['pointerdown','mousedown','touchstart','wheel','dblclick','click'].forEach(function(t){b.addEventListener(t,function(e){e.stopPropagation();},{passive:true});});
  b.querySelector('button').addEventListener('click',toca);b.querySelector('input').addEventListener('input',function(e){para();vaiPara(+e.target.value);});}
 if(b)b.hidden=!on;document.body.classList.toggle('ps-tmp',!!on);if(on)marca();}
document.addEventListener('change',function(e){var k=e.target.dataset&&e.target.dataset.ucl;if(!k)return;liga[k]=e.target.checked;tabela();pinta();ouve('classe');});
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-utod]');if(!b)return;for(var c=1;c<=9;c++)liga[c]=b.dataset.utod==='1';tabela();pinta();document.querySelectorAll('[data-ucl]').forEach(function(i){i.checked=liga[+i.dataset.ucl];});ouve('classe');});

/* ---------- urbanização ---------- */
var FX=[[1985,1985,'#9c8f84','Já era em 1985'],[1986,1995,'#f5c24f','1986 a 1995'],[1996,2005,'#f0902e','1996 a 2005'],[2006,2015,'#d4491a','2006 a 2015'],[2016,2025,'#7d1412','2016 a 2025']];
var ZG=[['Adensamento (ZA1 e ZA2)','#0E8A6F',[1,2]],['Adensamento restrito (ZAR1 a ZAR3)','#d07a1f',[3,4,5]],['Proteção (ZPAM e ZPE)','#6A4C9C',[9,10]],['Outras zonas (ZDE, ZIE e ZIM)','#3fa9c9',[6,7,8]],['Fora das zonas','#b8391b',[0]]];
var DC=[['Até 15%','#f5c24f'],['De 15% a 30%','#e0701e'],['30% ou mais','#7d1412']],JA='#9c8f84';
var ZN=['fora das zonas da lei','ZA1','ZA2','ZAR1','ZAR2','ZAR3','ZDE','ZIE','ZIM','ZPAM','ZPE'];
var UB=[[-20.640051,-43.940014],[-20.15011,-43.399947]],RAS={},URB={idd:'idade.png',uzn:'desde2011.png',udc:'desde2011.png'};
function raster(id){var f=URB[id];return RAS[f]||(RAS[f]=pix(U+f).catch(function(e){delete RAS[f];throw e;}));}
function cores(id){var t=new Uint32Array(256);if(id==='idd'){for(var v=1;v<=41;v++)t[v]=rgba(FX.filter(function(z){return 1984+v>=z[0]&&1984+v<=z[1];})[0][2],255);return t;}
 t[255]=rgba(JA,255);ZG.forEach(function(g){g[2].forEach(function(z){DC.forEach(function(d,i){t[z*4+i+1]=rgba(id==='uzn'?g[1]:d[1],255);});});});return t;}
function urbana(id,op){var g=window.L.layerGroup();g.ver=0;raster(id).then(function(r){var t=tela(UB,r.w,r.h,{opacity:op,attribution:'MapBiomas; PromoSAT-OP'}),x=t.c.getContext('2d'),im=x.createImageData(r.w,r.h),d=new Uint32Array(im.data.buffer),k=cores(id);
  for(var i=0;i<d.length;i++)d[i]=k[r.d[i]];x.putImageData(im,0,0);g.addLayer(t.l);g.ver++;document.dispatchEvent(new Event('pscamadas'));}).catch(function(){ouve('erro');});return g;}
function legUrb(id){var q=id==='idd'?FX.map(function(z){return [z[3],z[2]];}):[['Já era em 2011',JA]].concat(id==='uzn'?ZG:DC);
 return q.map(function(z){return '<div><span class="wg-sw" style="background:'+z[1]+'"></span>'+z[0]+'</div>';}).join('');}

/* ---------- o que há num ponto ---------- */
function linha(a,b){return '<tr><td>'+a+'</td><td>'+b+'</td></tr>';}
function historia(la,lo){if(!camada||!IX)return Promise.resolve('');var b=IX.bounds,x=Math.floor((lo-b[0][1])/(b[1][1]-b[0][1])*IX.w),y=Math.floor((b[1][0]-la)/(b[1][0]-b[0][0])*IX.h);if(x<0||y<0||x>=IX.w||y>=IX.h||!MASC[y*IX.w+x])return Promise.resolve('');
 var o=B[Math.floor(y/IX.lado)+'_'+Math.floor(x/IX.lado)];return baixa(o).then(function(){var p=o.perto,n=(y%IX.lado)*IX.lado+x%IX.lado,c=p.b[n],S=[[1985,c]],k,q;
  for(k=1;k<IX.anos.length;k++)for(q=p.ini[k];q<p.ini[k+1];q++)if(p.pos[q]===n){S.push([IX.anos[k],p.cl[q]]);break;}
  var nm=function(c){return c?esc(IX.classes[c-1].nome):'sem dado';},at=S.filter(function(s){return s[0]<=ano;}).pop();
  return linha('Uso da terra em '+ano,'<b>'+nm(at[1])+'</b>')+(S.length>1?linha('Ano a ano',(S.length>7?S.slice(0,1).concat(S.slice(-6)):S).map(function(s,i){return s[0]+': '+nm(s[1])+(i===0&&S.length>7?' …':'');}).join('<br>')):linha('De 1985 a 2025','sem mudança de classe'));}).catch(function(){return '';});}
function urbNo(id,la,lo){return raster(id).then(function(r){var x=Math.floor((lo-UB[0][1])/(UB[1][1]-UB[0][1])*r.w),y=Math.floor((UB[1][0]-la)/(UB[1][0]-UB[0][0])*r.h);if(x<0||y<0||x>=r.w||y>=r.h)return '';var v=r.d[y*r.w+x];if(!v)return '';
  if(id==='idd')return linha('Área urbanizada','<b>'+(v===1?'já era em 1985':'desde '+(1984+v))+'</b>');
  if(v===255)return linha('Área urbanizada','já era em 2011');return linha('Surgiu depois de 2011',ZN[v>>2]+'; terreno com inclinação '+['','de até 15%','de 15% a 30%','de 30% ou mais'][v&3]);}).catch(function(){return '';});}
// tem(id) diz se a camada está ligada; devolve o HTML da tabela, ou ''
function ponto(la,lo,tem){var q=[];if(tem('mb'))q.push(historia(la,lo));if(tem('idd'))q.push(urbNo('idd',la,lo));if(tem('uzn')||tem('udc'))q.push(urbNo('uzn',la,lo));
 return Promise.all(q).then(function(r){var h=r.join('');return h?'<table>'+h+'</table>':'';});}

window.PSUso={terra:terra,urbana:urbana,legUrb:legUrb,lista:lista,ano:function(a){if(a!=null)vaiPara(a);return ano;},classes:function(t){if(t!==undefined)defineClasses(t);return quais();},detalha:detalha,ponto:ponto,aoMudar:function(f){ouve=f;}};
})();
