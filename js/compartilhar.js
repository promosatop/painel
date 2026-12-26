/* Botão "Compartilhar" das fichas de bairros, distritos e lugares: WhatsApp, imagem para Instagram, PDF e link.
   As imagens de story e feed são desenhadas no navegador na hora do pedido; as prévias de link (1200 x 630) e os PDFs
   de bairros e distritos ficam em b/ e d/, gerados por scripts/gerar_compartilhar.js com este mesmo desenho.
   COMPARTILHAR.abrir({nome, frase, url, msg, pdf, imagem, aviso}):
     pdf: endereço do arquivo ou função; imagem: função que devolve (ou promete) os dados de desenhar().
     Sem pdf, a opção não aparece. Nos dados, desenho(c,x,y,w,h) troca o mapa de áreas por outro desenho. */
(function(){
var SITE='https://promosatop.ufop.br/',FD='#1c1b19',FONTE='"Inter Ficha",Inter,system-ui,sans-serif',pronto=null,dlg=null,op=null,seq=0,urls=[];
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function nf(v,d){return Number(v).toLocaleString('pt-BR',{minimumFractionDigits:d||0,maximumFractionDigits:d||0});}
function pc(x){return x>0&&x<0.005?'menos de 1%':nf(x*100)+'%';}
function slug(s){return s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');}
function soma(o){return Object.keys(o).reduce(function(a,k){return a+o[k];},0);}
function veg(u){return (u['Floresta e cerrado']||0)+(u['Campos e afloramentos rochosos']||0);}

/* ---------- dados de cada tipo de ficha ---------- */
function pedidos(n,o){return [nf(n),n===1?'pedido de vereador à Prefeitura cita o '+o+' desde 2021':'pedidos de vereadores à Prefeitura citam o '+o+' desde 2021',n===1?'pedido à Prefeitura':'pedidos à Prefeitura'];}
function bairro(D,b){
 var S=D.sede,v=1-b.dom_ocup/b.dom_part,vS=1-S.dom_ocup/S.dom_part,p=b.pessoas/S.pessoas;
 return {tipo:'Ficha do bairro',nome:b.nome,sub:'Bairro da Sede de Ouro Preto',areas:D.bairros.map(function(x){return {g:x.geo,on:x===b};}),
  fatos:[[nf(b.pessoas),'moradores em 2022, '+pc(p)+' da Sede','moradores em 2022'],
   [pc(v),'dos domicílios sem morador fixo. Na Sede, '+pc(vS),'dos domicílios sem morador fixo'],
   [pc(b.uso_recente['Área urbanizada']||0),'do território urbanizado em '+D.ano_uso_recente+'. Em '+D.ano_uso_inicial+', '+pc(b.uso_inicial['Área urbanizada']||0)],
   pedidos(soma(b.indicacoes),'bairro')],
  fonte:(b.pessoas<300?'Poucos moradores: estimativas com baixa precisão. ':'')+'Estimativas do PromoSAT-OP com dados do IBGE, do MapBiomas e da Câmara Municipal'};
}
function distrito(D,b){
 var M=D.municipio,v=1-b.dom_ocup/b.dom_part,vM=1-M.dom_ocup/M.dom_part,a0=b.pop_base||Object.keys(b.pop).sort()[0],cr=b.pessoas/b.pop[a0]-1;
 return {tipo:'Ficha do distrito',nome:b.sede?'Sede':b.nome,sub:b.sede?'Distrito-sede de Ouro Preto':'Distrito de Ouro Preto',areas:D.distritos.map(function(x){return {g:x.geo,on:x===b};}),
  fatos:[[nf(b.pessoas),'moradores em 2022, '+nf(Math.abs(cr)*100)+'% a '+(cr<0?'menos':'mais')+' que em '+a0,'moradores em 2022'],
   [pc(v),'dos domicílios sem morador fixo. No município, '+pc(vM),'dos domicílios sem morador fixo'],
   [pc(veg(b.uso_recente)),'do território com vegetação nativa em '+D.ano_uso_recente+'. Em '+D.ano_uso_inicial+', '+pc(veg(b.uso_inicial))],
   pedidos(soma(b.indicacoes),'distrito')],
  fonte:'PromoSAT-OP, com dados do IBGE, do MapBiomas e da Câmara Municipal'};
}

/* ---------- desenho ---------- */
function carregar(){
 if(pronto)return pronto;
 var f=window.FontFace?Promise.all([['regular','400'],['bold','700']].map(function(x){return new FontFace('Inter Ficha','url(assets/fontes/inter-'+x[0]+'.woff2)',{weight:x[1]}).load().then(function(t){document.fonts.add(t);});})).catch(function(){}):Promise.resolve();
 var l=new Promise(function(ok,no){var i=new Image();i.onload=function(){ok(i);};i.onerror=no;i.src='assets/logo_promosat_branco.svg';});
 pronto=Promise.all([l,f]).then(function(r){return r[0];});pronto.catch(function(){pronto=null;});return pronto;
}
function letra(c,px,forte,cor){c.font=(forte?'700 ':'400 ')+px+'px '+FONTE;c.fillStyle=cor||'#fff';if('letterSpacing' in c)c.letterSpacing=(forte&&px>40?-px*0.035:0).toFixed(1)+'px';}
function linhas(c,t,w){var L=[],a='';String(t).split(' ').forEach(function(p){var n=a?a+' '+p:p;if(a&&c.measureText(n).width>w){L.push(a);a=p;}else a=n;});if(a)L.push(a);return L;}
function caber(c,t,w,max,min){for(var p=max;p>=min;p-=4){letra(c,p,true);if(c.measureText(t).width<=w)return {px:p,l:[t]};}letra(c,min,true);var L=linhas(c,t,w);
 if(L.length===2){var P=t.split(' '),melhor=1e9;P.forEach(function(_,i){if(!i)return;var q=[P.slice(0,i).join(' '),P.slice(i).join(' ')],m=Math.max(c.measureText(q[0]).width,c.measureText(q[1]).width);if(m<melhor){melhor=m;L=q;}});}
 if(L.length>2){L=L.slice(0,2);while(L[1].length>1&&c.measureText(L[1]+'…').width>w)L[1]=L[1].slice(0,-1);L[1]=L[1].trim()+'…';}return {px:min,l:L};}
function mapa(c,I,x,y,w,h){
 if(I.desenho){I.desenho(c,x,y,w,h);return;}
 var k=Math.cos(-20.39*Math.PI/180),x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
 I.areas.forEach(function(a){a.g.forEach(function(r){r.forEach(function(p){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1]);});});});
 var s=Math.min(w/((x1-x0)*k),h/(y1-y0)),ox=x+(w-(x1-x0)*k*s)/2,oy=y+(h-(y1-y0)*s)/2,X=function(p){return ox+(p[0]-x0)*k*s;},Y=function(p){return oy+(y1-p[1])*s;};
 c.lineJoin='round';
 [false,true].forEach(function(on){I.areas.forEach(function(a){if(!!a.on!==on)return;c.beginPath();a.g.forEach(function(r){r.forEach(function(p,i){c[i?'lineTo':'moveTo'](X(p),Y(p));});c.closePath();});
  c.fillStyle=on?'#d9622b':'#34322e';c.fill('evenodd');c.strokeStyle=on?'#fff':'#5f5b54';c.lineWidth=on?2.5:1.2;c.stroke();});});
 if(I.ponto){var q=[I.ponto[1],I.ponto[0]];c.beginPath();c.arc(X(q),Y(q),13,0,7);c.fillStyle='#fff';c.fill();c.beginPath();c.arc(X(q),Y(q),7,0,7);c.fillStyle=FD;c.fill();}
}
function desenhar(tipo,I,logo){
 var cv=document.createElement('canvas'),c=cv.getContext('2d'),og=tipo==='og',st=tipo==='story';
 cv.width=og?1200:1080;cv.height=og?630:st?1920:1350;c.fillStyle=FD;c.fillRect(0,0,cv.width,cv.height);c.textBaseline='alphabetic';
 if(og){
  mapa(c,I,600,50,560,440);c.drawImage(logo,60,52,58*logo.width/logo.height,58);
  var t=caber(c,I.nome,530,104,64),y=222;t.l.forEach(function(l,i){letra(c,t.px,true);y+=i?t.px*1.04:0;c.fillText(l,60,y+(t.px-64)*0.4);});
  y+=(t.px-64)*0.4+50;letra(c,29,false,'#c9c3b8');c.fillText(I.sub,60,y);
  I.fatos.filter(function(f){return f[2];}).slice(0,3).forEach(function(f,i){var x=60+i*[0,300,350][i];letra(c,60,true);c.fillText(f[0],x,520);letra(c,24,false,'#ece9e2');linhas(c,f[2],250).forEach(function(l,j){c.fillText(l,x,558+j*31);});});
  return cv;
 }
 var m=84,W=cv.width-2*m,top=st?230:64,base=st?1670:1290,cw=W/2-36,pn=st?88:72,pt=st?30:27,lh=pt*1.32,pd=st?28:20;
 c.drawImage(logo,m,top,74*logo.width/logo.height,74);letra(c,28,false,'#c9c3b8');c.textAlign='right';c.fillText(I.tipo,cv.width-m,top+47);c.textAlign='left';
 // de baixo para cima: fonte, endereço, quadro de números, nome; o mapa fica com o espaço que sobra
 letra(c,24,false,'#c9c3b8');var F=linhas(c,I.fonte,W),yb=base-(F.length-1)*33;F.forEach(function(l,i){c.fillText(l,m,yb+i*33);});
 yb-=42;letra(c,38,true,'#f0935f');c.fillText('promosatop.ufop.br',m,yb);yb-=st?68:58;
 var cel=I.fatos.slice(0,4).map(function(f){letra(c,pt,false);var T=linhas(c,f[1],cw),p=pn;for(;p>34;p-=4){letra(c,p,true);if(c.measureText(f[0]).width<=cw)break;}return {f:f,t:T,p:p};}),R=[];
 for(var i=0;i<cel.length;i+=2)R.push(cel.slice(i,i+2));
 var hs=R.map(function(r){return pd*2+pn*0.78+14+Math.max.apply(null,r.map(function(q){return q.t.length;}))*lh;}),yt=yb-hs.reduce(function(a,b){return a+b;},0),yy=yt;
 c.strokeStyle='#4a463f';c.lineWidth=2;var hl=function(y){c.beginPath();c.moveTo(m,y);c.lineTo(cv.width-m,y);c.stroke();};hl(yy);
 R.forEach(function(r,ri){r.forEach(function(q,j){var x=j?cv.width/2+36:m,y=yy+pd+pn*0.78;letra(c,q.p,true);c.fillText(q.f[0],x,y);letra(c,pt,false,'#ece9e2');q.t.forEach(function(l,k){c.fillText(l,x,y+14+pt+k*lh);});});yy+=hs[ri];hl(yy);});
 c.beginPath();c.moveTo(cv.width/2,yt);c.lineTo(cv.width/2,yy);c.stroke();
 yt-=st?46:34;letra(c,32,false,'#c9c3b8');c.fillText(linhas(c,I.sub,W)[0],m,yt);
 var n=caber(c,I.nome,W,st?132:108,st?84:76);yt-=56+(n.l.length-1)*n.px*1.04;letra(c,n.px,true);n.l.forEach(function(l,i){c.fillText(l,m,yt+i*n.px*1.04);});
 var ym=top+74+30,hm=yt-n.px*0.78-34-ym;mapa(c,I,m,ym,W,hm);
 return cv;
}

/* ---------- janela ---------- */
function limpar(){urls.forEach(function(u){URL.revokeObjectURL(u);});urls=[];}
function criar(){
 dlg=document.createElement('dialog');dlg.className='cp-dlg';dlg.setAttribute('aria-labelledby','cpT');(document.querySelector('.viz-root')||document.body).appendChild(dlg);
 dlg.addEventListener('click',function(e){
  if(e.target===dlg){var r=dlg.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg.close();return;}
  var b=e.target.closest('[data-cp]');if(!b)return;var a=b.dataset.cp;
  if(a==='x')dlg.close();else if(a==='ig')imagens();else if(a==='volta')menu();else if(a==='link')copiar(b);
  else if(a==='pdf'&&typeof op.pdf==='function'){dlg.close();op.pdf();}
  else if(a==='enviar')navigator.share({files:[b._arq]}).catch(function(){});
 });
 dlg.addEventListener('close',function(){seq++;limpar();});
}
function copiar(b){
 var s=b.querySelector('b')||b,o=s.textContent,ok=function(){s.textContent='Link copiado!';setTimeout(function(){s.textContent=o;},2200);};
 var velho=function(){var i=document.createElement('textarea');i.value=op.url;i.style.cssText='position:fixed;opacity:0';dlg.appendChild(i);i.select();var r=false;try{r=document.execCommand('copy');}catch(e){}i.remove();if(r)ok();else window.prompt('Copie o link:',op.url);};
 if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(op.url).then(ok,velho);else velho();
}
function cab(t,volta){return '<div class="cp-h">'+(volta?'<button type="button" class="cp-x" data-cp="volta" aria-label="Voltar">←</button>':'')+'<h3 id="cpT">'+t+'</h3><button type="button" class="cp-x" data-cp="x" aria-label="Fechar">×</button></div>';}
function menu(){
 seq++;limpar();
 var it=function(tag,ic,t,s){return '<'+tag+' class="cp-o"><i aria-hidden="true">'+ic+'</i><span><b>'+t+'</b><small>'+s+'</small></span></'+tag.split(' ')[0]+'>';},sv=function(p){return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+p+'</svg>';};
 dlg.innerHTML=cab('Compartilhar: '+esc(op.nome))+(op.aviso?'<p class="cp-av">'+esc(op.aviso)+'</p>':'')+
  it('a target="_blank" rel="noopener" href="https://wa.me/?text='+encodeURIComponent(op.msg+'\n\n'+op.url)+'"',sv('<path d="M21 11.5a8.5 8.5 0 0 1-12.6 7.4L3 21l2.1-5.4A8.5 8.5 0 1 1 21 11.5z"/>'),'WhatsApp','Mensagem pronta, com o link da ficha')+
  it('button type="button" data-cp="ig"',sv('<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/>'),'Imagem para Instagram','Story ou feed, para salvar e postar')+
  (!op.pdf?'':it(typeof op.pdf==='string'?'a target="_blank" rel="noopener" href="'+esc(op.pdf)+'"':'button type="button" data-cp="pdf"',sv('<path d="M14 3H6v18h12V7zM14 3v4h4M9 13h6M9 17h6"/>'),'Ficha em PDF',typeof op.pdf==='string'?'2 páginas, para imprimir ou enviar':'Abre a impressão: escolha "Salvar como PDF"'))+
  it('button type="button" data-cp="link"',sv('<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>'),'Copiar link','Para colar no story ou onde quiser');
}
function imagens(){
 var s=++seq;dlg.innerHTML=cab('Imagem para Instagram',1)+'<div class="cp-im" aria-live="polite"><p class="cp-av">Preparando as imagens…</p></div>';
 dlg.querySelector('[data-cp="volta"]').focus();
 Promise.all([carregar(),op.imagem()]).then(function(r){return Promise.all(['story','feed'].map(function(t){return new Promise(function(ok,no){desenhar(t,r[1],r[0]).toBlob(function(b){if(b)ok(b);else no();},'image/png');});}));}).then(function(B){
  if(s!==seq)return;var cx=dlg.querySelector('.cp-im');
  cx.innerHTML='<div class="cp-g">'+['Story','Feed'].map(function(n,i){var u=URL.createObjectURL(B[i]);urls.push(u);return '<div><img src="'+u+'" alt="Prévia da imagem para '+n.toLowerCase()+'"><a class="cp-b" download="'+slug(op.nome)+'-'+n.toLowerCase()+'.png" href="'+u+'">Baixar '+n.toLowerCase()+'</a></div>';}).join('')+'</div>'+
   '<p class="cp-av">O Instagram não recebe links de sites. No story, use a figurinha "Link" e cole o endereço da ficha.</p><button type="button" class="cp-b cp-s" data-cp="link">Copiar link</button>';
  Array.prototype.forEach.call(cx.querySelectorAll('.cp-g>div'),function(d,i){var f;try{f=new File([B[i]],slug(op.nome)+'-'+['story','feed'][i]+'.png',{type:'image/png'});}catch(e){return;}
   if(window.matchMedia('(pointer:coarse)').matches&&navigator.canShare&&navigator.canShare({files:[f]})){var b=document.createElement('button');b.type='button';b.className='cp-b';b.dataset.cp='enviar';b._arq=f;b.textContent='Enviar '+['story','feed'][i];d.insertBefore(b,d.lastChild);d.lastChild.classList.add('cp-s');}});
 }).catch(function(){if(s===seq)dlg.querySelector('.cp-im').innerHTML='<p class="cp-av">Não foi possível preparar as imagens agora. Tente de novo em instantes.</p>';});
}
function abrir(o){if(!dlg)criar();op=o;menu();if(dlg.showModal)dlg.showModal();else dlg.setAttribute('open','');}
function botao(){return '<button type="button" class="cp-btn">Compartilhar</button>';}
/* ficha de bairro (p='b') ou de distrito (p='d') */
function ficha(p,D,b){var I=(p==='b'?bairro:distrito)(D,b),n=b.sede?'Sede de Ouro Preto':b.nome,o=p==='b'?'bairro':'distrito',u=p+'/'+slug(b.nome);
 abrir({nome:n,url:SITE+u,pdf:u+'.pdf',imagem:function(){return I;},msg:'*'+n+(b.sede?'':', Ouro Preto')+': o que dizem os dados públicos*\n\nMoradores, serviços de saúde, patrimônio e o que o '+o+' pede à Prefeitura, em uma só ficha.'});}
window.COMPARTILHAR={abrir:abrir,ficha:ficha,botao:botao,bairro:bairro,distrito:distrito,desenhar:desenhar,carregar:carregar,slug:slug};
})();
